import { describe, expect, it } from "vitest";
import { keyIndexFromCursor, TYPE_FLAT } from "./type-keys";

describe("keyIndexFromCursor", () => {
  it("maps corners into range", () => {
    expect(keyIndexFromCursor(0, 0)).toBe(0);
    expect(keyIndexFromCursor(1, 1)).toBe(TYPE_FLAT.length - 1);
  });

  it("clamps to valid indices", () => {
    const n = TYPE_FLAT.length;
    expect(keyIndexFromCursor(-1, -1, n)).toBe(0);
    expect(keyIndexFromCursor(2, 2, n)).toBe(n - 1);
  });
});
