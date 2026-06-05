export interface SlackOptions {
  webhookUrl: string;
  text: string;
  dryRun?: boolean;
}

/** Posts a message to a Slack incoming webhook. */
export async function postToSlack(options: SlackOptions): Promise<string> {
  if (options.dryRun) {
    return "[dry-run] would post the report to Slack";
  }

  const res = await fetch(options.webhookUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text: options.text }),
  });
  if (!res.ok) {
    throw new Error(`Slack webhook error ${res.status}: ${await res.text()}`);
  }
  return "Posted the report to Slack.";
}
