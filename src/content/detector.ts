/**
 * detector.ts — Form field detection & heuristic matching engine.
 *
 * Security architecture:
 *   - scanDOMFields()       runs ONLY in the content script. It reads the DOM
 *                           but never touches chrome.storage or crypto.
 *   - matchScannedFields()  runs in the trusted popup / background service worker.
 *                           It receives the already-decrypted profile + definitions
 *                           and returns AutofillMatch[].
 *
 * This separation ensures the content script (which runs in an untrusted web-page
 * execution context) NEVER has access to the encryption key or decrypted data.
 */
import { UserProfile, FieldDefinitions, AutofillMatch, ScannedField } from '../types';
import { getValueByPath } from '../utils/pathUtils';

// ─── DOM helpers (content-script side only) ──────────────────────────────────

function getLabelText(
  el: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
): string {
  // 1. <label for="id">
  if (el.id) {
    const label = document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
    if (label) return label.textContent?.trim().toLowerCase() || '';
  }

  // 2. Closest ancestor <label>
  const parentLabel = el.closest('label');
  if (parentLabel) {
    const clone = parentLabel.cloneNode(true) as HTMLElement;
    clone
      .querySelectorAll('input, textarea, select')
      .forEach((c) => c.parentNode?.removeChild(c));
    return clone.textContent?.trim().toLowerCase() || '';
  }

  // 3. aria-labelledby
  const labelledBy = el.getAttribute('aria-labelledby');
  if (labelledBy) {
    const labelEl = document.getElementById(labelledBy);
    if (labelEl) return labelEl.textContent?.trim().toLowerCase() || '';
  }

  return '';
}

function getNearbyText(el: HTMLElement): string {
  const parent = el.parentElement;
  if (!parent) return '';
  const clone = parent.cloneNode(true) as HTMLElement;
  clone
    .querySelectorAll('input, textarea, select')
    .forEach((c) => c.parentNode?.removeChild(c));
  return clone.textContent?.trim().toLowerCase() || '';
}

/**
 * Scans the live DOM for fillable form controls and returns lightweight metadata.
 * Called from the content script — no storage or crypto imports needed here.
 */
export function scanDOMFields(): ScannedField[] {
  const fields: ScannedField[] = [];
  const controls = document.querySelectorAll(
    'input, textarea, select'
  ) as NodeListOf<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>;

  let idCounter = 0;

  controls.forEach((el) => {
    // Skip non-fillable input types
    if (el.tagName === 'INPUT') {
      const type = el.getAttribute('type')?.toLowerCase();
      if (
        type === 'hidden' ||
        type === 'submit' ||
        type === 'button' ||
        type === 'image' ||
        type === 'file'
      ) {
        return;
      }
    }

    // Assign a stable selector attribute
    let autofillId = el.getAttribute('data-autofill-id');
    if (!autofillId) {
      idCounter++;
      autofillId = `af-${idCounter}`;
      el.setAttribute('data-autofill-id', autofillId);
    }

    const inputType =
      el.tagName === 'SELECT'
        ? 'select'
        : el.tagName === 'TEXTAREA'
        ? 'textarea'
        : (el as HTMLInputElement).getAttribute('type')?.toLowerCase() || 'text';

    fields.push({
      autofillId,
      tagName: el.tagName,
      inputType,
      id: el.id?.toLowerCase() || '',
      name: el.name?.toLowerCase() || '',
      placeholder: el.getAttribute('placeholder')?.toLowerCase() || '',
      ariaLabel: el.getAttribute('aria-label')?.toLowerCase() || '',
      labelText: getLabelText(el),
      nearbyText: getNearbyText(el),
    });
  });

  return fields;
}

// ─── Pure matching engine (popup / background side) ──────────────────────────

function resolveIndexPath(
  path: string,
  features: { id: string; name: string; label: string; nearby: string }
): string {
  if (!path.includes('[0]')) return path;

  const combinedText =
    `${features.id} ${features.name} ${features.label} ${features.nearby}`.toLowerCase();

  const secondClues = [
    '2',
    'second',
    'previous',
    'prev',
    'secondary',
    'matric',
    'intermediate',
    'high school',
    'highschool',
    'employer 2',
    'company 2',
  ];
  const thirdClues = ['3', 'third', 'employer 3', 'company 3'];

  let targetIndex = 0;
  if (thirdClues.some((clue) => combinedText.includes(clue))) {
    targetIndex = 2;
  } else if (secondClues.some((clue) => combinedText.includes(clue))) {
    targetIndex = 1;
  }

  return path.replace('[0]', `[${targetIndex}]`);
}

