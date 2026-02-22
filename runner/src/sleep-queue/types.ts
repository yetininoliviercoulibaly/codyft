/**
 * Sleep Queue — Parser Types
 *
 * Types specific to YAML task file parsing and validation.
 * Domain types (SleepTask, TaskType, TaskStatus) are imported from ../types.ts.
 *
 * Implementation: Story 2.1, Task 1
 */

import type { SleepTask } from '../types.js';

/**
 * Raw shape of a single task entry in the YAML file before validation.
 * All fields are `unknown` because we haven't validated them yet.
 */
export interface RawTaskInput {
  type?: unknown;
  description?: unknown;
  repo?: unknown;
  branch_name?: unknown;
  config?: unknown;
}

/**
 * Discriminated union for type-safe parse results.
 * ok: true → task is valid and ready for queuing.
 * ok: false → errors contains validation failure details.
 */
export type ParseResult =
  | { ok: true; task: SleepTask }
  | { ok: false; errors: string[] };

/**
 * Top-level shape of a task YAML file.
 * Phase 0 constraint (FR-A1): single task per file.
 */
export interface TaskFileSchema {
  task: RawTaskInput;
}
