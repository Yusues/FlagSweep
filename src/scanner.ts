import { readFile } from "node:fs/promises";
import path from "node:path";
import fg from "fast-glob";

export interface ScanResult {
  filesScanned: number;
  /** Keys that were found at least once. */
  referenced: Set<string>;
  /** key -> up to a handful of files where it appears. */
  locations: Map<string, string[]>;
}

const MAX_LOCATIONS = 5;

/**
 * Scans the matched files for each flag key. A key counts as referenced when it
 * appears as a whole token (so "checkout" doesn't match inside "checkout-v2").
 */
export async function scanForKeys(
  keys: string[],
  include: string[],
  ignore: string[],
  cwd: string = process.cwd(),
): Promise<ScanResult> {
  const files = await fg(include, { cwd, ignore, onlyFiles: true, dot: false });
  const referenced = new Set<string>();
  const locations = new Map<string, string[]>();

  if (keys.length === 0) {
    return { filesScanned: files.length, referenced, locations };
  }

  const matchers = keys.map((key) => ({ key, regex: keyToRegex(key) }));

  for (const file of files) {
    let content: string;
    try {
      content = await readFile(path.join(cwd, file), "utf8");
    } catch {
      continue; // skip unreadable / binary files
    }
    for (const { key, regex } of matchers) {
      if (!regex.test(content)) {
        continue;
      }
      referenced.add(key);
      const list = locations.get(key) ?? [];
      if (list.length < MAX_LOCATIONS) {
        list.push(file);
        locations.set(key, list);
      }
    }
  }

  return { filesScanned: files.length, referenced, locations };
}

function keyToRegex(key: string): RegExp {
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  // Reject matches that are part of a longer flag-like token (word chars or '-').
  return new RegExp(`(?<![\\w-])${escaped}(?![\\w-])`);
}
