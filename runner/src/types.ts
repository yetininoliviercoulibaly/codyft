/**
 * Shared Domain Types
 *
 * Project-wide types consumed by agents, adapters, modes, and the orchestrator.
 * Single source of truth for core domain interfaces.
 *
 * Implementation: Story 1.3, Task 1
 */

/** Possible states a task can be in during its lifecycle. */
export type TaskStatus = 'queued' | 'running' | 'success' | 'partial' | 'failed' | 'skipped';

/** Execution strategy for a task. */
export type TaskType = 'implement' | 'review-only';

/**
 * A task queued for overnight execution by the Night Engine.
 */
export interface SleepTask {
  id: string;
  type: TaskType;
  description: string;
  repo: string;
  branch_name: string;
  status: TaskStatus;
  configOverrides?: Record<string, unknown>;
}

/**
 * Result returned by an AgentRunner after executing a task.
 */
export interface AgentResult {
  success: boolean;
  output: string;
  filesChanged: string[];
  tokenCount: number;
  costEstimate: number;
  error?: string;
}

/**
 * Result returned by an AgentRunner after reviewing code.
 */
export interface ReviewResult {
  issues: ReviewIssue[];
  confidenceLevel: 'high' | 'medium' | 'low';
  suggestions: string[];
}

/**
 * A single issue found during code review.
 */
export interface ReviewIssue {
  severity: 'critical' | 'warning' | 'info';
  file: string;
  line?: number;
  description: string;
}
