/**
 * OpenClaw Adapter — Messaging IN/OUT
 *
 * Handles incoming messages from OpenClaw channels (Telegram) and outgoing notifications.
 * All outgoing content passes through maskSecrets() before output.
 *
 * Implementation: Story 1.4, Task 3
 */

import type { MessagingAdapter, IncomingMessage, OutgoingMessage } from './messaging-adapter.js';
import { maskSecrets } from '../logger/mask.js';

/**
 * Expected shape of the OPENCLAW_CONTEXT JSON.
 */
interface OpenClawContext {
  channel?: string;
  message?: {
    text?: string;
    from?: string;
    timestamp?: string;
    messageId?: string;
  };
  skill?: {
    name?: string;
    version?: string;
  };
}

/**
 * OpenClaw messaging adapter.
 *
 * Bridges Codyft with OpenClaw's messaging system (Telegram, etc.).
 * Reads from OPENCLAW_CONTEXT env var and writes JSON to stdout.
 */
export class OpenClawAdapter implements MessagingAdapter {
  private readonly context: OpenClawContext | null;

  constructor(openclawContext: string) {
    try {
      this.context = JSON.parse(openclawContext) as OpenClawContext;
    } catch {
      this.context = null;
    }
  }

  async receiveMessage(): Promise<IncomingMessage | null> {
    if (!this.context?.message?.text) {
      return null;
    }

    const msg = this.context.message;
    return {
      id: msg.messageId ?? '',
      raw: msg.text!,
      source: this.context.channel ?? 'unknown',
      timestamp: msg.timestamp ? new Date(msg.timestamp) : new Date(),
      metadata: {
        from: msg.from,
        channel: this.context.channel,
        skill: this.context.skill,
      },
    };
  }

  async sendMessage(message: OutgoingMessage): Promise<void> {
    const maskedContent = maskSecrets(message.content);
    const output = JSON.stringify({ type: 'message', content: maskedContent });
    process.stdout.write(output + '\n');
  }

  async acknowledge(messageId: string): Promise<void> {
    const maskedId = maskSecrets(messageId);
    const output = JSON.stringify({ type: 'ack', messageId: maskedId });
    process.stdout.write(output + '\n');
  }
}
