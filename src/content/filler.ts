import { AutofillMatch } from '../types';

/**
 * Strips HTML tags and dangerous protocol handlers from a value
 * before injecting it into a DOM element.
 */
function sanitizeValue(value: string): string {
  return value
    .replace(/<[^>]*>/g, '')            // strip HTML tags
    .replace(/javascript:/gi, '')       // strip javascript: URIs
    .replace(/vbscript:/gi, '')         // strip vbscript: URIs
    .replace(/data:/gi, '')             // strip data: URIs
    .replace(/on\w+\s*=/gi, '');        // strip inline event handlers
}

function getLabelText(el: HTMLInputElement): string {
  if (el.id) {
    const label = document.querySelector(`label[for="${el.id}"]`);
    if (label) return label.textContent?.trim().toLowerCase() || '';
  }
  const parentLabel = el.closest('label');
  if (parentLabel) {
    return parentLabel.textContent?.trim().toLowerCase() || '';
  }
  return '';
}

function formatToDateInputString(val: string): string {
  if (!val) return '';
  const date = new Date(val);
  if (isNaN(date.getTime())) {
    return val; // Return raw value if not parseable
  }
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function fillTextInput(el: HTMLInputElement, value: string) {
  const clean = sanitizeValue(value);
  const isDate = el.getAttribute('type')?.toLowerCase() === 'date';
  const finalVal = isDate ? formatToDateInputString(clean) : clean;

  // React compatibility: Use native descriptor to change value property bypassed by React proxy setter
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
  if (setter) {
    setter.call(el, finalVal);
  } else {
    el.value = finalVal;
  }
  
  el.dispatchEvent(new Event('focus', { bubbles: true }));
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
  el.dispatchEvent(new Event('blur', { bubbles: true }));
}

function fillTextArea(el: HTMLTextAreaElement, value: string) {
  const clean = sanitizeValue(value);
  const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')?.set;
  if (setter) {
    setter.call(el, clean);
  } else {
    el.value = clean;
  }
  
  el.dispatchEvent(new Event('focus', { bubbles: true }));
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
  el.dispatchEvent(new Event('blur', { bubbles: true }));
}

function fillSelect(el: HTMLSelectElement, value: string) {
  const valLower = sanitizeValue(value).toLowerCase().trim();
  let bestIndex = -1;
  
  for (let i = 0; i < el.options.length; i++) {
    const opt = el.options[i];
    const optText = opt.text.toLowerCase().trim();
    const optVal = opt.value.toLowerCase().trim();
    
    if (optVal === valLower || optText === valLower) {
      bestIndex = i;
      break;
    } else if (optText.includes(valLower) && valLower.length > 0) {
      bestIndex = i;
    }
  }
  
  if (bestIndex !== -1) {
    el.selectedIndex = bestIndex;
    const setter = Object.getOwnPropertyDescriptor(window.HTMLSelectElement.prototype, 'value')?.set;
    if (setter) {
      setter.call(el, el.options[bestIndex].value);
    }
    el.dispatchEvent(new Event('focus', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    el.dispatchEvent(new Event('blur', { bubbles: true }));
  }
}

function fillCheckbox(el: HTMLInputElement, value: string) {
  const valLower = value.toLowerCase().trim();
  const shouldBeChecked = valLower === 'true' || valLower === 'yes' || valLower === '1' || valLower === 'checked';
  
  if (el.checked !== shouldBeChecked) {
    el.checked = shouldBeChecked;
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'checked')?.set;
    if (setter) {
      setter.call(el, shouldBeChecked);
    }
    el.dispatchEvent(new Event('click', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }
}

function fillRadio(el: HTMLInputElement, value: string) {
  const name = el.name;
  const valLower = value.toLowerCase().trim();

  if (!name) {
    const labelText = getLabelText(el);
    if (labelText.includes(valLower) || el.value.toLowerCase() === valLower) {
      selectRadio(el);
    }
    return;
  }

  // CSS.escape prevents selector injection via crafted name attribute values
  const radios = document.querySelectorAll(
    `input[type="radio"][name="${CSS.escape(name)}"]`
  ) as NodeListOf<HTMLInputElement>;
  for (const radio of radios) {
    const labelText = getLabelText(radio);
    if (labelText.includes(valLower) || radio.value.toLowerCase() === valLower) {
      selectRadio(radio);
      break;
    }
  }
}

function selectRadio(el: HTMLInputElement) {
  if (!el.checked) {
    el.checked = true;
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'checked')?.set;
    if (setter) {
      setter.call(el, true);
    }
    el.dispatchEvent(new Event('click', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }
}

export function fillElement(el: HTMLElement, value: string) {
  if (el instanceof HTMLInputElement) {
    const type = el.getAttribute('type')?.toLowerCase() || 'text';
    if (type === 'checkbox') {
      fillCheckbox(el, value);
    } else if (type === 'radio') {
      fillRadio(el, value);
    } else if (type === 'file') {
      // Do not attempt to fill file inputs programmatically due to security restrictions.
      return;
    } else {
      fillTextInput(el, value);
    }
  } else if (el instanceof HTMLTextAreaElement) {
    fillTextArea(el, value);
  } else if (el instanceof HTMLSelectElement) {
    fillSelect(el, value);
  }
}

export function fillFormFields(matches: AutofillMatch[]): number {
  let count = 0;
  for (const match of matches) {
    if (!match.value) continue;
    const el = document.querySelector(match.elementSelector) as HTMLElement;
    if (el) {
      fillElement(el, match.value);
      count++;
    }
  }
  return count;
}

/**
 * Clears form fields that were previously tagged by scanDOMFields().
 * Accepts an array of CSS selectors (e.g., '[data-autofill-id="af-1"]').
 * This signature intentionally avoids importing AutofillMatch so that
 * the function can be used from the content script without profile coupling.
 */
export function clearFormFields(selectors: string[]): number {
  let count = 0;
  for (const selector of selectors) {
    const el = document.querySelector(selector) as HTMLElement | null;
    if (!el) continue;

    if (el instanceof HTMLInputElement) {
      const type = el.getAttribute('type')?.toLowerCase() || 'text';
      if (type === 'checkbox' || type === 'radio') {
        if (el.checked) {
          el.checked = false;
          const setter = Object.getOwnPropertyDescriptor(
            window.HTMLInputElement.prototype,
            'checked'
          )?.set;
          if (setter) setter.call(el, false);
          el.dispatchEvent(new Event('change', { bubbles: true }));
        }
      } else if (type === 'file') {
        try {
          el.value = '';
          el.dispatchEvent(new Event('change', { bubbles: true }));
        } catch {
          // Browser security restricts file input clearing
        }
      } else {
        fillTextInput(el, '');
      }
    } else if (el instanceof HTMLTextAreaElement) {
      fillTextArea(el, '');
    } else if (el instanceof HTMLSelectElement) {
      el.selectedIndex = 0;
      const setter = Object.getOwnPropertyDescriptor(
        window.HTMLSelectElement.prototype,
        'value'
      )?.set;
      if (setter) setter.call(el, el.options[0]?.value || '');
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }
    count++;
  }
  return count;
}
