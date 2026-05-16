#!/usr/bin/env node
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { jsonText } from "./core/json.js";
import { getRepoRoot } from "./core/repo.js";
import { runCommand } from "./core/shell.js";
import { writeDefaultConfig } from "./core/config.js";
import { coverage } from "./tools/coverage.js";
import { health } from "./tools/health.js";
import { search } from "./tools/search.js";
import { startMcpServer } from "./mcp.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");

export async function main(argv = process.argv.slice(2)): Promise<void> {
  const command = argv[0] ?? "mcp";
  if (command === "mcp") {
    await startMcpServer();
    return;
  }
  if (command === "doctor") {
    console.log(jsonText(await health()));
    return;
  }
  if (command === "coverage") {
    console.log(jsonText(await coverage()));
    return;
  }
  if (command === "self-test") {
    console.log(jsonText(await runSelfTest()));
    return;
  }
  if (command === "init") {
    await runInit(argv.slice(1));
    return;
  }
  printHelp();
  process.exitCode = 1;
}

async function runInit(args: string[]): Promise<void> {
  const repo = await getRepoRoot(process.cwd());
  if (!args.includes("--write-config")) {
    console.log(
      jsonText({
        ok: true,
        repo_root: repo.repoRoot,
        wrote: false,
        note: "No config is required. Re-run with --write-config to create .code-navrc.json.",
      }),
    );
    return;
  }
  const configPath = await writeDefaultConfig(repo.repoRoot);
  console.log(jsonText({ ok: true, repo_root: repo.repoRoot, wrote: true, path: configPath }));
}

async function runSelfTest() {
  const fixture = path.resolve(projectRoot, "fixtures/sample-repo");
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "code-nav-self-test-"));
  const repo = path.join(tmp, "sample-repo");
  await fs.cp(fixture, repo, { recursive: true });
  await runCommand("git", ["init", "-b", "main"], { cwd: repo });
  await runCommand("git", ["add", "."], { cwd: repo });
  const healthResult = await health(repo);
  const searchResult = await search(
    {
      task: "after cancellation invoice is still created",
      memory_context: "billing subscription recurring invoice cancellation",
      limit: 8,
    },
    repo,
  );
  const paths = searchResult.results.map((result) => result.path);
  const ok = paths.some(
    (item) => item.includes("billing/invoice") || item.includes("subscription/cancel"),
  );
  return {
    ok,
    fixture_repo: repo,
    health: healthResult,
    result_paths: paths,
    warnings: searchResult.warnings,
  };
}

function printHelp(): void {
  console.error(`code-nav-mcp

Usage:
  code-nav-mcp              Start MCP stdio server
  code-nav-mcp mcp          Start MCP stdio server
  code-nav-mcp doctor       Print JSON dependency health
  code-nav-mcp init         Show optional repo config note
  code-nav-mcp init --write-config
  code-nav-mcp self-test    Run fixture self-test
  code-nav-mcp coverage     Print current repo coverage JSON`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.stack || error.message : String(error));
  process.exitCode = 1;
});
