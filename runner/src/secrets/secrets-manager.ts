/**
 * Secrets Manager — Secure Environment Variable Access
 *
 * Single access point for runtime secrets injected via OpenClaw encrypted env vars.
 * Secrets are NEVER read from config files — only from process.env.
 *
 * Implementation: Story 1.4, Task 1
 */

/** Known secret environment variable names. */
export const KNOWN_SECRETS = ['ANTHROPIC_API_KEY', 'GITHUB_TOKEN'] as const;

/** Prefix for user-defined additional secrets. */
export const SECRET_PREFIX = 'CODYFT_SECRET_';

/**
 * Manages access to runtime secrets from environment variables.
 *
 * Reads fresh from `process.env` on each call — does not cache values.
 */
export class SecretsManager {
  /**
   * Get a secret value by environment variable name.
   * @returns The secret value, or `undefined` if not set.
   */
  getSecret(name: string): string | undefined {
    const value = process.env[name];
    return value !== undefined && value.length > 0 ? value : undefined;
  }

  /**
   * Get a required secret — throws if missing.
   * @throws If the environment variable is not set or empty.
   */
  requireSecret(name: string): string {
    const value = this.getSecret(name);
    if (value === undefined) {
      throw new Error(
        `Required secret '${name}' not found in environment. Ensure it is set via OpenClaw encrypted env vars.`,
      );
    }
    return value;
  }

  /** Get the Anthropic API key (required for Claude Code CLI). */
  getAnthropicKey(): string {
    return this.requireSecret('ANTHROPIC_API_KEY');
  }

  /** Get the GitHub token (required for git push and PR creation). */
  getGithubToken(): string {
    return this.requireSecret('GITHUB_TOKEN');
  }

  /**
   * List names of known secret env vars that are currently set.
   * For diagnostics only — NEVER logs values.
   */
  listAvailableSecrets(): string[] {
    const available: string[] = [];

    for (const name of KNOWN_SECRETS) {
      if (this.getSecret(name) !== undefined) {
        available.push(name);
      }
    }

    for (const key of Object.keys(process.env)) {
      if (key.startsWith(SECRET_PREFIX) && this.getSecret(key) !== undefined) {
        available.push(key);
      }
    }

    return available;
  }
}
