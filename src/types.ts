export type DiffLineType = "context" | "add" | "del";

export interface DiffLine {
  type: DiffLineType;
  oldLine: number | null;
  newLine: number | null;
  content: string;
}

export interface DiffHunk {
  header: string;
  oldStart: number;
  oldLines: number;
  newStart: number;
  newLines: number;
  lines: DiffLine[];
}

export type FileStatus = "added" | "modified" | "deleted" | "renamed";

export interface FileChange {
  path: string;
  oldPath?: string;
  status: FileStatus;
  binary: boolean;
  additions: number;
  deletions: number;
  hunks: DiffHunk[];
}

export interface ReplayCommit {
  sha: string;
  shortSha: string;
  subject: string;
  body: string;
  author: string;
  date: string;
  additions: number;
  deletions: number;
  files: FileChange[];
}

export interface ReplayData {
  title: string;
  subtitle: string;
  sourceUrl: string | null;
  generatedAt: string;
  totalAdditions: number;
  totalDeletions: number;
  commits: ReplayCommit[];
}

export interface CliOptions {
  target?: string;
  out: string;
  title?: string;
  limit: number;
  json: boolean;
  help: boolean;
  version: boolean;
}
