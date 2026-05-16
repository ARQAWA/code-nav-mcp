import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod/v4";
import { mcpJson } from "./core/json.js";
import { coverage } from "./tools/coverage.js";
import { exactAuditTool } from "./tools/exact-audit.js";
import { exactSearch } from "./tools/exact-search.js";
import { extractContextTool } from "./tools/extract-context.js";
import { findFile } from "./tools/find-file.js";
import { health } from "./tools/health.js";
import { search } from "./tools/search.js";
import { structuralSearchTool } from "./tools/structural-search.js";

export function createServer(): McpServer {
  const server = new McpServer({
    name: "code_nav",
    version: "0.1.0",
  });

  server.registerTool(
    "code_nav.health",
    {
      description: "Check repo detection and code_nav dependency health.",
      inputSchema: {},
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async () => mcpJson(await health()),
  );

  server.registerTool(
    "code_nav.find_file",
    {
      description: "Find repo-relative files with fff or git-visible fallback.",
      inputSchema: {
        query: z.string(),
        scope: z.array(z.string()).optional(),
        limit: z.number().int().positive().optional(),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async (input) => mcpJson(await findFile(input)),
  );

  server.registerTool(
    "code_nav.exact_search",
    {
      description: "Ranked candidate exact text search; not exhaustive proof.",
      inputSchema: {
        patterns: z.array(z.string()).min(1),
        scope: z.array(z.string()).optional(),
        limit: z.number().int().positive().optional(),
        context_lines: z.number().int().min(0).optional(),
        fixed: z.boolean().optional(),
        case_sensitive: z.boolean().optional(),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async (input) => mcpJson(await exactSearch(input)),
  );

  server.registerTool(
    "code_nav.exact_audit",
    {
      description: "Exhaustive exact audit using raw rg or git grep.",
      inputSchema: {
        pattern: z.string(),
        scope: z.array(z.string()).optional(),
        fixed: z.boolean().optional(),
        case_sensitive: z.boolean().optional(),
        limit: z.number().int().positive().optional(),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async (input) => mcpJson(await exactAuditTool(input)),
  );

  server.registerTool(
    "code_nav.extract_context",
    {
      description: "Extract compact code context with Probe or fallback ranges.",
      inputSchema: {
        targets: z.array(z.string()).min(1),
        query: z.string().optional(),
        max_tokens: z.number().int().positive().optional(),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async (input) => mcpJson(await extractContextTool(input)),
  );

  server.registerTool(
    "code_nav.structural_search",
    {
      description: "AST/code-shape search using ast-grep or sg.",
      inputSchema: {
        pattern: z.string(),
        language: z.string(),
        scope: z.array(z.string()).optional(),
        limit: z.number().int().positive().optional(),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async (input) => mcpJson(await structuralSearchTool(input)),
  );

  server.registerTool(
    "code_nav.coverage",
    {
      description: "Show git-visible file coverage; no semantic index exists.",
      inputSchema: {},
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async () => mcpJson(await coverage()),
  );

  server.registerTool(
    "code_nav.search",
    {
      description: "Main deterministic code navigation workflow.",
      inputSchema: {
        task: z.string(),
        memory_context: z.string().optional(),
        scope: z.array(z.string()).optional(),
        limit: z.number().int().positive().optional(),
        max_context_tokens: z.number().int().positive().optional(),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async (input) => mcpJson(await search(input)),
  );

  return server;
}

export async function startMcpServer(): Promise<void> {
  const server = createServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
}
