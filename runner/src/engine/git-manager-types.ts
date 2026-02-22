/**
 * Night Engine — Git Manager Types
 *
 * Types specific to git-manager operations: clone, commit, cleanup, rollback.
 * Domain types (SleepTask) are imported from ../types.ts.
 *
 * Implementation: Story 2.2, Task 1
 */

/**
 * Result of the prepare (clone + branch) operation.
 */
export interface GitPrepareResult {
  workingDirectory: string;
  branch: string;
  cloneSuccess: boolean;
  error?: string;
}

/**
 * Result of the commit + push operation.
 */
export interface GitCommitResult {
  commitHash: string;
  branch: string;
  pushed: boolean;
  error?: string;
}

/**
 * Result of the rollback (reset + clean) operation.
 */
export interface GitRollbackResult {
  success: boolean;
  error?: string;
}

/**
 * Result of the cleanup (directory removal) operation.
 */
export interface GitCleanupResult {
  cleaned: boolean;
  directory: string;
  error?: string;
}
