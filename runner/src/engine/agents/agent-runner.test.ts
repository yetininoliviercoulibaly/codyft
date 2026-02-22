/**
 * AgentRunner & CcRunner — Unit Tests
 *
 * Verifies CcRunner implements AgentRunner interface and all methods return correct types.
 * Uses Node.js built-in test runner (node:test).
 *
 * Implementation: Story 1.3, Task 10.1
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { CcRunner } from './cc-runner.js';
import type { AgentRunner, AgentConfig, ReviewConfig } from './agent-runner.js';
import type { SleepTask } from '../../types.js';

const STUB_TASK: SleepTask = {
  id: 'test-1',
  type: 'implement',
  description: 'Test task',
  repo: 'test/repo',
  branch_name: 'feature/test',
  status: 'queued',
};

const STUB_AGENT_CONFIG: AgentConfig = {
  model: 'claude-sonnet-4-6',
  maxTurns: 10,
  timeout: 60000,
  workingDirectory: '/tmp/test',
};

const STUB_REVIEW_CONFIG: ReviewConfig = {
  model: 'claude-sonnet-4-6',
  maxTurns: 5,
  targetPaths: ['src/'],
};

describe('CcRunner implements AgentRunner', () => {
  it('can be assigned to AgentRunner type', () => {
    const runner: AgentRunner = new CcRunner();
    assert.ok(runner);
  });

  it('execute() returns AgentResult with success=false (stub)', async () => {
    const runner = new CcRunner();
    const result = await runner.execute(STUB_TASK, STUB_AGENT_CONFIG);

    assert.equal(result.success, false);
    assert.equal(typeof result.output, 'string');
    assert.ok(result.output.includes('not yet implemented'));
    assert.ok(Array.isArray(result.filesChanged));
    assert.equal(result.filesChanged.length, 0);
    assert.equal(typeof result.tokenCount, 'number');
    assert.equal(typeof result.costEstimate, 'number');
  });

  it('review() returns ReviewResult with empty issues (stub)', async () => {
    const runner = new CcRunner();
    const result = await runner.review(['src/'], STUB_REVIEW_CONFIG);

    assert.ok(Array.isArray(result.issues));
    assert.equal(result.issues.length, 0);
    assert.equal(typeof result.confidenceLevel, 'string');
    assert.ok(Array.isArray(result.suggestions));
  });

  it('abort() resolves without error (stub)', async () => {
    const runner = new CcRunner();
    await assert.doesNotReject(() => runner.abort());
  });
});
