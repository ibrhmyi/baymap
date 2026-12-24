import type { Feature, Polygon } from "geojson";
import type { Walls } from "./curves";
import { FACADE_ORIGIN } from "./rooftops";

/**
 * A corner cut out of a tower, as a survey of outlines and heights cannot say.
 * The corner of the outline it takes away, how far it goes back along the wall
 * that leads to that corner and on along the next, both in metres and going
 * round the outline as surveyed, and the heights it runs between.
 */
export type Notch = [lng: number, lat: number, before: number, after: number, low: number, high: number];

const PARK_TOWER = "b-250-howard-st";
/** Three storeys of Park Tower, the height of one sky deck. */
export const DECK = (3 * 184.4) / 43;
/** Its sky decks, one over another at three corners: see parkTower.ts. */
export const notches: Record<string, Notch[]> = {
  [PARK_TOWER]: [
    [-122.394015, 37.790299, 14, 8, 4 * DECK, 13 * DECK],
    [-122.3946269, 37.7903538, 12, 8, 4 * DECK, 7 * DECK],
    [-122.3947279, 37.7904338, 8.4, 14, DECK, 3 * DECK],
  ],
};

const M = 111_195;
const east = (lat: number) => M * Math.cos((lat * Math.PI) / 180);
const near = ([lng, lat]: number[], [x, y]: Notch) => Math.hypot((lng - x) * east(lat), (lat - y) * M) < 1.5;

/** The body of a tower in slices, with its notches cut out of the corners. */
export function carveBody(feature: Feature): Feature[] {
  const { geometry, properties } = feature;
  if (geometry.type !== "Polygon" || properties?.role === "plan") return [feature];
  let slices = [feature as Feature<Polygon>];
  for (const notch of notches[properties?.id] ?? []) {
    const [, , before, after, low, high] = notch;
    slices = slices.flatMap((slice) => {
      const { baseM, topM } = slice.properties!;
      const [ring, ...courts] = slice.geometry.coordinates;
      const n = ring.length - 1, i = ring.slice(0, n).findIndex((point) => near(point, notch));
      if (i < 0 || high <= baseM || low >= topM) return [slice];
      const [a, b, c] = [ring[(i + n - 1) % n], ring[i], ring[(i + 1) % n]];
      const toward = (p: number[], metres: number) => {
        const [x, y] = [p[0] - b[0], p[1] - b[1]], by = metres / Math.hypot(x * east(b[1]), y * M);
        return [x * by, y * by];
      };
      const [p, q] = [toward(a, before), toward(c, after)];
      const open = [...ring.slice(0, i), [b[0] + p[0], b[1] + p[1]], [b[0] + p[0] + q[0], b[1] + p[1] + q[1]], [b[0] + q[0], b[1] + q[1]], ...ring.slice(i + 1, n)];
      const between = (from: number, to: number, outline: number[][]) => to - from < 0.05 ? [] : [{
        ...slice,
        geometry: { ...slice.geometry, coordinates: [outline, ...courts] },
        // Only the slice at the top wears the roof.
        properties: { ...slice.properties, baseM: from, topM: to, ...(to < topM && { cap: false }) },
      }];
      return [
        ...between(baseM, low, ring),
        ...between(Math.max(baseM, low), Math.min(topM, high), [...open, open[0]]),
        ...between(high, topM, ring),
      ];
    });
  }
  return slices;
}

type Part = { polygon: number[][][]; base: number; top: number };

/** And in the opened office: `whole` is the outline a slice was cut from, `open` says that the tower goes on above it. */
export const carveParts = (id: string, parts: Part[]): (Part & { whole?: number[][][]; open?: boolean })[] =>
  !notches[id] ? parts : parts.flatMap(({ polygon, base, top }) =>
    carveBody({
      type: "Feature",
      geometry: { type: "Polygon", coordinates: polygon },
      properties: { id, baseM: base, topM: top },
    }).map(({ geometry, properties }) => ({
      polygon: (geometry as Polygon).coordinates,
      base: properties!.baseM,
      top: properties!.topM,
      whole: polygon,
      open: properties!.cap === false,
    })));

