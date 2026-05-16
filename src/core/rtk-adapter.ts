import { commandVersion } from "./shell.js";

export async function rtkStatus(): Promise<{ ok: boolean; version: string | null; note: string }> {
  const version = await commandVersion("rtk", ["--version"]);
  return {
    ...version,
    note: "RTK is only recommended for noisy git/test/build/log output, not search truth.",
  };
}
