/**
 * Standalone Mode — Local API Keys
 *
 * Direct LLM API calls using locally provided keys.
 * In MVP, cc-runner invokes Claude Code CLI as a subprocess directly —
 * the mode interface exists for future agents that call LLM APIs programmatically.
 *
 * Implementation: Story 1.3, Task 8
 */

import type { ExecutionMode, LlmRequest, LlmResponse } from './execution-mode.js';

/**
 * Standalone execution mode using local API keys.
 *
 * Checks for `ANTHROPIC_API_KEY` to determine availability.
 * Prompt relay is a placeholder — cc-runner uses subprocess directly in MVP.
 */
export class StandaloneMode implements ExecutionMode {
  async sendPrompt(_request: LlmRequest): Promise<LlmResponse> {
    // Placeholder — cc-runner uses subprocess directly in MVP
    return {
      content: '',
      tokensUsed: 0,
      costEstimate: 0,
      model: '',
    };
  }

  async isAvailable(): Promise<boolean> {
    return typeof process.env['ANTHROPIC_API_KEY'] === 'string' &&
      process.env['ANTHROPIC_API_KEY'].length > 0;
  }

  getName(): string {
    return 'standalone';
  }
}
