import type { DiffHunk, DiffLine, FileChange, FileStatus } from "./types.js";

const HUNK_HEADER_PATTERN = /^@@\s+-(\d+)(?:,(\d+))?\s+\+(\d+)(?:,(\d+))?\s+@@(.*)$/;

export function parsePatchHunks(patch: string): { hunks: DiffHunk[]; additions: number; deletions: number } {
  const hunks: DiffHunk[] = [];
  let additions = 0;
  let deletions = 0;
  let currentHunk: DiffHunk | null = null;
  let oldLine = 0;
  let newLine = 0;

  for (const rawLine of patch.split(/\r?\n/)) {
    const headerMatch = rawLine.match(HUNK_HEADER_PATTERN);
    if (headerMatch) {
      oldLine = Number(headerMatch[1]);
      newLine = Number(headerMatch[3]);
      currentHunk = {
        header: rawLine,
        oldStart: oldLine,
        oldLines: headerMatch[2] !== undefined ? Number(headerMatch[2]) : 1,
        newStart: newLine,
        newLines: headerMatch[4] !== undefined ? Number(headerMatch[4]) : 1,
        lines: []
      };
      hunks.push(currentHunk);
      continue;
    }

    if (!currentHunk) {
      continue;
    }

    if (rawLine.startsWith("\\ No newline at end of file")) {
      continue;
    }

    if (rawLine.startsWith("+")) {
      const line: DiffLine = { type: "add", oldLine: null, newLine, content: rawLine.slice(1) };
      currentHunk.lines.push(line);
      newLine++;
      additions++;
    } else if (rawLine.startsWith("-")) {
      const line: DiffLine = { type: "del", oldLine, newLine: null, content: rawLine.slice(1) };
      currentHunk.lines.push(line);
      oldLine++;
      deletions++;
    } else if (rawLine.startsWith(" ")) {
      const line: DiffLine = { type: "context", oldLine, newLine, content: rawLine.slice(1) };
      currentHunk.lines.push(line);
      oldLine++;
      newLine++;
    }
  }

  return { hunks, additions, deletions };
}

function unquoteGitPath(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('"') && trimmed.endsWith('"')) {
    return trimmed.slice(1, -1).replace(/\\"/g, '"').replace(/\\\\/g, "\\");
  }
  return trimmed;
}

function extractDiffPaths(headerLine: string): { oldPath: string; newPath: string } {
  const rest = headerLine.slice("diff --git ".length);
  const match = rest.match(/^"?(?:a\/)?(.+?)"?\s+"?(?:b\/)?(.+?)"?$/);
  if (!match) {
    return { oldPath: rest.trim(), newPath: rest.trim() };
  }
  return {
    oldPath: unquoteGitPath(match[1]),
    newPath: unquoteGitPath(match[2])
  };
}

export function parseUnifiedDiff(rawDiff: string): FileChange[] {
  const lines = rawDiff.split(/\r?\n/);
  const blocks: string[][] = [];
  let current: string[] = [];

  for (const line of lines) {
    if (line.startsWith("diff --git ")) {
      if (current.length > 0) {
        blocks.push(current);
      }
      current = [line];
    } else if (current.length > 0) {
      current.push(line);
    }
  }
  if (current.length > 0) {
    blocks.push(current);
  }

  return blocks.map((block) => {
    const header = block[0];
    const { oldPath, newPath } = extractDiffPaths(header);
    let status: FileStatus = "modified";
    let binary = false;
    let renameFrom: string | undefined;
    let renameTo: string | undefined;
    const patchLines: string[] = [];
    let inHunks = false;

    for (let i = 1; i < block.length; i++) {
      const line = block[i];
      if (!inHunks) {
        if (line.startsWith("@@ ")) {
          inHunks = true;
          patchLines.push(line);
        } else if (line.startsWith("new file mode")) {
          status = "added";
        } else if (line.startsWith("deleted file mode")) {
          status = "deleted";
        } else if (line.startsWith("rename from ")) {
          status = "renamed";
          renameFrom = unquoteGitPath(line.slice("rename from ".length));
        } else if (line.startsWith("rename to ")) {
          renameTo = unquoteGitPath(line.slice("rename to ".length));
        } else if (line.startsWith("Binary files ") || line === "GIT binary patch") {
          binary = true;
        }
      } else {
        patchLines.push(line);
      }
    }

    const parsed = binary ? { hunks: [], additions: 0, deletions: 0 } : parsePatchHunks(patchLines.join("\n"));

    return {
      path: renameTo ?? newPath,
      oldPath: status === "renamed" ? renameFrom ?? oldPath : undefined,
      status,
      binary,
      additions: parsed.additions,
      deletions: parsed.deletions,
      hunks: parsed.hunks
    };
  });
}
