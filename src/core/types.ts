export type SourceName =
  | "fff"
  | "fallback"
  | "rg_fallback"
  | "raw_rg"
  | "git_grep"
  | "probe"
  | "ast-grep";

export interface CodeNavConfig {
  max_file_bytes: number;
  extra_exclude: string[];
  extra_include: string[];
  markdown: "normal" | "low" | "off";
  result_limit: number;
}

export interface RepoInfo {
  cwd: string;
  repoRoot: string;
  isGitRepo: boolean;
  warnings: string[];
}

export interface CandidateFile {
  path: string;
  absPath: string;
  size: number;
  extension: string;
  binary: boolean;
  tooLarge: boolean;
}

export interface FindFileResult {
  path: string;
  score: number;
  source: "fff" | "fallback";
  why_matched: string[];
}

export interface ExactSearchResult {
  path: string;
  line: number;
  snippet: string;
  pattern: string;
  source: "fff" | "rg_fallback";
  why_matched: string[];
}

export interface AuditMatch {
  path: string;
  line: number;
  snippet: string;
}

export interface AuditResult {
  pattern: string;
  count: number;
  truncated: boolean;
  matches: AuditMatch[];
  source: "raw_rg" | "git_grep";
  why: "exhaustive audit";
}

export interface ContextBlock {
  path: string;
  start_line: number;
  end_line: number;
  kind: "function" | "class" | "block" | "file_excerpt" | "config" | "excerpt";
  content: string;
  source: "probe" | "fallback";
  why_matched: string[];
}

export interface StructuralSearchResult {
  path: string;
  start_line: number;
  end_line: number;
  snippet: string;
  source: "ast-grep";
  why_matched: string[];
}

export interface QueryPlan {
  file_queries: string[];
  exact_patterns: string[];
  scope: string[];
}

export interface RankedCandidate {
  path: string;
  score: number;
  sources: string[];
  lines: number[];
  why_matched: string[];
}

export interface SearchResultItem {
  rank: number;
  path: string;
  start_line: number;
  end_line: number;
  kind: string;
  content: string;
  sources: string[];
  why_matched: string[];
}

export interface SearchResponse {
  query_plan: QueryPlan;
  results: SearchResultItem[];
  warnings: string[];
}
