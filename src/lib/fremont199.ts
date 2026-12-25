import type { Point } from "./catalog";
import { along, lamp, litGlass, shade, slab } from "./buildingKit";
import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB } from "./landmarks3d";
import { MAT_STEEL, MAT_STONE } from "./materials";

/**
 * The foot of 199 Fremont, also 300 Howard: KMD, 2000. Documented: a base of
 * stone three storeys high under the glass, with the lobby and shops in it and
 * entries on three sides. Guesses: that they face Howard, Beale and the plaza,
 * where along each wall they are, their size and canopies, the solid corners,
 * how the piers are spaced, and the colour of the stone.
 * https://www.kmdarchitects.com/199-fremont-1
 */
export const fremont199: typeof LANDMARK_BUILDERS = [["199 Fremont base", build]];

const stone: RGB = [0.74, 0.7, 0.63], steel: RGB = [0.42, 0.44, 0.45];
const storey = 3.81, HIGH = 3 * storey;

function build(g: GeoBuilder) {
  const f = g.frame(-122.39485015, 37.78998185);
  const walls: [Point, Point, number?][] = [
    [[30.1, -9.9], [11.9, -28.2], 3],
    [[2, -26], [-12.9, -11], 2],
    [[-18, -11.3], [-31.8, 2.8]],
    [[-31.8, 4.2], [-6.4, 29.7]],
    [[2.4, 27.4], [11.6, 18]],
    [[13.1, 15.8], [31.1, -1.9], 2],
  ];
  for (const [a, b, entry] of walls) {
    const { wall, span } = along(g, f, a, b);
    base(g, wall, span, entry);
  }
  // Solid stone where the wall turns a corner or steps in, end to end.
  const corners: Point[][] = [
    [[11.9, -28.2], [7.5, -30], [2.1, -26.1]],
    [[-12.9, -11], [-15.2, -10], [-18, -11.3]],
    [[-31.8, 2.8], [-32.1, 3.5], [-31.8, 4.2]],
    [[-6.4, 29.7], [-5, 29.7], [-2, 27.3], [2.4, 27.4]],
    [[11.6, 18], [13.1, 15.8]],
    [[31.1, -1.9], [31.9, -5], [30.1, -9.9]],
  ];
  const toward = ([x, y]: Point, [u, v]: Point): Point => {
    const t = 0.4 / Math.hypot(u - x, v - y);
    return [x + (u - x) * t, y + (v - y) * t];
  };
  corners.forEach((ring, i) => {
    // Each laps the pier it meets.
    const [before, after] = [walls[i], walls[(i + 1) % walls.length]];
    const line = [toward(before[1], before[0]), ...ring, toward(after[0], after[1])];
    mitred(g, f, line, 0.88, -1.5, HIGH - 0.2);
    mitred(g, f, line, 1.1, HIGH - 0.2, HIGH + 0.25);
  });
}

/** A wall that follows a line of points `out` before them, its corners mitred. */
function mitred(g: GeoBuilder, f: LocalFrame, ring: Point[], out: number, lo: number, hi: number) {
  const normals = ring.slice(1).map(([x, y], i): Point => {
    const [dx, dy] = [x - ring[i][0], y - ring[i][1]], long = Math.hypot(dx, dy);
    return [-dy / long, dx / long];
  });
  const front = ring.map(([x, y], i): Point => {
    const [m, n] = [normals[Math.max(0, i - 1)], normals[Math.min(i, normals.length - 1)]];
    const by = out / Math.max(0.5, 1 + m[0] * n[0] + m[1] * n[1]);
    return [x + (m[0] + n[0]) * by, y + (m[1] + n[1]) * by];
  });
  for (let i = 1; i < ring.length; i++) {
    const [a, b, c, d] = [front[i - 1], front[i], ring[i], ring[i - 1]];
    g.panel(f, [...a, lo], [...b, lo], [...b, hi], [...a, hi], stone, MAT_STONE);
    g.panel(f, [...a, hi], [...b, hi], [...c, hi], [...d, hi], stone, MAT_STONE);
  }
}

/** Stone piers and beams with the building's own glass between them. */
function base(g: GeoBuilder, wall: LocalFrame, span: number, entry?: number) {
  const bays = Math.round(span / 4.3), bay = span / bays, half = 0.5;
  for (let k = 0; k <= bays; k++) {
    const l = k ? k * bay - half : 0, r = k < bays ? k * bay + half : span;
    slab(g, wall, l, r, 0.05, 0.5, 0.7, HIGH, stone);
    slab(g, wall, l - 0.18, r + 0.18, 0.05, 0.7, -1.5, 0.7, shade(stone, 0.8));
  }
  for (let k = 0; k < bays; k++) {
    const [l, r] = [k * bay + half, (k + 1) * bay - half], door = k === entry;
    for (const i of door ? [2, 3] : [1, 2, 3]) slab(g, wall, l, r, 0.05, 0.3, i * storey - 0.75, i * storey - 0.05, shade(stone, 0.93), undefined, false, true);
    if (!door) continue;
    // The way in: two storeys of lit glass, and a flat canopy over the door.
    litGlass(g, wall, [l, r], 0.12, [0.05, 2 * storey - 0.75], 3, 3, shade(lamp, 0.8));
    for (const t of [1 / 3, 2 / 3]) slab(g, wall, l + t * (r - l) - 0.09, l + t * (r - l) + 0.09, 0.1, 0.36, 0, 2 * storey - 0.75, steel, MAT_STEEL);
    slab(g, wall, l - 0.7, r + 0.7, 0.66, 2.6, 3.3, 3.55, steel, MAT_STEEL, true, true);
  }
  slab(g, wall, 0, span, 0.05, 0.72, HIGH, HIGH + 0.45, stone);
}
