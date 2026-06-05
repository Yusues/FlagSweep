import { REPORT_MARKER } from "../report.js";

export interface GithubCommentOptions {
  token: string;
  /** "owner/repo". */
  repo: string;
  prNumber: number;
  body: string;
  baseUrl?: string;
  dryRun?: boolean;
}

/**
 * Creates a comment on the PR, or updates FlagSweep's previous comment if one is
 * already there (matched by {@link REPORT_MARKER}) so PRs don't pile up duplicates.
 */
export async function upsertPrComment(options: GithubCommentOptions): Promise<string> {
  if (options.dryRun) {
    return `[dry-run] would post a comment to ${options.repo}#${options.prNumber}`;
  }

  const api = options.baseUrl ?? "https://api.github.com";
  const headers = {
    Authorization: `Bearer ${options.token}`,
    Accept: "application/vnd.github+json",
    "Content-Type": "application/json",
  };

  const listUrl = `${api}/repos/${options.repo}/issues/${options.prNumber}/comments?per_page=100`;
  const listRes = await fetch(listUrl, { headers });
  if (!listRes.ok) {
    throw new Error(`GitHub API error ${listRes.status}: ${await listRes.text()}`);
  }
  const comments = (await listRes.json()) as Array<{ id: number; body?: string }>;
  const existing = comments.find((c) => c.body?.includes(REPORT_MARKER));

  // The marker is invisible in rendered Markdown but lets us find this comment later.
  const body = `${REPORT_MARKER}\n${options.body}`;

  if (existing) {
    const res = await fetch(`${api}/repos/${options.repo}/issues/comments/${existing.id}`, {
      method: "PATCH",
      headers,
      body: JSON.stringify({ body }),
    });
    if (!res.ok) {
      throw new Error(`GitHub API error ${res.status}: ${await res.text()}`);
    }
    return `Updated existing PR comment (${existing.id}).`;
  }

  const res = await fetch(`${api}/repos/${options.repo}/issues/${options.prNumber}/comments`, {
    method: "POST",
    headers,
    body: JSON.stringify({ body }),
  });
  if (!res.ok) {
    throw new Error(`GitHub API error ${res.status}: ${await res.text()}`);
  }
  return "Posted a new PR comment.";
}
