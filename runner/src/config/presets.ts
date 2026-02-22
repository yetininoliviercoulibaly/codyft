/**
 * Config Presets — Behavior Templates
 *
 * Built-in presets provide baseline configuration values.
 * MVP only supports 'conservative'. 'balanced' and 'yolo' are reserved for Phase 1.
 *
 * Presets are applied as the FIRST layer in the merge chain:
 * preset → defaults → project → task overrides
 *
 * Implementation: Story 1.2
 */

import type { GlobalConfig, PresetName } from './types.js';

const CONSERVATIVE_PRESET: GlobalConfig = {
  autonomy: 'conservative',
  branch_strategy: 'feature-branch',
  on_failure: 'notify-and-wait',
  merge: 'never-auto',
  notifications: {
    on_task_complete: false,
    on_blocker: true,
    on_all_done: true,
  },
  limits: {
    max_tokens_per_night: 500_000,
    max_duration_hours: 6,
    stop_before: '06:00',
  },
};

/**
 * Get the baseline configuration values for a named preset.
 *
 * @param name - The preset name to look up.
 * @returns The preset's baseline GlobalConfig values.
 * @throws If a non-MVP preset is requested.
 */
export function getPreset(name: PresetName): GlobalConfig {
  if (name === 'conservative') {
    return {
      ...CONSERVATIVE_PRESET,
      notifications: { ...CONSERVATIVE_PRESET.notifications },
      limits: { ...CONSERVATIVE_PRESET.limits },
    };
  }

  throw new Error(
    `Preset '${name}' is not available in MVP — only 'conservative' is supported`,
  );
}
