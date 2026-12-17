# Development guide

For how the code is organized, see [Architecture](architecture.md); for a newcomer walkthrough, see [CONTRIBUTING](../CONTRIBUTING.md).

## Prerequisites

- Node.js >= 20 and npm
- Firefox 128 or newer (Developer Edition / Nightly work too)

## Setup

```bash
git clone https://github.com/SamRonin/ProfilePack-FireFox.git
cd ProfilePack-FireFox
npm install
npm run build
```

## Running it in Firefox

**Fastest (auto-reload):**

```bash
npm run dev            # terminal 1: rebuilds dist/ on every change
npm run start:firefox  # terminal 2: launches Firefox with the extension, reloads on change
```

**Manually:** open `about:debugging#/runtime/this-firefox` → **Load Temporary Add-on…** → choose `dist/manifest.json`. Temporary add-ons are removed when Firefox closes.

> Firefox grants MV3 host permissions at install time. If you load the add-on manually and the content script does not run, open `about:addons` → ProfilePack → **Permissions** and make sure "Access your data for all websites" is enabled.

## Commands

```bash
npm run build      # tsc + build pages, content script and background + validate dist/
npm run test       # vitest (unit + jsdom integration)
npm run lint       # eslint
npm run lint:ext   # Mozilla's web-ext validator against dist/
npm run package    # build a signable .zip in web-ext-artifacts/
npm run typecheck  # tsc --noEmit
npm run format     # prettier
```

## Why three Vite builds?

Firefox loads the background script (an **event page**, not a service worker) and content scripts as classic scripts, so each is bundled into a single IIFE (`scripts/build.mjs`, `scripts/vite.shared.mjs`). The popup, sidebar and options pages are normal Vite HTML entries (`vite.config.ts`).

## Event-page rules of thumb

- Register every listener synchronously at the top level of `src/background/index.ts` — Firefox wakes the page for events and replays them to listeners registered during start-up.
- Never keep state in module variables; use `storage.local`.
- Context-menu entries are created once in `runtime.onInstalled` (they persist).

## Debugging

- Background page: `about:debugging` → ProfilePack → **Inspect**.
- Popup/sidebar: right-click inside → **Inspect**.
- Content script: the page's own devtools console.

## Publishing

`npm run package` produces a zip. Upload it to <https://addons.mozilla.org/developers/> (the manifest already declares the gecko id and `data_collection_permissions: none`). For self-distribution, sign it as "unlisted" on AMO.
