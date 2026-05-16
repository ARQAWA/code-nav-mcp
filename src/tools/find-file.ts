import { loadConfig } from "../core/config.js";
import { fffFindFiles } from "../core/fff-adapter.js";
import { clampLimit } from "../core/limits.js";
import { getRepoRoot } from "../core/repo.js";
import { listCandidateFiles } from "../core/files.js";

export interface FindFileInput {
  query: string;
  scope?: string[];
  limit?: number;
}

export async function findFile(input: FindFileInput, cwd = process.cwd()) {
  const repo = await getRepoRoot(cwd);
  const loaded = await loadConfig(repo.repoRoot);
  const listed = await listCandidateFiles(repo.repoRoot, repo.isGitRepo, loaded.config);
  const limit = clampLimit(input.limit, 20, 200);
  const result = await fffFindFiles(
    repo.repoRoot,
    listed.files,
    input.query,
    input.scope,
    limit,
  );
  return result.results;
}
