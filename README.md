# FlagSweep

Feature flags pile up. Long after a rollout is finished the flag stays in the code
and in your flag provider, and nobody's sure if it's safe to delete. FlagSweep finds
the dead ones: it lists the flags in your provider, scans your code for references,
and reports the flags that aren't used anywhere.

It runs locally or in CI, can leave the report as a PR comment, and can post it to
Slack.

## How it works

```
  flag provider                FlagSweep                    your code
 ┌──────────────┐           ┌─────────────┐            ┌──────────────┐
 │ LaunchDarkly │ ──flags──►│  compare    │◄──scan ────│  src/**      │
 │ or flags.json│           │  keys       │            │              │
 └──────────────┘           └──────┬──────┘            └──────────────┘
                                   │ report (console / JSON / Markdown)
                            ┌──────┴───────┐
                            │ PR comment   │  Slack message
                            └──────────────┘
```

A flag counts as **used** if its key appears as a whole token anywhere in the
scanned files. Everything else is reported as unused. This is deliberately
language-agnostic — it works the same whether your flags are read in TypeScript, Go,
Python or anything else.

## Install

```bash
npm install -g flagsweep
# or run it without installing:
npx flagsweep --help
```

## Quick start

You don't need any credentials to try it. With a local flags file:

```bash
git clone https://github.com/Yusues/FlagSweep.git
cd FlagSweep
npm install
npm run build

node dist/cli.js --config examples/flagsweep.config.json
```

You'll get a report listing `legacy-banner` and `experimental-ai-assistant` — the two
flags in `examples/flags.json` that the example code never references.

## Configuration

FlagSweep reads `flagsweep.config.json` from the working directory (override with
`--config`). Secrets are never put in this file — they come from the environment.

```json
{
  "provider": "launchdarkly",
  "launchdarkly": {
    "projectKey": "default",
    "apiKeyEnv": "LD_API_KEY"
  },
  "file": {
    "path": "flags.json"
  },
  "scan": {
    "include": ["src/**/*.{js,jsx,ts,tsx}"],
    "ignore": ["**/node_modules/**", "**/dist/**"]
  },
  "staleDays": 90
}
```

| Field | Meaning |
| --- | --- |
| `provider` | `launchdarkly` or `file` |
| `launchdarkly.projectKey` | LaunchDarkly project to read |
| `launchdarkly.apiKeyEnv` | Env var holding the API token (default `LD_API_KEY`) |
| `file.path` | Flags file for the `file` provider (array of keys, or objects with a `key`) |
| `scan.include` / `scan.ignore` | Globs for which files to search |
| `staleDays` | Unused flags older than this are noted as long-lived |

### LaunchDarkly

Create a read-only API token in LaunchDarkly (Account settings → Authorization),
then:

```bash
export LD_API_KEY=api-xxxxxxxx
flagsweep --config flagsweep.config.json
```

## In CI

`--comment` posts (or updates) a comment on a pull request, and `--fail-on-unused`
makes the job fail when dead flags appear. A GitHub Actions example:

```yaml
name: flag-audit
on: pull_request
jobs:
  flagsweep:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 20 }
      - run: npx flagsweep --comment
        env:
          LD_API_KEY: ${{ secrets.LD_API_KEY }}
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
          GITHUB_REPOSITORY: ${{ github.repository }}
          PR_NUMBER: ${{ github.event.pull_request.number }}
```

### Slack

```bash
export SLACK_WEBHOOK_URL=https://hooks.slack.com/services/...
flagsweep --slack
```

Add `--dry-run` to either integration to print what would be sent without actually
posting — handy while setting things up.

## Output formats

`--format console` (default), `json`, or `markdown`. The Markdown form is what gets
sent to PR comments and Slack; JSON is handy for piping into other tools.

## Limitations

- "Used" means the flag key appears literally in the code. If you build flag keys
  dynamically (string concatenation, enums mapped at runtime), FlagSweep can't see
  that and may report a flag as unused. Keep keys as plain string literals for best
  results.
- It reports flags that exist in the provider but not in code. It does not (yet)
  flag the reverse — keys used in code that don't exist in the provider.
- Slack receives the Markdown text as-is; tables render plainly.

## Roadmap

- More providers (Unleash, Flagsmith, Split).
- Detect keys referenced in code but missing from the provider.
- Per-flag "last evaluated" data from LaunchDarkly to rank truly stale flags.

## Contributing

Issues and pull requests welcome. The code is small TypeScript with no framework;
`npm run build` and `npm test` are all you need.

## License

MIT. See [LICENSE](LICENSE).
