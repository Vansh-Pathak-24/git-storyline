import type { CliOptions } from "./types.js";

export function parseCliArgs(argv: string[]): CliOptions {
  const options: CliOptions = {
    out: "replay.html",
    limit: 20,
    json: false,
    help: false,
    version: false
  };

  const positionals: string[] = [];

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "-h" || arg === "--help") {
      options.help = true;
    } else if (arg === "-v" || arg === "--version") {
      options.version = true;
    } else if (arg === "--json") {
      options.json = true;
    } else if (arg === "-o" || arg === "--out") {
      const value = argv[++i];
      if (!value) {
        throw new Error(`Missing value for ${arg}.`);
      }
      options.out = value;
    } else if (arg.startsWith("--out=")) {
      options.out = arg.slice("--out=".length);
    } else if (arg === "--title") {
      const value = argv[++i];
      if (!value) {
        throw new Error("Missing value for --title.");
      }
      options.title = value;
    } else if (arg.startsWith("--title=")) {
      options.title = arg.slice("--title=".length);
    } else if (arg === "-n" || arg === "--limit") {
      const raw = argv[++i];
      const parsed = Number(raw);
      if (!raw || !Number.isInteger(parsed) || parsed < 1 || parsed > 100) {
        throw new Error(`Invalid value "${raw ?? ""}" for ${arg}. Expected 1-100.`);
      }
      options.limit = parsed;
    } else if (arg.startsWith("--limit=")) {
      const raw = arg.slice("--limit=".length);
      const parsed = Number(raw);
      if (!raw || !Number.isInteger(parsed) || parsed < 1 || parsed > 100) {
        throw new Error(`Invalid value "${raw}" for --limit. Expected 1-100.`);
      }
      options.limit = parsed;
    } else if (arg.startsWith("-")) {
      throw new Error(`Unknown flag "${arg}". Run \`git-replay --help\` for usage.`);
    } else {
      positionals.push(arg);
    }
  }

  if (positionals.length > 1) {
    throw new Error(`Expected at most one target argument, got ${positionals.length}.`);
  }
  options.target = positionals[0];

  return options;
}

export function getHelpText(): string {
  return [
    "git-replay - turn a GitHub PR or git commit range into an interactive HTML walkthrough",
    "",
    "Usage:",
    "  git-replay [pr-url | commit-range] [options]",
    "",
    "Options:",
    "  -o, --out <file>      Output HTML path (default: replay.html)",
    "      --title <text>    Override walkthrough title",
    "  -n, --limit <count>   Max commits to include (1-100, default: 20)",
    "      --json            Print structured JSON to stdout instead of writing HTML",
    "  -v, --version         Print version",
    "  -h, --help            Show help",
    "",
    "Examples:",
    "  git-replay https://github.com/owner/repo/pull/42 -o pr-42.html",
    "  git-replay main..HEAD -o feature.html",
    "  git-replay -n 10"
  ].join("\n");
}
