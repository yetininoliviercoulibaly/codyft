/**
 * Sleep Queue — Parser Unit Tests
 *
 * Tests for YAML task file parsing, validation, and ID generation.
 * Uses node:test and node:assert (project standard).
 *
 * Implementation: Story 2.1, Task 6
 */

import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { parseTaskFile, readTaskFile, validateTaskInput } from './parser.js';
import { generateTaskId, resetCounters } from './id-generator.js';

const TEST_ROOT = join(tmpdir(), `codyft-parser-test-${Date.now()}`);

// Ensure TEST_ROOT itself is cleaned up after all tests complete.
after(() => {
  rmSync(TEST_ROOT, { recursive: true, force: true });
});

/** Helper: create a scoped temp dir under TEST_ROOT. */
function makeScopedDir(scope: string): string {
  const dir = join(TEST_ROOT, scope);
  mkdirSync(dir, { recursive: true });
  return dir;
}

/** Helper: write a YAML file and return its path. */
function writeYaml(dir: string, name: string, content: string): string {
  const filePath = join(dir, name);
  writeFileSync(filePath, content, 'utf-8');
  return filePath;
}

describe('parseTaskFile', () => {
  let TEST_DIR: string;

  before(() => {
    TEST_DIR = makeScopedDir('parseTaskFile');
  });

  after(() => {
    rmSync(TEST_DIR, { recursive: true, force: true });
  });

  beforeEach(() => {
    resetCounters();
  });

  // 6.2: valid YAML with all fields → ok: true, correct SleepTask
  it('parses valid YAML with all fields', () => {
    const filePath = writeYaml(TEST_DIR, 'valid-all.yml', `
task:
  type: implement
  description: "Add user authentication"
  repo: "owner/my-project"
  branch_name: "feature/auth"
`);
    const result = parseTaskFile(filePath);
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.task.type, 'implement');
      assert.equal(result.task.description, 'Add user authentication');
      assert.equal(result.task.repo, 'owner/my-project');
      assert.equal(result.task.branch_name, 'feature/auth');
      assert.equal(result.task.status, 'queued');
      assert.match(result.task.id, /^codyft-\d{4}-\d{2}-\d{2}-\d{3}$/);
      assert.equal(result.task.configOverrides, undefined);
    }
  });

  // 6.3: valid YAML with config overrides → configOverrides populated
  it('parses valid YAML with config overrides', () => {
    const filePath = writeYaml(TEST_DIR, 'valid-config.yml', `
task:
  type: review-only
  description: "Review PR #42"
  repo: "owner/repo"
  branch_name: "fix/bug-42"
  config:
    autonomy: conservative
    limits:
      max_duration_hours: 2
`);
    const result = parseTaskFile(filePath);
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.task.type, 'review-only');
      assert.deepEqual(result.task.configOverrides, {
        autonomy: 'conservative',
        limits: { max_duration_hours: 2 },
      });
    }
  });

  // 6.4: valid YAML without type → defaults to 'implement'
  it('defaults type to implement when not specified', () => {
    const filePath = writeYaml(TEST_DIR, 'no-type.yml', `
task:
  description: "Add feature X"
  repo: "owner/repo"
  branch_name: "feature/x"
`);
    const result = parseTaskFile(filePath);
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.task.type, 'implement');
    }
  });

  // 6.5: missing required description
  it('returns error for missing description', () => {
    const filePath = writeYaml(TEST_DIR, 'no-desc.yml', `
task:
  repo: "owner/repo"
  branch_name: "feature/x"
`);
    const result = parseTaskFile(filePath);
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.ok(result.errors.some((e) => e.includes('description')));
    }
  });

  // 6.6: missing required repo
  it('returns error for missing repo', () => {
    const filePath = writeYaml(TEST_DIR, 'no-repo.yml', `
task:
  description: "Do something"
  branch_name: "feature/x"
`);
    const result = parseTaskFile(filePath);
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.ok(result.errors.some((e) => e.includes('repo')));
    }
  });

  // 6.7: missing required branch_name
  it('returns error for missing branch_name', () => {
    const filePath = writeYaml(TEST_DIR, 'no-branch.yml', `
task:
  description: "Do something"
  repo: "owner/repo"
`);
    const result = parseTaskFile(filePath);
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.ok(result.errors.some((e) => e.includes('branch_name')));
    }
  });

  // 6.8: multiple missing fields → all errors collected
  it('collects all errors when multiple fields are missing', () => {
    const filePath = writeYaml(TEST_DIR, 'empty-task.yml', `
task: {}
`);
    const result = parseTaskFile(filePath);
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.ok(result.errors.length >= 3, `Expected ≥3 errors, got ${result.errors.length}`);
      assert.ok(result.errors.some((e) => e.includes('description')));
      assert.ok(result.errors.some((e) => e.includes('repo')));
      assert.ok(result.errors.some((e) => e.includes('branch_name')));
    }
  });

  // 6.9: invalid type value
  it('returns error for invalid task type', () => {
    const filePath = writeYaml(TEST_DIR, 'bad-type.yml', `
task:
  type: deploy
  description: "Deploy app"
  repo: "owner/repo"
  branch_name: "deploy/v1"
`);
    const result = parseTaskFile(filePath);
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.ok(result.errors.some((e) => e.includes('deploy')));
    }
  });

  // 6.10: invalid branch_name format
  it('returns error for invalid branch_name format', () => {
    const filePath = writeYaml(TEST_DIR, 'bad-branch.yml', `
task:
  description: "Fix bug"
  repo: "owner/repo"
  branch_name: "feature with spaces"
`);
    const result = parseTaskFile(filePath);
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.ok(result.errors.some((e) => e.includes('invalid characters')));
    }
  });

  // 6.11: file not found
  it('returns error when file does not exist', () => {
    const result = parseTaskFile(join(TEST_DIR, 'nonexistent.yml'));
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.ok(result.errors[0].includes('not found') || result.errors[0].includes('Failed'));
    }
  });

  // 6.12: malformed YAML
  it('returns error for malformed YAML', () => {
    const filePath = writeYaml(TEST_DIR, 'malformed.yml', `
task:
  description: "test
  repo: [unclosed bracket
`);
    const result = parseTaskFile(filePath);
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.ok(result.errors.length > 0);
    }
  });

  // 6.13: YAML missing top-level task key
  it('returns error when top-level task key is missing', () => {
    const filePath = writeYaml(TEST_DIR, 'no-task-key.yml', `
description: "orphan field"
repo: "owner/repo"
`);
    const result = parseTaskFile(filePath);
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.ok(result.errors[0].includes('task'));
    }
  });

  // M1 regression: task value is a string, not an object
  it('returns error when task value is a string', () => {
    const filePath = writeYaml(TEST_DIR, 'task-string.yml', 'task: "hello"\n');
    const result = parseTaskFile(filePath);
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.ok(result.errors[0].includes('task'));
    }
  });
});

