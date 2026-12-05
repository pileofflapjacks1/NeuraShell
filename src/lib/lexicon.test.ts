import { describe, expect, it } from "vitest";
import { applySuggestion, currentPrefix, suggestWords } from "./lexicon";

describe("lexicon", () => {
  it("reads the trailing prefix", () => {
    expect(currentPrefix("hello th")).toBe("th");
    expect(currentPrefix("hi ")).toBe("");
  });

  it("suggests longer completions", () => {
    const s = suggestWords("th", 4);
    expect(s.length).toBeGreaterThan(0);
    expect(s.every((w) => w.startsWith("th"))).toBe(true);
    expect(s).toContain("the");
  });

  it("applies a suggestion over the prefix", () => {
    expect(applySuggestion("say he", "hello")).toBe("say hello ");
  });
});
