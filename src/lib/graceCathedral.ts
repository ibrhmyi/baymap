import type { Point } from "./catalog";
import { graceClose } from "./graceClose";
import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB, Vec3 } from "./landmarks3d";
import { along, band, bar, facade, noise, openings, shade, stairs } from "./masonry";
import { MAT_EMISSIVE, MAT_STEEL, MAT_STONE } from "./materials";

/**
 * Grace Cathedral on Nob Hill, French Gothic in reinforced concrete, begun in
 * 1928 and finished in 1964. Known: 329 feet long and 162 feet across the
 * transepts, twin towers of 174 feet, a flèche that reaches 247 feet above the
 * street, a rose window over copies of Ghiberti's gilded doors, and the Great
 * Stairs up from Taylor Street. Outline and heights from OpenStreetMap and the
 * city's survey, whose flat top hides how the aisles, nave roof and chapel
 * differ in height. Guessed: roof pitch, windows, buttresses and the glass.
 */
export const graceCathedral: typeof LANDMARK_BUILDERS = [["Grace Cathedral", cathedral], ...graceClose];

const wall: RGB = [0.52, 0.5, 0.46];
const lead: RGB = [0.25, 0.3, 0.29];
const gold: RGB = [0.62, 0.45, 0.2];
const pane: RGB = [0.09, 0.1, 0.15];
const glow: RGB = [0.72, 0.5, 0.33];

