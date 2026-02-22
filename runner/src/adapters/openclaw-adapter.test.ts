/**
 * OpenClawAdapter — Unit Tests
 *
 * Tests for OpenClaw messaging adapter with secrets masking.
 * Uses Node.js built-in test runner (node:test).
 *
 * Implementation: Story 1.4, Task 6.3
 */

import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';

import { OpenClawAdapter } from './openclaw-adapter.js';

const VALID_CONTEXT = JSON.stringify({
  channel: 'telegram',
  message: {
    text: 'Lance DELG-042 sur deleggo, mode strict',
    from: 'Olivier',
    timestamp: '2026-02-20T23:30:00Z',
    messageId: 'msg_abc123',
  },
  skill: {
    name: 'codyft',
    version: '0.1.0',
  },
});

describe('OpenClawAdapter.receiveMessage', () => {
  it('parses valid OPENCLAW_CONTEXT JSON', async () => {
    const adapter = new OpenClawAdapter(VALID_CONTEXT);
    const msg = await adapter.receiveMessage();

    assert.notEqual(msg, null);
    assert.equal(msg!.id, 'msg_abc123');
    assert.equal(msg!.raw, 'Lance DELG-042 sur deleggo, mode strict');
    assert.equal(msg!.source, 'telegram');
    assert.ok(msg!.timestamp instanceof Date);
    assert.equal(msg!.metadata?.from, 'Olivier');
  });

  it('returns null when context is empty JSON', async () => {
    const adapter = new OpenClawAdapter('{}');
    const msg = await adapter.receiveMessage();
    assert.equal(msg, null);
  });

  it('returns null when context is invalid JSON', async () => {
    const adapter = new OpenClawAdapter('not-json');
    const msg = await adapter.receiveMessage();
    assert.equal(msg, null);
  });

  it('returns null when message has no text', async () => {
    const context = JSON.stringify({ channel: 'telegram', message: { from: 'Olivier' } });
    const adapter = new OpenClawAdapter(context);
    const msg = await adapter.receiveMessage();
    assert.equal(msg, null);
  });
});

describe('OpenClawAdapter.sendMessage', () => {
  let savedEnv: Record<string, string | undefined>;
  let stdoutData: string[];
  let originalWrite: typeof process.stdout.write;

  beforeEach(() => {
    savedEnv = { ANTHROPIC_API_KEY: process.env['ANTHROPIC_API_KEY'] };
    stdoutData = [];
    originalWrite = process.stdout.write;
    process.stdout.write = ((data: string) => {
      stdoutData.push(data);
      return true;
    }) as typeof process.stdout.write;
  });

  afterEach(() => {
    process.stdout.write = originalWrite;
    for (const [key, value] of Object.entries(savedEnv)) {
      if (value !== undefined) {
        process.env[key] = value;
      } else {
        delete process.env[key];
      }
    }
  });

  it('outputs masked JSON to stdout', async () => {
    const adapter = new OpenClawAdapter(VALID_CONTEXT);
    await adapter.sendMessage({ content: 'Task started' });

    assert.equal(stdoutData.length, 1);
    const parsed = JSON.parse(stdoutData[0].trim());
    assert.equal(parsed.type, 'message');
    assert.equal(parsed.content, 'Task started');
  });

  it('never outputs raw secrets', async () => {
    process.env['ANTHROPIC_API_KEY'] = 'sk-super-secret-key';
    const adapter = new OpenClawAdapter(VALID_CONTEXT);
    await adapter.sendMessage({ content: 'Using key sk-super-secret-key for execution' });

    const output = stdoutData[0];
    assert.ok(!output.includes('sk-super-secret-key'), 'Secret should be masked');
    assert.ok(output.includes('***'), 'Should contain mask placeholder');
  });
});

describe('OpenClawAdapter.acknowledge', () => {
  let stdoutData: string[];
  let originalWrite: typeof process.stdout.write;

  beforeEach(() => {
    stdoutData = [];
    originalWrite = process.stdout.write;
    process.stdout.write = ((data: string) => {
      stdoutData.push(data);
      return true;
    }) as typeof process.stdout.write;
  });

  afterEach(() => {
    process.stdout.write = originalWrite;
  });

  it('outputs ack JSON to stdout', async () => {
    const adapter = new OpenClawAdapter(VALID_CONTEXT);
    await adapter.acknowledge('msg_abc123');

    assert.equal(stdoutData.length, 1);
    const parsed = JSON.parse(stdoutData[0].trim());
    assert.equal(parsed.type, 'ack');
    assert.equal(parsed.messageId, 'msg_abc123');
  });
});
