/**
 * maskSecrets — Unit Tests
 *
 * Tests for log masking security gate.
 * Uses Node.js built-in test runner (node:test).
 *
 * Implementation: Story 1.4, Task 6.2
 */

import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';

import { maskSecrets } from './mask.js';

describe('maskSecrets', () => {
  let savedEnv: Record<string, string | undefined>;

  beforeEach(() => {
    savedEnv = {
      ANTHROPIC_API_KEY: process.env['ANTHROPIC_API_KEY'],
      GITHUB_TOKEN: process.env['GITHUB_TOKEN'],
    };
  });

  afterEach(() => {
    for (const [key, value] of Object.entries(savedEnv)) {
      if (value !== undefined) {
        process.env[key] = value;
      } else {
        delete process.env[key];
      }
    }
    for (const key of Object.keys(process.env)) {
      if (key.startsWith('CODYFT_SECRET_') && !(key in savedEnv)) {
        delete process.env[key];
      }
    }
  });

  it('masks known secret values in text', () => {
    process.env['ANTHROPIC_API_KEY'] = 'sk-ant-secret123';
    const result = maskSecrets('Using key sk-ant-secret123 for API call');
    assert.equal(result, 'Using key *** for API call');
  });

  it('masks multiple secrets in same string', () => {
    process.env['ANTHROPIC_API_KEY'] = 'sk-ant-key';
    process.env['GITHUB_TOKEN'] = 'ghp-token-val';
    const result = maskSecrets('Key: sk-ant-key, Token: ghp-token-val');
    assert.equal(result, 'Key: ***, Token: ***');
  });

  it('masks partial matches (substring)', () => {
    process.env['ANTHROPIC_API_KEY'] = 'secret';
    const result = maskSecrets('The word mysecretvalue contains secret');
    assert.equal(result, 'The word my***value contains ***');
  });

  it('returns unchanged text when no secrets loaded', () => {
    delete process.env['ANTHROPIC_API_KEY'];
    delete process.env['GITHUB_TOKEN'];
    const result = maskSecrets('Some text without secrets');
    assert.equal(result, 'Some text without secrets');
  });

  it('handles empty string input', () => {
    process.env['ANTHROPIC_API_KEY'] = 'sk-test';
    const result = maskSecrets('');
    assert.equal(result, '');
  });

  it('masks CODYFT_SECRET_* prefixed env vars', () => {
    process.env['CODYFT_SECRET_DB_PASS'] = 'dbpass123';
    const result = maskSecrets('Connecting with password dbpass123');
    assert.equal(result, 'Connecting with password ***');
  });

  it('masks longer secrets first to prevent partial replacement', () => {
    process.env['ANTHROPIC_API_KEY'] = 'sk-ant';
    process.env['CODYFT_SECRET_LONG'] = 'sk-ant-longer-secret';
    const result = maskSecrets('Value: sk-ant-longer-secret');
    // The longer secret should be masked first, then the shorter one
    assert.ok(!result.includes('sk-ant'));
  });
});
