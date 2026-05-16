import { detectAstGrep } from "../core/astgrep-adapter.js";
import { loadConfig } from "../core/config.js";
import { getFffStatus } from "../core/fff-adapter.js";
import { getRepoRoot } from "../core/repo.js";
import { commandVersion, runCommand } from "../core/shell.js";
import { rtkStatus } from "../core/rtk-adapter.js";

export async function health(cwd = process.cwd()) {
  const repo = await getRepoRoot(cwd);
  const config = await loadConfig(repo.repoRoot);
  const [git, probe, rg, rtk, astGrep, fff, gitGrep] = await Promise.all([
    commandVersion("git", ["--version"]),
    commandVersion("probe", ["--version"]),
    commandVersion("rg", ["--version"]),
    rtkStatus(),
    detectAstGrep(),
    getFffStatus(repo.repoRoot),
    runCommand("git", ["grep", "--help"], { cwd: repo.repoRoot }),
  ]);
  const warnings = [
    ...repo.warnings,
    ...config.warnings,
    ...(fff.warning ? [`fff: ${fff.warning}`] : []),
    ...(probe.ok ? [] : ["probe is not installed; extract_context will fallback"]),
    ...(astGrep.ok ? [] : ["ast-grep/sg is not installed; structural_search unavailable"]),
    ...(rg.ok ? [] : ["rg is not installed; exact_audit may use git grep"]),
    ...(rtk.ok ? [] : ["rtk is not installed; noisy-output helper unavailable"]),
  ];
  return {
    ok: git.ok,
    repo_root: repo.repoRoot,
    dependencies: {
      git: { ok: git.ok, version: git.version },
      git_grep: { ok: gitGrep.exitCode === 0 || gitGrep.exitCode === 129 },
      fff: { ok: fff.mode === "node", mode: fff.mode },
      probe: { ok: probe.ok, version: probe.version },
      ast_grep: {
        ok: astGrep.ok,
        command: astGrep.command,
        version: astGrep.version,
      },
      rg: { ok: rg.ok, version: rg.version },
      rtk: { ok: rtk.ok, version: rtk.version },
    },
    config: {
      mode: "auto",
      code_navrc: config.path,
    },
    warnings,
  };
}
