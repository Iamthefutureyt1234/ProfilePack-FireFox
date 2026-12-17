#!/usr/bin/env node
/** Full production build: pages -> content script -> background script -> validate. */
import { build } from 'vite';
import { SCRIPT_ENTRIES, scriptConfig } from './vite.shared.mjs';

await build(); // vite.config.ts: popup, sidebar, options (+ copies public/)
for (const entry of SCRIPT_ENTRIES) {
  await build(scriptConfig(entry));
}
await import('./prepare-dist.mjs');
