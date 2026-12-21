import { describe, expect, it } from "vitest";
import { contrastRatio, isHexColour, isNearWhite, normalizeHex, ON_DARK, ON_LIGHT, readableOn } from "./branding";

describe("branding", () => {
  it("normalises short and unhashed hex", () => {
    expect(normalizeHex("abc")).toBe("#AABBCC");
    expect(normalizeHex(" #119656 ")).toBe("#119656");
    expect(normalizeHex("")).toBe("");
    expect(isHexColour("#119656")).toBe(true);
    expect(isHexColour("#12")).toBe(false);
  });

  it("picks the text colour the chat will use, as the backend does", () => {
    expect(readableOn("#000000")).toBe(ON_DARK);
    expect(readableOn("#FFEB3B")).toBe(ON_LIGHT);
    expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21);
  });

  it("treats tints of white as too light, but not saturated light colours", () => {
    expect(isNearWhite("#F5F5F5")).toBe(true);
    expect(isNearWhite("#FFEB3B")).toBe(false);
  });
});
