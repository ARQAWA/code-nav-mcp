# Usage

Recommended workflow:

1. Recall product or project memory first.
2. Use `code_nav.search` for normal code discovery.
3. Use `code_nav.extract_context` before reading a larger file.
4. Edit code.
5. Run tests/builds.

Use `code_nav.find_file` for path discovery.

Use `code_nav.exact_search` for identifiers, strings, errors, imports,
Gherkin steps, JSON/TOML/YAML keys, env keys, and SQL names. It is ranked
candidate search, not exhaustive proof.

Use `code_nav.exact_audit` when you need exhaustive proof. It uses raw `rg` or
`git grep`, never fff and never RTK.

Use `code_nav.structural_search` only for AST/code-shape tasks.

Use RTK only for noisy shell output such as:

- `rtk git status`
- `rtk git diff`
- `rtk git log`
- `rtk npm test`
- `rtk pytest`
- `rtk docker logs`
- `rtk kubectl logs`

Do not use RTK as the main code search engine.

This MVP has no semantic search and no embeddings.
