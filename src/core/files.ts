import fs from "node:fs/promises";
import path from "node:path";
import fg from "fast-glob";
import { runCommand } from "./shell.js";
import type { CandidateFile, CodeNavConfig } from "./types.js";

export interface FileListResult {
  files: CandidateFile[];
  skipped: { binary: number; too_large: number };
  warnings: string[];
}

export async function listCandidateFiles(
  repoRoot: string,
  isGitRepo: boolean,
  config: CodeNavConfig,
): Promise<FileListResult> {
  const warnings: string[] = [];
  let paths: string[] = [];
  if (isGitRepo) {
    const result = await runCommand(
      "git",
      ["ls-files", "-co", "--exclude-standard", "-z"],
      { cwd: repoRoot, maxBuffer: 50 * 1024 * 1024 },
    );
    if (result.ok) {
      paths = result.stdout.split("\0").filter(Boolean);
    } else {
      warnings.push(`git ls-files failed: ${result.stderr}`);
    }
  }
  if (paths.length === 0) {
    paths = await fg(["**/*"], {
      cwd: repoRoot,
      onlyFiles: true,
      dot: true,
      ignore: [".git/**", "node_modules/**", "dist/**", "coverage/**"],
    });
    if (!isGitRepo) warnings.push("used fast-glob fallback because repo is not git");
  }

  const includeSet = new Set(paths.map(normalizeRel));
  for (const include of config.extra_include) {
    const matches = await fg(include, { cwd: repoRoot, onlyFiles: true, dot: true });
    for (const match of matches) includeSet.add(normalizeRel(match));
  }

  const files: CandidateFile[] = [];
  const skipped = { binary: 0, too_large: 0 };
  for (const relPath of [...includeSet].sort()) {
    if (matchesAny(relPath, config.extra_exclude)) continue;
    if (config.markdown === "off" && isMarkdown(relPath)) continue;
    const absPath = path.join(repoRoot, relPath);
    let stat;
    try {
      stat = await fs.stat(absPath);
    } catch {
      continue;
    }
    if (!stat.isFile()) continue;
    const binary = await isBinaryFile(absPath);
    const tooLarge = stat.size > config.max_file_bytes;
    if (binary) skipped.binary += 1;
    if (tooLarge) skipped.too_large += 1;
    if (binary || tooLarge) continue;
    files.push({
      path: normalizeRel(relPath),
      absPath,
      size: stat.size,
      extension: path.extname(relPath),
      binary,
      tooLarge,
    });
  }
  return { files, skipped, warnings };
}

export function applyScope<T extends { path: string }>(items: T[], scope?: string[]): T[] {
  const cleanScope = (scope ?? []).filter(Boolean);
  if (cleanScope.length === 0) return items;
  return items.filter((item) => matchesAny(item.path, cleanScope));
}

export function matchesAny(relPath: string, patterns: string[]): boolean {
  return patterns.some((pattern) => matchesPattern(relPath, pattern));
}

export function matchesPattern(relPath: string, pattern: string): boolean {
  const normalized = normalizeRel(relPath);
  const clean = normalizeRel(pattern).replace(/^\/+/, "");
  if (!clean) return true;
  if (!clean.includes("*")) {
    return normalized === clean || normalized.startsWith(`${clean.replace(/\/$/, "")}/`);
  }
  const re = globToRegExp(clean);
  return re.test(normalized);
}

export function normalizeRel(value: string): string {
  return value.replaceAll("\\", "/").replace(/^\.\/+/, "");
}

async function isBinaryFile(absPath: string): Promise<boolean> {
  const handle = await fs.open(absPath, "r");
  try {
    const buffer = Buffer.alloc(4096);
    const { bytesRead } = await handle.read(buffer, 0, buffer.length, 0);
    return buffer.subarray(0, bytesRead).includes(0);
  } finally {
    await handle.close();
  }
}

function globToRegExp(pattern: string): RegExp {
  let out = "^";
  for (let i = 0; i < pattern.length; i += 1) {
    const ch = pattern[i];
    const next = pattern[i + 1];
    if (ch === "*" && next === "*") {
      out += ".*";
      i += 1;
    } else if (ch === "*") {
      out += "[^/]*";
    } else if (ch === "?") {
      out += ".";
    } else {
      out += escapeRegExp(ch ?? "");
    }
  }
  return new RegExp(`${out}$`);
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function isMarkdown(relPath: string): boolean {
  return [".md", ".mdx", ".markdown"].includes(path.extname(relPath).toLowerCase());
}
