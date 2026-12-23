import booleanPointInPolygon from "@turf/boolean-point-in-polygon";
import { expect, test } from "vitest";
import { inside } from "../src/lib/inside";
import { catalog } from "../src/lib/static";

test("a point is in a footprint exactly when turf says so", () => {
  let hits = 0;
  for (const { footprint, center } of catalog.sites)
    for (let i = 0; i < 100; i++) {
      // A grid about 200 m wide, offset so no point falls on a wall.
      const point = [
        center[0] + ((i % 10) - 4.53) * 0.00023,
        center[1] + (Math.floor(i / 10) - 4.51) * 0.00018,
      ];
      const expected = booleanPointInPolygon(point, footprint);
      expect(inside(point, footprint)).toBe(expected);
      if (expected) hits++;
    }
  expect(hits).toBeGreaterThan(1000);
});

test("a courtyard is outside its building", () => {
  const square = (r: number) => [[-r, -r], [r, -r], [r, r], [-r, r], [-r, -r]];
  const ring = { type: "Polygon" as const, coordinates: [square(3), square(1)] };
  expect(inside([2, 0], ring)).toBe(true);
  expect(inside([0, 0], ring)).toBe(false);
  expect(inside([4, 0], ring)).toBe(false);
});
