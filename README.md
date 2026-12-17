# ProfilePack for Firefox

> **Build one synthetic test persona. Reuse it across the web.**

[English](README.md) | [فارسی](README.fa.md)

A local-first **Firefox extension (Manifest V3)** for developers and QA engineers who test signups, checkouts, billing, onboarding and multi-step flows. Instead of random form-filler noise you get **one consistent synthetic persona** — the same name, email, address and locale on every page of the journey.

This is a Firefox port (with new features) of [SamRonin/profilepack](https://github.com/SamRonin/profilepack), the original Chrome extension. MIT licensed.

```
Persona: Anna Müller
First name:   Anna            Email:    anna.mueller@example.test
Last name:    Müller          Username: anna-mueller
Phone:        +49 89 7362541  Country:  Germany
City:         München         Postal:   80331
Street:       Examplestraße 12  Company: Müller Design GmbH
```

## How it works

1. **A persona is generated from one seed.** A tiny deterministic PRNG (mulberry32) picks a first name, last name, city, street, etc. from a locale preset (German, US, UK, Japanese, **French, Spanish**). Email, username and full name are _derived_ from the name — never independently random — so every field agrees with every other. Same seed → same persona, which makes bug reports reproducible. Everything is synthetic by construction: `example.test` emails, reserved fictional phone ranges (US `555-01XX`, UK `01632 960XXX`, FR `01 99 00 XX XX`), "Example Street" addresses.
2. **The content script scans the page.** It collects every form control (including open Shadow DOM and same-origin frames) and gathers signals for each: `name`, `id`, `type`, `autocomplete`, `<label>`, `aria-label`, `placeholder`, nearby text, form context and `<select>` options.
3. **The classifier scores each field.** Signals are tokenized (`firstName`, `first_name`, `First-Name` all collapse; accents are folded), matched against a multilingual dictionary (EN/DE/FA/FR/ES) and combined into a **confidence score** with a human-readable reason. Low-confidence or conflicting fields are flagged _needs review_; you decide once and can save the mapping as a reusable **form template** ("Learn This Form").
4. **The fill engine writes values the way a user would.** It uses the native value setter and dispatches `input`/`change` (plus a deferred `blur`) so React, Vue, Angular and Formik notice. Dates are formatted per locale, country selects match `Germany`/`Deutschland`/`DE`/`DEU`, ARIA comboboxes are driven by simulated keyboard input.
5. **Safety rails.** It **never submits** a form and **never fills** passwords, card numbers, CVV, IBAN, OTP, promo codes or consent boxes — these are excluded at scan time, so no code path (popup, shortcut or right-click) can reach them.

### Architecture

```
Popup / Sidebar / Options (React)
        ↓ typed messages (chrome.runtime / chrome.tabs)
Background event page (shortcuts, context menu, badge, first-run seed)
        ↓
Content script (isolated world, all frames)
        ↓
Detector → Classifier → Mapping engine → Fill engine
                                  ↘ storage.local
```

Domain logic is framework-free and UI-free; storage sits behind a `StorageService` abstraction. See [docs/architecture.md](docs/architecture.md).

## Features

- **Persona manager** — create, edit, duplicate, activate, delete; six presets with optional seed
- **Multi-signal field detection** in **English, German, Persian, French and Spanish**, with confidence scores
- **Manual mapping + Learn This Form** templates
- **Fill engine** — text/email/tel/url/number, textarea, select, radio, checkbox, date, contenteditable, ARIA comboboxes; framework-safe events; SPA + Shadow DOM aware
- **Firefox sidebar** (`Alt+Shift+P`) next to the popup (`Alt+P`)
- ✨ **Right-click menu** — _Fill this field_ (just the clicked field) and _Fill this page_
- ✨ **Switch persona shortcut** (`Alt+Shift+N`) — cycles personas; the toolbar icon flashes the new persona's initials
- **Quick fill** (`Alt+Shift+F`) — fill the active page without opening anything
- ✨ **Live sidebar** — updates instantly when the persona changes
- Persian-first UI with full RTL, English complementary
- **Local-only**, JSON import/export, **no network requests, no telemetry**

(✨ = new in the Firefox edition)

## Install

### From source (temporary add-on)

```bash
git clone https://github.com/Iamthefutureyt1234/ProfilePack-FireFox.git
cd ProfilePack-FireFox
npm install
npm run build
```

1. Open `about:debugging#/runtime/this-firefox`
2. **Load Temporary Add-on…** → select `dist/manifest.json`
3. Press `Alt+P` on any form page

For a permanent install, package with `npm run package` and sign it through [addons.mozilla.org](https://addons.mozilla.org/developers/) (listed or unlisted). Requires Firefox 128+.

Shortcuts can be changed at `about:addons` → ⚙ → **Manage Extension Shortcuts**.

## Development

```bash
npm run dev            # watch build
npm run start:firefox  # launch Firefox with auto-reload (web-ext)
npm test               # 162 vitest tests
npm run lint:ext       # Mozilla's add-on validator
```

Details: [docs/development.md](docs/development.md) · [CONTRIBUTING.md](CONTRIBUTING.md).

## Privacy & permissions

Personas, templates and settings live in `storage.local` on your device. Nothing is uploaded; the manifest declares `data_collection_permissions: none`. Persona values are never logged.

| Permission                                | Why                                                               |
| ----------------------------------------- | ----------------------------------------------------------------- |
| `storage`                                 | Save personas, templates, settings locally                        |
| `scripting`                               | Inject the content script into tabs opened before install/reload  |
| `contextMenus`                            | The right-click "Fill this field / page" entries                  |
| Host access (`http://*/*`, `https://*/*`) | Detect and fill forms on the sites you test (content script only) |

## Differences from the Chrome version

|            | Chrome (upstream) | Firefox (this repo)                               |
| ---------- | ----------------- | ------------------------------------------------- |
| Background | service worker    | event page (classic script)                       |
| Side UI    | Side Panel API    | `sidebar_action`                                  |
| Packaging  | Load unpacked     | `web-ext` / AMO                                   |
| Extras     | —                 | context menu, persona switch, fr/es, live sidebar |

## Known limitations

- Closed Shadow DOM can't be read by any extension; cross-origin iframes fill independently.
- Restricted pages (`about:`, addons.mozilla.org, the PDF viewer) can't run content scripts.
- Labels in languages other than EN/DE/FA/FR/ES fall back to `autocomplete`/`type` signals or _needs review_.
- Heavily customized widget libraries and canvas inputs need manual mapping.
- Verified with unit/jsdom tests and Mozilla's `web-ext lint`; as with any extension, test against the Firefox release you target.

## Roadmap

More label languages · Playwright/Cypress export of a persona · optional sync · Firefox for Android.

## License

[MIT](LICENSE) © ProfilePack Contributors. Original project: [SamRonin/profilepack](https://github.com/SamRonin/profilepack).
