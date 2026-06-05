import type { Config } from "./config.js";
import type { Flag, Provider } from "./providers/types.js";
import { scanForKeys } from "./scanner.js";

export interface UnusedFlag extends Flag {
  /** Age in whole days, when the provider reported a creation date. */
  ageDays?: number;
}

export interface AuditResult {
  provider: string;
  totalFlags: number;
  activeFlags: number;
  filesScanned: number;
  referencedCount: number;
  unused: UnusedFlag[];
  staleDays: number;
}

/**
 * Lists flags from the provider, scans the code, and reports active flags that
 * are never referenced. Archived flags are ignored.
 */
export async function runAudit(
  provider: Provider,
  config: Config,
  cwd: string = process.cwd(),
): Promise<AuditResult> {
  const all = await provider.listFlags();
  const active = all.filter((flag) => !flag.archived);

  const { filesScanned, referenced } = await scanForKeys(
    active.map((flag) => flag.key),
    config.scan.include,
    config.scan.ignore,
    cwd,
  );

  const now = Date.now();
  const unused: UnusedFlag[] = active
    .filter((flag) => !referenced.has(flag.key))
    .map((flag) => ({
      ...flag,
      ageDays:
        flag.createdAt != null
          ? Math.floor((now - flag.createdAt) / (24 * 60 * 60 * 1000))
          : undefined,
    }))
    .sort((a, b) => (b.ageDays ?? 0) - (a.ageDays ?? 0));

  return {
    provider: provider.name,
    totalFlags: all.length,
    activeFlags: active.length,
    filesScanned,
    referencedCount: referenced.size,
    unused,
    staleDays: config.staleDays,
  };
}
