export function t(key: string, fallback: string): string {
  if (typeof chrome !== 'undefined' && chrome.i18n && chrome.i18n.getMessage) {
    const msg = chrome.i18n.getMessage(key);
    return msg || fallback;
  }
  return fallback;
}
