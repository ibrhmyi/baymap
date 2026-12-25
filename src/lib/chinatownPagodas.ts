import type { Point } from "./catalog";
import { sweep } from "./eaves";
import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB, Vec3 } from "./landmarks3d";
import { along, band, bar, facade, grow, noise, openings, shade } from "./masonry";
import { MAT_EMISSIVE, MAT_STEEL, MAT_STONE } from "./materials";

/**
 * Chinatown's pagoda corners at Grant and California, rebuilt right after the
 * fire of 1906, and the telephone exchange of 1909 on Washington Street, now
 * a bank. Known: the yellow brick of Sing Chong, a pagoda in several tiers on
 * its corner and on Sing Fat's across the street (717 California Street, a
 * listed building that is drawn elsewhere, so only its pagoda is here); the exchange's three tiers,
 * its sweeping green eaves and bold red trim; the outlines (OpenStreetMap)
 * and heights of 16.3 and 8.3 m surveyed. Guessed: the towers' height and
 * tiers, the balconies, the colours but for the brick and the number of windows.
 */
export const chinatownPagodas: typeof LANDMARK_BUILDERS = [
  ["Sing Chong Building", (g) => corner(g, g.frame(...g.lngLatAt(g.frame(-122.4062, 37.7926, 0), 0.4, 2.6), 8.9), [0.47, 0.385, 0.235])],
  ["Sing Fat Pagoda", (g) => {
    const c = g.frame(-122.40601, 37.79232, 8.7);
    g.box(c, 0, 0, 3.6, 3.6, 6, 15.6, [0.4, 0.33, 0.26], MAT_STONE);
    pagoda(g, c, 15, 4);
  }],
  ["Chinese Telephone Exchange", (g) => exchange(g, g.frame(...g.lngLatAt(g.frame(-122.4063, 37.79506, 0), 3.75, -0.6), 188.7))],
];

