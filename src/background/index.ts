import { logger } from '../shared/logger';
import { isRuntimeMessage, type FillMapping, type MessageResponse } from '../domain/messages';
import type { ScanResult } from '../domain/scan';
import { autoTarget } from '../domain/autoTarget';
import { ChromeKV } from '../storage/chromeKv';
import { KVStorageService } from '../storage/kvStorageService';
import { DEFAULT_SETTINGS } from '../storage/types';
import { getSettings } from '../services/settingsService';
import {
  activatePersona,
  createPersonaFromPreset,
  getActivePersona,
  pickNextPersona,
} from '../services/personaService';
import { saveTemplate } from '../services/templateService';
import { ensureContentScript } from '../shared/messaging';
import type { Persona } from '../domain/persona';

const storage = new KVStorageService(new ChromeKV());

/**
 * Fills a tab (all frames) with the active persona: scans it, auto-maps the
 * recognizable fields and dispatches FILL_FIELDS. Shared by the `quick_fill`
 * shortcut (Alt+Shift+F) and the "Fill this page" context-menu entry.
 */
async function quickFillTab(tabId: number): Promise<void> {
  const ensured = await ensureContentScript(tabId);
  if (!ensured.ok) {
    logger.debug('quick_fill: content script unavailable', ensured.error);
    return;
  }
  const persona = await getActivePersona(storage);
  if (!persona) {
    logger.debug('quick_fill: no active persona');
    return;
  }
  const scanResponse = (await chrome.tabs.sendMessage(tabId, {
    type: 'SCAN_PAGE',
  })) as MessageResponse<ScanResult>;
  if (!scanResponse.ok) {
    logger.debug('quick_fill: scan failed', scanResponse.error);
    return;
  }
  const mappings: FillMapping[] = [];
  for (const field of scanResponse.data.fields) {
    const target = autoTarget(field.classification);
    if (!target) continue;
    mappings.push({
      selector: field.selector,
      label: field.label ?? field.ariaLabel ?? field.placeholder,
      target,
    });
  }
  const settings = await getSettings(storage);
  await chrome.tabs.sendMessage(tabId, {
    type: 'FILL_FIELDS',
    payload: {
      persona,
      mappings,
      options: { locale: persona.locale, mode: settings.fillMode },
    },
  });
  logger.debug('quick_fill complete');
}

async function quickFillActiveTab(): Promise<void> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) {
    logger.debug('quick_fill: no active tab');
    return;
  }
  await quickFillTab(tab.id);
}

/** Fills only the right-clicked field (the frame that owns it handles the message). */
async function fillContextMenuField(
  tabId: number,
  frameId: number | undefined,
  targetElementId: number | undefined,
): Promise<void> {
  const ensured = await ensureContentScript(tabId);
  if (!ensured.ok) return;
  const persona = await getActivePersona(storage);
  if (!persona) return;
  const settings = await getSettings(storage);
  await chrome.tabs.sendMessage(
    tabId,
    {
      type: 'FILL_CONTEXT_FIELD',
      payload: {
        persona,
        targetElementId,
        options: { locale: persona.locale, mode: settings.fillMode },
      },
    },
    frameId !== undefined ? { frameId } : undefined,
  );
}

// ---------------------------------------------------------------------------
// Switch persona (Alt+Shift+N)
// ---------------------------------------------------------------------------

const BADGE_FLASH_MS = 2200;

function personaInitials(persona: Persona): string {
  const parts = persona.name.trim().split(/\s+/).filter(Boolean);
  const letters = parts.slice(0, 2).map((part) => Array.from(part)[0] ?? '');
  return letters.join('').toUpperCase().slice(0, 2);
}

/** Restores the field-count badge after the persona flash. */
async function restoreBadge(tabId: number): Promise<void> {
  const settings = await getSettings(storage);
  if (!settings.badgeEnabled) {
    await chrome.action.setBadgeText({ tabId, text: '' });
    return;
  }
  let count = 0;
  try {
    const response = (await chrome.tabs.sendMessage(tabId, {
      type: 'GET_DETECTED_FIELDS',
    })) as MessageResponse<ScanResult>;
    if (response.ok) {
      count = response.data.fields.filter(
        (f) => f.classification.field !== 'neverFill' && f.classification.field !== 'unknown',
      ).length;
    }
  } catch {
    // restricted page / no content script: just clear the flash
  }
  await chrome.action.setBadgeBackgroundColor({ tabId, color: '#059669' });
  await chrome.action.setBadgeText({ tabId, text: count > 0 ? String(count) : '' });
}

