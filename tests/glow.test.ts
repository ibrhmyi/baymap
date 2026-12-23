import { describe, it, expect, vi } from "vitest";
import { glow } from "../src/lib/glow";

describe("The light under the pointer", () => {
  it("rises, holds without repainting, and fades to nothing", () => {
    const repaint = vi.fn();
    const light = glow<string>(repaint);
    light.set("a", 0);
    expect(light.now(0)).toEqual([{ on: "a", level: 0 }]);
    expect(light.now(90)[0].level).toBeGreaterThan(0.5);
    repaint.mockClear();
    expect(light.now(200)).toEqual([{ on: "a", level: 1 }]);
    expect(repaint).not.toHaveBeenCalled();
    light.set(undefined, 300);
    expect(light.now(390)[0].level).toBeLessThan(0.5);
    expect(light.now(500)).toEqual([]);
  });

  it("hands over from one building to the next", () => {
    const light = glow<string>(() => {});
    light.set("a", 0);
    light.set("b", 200);
    const lit = light.now(290);
    expect(lit.map((l) => l.on)).toEqual(["a", "b"]);
    expect(lit[0].level + lit[1].level).toBeCloseTo(1);
    light.set("a", 290);
    expect(light.now(290)[0].level).toBeCloseTo(lit[0].level);
  });
});