const jade: RGB = [0.13, 0.225, 0.175];
const red: RGB = [0.42, 0.115, 0.085];
const gold: RGB = [0.56, 0.42, 0.17];
const lamp: RGB = [0.92, 0.65, 0.36];
const pane = { glass: [0.09, 0.1, 0.12] as RGB, lamp };
const box = (x0: number, x1: number, y0: number, y1: number): Point[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

/** A block of shops with a pagoda on its corner; California Street runs at -y, Grant at +x. */
function corner(g: GeoBuilder, f: LocalFrame, brick: RGB) {
  const [w, d] = [12.1, 8.8], ring = box(-w, w, -d, d), [shop, top] = [4.4, 15.2], storey = (top - shop) / 3;
  facade(g, f, ring, [-5, shop], 4.2, 1, { ...pane, color: shade(brick, 0.72), wide: 0.74, tall: 0.34, deep: 0.45, lit: 0.85 });
  facade(g, f, ring, [shop, top], 3.1, 3, { ...pane, color: brick, wide: 0.42, tall: 0.6, deep: 0.35, lit: 0.4 });
  band(g, f, ring, 0.3, shop - 0.35, shop + 0.05, red);
  for (const k of [1, 2]) band(g, f, ring, 0.2, shop + storey * k - 0.12, shop + storey * k + 0.14, shade(brick, 1.2));
  // Only the two street sides carry eaves and balconies.
  const [sw, se, ne] = ring, streets: [Point, Point][] = [[sw, se], [se, ne]];
  streets.forEach(([a, b], i) => {
    const { wall, span } = along(g, f, a, b);
    for (const [z, out, rise] of [[shop + 0.1, 1.4, 0.75], [top + 0.1, 1.5, 1.05]]) eave(g, wall, [0.2, span - 0.2], z, out, rise);
    const n = Math.max(2, Math.round(span / 6.2));
    for (let k = 0; k < n; k++) if ((k + i) % 2 === 0) for (const level of [0, 1]) balcony(g, wall, ((k + 0.5) * span) / n, shop + storey * level + storey + 0.55);
    for (let k = 0; k < Math.round(span / 2.8); k++) {
      const x = ((k + 0.5) * span) / Math.round(span / 2.8);
      g.cylinder(wall, x, -1.3, 0.2, 0.2, shop - 0.75, 0.2, 0.2, shop - 0.25, 8, k % 2 ? [0.85, 0.3, 0.16] : lamp, MAT_EMISSIVE);
    }
  });
  band(g, f, ring, 0.04, top, top + 1.2, shade(brick, 0.95));
  g.deck(f, grow(ring, -0.35), top + 1.35, [0.17, 0.165, 0.16], MAT_STONE);
  g.box(f, -w * 0.4, 0, 4.4, 3.6, top + 1, top + 3.6, shade(brick, 0.72), MAT_STONE);

  // The pagoda stands on its own bay that steps out over the corner.
  const half = 2.6, c = g.frame(...g.lngLatAt(f, w - half + 0.5, half - d - 1.05), (Math.atan2(f.sin, f.cos) * 180) / Math.PI), bay = box(-half, half, -half, half);
  facade(g, c, bay, [shop + 0.3, top + 1.75], 2.6, 3, { ...pane, color: shade(brick, 1.12), wide: 0.5, tall: 0.62, deep: 0.12, lit: 0.7 });
  pagoda(g, c, top + 1.75, 3);
}

/** Tiers of red posts and lit lattice under green roofs, each smaller than the last. */
function pagoda(g: GeoBuilder, c: LocalFrame, z: number, tiers: number) {
  for (let i = 0; i < tiers; i++) {
    const wide = 5.1 - i * 0.85, eaves = wide + 2.5, high = 2.3 - i * 0.12, last = i === tiers - 1;
    band(g, c, box(-wide / 2, wide / 2, -wide / 2, wide / 2), 0.35, z - 0.3, z, red);
    g.prism(c, box(-wide / 2 + 0.36, wide / 2 - 0.36, -wide / 2 + 0.36, wide / 2 - 0.36), z - 0.2, z + high, shade(lamp, 0.42), MAT_EMISSIVE, red, MAT_STONE);
    for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) if (x || y) g.box(c, (x * wide) / 2, (y * wide) / 2, 0.34, 0.34, z - 0.1, z + high, red, MAT_STONE);
    for (let k = 0; k < 4; k++) {
      const t = (k * Math.PI) / 2, e = wide / 2, p = (u: number, v: number, h: number): Vec3 => [u * Math.cos(t) + v * Math.sin(t), u * Math.sin(t) - v * Math.cos(t), h];
      for (const [lo, hi, col] of [[0.05, 0.75, shade(jade, 1.3)], [high - 0.4, high, gold]] as [number, number, RGB][]) g.panel(c, p(-e, e, z + lo), p(e, e, z + lo), p(e, e, z + hi), p(-e, e, z + hi), col, MAT_STONE);
    }
    sweep(g, c, { w: eaves, d: eaves, z: z + high, rise: last ? 1.7 : 0.95, w1: last ? 0.4 : wide - 0.6, d1: last ? 0.4 : wide - 0.6, lift: 0.55, color: jade, under: red, ridge: false });
    z += high + (last ? 1.6 : 0.95);
  }
  g.cylinder(c, 0, 0, 0.3, 0.3, z - 0.1, 0.2, 0.2, z + 0.5, 8, gold, MAT_STEEL);
  g.dome(c, 0, 0, 0.28, 0.28, z + 0.5, 0.45, 4, 10, gold, MAT_STEEL);
  g.cylinder(c, 0, 0, 0.07, 0.07, z + 0.8, 0.02, 0.02, z + 2.1, 6, gold, MAT_STEEL);
}

/** A strip of tiled roof along a wall, turned up at its ends. */
function eave(g: GeoBuilder, wall: LocalFrame, [l, r]: Point, z: number, out: number, rise: number) {
  const n = Math.max(6, Math.round((r - l) / 1.4)), lift = (k: number) => 0.45 * Math.abs((2 * k) / n - 1) ** 6;
  for (let k = 0; k < n; k++) {
    const [a, b] = [k, k + 1].map((i) => l + ((r - l) * i) / n), [p, q] = [z + lift(k), z + lift(k + 1)];
    g.panel(wall, [a, -out, p], [b, -out, q], [b, 0.05, z + rise], [a, 0.05, z + rise], shade(jade, 0.85 + 0.3 * noise(k, z)), MAT_STONE);
    g.panel(wall, [a, -out, p - 0.18], [b, -out, q - 0.18], [b, -out, q], [a, -out, p], gold, MAT_STONE);
    g.panel(wall, [a, -out, p - 0.18], [b, -out, q - 0.18], [b, 0.05, z - 0.2], [a, 0.05, z - 0.2], shade(red, 0.6), MAT_STONE);
  }
}

