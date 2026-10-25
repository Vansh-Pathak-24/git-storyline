import { realpathSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { getHelpText, parseCliArgs } from "./cli-args.js";
import { collectLocalCommits } from "./git-source.js";
import { collectGitHubPr, parsePrUrl } from "./github-source.js";
import { renderReplayHtml } from "./html-renderer.js";
import type { ReplayData } from "./types.js";

const VERSION = "0.1.0";

export async function generateReplay(options: {
  target?: string;
  limit?: number;
  title?: string;
  cwd?: string;
}): Promise<ReplayData> {
  const target = options.target?.trim();
  if (target && parsePrUrl(target)) {
    return await collectGitHubPr(target, {
      limit: options.limit ?? 20,
      titleOverride: options.title
    });
  }
  return collectLocalCommits(target, options.limit ?? 20, options.title, options.cwd);
}

export async function runCli(argv: string[]): Promise<number> {
  let options;
  try {
    options = parseCliArgs(argv);
  } catch (err) {
    process.stderr.write(`${(err as Error).message}\n`);
    return 1;
  }

  if (options.help) {
    process.stdout.write(`${getHelpText()}\n`);
    return 0;
  }
  if (options.version) {
    process.stdout.write(`${VERSION}\n`);
    return 0;
  }

  try {
    const data = await generateReplay({
      target: options.target,
      limit: options.limit,
      title: options.title
    });

    if (options.json) {
      process.stdout.write(`${JSON.stringify(data, null, 2)}\n`);
      return 0;
    }

    const outPath = resolve(options.out);
    writeFileSync(outPath, renderReplayHtml(data), "utf8");
    process.stdout.write(
      `Wrote ${outPath} (${data.commits.length} commits, +${data.totalAdditions} / -${data.totalDeletions})\n`
    );
    return 0;
  } catch (err) {
    process.stderr.write(`error: ${(err as Error).message}\n`);
    return 1;
  }
}

function isExecutedDirectly(): boolean {
  const entry = process.argv[1];
  if (!entry) {
    return false;
  }
  try {
    return import.meta.url === pathToFileURL(realpathSync(entry)).href;
  } catch {
    return false;
  }
}

if (isExecutedDirectly()) {
  runCli(process.argv.slice(2)).then((code) => {
    process.exitCode = code;
  });
}

export { getHelpText, parseCliArgs } from "./cli-args.js";
export { parsePatchHunks, parseUnifiedDiff } from "./diff-parser.js";
export { collectLocalCommits } from "./git-source.js";
export { collectGitHubPr, parsePrUrl, resolveGitHubToken } from "./github-source.js";
export { renderReplayHtml } from "./html-renderer.js";
export type * from "./types.js";
