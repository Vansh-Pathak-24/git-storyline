# git-replay

[![CI](https://github.com/Vansh-Pathak-24/git-storyline/actions/workflows/ci.yml/badge.svg)](https://github.com/Vansh-Pathak-24/git-storyline/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D18-339933.svg)](package.json)

Turn any GitHub pull request or local git commit range into a single, self-contained HTML walkthrough you can step through, play back, or share. Zero runtime dependencies and no external CDN requests.

![git-replay interactive viewer preview](assets/demo.svg)

## Why

Reviewing a multi-commit PR in a flat diff hides the order in which things actually changed. `git-replay` reads commit-by-commit diffs from GitHub or your local git repo and outputs one static HTML file with:

- A timeline scrubber with Play/Pause playback
- A clickable file tree with per-file `+`/`-` stats
- Color-coded unified diffs with old and new line numbers
- Keyboard shortcuts (`Space`, `←`/`→`, `j`/`k`)
- Offline-ready output — open it anywhere or attach it to a review

## Installation

Published on npm as `git-storyline` (exposes both `git-storyline` and `git-replay` commands).

Run with `npx`:

```bash
npx git-storyline --help
```

Install globally:

```bash
npm install -g git-storyline
```

Or run from source:

```bash
git clone https://github.com/Vansh-Pathak-24/git-storyline.git
cd git-replay
npm install
npm run build
node dist/index.js --help
```

Requires Node.js >= 18.

## Usage

From a GitHub pull request URL:

```bash
git-replay https://github.com/accordproject/apap/pull/703 -o apap-703.html
```

From a local commit range:

```bash
git-replay main..HEAD -o feature.html
```

Or replay the last 10 commits in the current repository:

```bash
git-replay -n 10
```

Print structured JSON instead of generating HTML:

```bash
git-replay main..HEAD --json
```

### Flags

| Flag | Description |
| :--- | :--- |
| `-o, --out <file>` | Output HTML file path (default: `replay.html`) |
| `--title <text>` | Override the walkthrough title |
| `-n, --limit <count>` | Max commits to include (`1`–`100`, default: `20`) |
| `--json` | Output parsed replay JSON to stdout |
| `-v, --version` | Print version |
| `-h, --help` | Show help |

### Keyboard shortcuts in the generated HTML

- `Space` — Play / pause commit walkthrough
- `Left` / `Right` — Previous / next commit
- `j` / `k` — Next / previous changed file

## Authentication

Local git ranges need no token. For GitHub PR URLs, `git-replay` checks:

1. `GITHUB_TOKEN`
2. `GH_TOKEN`
3. `gh auth token` (if GitHub CLI is installed)

Public PRs work without auth within GitHub's anonymous rate limits.

## Safety

All HTML content and embedded commit JSON are escaped (`<` → `\u003c`, etc.) and rendered with `textContent` DOM nodes, so arbitrary commit messages or diff lines cannot inject scripts into the generated page.

## Development

```bash
npm install
npm run typecheck
npm test
npm run build
```

See [CONTRIBUTING.md](CONTRIBUTING.md) to contribute improvements.

## License

[MIT](LICENSE)
