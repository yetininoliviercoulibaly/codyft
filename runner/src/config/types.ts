/**
 * Configuration System — TypeScript Interfaces
 *
 * Defines the shape of the 3-level configuration inheritance system:
 * Preset → Global defaults → Project overrides → Task overrides
 *
 * Implementation: Story 1.2
 */

/** Available preset names. MVP only supports 'conservative'. */
export type PresetName = 'conservative' | 'balanced' | 'yolo';

/** Notification settings for task lifecycle events. */
export interface NotificationConfig {
  on_task_complete: boolean;
  on_blocker: boolean;
  on_all_done: boolean;
}

/** Resource and time limits for execution. */
export interface LimitsConfig {
  max_tokens_per_night: number;
  max_duration_hours: number;
  stop_before: string;
}

/**
 * Global configuration — the `defaults` section of codyft.config.yml.
 * All fields are required at this level (they define the baseline).
 */
export interface GlobalConfig {
  autonomy: PresetName;
  branch_strategy: string;
  on_failure: string;
  merge: string;
  notifications: NotificationConfig;
  limits: LimitsConfig;
}

/**
 * Per-project configuration overrides.
 * All fields are optional — only specified fields override the global defaults.
 */
export interface ProjectConfig {
  autonomy?: PresetName;
  branch_strategy?: string;
  on_failure?: string;
  merge?: string;
  notifications?: Partial<NotificationConfig>;
  limits?: Partial<LimitsConfig>;
  required_checks?: string[];
  protected_paths?: string[];
}

/**
 * Task-level inline overrides.
 * All fields are optional — only specified fields override the resolved config.
 */
export interface TaskOverrides {
  autonomy?: PresetName;
  branch_strategy?: string;
  on_failure?: string;
  merge?: string;
  notifications?: Partial<NotificationConfig>;
  limits?: Partial<LimitsConfig>;
  required_checks?: string[];
  protected_paths?: string[];
}

/**
 * Fully resolved configuration for a specific task execution.
 * All fields are guaranteed to be present after 3-level merge.
 */
export interface ResolvedTaskConfig {
  autonomy: PresetName;
  branch_strategy: string;
  on_failure: string;
  merge: string;
  notifications: NotificationConfig;
  limits: LimitsConfig;
  required_checks: string[];
  protected_paths: string[];
}

/**
 * Root shape of the codyft.config.yml file.
 */
export interface CodyftConfigFile {
  defaults: GlobalConfig;
  projects?: Record<string, ProjectConfig>;
}
