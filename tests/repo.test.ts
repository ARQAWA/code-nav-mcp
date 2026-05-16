import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { defaultConfig } from "../src/core/config.js";
import { listCandidateFiles } from "../src/core/files.js";
import { getRepoRoot } from "../src/core/repo.js";
import { runCommand } from "../src/core/shell.js";

describe("repo and file listing", () => {
  it("detects git root and respects git ignore", async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), "code-nav-repo-test-"));
    await fs.mkdir(path.join(dir, "src"), { recursive: true });
    await fs.writeFile(path.join(dir, "src/visible.ts"), "export const visible = true;\n");
    await fs.writeFile(path.join(dir, "ignored.log"), "hidden\n");
    await fs.writeFile(path.join(dir, ".gitignore"), "*.log\n");
    await runCommand("git", ["init", "-b", "main"], { cwd: dir });
    const nested = path.join(dir, "src");
    const repo = await getRepoRoot(nested);
    expect(repo.repoRoot).toBe(await fs.realpath(dir));
    const listed = await listCandidateFiles(repo.repoRoot, repo.isGitRepo, defaultConfig);
    expect(listed.files.map((file) => file.path)).toContain("src/visible.ts");
    expect(listed.files.map((file) => file.path)).not.toContain("ignored.log");
  });
});