/** Activates the next persona and flashes its initials on the toolbar button. */
async function cyclePersona(): Promise<void> {
  const personas = await storage.getPersonas();
  const settings = await getSettings(storage);
  const next = pickNextPersona(personas, settings.activePersonaId ?? null);
  if (!next) {
    logger.debug('cycle_persona: no personas');
    return;
  }
  await activatePersona(storage, next.id);

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const tabId = tab?.id;
  if (tabId === undefined) return;
  await chrome.action.setTitle({ tabId, title: `ProfilePack — ${next.name}` });
  await chrome.action.setBadgeBackgroundColor({ tabId, color: '#2563eb' });
  await chrome.action.setBadgeText({ tabId, text: personaInitials(next) });
  setTimeout(() => {
    void restoreBadge(tabId).catch(() => undefined);
  }, BADGE_FLASH_MS);
}

// ---------------------------------------------------------------------------
// Context menu (right-click)
// ---------------------------------------------------------------------------

const MENU_FILL_FIELD = 'profilepack-fill-field';
const MENU_FILL_PAGE = 'profilepack-fill-page';

/** Menus persist across event-page restarts, so they are (re)created on install/update only. */
async function registerContextMenus(): Promise<void> {
  await chrome.contextMenus.removeAll();
  chrome.contextMenus.create({
    id: MENU_FILL_FIELD,
    title: chrome.i18n.getMessage('extMenuFillField'),
    contexts: ['editable'],
  });
  chrome.contextMenus.create({
    id: MENU_FILL_PAGE,
    title: chrome.i18n.getMessage('extMenuFillPage'),
    contexts: ['page', 'frame', 'editable'],
  });
}

chrome.contextMenus.onClicked.addListener((info, tab) => {
  const tabId = tab?.id;
  if (tabId === undefined) return;
  if (info.menuItemId === MENU_FILL_FIELD) {
    const targetElementId = (info as { targetElementId?: number }).targetElementId;
    void fillContextMenuField(tabId, info.frameId, targetElementId).catch((error) => {
      logger.debug('context fill failed', error);
    });
  } else if (info.menuItemId === MENU_FILL_PAGE) {
    void quickFillTab(tabId).catch((error) => {
      logger.debug('context page fill failed', error);
    });
  }
});

chrome.commands.onCommand.addListener((command) => {
  if (command === 'quick_fill') {
    void quickFillActiveTab().catch((error) => {
      logger.debug('quick_fill failed', error);
    });
  } else if (command === 'cycle_persona') {
    void cyclePersona().catch((error) => {
      logger.debug('cycle_persona failed', error);
    });
  }
});

chrome.runtime.onInstalled.addListener((details) => {
  void (async () => {
    try {
      const settings = await getSettings(storage);
      const personas = await storage.getPersonas();

      // First run: seed one example persona so the popup is useful immediately.
      if (!settings.activePersonaId && personas.length === 0) {
        const persona = await createPersonaFromPreset(storage, 'de');
        await storage.saveSettings({
          ...DEFAULT_SETTINGS,
          ...settings,
          activePersonaId: persona.id,
        });
      }
      logger.debug('onInstalled complete', details.reason);
    } catch (error) {
      logger.error('onInstalled failed', error);
    }
    try {
      await registerContextMenus();
    } catch (error) {
      logger.error('context menu registration failed', error);
    }
  })();
});

chrome.runtime.onMessage.addListener(
  (message: unknown, sender, sendResponse: (response: MessageResponse) => void) => {
    if (!isRuntimeMessage(message)) return false;

    switch (message.type) {
      case 'PING':
        sendResponse({ ok: true, data: 'pong' });
        return false;

      case 'GET_ACTIVE_PERSONA': {
        void (async () => {
          try {
            const persona = await getActivePersona(storage);
            sendResponse({ ok: true, data: persona });
          } catch (error) {
            sendResponse({
              ok: false,
              error: error instanceof Error ? error.message : String(error),
            });
          }
        })();
        return true; // async response
      }

      case 'LEARN_FORM': {
        void (async () => {
          try {
            const template = await saveTemplate(storage, {
              id: '',
              name: message.payload.name,
              hostname: message.payload.hostname,
              pathPattern: message.payload.pathPattern,
              mappings: message.payload.mappings,
            });
            sendResponse({ ok: true, data: template });
          } catch (error) {
            sendResponse({
              ok: false,
              error: error instanceof Error ? error.message : String(error),
            });
          }
        })();
        return true; // async response
      }

      case 'PAGE_SCAN_RESULT': {
        void (async () => {
          try {
            const settings = await getSettings(storage);
            if (!settings.badgeEnabled) return;
            const tabId = sender.tab?.id;
            if (tabId === undefined) return;
            const count = message.payload.fieldCount;
            await chrome.action.setBadgeBackgroundColor({ color: '#059669' });
            await chrome.action.setBadgeText({
              tabId,
              text: count > 0 ? String(count) : '',
            });
          } catch {
            // Badge updates are best-effort; ignore failures.
          }
        })();
        return false;
      }

      default:
        return false;
    }
  },
);
