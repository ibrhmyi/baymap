import { describe, expect, it } from "vitest";
import { stageOf } from "../src/lib/view";

describe("stageOf", () => {
  it("calls a private company worth $10B or more late-stage", () => {
    expect(
      stageOf({ stage: "series-c-plus", valuation: "$852B (Mar 2026)" }),
    ).toBe("Late-stage private");
    expect(stageOf({ stage: "series-c-plus", valuation: "$1.2T" })).toBe(
      "Late-stage private",
    );
  });
  it("keeps the round for smaller or unvalued companies", () => {
    expect(
      stageOf({ stage: "series-c-plus", valuation: "$2.15B (Sep 2025)" }),
    ).toBe("Series C+");
    expect(stageOf({ stage: "series-c-plus" })).toBe("Series C+");
    expect(
      stageOf({ stage: "acquired", valuation: "Acquired by IBM (2025)" }),
    ).toBe("Acquired");
    expect(stageOf({})).toBeUndefined();
  });
});
