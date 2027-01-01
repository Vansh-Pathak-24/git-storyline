# Contributing to git-replay

Thanks for contributing to `git-replay`.

## Setup

```bash
git clone https://github.com/Vansh-Pathak-24/git-storyline.git
cd git-replay
npm install
npm test
```

## Good places to help

- Side-by-side diff view toggle in `src/html-renderer.ts`.
- Basic syntax highlighting without heavy dependencies.
- Edge cases in `src/diff-parser.ts` (quoted paths, mode changes, submodules).

## Submitting a PR

1. Branch from `main`.
2. Add unit tests for any parser or renderer changes.
3. Run `npm run typecheck && npm test && npm run build`.
4. Open a pull request explaining what changed and how you tested it.