function cathedral(g: GeoBuilder) {
  const f = g.frame(-122.413, 37.7919, 9);
  const glazing = { color: wall, arch: true, lit: 0.5, lamp: glow, glass: pane, deep: 0.5 };
  // The two long sides: aisle windows, nave windows above, buttresses between.
  const sides: [Point, Point][] = [[[-50.4, -12.9], [-10.9, -12.9]], [[-10.9, 16.9], [-39.6, 16.9]]];
  for (const [a, b] of sides) {
    const { wall: w, span } = along(g, f, a, b), n = Math.round(span / 6.9), bay = span / n;
    openings(g, w, [0, span], [-8, 3], { ...glazing, columns: n, rows: 1, wide: 0.2, tall: 0.2, lit: 0 });
    openings(g, w, [0, span], [3, 15], { ...glazing, columns: n * 2, rows: 1, wide: 0.42, tall: 0.78 });
    openings(g, w, [0, span], [15.6, 30.8], { ...glazing, columns: n * 3, rows: 1, wide: 0.5, tall: 0.8 });
    bar(g, w, [0, span], [15, 15.6], 0.95, shade(wall, 1.1));
    bar(g, w, [0, span], [30.8, 31.9], 0.95, shade(wall, 1.12));
    for (let i = 1; i < n; i++) {
      const x = i * bay;
      bar(g, w, [x - 0.8, x + 0.8], [-8, 16.6], 2.6, shade(wall, 1.05));
      bar(g, w, [x - 0.36, x + 0.36], [16.2, 29.6], 1.45, shade(wall, 1.05));
      g.frustum(w, x, -1.0, 0.9, 0.9, 29.7, 0.1, 0.1, 34.2, shade(wall, 1.1), MAT_STONE);
    }
  }
  // Chapel, choir and the hall behind them share one plain wall.
  const west: Point[] = [[-94.7, -17.9], [-91.5, -21.1], [-66.3, -21.1], [-66.3, 23.9], [-83, 23.9], [-83, 31.9], [-94.2, 31.9], [-94.7, 6]];
  facade(g, f, west, [-8, 14], 5.4, 2, { ...glazing, wide: 0.34, tall: 0.6, lit: 0.3 });
  facade(g, f, west, [14, 30.6], 5.4, 1, { ...glazing, wide: 0.44, tall: 0.74 });
  band(g, f, west, 0.35, 30.6, 31.8, shade(wall, 1.12));
  g.flatPoly(f, [[-66, -12.5], [-9, -12.5], [-9, 16.5], [-66, 16.5]], 31.3, shade(wall, 0.62), MAT_STONE);
  // Steep roofs in lead over nave, choir and transepts.
  const [mid, half, eave, ridge] = [1.9, 7.4, 31.5, 36.9];
  for (const s of [-1, 1]) {
    g.panel(f, [-84, mid + s * half, eave], [-9, mid + s * half, eave], [-9, mid, ridge], [-80, mid, ridge], shade(lead, s > 0 ? 1.05 : 0.95), MAT_STONE);
    g.panel(f, [-58.2 + s * 6.4, -21.6, eave], [-58.2 + s * 6.4, 24.6, eave], [-58.2, 24.6, ridge - 0.5], [-58.2, -21.6, ridge - 0.5], shade(lead, s > 0 ? 1 : 0.9), MAT_STONE);
  }
  g.tri(f, [-84, mid - half, eave], [-80, mid, ridge], [-84, mid + half, eave], shade(lead, 0.85), MAT_STONE);
  // The ends of the transepts each have a gable, a rose and three lancets.
  for (const [a, b] of [[[-66, -22.8], [-50.2, -22.8]], [[-50.2, 25.9], [-66, 25.9]]] as [Point, Point][]) {
    const { wall: w, span } = along(g, f, a, b);
    openings(g, w, [0, span], [-8, 2.5], { ...glazing, columns: 3, rows: 1, wide: 0.3, tall: 0.5, lit: 0 });
    openings(g, w, [0, span], [2.5, 15.4], { ...glazing, columns: 5, rows: 1, wide: 0.5, tall: 0.8, lit: 0.8 });
    g.panel(w, [0, -0.5, 15.4], [span, -0.5, 15.4], [span, -0.5, 31.6], [0, -0.5, 31.6], wall, MAT_STONE);
    g.tri(w, [0, -0.5, 31.6], [span, -0.5, 31.6], [span / 2, -0.5, 37], wall, MAT_STONE);
    rose(g, w, span / 2, 23, 4, -0.72);
    for (const x of [0.95, span - 0.95]) {
      bar(g, w, [x - 0.65, x + 0.65], [-8, 30], 1.8, shade(wall, 1.05));
      g.frustum(w, x, -0.95, 1.3, 1.3, 30.1, 0.15, 0.15, 36.6, shade(wall, 1.1), MAT_STONE);
    }
    for (const s of [0, span]) {
      const { wall: side } = along(g, f, s ? b : [a[0], a[1] + (a[1] < 0 ? 9.6 : -9)], s ? [b[0], b[1] + (b[1] < 0 ? 9.6 : -9)] : a);
      g.panel(side, [0, -0.1, -8], [9, -0.1, -8], [9, -0.1, 31.4], [0, -0.1, 31.4], wall, MAT_STONE);
    }
  }

  // The front on the east side, between its two towers.
  for (const [y0, y1, low0, low1] of [[5.6, 14.9, 5.6, 18.1], [-13.4, -3.7, -14.6, -3.7]]) tower(g, f, [y0, y1], [low0, low1]);
  const face = along(g, f, [5.9, -4.1], [5.9, 7.7]), w = face.wall, span = face.span, c = span / 2;
  g.panel(w, [0, 0, 15.5], [span, 0, 15.5], [span, 0, 32], [0, 0, 32], wall, MAT_STONE);
  g.tri(w, [0, 0, 32], [span, 0, 32], [c, 0, 38], wall, MAT_STONE);
  for (const x of [0, span]) g.panel(w, [x, 0, -4], [x, 5, -4], [x, 5, 31.7], [x, 0, 31.7], shade(wall, 0.92), MAT_STONE);
  for (const s of [-1, 1]) g.panel(w, [c, 0, 38], [c, 8, 38], [c + s * (c + 0.3), 8, 31.7], [c + s * (c + 0.3), 0, 31.7], shade(lead, s > 0 ? 1 : 0.9), MAT_STONE);
  rose(g, w, c, 23.6, 4.3, -0.22);
  bar(g, w, [0, span], [16.9, 17.6], 0.6, shade(wall, 1.12));
  // One deep portal in steps, with the gilded doors at the back of it.
  const [spring, foot] = [9.6, 3.2];
  const point = (r: number, t: number): Point => [c + r * Math.cos(t), spring + r * 1.25 * Math.sin(t)];
  for (let k = 0; k < 4; k++) {
    const [r, y] = [4.6 - k * 0.62, 0.45 * k], stone = shade(wall, 1.12 - 0.09 * k);
    const outer = k ? r + 0.62 : 0;
    for (let i = 0; i < 12; i++) {
      const [t, u] = [(Math.PI * i) / 12, (Math.PI * (i + 1)) / 12], [p, q] = [point(r, t), point(r, u)];
      const [m, n] = k ? [point(outer, t), point(outer, u)] : [[p[0], 15.5], [q[0], 15.5]];
      g.panel(w, [p[0], y, p[1]], [q[0], y, q[1]], [n[0], y, n[1]], [m[0], y, m[1]], stone, MAT_STONE);
      g.panel(w, [p[0], y, p[1]], [q[0], y, q[1]], [q[0], y + 0.45, q[1]], [p[0], y + 0.45, p[1]], shade(stone, 0.8), MAT_STONE);
    }
    for (const s of [-1, 1]) {
      const edge = k ? r + 0.62 : c;
      g.panel(w, [c + s * r, y, foot - 3], [c + s * edge, y, foot - 3], [c + s * edge, y, k ? spring : 15.5], [c + s * r, y, k ? spring : 15.5], stone, MAT_STONE);
      g.panel(w, [c + s * r, y, foot - 3], [c + s * r, y + 0.45, foot - 3], [c + s * r, y + 0.45, spring], [c + s * r, y, spring], shade(stone, 0.8), MAT_STONE);
    }
  }
  const inner = 4.6 - 3 * 0.62;
  for (let i = 0; i < 12; i++) {
    const [p, q] = [point(inner, (Math.PI * i) / 12), point(inner, (Math.PI * (i + 1)) / 12)];
    g.tri(w, [c, 1.8, spring], [p[0], 1.8, p[1]], [q[0], 1.8, q[1]], shade(glow, 0.7 + 0.2 * (i % 2)), MAT_EMISSIVE);
  }
  g.panel(w, [c - inner, 1.8, foot - 3], [c + inner, 1.8, foot - 3], [c + inner, 1.8, spring], [c - inner, 1.8, spring], shade(gold, 0.4), MAT_STONE);
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++)
    g.box(w, c + s * 0.95, 1.5, 1.45, 0.16, foot + 0.15 + k * 1.05, foot + 1.05 + k * 1.05, shade(gold, 0.85 + 0.15 * noise(k, s + 2)), MAT_STEEL);

  // The Great Stairs come up from Taylor Street in two flights.
  const up = g.frame(...g.lngLatAt(f, 29.4, 0.2), 99), step = shade(wall, 0.86);
  stairs(g, up, [-12.8, 12.8], [0, 7], [-2.6, 1.1], 18, step, -7);
  g.box(up, 0, 8.6, 25.6, 3.2, -7, 1.1, step, MAT_STONE);
  stairs(g, up, [-10.8, 10.8], [10.2, 16.6], [1.1, 3.2], 14, step, -7);
  g.box(up, 0, 20.6, 21.6, 8, -7, 3.2, step, MAT_STONE);
  for (const s of [-1, 1]) {
    g.box(up, s * 13.5, 5, 1, 10.4, -7, 2, wall, MAT_STONE);
    g.box(up, s * 11.6, 16.9, 1.2, 12.8, -7, 4.2, wall, MAT_STONE);
    for (const y of [0.4, 10.7]) g.cylinder(up, s * (y < 5 ? 13.5 : 11.6), y, 0.28, 0.28, y < 5 ? 2 : 4.2, 0.28, 0.28, y < 5 ? 2.8 : 5, 8, glow, MAT_EMISSIVE);
  }

  // The flèche: lead over steel, in stages, with a cross at the top.
  const [sx, sy] = [-59.2, 1.8], copper: RGB = [0.24, 0.33, 0.3];
  g.cylinder(f, sx, sy, 2.7, 2.7, 36, 2.3, 2.3, 42.5, 8, copper, MAT_STONE, copper, MAT_STONE);
  for (let i = 0; i < 8; i++) {
    const t = (Math.PI * (i + 0.5)) / 4, [px, py] = [sx + 2 * Math.cos(t), sy + 2 * Math.sin(t)];
    g.cylinder(f, px, py, 0.24, 0.24, 42.5, 0.2, 0.2, 48.2, 6, copper, MAT_STONE);
    g.cylinder(f, px, py, 0.42, 0.42, 48.2, 0.02, 0.02, 51.6, 6, shade(copper, 1.15), MAT_STONE);
  }
  g.cylinder(f, sx, sy, 1.1, 1.1, 42.5, 1.1, 1.1, 48.2, 8, shade(glow, 0.5), MAT_EMISSIVE);
  g.cylinder(f, sx, sy, 2.5, 2.5, 48.2, 1.7, 1.7, 49.6, 8, copper, MAT_STONE, copper, MAT_STONE);
  g.cylinder(f, sx, sy, 1.7, 1.7, 49.6, 0.12, 0.12, 74.6, 8, shade(copper, 1.08), MAT_STONE);
  g.box(f, sx, sy, 0.2, 0.2, 74.4, 77, gold, MAT_STEEL);
  g.box(f, sx, sy, 0.2, 1.3, 75.8, 76.05, gold, MAT_STEEL);
}

