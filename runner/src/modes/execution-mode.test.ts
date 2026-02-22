/**
 * ExecutionMode — Unit Tests
 *
 * Verifies both modes implement ExecutionMode and return correct types.
 * Tests StandaloneMode.isAvailable, GatewayMode.isAvailable, GatewayMode.sendPrompt.
 * Uses Node.js built-in test runner (node:test).
 *
 * Implementation: Story 1.3, Task 10.4–10.7
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { StandaloneMode } from './standalone.js';
import { GatewayMode } from './gateway.js';
import type { ExecutionMode, LlmRequest } from './execution-mode.js';

const STUB_REQUEST: LlmRequest = {
  prompt: 'test prompt',
  model: 'claude-sonnet-4-6',
  maxTokens: 1000,
};

describe('StandaloneMode implements ExecutionMode', () => {
  it('can be assigned to ExecutionMode type', () => {
    const mode: ExecutionMode = new StandaloneMode();
    assert.ok(mode);
  });

  it('getName() returns "standalone"', () => {
    const mode = new StandaloneMode();
    assert.equal(mode.getName(), 'standalone');
  });

  it('isAvailable() returns boolean based on ANTHROPIC_API_KEY env var', async () => {
    const mode = new StandaloneMode();

    // Save and clear env var
    const original = process.env['ANTHROPIC_API_KEY'];
    delete process.env['ANTHROPIC_API_KEY'];

    const withoutKey = await mode.isAvailable();
    assert.equal(withoutKey, false);

    // Set env var
    process.env['ANTHROPIC_API_KEY'] = 'sk-test-key';
    const withKey = await mode.isAvailable();
    assert.equal(withKey, true);

    // Test empty string
    process.env['ANTHROPIC_API_KEY'] = '';
    const withEmpty = await mode.isAvailable();
    assert.equal(withEmpty, false);

    // Restore
    if (original !== undefined) {
      process.env['ANTHROPIC_API_KEY'] = original;
    } else {
      delete process.env['ANTHROPIC_API_KEY'];
    }
  });

  it('sendPrompt() returns placeholder LlmResponse', async () => {
    const mode = new StandaloneMode();
    const result = await mode.sendPrompt(STUB_REQUEST);

    assert.equal(typeof result.content, 'string');
    assert.equal(typeof result.tokensUsed, 'number');
    assert.equal(typeof result.costEstimate, 'number');
    assert.equal(typeof result.model, 'string');
  });
});

describe('GatewayMode implements ExecutionMode', () => {
  it('can be assigned to ExecutionMode type', () => {
    const mode: ExecutionMode = new GatewayMode();
    assert.ok(mode);
  });

  it('getName() returns "gateway"', () => {
    const mode = new GatewayMode();
    assert.equal(mode.getName(), 'gateway');
  });

  it('isAvailable() returns false (not available in MVP)', async () => {
    const mode = new GatewayMode();
    const available = await mode.isAvailable();
    assert.equal(available, false);
  });

  it('sendPrompt() throws error (not implemented)', async () => {
    const mode = new GatewayMode();
    await assert.rejects(
      () => mode.sendPrompt(STUB_REQUEST),
      (err: Error) => err.message.includes('Gateway mode not yet implemented'),
    );
  });
});
