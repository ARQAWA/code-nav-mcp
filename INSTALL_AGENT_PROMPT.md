# Install Agent Prompt

Use this prompt with Codex / CodeCLI on the target machine.

```text
You are installing code_nav MCP from GitHub.

Goal:
- Install one shared code_nav MCP on this machine.
- Configure Codex / CodeCLI globally to use this MCP.
- Install Code Navigation Rules in Codex global AGENTS.
- Verify the MCP server, tools, and installed rules.

Repository:
https://github.com/ARQAWA/code-nav-mcp

Important model:
- One machine gets one shared code_nav MCP install.
- Install the app under `$HOME/.local/share/code-nav-mcp/app`.
- Install one stable command at `$HOME/.local/bin/code-nav-mcp`.
- code_nav works in any git repo automatically.
- No per-repo config is required by default.
- code_nav detects repo root with `git rev-parse --show-toplevel`.
- code_nav discovers files with `git ls-files -co --exclude-standard`.
- It respects `.gitignore`, `.git/info/exclude`, and global git excludes.
- Optional `.code-navrc.json` is only for rare repo overrides.

Hard rules:
- Codex / CodeCLI only.
- Do not configure Claude Code.
- Do not configure Cloud Code.
- Do not create a database.
- Do not store secrets.
- Do not create `.env`, `.env.local`, or `.env.example`.
- Do not add semantic search.
- Do not add embeddings.
- Do not add Qdrant.
- Do not add CocoIndex.
- Do not add Zoekt.
- Do not add graph tools.
- Do not clone into an application/project repository.
- Do not clone into `PycharmProjects`.
- Do not clone into the current working project.
- Preserve unrelated user config and global rules.

Expected defaults:
- App path:
  `$HOME/.local/share/code-nav-mcp/app`
- MCP command:
  `$HOME/.local/bin/code-nav-mcp`
- Codex MCP server name:
  `code_nav`
- Codex config:
  `$HOME/.codex/config.toml`
- Codex global AGENTS:
  `$HOME/.codex/AGENTS.md`

Install steps:

1. Detect the host.
   - Continue only if the current host is Codex / CodeCLI.
   - If the host is not Codex / CodeCLI, stop and report that this prompt is
     intentionally Codex-only.

2. Check prerequisites.
   - macOS is expected.
   - `git` must exist.
   - Node.js must be >= 20.
   - `npm` must exist.
   - If Homebrew exists, prefer it for system tools.

3. Clone or update the repo.
   - Install it as a user-level utility, not as a project checkout.
   - Use:
     `$HOME/.local/share/code-nav-mcp/app`
   - Run:
     `mkdir -p "$HOME/.local/share/code-nav-mcp"`
     `git clone https://github.com/ARQAWA/code-nav-mcp "$HOME/.local/share/code-nav-mcp/app"`
   - If the app directory already exists:
     - If it is this repo, run:
       `git -C "$HOME/.local/share/code-nav-mcp/app" pull --ff-only`
     - If it is not this repo, stop and ask the user.
   - Then set:
     `APP_DIR="$HOME/.local/share/code-nav-mcp/app"`
   - Run all repo commands below from `$APP_DIR`.

4. Install Node dependencies.
   - Run:
     `npm install`

5. Build the project.
   - Run:
     `npm run build`

6. Verify package tests.
   - Run:
     `npm test`

7. Install optional code navigation tools.
   - Probe:
     - If `probe` is missing, run:
       `npm install -g @probelabs/probe@latest`
   - ast-grep:
     - If both `ast-grep` and `sg` are missing, run:
       `npm install -g @ast-grep/cli@latest`
   - ripgrep:
     - If `rg` is missing and `brew` exists, run:
       `brew install ripgrep`
     - Else if `cargo` exists, run:
       `cargo install ripgrep`
     - Else warn with manual install instructions.
   - RTK:
     - If `rtk` is missing and `brew` exists, run:
       `brew install rtk`
     - Else if `curl` exists, run:
       `curl -fsSL https://raw.githubusercontent.com/rtk-ai/rtk/refs/heads/master/install.sh | sh`
     - Else if `cargo` exists, run:
       `cargo install --git https://github.com/rtk-ai/rtk`
     - Else warn with manual install instructions.
   - If RTK is present, run:
     `rtk init -g --codex`
   - Do not fail the whole install if RTK setup fails. Warn and continue.

8. Install the global command wrapper.
   - Run:
     `mkdir -p "$HOME/.local/bin"`
   - Write `$HOME/.local/bin/code-nav-mcp`:

     ```
     #!/usr/bin/env bash
     set -euo pipefail
     APP_DIR="$HOME/.local/share/code-nav-mcp/app"
     exec node "$APP_DIR/dist/cli.js" "$@"
     ```

   - Run:
     `chmod +x "$HOME/.local/bin/code-nav-mcp"`
   - If `$HOME/.local/bin` is not on PATH, warn the user.

