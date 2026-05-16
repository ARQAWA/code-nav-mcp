import path from "node:path";
import { runCommand } from "./shell.js";
import type { RepoInfo } from "./types.js";

export async function getRepoRoot(cwd = process.cwd()): Promise<RepoInfo> {
  const resolvedCwd = path.resolve(cwd);
  const result = await runCommand("git", ["rev-parse", "--show-toplevel"], {
    cwd: resolvedCwd,
  });
  if (result.ok && result.stdout.trim()) {
    return {
      cwd: resolvedCwd,
      repoRoot: path.resolve(result.stdout.trim()),
      isGitRepo: true,
      warnings: [],
    };
  }
  return {
    cwd: resolvedCwd,
    repoRoot: resolvedCwd,
    isGitRepo: false,
    warnings: ["not a git repo; using cwd as repo_root"],
  };
}

export function toRepoRelative(repoRoot: string, targetPath: string): string {
  const absolute = path.isAbsolute(targetPath)
    ? path.resolve(targetPath)
    : path.resolve(repoRoot, targetPath);
  const rel = path.relative(repoRoot, absolute).replaceAll(path.sep, "/");
  return rel === "" ? "." : rel;
}

export function toAbsolute(repoRoot: string, relPath: string): string {
  return path.resolve(repoRoot, relPath);
}

export function isInsideRepo(repoRoot: string, targetPath: string): boolean {
  const rel = path.relative(repoRoot, path.resolve(repoRoot, targetPath));
  return rel === "" || (!rel.startsWith("..") && !path.isAbsolute(rel));
}
