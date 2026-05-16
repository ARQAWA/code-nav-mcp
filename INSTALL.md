# Install

## Requirements

- Node.js 20+
- npm
- git

Optional tools:

- `probe` from `@probelabs/probe`
- `ast-grep` or `sg` from `@ast-grep/cli`
- `rg` from ripgrep
- `rtk` for noisy command output, not search truth

## Local Development Install

```bash
npm install
npm run build
npm test
npm run doctor
npm run self-test
```

The package exposes this bin after npm linking or package install:

```bash
code-nav-mcp
```

Default mode starts the MCP stdio server. `code-nav-mcp mcp` does the same.

## Optional Tooling

Install optional CLIs when you want full behavior:

```bash
npm install -g @probelabs/probe@latest
npm install -g @ast-grep/cli@latest
brew install ripgrep
```

`code_nav.health` and `code-nav-mcp doctor` report missing tools as warnings or
degraded modes. The MCP still works with git-visible files and `rg` fallback.

## Global Codex Setup

Global Codex setup is intentionally out of scope for this package pass. A
separate install prompt can later patch Codex config and global agent rules.
This repository currently does not write `~/.codex/config.toml` or
`~/.codex/AGENTS.md`.