9. Verify the wrapper.
   - Run:
     `$HOME/.local/bin/code-nav-mcp doctor`
     `$HOME/.local/bin/code-nav-mcp self-test`
   - `doctor` may warn about optional tools only if automatic install failed.
   - `self-test` must return `"ok": true`.

10. Configure Codex MCP globally.
    - Ensure `$HOME/.codex` exists.
    - Add or replace only the `mcp_servers.code_nav` block in:
      `$HOME/.codex/config.toml`
    - Preserve all unrelated config.
    - Use an absolute home path. Do not leave `$HOME` literal in TOML.

    Target block:

    ```
    [mcp_servers.code_nav]
    command = "/ABSOLUTE/HOME/.local/bin/code-nav-mcp"
    args = []
    startup_timeout_sec = 20
    tool_timeout_sec = 60
    enabled = true
    required = true
    ```

11. Install Code Navigation Rules into Codex global AGENTS.
    - Ensure `$HOME/.codex/AGENTS.md` exists.
    - Install only the managed block below.
    - Preserve unrelated user rules outside the managed block.
    - If an older Code Navigation block exists, replace the whole block.
    - Do not merge old conflicting text. The current repo version wins.

    Copy this managed block exactly. Strip the prompt indentation when
    installing it; the installed block must start with the HTML comment:

    START_CODE_NAV_MCP_GLOBAL_RULES_COPY
    <!-- CODE_NAV_MCP_GLOBAL_RULES_START -->
    # Code Navigation Rules

    For repository code discovery, use code_nav first.

    Do not use grep, rg, find, fd, cat, less, head, tail, or sed for normal
    code discovery.

    Use:
    - code_nav.search for general code discovery after product memory lookup.
    - code_nav.find_file for file/path discovery.
    - code_nav.exact_search for identifiers, strings, errors, imports,
      Gherkin steps, JSON/TOML/YAML keys, env keys, SQL names.
    - code_nav.extract_context before reading whole files.
    - code_nav.structural_search only for AST/code-shape tasks.
    - code_nav.exact_audit only when exhaustive proof is required.

    Bash is still allowed for:
    - git operations
    - tests
    - builds
    - package managers
    - project scripts
    - emergency fallback after code_nav failure

    RTK rule:
    Use RTK for noisy shell outputs:
    - rtk git status
    - rtk git diff
    - rtk git log
    - rtk pytest
    - rtk npm test
    - rtk cargo test
    - rtk go test
    - rtk docker logs
    - rtk kubectl logs

    Do not use RTK as the main code search engine.
    Do not use rtk rg for exact audit.
    For exact audit, use code_nav.exact_audit, which uses raw rg/git grep.

    This MVP has no semantic search.
    Do not use embeddings unless the user explicitly asks for semantic search.
    <!-- CODE_NAV_MCP_GLOBAL_RULES_END -->
    END_CODE_NAV_MCP_GLOBAL_RULES_COPY

12. Verify static checks.
    - From `$APP_DIR`, run:
      `npm run build`
      `npm test`
      `npm run doctor`
      `npm run self-test`

13. Verify MCP over stdio.
    - From `$APP_DIR`, run this smoke test:

      ```
      node --input-type=module <<'NODE'
      import { Client } from '@modelcontextprotocol/sdk/client/index.js';
      import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

      const command = `${process.env.HOME}/.local/bin/code-nav-mcp`;
      const transport = new StdioClientTransport({ command, args: [] });
      const client = new Client({ name: 'code-nav-install-check', version: '1.0.0' });
      await client.connect(transport);
      const tools = await client.listTools();
      const names = tools.tools.map((tool) => tool.name).sort();
      const required = [
        'code_nav.coverage',
        'code_nav.exact_audit',
        'code_nav.exact_search',
        'code_nav.extract_context',
        'code_nav.find_file',
        'code_nav.health',
        'code_nav.search',
        'code_nav.structural_search',
      ];
      for (const name of required) {
        if (!names.includes(name)) throw new Error(`Missing tool: ${name}`);
      }
      const health = await client.callTool({
        name: 'code_nav.health',
        arguments: {},
      });
      console.log(JSON.stringify({
        ok: true,
        tools: names,
        health_content_type: health.content?.[0]?.type,
      }, null, 2));
      await client.close();
      NODE
      ```

14. Verify installed Codex config.
    - Confirm `$HOME/.codex/config.toml` has exactly one
      `mcp_servers.code_nav` block.
    - Confirm it points to:
      `$HOME/.local/bin/code-nav-mcp`

15. Verify installed rules.
    - Confirm `$HOME/.codex/AGENTS.md` contains exactly one
      `CODE_NAV_MCP_GLOBAL_RULES` managed block.
    - Confirm older Code Navigation blocks were replaced.
    - Confirm unrelated user rules outside the block were preserved.

16. Final report.
    Report:
    - app install path;
    - MCP command path;
    - Codex config path;
    - Codex AGENTS path;
    - installed/reused tool versions;
    - whether optional tools are degraded;
    - checks passed;
    - exact errors, if any.
```
