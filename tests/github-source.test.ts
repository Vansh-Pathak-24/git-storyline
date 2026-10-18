import { describe, expect, it, vi } from "vitest";
import { collectGitHubPr, parsePrUrl } from "../src/github-source.js";

describe("parsePrUrl", () => {
  it("parses valid GitHub PR URLs", () => {
    expect(parsePrUrl("https://github.com/accordproject/apap/pull/703")).toEqual({
      owner: "accordproject",
      repo: "apap",
      prNumber: 703
    });
  });

  it("returns null for non-PR strings", () => {
    expect(parsePrUrl("main..HEAD")).toBeNull();
  });
});

describe("collectGitHubPr", () => {
  it("fetches PR metadata, commits, and patches", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            title: "Trim host",
            html_url: "https://github.com/acme/app/pull/12",
            number: 12
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify([
            {
              sha: "abcdef1234567890",
              commit: { message: "fix: trim host\n\nAvoid IPv6 mismatch", author: { name: "Vansh", date: "2026-10-15T10:00:00Z" } },
              author: { login: "Vansh-Pathak-24" }
            }
          ]),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            sha: "abcdef1234567890",
            files: [
              {
                filename: "src/host.ts",
                status: "modified",
                additions: 1,
                deletions: 1,
                patch: "@@ -1,1 +1,1 @@\n-const h = raw;\n+const h = raw.trim();"
              }
            ]
          }),
          { status: 200 }
        )
      );

    const replay = await collectGitHubPr("https://github.com/acme/app/pull/12", {
      fetchImpl: fetchMock as typeof fetch
    });

    expect(replay.commits).toHaveLength(1);
    expect(replay.commits[0].shortSha).toBe("abcdef1");
    expect(replay.commits[0].files[0].path).toBe("src/host.ts");
    expect(replay.totalAdditions).toBe(1);
    expect(replay.totalDeletions).toBe(1);
  });
});
