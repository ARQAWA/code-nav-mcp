import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { exactAuditTool } from "../src/tools/exact-audit.js";
import { exactSearch } from "../src/tools/exact-search.js";
import { extractContextTool } from "../src/tools/extract-context.js";
import { search } from "../src/tools/search.js";
import { structuralSearchTool } from "../src/tools/structural-search.js";
import { runCommand } from "../src/core/shell.js";

let repo: string;

beforeEach(async () => {
  const root = path.resolve("fixtures/sample-repo");
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "code-nav-smoke-"));
  repo = path.join(tmp, "sample-repo");
  await fs.cp(root, repo, { recursive: true });
  await runCommand("git", ["init", "-b", "main"], { cwd: repo });
  await runCommand("git", ["add", "."], { cwd: repo });
});

describe("tool smoke tests", () => {
  it("finds exact matches", async () => {
    const results = await exactSearch({ patterns: ["InvoiceService", "cancelSubscription"] }, repo);
    expect(results.some((result) => result.path.includes("invoice_service.py"))).toBe(true);
    expect(results.some((result) => result.path.includes("cancel.ts"))).toBe(true);
  });

  it("extracts compact context", async () => {
    const results = await extractContextTool(
      { targets: ["src/billing/invoice_service.py:6"], max_tokens: 1000 },
      repo,
    );
    expect(results[0]?.content).toContain("create_recurring_invoice");
  });

  it("runs main search", async () => {
    const results = await search(
      {
        task: "after cancellation invoice is still created",
        memory_context: "billing subscription recurring invoice cancellation",
      },
      repo,
    );
    expect(
      results.results.some(
        (result) =>
          result.path.includes("billing/invoice") || result.path.includes("subscription/cancel"),
      ),
    ).toBe(true);
  });

  it("uses raw rg for exact audit", async () => {
    const result = await exactAuditTool({ pattern: "InvoiceService" }, repo);
    expect(result.source).toBe("raw_rg");
    expect(result.count).toBeGreaterThan(0);
  });

  it("structural search degrades if ast-grep is missing", async () => {
    const result = await structuralSearchTool(
      { pattern: "function $A($$$) { $$$ }", language: "typescript", limit: 5 },
      repo,
    );
    expect(Array.isArray(result.results)).toBe(true);
  });
});
