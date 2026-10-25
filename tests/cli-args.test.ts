import { describe, expect, it } from "vitest";
import { parseCliArgs } from "../src/cli-args.js";

describe("parseCliArgs", () => {
  it("returns defaults when no arguments are passed", () => {
    expect(parseCliArgs([])).toEqual({
      target: undefined,
      out: "replay.html",
      title: undefined,
      limit: 20,
      json: false,
      help: false,
      version: false
    });
  });

  it("parses target and flags", () => {
    expect(parseCliArgs(["main..HEAD", "-o", "walkthrough.html", "--title=Demo", "-n", "12", "--json"])).toEqual({
      target: "main..HEAD",
      out: "walkthrough.html",
      title: "Demo",
      limit: 12,
      json: true,
      help: false,
      version: false
    });
  });

  it("rejects unknown flags and invalid limits", () => {
    expect(() => parseCliArgs(["--bad"])).toThrow(/Unknown flag/);
    expect(() => parseCliArgs(["--limit", "0"])).toThrow(/1-100/);
  });
});
