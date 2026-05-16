import { loadConfig } from "../core/config.js";
import { fffExactSearch } from "../core/fff-adapter.js";
import { listCandidateFiles } from "../core/files.js";
import { DEFAULT_EXACT_LIMIT, clampLimit } from "../core/limits.js";
import { getRepoRoot } from "../core/repo.js";
import { rgExactSearch } from "../core/rg-adapter.js";

export interface ExactSearchInput {
  patterns: string[];
  scope?: string[];
  limit?: number;
  context_lines?: number;
  fixed?: boolean;
  case_sensitive?: boolean;
}

export async function exactSearch(input: ExactSearchInput, cwd = process.cwd()) {
  const repo = await getRepoRoot(cwd);
  const loaded = await loadConfig(repo.repoRoot);
  const listed = await listCandidateFiles(repo.repoRoot, repo.isGitRepo, loaded.config);
  const limit = clampLimit(input.limit, DEFAULT_EXACT_LIMIT, 500);
  const contextLines = clampLimit(input.context_lines, 1, 5);
  const patterns = input.patterns.filter(Boolean).slice(0, 32);
  if (patterns.length === 0) return [];
  const fff = await fffExactSearch(
    repo.repoRoot,
    listed.files,
    patterns,
    input.scope,
    limit,
    contextLines,
    input.case_sensitive ?? false,
  );
  if (fff.mode === "fff") return fff.results;
  const rg = await rgExactSearch(
    repo.repoRoot,
    listed.files,
    patterns,
    input.scope,
    limit,
    contextLines,
    input.fixed ?? true,
    input.case_sensitive ?? false,
  );
  return rg.results;
}
