import { describe, expect, it } from "vitest";
import { convertScrollLeft } from "./scroll-left.ts";

const max = 1000;

describe("convertScrollLeft", () => {
  it("passes values through in LTR", () => {
    expect(convertScrollLeft(300, false, "negative", max)).toBe(300);
    expect(convertScrollLeft(300, false, "reverse", max)).toBe(300);
  });

  it("negates values in the negative model", () => {
    expect(convertScrollLeft(-300, true, "negative", max)).toBe(300);
    expect(convertScrollLeft(300, true, "negative", max)).toBe(-300);
    expect(convertScrollLeft(-max, true, "negative", max)).toBe(max);
  });

  it("mirrors values around the maximum in the reverse model", () => {
    expect(convertScrollLeft(max, true, "reverse", max)).toBe(0);
    expect(convertScrollLeft(700, true, "reverse", max)).toBe(300);
    expect(convertScrollLeft(300, true, "reverse", max)).toBe(700);
    expect(convertScrollLeft(0, true, "reverse", max)).toBe(max);
  });
});
