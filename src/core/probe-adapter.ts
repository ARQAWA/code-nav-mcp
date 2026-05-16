import fs from "node:fs/promises";
import path from "node:path";
import { approxTokens } from "./limits.js";
import { commandExists, commandVersion, runCommand } from "./shell.js";
import type { ContextBlock } from "./types.js";

interface ParsedTarget {
  path: string;
  start?: number;
  end?: number;
}

export async function probeVersion(): Promise<{ ok: boolean; version: string | null }> {
  return commandVersion("probe", ["--version"]);
}

export async function extractContext(
  repoRoot: string,
  targets: string[],
  query: string | undefined,
  maxTokens: number,
): Promise<{ blocks: ContextBlock[]; warnings: string[] }> {
  const warnings: string[] = [];
  const blocks: ContextBlock[] = [];
  const hasProbe = await commandExists("probe");
  for (const target of targets) {
    if (approxTokens(blocks.map((block) => block.content).join("\n")) >= maxTokens) break;
    const parsed = parseTarget(target);
    if (!parsed) {
      warnings.push(`invalid target: ${target}`);
      continue;
    }
    if (hasProbe) {
      const probeBlock = await tryProbe(repoRoot, parsed, query);
      if (probeBlock) {
        blocks.push(probeBlock);
        continue;
      }
      warnings.push(`probe failed for ${target}; used fallback`);
    }
    blocks.push(await fallbackExtract(repoRoot, parsed));
  }
  return { blocks: trimBlocks(blocks, maxTokens), warnings };
}

async function tryProbe(
  repoRoot: string,
  target: ParsedTarget,
  query?: string,
): Promise<ContextBlock | null> {
  const locator =
    target.start && target.end
      ? `${target.path}:${target.start}-${target.end}`
      : target.start
        ? `${target.path}:${target.start}`
        : target.path;
  const attempts = [
    ["extract", locator, "--format", "json"],
    ["extract", locator],
    ["search", query ?? locator, target.path],
  ];
  for (const args of attempts) {
    const result = await runCommand("probe", args, { cwd: repoRoot, maxBuffer: 5 * 1024 * 1024 });
    if (!result.ok || !result.stdout.trim()) continue;
    const content = result.stdout.trim();
    return {
      path: target.path,
      start_line: target.start ?? 1,
      end_line: target.end ?? target.start ?? Math.max(1, content.split("\n").length),
      kind: "block",
      content,
      source: "probe",
      why_matched: ["Probe extracted clean code context"],
    };
  }
  return null;
}

async function fallbackExtract(repoRoot: string, target: ParsedTarget): Promise<ContextBlock> {
  const absPath = path.join(repoRoot, target.path);
  const raw = await fs.readFile(absPath, "utf8");
  const lines = raw.split(/\r?\n/);
  const start = Math.max(1, target.start ? target.start - 20 : 1);
  const end = Math.min(lines.length, target.end ? target.end + 20 : Math.min(lines.length, 200));
  const content = lines.slice(start - 1, end).join("\n");
  return {
    path: target.path,
    start_line: start,
    end_line: end,
    kind: inferKind(target.path),
    content,
    source: "fallback",
    why_matched: target.start
      ? ["target line expanded to compact fallback excerpt"]
      : ["target file expanded to compact fallback excerpt"],
  };
}

function parseTarget(target: string): ParsedTarget | null {
  const match = /^(.+?)(?::(\d+)(?:-(\d+))?)?$/.exec(target);
  if (!match) return null;
  return {
    path: match[1]!.replaceAll("\\", "/"),
    start: match[2] ? Number(match[2]) : undefined,
    end: match[3] ? Number(match[3]) : undefined,
  };
}

function inferKind(filePath: string): ContextBlock["kind"] {
  const ext = path.extname(filePath).toLowerCase();
  if ([".toml", ".json", ".yaml", ".yml", ".ini"].includes(ext)) return "config";
  return "file_excerpt";
}

function trimBlocks(blocks: ContextBlock[], maxTokens: number): ContextBlock[] {
  const kept: ContextBlock[] = [];
  let used = 0;
  for (const block of blocks) {
    const tokens = approxTokens(block.content);
    if (used + tokens > maxTokens && kept.length > 0) break;
    kept.push(block);
    used += tokens;
  }
  return kept;
}