function balcony(g: GeoBuilder, wall: LocalFrame, x: number, z: number) {
  const [w, out] = [1.75, 1.05];
  bar(g, wall, [x - w, x + w], [z - 0.2, z], out, shade(red, 0.85));
  for (const u of [0.38, 0.86]) {
    g.panel(wall, [x - w, -out, z + u], [x + w, -out, z + u], [x + w, -out, z + u + 0.12], [x - w, -out, z + u + 0.12], jade, MAT_STEEL);
    for (const s of [-w, w]) g.panel(wall, [x + s, -out, z + u], [x + s, 0, z + u], [x + s, 0, z + u + 0.12], [x + s, -out, z + u + 0.12], jade, MAT_STEEL);
  }
  for (let k = 0; k <= 8; k++) { const u = x - w + (k * w) / 4; g.panel(wall, [u - 0.05, -out, z], [u + 0.05, -out, z], [u + 0.05, -out, z + 0.86], [u - 0.05, -out, z + 0.86], jade, MAT_STEEL); }
}

/** The exchange: three roofs, each smaller than the one below. The street is at -y. */
function exchange(g: GeoBuilder, f: LocalFrame) {
  const [w, d] = [3.75, 5.9], cream: RGB = [0.47, 0.43, 0.35];
  g.box(f, 0, 0, w * 2, d * 2, -2.5, 0.35, [0.3, 0.29, 0.275], MAT_STONE);
  // The ground floor stands back behind red columns.
  g.prism(f, box(-w, w, -d + 2, d), 0.35, 3.9, shade(cream, 0.85), MAT_STONE, cream, MAT_STONE);
  const front = along(g, f, [-w, -d + 1.8], [w, -d + 1.8]);
  openings(g, front.wall, [0, front.span], [0.35, 3.7], { ...pane, columns: 3, rows: 1, wide: 0.6, tall: 0.78, deep: 0.6, color: red, lit: 1 });
  for (const x of [-1, -1 / 3, 1 / 3, 1]) {
    g.cylinder(f, x * (w - 0.3), -d + 0.4, 0.21, 0.21, 0.35, 0.19, 0.19, 3.5, 10, red, MAT_STONE);
    g.box(f, x * (w - 0.3), -d + 0.4, 0.55, 0.9, 3.2, 3.55, gold, MAT_STONE);
  }
  g.box(f, 0, -d + 0.4, w * 2, 0.36, 3.5, 3.98, jade, MAT_STONE);
  for (const x of [-1.15, 1.15]) g.cylinder(f, x, -d + 0.55, 0.27, 0.27, 2.5, 0.27, 0.27, 3.15, 10, [0.9, 0.34, 0.18], MAT_EMISSIVE);
  sweep(g, f, { w: w * 2 + 1.5, d: d * 2 + 1.7, z: 3.95, rise: 1.15, w1: w * 2 - 1.5, d1: d * 2 - 2.6, lift: 0.6, color: jade, under: red, ridge: false });
  let z = 5.1;
  for (const [a, b, h, last] of [[w * 2 - 1.7, d * 2 - 3, 1.45, 0], [w * 2 - 3.3, d * 2 - 6, 1.3, 1]]) {
    const ring = box(-a / 2, a / 2, -b / 2, b / 2);
    facade(g, f, ring, [z - 0.45, z + h], 1.3, 1, { ...pane, color: red, wide: 0.6, tall: 0.5, deep: 0.18, lit: 0.85 });
    band(g, f, ring, 0.2, z + h - 0.24, z + h, gold);
    sweep(g, f, { w: a + 2, d: b + 2, z: z + h + 0.05, rise: last ? 1.5 : 0.95, w1: last ? 1 : a - 1.5, d1: last ? b * 0.5 : b - 2.9, lift: 0.6, color: jade, under: red, ridge: !!last });
    z += h + 1;
  }
}
