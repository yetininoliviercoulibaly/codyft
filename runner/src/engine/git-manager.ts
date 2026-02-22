/**
 * Night Engine — Git Manager
 *
 * Handles isolated clone, branch creation, commit, push, rollback, and cleanup.
 * Uses child_process.execFileSync for git operations (no shell injection risk).
 * Returns result objects with optional error field instead of throwing.
 *
 * Implementation: Story 2.2, Tasks 2-7
 */

import { execFileSync, type SpawnSyncReturns } from 'node:child_process';
import { existsSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import type { SleepTask } from '../types.js';
import type {
  GitPrepareResult,
  GitCommitResult,
  GitRollbackResult,
  GitCleanupResult,
} from './git-manager-types.js';

/** Protected branch names that must never be pushed to. */
const PROTECTED_BRANCHES = ['main', 'master'];

/** Maximum length for git commit subject line. */
const COMMIT_SUBJECT_MAX_LENGTH = 72;

/** Git command timeout in milliseconds (30 seconds). */
const GIT_TIMEOUT_MS = 30_000;

/**
 * Sanitize a URL by replacing any embedded token with `***`.
 * Matches patterns like `https://TOKEN@github.com/...`.
 */
export function sanitizeUrl(url: string): string {
  return url.replace(/https:\/\/[^@]+@/g, 'https://***@');
}

/**
 * GitManager — encapsulates all git operations for isolated task execution.
 *
 * Operations: prepare (clone + branch), commit (stage + commit + push),
 * rollback (reset --hard + clean), cleanup (remove directory).
 */
export class GitManager {
  /**
   * Execute a git command synchronously.
   *
   * Uses execFileSync (NOT execSync) to avoid shell injection.
   * Captures stdout, stderr, and exit code.
   *
   * @param args - Git subcommand and arguments.
   * @param cwd - Working directory for the command.
   * @returns Object with stdout, stderr, exitCode.
   * @throws Error on timeout or if git binary is not found.
   */
  private execGit(
    args: string[],
    cwd?: string,
  ): { stdout: string; stderr: string; exitCode: number } {
    try {
      const stdout = execFileSync('git', args, {
        cwd,
        encoding: 'utf-8',
        timeout: GIT_TIMEOUT_MS,
        stdio: ['pipe', 'pipe', 'pipe'],
      });
      return { stdout: stdout.trim(), stderr: '', exitCode: 0 };
    } catch (err) {
      const spawnErr = err as SpawnSyncReturns<string> & Error & { killed?: boolean };

      // Timeout detection
      if (spawnErr.signal === 'SIGTERM' || spawnErr.killed === true) {
        throw new Error(
          `Git command timed out: git ${args.join(' ')}`,
        );
      }

      // Normal git failure (non-zero exit code)
      const stdout =
        typeof spawnErr.stdout === 'string' ? spawnErr.stdout.trim() : '';
      const stderr =
        typeof spawnErr.stderr === 'string' ? spawnErr.stderr.trim() : '';
      const exitCode =
        typeof spawnErr.status === 'number' ? spawnErr.status : 1;

      return { stdout, stderr: sanitizeUrl(stderr), exitCode };
    }
  }

  /**
   * Build the clone URL for a repository.
   *
   * - If repo starts with `https://` or `git@`, use as-is.
   * - If repo is `owner/repo` format, construct GitHub HTTPS URL.
   * - If GITHUB_TOKEN env var is set, inject into HTTPS URL for auth.
   *
   * @param repo - Repository reference (owner/repo or full URL).
   * @returns Full clone URL.
   */
  buildRepoUrl(repo: string): string {
    // Full URL — use as-is
    if (repo.startsWith('https://') || repo.startsWith('git@')) {
      return repo;
    }

    // Local/absolute path (e.g. /tmp/... or C:\...) — use as-is for git clone
    if (repo.startsWith('/') || /^[A-Za-z]:[\\/]/.test(repo)) {
      return repo;
    }

    // owner/repo format → construct GitHub URL
    const token = process.env['GITHUB_TOKEN'];
    if (token) {
      return `https://${token}@github.com/${repo}.git`;
    }
    return `https://github.com/${repo}.git`;
  }

  /**
   * Prepare the execution environment: clone repo and create working branch.
   *
   * @param task - The SleepTask to prepare for.
   * @returns GitPrepareResult with working directory and branch info.
   */
  prepare(task: SleepTask): GitPrepareResult {
    const dir = join(tmpdir(), 'codyft', task.id);
    const branch = `codyft/${task.id}`;

    try {
      // Safety check: branch must not be a protected branch
      if (PROTECTED_BRANCHES.includes(branch)) {
        return {
          workingDirectory: dir,
          branch: '',
          cloneSuccess: false,
          error: `Branch name "${branch}" is a protected branch (main/master)`,
        };
      }

      // Clean up stale directory from previous crashed run
      if (existsSync(dir)) {
        rmSync(dir, { recursive: true, force: true });
      }

      // Create parent directories
      mkdirSync(dir, { recursive: true });

      // Build clone URL
      const repoUrl = this.buildRepoUrl(task.repo);

      // Clone (shallow, single branch for speed)
      const cloneResult = this.execGit(
        ['clone', '--depth', '1', '--single-branch', repoUrl, dir],
      );
      if (cloneResult.exitCode !== 0) {
        return {
          workingDirectory: dir,
          branch: '',
          cloneSuccess: false,
          error: `Clone failed: ${sanitizeUrl(cloneResult.stderr || cloneResult.stdout)}`,
        };
      }

      // Create and checkout working branch
      const branchResult = this.execGit(
        ['checkout', '-b', branch],
        dir,
      );
      if (branchResult.exitCode !== 0) {
        return {
          workingDirectory: dir,
          branch: '',
          cloneSuccess: false,
          error: `Branch creation failed: ${branchResult.stderr || branchResult.stdout}`,
        };
      }

      // Configure git identity for commits (runner service account)
      this.execGit(['config', 'user.email', 'codyft@automated.local'], dir);
      this.execGit(['config', 'user.name', 'Codyft Runner'], dir);

      return {
        workingDirectory: dir,
        branch,
        cloneSuccess: true,
      };
    } catch (err) {
      return {
        workingDirectory: dir,
        branch: '',
        cloneSuccess: false,
        error: sanitizeUrl((err as Error).message),
      };
    }
  }

  /**
   * Format a structured commit message, truncated to 72 chars.
   *
   * @param taskId - The task ID.
   * @param description - The task description.
   * @returns Formatted commit subject line.
   */
  formatCommitMessage(taskId: string, description: string): string {
    const prefix = `codyft(${taskId}): `;
    const maxDescLen = COMMIT_SUBJECT_MAX_LENGTH - prefix.length;
    const truncatedDesc =
      description.length > maxDescLen
        ? description.slice(0, maxDescLen - 3) + '...'
        : description;
    return `${prefix}${truncatedDesc}`;
  }

  /**
   * Stage, commit, and push changes.
   *
   * @param task - The SleepTask being executed.
   * @param workingDirectory - Path to the cloned repo.
   * @returns GitCommitResult with commit hash and push status.
   */
  commit(task: SleepTask, workingDirectory: string): GitCommitResult {
    const branch = `codyft/${task.id}`;

    try {
      // Stage all changes
      const addResult = this.execGit(['add', '-A'], workingDirectory);
      if (addResult.exitCode !== 0) {
        return {
          commitHash: '',
          branch,
          pushed: false,
          error: `git add failed: ${addResult.stderr}`,
        };
      }

      // Check if there are changes to commit
      const diffResult = this.execGit(
        ['diff', '--cached', '--quiet'],
        workingDirectory,
      );
      if (diffResult.exitCode === 0) {
        // No changes
        return {
          commitHash: '',
          branch,
          pushed: false,
          error: 'No changes to commit',
        };
      }

      // Construct commit message (truncate subject to 72 chars)
      const commitMessage = this.formatCommitMessage(task.id, task.description);

      // Commit
      const commitResult = this.execGit(
        ['commit', '-m', commitMessage],
        workingDirectory,
      );
      if (commitResult.exitCode !== 0) {
        return {
          commitHash: '',
          branch,
          pushed: false,
          error: `git commit failed: ${commitResult.stderr}`,
        };
      }

      // Extract commit hash
      const hashResult = this.execGit(
        ['rev-parse', 'HEAD'],
        workingDirectory,
      );
      const commitHash = hashResult.stdout;

      // SAFETY CHECK: verify current branch is NOT main/master
      const currentBranchResult = this.execGit(
        ['rev-parse', '--abbrev-ref', 'HEAD'],
        workingDirectory,
      );
      const currentBranch = currentBranchResult.stdout;
      if (PROTECTED_BRANCHES.includes(currentBranch)) {
        return {
          commitHash,
          branch: currentBranch,
          pushed: false,
          error: `SAFETY: Refusing to push to protected branch "${currentBranch}"`,
        };
      }

      // Push to remote
      const pushResult = this.execGit(
        ['push', 'origin', branch],
        workingDirectory,
      );
      if (pushResult.exitCode !== 0) {
        return {
          commitHash,
          branch,
          pushed: false,
          error: `Push failed: ${sanitizeUrl(pushResult.stderr || pushResult.stdout)}`,
        };
      }

      return { commitHash, branch, pushed: true };
    } catch (err) {
      return {
        commitHash: '',
        branch,
        pushed: false,
        error: sanitizeUrl((err as Error).message),
      };
    }
  }

  /**
   * Rollback changes: reset to HEAD and clean untracked files.
   *
   * @param workingDirectory - Path to the cloned repo.
   * @returns GitRollbackResult with success status.
   */
  rollback(workingDirectory: string): GitRollbackResult {
    try {
      // Reset all tracked files to HEAD
      const resetResult = this.execGit(
        ['reset', '--hard', 'HEAD'],
        workingDirectory,
      );
      if (resetResult.exitCode !== 0) {
        return {
          success: false,
          error: `git reset failed: ${resetResult.stderr}`,
        };
      }

      // Remove untracked files and directories
      const cleanResult = this.execGit(
        ['clean', '-fd'],
        workingDirectory,
      );
      if (cleanResult.exitCode !== 0) {
        return {
          success: false,
          error: `git clean failed: ${cleanResult.stderr}`,
        };
      }

      return { success: true };
    } catch (err) {
      return {
        success: false,
        error: (err as Error).message,
      };
    }
  }

  /**
   * Remove the isolated clone directory.
   *
   * @param workingDirectory - Path to the cloned repo to remove.
   * @returns GitCleanupResult with cleanup status.
   */
  cleanup(workingDirectory: string): GitCleanupResult {
    try {
      // Safety: only delete paths under the expected codyft temp prefix
      const expectedPrefix = join(tmpdir(), 'codyft');
      if (!workingDirectory.startsWith(expectedPrefix)) {
        return {
          cleaned: false,
          directory: workingDirectory,
          error: `Safety: refusing to delete path outside ${expectedPrefix}`,
        };
      }

      rmSync(workingDirectory, { recursive: true, force: true });

      // Verify deletion
      if (existsSync(workingDirectory)) {
        return {
          cleaned: false,
          directory: workingDirectory,
          error: 'Directory still exists after rmSync',
        };
      }

      return { cleaned: true, directory: workingDirectory };
    } catch (err) {
      return {
        cleaned: false,
        directory: workingDirectory,
        error: (err as Error).message,
      };
    }
  }
}

export type {
  GitPrepareResult,
  GitCommitResult,
  GitRollbackResult,
  GitCleanupResult,
} from './git-manager-types.js';