/** A tower of the front: buttressed corners, lancets and an open belfry. */
function tower(g: GeoBuilder, f: LocalFrame, [y0, y1]: Point, [a0, a1]: Point) {
  const [x0, x1] = [-10, 2.3];
  const base: Point[] = [[x0, a0], [x1, a0], [x1, a1], [x0, a1]], high: Point[] = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  facade(g, f, base, [-6, 14], 6.2, 1, { color: wall, arch: true, wide: 0.36, tall: 0.6, deep: 0.5, lit: 0.4, lamp: glow, glass: pane });
  facade(g, f, base, [14, 31], 3.4, 1, { color: wall, arch: true, wide: 0.5, tall: 0.78, deep: 0.5, lit: 0.3, lamp: glow, glass: pane });
  band(g, f, base, 0.3, 31, 31.8, shade(wall, 1.12));
  facade(g, f, high, [31.8, 37], 2.1, 1, { color: wall, arch: true, wide: 0.55, tall: 0.7, deep: 0.5, lit: 0, glass: shade(wall, 0.4) });
  band(g, f, high, 0.3, 37, 37.7, shade(wall, 1.12));
  facade(g, f, high, [37.7, 53.9], 4.6, 1, { color: wall, arch: true, wide: 0.56, tall: 0.86, deep: 0.5, lit: 0.45, lamp: shade(glow, 0.7), glass: [0.05, 0.05, 0.06] });
  band(g, f, high, 0.35, 53.9, 55.8, shade(wall, 1.12));
  for (const x of [x0, x1]) for (const y of [y0, y1]) {
    g.box(f, x, y, 1.4, 1.4, -6, 38.6, shade(wall, 1.06), MAT_STONE);
    g.box(f, x, y, 1, 1, 38.6, 56.3, shade(wall, 1.08), MAT_STONE);
    g.frustum(f, x, y, 1.3, 1.3, 56.3, 0.1, 0.1, 60, shade(wall, 1.12), MAT_STONE);
  }
}