/**
 * Pure heuristic matching function — runs in the trusted popup/background context.
 *
 * @param scannedFields  Metadata array returned by scanDOMFields() (from content script).
 * @param definitions    Already-decrypted field definitions from storage.
 * @param profile        Already-decrypted user profile from storage.
 * @returns              Array of AutofillMatch objects ready to send back to the content script.
 */
export function matchScannedFields(
  scannedFields: ScannedField[],
  definitions: FieldDefinitions,
  profile: UserProfile
): AutofillMatch[] {
  const matches: AutofillMatch[] = [];

  for (const field of scannedFields) {
    const { autofillId, id, name, placeholder, ariaLabel, labelText, nearbyText } =
      field;

    const features = { id, name, label: labelText, nearby: nearbyText };

    let bestScore = 0;
    let bestFieldKey = '';
    let bestPath = '';
    let foundBy = '';

    for (const [key, definition] of Object.entries(definitions)) {
      // Exclusion guard
      if (definition.excludeIf && definition.excludeIf.length > 0) {
        const combined = `${id} ${name} ${placeholder} ${ariaLabel} ${labelText} ${nearbyText}`;
        if (
          definition.excludeIf.some((token) =>
            combined.includes(token.toLowerCase())
          )
        ) {
          continue;
        }
      }

      for (const alias of definition.aliases) {
        const cleanAlias = alias.toLowerCase();
        let score = 0;
        let featureMatched = '';

        if (id === cleanAlias || name === cleanAlias) {
          score = 99;
          featureMatched = 'ID/Name (Exact)';
        } else if (id.includes(cleanAlias) || name.includes(cleanAlias)) {
          score = 90;
          featureMatched = 'ID/Name (Partial)';
        } else if (labelText === cleanAlias) {
          score = 95;
          featureMatched = 'Label (Exact)';
        } else if (labelText.includes(cleanAlias)) {
          score = 85;
          featureMatched = 'Label (Partial)';
        } else if (placeholder === cleanAlias) {
          score = 90;
          featureMatched = 'Placeholder (Exact)';
        } else if (placeholder.includes(cleanAlias)) {
          score = 80;
          featureMatched = 'Placeholder (Partial)';
        } else if (ariaLabel === cleanAlias) {
          score = 90;
          featureMatched = 'Aria-Label (Exact)';
        } else if (ariaLabel.includes(cleanAlias)) {
          score = 80;
          featureMatched = 'Aria-Label (Partial)';
        } else if (nearbyText.includes(cleanAlias)) {
          score = 60;
          featureMatched = 'Nearby Text';
        }

        if (score > bestScore) {
          bestScore = score;
          bestFieldKey = key;
          bestPath = definition.valuePath;
          foundBy = featureMatched;
        }
      }
    }

    if (bestScore >= 45) {
      const resolvedPath = resolveIndexPath(bestPath, features);
      const value = getValueByPath(profile, resolvedPath);

      // Build a human-readable display name
      let displayName = '';
      if (labelText) {
        displayName = labelText.charAt(0).toUpperCase() + labelText.slice(1);
      } else if (placeholder) {
        displayName = placeholder.charAt(0).toUpperCase() + placeholder.slice(1);
      } else if (name) {
        displayName = `Field: ${name}`;
      } else {
        displayName = `Field: ${field.tagName.toLowerCase()}`;
      }
      if (displayName.length > 40) {
        displayName = displayName.substring(0, 37) + '...';
      }

      matches.push({
        fieldKey: bestFieldKey,
        valuePath: resolvedPath,
        value,
        elementSelector: `[data-autofill-id="${autofillId}"]`,
        elementName: displayName,
        foundByFeature: foundBy,
        score: bestScore,
      });
    }
  }

  return matches;
}
