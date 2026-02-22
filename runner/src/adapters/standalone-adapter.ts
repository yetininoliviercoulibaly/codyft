/**
 * Standalone Adapter — Console/File Output
 *
 * Handles output when running in standalone CLI mode (no OpenClaw).
 * This is the REAL standalone implementation — not a stub.
 *
 * Implementation: Story 1.3, Task 6
 */

import type { MessagingAdapter, IncomingMessage, OutgoingMessage } from './messaging-adapter.js';

/**
 * Standalone messaging adapter for CLI mode.
 *
 * Sends messages to console output. Does not receive external messages —
 * in standalone mode, tasks come from CLI arguments or YAML files.
 */
export class StandaloneAdapter implements MessagingAdapter {
  async receiveMessage(): Promise<IncomingMessage | null> {
    // Standalone mode doesn't receive external messages — tasks come from CLI/YAML
    return null;
  }

  async sendMessage(message: OutgoingMessage): Promise<void> {
    const prefix = message.format === 'markdown' ? '[md] ' : '';
    console.log(`${prefix}${message.content}`);
  }

  async acknowledge(_messageId: string): Promise<void> {
    // No external messaging system to acknowledge to in standalone mode
  }
}
