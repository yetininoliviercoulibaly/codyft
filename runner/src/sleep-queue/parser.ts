/**
 * Sleep Queue — Task Parser
 *
 * Parses YAML task files into validated SleepTask objects.
 * Uses discriminated union ParseResult for type-safe error handling.
 *
 * Implementation: Story 2.1, Tasks 3-5
 */

import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import type { SleepTask, TaskType } from '../types.js';
import type { RawTaskInput, ParseResult, TaskFileSchema } from './types.js';
import { generateTaskId } from './id-generator.js';

/** Valid task types matching the TaskType union. */
const VALID_TASK_TYPES: readonly string[] = ['implement', 'review-only'];

/**
 * Pattern for valid git branch name characters.
 * Rejects: spaces, `..` sequences, leading/trailing `/` or `.`, consecutive `//`.
 */
const BRANCH_NAME_PATTERN = /^(?!\.)(?!\/)(?!.*\.\.)(?!.*\/\/)[a-zA-Z0-9._\/-]+(?<!\.)(?<!\/)$/;

/**
 * Read and parse a YAML task file.
 *
 * @param filePath - Path to the YAML task file.
 * @returns Parsed TaskFileSchema object.
 * @throws Error if file not found or YAML is malformed.
 */
export function readTaskFile(filePath: string): TaskFileSchema {
  let content: string;
  try {
    content = readFileSync(filePath, 'utf-8');
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    if (code === 'ENOENT') {
      throw new Error(`Task file not found: ${filePath}`);
    }
    throw new Error(`Failed to read task file: ${(err as Error).message}`);
  }

  let parsed: unknown;
  try {
    parsed = parse(content);
  } catch (err) {
    throw new Error(`Malformed YAML in ${filePath}: ${(err as Error).message}`);
  }

  if (
    parsed === null ||
    parsed === undefined ||
    typeof parsed !== 'object' ||
    !('task' in parsed)
  ) {
    throw new Error(
      `Invalid task file structure: missing top-level "task" key in ${filePath}`,
    );
  }

  const taskValue = (parsed as Record<string, unknown>).task;
  if (taskValue === null || typeof taskValue !== 'object' || Array.isArray(taskValue)) {
    throw new Error(
      `Invalid task file structure: "task" must be an object in ${filePath}`,
    );
  }

  return parsed as TaskFileSchema;
}

/**
 * Validate raw task input fields.
 * Returns an array of error strings (empty = valid).
 * Collects ALL errors before returning.
 *
 * @param raw - Raw task input from YAML.
 * @returns Array of validation error strings.
 */
export function validateTaskInput(raw: RawTaskInput): string[] {
  const errors: string[] = [];

  // Required: description (non-empty string)
  if (raw.description === undefined || raw.description === null) {
    errors.push('Missing required field: description');
  } else if (typeof raw.description !== 'string' || raw.description.trim() === '') {
    errors.push('Missing required field: description');
  }

  // Required: repo (non-empty string, must contain '/')
  if (raw.repo === undefined || raw.repo === null) {
    errors.push('Missing required field: repo');
  } else if (typeof raw.repo !== 'string' || raw.repo.trim() === '') {
    errors.push('Missing required field: repo');
  } else if (!raw.repo.includes('/')) {
    errors.push(`repo must be in 'owner/repo' or URL format: ${raw.repo}`);
  }

  // Required: branch_name (non-empty string, valid chars)
  if (raw.branch_name === undefined || raw.branch_name === null) {
    errors.push('Missing required field: branch_name');
  } else if (typeof raw.branch_name !== 'string' || raw.branch_name.trim() === '') {
    errors.push('Missing required field: branch_name');
  } else if (!BRANCH_NAME_PATTERN.test(raw.branch_name)) {
    errors.push(`branch_name contains invalid characters: ${raw.branch_name}`);
  }

  // Optional: type (must be valid TaskType if specified)
  if (raw.type !== undefined && raw.type !== null) {
    if (typeof raw.type !== 'string' || !VALID_TASK_TYPES.includes(raw.type)) {
      errors.push(
        `Invalid task type: "${String(raw.type)}". Must be one of: ${VALID_TASK_TYPES.join(', ')}`,
      );
    }
  }

  // Optional: config (must be plain object if specified)
  if (raw.config !== undefined && raw.config !== null) {
    if (
      typeof raw.config !== 'object' ||
      Array.isArray(raw.config)
    ) {
      errors.push('config must be an object if specified');
    }
  }

  return errors;
}

/**
 * Parse a YAML task file into a validated SleepTask.
 *
 * This is the primary public API of the parser.
 *
 * @param filePath - Path to the YAML task file.
 * @returns ParseResult — discriminated union with ok:true/false.
 */
export function parseTaskFile(filePath: string): ParseResult {
  let schema: TaskFileSchema;
  try {
    schema = readTaskFile(filePath);
  } catch (err) {
    return { ok: false, errors: [`Failed to read task file: ${(err as Error).message}`] };
  }

  const raw = schema.task;
  const errors = validateTaskInput(raw);

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  const task: SleepTask = {
    id: generateTaskId(),
    type: (raw.type as TaskType) ?? 'implement',
    description: raw.description as string,
    repo: raw.repo as string,
    branch_name: raw.branch_name as string,
    status: 'queued',
    configOverrides: raw.config !== undefined && raw.config !== null
      ? (raw.config as Record<string, unknown>)
      : undefined,
  };

  return { ok: true, task };
}
