import { loadConfig } from "../core/config.js";
import { listCandidateFiles } from "../core/files.js";
import { getRepoRoot } from "../core/repo.js";

export async function coverage(cwd = process.cwd()) {
  const repo = await getRepoRoot(cwd);
  const loaded = await loadConfig(repo.repoRoot);
  const listed = await listCandidateFiles(repo.repoRoot, repo.isGitRepo, loaded.config);
  const extensions: Record<string, number> = {};
  for (const file of listed.files) {
    const ext = file.extension || "[none]";
    extensions[ext] = (extensions[ext] ?? 0) + 1;
  }
  return {
    repo_root: repo.repoRoot,
    mode: "no-semantic",
    tracked_and_untracked_files: listed.files.length,
    extensions: Object.fromEntries(Object.entries(extensions).sort()),
    skipped: listed.skipped,
    code_navrc: loaded.path,
    warnings: [...repo.warnings, ...loaded.warnings, ...listed.warnings],
  };
}
