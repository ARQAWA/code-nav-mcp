import { trimToChars } from "./limits.js";
import { commandExists, commandVersion, runCommand } from "./shell.js";
import type { StructuralSearchResult } from "./types.js";

export async function detectAstGrep(): Promise<{
  ok: boolean;
  command: "ast-grep" | "sg" | null;
  version: string | null;
}> {
  for (const command of ["ast-grep", "sg"] as const) {
    if (await commandExists(command)) {
      const version = await commandVersion(command, ["--version"]);
      return { ok: true, command, version: version.version };
    }
  }
  return { ok: false, command: null, version: null };
}

export async function structuralSearch(
  repoRoot: string,
  pattern: string,
  language: string,
  scope: string[] | undefined,
  limit: number,
): Promise<{ results: StructuralSearchResult[]; warnings: string[] }> {
  const detected = await detectAstGrep();
  if (!detected.ok || !detected.command) {
    return { results: [], warnings: ["ast-grep/sg is not installed"] };
  }
  const args = ["--pattern", pattern, "--lang", language, "--json"];
  if (scope?.length) args.push(...scope);
  else args.push(".");
  const result = await runCommand(detected.command, args, {
    cwd: repoRoot,
    maxBuffer: 10 * 1024 * 1024,
  });
  if (!result.ok && !result.stdout.trim()) {
    return { results: [], warnings: [result.stderr || "ast-grep failed"] };
  }
  const parsed = parseAstGrepJson(result.stdout, limit);
  if (parsed.length > 0) return { results: parsed, warnings: [] };
  return { results: parseAstGrepText(result.stdout, limit), warnings: [] };
}

function parseAstGrepJson(stdout: string, limit: number): StructuralSearchResult[] {
  try {
    const value = JSON.parse(stdout);
    const items = Array.isArray(value) ? value : [value];
    return items.slice(0, limit).map((item: any) => ({
      path: item.file ?? item.path ?? item.filePath ?? "",
      start_line: item.range?.start?.line ? item.range.start.line + 1 : 1,
      end_line: item.range?.end?.line ? item.range.end.line + 1 : 1,
      snippet: trimToChars(String(item.text ?? item.match ?? "")),
      source: "ast-grep",
      why_matched: ["AST pattern matched"],
    }));
  } catch {
    return [];
  }
}

function parseAstGrepText(stdout: string, limit: number): StructuralSearchResult[] {
  return stdout
    .split("\n")
    .filter(Boolean)
    .slice(0, limit)
    .map((line) => {
      const match = /^(.*?):(\d+)(?::(\d+))?:\s*(.*)$/.exec(line);
      return {
        path: match?.[1] ?? "",
        start_line: Number(match?.[2] ?? 1),
        end_line: Number(match?.[2] ?? 1),
        snippet: trimToChars(match?.[4] ?? line),
        source: "ast-grep" as const,
        why_matched: ["AST pattern matched"],
      };
    });
}
