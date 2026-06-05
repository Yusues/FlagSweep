import { test } from "node:test";
import assert from "node:assert/strict";
import type { Config } from "../src/config.js";
import { FileProvider } from "../src/providers/file.js";
import { runAudit } from "../src/audit.js";
import { scanForKeys } from "../src/scanner.js";
import { formatReport } from "../src/report.js";
import { upsertPrComment } from "../src/integrations/github.js";
import { postToSlack } from "../src/integrations/slack.js";

// Tests run from the project root, so these paths resolve against the examples.
const config: Config = {
  provider: "file",
  launchdarkly: { projectKey: "default", apiKeyEnv: "LD_API_KEY" },
  file: { path: "examples/flags.json" },
  scan: { include: ["examples/src/**/*.{ts,js}"], ignore: [] },
  staleDays: 90,
};

test("scanner matches whole keys, not substrings", async () => {
  const result = await scanForKeys(
    ["dark-mode", "checkout", "missing-flag"],
    ["examples/src/**/*.ts"],
    [],
  );
  assert.ok(result.referenced.has("dark-mode"), "dark-mode should be found");
  assert.ok(!result.referenced.has("checkout"), "'checkout' is only part of longer keys");
  assert.ok(!result.referenced.has("missing-flag"), "missing-flag is nowhere");
  assert.ok(result.filesScanned > 0);
});

test("audit reports the flags that aren't referenced", async () => {
  const result = await runAudit(new FileProvider({ path: "examples/flags.json" }), config);
  assert.equal(result.activeFlags, 6);
  const unused = result.unused.map((f) => f.key).sort();
  assert.deepEqual(unused, ["experimental-ai-assistant", "legacy-banner"]);
});

test("markdown report includes the unused keys", async () => {
  const result = await runAudit(new FileProvider({ path: "examples/flags.json" }), config);
  const md = formatReport(result, "markdown");
  assert.match(md, /legacy-banner/);
  assert.match(md, /\| Flag \|/);
  assert.doesNotMatch(md, /<!--/, "the HTML marker must not leak into the report body");
});

test("integrations support a dry run", async () => {
  const gh = await upsertPrComment({ token: "x", repo: "o/r", prNumber: 1, body: "b", dryRun: true });
  assert.match(gh, /dry-run/);
  const slack = await postToSlack({ webhookUrl: "https://example.com", text: "b", dryRun: true });
  assert.match(slack, /dry-run/);
});
