import type { Config } from "../config.js";
import type { Provider } from "./types.js";
import { FileProvider } from "./file.js";
import { LaunchDarklyProvider } from "./launchdarkly.js";

/** Builds the provider described by the config. */
export function createProvider(config: Config): Provider {
  switch (config.provider) {
    case "file":
      return new FileProvider({ path: config.file.path });

    case "launchdarkly": {
      const apiKey = process.env[config.launchdarkly.apiKeyEnv] ?? "";
      if (!apiKey) {
        throw new Error(
          `Missing LaunchDarkly API key. Set ${config.launchdarkly.apiKeyEnv} in your environment.`,
        );
      }
      return new LaunchDarklyProvider({
        apiKey,
        projectKey: config.launchdarkly.projectKey,
        baseUrl: config.launchdarkly.baseUrl,
      });
    }

    default:
      throw new Error(`Unknown provider "${(config as { provider: string }).provider}".`);
  }
}
