/**
 * Log Masking Utility — Security Gate
 *
 * Replaces all known secret values in text with '***'.
 * MUST be called before ANY log output or message send.
 *
 * Implementation: Story 1.4, Task 2
 */

import { KNOWN_SECRETS, SECRET_PREFIX } from '../secrets/secrets-manager.js';

/**
 * Collect all current secret values from environment.
 * Returns values sorted by length descending so longer secrets are masked first
 * (prevents partial replacement issues).
 */
function collectSecretValues(): string[] {
  const values: string[] = [];

  for (const name of KNOWN_SECRETS) {
    const value = process.env[name];
    if (value !== undefined && value.length > 0) {
      values.push(value);
    }
  }

  for (const key of Object.keys(process.env)) {
    if (key.startsWith(SECRET_PREFIX)) {
      const value = process.env[key];
      if (value !== undefined && value.length > 0) {
        values.push(value);
      }
    }
  }

  // Sort longest first to prevent partial matches
  return values.sort((a, b) => b.length - a.length);
}

/**
 * Mask all known secret values in the input text.
 *
 * Replaces every occurrence (including partial/substring matches) of any
 * secret value with `***`. If no secrets are loaded, returns text unchanged.
 *
 * @param text - The text to mask.
 * @returns The masked text with all secret values replaced by `***`.
 */
export function maskSecrets(text: string): string {
  const secrets = collectSecretValues();

  if (secrets.length === 0) {
    return text;
  }

  let masked = text;
  for (const secret of secrets) {
    // Use split+join for global replacement without regex escaping issues
    masked = masked.split(secret).join('***');
  }

  return masked;
}
