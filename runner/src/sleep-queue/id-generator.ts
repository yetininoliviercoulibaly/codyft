/**
 * Sleep Queue — Task ID Generator
 *
 * Generates sequential IDs in format: codyft-YYYY-MM-DD-NNN
 * Counter resets when a new date is encountered.
 *
 * Lifecycle: Module-level state is acceptable for Phase 0 (single task per
 * process invocation). If the module is ever loaded in a long-lived process,
 * call resetCounters() between logical runs to avoid stale state.
 *
 * Implementation: Story 2.1, Task 2
 */

/**
 * Module-level counter map keyed by date string.
 * @internal Cleared automatically only via resetCounters().
 */
const countersByDate = new Map<string, number>();

/**
 * Format a Date as YYYY-MM-DD.
 */
function formatDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Generate a unique task ID for the given date.
 *
 * Format: codyft-YYYY-MM-DD-NNN (NNN = zero-padded 3-digit counter starting at 001).
 * Synchronous, no I/O. Mutates module-level counter state.
 *
 * @param date - Optional date for testing. Defaults to current date.
 * @returns A unique task ID string.
 */
export function generateTaskId(date?: Date): string {
  const d = date ?? new Date();
  const dateStr = formatDate(d);
  const current = countersByDate.get(dateStr) ?? 0;
  const next = current + 1;
  countersByDate.set(dateStr, next);
  return `codyft-${dateStr}-${String(next).padStart(3, '0')}`;
}

/**
 * Reset all counters. Exposed for testing only.
 */
export function resetCounters(): void {
  countersByDate.clear();
}
