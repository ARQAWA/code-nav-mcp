#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { resolve } from "node:path";

const cli = resolve("dist/cli.js");
if (!existsSync(cli)) {
  console.error("dist/cli.js is missing. Run npm run build first.");
  process.exit(1);
}
const result = spawnSync(process.execPath, [cli, "self-test"], { stdio: "inherit" });
process.exit(result.status ?? 1);
