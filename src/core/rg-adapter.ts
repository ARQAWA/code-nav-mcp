import { applyScope } from "./files.js";
import { trimToChars } from "./limits.js";
import { commandExists, runCommand } from "./shell.js";
import type { AuditResult, CandidateFile, ExactSearchResult } from "./types.js";

export async function rgExactSearch(
  repoRoot: string,
  files: CandidateFile[],
  patterns: string[],
  scope: string[] | undefined,
  limit: number,
  contextLines: number,
  fixed: boolean,
  caseSensitive: boolean,
): Promise<{ results: ExactSearchResult[]; warning?: string }> {
  const scopedFiles = applyScope(files, scope);
  const allowed = new Set(scopedFiles.map((file) => file.path));
  const results: ExactSearchResult[] = [];
  for (const pattern of patterns) {
    if (results.length >= limit) break;
    const args = [
      "--json",
      "--line-number",
      "--no-heading",
      "--color",
      "never",
      "--context",
      String(contextLines),
    ];
    if (fixed) args.push("--fixed-strings");
    if (!caseSensitive) args.push("--ignore-case");
    args.push(pattern);
    args.push(...scopeToArgs(scope));
    const result = await runCommand("rg", args, {
      cwd: repoRoot,
      maxBuffer: 20 * 1024 * 1024,
    });
    if (result.exitCode === 2) {
      return { results, warning: result.stderr || "rg returned error exit code 2" };
    }
    for (const line of result.stdout.split("\n")) {
      if (!line.trim()) continue;
      const event = safeJson(line);
      if (event?.type !== "match") continue;
      const relPath = event.data?.path?.text;
      if (!relPath || !allowed.has(relPath)) continue;
      results.push({
        path: relPath,
        line: event.data.line_number,
        snippet: trimToChars(String(event.data.lines?.text ?? "").trim()),
        pattern,
        source: "rg_fallback",
        why_matched: ["exact pattern matched"],
      });
      if (results.length >= limit) break;
    }
  }
  return { results };
}

export async function exactAudit(
  repoRoot: string,
  pattern: string,
  scope: string[] | undefined,
  fixed: boolean,
  caseSensitive: boolean,
  limit: number,
): Promise<AuditResult> {
  if (await commandExists("rg")) {
    return rgAudit(repoRoot, pattern, scope, fixed, caseSensitive, limit);
  }
  return gitGrepAudit(repoRoot, pattern, scope, fixed, caseSensitive, limit);
}

async function rgAudit(
  repoRoot: string,
  pattern: string,
  scope: string[] | undefined,
  fixed: boolean,
  caseSensitive: boolean,
  limit: number,
): Promise<AuditResult> {
  const args = ["--json", "--line-number", "--no-heading", "--color", "never"];
  if (fixed) args.push("--fixed-strings");
  if (!caseSensitive) args.push("--ignore-case");
  args.push(pattern);
  args.push(...scopeToArgs(scope));
  const result = await runCommand("rg", args, {
    cwd: repoRoot,
    maxBuffer: 50 * 1024 * 1024,
  });
  if (result.exitCode === 2) {
    return {
      pattern,
      count: 0,
      truncated: false,
      matches: [],
      source: "raw_rg",
      why: "exhaustive audit",
    };
  }
  let count = 0;
  const matches = [];
  for (const line of result.stdout.split("\n")) {
    if (!line.trim()) continue;
    const event = safeJson(line);
    if (event?.type !== "match") continue;
    count += 1;
    if (matches.length < limit) {
      matches.push({
        path: event.data.path.text,
        line: event.data.line_number,
        snippet: trimToChars(String(event.data.lines?.text ?? "").trim()),
      });
    }
  }
  return {
    pattern,
    count,
    truncated: count > limit,
    matches,
    source: "raw_rg",
    why: "exhaustive audit",
  };
}

async function gitGrepAudit(
  repoRoot: string,
  pattern: string,
  scope: string[] | undefined,
  fixed: boolean,
  caseSensitive: boolean,
  limit: number,
): Promise<AuditResult> {
  const args = ["grep", "-n"];
  if (fixed) args.push("-F");
  if (!caseSensitive) args.push("-i");
  args.push("--", pattern);
  if (scope?.length) args.push(...scope);
  const result = await runCommand("git", args, {
    cwd: repoRoot,
    maxBuffer: 50 * 1024 * 1024,
  });
  let count = 0;
  const matches = [];
  for (const line of result.stdout.split("\n")) {
    const match = /^(.*?):(\d+):(.*)$/.exec(line);
    if (!match) continue;
    count += 1;
    if (matches.length < limit) {
      matches.push({
        path: match[1]!,
        line: Number(match[2]),
        snippet: trimToChars(match[3]!.trim()),
      });
    }
  }
  return {
    pattern,
    count,
    truncated: count > limit,
    matches,
    source: "git_grep",
    why: "exhaustive audit",
  };
}

function scopeToArgs(scope?: string[]): string[] {
  if (!scope?.length) return ["."];
  const args: string[] = [];
  for (const item of scope) {
    if (item.includes("*")) args.push("--glob", item);
    else args.push(item);
  }
  return args;
}

function safeJson(line: string): any {
  try {
    return JSON.parse(line);
  } catch {
    return null;
  }
}
