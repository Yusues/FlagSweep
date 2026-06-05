import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Flag, Provider } from "./types.js";

export interface FileProviderOptions {
  path: string;
}

/**
 * Reads flags from a local JSON file. Useful for trying the tool without any
 * provider credentials, or for teams that keep their flag list in the repo.
 *
 * The file may be an array of keys, an array of flag objects, or an object with
 * a "flags" array.
 */
export class FileProvider implements Provider {
  readonly name = "file";

  constructor(private readonly options: FileProviderOptions) {}

  async listFlags(): Promise<Flag[]> {
    const filePath = path.resolve(this.options.path);
    let data: unknown;
    try {
      data = JSON.parse(await readFile(filePath, "utf8"));
    } catch (err) {
      throw new Error(`Could not read flag file "${this.options.path}": ${(err as Error).message}`);
    }

    const items = Array.isArray(data) ? data : (data as { flags?: unknown }).flags;
    if (!Array.isArray(items)) {
      throw new Error(`Flag file "${this.options.path}" must be an array or an object with a "flags" array.`);
    }
    return items.map(normalizeFlag);
  }
}

function normalizeFlag(item: unknown): Flag {
  if (typeof item === "string") {
    return { key: item };
  }
  if (item && typeof item === "object" && "key" in item) {
    const o = item as Record<string, unknown>;
    return {
      key: String(o.key),
      name: o.name != null ? String(o.name) : undefined,
      archived: Boolean(o.archived),
      tags: Array.isArray(o.tags) ? o.tags.map(String) : undefined,
      createdAt: typeof o.createdAt === "number" ? o.createdAt : undefined,
    };
  }
  throw new Error("Each flag must be a string key or an object with a 'key' property.");
}
