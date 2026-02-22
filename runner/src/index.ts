/**
 * Codyft — OpenClaw Skill Entry Point (PRIMARY)
 *
 * This is the main entry point when Codyft is invoked as an OpenClaw skill
 * (e.g., via Telegram message through OpenClaw Gateway).
 */

import { createRequire } from 'node:module';
import { OpenClawAdapter } from './adapters/openclaw-adapter.js';
import { maskSecrets } from './logger/mask.js';

const require = createRequire(import.meta.url);
const { version } = require('../package.json') as { version: string };

export async function main(): Promise<void> {
  const openclawContext = process.env['OPENCLAW_CONTEXT'];

  if (!openclawContext) {
    console.log(maskSecrets(`Codyft v${version} — No OpenClaw context detected.`));
    console.log(maskSecrets('Use the CLI entry point for standalone usage: codyft --help'));
    return;
  }

  const adapter = new OpenClawAdapter(openclawContext);
  const incoming = await adapter.receiveMessage();

  if (!incoming) {
    console.log(maskSecrets('Codyft skill received OpenClaw context but no message found.'));
    return;
  }

  // Log receipt (masked) and acknowledge
  console.log(maskSecrets(`Codyft v${version} — Task received: ${incoming.raw}`));
  await adapter.acknowledge(incoming.id);

  // Pass raw task input for now — Sleep Queue parser is Story 2.1
  console.log(maskSecrets(`Raw task input: ${incoming.raw}`));
}

// Auto-invoke only when run directly (not imported)
const isDirectRun = process.argv[1]?.endsWith('index.js') || process.argv[1]?.endsWith('index.ts');
if (isDirectRun) {
  main().catch((err: unknown) => {
    console.error(maskSecrets(String(err)));
    process.exitCode = 1;
  });
}
