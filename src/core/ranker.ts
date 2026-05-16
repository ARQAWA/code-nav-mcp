import path from "node:path";
import type {
  ExactSearchResult,
  FindFileResult,
  QueryPlan,
  RankedCandidate,
} from "./types.js";

const CODE_EXTENSIONS = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".py",
  ".rs",
  ".go",
  ".java",
  ".kt",
  ".rb",
  ".php",
  ".cs",
  ".cpp",
  ".c",
  ".h",
  ".hpp",
]);

const CONFIG_EXTENSIONS = new Set([".json", ".toml", ".yaml", ".yml", ".ini", ".env"]);

export function rankCandidates(
  plan: QueryPlan,
  fileHits: FindFileResult[],
  exactHits: ExactSearchResult[],
  task: string,
  limit: number,
): RankedCandidate[] {
  const map = new Map<string, RankedCandidate>();
  const ensure = (filePath: string): RankedCandidate => {
    const existing = map.get(filePath);
    if (existing) return existing;
    const candidate: RankedCandidate = {
      path: filePath,
      score: 0,
      sources: [],
      lines: [],
      why_matched: [],
    };
    map.set(filePath, candidate);
    return candidate;
  };

  for (const hit of fileHits) {
    const candidate = ensure(hit.path);
    candidate.score += hit.score * 4;
    candidate.sources.push(hit.source);
    candidate.why_matched.push(...hit.why_matched);
  }

  const exactByFile = new Map<string, Set<string>>();
  for (const hit of exactHits) {
    const candidate = ensure(hit.path);
    candidate.score += 5;
    candidate.sources.push(hit.source);
    candidate.lines.push(hit.line);
    candidate.why_matched.push(`exact term ${hit.pattern} matched`);
    const set = exactByFile.get(hit.path) ?? new Set<string>();
    set.add(hit.pattern.toLowerCase());
    exactByFile.set(hit.path, set);
  }

  for (const candidate of map.values()) {
    const ext = path.extname(candidate.path).toLowerCase();
    const lowerTask = task.toLowerCase();
    const patternCount = exactByFile.get(candidate.path)?.size ?? 0;
    if (patternCount > 1) candidate.score += patternCount * 2;
    if (CODE_EXTENSIONS.has(ext)) {
      candidate.score += 1.5;
      candidate.why_matched.push("code-like extension boosted");
    }
    if (CONFIG_EXTENSIONS.has(ext) && /config|env|setting|toml|yaml|json/.test(lowerTask)) {
      candidate.score += 2;
      candidate.why_matched.push("config file boosted for config-like query");
    }
    if (/test|spec/.test(lowerTask) && /(^|\/)(test|tests|spec|__tests__)\//.test(candidate.path)) {
      candidate.score += 2;
      candidate.why_matched.push("test file boosted for test-like query");
    }
    if (!/docs?|readme|markdown/.test(lowerTask) && /\.mdx?$/.test(candidate.path)) {
      candidate.score -= 3;
      candidate.why_matched.push("markdown lowered because task is not docs-focused");
    }
    if (/generated|dist|build|vendor|lockfile|package-lock/.test(candidate.path)) {
      candidate.score -= 4;
      candidate.why_matched.push("generated-looking path lowered");
    }
    for (const query of plan.file_queries) {
      if (candidate.path.toLowerCase().includes(query.toLowerCase())) {
        candidate.score += 1.5;
        candidate.why_matched.push(`path matched query term ${query}`);
      }
    }
    candidate.sources = [...new Set(candidate.sources)];
    candidate.lines = [...new Set(candidate.lines)].sort((a, b) => a - b);
    candidate.why_matched = [...new Set(candidate.why_matched)];
  }

  return [...map.values()]
    .filter((candidate) => candidate.score > 0)
    .sort((a, b) => b.score - a.score || a.path.localeCompare(b.path))
    .slice(0, limit);
}
