import { FileFinder } from "@ff-labs/fff-node";
import { applyScope } from "./files.js";
import { trimToChars } from "./limits.js";
import type { CandidateFile, ExactSearchResult, FindFileResult } from "./types.js";

type Finder = any;

interface FinderState {
  finder: Finder | null;
  mode: "node" | "fallback" | "degraded";
  warning: string | null;
}

const finderCache = new Map<string, FinderState>();

export async function getFffStatus(repoRoot: string): Promise<FinderState> {
  return ensureFinder(repoRoot);
}

export async function fffFindFiles(
  repoRoot: string,
  files: CandidateFile[],
  query: string,
  scope: string[] | undefined,
  limit: number,
): Promise<{ results: FindFileResult[]; mode: "fff" | "fallback"; warning?: string }> {
  const state = await ensureFinder(repoRoot);
  const allowed = new Set(applyScope(files, scope).map((file) => file.path));
  if (state.finder) {
    const result = state.finder.fileSearch(query, { pageSize: Math.max(limit * 5, 50) });
    if (result.ok) {
      const results: FindFileResult[] = [];
      result.value.items.forEach((item: any, index: number) => {
        if (!allowed.has(item.relativePath)) return;
        const score = result.value.scores[index]?.total ?? 0;
        results.push({
          path: item.relativePath,
          score: normalizeScore(score),
          source: "fff",
          why_matched: [`path fuzzy matched ${query}`],
        });
      });
      return { results: results.slice(0, limit), mode: "fff" };
    }
    state.warning = result.error;
    state.mode = "degraded";
  }
  return {
    results: fallbackFindFiles(files, query, scope, limit),
    mode: "fallback",
    warning: state.warning ?? undefined,
  };
}

export async function fffExactSearch(
  repoRoot: string,
  files: CandidateFile[],
  patterns: string[],
  scope: string[] | undefined,
  limit: number,
  contextLines: number,
  caseSensitive: boolean,
): Promise<{ results: ExactSearchResult[]; mode: "fff" | "fallback"; warning?: string }> {
  const state = await ensureFinder(repoRoot);
  const allowed = new Set(applyScope(files, scope).map((file) => file.path));
  if (state.finder) {
    const result = state.finder.multiGrep({
      patterns,
      pageSize: limit,
      beforeContext: contextLines,
      afterContext: contextLines,
      smartCase: !caseSensitive,
      maxFileSize: Math.max(...files.map((file) => file.size), 1),
    });
    if (result.ok) {
      const lowered = patterns.map((pattern) => pattern.toLowerCase());
      const results = result.value.items
        .filter((item: any) => allowed.has(item.relativePath))
        .slice(0, limit)
        .map((item: any) => {
          const line = caseSensitive ? item.lineContent : item.lineContent.toLowerCase();
          const found =
            patterns.find((pattern) => line.includes(caseSensitive ? pattern : pattern.toLowerCase())) ??
            patterns[lowered.findIndex((pattern) => line.includes(pattern))] ??
            patterns[0]!;
          return {
            path: item.relativePath,
            line: item.lineNumber,
            snippet: trimToChars(item.lineContent.trim()),
            pattern: found,
            source: "fff" as const,
            why_matched: ["exact pattern matched"],
          };
        });
      return { results, mode: "fff" };
    }
    state.warning = result.error;
    state.mode = "degraded";
  }
  return { results: [], mode: "fallback", warning: state.warning ?? undefined };
}

export function fallbackFindFiles(
  files: CandidateFile[],
  query: string,
  scope: string[] | undefined,
  limit: number,
): FindFileResult[] {
  const terms = tokenize(query);
  return applyScope(files, scope)
    .map((file) => ({ file, score: fuzzyPathScore(file.path, terms) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.file.path.localeCompare(b.file.path))
    .slice(0, limit)
    .map(({ file, score }) => ({
      path: file.path,
      score,
      source: "fallback",
      why_matched: [`path fuzzy matched ${terms.join(" ") || query}`],
    }));
}

async function ensureFinder(repoRoot: string): Promise<FinderState> {
  const cached = finderCache.get(repoRoot);
  if (cached) return cached;
  try {
    const created = FileFinder.create({
      basePath: repoRoot,
      aiMode: true,
      disableWatch: true,
      cacheBudgetMaxFileSize: 2 * 1024 * 1024,
    });
    if (!created.ok) {
      const state = { finder: null, mode: "degraded" as const, warning: created.error };
      finderCache.set(repoRoot, state);
      return state;
    }
    const waited = await created.value.waitForScan(5000);
    const warning = waited.ok && waited.value ? null : "fff scan did not complete in 5s";
    const state = { finder: created.value, mode: "node" as const, warning };
    finderCache.set(repoRoot, state);
    return state;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const state = { finder: null, mode: "degraded" as const, warning: message };
    finderCache.set(repoRoot, state);
    return state;
  }
}

function tokenize(query: string): string[] {
  return query
    .toLowerCase()
    .split(/[^a-z0-9_.-]+/i)
    .filter(Boolean);
}

function fuzzyPathScore(path: string, terms: string[]): number {
  const lower = path.toLowerCase();
  if (terms.length === 0) return 0;
  let score = 0;
  for (const term of terms) {
    if (lower.includes(term)) score += 0.3;
    if (lower.split("/").some((part) => part.includes(term))) score += 0.2;
    if (path.toLowerCase().endsWith(term)) score += 0.2;
    if (isSubsequence(term, lower)) score += 0.1;
  }
  return Math.min(1, score);
}

function isSubsequence(needle: string, haystack: string): boolean {
  let j = 0;
  for (const ch of haystack) {
    if (ch === needle[j]) j += 1;
    if (j === needle.length) return true;
  }
  return false;
}

function normalizeScore(score: number): number {
  if (!Number.isFinite(score)) return 0;
  if (score <= 1) return Math.max(0, score);
  return Math.min(1, score / 1000);
}
