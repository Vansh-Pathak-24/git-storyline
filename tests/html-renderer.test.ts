import { describe, expect, it } from "vitest";
import { renderReplayHtml } from "../src/html-renderer.js";
import type { ReplayData } from "../src/types.js";

describe("renderReplayHtml", () => {
  it("escapes HTML and prevents closing script injection in embedded JSON", () => {
    const data: ReplayData = {
      title: "Test <script>alert(1)</script>",
      subtitle: "1 commit",
      sourceUrl: "https://github.com/acme/repo/pull/1",
      generatedAt: "2026-10-20T00:00:00Z",
      totalAdditions: 1,
      totalDeletions: 0,
      commits: [
        {
          sha: "1234567890abcdef",
          shortSha: "1234567",
          subject: "feat: add </script> safety",
          body: "",
          author: "Vansh",
          date: "2026-10-20T00:00:00Z",
          additions: 1,
          deletions: 0,
          files: []
        }
      ]
    };

    const html = renderReplayHtml(data);
    expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(html).toContain("\\u003c/script\\u003e");
    expect(html).not.toContain("feat: add </script>");
    expect(html).toContain('id="replay-data"');
  });
});
