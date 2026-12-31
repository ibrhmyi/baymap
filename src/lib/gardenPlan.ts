import type { Point } from "./catalog";
import { drape, trails } from "./drape";
import { kerbs, lamp } from "./groundwork";
import type { GeoBuilder, LocalFrame, RGB } from "./landmarks3d";
import { noise, shade } from "./masonry";
import { MAT_FOLIAGE, MAT_STONE } from "./materials";
import { bench, flight, nearest, shrubs, slab, within } from "./parkKit";
import { palm, tree } from "./planting";

/** What a map tells about a park: outlines, lines and places, in metres round its middle. */
export type Plan = {
  /** The outlines that the ground colour fills, each with a kerb round it. */
  park: Point[][];
  paved?: boolean;
  lawns?: Point[][]; beds?: Point[][]; walls?: Point[][]; walks?: Point[][]; steps?: Point[][]; seats?: Point[][];
  trees?: Point[]; palms?: Point[]; benches?: Point[]; lamps?: Point[];
  /** Outlines that no path runs into. */
  taken?: Point[][];
  half?: number; fine?: number; size?: number; apart?: number;
};
type Over = (up: number) => (x: number, y: number) => number;

export const grass: RGB = [0.112, 0.19, 0.08], paving: RGB = [0.34, 0.33, 0.31], stone: RGB = [0.42, 0.41, 0.38];
const soil: RGB = [0.13, 0.12, 0.08], leaf: RGB = [0.115, 0.18, 0.09], wood: RGB = [0.24, 0.16, 0.1];

/** Lays a park out on its ground: one cover, then lawns and beds, paths, steps, walls, seats, lamps and trees. */
export function layOut(g: GeoBuilder, f: LocalFrame, plan: Plan, over: Over) {
  const { park, paved, lawns = [], beds = [], walls = [], walks = [], steps = [], seats = [], trees = [], palms = [], benches = [], lamps = [], taken = [], half = 1.4, fine = 7, size = 1, apart = 1.9 } = plan;
  for (const ring of park) {
    drape(g, f, ring, over(0), paved ? paving : grass, fine, paved ? MAT_STONE : MAT_FOLIAGE);
    kerbs(g, f, [...ring, ring[0]], over(0), 0.2, stone, 1.2, 0.13);
  }
  for (const ring of lawns) drape(g, f, ring, over(0.2), grass, fine * 0.7);
  beds.forEach((ring, i) => { drape(g, f, ring, over(0.2), soil, fine * 0.7); shrubs(g, f, ring, over(0.2), apart, i, leaf, 0.42 * apart); });
  if (walks.length) trails(g, f, walks, half, over(0.37), paved ? shade(paving, 1.2) : paving, (x, y) => !park.some((ring) => within(ring, x, y)) || taken.some((ring) => within(ring, x, y)), 1);
  for (const line of steps) flight(g, f, line, half + 0.3, over(0.36), stone);
  for (const line of walls) kerbs(g, f, line, over(0), 0.65, stone, 1, 0.17);
  for (const ring of seats) slab(g, f, ring, over(0), 0.75, wood, 4);
  for (const p of benches) bench(g, f, p, walks.length ? walks : park, over(0.1)(...p));
  for (const p of lamps) lamp(g, f, ...p, over(0)(...p), 3.8);
  trees.forEach((p, i) => tree(g, f, p, i, size * (0.82 + 0.4 * noise(i, 5)), over(0)(...p), 2));
  palms.forEach((p, i) => palm(g, f, p, i, over(0)(...p), 0.95));
}

/** Places for trees where a map has none: scattered over a park, clear of its paths and of each other. */
export function scatter(park: Point[], walks: Point[][], taken: Point[][], tries: number, apart: number, near = 2.6, far = 1e9): Point[] {
  const xs = park.map(([x]) => x), ys = park.map(([, y]) => y), [x0, y0] = [Math.min(...xs), Math.min(...ys)], found: Point[] = [];
  for (let i = 0; i < tries; i++) {
    const p: Point = [x0 + (Math.max(...xs) - x0) * noise(i, 3), y0 + (Math.max(...ys) - y0) * noise(i, 7)], away = nearest(walks, ...p)[2];
    if (away < near || away > far || !within(park, ...p) || nearest([[...park, park[0]]], ...p)[2] < 2 || taken.some((ring) => within(ring, ...p)) || found.some(([x, y]) => Math.hypot(x - p[0], y - p[1]) < apart)) continue;
    found.push(p);
  }
  return found;
}
