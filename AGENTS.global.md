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
