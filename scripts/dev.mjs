#!/usr/bin/env node
/**
 * Development watcher: one initial full build so dist/ is always loadable,
 * then three vite watchers (pages, content script, background script).
 * Pair it with `npm run start:firefox` (web-ext auto-reloads on dist/ changes).
 */
import { build } from 'vite';
import { SCRIPT_ENTRIES, scriptConfig } from './vite.shared.mjs';

await build();
for (const entry of SCRIPT_ENTRIES) await build(scriptConfig(entry));

await build({ build: { watch: {}, emptyOutDir: false } });
for (const entry of SCRIPT_ENTRIES) await build(scriptConfig(entry, { watch: true }));
console.log('[profilepack] watching for changes… (Ctrl+C to stop)');
