import pc from "picocolors";
import type { AuditResult, UnusedFlag } from "./audit.js";

export type Format = "console" | "json" | "markdown";

/** Marker so the GitHub integration can find and update its own comment. */
export const REPORT_MARKER = "<!-- flagsweep-report -->";

export function formatReport(result: AuditResult, format: Format): string {
  switch (format) {
    case "json":
      return JSON.stringify(result, null, 2);
    case "markdown":
      return markdownReport(result);
    case "console":
      return consoleReport(result);
    default:
      throw new Error(`Unknown format "${format}". Use console, json or markdown.`);
  }
}

function age(flag: UnusedFlag): string {
  return flag.ageDays != null ? `${flag.ageDays} days old` : "age unknown";
}

function consoleReport(result: AuditResult): string {
  const lines: string[] = [];
  lines.push(
    pc.bold("FlagSweep") +
      pc.dim(
        ` — ${result.activeFlags} active flags, ${result.referencedCount} referenced, ` +
          `${result.filesScanned} files scanned`,
      ),
  );

  if (result.unused.length === 0) {
    lines.push(pc.green("No unused feature flags found."));
    return lines.join("\n");
  }

  lines.push(pc.yellow(`${result.unused.length} unused flag(s):`));
  for (const flag of result.unused) {
    const name = flag.name ? pc.dim(` (${flag.name})`) : "";
    lines.push(`  ${pc.red("•")} ${pc.bold(flag.key)}${name} ${pc.dim("— " + age(flag))}`);
  }
  lines.push(pc.dim("These flags aren't referenced in the scanned code. They may be safe to remove."));
  return lines.join("\n");
}

function markdownReport(result: AuditResult): string {
  const lines: string[] = [];

  if (result.unused.length === 0) {
    lines.push(
      `**FlagSweep** found no unused feature flags ` +
        `(${result.activeFlags} active, ${result.filesScanned} files scanned).`,
    );
    return lines.join("\n");
  }

  lines.push(
    `**FlagSweep** found **${result.unused.length}** unused feature flag(s) ` +
      `out of ${result.activeFlags} active (${result.filesScanned} files scanned).`,
  );
  lines.push("");
  lines.push("| Flag | Name | Age |");
  lines.push("| --- | --- | --- |");
  for (const flag of result.unused) {
    lines.push(`| \`${flag.key}\` | ${flag.name ?? ""} | ${age(flag)} |`);
  }
  lines.push("");
  lines.push("These flags aren't referenced anywhere in the scanned code — they may be safe to remove.");
  return lines.join("\n");
}
