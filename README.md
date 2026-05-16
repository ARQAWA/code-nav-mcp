# code_nav MCP

`code_nav` is an AI-native code navigation MCP server for deterministic repo
discovery. It is built for agents that should ask a code-aware tool for
compact, structured context instead of dumping files into the conversation.

This MVP has no semantic search, no embeddings, no vector database, no graph
index, no Qdrant, no CocoIndex, no Zoekt, and no background service.

## What It Uses

- `@ff-labs/fff-node` for fast file and content search when available.
- Probe CLI for compact code context extraction when available.
- ast-grep CLI for AST structural search when available.
- raw `rg` or `git grep` only for exhaustive audit.
- `git ls-files -co --exclude-standard` as the default file universe.

## Install For Development

```bash
git clone https://github.com/<your-user>/code-nav-mcp.git
cd code-nav-mcp
npm install
npm run build
npm test
```

Run locally:

```bash
node dist/cli.js doctor
node dist/cli.js self-test
node dist/cli.js mcp
```

## Tools

- `code_nav.health`
- `code_nav.find_file`
- `code_nav.exact_search`
- `code_nav.search`
- `code_nav.extract_context`
- `code_nav.structural_search`
- `code_nav.exact_audit`
- `code_nav.coverage`

Every search result includes `source` and `why_matched`. Output is JSON only.

## Optional Repo Config

No per-repo config is required. Optional `.code-navrc.json` supports:

```json
{
  "max_file_bytes": 2097152,
  "extra_exclude": [],
  "extra_include": [],
  "markdown": "normal",
  "result_limit": 12
}
```

Create it only when needed:

```bash
code-nav-mcp init --write-config
```

## Limitations

- fff indexes broadly, so `code_nav` post-filters through git-visible files.
- Probe and ast-grep are optional CLIs. Tools degrade clearly when missing.
- `exact_search` is ranked candidate search, not proof.
- `exact_audit` is proof mode and uses raw `rg` or `git grep`.

## Push Later

```bash
gh repo create code-nav-mcp --private --source=. --remote=origin --push
```

Or create a GitHub repo manually:

```bash
git remote add origin git@github.com:<your-user>/code-nav-mcp.git
git push -u origin main
```
