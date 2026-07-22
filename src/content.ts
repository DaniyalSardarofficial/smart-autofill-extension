/**
 * content.ts — Content script running in the web page's isolated world.
 *
 * Security model:
 *   - This script NEVER imports or calls anything from storage/ or crypto/.
 *   - It NEVER reads chrome.storage (local or session).
 *   - Its only job is to scan the DOM and inject/clear values on request.
 *
 * All decryption, profile loading, and field matching happen in the trusted
 * popup or background service worker context, which then send the ready-to-use
 * AutofillMatch[] array back here for injection.
 */
import { ScannedField, AutofillMatch } from './types';
import { scanDOMFields } from './content/detector';
import { fillFormFields, clearFormFields } from './content/filler';

chrome.runtime.onMessage.addListener(
  (
    request: { action: string; matches?: AutofillMatch[] },
    sender,
    sendResponse
  ) => {
    // Security: only accept messages from this extension
    if (sender.id !== chrome.runtime.id) return;

    if (request.action === 'SCAN_DOM') {
      // Scan DOM and return raw field metadata — no storage access needed
      try {
        const fields: ScannedField[] = scanDOMFields();
        sendResponse({ success: true, fields });
      } catch (err: unknown) {
        sendResponse({
          success: false,
          error: err instanceof Error ? err.message : 'DOM scan failed',
        });
      }
      return true;
    }

    if (request.action === 'FILL_FORM') {
      // Receive pre-matched values from popup/background and inject into DOM
      try {
        const matches = request.matches || [];
        const count = fillFormFields(matches);
        sendResponse({ success: true, count });
      } catch (err: unknown) {
        sendResponse({
          success: false,
          error: err instanceof Error ? err.message : 'Fill failed',
        });
      }
      return true;
    }

    if (request.action === 'CLEAR_FORM') {
      // Scan current page to find all tagged fields, then clear them
      try {
        // Re-scan to get current selectors, then clear with empty matches
        const fields: ScannedField[] = scanDOMFields();
        const selectors = fields.map((f) => `[data-autofill-id="${f.autofillId}"]`);
        const count = clearFormFields(selectors);
        sendResponse({ success: true, count });
      } catch (err: unknown) {
        sendResponse({
          success: false,
          error: err instanceof Error ? err.message : 'Clear failed',
        });
      }
      return true;
    }

    // Unknown action — do not keep the channel open
    return false;
  }
);
