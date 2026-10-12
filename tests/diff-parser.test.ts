import { describe, expect, it } from "vitest";
import { parsePatchHunks, parseUnifiedDiff } from "../src/diff-parser.js";

describe("parsePatchHunks", () => {
  it("tracks old and new line numbers and counts", () => {
    const patch = [
      "@@ -10,3 +10,4 @@ function greet() {",
      " const a = 1;",
      "-const b = 2;",
      "+const b = 3;",
      "+const c = 4;",
      " return a + b;"
    ].join("\n");

    const parsed = parsePatchHunks(patch);
    expect(parsed.additions).toBe(2);
    expect(parsed.deletions).toBe(1);
    expect(parsed.hunks).toHaveLength(1);
    expect(parsed.hunks[0].lines[1]).toEqual({ type: "del", oldLine: 11, newLine: null, content: "const b = 2;" });
    expect(parsed.hunks[0].lines[2]).toEqual({ type: "add", oldLine: null, newLine: 11, content: "const b = 3;" });
  });
});

describe("parseUnifiedDiff", () => {
  it("parses added, modified, renamed, and binary files", () => {
    const raw = [
      "diff --git a/src/old.ts b/src/new.ts",
      "similarity index 90%",
      "rename from src/old.ts",
      "rename to src/new.ts",
      "@@ -1,1 +1,1 @@",
      "-export const x = 1;",
      "+export const x = 2;",
      "diff --git a/logo.png b/logo.png",
      "new file mode 100644",
      "Binary files /dev/null and b/logo.png differ"
    ].join("\n");

    const files = parseUnifiedDiff(raw);
    expect(files).toHaveLength(2);
    expect(files[0].status).toBe("renamed");
    expect(files[0].oldPath).toBe("src/old.ts");
    expect(files[0].path).toBe("src/new.ts");
    expect(files[0].additions).toBe(1);
    expect(files[0].deletions).toBe(1);
    expect(files[1].binary).toBe(true);
    expect(files[1].status).toBe("added");
  });
});
