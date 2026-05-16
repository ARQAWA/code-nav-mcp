export const DEFAULT_MAX_FILE_BYTES = 2 * 1024 * 1024;
export const DEFAULT_RESULT_LIMIT = 12;
export const DEFAULT_EXACT_LIMIT = 50;
export const DEFAULT_AUDIT_LIMIT = 200;
export const DEFAULT_CONTEXT_TOKENS = 12_000;
export const MAX_SNIPPET_CHARS = 500;

export function clampLimit(value: unknown, fallback: number, max: number): number {
  const n = typeof value === "number" && Number.isFinite(value) ? value : fallback;
  return Math.max(1, Math.min(max, Math.floor(n)));
}

export function approxTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

export function trimToChars(text: string, maxChars = MAX_SNIPPET_CHARS): string {
  if (text.length <= maxChars) return text;
  return `${text.slice(0, Math.max(0, maxChars - 1))}…`;
}
