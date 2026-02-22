/**
 * Config Loader — Unit Tests
 *
 * Tests for the 3-level configuration inheritance system.
 * Uses Node.js built-in test runner (node:test).
 *
 * Implementation: Story 1.2, Task 8
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

import { loadConfigFile, resolveConfig } from './loader.js';
import { getPreset } from './presets.js';
import type { CodyftConfigFile, TaskOverrides } from './types.js';

/** Create a temp directory with a config file for testing. */
function createTempConfig(content: string): string {
  const dir = join(tmpdir(), `codyft-test-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  mkdirSync(dir, { recursive: true });
  const filePath = join(dir, 'codyft.config.yml');
  writeFileSync(filePath, content, 'utf-8');
  return filePath;
}

/** Clean up a temp config file and its directory. */
function cleanupTempConfig(filePath: string): void {
  const dir = join(filePath, '..');
  rmSync(dir, { recursive: true, force: true });
}

const VALID_CONFIG_YAML = `
defaults:
  autonomy: conservative
  branch_strategy: feature-branch
  on_failure: notify-and-wait
  merge: never-auto
  notifications:
    on_task_complete: false
    on_blocker: true
    on_all_done: true
  limits:
    max_tokens_per_night: 500000
    max_duration_hours: 6
    stop_before: "06:00"

projects:
  deleggo:
    autonomy: conservative
    required_checks:
      - tests
    protected_paths:
      - src/core/domain/**
      - .env*
    limits:
      max_duration_hours: 2
  prototype:
    on_failure: continue
    notifications:
      on_task_complete: true
    limits:
      max_tokens_per_night: 100000
`;

// Test 8.2: Loading valid config file returns GlobalConfig with all defaults
describe('loadConfigFile', () => {
  it('loads a valid config file and returns all defaults', () => {
    const filePath = createTempConfig(VALID_CONFIG_YAML);
    try {
      const config = loadConfigFile(filePath);

      assert.equal(config.defaults.autonomy, 'conservative');
      assert.equal(config.defaults.branch_strategy, 'feature-branch');
      assert.equal(config.defaults.on_failure, 'notify-and-wait');
      assert.equal(config.defaults.merge, 'never-auto');
      assert.equal(config.defaults.notifications.on_task_complete, false);
      assert.equal(config.defaults.notifications.on_blocker, true);
      assert.equal(config.defaults.notifications.on_all_done, true);
      assert.equal(config.defaults.limits.max_tokens_per_night, 500000);
      assert.equal(config.defaults.limits.max_duration_hours, 6);
      assert.equal(config.defaults.limits.stop_before, '06:00');
    } finally {
      cleanupTempConfig(filePath);
    }
  });

  // Test 8.6: Missing config file throws clear error
  it('throws when config file does not exist', () => {
    assert.throws(
      () => loadConfigFile('/nonexistent/path/codyft.config.yml'),
      (err: Error) => err.message.includes('Failed to read config file'),
    );
  });

  // Test 8.7: Missing defaults section throws clear error
  it('throws when defaults section is missing', () => {
    const filePath = createTempConfig('projects:\n  foo:\n    autonomy: conservative\n');
    try {
      assert.throws(
        () => loadConfigFile(filePath),
        (err: Error) => err.message.includes('missing required \'defaults\' section'),
      );
    } finally {
      cleanupTempConfig(filePath);
    }
  });
});

// Test 8.3: Project-level values override global defaults
describe('resolveConfig — project overrides', () => {
  it('project-level values override global defaults', () => {
    const filePath = createTempConfig(VALID_CONFIG_YAML);
    try {
      const config = loadConfigFile(filePath);
      const resolved = resolveConfig(config, 'deleggo');

      // Project override: max_duration_hours should be 2 (not 6)
      assert.equal(resolved.limits.max_duration_hours, 2);
      // Global value preserved: max_tokens_per_night unchanged
      assert.equal(resolved.limits.max_tokens_per_night, 500000);
      // Project-specific arrays applied
      assert.deepEqual(resolved.required_checks, ['tests']);
      assert.deepEqual(resolved.protected_paths, ['src/core/domain/**', '.env*']);
    } finally {
      cleanupTempConfig(filePath);
    }
  });

  // Test 8.5: Deep merge handles nested objects correctly
  it('deep merge handles nested objects (notifications, limits)', () => {
    const filePath = createTempConfig(VALID_CONFIG_YAML);
    try {
      const config = loadConfigFile(filePath);
      const resolved = resolveConfig(config, 'prototype');

      // Project overrides specific notification field
      assert.equal(resolved.notifications.on_task_complete, true);
      // Other notification fields preserved from defaults
      assert.equal(resolved.notifications.on_blocker, true);
      assert.equal(resolved.notifications.on_all_done, true);
      // Project overrides specific limit
      assert.equal(resolved.limits.max_tokens_per_night, 100000);
      // Other limits preserved from defaults
      assert.equal(resolved.limits.max_duration_hours, 6);
      assert.equal(resolved.limits.stop_before, '06:00');
      // on_failure overridden at project level
      assert.equal(resolved.on_failure, 'continue');
    } finally {
      cleanupTempConfig(filePath);
    }
  });
});

// Test 8.4: Task-level values override both project and global
describe('resolveConfig — task overrides', () => {
  it('task-level values override both project and global', () => {
    const filePath = createTempConfig(VALID_CONFIG_YAML);
    try {
      const config = loadConfigFile(filePath);
      const taskOverrides: TaskOverrides = {
        limits: { max_duration_hours: 1 },
      };
      const resolved = resolveConfig(config, 'deleggo', taskOverrides);

      // Task override wins over project (2) and global (6)
      assert.equal(resolved.limits.max_duration_hours, 1);
      // Project value for tokens preserved
      assert.equal(resolved.limits.max_tokens_per_night, 500000);
      // Project arrays still applied
      assert.deepEqual(resolved.required_checks, ['tests']);
    } finally {
      cleanupTempConfig(filePath);
    }
  });

  it('task overrides work without a project name', () => {
    const filePath = createTempConfig(VALID_CONFIG_YAML);
    try {
      const config = loadConfigFile(filePath);
      const taskOverrides: TaskOverrides = {
        merge: 'auto',
        notifications: { on_task_complete: true },
      };
      const resolved = resolveConfig(config, undefined, taskOverrides);

      assert.equal(resolved.merge, 'auto');
      assert.equal(resolved.notifications.on_task_complete, true);
      // Other defaults preserved
      assert.equal(resolved.on_failure, 'notify-and-wait');
      assert.equal(resolved.notifications.on_blocker, true);
    } finally {
      cleanupTempConfig(filePath);
    }
  });
});

// Test 8.8: Conservative preset applies correct values
describe('getPreset', () => {
  it('conservative preset returns correct values', () => {
    const preset = getPreset('conservative');

    assert.equal(preset.merge, 'never-auto');
    assert.equal(preset.branch_strategy, 'feature-branch');
    assert.equal(preset.on_failure, 'notify-and-wait');
    assert.equal(preset.autonomy, 'conservative');
  });

  // Test 8.9: Unsupported preset throws MVP restriction error
  it('balanced preset throws MVP restriction error', () => {
    assert.throws(
      () => getPreset('balanced'),
      (err: Error) => err.message.includes("Preset 'balanced' is not available in MVP"),
    );
  });

  it('yolo preset throws MVP restriction error', () => {
    assert.throws(
      () => getPreset('yolo'),
      (err: Error) => err.message.includes("Preset 'yolo' is not available in MVP"),
    );
  });

  it('returned preset is a deep copy — mutations do not corrupt the original', () => {
    const p1 = getPreset('conservative');
    p1.notifications.on_blocker = false;
    p1.limits.max_duration_hours = 99;

    const p2 = getPreset('conservative');
    assert.equal(p2.notifications.on_blocker, true);
    assert.equal(p2.limits.max_duration_hours, 6);
  });
});

// Test 8.10: Unrecognized project name falls back to defaults only
describe('resolveConfig — fallback behavior', () => {
  it('unrecognized project name falls back to defaults', () => {
    const filePath = createTempConfig(VALID_CONFIG_YAML);
    try {
      const config = loadConfigFile(filePath);
      const resolved = resolveConfig(config, 'nonexistent-project');

      assert.equal(resolved.autonomy, 'conservative');
      assert.equal(resolved.limits.max_duration_hours, 6);
      assert.equal(resolved.limits.max_tokens_per_night, 500000);
      assert.deepEqual(resolved.required_checks, []);
      assert.deepEqual(resolved.protected_paths, []);
    } finally {
      cleanupTempConfig(filePath);
    }
  });

  it('resolves defaults when no project specified', () => {
    const filePath = createTempConfig(VALID_CONFIG_YAML);
    try {
      const config = loadConfigFile(filePath);
      const resolved = resolveConfig(config);

      assert.equal(resolved.autonomy, 'conservative');
      assert.equal(resolved.branch_strategy, 'feature-branch');
      assert.equal(resolved.on_failure, 'notify-and-wait');
      assert.equal(resolved.merge, 'never-auto');
    } finally {
      cleanupTempConfig(filePath);
    }
  });

  it('task override with null clears a value', () => {
    const filePath = createTempConfig(VALID_CONFIG_YAML);
    try {
      const config = loadConfigFile(filePath);
      const taskOverrides = { on_failure: null } as unknown as TaskOverrides;
      const resolved = resolveConfig(config, undefined, taskOverrides);

      assert.equal(resolved.on_failure, null);
    } finally {
      cleanupTempConfig(filePath);
    }
  });
});
