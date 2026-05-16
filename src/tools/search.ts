import { loadConfig } from "../core/config.js";
import { packSearchResults, targetsFromCandidates } from "../core/context-pack.js";
import { fffFindFiles } from "../core/fff-adapter.js";
import { listCandidateFiles } from "../core/files.js";
import { DEFAULT_CONTEXT_TOKENS, clampLimit } from "../core/limits.js";
import { planQuery } from "../core/planner.js";
import { extractContext } from "../core/probe-adapter.js";
import { rankCandidates } from "../core/ranker.js";
import { getRepoRoot } from "../core/repo.js";
import { rgExactSearch } from "../core/rg-adapter.js";
import type { ExactSearchResult } from "../core/types.js";
import { exactSearch } from "./exact-search.js";

export interface SearchInput {
  task: string;
  memory_context?: string;
  scope?: string[];
  limit?: number;
  max_context_tokens?: number;
}

export async function search(input: SearchInput, cwd = process.cwd()) {
  const repo = await getRepoRoot(cwd);
  const loaded = await loadConfig(repo.repoRoot);
  const listed = await listCandidateFiles(repo.repoRoot, repo.isGitRepo, loaded.config);
  const warnings = [...repo.warnings, ...loaded.warnings, ...listed.warnings];
  const limit = clampLimit(input.limit, loaded.config.result_limit, 50);
  const maxTokens = clampLimit(input.max_context_tokens, DEFAULT_CONTEXT_TOKENS, 50_000);
  const plan = planQuery(input.task, input.memory_context, input.scope ?? []);

  const fileHits = [];
  for (const fileQuery of plan.file_queries.slice(0, 8)) {
    const found = await fffFindFiles(repo.repoRoot, listed.files, fileQuery, input.scope, limit);
    if (found.warning) warnings.push(`fff: ${found.warning}`);
    fileHits.push(...found.results);
  }

  let exactHits: ExactSearchResult[] = [];
  if (plan.exact_patterns.length > 0) {
    try {
      exactHits = await exactSearch(
        {
          patterns: plan.exact_patterns,
          scope: input.scope,
          limit: Math.max(limit * 4, 40),
          context_lines: 1,
          fixed: true,
          case_sensitive: false,
        },
        cwd,
      );
    } catch {
      const fallback = await rgExactSearch(
        repo.repoRoot,
        listed.files,
        plan.exact_patterns,
        input.scope,
        Math.max(limit * 4, 40),
        1,
        true,
        false,
      );
      exactHits = fallback.results;
      if (fallback.warning) warnings.push(fallback.warning);
    }
  }

  const candidates = rankCandidates(plan, fileHits, exactHits, input.task, limit);
  const extracted = await extractContext(
    repo.repoRoot,
    targetsFromCandidates(candidates),
    input.task,
    maxTokens,
  );
  warnings.push(...extracted.warnings);
  return {
    query_plan: plan,
    results: packSearchResults(candidates, extracted.blocks, maxTokens),
    warnings,
  };
}
