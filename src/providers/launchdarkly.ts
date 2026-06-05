import type { Flag, Provider } from "./types.js";

export interface LaunchDarklyOptions {
  apiKey: string;
  projectKey: string;
  /** Override for self-hosted / EU instances. Defaults to the public API. */
  baseUrl?: string;
}

interface LdFlag {
  key: string;
  name?: string;
  archived?: boolean;
  tags?: string[];
  creationDate?: number;
}

interface LdResponse {
  items?: LdFlag[];
  _links?: { next?: { href?: string } };
}

/** Lists flags from the LaunchDarkly REST API, following pagination. */
export class LaunchDarklyProvider implements Provider {
  readonly name = "launchdarkly";

  constructor(private readonly options: LaunchDarklyOptions) {}

  async listFlags(): Promise<Flag[]> {
    const base = this.options.baseUrl ?? "https://app.launchdarkly.com";
    const project = encodeURIComponent(this.options.projectKey);
    let next: string | null = `/api/v2/flags/${project}?summary=true&limit=100`;
    const flags: Flag[] = [];

    while (next) {
      const res = await fetch(`${base}${next}`, {
        headers: {
          Authorization: this.options.apiKey,
          "Content-Type": "application/json",
        },
      });
      if (!res.ok) {
        const detail = await res.text().catch(() => "");
        throw new Error(`LaunchDarkly API error ${res.status} ${res.statusText} ${detail}`.trim());
      }

      const data = (await res.json()) as LdResponse;
      for (const item of data.items ?? []) {
        flags.push({
          key: item.key,
          name: item.name,
          archived: item.archived ?? false,
          tags: item.tags ?? [],
          createdAt: item.creationDate,
        });
      }
      next = data._links?.next?.href ?? null;
    }

    return flags;
  }
}
