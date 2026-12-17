import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

const manifest = JSON.parse(readFileSync(resolve('public/manifest.json'), 'utf8'));
const pkg = JSON.parse(readFileSync(resolve('package.json'), 'utf8'));

describe('Firefox manifest', () => {
  it('is MV3 with a gecko id and no Chrome-only keys', () => {
    expect(manifest.manifest_version).toBe(3);
    expect(manifest.browser_specific_settings.gecko.id).toMatch(/@/);
    expect(manifest.background.service_worker).toBeUndefined();
    expect(manifest.background.scripts).toEqual(['background.js']);
    expect(manifest.side_panel).toBeUndefined();
    expect(manifest.minimum_chrome_version).toBeUndefined();
    expect(manifest.permissions).not.toContain('sidePanel');
  });

  it('uses a Firefox sidebar and declares the context-menu permission', () => {
    expect(manifest.sidebar_action.default_panel).toBe('src/sidepanel/index.html');
    expect(manifest.permissions).toContain('contextMenus');
  });

  it('declares no data collection and stays in sync with package.json', () => {
    expect(manifest.browser_specific_settings.gecko.data_collection_permissions.required).toEqual([
      'none',
    ]);
    expect(manifest.version).toBe(pkg.version);
  });

  it('references only existing locale messages', () => {
    for (const lang of ['en', 'fa']) {
      const msgs = JSON.parse(
        readFileSync(resolve(`public/_locales/${lang}/messages.json`), 'utf8'),
      );
      const used = JSON.stringify(manifest).match(/__MSG_(\w+)__/g) ?? [];
      for (const u of used) expect(msgs[u.slice(6, -2)], `${lang}:${u}`).toBeDefined();
      for (const k of ['extMenuFillField', 'extMenuFillPage']) expect(msgs[k]).toBeDefined();
    }
    expect(existsSync(resolve('public/icons/icon48.png'))).toBe(true);
  });
});
