/** @vitest-environment jsdom */
import { afterEach, describe, expect, it } from "vitest";
import { appendJournal, clearJournal, JOURNAL_KEY, loadJournal } from "./journal";

describe("journal", () => {
  afterEach(() => {
    clearJournal();
  });

  it("appends newest first and persists", () => {
    appendJournal("arm", "ARMED");
    appendJournal("hold", "HOLD");
    const entries = loadJournal();
    expect(entries[0]?.kind).toBe("hold");
    expect(entries[1]?.kind).toBe("arm");
    expect(window.localStorage.getItem(JOURNAL_KEY)).toContain("HOLD");
  });

  it("clearJournal empties storage", () => {
    appendJournal("info", "x");
    clearJournal();
    expect(loadJournal()).toEqual([]);
  });
});
