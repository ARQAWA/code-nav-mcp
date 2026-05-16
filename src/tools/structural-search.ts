import { clampLimit } from "../core/limits.js";
import { getRepoRoot } from "../core/repo.js";
import { structuralSearch } from "../core/astgrep-adapter.js";

export interface StructuralSearchInput {
  pattern: string;
  language: string;
  scope?: string[];
  limit?: number;
}

export async function structuralSearchTool(
  input: StructuralSearchInput,
  cwd = process.cwd(),
) {
  const repo = await getRepoRoot(cwd);
  return structuralSearch(
    repo.repoRoot,
    input.pattern,
    input.language,
    input.scope,
    clampLimit(input.limit, 50, 500),
  );
}
