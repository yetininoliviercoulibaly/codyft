#!/usr/bin/env node

/**
 * Codyft — Standalone CLI Entry Point (SECONDARY)
 *
 * This is the entry point for standalone CLI usage (manual invocation).
 * Uses Commander.js for command-line interface definition.
 */

import { createRequire } from 'node:module';
import { Command } from '@commander-js/extra-typings';
import { loadConfigFile, resolveConfig } from './config/loader.js';
import { parseTaskFile } from './sleep-queue/parser.js';

const require = createRequire(import.meta.url);
const { version } = require('../package.json') as { version: string };

const program = new Command();

program
  .name('codyft')
  .description('Autonomous coding orchestration — your code keeps drifting')
  .version(version);

program
  .command('run')
  .description('Execute the next task in the Sleep Queue')
  .option('-f, --file <path>', 'Path to a YAML task file')
  .option('-c, --config <path>', 'Path to codyft.config.yml')
  .option('-p, --project <name>', 'Project name for config resolution')
  .action((options) => {
    // If --file is provided, parse the task file
    if (options.file) {
      const result = parseTaskFile(options.file);
      if (!result.ok) {
        for (const error of result.errors) {
          console.error(error);
        }
        process.exitCode = 1;
        return;
      }
      console.log(JSON.stringify(result.task, null, 2));
      return;
    }

    // Default: resolve and display config
    try {
      const config = loadConfigFile(options.config);
      const resolved = resolveConfig(config, options.project);
      console.log('Resolved configuration:');
      console.log(JSON.stringify(resolved, null, 2));
    } catch (err) {
      console.error(
        `Config error: ${err instanceof Error ? err.message : String(err)}`,
      );
      process.exitCode = 1;
    }
  });

program.parse();