/** Meshes already cut: the walls are loaded again when the map's style is. */
const cut = new WeakSet<Float32Array>();

/** A piece of a wall: along it from 0 to 1, and up it from 0 to 1. */
type Pane = [left: number, right: number, low: number, high: number];

/**
 * The same notches cut out of the city view's walls. A wall is one quad, and
 * the pieces round a notch need three, so facades.ts draws this building's
 * walls a second time, as a strip at the ground, for this to use up.
 */
export function carveWalls({ grid, meta, metres }: Walls, start: number, end: number, cuts: Notch[]) {
  const same = (a: number, b: number) => grid[7 * a] === grid[7 * b] && grid[7 * a + 1] === grid[7 * b + 1];
  const outlines: { first: number; edges: number }[] = [];
  for (let v = start; v < end; ) {
    const first = v;
    while ((v += 6) < end && same(v, v - 5) && !same(v, first));
    outlines.push({ first, edges: (v - first) / 6 });
  }
  const parts = outlines.length / 2;
  if (!outlines.every(({ edges }, i) => edges === outlines[(i + parts) % (2 * parts)]?.edges)) return;
  if (cut.has(grid)) return;
  cut.add(grid);
  // Where the corners are in the mesh: Mercator from the same origin.
  const flat = ([lng, lat]: readonly number[]) => [lng / 360, -Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) / (2 * Math.PI)];
  const origin = flat(FACADE_ORIGIN);
  for (let part = 0; part < parts; part++) {
    const { first, edges } = outlines[part], spare = outlines[part + parts].first;
    const walls: Pane[][] = Array.from({ length: edges }, () => [[0, 1, 0, 1]]);
    const [base, top] = [0, 2].map((k) => grid[7 * (first + k) + 2] * metres);
    for (const notch of cuts) {
      const [x, y] = flat(notch).map((value, k) => value - origin[k]);
      const at = (i: number) => 7 * (first + 6 * i);
      const i = walls.findIndex((_, k) => Math.hypot(grid[at(k)] - x, grid[at(k) + 1] - y) * metres < 1.5);
      const [low, high] = [notch[4], notch[5]].map((z) => Math.max(0, Math.min(1, (z - base) / (top - base))));
      if (i < 0 || high <= low) continue;
      for (const [edge, back] of [[(i + edges - 1) % edges, true], [i, false]] as const) {
        const span = Math.hypot(grid[at(edge)] - grid[at(edge) + 7], grid[at(edge) + 1] - grid[at(edge) + 8]) * metres;
        const reach = back ? 1 - notch[2] / span : notch[3] / span;
        walls[edge] = walls[edge].flatMap(([l, r, lo, hi]): Pane[] => [
          [l, r, lo, Math.min(hi, low)], back ? [l, reach, low, high] : [reach, r, low, high], [l, r, Math.max(lo, high), hi],
        ]).filter(([l, r, lo, hi]) => r > l && hi > lo);
      }
    }
    const seven = (v: number) => Array.from(grid.subarray(7 * v, 7 * v + 7));
    const sheets = walls.flatMap((panes, i) => {
      const v = first + 6 * i, [near_, far, , , up] = [0, 1, 2, 3, 4].map((k) => seven(v + k));
      return panes.map((pane) => ({ pane, near: near_, far, up, bays: meta[2 * v + 1] }));
    });
    if (sheets.length > 2 * edges) throw Error("No room for the notches");
    for (let i = 0; i < 2 * edges; i++) {
      const v = i < edges ? first + 6 * i : spare + 6 * (i - edges), sheet = sheets[i];
      for (const [k, [far, high]] of [[0, 0], [1, 0], [1, 1], [1, 1], [0, 1], [0, 0]].entries()) {
        if (!sheet) { grid.copyWithin(7 * (v + k), 7 * v, 7 * v + 7); continue; }
        const { pane, near: a, far: b, up, bays } = sheet, [s, t] = [pane[far], pane[2 + high]];
        grid.set(a.map((value, j) => value + (b[j] - value) * s + (up[j] - value) * t), 7 * (v + k));
        meta[2 * (v + k) + 1] = bays;
      }
    }
  }
}
