import { execa, type Options } from "execa";

export interface CommandResult {
  ok: boolean;
  stdout: string;
  stderr: string;
  exitCode: number;
}

export async function runCommand(
  file: string,
  args: string[] = [],
  options: Options = {},
): Promise<CommandResult> {
  try {
    const result = await execa(file, args, {
      reject: false,
      all: false,
      ...options,
    });
    const failed = Boolean((result as { failed?: boolean }).failed);
    const exitCode = result.exitCode ?? (failed ? 127 : 0);
    return {
      ok: exitCode === 0,
      stdout: stringifyOutput(result.stdout),
      stderr: stringifyOutput(result.stderr),
      exitCode,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { ok: false, stdout: "", stderr: message, exitCode: 127 };
  }
}

function stringifyOutput(value: unknown): string {
  if (typeof value === "string") return value;
  if (value instanceof Uint8Array) return Buffer.from(value).toString("utf8");
  if (Array.isArray(value)) return value.map(String).join("\n");
  if (value == null) return "";
  return String(value);
}

export async function commandVersion(
  command: string,
  args = ["--version"],
): Promise<{ ok: boolean; version: string | null }> {
  const result = await runCommand(command, args);
  if (!result.ok) return { ok: false, version: null };
  const version = (result.stdout || result.stderr).split("\n")[0]?.trim() || null;
  return { ok: true, version };
}

export async function commandExists(command: string): Promise<boolean> {
  const result = await runCommand("sh", ["-c", `command -v ${quote(command)}`]);
  return result.ok && result.stdout.trim().length > 0;
}

function quote(value: string): string {
  return `'${value.replaceAll("'", "'\\''")}'`;
}
