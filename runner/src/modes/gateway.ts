/**
 * Gateway Mode — SaaS Zero-Secret (Stub)
 *
 * LLM requests transit via SaaS .NET API with JWT. Zero-Secret pattern.
 * This is a typed stub — full implementation in Epic 5 (Story 5.2).
 *
 * Implementation: Story 1.3, Task 9
 */

import type { ExecutionMode, LlmRequest, LlmResponse } from './execution-mode.js';

/**
 * Gateway execution mode for SaaS zero-secret pattern.
 *
 * Routes LLM requests through the .NET SaaS API using JWT authentication.
 * Not available in MVP — always returns false for isAvailable().
 */
export class GatewayMode implements ExecutionMode {
  async sendPrompt(_request: LlmRequest): Promise<LlmResponse> {
    throw new Error('Gateway mode not yet implemented — see Epic 5 (Story 5.2)');
  }

  async isAvailable(): Promise<boolean> {
    return false;
  }

  getName(): string {
    return 'gateway';
  }
}
