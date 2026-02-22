/**
 * MessagingAdapter — Abstract Interface
 *
 * Adapter-agnostic interface for messaging IN/OUT.
 * The orchestrator depends on this interface, not on OpenClaw or console specifics.
 *
 * Implementation: Story 1.3, Task 4
 */

/**
 * An incoming message received from an external channel.
 *
 * Note: When deserializing from JSON (e.g., OpenClaw webhook), `timestamp`
 * must be converted from string to `Date` by the adapter implementation.
 */
export interface IncomingMessage {
  id: string;
  raw: string;
  source: string;
  timestamp: Date;
  metadata?: Record<string, unknown>;
}

/**
 * An outgoing message to send through a channel.
 */
export interface OutgoingMessage {
  content: string;
  recipient?: string;
  format?: 'text' | 'markdown';
}

/**
 * Abstract interface for messaging adapters.
 *
 * Implementations handle communication via different channels
 * (OpenClaw/Telegram, console, etc.) without the orchestrator knowing which.
 */
export interface MessagingAdapter {
  receiveMessage(): Promise<IncomingMessage | null>;
  sendMessage(message: OutgoingMessage): Promise<void>;
  acknowledge(messageId: string): Promise<void>;
}
