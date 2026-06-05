import { readFile } from "node:fs/promises";
import path from "node:path";

export interface Config {
  provider: "launchdarkly" | "file";
  launchdarkly: {
    projectKey: string;
    /** Name of the env var holding the API token (default LD_API_KEY). */
    apiKeyEnv: string;
    baseUrl?: string;
  };
  file: {
    path: string;
  };
  scan: {
    include: string[];
    ignore: string[];
  };
  /** Flags older than this are highlighted as long-lived in the report. */
  staleDays: number;
}

const DEFAULT_CONFIG: Config = {
  provider: "file",
  launchdarkly: { projectKey: "default", apiKeyEnv: "LD_API_KEY" },
  file: { path: "flags.json" },
  scan: {
    include: ["**/*.{js,jsx,ts,tsx,mjs,cjs,go,py,rb,java,cs,php,kt,swift,scala,vue,svelte}"],
    ignore: ["**/node_modules/**", "**/dist/**", "**/build/**", "**/vendor/**", "**/.git/**"],
  },
  staleDays: 90,
};

export async function loadConfig(configPath?: string): Promise<Config> {
  const file = configPath ?? "flagsweep.config.json";
  let user: Partial<Config> = {};

  try {
    user = JSON.parse(await readFile(path.resolve(file), "utf8")) as Partial<Config>;
  } catch (err) {
    // An explicit --config path that can't be read is an error; a missing
    // default config just means "use the defaults".
    if (configPath) {
      throw new Error(`Could not read config file "${configPath}": ${(err as Error).message}`);
    }
  }

  return {
    provider: user.provider ?? DEFAULT_CONFIG.provider,
    launchdarkly: { ...DEFAULT_CONFIG.launchdarkly, ...user.launchdarkly },
    file: { ...DEFAULT_CONFIG.file, ...user.file },
    scan: { ...DEFAULT_CONFIG.scan, ...user.scan },
    staleDays: user.staleDays ?? DEFAULT_CONFIG.staleDays,
  };
}
