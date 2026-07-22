/**
 * Resolves a dot-notation path (e.g. "personal.email", "education[0].degree")
 * against a nested object and returns the value as a string.
 *
 * This utility is intentionally kept in its own file with zero dependencies
 * so it can be safely imported by the content script (which must never import
 * anything from storage/ or crypto/).
 */
export function getValueByPath(obj: unknown, path: string): string {
  if (!obj || !path) return '';
  const cleanPath = path.replace(/\[(\d+)\]/g, '.$1');
  const parts = cleanPath.split('.');
  let current: unknown = obj;
  for (const part of parts) {
    if (current === null || current === undefined) return '';
    current = (current as Record<string, unknown>)[part];
  }
  if (Array.isArray(current)) return current.join(', ');
  return current !== undefined && current !== null ? String(current) : '';
}
