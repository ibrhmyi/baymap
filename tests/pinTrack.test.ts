import { describe, it, expect } from "vitest";
import { givesWay, overlaps, pinBox } from "../src/lib/pinTrack";

const pin = (x: number, extra = {}) => ({
  box: pinBox(x, 100, 40),
  visible: true,
  away: false,
  ...extra,
});

describe("Pins while the map moves", () => {
  it("reserves the label and the dot below it", () => {
    expect(pinBox(100, 100, 40)).toEqual({ left: 60, right: 140, top: 56, bottom: 104 });
    expect(overlaps(pinBox(0, 0, 10), pinBox(25, 0, 10))).toBe(false);
    expect(overlaps(pinBox(0, 0, 10), pinBox(25, 0, 10), 8)).toBe(true);
  });

  it("keeps the more important of two that meet", () => {
    expect(givesWay([pin(100), pin(150), pin(300)])).toEqual([false, true, false]);
  });

  it("does not give way to a pin that is itself hidden", () => {
    expect(givesWay([pin(100), pin(160), pin(220)])).toEqual([false, true, false]);
    expect(givesWay([pin(100, { visible: false }), pin(150)])).toEqual([true, false]);
  });

  it("returns only once there is room to spare", () => {
    expect(givesWay([pin(100), pin(184, { away: true })])[1]).toBe(true);
    expect(givesWay([pin(100), pin(184)])[1]).toBe(false);
    expect(givesWay([pin(100), pin(190, { away: true })])[1]).toBe(false);
  });
});
