import { execFileSync } from "node:child_process";
import { parseUnifiedDiff } from "./diff-parser.js";
import type { ReplayCommit, ReplayData } from "./types.js";

const RECORD_SEP = "\x1e";
const FIELD_SEP = "\x1f";

function sumStats(commits: ReplayCommit[]): { totalAdditions: number; totalDeletions: number } {
  let totalAdditions = 0;
  let totalDeletions = 0;
  for (const commit of commits) {
    totalAdditions += commit.additions;
    totalDeletions += commit.deletions;
  }
  return { totalAdditions, totalDeletions };
}

export function collectLocalCommits(
  range?: string,
  limit = 20,
  titleOverride?: string,
  cwd: string = process.cwd()
): ReplayData {
  const format = `%H${FIELD_SEP}%h${FIELD_SEP}%an${FIELD_SEP}%aI${FIELD_SEP}%s${FIELD_SEP}%b${RECORD_SEP}`;
  const args = ["log", "--reverse", `--max-count=${limit}`, `--format=${format}`];
  if (range) {
    args.push(range);
  }

  let rawLog = "";
  try {
    rawLog = execFileSync("git", args, {
      cwd,
      encoding: "utf8",
      maxBuffer: 16 * 1024 * 1024
    });
  } catch (err) {
    throw new Error(`Failed to read git history: ${(err as Error).message}`);
  }

  const records = rawLog
    .split(RECORD_SEP)
    .map((entry) => entry.replace(/^\r?\n/, ""))
    .filter((entry) => entry.trim().length > 0);

  if (records.length === 0) {
    throw new Error(range ? `No commits found for range "${range}".` : "No commits found in this repository.");
  }

  const commits: ReplayCommit[] = records.map((record) => {
    const [sha, shortSha, author, date, subject, body = ""] = record.split(FIELD_SEP);
    let rawDiff = "";
    try {
      rawDiff = execFileSync("git", ["show", "--format=", "--patch", "--find-renames", sha], {
        cwd,
        encoding: "utf8",
        maxBuffer: 16 * 1024 * 1024
      });
    } catch {
      rawDiff = "";
    }

    const files = parseUnifiedDiff(rawDiff);
    const additions = files.reduce((acc, f) => acc + f.additions, 0);
    const deletions = files.reduce((acc, f) => acc + f.deletions, 0);

    return {
      sha,
      shortSha,
      subject: subject ?? "",
      body: body.trim(),
      author: author ?? "unknown",
      date: date ?? "",
      additions,
      deletions,
      files
    };
  });

  const { totalAdditions, totalDeletions } = sumStats(commits);
  const label = range ?? `Last ${commits.length} commits`;

  return {
    title: titleOverride ?? `Git Replay — ${label}`,
    subtitle: `${commits.length} commit${commits.length === 1 ? "" : "s"} · +${totalAdditions} / -${totalDeletions}`,
    sourceUrl: null,
    generatedAt: new Date().toISOString(),
    totalAdditions,
    totalDeletions,
    commits
  };
}
