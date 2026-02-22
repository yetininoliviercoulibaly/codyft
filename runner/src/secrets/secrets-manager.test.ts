/**
 * SecretsManager — Unit Tests
 *
 * Tests for secure environment variable access.
 * Uses Node.js built-in test runner (node:test).
 *
 * Implementation: Story 1.4, Task 6.1
 */

import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';

import { SecretsManager } from './secrets-manager.js';

describe('SecretsManager', () => {
  let savedEnv: Record<string, string | undefined>;

  beforeEach(() => {
    savedEnv = {
      ANTHROPIC_API_KEY: process.env['ANTHROPIC_API_KEY'],
      GITHUB_TOKEN: process.env['GITHUB_TOKEN'],
    };
  });

  afterEach(() => {
    // Restore environment
    for (const [key, value] of Object.entries(savedEnv)) {
      if (value !== undefined) {
        process.env[key] = value;
      } else {
        delete process.env[key];
      }
    }
    // Clean up any test secrets
    for (const key of Object.keys(process.env)) {
      if (key.startsWith('CODYFT_SECRET_') && !(key in savedEnv)) {
        delete process.env[key];
      }
    }
  });

  it('getSecret returns env var value when set', () => {
    process.env['ANTHROPIC_API_KEY'] = 'sk-test-123';
    const mgr = new SecretsManager();
    assert.equal(mgr.getSecret('ANTHROPIC_API_KEY'), 'sk-test-123');
  });

  it('getSecret returns undefined when not set', () => {
    delete process.env['ANTHROPIC_API_KEY'];
    const mgr = new SecretsManager();
    assert.equal(mgr.getSecret('ANTHROPIC_API_KEY'), undefined);
  });

  it('getSecret returns undefined for empty string', () => {
    process.env['ANTHROPIC_API_KEY'] = '';
    const mgr = new SecretsManager();
    assert.equal(mgr.getSecret('ANTHROPIC_API_KEY'), undefined);
  });

  it('requireSecret throws when env var missing', () => {
    delete process.env['ANTHROPIC_API_KEY'];
    const mgr = new SecretsManager();
    assert.throws(
      () => mgr.requireSecret('ANTHROPIC_API_KEY'),
      (err: Error) => err.message.includes("Required secret 'ANTHROPIC_API_KEY' not found"),
    );
  });

  it('requireSecret returns value when env var present', () => {
    process.env['ANTHROPIC_API_KEY'] = 'sk-valid';
    const mgr = new SecretsManager();
    assert.equal(mgr.requireSecret('ANTHROPIC_API_KEY'), 'sk-valid');
  });

  it('getAnthropicKey delegates to requireSecret', () => {
    process.env['ANTHROPIC_API_KEY'] = 'sk-anthropic';
    const mgr = new SecretsManager();
    assert.equal(mgr.getAnthropicKey(), 'sk-anthropic');
  });

  it('getAnthropicKey throws when key missing', () => {
    delete process.env['ANTHROPIC_API_KEY'];
    const mgr = new SecretsManager();
    assert.throws(() => mgr.getAnthropicKey());
  });

  it('getGithubToken delegates to requireSecret', () => {
    process.env['GITHUB_TOKEN'] = 'ghp-token';
    const mgr = new SecretsManager();
    assert.equal(mgr.getGithubToken(), 'ghp-token');
  });

  it('getGithubToken throws when token missing', () => {
    delete process.env['GITHUB_TOKEN'];
    const mgr = new SecretsManager();
    assert.throws(() => mgr.getGithubToken());
  });

  it('listAvailableSecrets returns names of set secrets', () => {
    process.env['ANTHROPIC_API_KEY'] = 'sk-test';
    process.env['GITHUB_TOKEN'] = 'ghp-test';
    process.env['CODYFT_SECRET_CUSTOM'] = 'custom-val';
    const mgr = new SecretsManager();
    const available = mgr.listAvailableSecrets();

    assert.ok(available.includes('ANTHROPIC_API_KEY'));
    assert.ok(available.includes('GITHUB_TOKEN'));
    assert.ok(available.includes('CODYFT_SECRET_CUSTOM'));
  });

  it('listAvailableSecrets excludes unset secrets', () => {
    delete process.env['ANTHROPIC_API_KEY'];
    delete process.env['GITHUB_TOKEN'];
    const mgr = new SecretsManager();
    const available = mgr.listAvailableSecrets();

    assert.ok(!available.includes('ANTHROPIC_API_KEY'));
    assert.ok(!available.includes('GITHUB_TOKEN'));
  });
});
