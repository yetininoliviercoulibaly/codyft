/**
 * cc-runner — Claude Code CLI Implementation
 *
 * Default AgentRunner implementation wrapping Claude Code CLI subprocess.
 * This is a typed stub — full implementation in Story 2.3.
 *
 * Implementation: Story 1.3, Task 3
 */

import type { SleepTask, AgentResult, ReviewResult } from '../../types.js';
import type { AgentRunner, AgentConfig, ReviewConfig } from './agent-runner.js';

/**
 * Claude Code CLI agent runner.
 *
 * Wraps `claude` CLI as a child process for task execution and code review.
 * Currently a stub — returns placeholder results until Story 2.3.
 */
export class CcRunner implements AgentRunner {
  async execute(_task: SleepTask, _config: AgentConfig): Promise<AgentResult> {
    return {
      success: false,
      output: 'cc-runner not yet implemented — see Story 2.3',
      filesChanged: [],
      tokenCount: 0,
      costEstimate: 0,
      error: 'Not implemented',
    };
  }

  async review(_paths: string[], _config: ReviewConfig): Promise<ReviewResult> {
    return {
      issues: [],
      confidenceLevel: 'low',
      suggestions: [],
    };
  }

  async abort(): Promise<void> {
    // Stub — full implementation in Story 2.3
  }
}
