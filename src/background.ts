/**
 * background.ts — Service worker running in the trusted extension context.
 *
 * Security model:
 *   - chrome.storage.session is NOT shared with content scripts.
 *     (We removed setAccessLevel('TRUSTED_AND_UNTRUSTED_CONTEXTS') — the default
 *      is 'TRUSTED_CONTEXTS_ONLY', meaning only extension pages and this service
 *      worker can read the cached AES key.)
 *   - Keyboard shortcut handling decrypts the profile here (trusted context),
 *     then sends only the ready-to-inject AutofillMatch[] to the content script.
 */
import { getUserProfile, getFieldDefinitions } from './storage/db';
import { matchScannedFields } from './content/detector';
import { ScannedField, AutofillMatch } from './types';

chrome.runtime.onInstalled.addListener(() => {
  console.log('Smart Application Autofill Extension installed.');
  // Note: we intentionally do NOT call chrome.storage.session.setAccessLevel().
  // The default ('TRUSTED_CONTEXTS_ONLY') restricts session storage to trusted
  // extension pages and the service worker — the content script cannot read it.
});

// ─── Robust tab message sender ────────────────────────────────────────────────

async function sendMessageToTab(tabId: number, msg: unknown): Promise<unknown> {
  return new Promise((resolve) => {
    chrome.tabs.sendMessage(tabId, msg, (response) => {
      if (chrome.runtime.lastError) {
        // Content script not injected yet — inject it then retry once
        chrome.scripting.executeScript(
          { target: { tabId }, files: ['content.js'] },
          () => {
            if (chrome.runtime.lastError) {
              resolve({ success: false, error: chrome.runtime.lastError.message });
              return;
            }
            setTimeout(() => {
              chrome.tabs.sendMessage(tabId, msg, (retryResponse) => {
                if (chrome.runtime.lastError) {
                  resolve({ success: false, error: chrome.runtime.lastError.message });
                } else {
                  resolve(retryResponse);
                }
              });
            }, 150);
          }
        );
      } else {
        resolve(response);
      }
    });
  });
}

// ─── Keyboard shortcut handler ────────────────────────────────────────────────

chrome.commands.onCommand.addListener(async (command) => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !tab.id) return;

  if (command === 'fill-page') {
    // Step 1: Ask content script to scan the DOM (returns raw metadata only)
    const scanResponse = (await sendMessageToTab(tab.id, { action: 'SCAN_DOM' })) as {
      success: boolean;
      fields?: ScannedField[];
      error?: string;
    };

    if (!scanResponse?.success || !scanResponse.fields?.length) return;

    // Step 2: Load profile & definitions in the trusted background context
    let profile, definitions;
    try {
      [profile, definitions] = await Promise.all([
        getUserProfile(),
        getFieldDefinitions(),
      ]);
    } catch {
      // Extension is locked — cannot proceed
      return;
    }

    // Step 3: Run matching in the trusted background context
    const matches: AutofillMatch[] = matchScannedFields(
      scanResponse.fields,
      definitions,
      profile
    );
    const validMatches = matches.filter((m) => !!m.value);

    if (validMatches.length === 0) return;

    // Step 4: Send only the sanitized match results (no raw key data) to content script
    await sendMessageToTab(tab.id, { action: 'FILL_FORM', matches: validMatches });
  } else if (command === 'clear-page') {
    await sendMessageToTab(tab.id, { action: 'CLEAR_FORM' });
  }
});
