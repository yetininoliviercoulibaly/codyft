/**
 * MessagingAdapter — Unit Tests
 *
 * Verifies both adapters implement MessagingAdapter and return correct types.
 * Tests StandaloneAdapter.sendMessage writes to stdout.
 * Uses Node.js built-in test runner (node:test).
 *
 * Implementation: Story 1.3, Task 10.2–10.3
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { OpenClawAdapter } from './openclaw-adapter.js';
import { StandaloneAdapter } from './standalone-adapter.js';
import type { MessagingAdapter, OutgoingMessage } from './messaging-adapter.js';

describe('OpenClawAdapter implements MessagingAdapter', () => {
  it('can be assigned to MessagingAdapter type', () => {
    const adapter: MessagingAdapter = new OpenClawAdapter('{}');
    assert.ok(adapter);
  });

  it('receiveMessage() returns null for empty context', async () => {
    const adapter = new OpenClawAdapter('{}');
    const msg = await adapter.receiveMessage();
    assert.equal(msg, null);
  });

  it('sendMessage() resolves without error', async () => {
    const originalWrite = process.stdout.write;
    process.stdout.write = (() => true) as typeof process.stdout.write;
    try {
      const adapter = new OpenClawAdapter('{}');
      const message: OutgoingMessage = { content: 'test' };
      await assert.doesNotReject(() => adapter.sendMessage(message));
    } finally {
      process.stdout.write = originalWrite;
    }
  });

  it('acknowledge() resolves without error', async () => {
    const originalWrite = process.stdout.write;
    process.stdout.write = (() => true) as typeof process.stdout.write;
    try {
      const adapter = new OpenClawAdapter('{}');
      await assert.doesNotReject(() => adapter.acknowledge('msg-1'));
    } finally {
      process.stdout.write = originalWrite;
    }
  });
});

describe('StandaloneAdapter implements MessagingAdapter', () => {
  it('can be assigned to MessagingAdapter type', () => {
    const adapter: MessagingAdapter = new StandaloneAdapter();
    assert.ok(adapter);
  });

  it('receiveMessage() returns null (standalone has no incoming messages)', async () => {
    const adapter = new StandaloneAdapter();
    const msg = await adapter.receiveMessage();
    assert.equal(msg, null);
  });

  it('sendMessage() writes content to stdout for text format', async () => {
    const adapter = new StandaloneAdapter();
    const logs: string[] = [];
    const originalLog = console.log;
    console.log = (...args: unknown[]) => { logs.push(String(args[0])); };

    try {
      await adapter.sendMessage({ content: 'hello from standalone' });
      assert.equal(logs.length, 1);
      assert.equal(logs[0], 'hello from standalone');
    } finally {
      console.log = originalLog;
    }
  });

  it('sendMessage() prefixes markdown content with [md]', async () => {
    const adapter = new StandaloneAdapter();
    const logs: string[] = [];
    const originalLog = console.log;
    console.log = (...args: unknown[]) => { logs.push(String(args[0])); };

    try {
      await adapter.sendMessage({ content: '# Report', format: 'markdown' });
      assert.equal(logs.length, 1);
      assert.equal(logs[0], '[md] # Report');
    } finally {
      console.log = originalLog;
    }
  });

  it('acknowledge() resolves without error (no-op)', async () => {
    const adapter = new StandaloneAdapter();
    await assert.doesNotReject(() => adapter.acknowledge('msg-1'));
  });
});
