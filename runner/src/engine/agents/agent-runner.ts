/**
 * AgentRunner — Abstract Interface
 *
 * Agent-agnostic interface for executing coding agents.
 * The Night Engine depends on this interface, not on concrete implementations.
 *
 * Implementation: Story 1.3, Task 2
 */

import type { SleepTask, AgentResult, ReviewResult } from '../../types.js';

/**
 * Configuration for agent task execution.
 */
export interface AgentConfig {
  model: string;
  maxTurns: number;
  timeout: number;
  workingDirectory: string;
}

/**
 * Configuration for agent code review.
 */
export interface ReviewConfig {
  model: string;
  maxTurns: number;
  targetPaths: string[];
}

/**
 * Abstract interface for coding agent execution.
 *
 * Implementations wrap a specific coding agent (e.g., Claude Code CLI).
 * The orchestrator calls these methods without knowing which agent is active.
 */
export interface AgentRunner {
  execute(task: SleepTask, config: AgentConfig): Promise<AgentResult>;
  review(paths: string[], config: ReviewConfig): Promise<ReviewResult>;
  abort(): Promise<void>;
}
