import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { polygonCentroid } from "../src/lib/terrain";
import { back, tuck } from "../src/lib/tuck";

const M = 111_320;
const EAST = Math.cos((37.78 * Math.PI) / 180);

type Point = number[];
const away = ([x, y]: Point, ring: Point[]) => {
  let least = Infinity;
  for (let i = 1; i < ring.length; i++) {
    const [[a, b], [c, d]] = [ring[i - 1], ring[i]];
    const t = Math.min(1, Math.max(0, ((x - a) * (c - a) + (y - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2 || 1)));
    least = Math.min(least, Math.hypot(x - a - t * (c - a), y - b - t * (d - b)));
  }
  return least;
};
const inside = ([x, y]: Point, ring: Point[]) => {
  let odd = false;
  for (let i = 1; i < ring.length; i++) {
    const [[a, b], [c, d]] = [ring[i - 1], ring[i]];
    if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) odd = !odd;
  }
  return odd;
};

test("bodies step back inside their walls, and no further than that", () => {
  const { features } = JSON.parse(readFileSync("public/data/sf/buildings.geojson", "utf8"));
  const metres = (ring: Point[]) => ring.map(([x, y]) => [(x + 122.4) * M * EAST, (y - 37.78) * M]);
  const wrong: string[] = [];
  for (const { geometry, properties } of features) {
    for (const rings of geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates) {
      const [wall, body] = [metres(rings[0]), metres(tuck(rings)[0])];
      // A rounded corner surveyed in steps of a few centimetres stays round.
      const gap = Math.max(...wall.map((p) => away(p, body)));
      const out = Math.max(...body.map((p) => (inside(p, wall) ? 0 : away(p, wall))));
      if (gap > 0.6 || out > 0.1) wrong.push(`${properties.id}: ${gap.toFixed(2)} back, ${out.toFixed(2)} out`);
    }
  }
  expect(wrong).toEqual([]);
});

// MapLibre lifts a body by the ground under the average of its corners; we lift
// its walls, roof and logo by the ground under the average of the surveyed ones.
// They were up to 9 m apart, and on a slope the flat body buried its own logo.
test("a body stands on the same ground as its walls and roof", () => {
  const { features } = JSON.parse(readFileSync("public/data/sf/buildings.geojson", "utf8"));
  const wrong: string[] = [];
  for (const { geometry, properties } of features) {
    const outlines: Point[][][] = [
      ...(geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates),
      ...(properties.massing ?? []).map((part: { polygon: Point[][] }) => part.polygon),
    ];
    for (const rings of outlines) {
      const [[x, y], [a, b]] = [polygonCentroid(rings), polygonCentroid(tuck(rings))];
      const off = Math.hypot((a - x) * M * EAST, (b - y) * M);
      if (off > 0.5) wrong.push(`${properties.id}: ${off.toFixed(1)} m`);
    }
  }
  expect(wrong).toEqual([]);
});

test("floors that share an outline each step back once", () => {
  const coordinates = [[[-122.4, 37.79], [-122.399, 37.79], [-122.399, 37.791], [-122.4, 37.791], [-122.4, 37.79]]];
  const geometry = { type: "Polygon" as const, coordinates };
  const floor = { type: "Feature" as const, geometry, properties: { role: "mass" } };
  const plan = { ...floor, properties: { role: "plan" } };
  const [one, two, flat] = [floor, floor, plan].map(back);
  expect(one.geometry.coordinates).toEqual(tuck(coordinates));
  expect(two.geometry.coordinates).toEqual(one.geometry.coordinates);
  expect(flat.geometry.coordinates).toBe(coordinates);
});
