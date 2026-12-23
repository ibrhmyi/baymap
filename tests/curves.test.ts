import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { curves, joinCurves } from "../src/lib/curves";
import { character } from "../src/lib/character";
import { realFacade, wallColors } from "../src/lib/realWalls";
import type { Box } from "../src/lib/officeDetail";

const FT = Math.PI / 180;
/** Walks a closed outline from lengths and the turn before each. */
function walk(steps: [turn: number, length: number][]) {
  const ring = [[0, 0]];
  let heading = 0;
  for (const [turn, length] of steps) {
    heading += turn * FT;
    const [x, y] = ring[ring.length - 1];
    ring.push([x + length * Math.cos(heading), y + length * Math.sin(heading)]);
  }
  return ring;
}
const arc = (turn: number, steps: number, length: number): [number, number][] =>
  Array.from({ length: steps }, () => [turn / steps, length / steps]);

test("a bowed front of short edges is one wall", () => {
  // Two square returns, and between them a bay of nine edges.
  const ring = walk([[0, 20], [90, 10], [90, 6], ...arc(80, 9, 8), [-80, 6], [90, 10]]);
  const bay = curves(ring).slice(3, 12);
  expect(bay.every((s) => !s.solid && Math.abs(s.total - 8) < 1e-6)).toBe(true);
  bay.forEach((s, i) => expect(s.from).toBeCloseTo((i * 8) / 9));
});

test("a rounded corner between straight walls stays solid", () => {
  const side = (): [number, number][] => [[0, 20], ...arc(90, 8, 5)];
  const all = curves(walk([...side(), ...side(), ...side(), ...side()]));
  expect(all.filter((s) => s.solid)).toHaveLength(32);
  expect(all.filter((s) => !s.solid).map((s) => s.total)).toEqual([20, 20, 20, 20]);
});

test("square corners and narrow returns are never joined", () => {
  const all = curves(walk([[0, 12], [90, 2], [-90, 1.8], [90, 9], [90, 13.8], [90, 11]]));
  expect(all.map((s) => +s.total.toFixed(2))).toEqual([12, 2, 1.8, 9, 13.8, 11]);
  expect(all.map((s) => s.solid)).toEqual([false, true, true, false, false, false]);
});

test("a round building is one wall, wherever its outline starts", () => {
  const all = curves(walk(arc(360, 24, 36)));
  expect(all).toHaveLength(24);
  expect(all.every((s) => !s.solid && Math.abs(s.total - 36) < 1e-6)).toBe(true);
  expect(new Set(all.map((s) => s.from.toFixed(1))).size).toBe(24);
});

test("1 Post's bays get windows and 650 California's corners do not", () => {
  const { features } = JSON.parse(readFileSync("public/data/sf/buildings.geojson", "utf8")) as {
    features: { properties: { id: string }; geometry: { coordinates: number[][][] } }[];
  };
  const wall = (id: string) => {
    const ring = features.find((f) => f.properties.id === id)!.geometry.coordinates[0];
    const metres = ring.map(([x, y]) => [x * 87_970, y * 111_320]);
    const edges = curves(metres);
    const length = (i: number) => Math.hypot(metres[i + 1][0] - metres[i][0], metres[i + 1][1] - metres[i][1]);
    const sum = (pick: (i: number) => boolean) => edges.reduce((s, _, i) => s + (pick(i) ? length(i) : 0), 0);
    return { open: sum((i) => !edges[i].solid) / sum(() => true), edges, length };
  };
  expect(wall("b-1-post-st").open).toBeGreaterThan(0.7);
  const { edges, length } = wall("b-650-california-st");
  expect(edges.every((s, i) => s.solid === length(i) < 2.4)).toBe(true);
});

/** A bay of nine short edges between two straight returns, and what it adds up to. */
const bowed = [...walk([[0, 20], [90, 10], [90, 6], ...arc(80, 9, 8), [-80, 6], [90, 10]]), [0, 0]];

test("the city view counts bays along the whole curve", () => {
  // Six vertices to an edge, as facades.ts lays them out, twice over: two bands.
  const quads = bowed.slice(1).flatMap((b, i) => [0, 1, 1, 1, 0, 0].flatMap((far) => {
    const [x, y] = far ? b : bowed[i];
    return [x / 1000, y / 1000, 0, far, 0, 9, 0];
  }));
  const grid = new Float32Array([...quads, ...quads]);
  const meta = new Float32Array((2 * grid.length) / 7).fill(1);
  joinCurves({ grid, meta, metres: 1000 }, 0, meta.length / 2);
  const bay = (band: number, edge: number, k: number) => 6 * (band * (bowed.length - 1) + edge) + k;
  for (const band of [0, 1]) {
    expect(grid[7 * bay(band, 3, 0) + 3]).toBeCloseTo(0);
    expect(grid[7 * bay(band, 11, 1) + 3]).toBeCloseTo(2);
    for (let edge = 4; edge < 12; edge++)
      expect(grid[7 * bay(band, edge, 0) + 3]).toBeCloseTo(grid[7 * bay(band, edge - 1, 1) + 3]);
    expect(Math.floor(meta[2 * bay(band, 5, 0) + 1])).toBe(2);
    expect(grid[7 * bay(band, 0, 1) + 3]).toBeCloseTo(5);
  }
});

test("an opened office has windows round a curve and stone round a corner", () => {
  const own = { ...character({ id: "none", floors: 9 }), kind: "piers" as const };
  const open = (ring: number[][], edge: number) => {
    const span = Math.hypot(ring[edge + 1][0] - ring[edge][0], ring[edge + 1][1] - ring[edge][1]);
    let stone = 0;
    const box = ((_u: number, _v: number, width: number, _d: number, lo: number, hi: number) => {
      if (hi - lo > 20) stone += Math.min(width, span);
    }) as unknown as Box;
    realFacade(own, wallColors(own), box, span, 0, 34, 0, 3.8, 9, true, curves(ring)[edge]);
    return { span, stone };
  };
  const sum = (ring: number[][], edges: number[]) => edges.map((i) => open(ring, i))
    .reduce((a, b) => ({ span: a.span + b.span, stone: a.stone + b.stone }));
  const curve = sum(bowed, [3, 4, 5, 6, 7, 8, 9, 10, 11]);
  expect(curve.stone / curve.span).toBeLessThan(0.55);
  const side = (): [number, number][] => [[0, 20], ...arc(90, 8, 5)];
  const corner = sum(walk([...side(), ...side(), ...side(), ...side()]), [1, 2, 3, 4, 5, 6, 7, 8]);
  expect(corner.stone / corner.span).toBeCloseTo(1);
});
