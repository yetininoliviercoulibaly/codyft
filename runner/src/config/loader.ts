/**
 * Config Loader — 3-Level Inheritance
 *
 * Loads codyft.config.yml and merges configuration across 3 levels:
 * Preset → Global defaults → Project overrides → Task overrides.
 *
 * Implementation: Story 1.2
 */

import { readFileSync, accessSync, constants } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { parse } from 'yaml';

import type {
  CodyftConfigFile,
  GlobalConfig,
  ProjectConfig,
  ResolvedTaskConfig,
  TaskOverrides,
} from './types.js';
import { getPreset } from './presets.js';

const CONFIG_FILENAME = 'codyft.config.yml';

/**
 * Deep-merge two plain objects. Source values override target values.
 * - Nested plain objects are recursively merged.
 * - Arrays are replaced entirely (not concatenated).
 * - null explicitly clears a value.
 * - undefined/missing keys are skipped.
 */
function deepMerge(
  target: Record<string, unknown>,
  source: Record<string, unknown>,
): Record<string, unknown> {
  const result: Record<string, unknown> = { ...target };

  for (const key of Object.keys(source)) {
    const sourceVal = source[key];

    if (sourceVal === undefined) {
      continue;
    }

    if (sourceVal === null) {
      result[key] = null;
      continue;
    }

    if (Array.isArray(sourceVal)) {
      result[key] = [...sourceVal];
      continue;
    }

    const targetVal = result[key];
    if (
      typeof sourceVal === 'object' &&
      typeof targetVal === 'object' &&
      targetVal !== null &&
      !Array.isArray(targetVal)
    ) {
      result[key] = deepMerge(
        targetVal as Record<string, unknown>,
        sourceVal as Record<string, unknown>,
      );
      continue;
    }

    result[key] = sourceVal;
  }

  return result;
}

/**
 * Find config file by walking up from startDir to filesystem root.
 */
function findConfigFile(startDir: string): string | null {
  let current = resolve(startDir);
  const root = resolve(current, '/');

  while (true) {
    const candidate = resolve(current, CONFIG_FILENAME);
    try {
      accessSync(candidate, constants.R_OK);
      return candidate;
    } catch {
      // File not found or not readable, walk up
    }

    if (current === root) {
      return null;
    }

    current = dirname(current);
  }
}

/**
 * Load and parse a codyft.config.yml file.
 *
 * @param configPath - Explicit path to config file. If omitted, searches
 *   from CWD upward for `codyft.config.yml`.
 * @returns Parsed config file contents.
 * @throws If no config file found or `defaults` section is missing.
 */
export function loadConfigFile(configPath?: string): CodyftConfigFile {
  let filePath: string;

  if (configPath) {
    filePath = resolve(configPath);
  } else {
    const found = findConfigFile(process.cwd());
    if (!found) {
      throw new Error(
        `Config file not found: searched for '${CONFIG_FILENAME}' from '${process.cwd()}' to filesystem root.`,
      );
    }
    filePath = found;
  }

  let content: string;
  try {
    content = readFileSync(filePath, 'utf-8');
  } catch (err) {
    throw new Error(
      `Failed to read config file '${filePath}': ${err instanceof Error ? err.message : String(err)}`,
    );
  }

  const parsed = parse(content) as Record<string, unknown>;

  if (!parsed || typeof parsed !== 'object' || !('defaults' in parsed)) {
    throw new Error(
      `Invalid config file '${filePath}': missing required 'defaults' section.`,
    );
  }

  return parsed as unknown as CodyftConfigFile;
}

/**
 * Resolve a fully merged configuration for a specific project and task.
 *
 * Merge chain: preset → defaults → project → task overrides.
 *
 * @param config - The loaded config file.
 * @param projectName - Project name to look up in `projects` section.
 * @param taskOverrides - Optional task-level inline overrides.
 * @returns Fully resolved config with all fields guaranteed present.
 */
export function resolveConfig(
  config: CodyftConfigFile,
  projectName?: string,
  taskOverrides?: TaskOverrides,
): ResolvedTaskConfig {
  // Layer 0: Preset baseline
  const presetValues = getPreset(config.defaults.autonomy);
  const base: Record<string, unknown> = {
    ...presetValues,
    required_checks: [] as string[],
    protected_paths: [] as string[],
  };

  // Layer 1: Global defaults (merge over preset baseline)
  let resolved = deepMerge(base, config.defaults as unknown as Record<string, unknown>);

  // Layer 2: Project overrides (if project exists)
  if (projectName && config.projects?.[projectName]) {
    const projectConfig: ProjectConfig = config.projects[projectName];
    resolved = deepMerge(resolved, projectConfig as unknown as Record<string, unknown>);
  }

  // Layer 3: Task overrides (if provided)
  if (taskOverrides) {
    resolved = deepMerge(resolved, taskOverrides as unknown as Record<string, unknown>);
  }

  return resolved as unknown as ResolvedTaskConfig;
}
