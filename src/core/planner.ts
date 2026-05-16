import path from "node:path";
import type { QueryPlan } from "./types.js";

const STOP_WORDS = new Set([
  "after",
  "before",
  "when",
  "where",
  "what",
  "why",
  "how",
  "the",
  "and",
  "for",
  "with",
  "from",
  "into",
  "this",
  "that",
  "still",
  "created",
  "create",
  "find",
  "fix",
  "change",
  "update",
  "should",
  "would",
  "could",
  "нужно",
  "надо",
  "после",
  "перед",
  "где",
  "что",
  "как",
]);

export function planQuery(
  task: string,
  memoryContext?: string,
  scope: string[] = [],
): QueryPlan {
  const combined = `${task}\n${memoryContext ?? ""}`;
  const quoted = extractAll(combined, /"([^"]+)"|'([^']+)'|`([^`]+)`/g);
  const paths = extractAll(combined, /(?:^|\s)([\w./-]+\.\w+|\w+(?:\/[\w.-]+)+)/g);
  const camel = extractAll(combined, /\b([A-Z][a-z0-9]+(?:[A-Z][a-z0-9]+)+)\b/g);
  const snake = extractAll(combined, /\b([a-z][a-z0-9]+(?:_[a-z0-9]+)+)\b/g);
  const kebab = extractAll(combined, /\b([a-z][a-z0-9]+(?:-[a-z0-9]+)+)\b/g);
  const dotted = extractAll(combined, /\b([a-zA-Z_][\w-]*(?:\.[a-zA-Z_][\w-]*)+)\b/g);
  const env = extractAll(combined, /\b([A-Z][A-Z0-9_]{2,})\b/g);
  const words = combined
    .split(/[^\p{L}\p{N}_.-]+/u)
    .map((word) => word.trim())
    .filter((word) => usefulWord(word));

  const exactPatterns = dedupe([
    ...quoted,
    ...camel,
    ...snake,
    ...kebab,
    ...dotted,
    ...env,
    ...words.filter((word) => word.length >= 4),
  ]).slice(0, 24);

  const pathTerms = dedupe([
    ...paths.map((item) => item.replace(/^\.\/+/, "")),
    ...exactPatterns.filter((term) => /[/.-]/.test(term)),
    ...memoryPathHints(memoryContext ?? ""),
    ...words.filter((word) => word.length >= 4).slice(0, 12),
  ]).slice(0, 12);

  return {
    file_queries: pathTerms.length ? pathTerms : exactPatterns.slice(0, 8),
    exact_patterns: exactPatterns,
    scope,
  };
}

function extractAll(text: string, regex: RegExp): string[] {
  const values: string[] = [];
  for (const match of text.matchAll(regex)) {
    values.push((match[1] ?? match[2] ?? match[3] ?? "").trim());
  }
  return values.filter(Boolean);
}

function usefulWord(word: string): boolean {
  if (!word) return false;
  if (word.length < 3 && !/^[A-Z_0-9]+$/.test(word)) return false;
  if (STOP_WORDS.has(word.toLowerCase())) return false;
  return true;
}

function memoryPathHints(memoryContext: string): string[] {
  return memoryContext
    .split(/[^\w/.-]+/)
    .filter((term) => term.includes("/") || path.extname(term))
    .slice(0, 8);
}

function dedupe(values: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const value of values) {
    const clean = value.trim();
    const key = clean.toLowerCase();
    if (!clean || seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
  }
  return out;
}
