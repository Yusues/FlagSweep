#!/usr/bin/env node
import { parseArgs } from "node:util";
import pc from "picocolors";
import { loadConfig } from "./config.js";
import { createProvider } from "./providers/index.js";
import { runAudit } from "./audit.js";
import { formatReport, type Format } from "./report.js";
import { upsertPrComment } from "./integrations/github.js";
import { postToSlack } from "./integrations/slack.js";

const HELP = `flagsweep — find unused (dead) feature flags

Usage:
  flagsweep [options]

Options:
  -c, --config <path>   Path to the config file (default: flagsweep.config.json)
  -f, --format <fmt>    Output format: console | json | markdown (default: console)
      --comment         Post the report as a comment on a GitHub PR
      --slack           Post the report to a Slack webhook
      --dry-run         With --comment/--slack, show what would be sent, don't send
      --fail-on-unused  Exit with code 1 if any unused flags are found (for CI)
  -h, --help            Show this help

Environment:
  LD_API_KEY            LaunchDarkly API token (for the launchdarkly provider)
  GITHUB_TOKEN          Token used by --comment
  GITHUB_REPOSITORY     "owner/repo" for --comment (set automatically in Actions)
  PR_NUMBER             Pull request number for --comment
  SLACK_WEBHOOK_URL     Incoming webhook for --slack
`;

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      config: { type: "string", short: "c" },
      format: { type: "string", short: "f", default: "console" },
      comment: { type: "boolean", default: false },
      slack: { type: "boolean", default: false },
      "dry-run": { type: "boolean", default: false },
      "fail-on-unused": { type: "boolean", default: false },
      help: { type: "boolean", short: "h", default: false },
    },
    allowPositionals: true,
  });

  if (values.help) {
    process.stdout.write(HELP);
    return;
  }

  const config = await loadConfig(values.config);
  const provider = createProvider(config);
  const result = await runAudit(provider, config);

  // The report goes to stdout (keeps JSON clean); status lines go to stderr.
  process.stdout.write(formatReport(result, values.format as Format) + "\n");

  const dryRun = values["dry-run"];

  if (values.comment) {
    const repo = process.env.GITHUB_REPOSITORY ?? "";
    const prNumber = Number(process.env.PR_NUMBER ?? "");
    const token = process.env.GITHUB_TOKEN ?? "";
    if (!repo || !Number.isInteger(prNumber) || prNumber <= 0 || (!token && !dryRun)) {
      throw new Error("--comment needs GITHUB_REPOSITORY, PR_NUMBER and GITHUB_TOKEN.");
    }
    const status = await upsertPrComment({
      token,
      repo,
      prNumber,
      body: formatReport(result, "markdown"),
      dryRun,
    });
    process.stderr.write(status + "\n");
  }

  if (values.slack) {
    const webhookUrl = process.env.SLACK_WEBHOOK_URL ?? "";
    if (!webhookUrl && !dryRun) {
      throw new Error("--slack needs SLACK_WEBHOOK_URL.");
    }
    const status = await postToSlack({
      webhookUrl,
      text: formatReport(result, "markdown"),
      dryRun,
    });
    process.stderr.write(status + "\n");
  }

  if (values["fail-on-unused"] && result.unused.length > 0) {
    process.exitCode = 1;
  }
}

main().catch((err: unknown) => {
  process.stderr.write(pc.red(`flagsweep: ${(err as Error).message}`) + "\n");
  process.exitCode = 1;
});
