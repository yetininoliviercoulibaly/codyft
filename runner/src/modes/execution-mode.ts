/**
 * ExecutionMode — Abstract Interface
 *
 * Mode-agnostic interface for LLM communication.
 * The Night Engine depends on this interface, not on Standalone or Gateway specifics.
 *
 * Implementation: Story 1.3, Task 7
 */

/**
 * A request to send to an LLM.
 */
export interface LlmRequest {
  prompt: string;
  model: string;
  maxTokens: number;
  temperature?: number;
}

/**
 * A response received from an LLM.
 */
export interface LlmResponse {
  content: string;
  tokensUsed: number;
  costEstimate: number;
  model: string;
}

/**
 * Abstract interface for execution modes.
 *
 * Implementations handle LLM communication via different strategies
 * (local API keys vs SaaS gateway) without the orchestrator knowing which.
 */
export interface ExecutionMode {
  sendPrompt(request: LlmRequest): Promise<LlmResponse>;
  isAvailable(): Promise<boolean>;
  getName(): string;
}