describe('generateTaskId', () => {
  beforeEach(() => {
    resetCounters();
  });

  // 6.14: sequential IDs within same date
  it('produces sequential IDs within same date', () => {
    const date = new Date(2026, 1, 20); // 2026-02-20
    const id1 = generateTaskId(date);
    const id2 = generateTaskId(date);
    const id3 = generateTaskId(date);
    assert.equal(id1, 'codyft-2026-02-20-001');
    assert.equal(id2, 'codyft-2026-02-20-002');
    assert.equal(id3, 'codyft-2026-02-20-003');
  });

  // 6.15: resets counter for new date
  it('resets counter for new date', () => {
    const day1 = new Date(2026, 1, 20);
    const day2 = new Date(2026, 1, 21);
    const id1 = generateTaskId(day1);
    const id2 = generateTaskId(day2);
    assert.equal(id1, 'codyft-2026-02-20-001');
    assert.equal(id2, 'codyft-2026-02-21-001');
  });
});

describe('validateTaskInput', () => {
  it('returns empty array for valid input', () => {
    const errors = validateTaskInput({
      type: 'implement',
      description: 'Test task',
      repo: 'owner/repo',
      branch_name: 'feature/test',
    });
    assert.deepEqual(errors, []);
  });

  it('rejects config that is an array', () => {
    const errors = validateTaskInput({
      description: 'Test',
      repo: 'owner/repo',
      branch_name: 'feature/x',
      config: ['not', 'an', 'object'] as unknown,
    });
    assert.ok(errors.some((e) => e.includes('config must be an object')));
  });

  it('rejects repo without slash', () => {
    const errors = validateTaskInput({
      description: 'Test',
      repo: 'noslash',
      branch_name: 'feature/x',
    });
    assert.ok(errors.some((e) => e.includes("owner/repo")));
  });

  it('rejects branch_name with double dots', () => {
    const errors = validateTaskInput({
      description: 'Test',
      repo: 'owner/repo',
      branch_name: 'feature/../main',
    });
    assert.ok(errors.some((e) => e.includes('invalid characters')));
  });

  it('rejects branch_name with leading slash', () => {
    const errors = validateTaskInput({
      description: 'Test',
      repo: 'owner/repo',
      branch_name: '/feature/x',
    });
    assert.ok(errors.some((e) => e.includes('invalid characters')));
  });

  it('rejects branch_name with trailing slash', () => {
    const errors = validateTaskInput({
      description: 'Test',
      repo: 'owner/repo',
      branch_name: 'feature/x/',
    });
    assert.ok(errors.some((e) => e.includes('invalid characters')));
  });

  it('rejects branch_name with consecutive slashes', () => {
    const errors = validateTaskInput({
      description: 'Test',
      repo: 'owner/repo',
      branch_name: 'feature//x',
    });
    assert.ok(errors.some((e) => e.includes('invalid characters')));
  });

  it('accepts valid branch names with dots and slashes', () => {
    const errors = validateTaskInput({
      description: 'Test',
      repo: 'owner/repo',
      branch_name: 'feature/v1.2.3/fix',
    });
    assert.deepEqual(errors, []);
  });
});

