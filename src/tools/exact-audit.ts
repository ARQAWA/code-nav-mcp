import { DEFAULT_AUDIT_LIMIT, clampLimit } from "../core/limits.js";
import { getRepoRoot } from "../core/repo.js";
import { exactAudit } from "../core/rg-adapter.js";

export interface ExactAuditInput {
  pattern: string;
  scope?: string[];
  fixed?: boolean;
  case_sensitive?: boolean;
  limit?: number;
}

export async function exactAuditTool(input: ExactAuditInput, cwd = process.cwd()) {
  const repo = await getRepoRoot(cwd);
  return exactAudit(
    repo.repoRoot,
    input.pattern,
    input.scope,
    input.fixed ?? true,
    input.case_sensitive ?? false,
    clampLimit(input.limit, DEFAULT_AUDIT_LIMIT, 2000),
  );
}
