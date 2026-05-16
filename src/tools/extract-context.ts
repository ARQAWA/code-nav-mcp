import { DEFAULT_CONTEXT_TOKENS, clampLimit } from "../core/limits.js";
import { getRepoRoot } from "../core/repo.js";
import { extractContext } from "../core/probe-adapter.js";

export interface ExtractContextInput {
  targets: string[];
  query?: string;
  max_tokens?: number;
}

export async function extractContextTool(
  input: ExtractContextInput,
  cwd = process.cwd(),
) {
  const repo = await getRepoRoot(cwd);
  const extracted = await extractContext(
    repo.repoRoot,
    input.targets,
    input.query,
    clampLimit(input.max_tokens, DEFAULT_CONTEXT_TOKENS, 50_000),
  );
  return extracted.blocks;
}