/** A round window: rings of small panes in stone tracery. */
function rose(g: GeoBuilder, w: LocalFrame, x: number, z: number, r: number, y: number) {
  const at = (a: number, t: number): Vec3 => [x + a * Math.cos(t), y, z + a * Math.sin(t)], turn = Math.PI * 2;
  const hues: RGB[] = [[0.2, 0.3, 0.62], [0.6, 0.2, 0.2], [0.66, 0.46, 0.2], [0.26, 0.36, 0.6]];
  for (const [a, b, n] of [[0.1, 0.24, 8], [0.3, 0.62, 16], [0.68, 0.94, 32]])
    for (let i = 0; i < n; i++) {
      const [t, u] = [((i + 0.12) / n) * turn, ((i + 0.88) / n) * turn];
      g.panel(w, at(r * a, t), at(r * a, u), at(r * b, u), at(r * b, t), shade(hues[(i + n / 8) % 4], 0.7 + 0.35 * noise(i, n)), MAT_EMISSIVE);
    }
  for (let i = 0; i < 24; i++) {
    const [t, u] = [(i / 24) * turn, ((i + 1) / 24) * turn], out = (p: Vec3): Vec3 => [p[0], y - 0.2, p[2]];
    g.panel(w, out(at(r, t)), out(at(r, u)), out(at(r * 1.14, u)), out(at(r * 1.14, t)), shade(wall, 1.15), MAT_STONE);
  }
}
