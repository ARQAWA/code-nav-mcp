import fs from "node:fs/promises";
import path from "node:path";
import { z } from "zod/v4";
import { DEFAULT_MAX_FILE_BYTES, DEFAULT_RESULT_LIMIT } from "./limits.js";
import type { CodeNavConfig } from "./types.js";

const configSchema = z.object({
  max_file_bytes: z.number().int().positive().optional(),
  extra_exclude: z.array(z.string()).optional(),
  extra_include: z.array(z.string()).optional(),
  markdown: z.enum(["normal", "low", "off"]).optional(),
  result_limit: z.number().int().positive().optional(),
});

export interface LoadedConfig {
  config: CodeNavConfig;
  path: string | null;
  warnings: string[];
}

export const defaultConfig: CodeNavConfig = {
  max_file_bytes: DEFAULT_MAX_FILE_BYTES,
  extra_exclude: [],
  extra_include: [],
  markdown: "normal",
  result_limit: DEFAULT_RESULT_LIMIT,
};

export async function loadConfig(repoRoot: string): Promise<LoadedConfig> {
  const configPath = path.join(repoRoot, ".code-navrc.json");
  try {
    const raw = await fs.readFile(configPath, "utf8");
    const parsed = configSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) {
      return {
        config: defaultConfig,
        path: configPath,
        warnings: [`invalid .code-navrc.json: ${parsed.error.message}`],
      };
    }
    return {
      config: { ...defaultConfig, ...parsed.data },
      path: configPath,
      warnings: [],
    };
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === "ENOENT") {
      return { config: defaultConfig, path: null, warnings: [] };
    }
    const message = error instanceof Error ? error.message : String(error);
    return {
      config: defaultConfig,
      path: configPath,
      warnings: [`could not read .code-navrc.json: ${message}`],
    };
  }
}

export async function writeDefaultConfig(repoRoot: string): Promise<string> {
  const configPath = path.join(repoRoot, ".code-navrc.json");
  await fs.writeFile(`${configPath}.tmp`, JSON.stringify(defaultConfig, null, 2));
  await fs.rename(`${configPath}.tmp`, configPath);
  return configPath;
}
