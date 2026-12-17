/**
 * Firefox-only WebExtension APIs that are not part of the `chrome` namespace
 * typings. They are always accessed defensively (see `getFirefoxBrowser`).
 */
interface FirefoxSidebarAction {
  open(): Promise<void>;
  close(): Promise<void>;
  toggle(): Promise<void>;
  isOpen(details?: { windowId?: number }): Promise<boolean>;
}

interface FirefoxMenusApi {
  /** Content-script API: resolves the element a context-menu click targeted. */
  getTargetElement(targetElementId: number): Element | null;
}

interface FirefoxBrowser {
  sidebarAction?: FirefoxSidebarAction;
  menus?: FirefoxMenusApi;
}

declare const browser: FirefoxBrowser | undefined;
