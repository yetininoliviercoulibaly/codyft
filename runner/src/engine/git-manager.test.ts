/**
 * Night Engine — Git Manager Tests
 *
 * Unit and integration tests for GitManager: clone, commit, rollback, cleanup.
 * Uses node:test and node:assert (project standard).
 *
 * Implementation: Story 2.2, Task 8
 */

import { describe, it, before, after, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  existsSync,
  mkdirSync,
  rmSync,
  writeFileSync,
  readFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { GitManager, sanitizeUrl } from './git-manager.js';

const TEST_ROOT = join(tmpdir(), `codyft-git-mgr-test-${Date.now()}`);

// Ensure TEST_ROOT is cleaned up after all tests.
after(() => {
  rmSync(TEST_ROOT, { recursive: true, force: true });
});

/** Create a bare git repo for use as a "remote", returning its path. */
function createBareRepo(name: string): string {
  const bareDir = join(TEST_ROOT, `${name}-bare`);
  mkdirSync(bareDir, { recursive: true });
  execFileSync('git', ['init', '--bare'], { cwd: bareDir, encoding: 'utf-8' });
  return bareDir;
}

/** Make a fake SleepTask with the given overrides. */
function makeTask(overrides: Partial<{
  id: string;
  repo: string;
  description: string;
  branch_name: string;
}> = {}) {
  return {
    id: overrides.id ?? 'codyft-2026-02-21-001',
    type: 'implement' as const,
    description: overrides.description ?? 'Test task description',
    repo: overrides.repo ?? 'owner/repo',
    branch_name: overrides.branch_name ?? 'feature/test',
    status: 'queued' as const,
  };
}

// ── buildRepoUrl ──────────────────────────────────────────────────────

describe('GitManager.buildRepoUrl', () => {
  let mgr: GitManager;
  let savedToken: string | undefined;

  before(() => {
    mgr = new GitManager();
    savedToken = process.env['GITHUB_TOKEN'];
  });

  afterEach(() => {
    // Restore token
    if (savedToken !== undefined) {
      process.env['GITHUB_TOKEN'] = savedToken;
    } else {
      delete process.env['GITHUB_TOKEN'];
    }
  });

  // 8.2
  it('constructs GitHub HTTPS URL from owner/repo', () => {
    delete process.env['GITHUB_TOKEN'];
    const url = mgr.buildRepoUrl('owner/repo');
    assert.equal(url, 'https://github.com/owner/repo.git');
  });

  // 8.3
  it('returns HTTPS URL as-is', () => {
    const url = mgr.buildRepoUrl('https://github.com/owner/repo.git');
    assert.equal(url, 'https://github.com/owner/repo.git');
  });

  // 8.4
  it('returns git@ SSH URL as-is', () => {
    const url = mgr.buildRepoUrl('git@github.com:owner/repo.git');
    assert.equal(url, 'git@github.com:owner/repo.git');
  });

  // 8.5
  it('injects GITHUB_TOKEN into URL when set', () => {
    process.env['GITHUB_TOKEN'] = 'ghp_test_token_123';
    const url = mgr.buildRepoUrl('owner/repo');
    assert.equal(url, 'https://ghp_test_token_123@github.com/owner/repo.git');
  });
});

// ── Commit message format (via formatCommitMessage) ───────────────────

describe('GitManager.formatCommitMessage', () => {
  let mgr: GitManager;

  before(() => {
    mgr = new GitManager();
  });

  // 8.7
  it('formats commit message correctly', () => {
    const msg = mgr.formatCommitMessage('codyft-2026-02-21-001', 'Add user authentication');
    assert.equal(msg, 'codyft(codyft-2026-02-21-001): Add user authentication');
    assert.ok(msg.length <= 72);
  });

  // 8.8
  it('truncates long descriptions at 72 chars', () => {
    const longDesc =
      'This is a very long description that will exceed the maximum allowed length for a git commit subject line easily';
    const msg = mgr.formatCommitMessage('codyft-2026-02-21-001', longDesc);
    assert.ok(msg.length <= 72, `Message length ${msg.length} exceeds 72`);
    assert.ok(msg.endsWith('...'));
  });
});

// ── URL sanitization (via exported sanitizeUrl) ───────────────────────

describe('sanitizeUrl', () => {
  // 8.9
  it('replaces token in URL with *** in error messages', () => {
    const sanitized = sanitizeUrl('https://ghp_secret_token@github.com/owner/repo.git');
    assert.equal(sanitized, 'https://***@github.com/owner/repo.git');
    assert.ok(!sanitized.includes('ghp_secret_token'));
  });

  it('leaves URLs without tokens unchanged', () => {
    const url = 'https://github.com/owner/repo.git';
    assert.equal(sanitizeUrl(url), url);
  });
});

// ── Integration test: prepare + commit + cleanup ──────────────────────

describe('GitManager integration', () => {
  let mgr: GitManager;

  before(() => {
    mgr = new GitManager();
  });

  // 8.10
  it('prepare + commit + cleanup lifecycle on local repo', () => {
    // Create a bare repo to serve as "remote"
    const bareDir = createBareRepo('lifecycle');

    // Clone bare locally, add initial commit
    const seedDir = join(TEST_ROOT, 'lifecycle-seed');
    execFileSync('git', ['clone', bareDir, seedDir], { encoding: 'utf-8' });
    execFileSync('git', ['config', 'user.email', 'test@codyft.test'], {
      cwd: seedDir,
      encoding: 'utf-8',
    });
    execFileSync('git', ['config', 'user.name', 'Codyft Test'], {
      cwd: seedDir,
      encoding: 'utf-8',
    });
    writeFileSync(join(seedDir, 'README.md'), '# Seed\n', 'utf-8');
    execFileSync('git', ['add', '-A'], { cwd: seedDir, encoding: 'utf-8' });
    execFileSync('git', ['commit', '-m', 'seed'], {
      cwd: seedDir,
      encoding: 'utf-8',
    });
    execFileSync('git', ['push', 'origin', 'HEAD'], {
      cwd: seedDir,
      encoding: 'utf-8',
    });

    const task = makeTask({ id: 'codyft-2026-02-21-integ', repo: bareDir });

    // ── prepare ──
    const prepResult = mgr.prepare(task);
    assert.equal(prepResult.cloneSuccess, true, prepResult.error);
    assert.ok(existsSync(prepResult.workingDirectory));
    assert.equal(prepResult.branch, 'codyft/codyft-2026-02-21-integ');

    // ── make a change ──
    writeFileSync(
      join(prepResult.workingDirectory, 'new-file.ts'),
      'export const x = 1;\n',
      'utf-8',
    );

    // ── commit (git config set automatically by prepare) ──
    const commitResult = mgr.commit(task, prepResult.workingDirectory);
    assert.equal(commitResult.pushed, true, commitResult.error);
    assert.ok(commitResult.commitHash.length > 0);
    assert.equal(commitResult.branch, 'codyft/codyft-2026-02-21-integ');

    // ── cleanup ──
    const cleanupResult = mgr.cleanup(prepResult.workingDirectory);
    assert.equal(cleanupResult.cleaned, true, cleanupResult.error);
    assert.ok(!existsSync(prepResult.workingDirectory));

    // Cleanup seed dir
    rmSync(seedDir, { recursive: true, force: true });
  });

  // 8.11
  it('prepare removes stale directory from previous crash', () => {
    const task = makeTask({ id: 'codyft-2026-02-21-stale' });
    const staleDir = join(tmpdir(), 'codyft', task.id);

    // Create stale directory with a file
    mkdirSync(staleDir, { recursive: true });
    writeFileSync(join(staleDir, 'stale.txt'), 'stale', 'utf-8');
    assert.ok(existsSync(join(staleDir, 'stale.txt')));

    // prepare will fail (no valid remote) but should still clean the stale dir
    const bareDir = createBareRepo('stale-test');
    const seedDir = join(TEST_ROOT, 'stale-seed');
    execFileSync('git', ['clone', bareDir, seedDir], { encoding: 'utf-8' });
    execFileSync('git', ['config', 'user.email', 'test@codyft.test'], {
      cwd: seedDir,
      encoding: 'utf-8',
    });
    execFileSync('git', ['config', 'user.name', 'Codyft Test'], {
      cwd: seedDir,
      encoding: 'utf-8',
    });
    writeFileSync(join(seedDir, 'f.md'), 'x\n', 'utf-8');
    execFileSync('git', ['add', '-A'], { cwd: seedDir, encoding: 'utf-8' });
    execFileSync('git', ['commit', '-m', 'init'], {
      cwd: seedDir,
      encoding: 'utf-8',
    });
    execFileSync('git', ['push', 'origin', 'HEAD'], {
      cwd: seedDir,
      encoding: 'utf-8',
    });

    const taskWithBare = makeTask({
      id: 'codyft-2026-02-21-stale',
      repo: bareDir,
    });
    const result = mgr.prepare(taskWithBare);
    assert.equal(result.cloneSuccess, true, result.error);
    // Stale file should be gone — directory was recreated
    assert.ok(!existsSync(join(result.workingDirectory, 'stale.txt')));

    // Cleanup
    mgr.cleanup(result.workingDirectory);
    rmSync(seedDir, { recursive: true, force: true });
  });

  // 8.12
  it('rollback restores working directory to HEAD state', () => {
    const bareDir = createBareRepo('rollback-test');
    const seedDir = join(TEST_ROOT, 'rollback-seed');
    execFileSync('git', ['clone', bareDir, seedDir], { encoding: 'utf-8' });
    execFileSync('git', ['config', 'user.email', 'test@codyft.test'], {
      cwd: seedDir,
      encoding: 'utf-8',
    });
    execFileSync('git', ['config', 'user.name', 'Codyft Test'], {
      cwd: seedDir,
      encoding: 'utf-8',
    });
    writeFileSync(join(seedDir, 'original.md'), 'original\n', 'utf-8');
    execFileSync('git', ['add', '-A'], { cwd: seedDir, encoding: 'utf-8' });
    execFileSync('git', ['commit', '-m', 'init'], {
      cwd: seedDir,
      encoding: 'utf-8',
    });
    execFileSync('git', ['push', 'origin', 'HEAD'], {
      cwd: seedDir,
      encoding: 'utf-8',
    });

    const task = makeTask({
      id: 'codyft-2026-02-21-rollback',
      repo: bareDir,
    });
    const prepResult = mgr.prepare(task);
    assert.equal(prepResult.cloneSuccess, true, prepResult.error);

    // Add a new file and modify existing
    writeFileSync(
      join(prepResult.workingDirectory, 'dirty.ts'),
      'dirty\n',
      'utf-8',
    );
    writeFileSync(
      join(prepResult.workingDirectory, 'original.md'),
      'modified\n',
      'utf-8',
    );

    // Rollback
    const rollbackResult = mgr.rollback(prepResult.workingDirectory);
    assert.equal(rollbackResult.success, true, rollbackResult.error);

    // Verify: dirty file removed, original restored
    assert.ok(!existsSync(join(prepResult.workingDirectory, 'dirty.ts')));
    const content = readFileSync(
      join(prepResult.workingDirectory, 'original.md'),
      'utf-8',
    ).replace(/\r\n/g, '\n');
    assert.equal(content, 'original\n');

    // Cleanup
    mgr.cleanup(prepResult.workingDirectory);
    rmSync(seedDir, { recursive: true, force: true });
  });

  // 8.14 (review fix M4)
  it('cleanup refuses to delete path outside codyft temp prefix', () => {
    const result = mgr.cleanup('/some/arbitrary/path');
    assert.equal(result.cleaned, false);
    assert.ok(result.error?.includes('Safety'));
  });

  // 8.13
  it('commit with no changes returns error', () => {
    const bareDir = createBareRepo('nochange-test');
    const seedDir = join(TEST_ROOT, 'nochange-seed');
    execFileSync('git', ['clone', bareDir, seedDir], { encoding: 'utf-8' });
    execFileSync('git', ['config', 'user.email', 'test@codyft.test'], {
      cwd: seedDir,
      encoding: 'utf-8',
    });
    execFileSync('git', ['config', 'user.name', 'Codyft Test'], {
      cwd: seedDir,
      encoding: 'utf-8',
    });
    writeFileSync(join(seedDir, 'f.md'), 'content\n', 'utf-8');
    execFileSync('git', ['add', '-A'], { cwd: seedDir, encoding: 'utf-8' });
    execFileSync('git', ['commit', '-m', 'init'], {
      cwd: seedDir,
      encoding: 'utf-8',
    });
    execFileSync('git', ['push', 'origin', 'HEAD'], {
      cwd: seedDir,
      encoding: 'utf-8',
    });

    const task = makeTask({
      id: 'codyft-2026-02-21-nochange',
      repo: bareDir,
    });
    const prepResult = mgr.prepare(task);
    assert.equal(prepResult.cloneSuccess, true, prepResult.error);

    // Commit without making changes (git config set automatically by prepare)
    const commitResult = mgr.commit(task, prepResult.workingDirectory);
    assert.equal(commitResult.pushed, false);
    assert.ok(commitResult.error?.includes('No changes to commit'));

    // Cleanup
    mgr.cleanup(prepResult.workingDirectory);
    rmSync(seedDir, { recursive: true, force: true });
  });
});
