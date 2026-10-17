import { execFileSync } from "node:child_process";
import { parsePatchHunks } from "./diff-parser.js";
import type { FileChange, FileStatus, ReplayCommit, ReplayData } from "./types.js";

const PR_URL_PATTERN = /github\.com\/([^/]+)\/([^/]+)\/pull\/(\d+)/i;

export function parsePrUrl(url: string): { owner: string; repo: string; prNumber: number } | null {
  const match = url.trim().match(PR_URL_PATTERN);
  if (!match) {
    return null;
  }
  return {
    owner: match[1],
    repo: match[2].replace(/\.git$/, ""),
    prNumber: Number(match[3])
  };
}

export function resolveGitHubToken(): string | undefined {
  const envToken = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
  if (envToken && envToken.trim()) {
    return envToken.trim();
  }
  try {
    const token = execFileSync("gh", ["auth", "token"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"]
    }).trim();
    return token || undefined;
  } catch {
    return undefined;
  }
}

interface ApiPr {
  title: string;
  html_url: string;
  number: number;
  user?: { login?: string };
  additions?: number;
  deletions?: number;
}

interface ApiCommitItem {
  sha: string;
  commit: {
    message: string;
    author?: { name?: string; date?: string };
  };
  author?: { login?: string } | null;
}

interface ApiCommitDetail {
  sha: string;
  files?: Array<{
    filename: string;
    previous_filename?: string;
    status: string;
    additions: number;
    deletions: number;
    patch?: string;
  }>;
}

function mapStatus(status: string): FileStatus {
  if (status === "added") {
    return "added";
  }
  if (status === "removed" || status === "deleted") {
    return "deleted";
  }
  if (status === "renamed") {
    return "renamed";
  }
  return "modified";
}

export async function collectGitHubPr(
  prUrl: string,
  options: { token?: string; limit?: number; titleOverride?: string; fetchImpl?: typeof fetch } = {}
): Promise<ReplayData> {
  const parsed = parsePrUrl(prUrl);
  if (!parsed) {
    throw new Error(`Invalid GitHub PR URL "${prUrl}".`);
  }

  const fetchImpl = options.fetchImpl ?? fetch;
  const token = options.token ?? resolveGitHubToken();
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "git-replay/0.1.0",
    "X-GitHub-Api-Version": "2022-11-28"
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const getJson = async <T>(path: string): Promise<T> => {
    const res = await fetchImpl(`https://api.github.com${path}`, { headers });
    if (!res.ok) {
      throw new Error(`GitHub API ${res.status} for ${path}.`);
    }
    return (await res.json()) as T;
  };

  const base = `/repos/${parsed.owner}/${parsed.repo}`;
  const pr = await getJson<ApiPr>(`${base}/pulls/${parsed.prNumber}`);
  const rawCommits = await getJson<ApiCommitItem[]>(`${base}/pulls/${parsed.prNumber}/commits?per_page=100`);
  const capped = rawCommits.slice(0, options.limit ?? 30);

  const commits: ReplayCommit[] = [];
  for (const item of capped) {
    const detail = await getJson<ApiCommitDetail>(`${base}/commits/${item.sha}`);
    const [subject, ...bodyRest] = item.commit.message.split(/\r?\n/);
    const files: FileChange[] = (detail.files ?? []).map((f) => {
      const hasPatch = typeof f.patch === "string";
      const parsedPatch = hasPatch ? parsePatchHunks(f.patch!) : { hunks: [], additions: f.additions, deletions: f.deletions };
      return {
        path: f.filename,
        oldPath: f.previous_filename,
        status: mapStatus(f.status),
        binary: !hasPatch,
        additions: f.additions,
        deletions: f.deletions,
        hunks: parsedPatch.hunks
      };
    });

    const additions = files.reduce((acc, f) => acc + f.additions, 0);
    const deletions = files.reduce((acc, f) => acc + f.deletions, 0);

    commits.push({
      sha: item.sha,
      shortSha: item.sha.slice(0, 7),
      subject,
      body: bodyRest.join("\n").trim(),
      author: item.author?.login ?? item.commit.author?.name ?? "unknown",
      date: item.commit.author?.date ?? "",
      additions,
      deletions,
      files
    });
  }

  const totalAdditions = commits.reduce((acc, c) => acc + c.additions, 0);
  const totalDeletions = commits.reduce((acc, c) => acc + c.deletions, 0);

  return {
    title: options.titleOverride ?? `${parsed.owner}/${parsed.repo}#${parsed.prNumber}: ${pr.title}`,
    subtitle: `${commits.length} commit${commits.length === 1 ? "" : "s"} · +${totalAdditions} / -${totalDeletions}`,
    sourceUrl: pr.html_url,
    generatedAt: new Date().toISOString(),
    totalAdditions,
    totalDeletions,
    commits
  };
}
