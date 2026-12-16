import { describe, expect, it } from "vitest";
import { formatScore, parseAssistantHealth, scoreBand } from "./scores";

describe("scores", () => {
  it("bands scores out of 5 and reads the live version's health", () => {
    expect([scoreBand(4), scoreBand(3.9), scoreBand(1.9)]).toEqual(["good", "okay", "bad"]);
    expect(formatScore(4)).toBe("4.0");
    expect(formatScore(4.25)).toBe("4.25");
    expect(parseAssistantHealth('{"overall_score": 4.2}')).toBe(4.2);
    expect(parseAssistantHealth(null)).toBeNull();
  });
});
