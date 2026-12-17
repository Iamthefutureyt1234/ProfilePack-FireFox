import { fileURLToPath, URL } from 'node:url';

const root = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url));

/**
 * Firefox MV3 runs the background script as a (non-persistent) event page and
 * content scripts as classic scripts, so both are bundled as single IIFE files.
 * Extension pages (popup, sidebar, options) are built by vite.config.ts.
 */
export function scriptConfig(entry, { watch = false } = {}) {
  return {
    configFile: false,
    base: './',
    resolve: { alias: { '@': root('src/') } },
    build: {
      outDir: 'dist',
      emptyOutDir: false,
      sourcemap: process.env.NODE_ENV !== 'production',
      watch: watch ? {} : null,
      lib: {
        entry: root(`src/${entry}/index.ts`),
        name: `profilepack_${entry}`,
        formats: ['iife'],
        fileName: () => `${entry}.js`,
      },
    },
  };
}

export const SCRIPT_ENTRIES = ['content', 'background'];