describe('readTaskFile', () => {
  let READ_DIR: string;

  before(() => {
    READ_DIR = makeScopedDir('readTaskFile');
  });

  after(() => {
    rmSync(READ_DIR, { recursive: true, force: true });
  });

  it('reads and parses a valid task file', () => {
    const filePath = writeYaml(READ_DIR, 'read-valid.yml', `
task:
  description: "test"
  repo: "o/r"
  branch_name: "b"
`);
    const schema = readTaskFile(filePath);
    assert.equal(typeof schema.task, 'object');
    assert.equal(schema.task.description, 'test');
  });

  it('throws for nonexistent file', () => {
    assert.throws(
      () => readTaskFile(join(READ_DIR, 'nope.yml')),
      /not found/,
    );
  });

  it('throws for missing task key', () => {
    const filePath = writeYaml(READ_DIR, 'no-key.yml', 'hello: world\n');
    assert.throws(
      () => readTaskFile(filePath),
      /missing top-level "task" key/,
    );
  });

  it('throws when task value is not an object', () => {
    const filePath = writeYaml(READ_DIR, 'task-string.yml', 'task: "hello"\n');
    assert.throws(
      () => readTaskFile(filePath),
      /"task" must be an object/,
    );
  });

  it('throws when task value is an array', () => {
    const filePath = writeYaml(READ_DIR, 'task-array.yml', 'task:\n  - item1\n  - item2\n');
    assert.throws(
      () => readTaskFile(filePath),
      /"task" must be an object/,
    );
  });
});
