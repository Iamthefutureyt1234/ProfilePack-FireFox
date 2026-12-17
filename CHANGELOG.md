# Changelog

Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) · Versioning: [SemVer](https://semver.org/).

## [0.4.0] - 2026-12-17 — Firefox edition

Firefox port of [SamRonin/profilepack](https://github.com/SamRonin/profilepack) v0.3.0 with new features.

### Changed (porting)

- **Manifest**: MV3 with `browser_specific_settings.gecko` (id, `strict_min_version` 128, `data_collection_permissions: none`); background is now an **event page** (`background.scripts`) instead of a service worker.
- **Sidebar**: Chrome's Side Panel API replaced by Firefox's `sidebar_action` (`Alt+Shift+P` toggles it; the popup button opens it synchronously so Firefox honors the user gesture).
- **Build**: background and content script are both bundled as classic IIFE files via `scripts/build.mjs` (cross-platform Vite JS API); `web-ext` replaces Playwright/Chromium tooling.
- UI strings, docs and restricted-page hints now refer to Firefox (`about:`, addons.mozilla.org, pdf.js).

### Added

- **Right-click menu** — "Fill this field with ProfilePack" fills only the clicked field (uses Firefox's `menus.getTargetElement`, shadow-DOM aware) and "Fill this page with the active persona". Same safety rules as a full fill: passwords/payment never touched.
- **Switch persona shortcut** (`Alt+Shift+N`) — cycles personas in creation order and flashes the new persona's initials on the toolbar icon.
- **Live sidebar** — the sidebar re-syncs automatically when personas/settings change elsewhere.
- **French and Spanish** — ~150 new form-label terms (including `neverFill` payment/password terms), `fr`/`es` persona presets (reserved fictional French phone range), French/Spanish country-name matching, `dd/mm/yyyy` date style.
- **Accent folding** — tokenizer and country matching ignore diacritics (`prénom` = `prenom`, `España` = `espana`).
- 39 new tests (162 total), including a manifest sanity test for Firefox.

### Fixed

- Derived emails/usernames for names with accents (`Élodie`, `Muñoz`) no longer lose letters (`lodie`).
- Uppercase German umlauts in labels are now transliterated by the tokenizer.

## Earlier history

See the upstream repository's changelog for 0.1.0–0.3.0.
