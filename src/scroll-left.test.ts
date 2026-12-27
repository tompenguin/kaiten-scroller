import { describe, expect, it } from "vitest";
import { convertScrollLeft } from "./scroll-left.ts";

describe("convertScrollLeft", () => {
  it("passes values through in LTR", () => {
    expect(convertScrollLeft(300, false)).toBe(300);
  });

  it("negates values in RTL", () => {
    expect(convertScrollLeft(-300, true)).toBe(300);
    expect(convertScrollLeft(300, true)).toBe(-300);
    expect(convertScrollLeft(-1000, true)).toBe(1000);
  });
});
