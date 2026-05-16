import { approxTokens } from "./limits.js";
import type { ContextBlock, RankedCandidate, SearchResultItem } from "./types.js";

export function targetsFromCandidates(candidates: RankedCandidate[]): string[] {
  return candidates.map((candidate) => {
    const line = candidate.lines[0];
    return line ? `${candidate.path}:${line}` : candidate.path;
  });
}

export function packSearchResults(
  candidates: RankedCandidate[],
  blocks: ContextBlock[],
  maxTokens: number,
): SearchResultItem[] {
  const byPath = new Map(blocks.map((block) => [block.path, block]));
  const results: SearchResultItem[] = [];
  let used = 0;
  for (const candidate of candidates) {
    const block = byPath.get(candidate.path);
    if (!block) continue;
    const tokens = approxTokens(block.content);
    if (results.length > 0 && used + tokens > maxTokens) break;
    used += tokens;
    results.push({
      rank: results.length + 1,
      path: block.path,
      start_line: block.start_line,
      end_line: block.end_line,
      kind: block.kind,
      content: block.content,
      sources: [...new Set([...candidate.sources, block.source])],
      why_matched: [...new Set([...candidate.why_matched, ...block.why_matched])],
    });
  }
  return results;
}
