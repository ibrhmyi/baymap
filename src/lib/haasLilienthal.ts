import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB, Vec3 } from "./landmarks3d";
import { along, band, bar, facade, hipped, noise, openings, shade, stairs } from "./masonry";
import { MAT_EMISSIVE, MAT_STEEL, MAT_STONE } from "./materials";
import { tree } from "./planting";

/**
 * The Haas-Lilienthal House on Franklin Street, by Peter R. Schmidt, 1886.
 * Known: Queen Anne in redwood, two storeys on a high basement under a large
 * attic with gables, a round tower with a pointed roof on the southeast
 * corner, greyish green paint, marble steps, an iron fence between granite
 * pillars, and living quarters over a garage added in 1928; the outline
 * (OpenStreetMap) and 14 m surveyed. Guessed: that the porch fills the
 * outline's northeast step, the tower's height, the windows and the trees.
 */
export const haasLilienthal: typeof LANDMARK_BUILDERS = [["Haas-Lilienthal House", house]];

const wood: RGB = [0.33, 0.36, 0.325];
const trim: RGB = [0.5, 0.52, 0.47];
const scale: RGB = [0.27, 0.305, 0.275];
const slate: RGB = [0.165, 0.17, 0.18];
const marble: RGB = [0.52, 0.51, 0.49];
const pane = { glass: [0.09, 0.105, 0.13] as RGB, lamp: [0.9, 0.66, 0.38] as RGB };
const box = (x0: number, x1: number, y0: number, y1: number): Point[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const [first, second, eaves] = [1.4, 5.2, 8.8];

function house(g: GeoBuilder) {
  const f = g.frame(-122.424922, 37.793327, 9.6), turn = (Math.atan2(f.sin, f.cos) * 180) / Math.PI;
  const storeys = (ring: Point[], up = 0.18, from = first) => {
    if (from === first) {
      band(g, f, ring, 0.2, -4, first - 0.15 + up, shade(wood, 0.72));
      facade(g, f, ring, [first - 0.2, second], 2.7, 1, { ...pane, color: wood, wide: 0.4, tall: 0.62, deep: 0.3, lit: 0.55 });
    }
    facade(g, f, ring, [second, eaves], 2.7, 1, { ...pane, color: wood, wide: 0.4, tall: 0.6, deep: 0.3, lit: 0.45 });
    band(g, f, ring, 0.2, second - 0.15 + up, second + 0.15 + up, trim);
    band(g, f, ring, 0.25, eaves - 0.58 + up, eaves - 0.32 + up, trim);
  };
  const place = (x: number, y: number, by: number) => g.frame(...g.lngLatAt(f, x, y), turn + by);
  storeys(box(-14.4, 13.6, -5.2, 5.5), 0);
  gable(g, place(13.6, 0.15, 0), 28, 5.35, eaves, 4.6, true);
  // Bays to the garden and to the north, each under a gable of its own.
  storeys(box(-4.5, 2, -7.8, -4.2));
  gable(g, place(-1.25, -7.8, -90), 7.6, 3.25, eaves, 3.7);
  storeys(box(3, 9.2, 4.6, 7));
  gable(g, place(6.1, 7, 90), 6.6, 3.1, eaves, 3.5);

  // The porch, with a room and a gable over it.
  const [px, y0, y1] = [15.8, 0.35, 4.9], mid = (y0 + y1) / 2;
  storeys(box(11.8, px, y0, y1), 0.18, second);
  gable(g, place(px, mid, 0), 9, (y1 - y0) / 2, eaves, 3.1);
  g.prism(f, box(13, px, y0, y1), -4, first, shade(wood, 0.72), MAT_STONE, marble, MAT_STONE);
  g.deck(f, box(13.8, px, y0, y1), second - 0.2, shade(trim, 0.7), MAT_STONE);
  for (const y of [y0 + 0.25, y1 - 0.25]) {
    g.box(f, px - 0.3, y, 0.46, 0.46, first, first + 0.95, trim, MAT_STONE);
    g.cylinder(f, px - 0.3, y, 0.15, 0.15, first + 0.95, 0.13, 0.13, second - 1.15, 10, trim, MAT_STONE);
  }
  const front = along(g, f, [px - 0.16, y0], [px - 0.16, y1]);
  openings(g, front.wall, [0, front.span], [second - 1.25, second - 0.15], { ...pane, columns: 1, rows: 1, wide: 0.8, tall: 0.02, deep: 0.1, color: trim, lit: 0 });
  const door = along(g, f, [13.75, y0 + 0.6], [13.75, y1 - 0.6]).wall;
  bar(g, door, [0.9, 2.7], [first - 0.5, first + 2.9], 0.2, shade(trim, 0.8));
  g.panel(door, [1.1, -0.38, first + 0.1], [2.5, -0.38, first + 0.1], [2.5, -0.38, first + 2.7], [1.1, -0.38, first + 2.7], shade(pane.lamp, 0.8), MAT_EMISSIVE);
  stairs(g, place(px + 3.4, mid, 90), [-1.5, 1.5], [0, 3.4], [-1.7, first], 10, marble, -3.5);
  for (const y of [mid - 1.85, mid + 1.85]) g.box(f, px + 1, y, 2.8, 0.3, -3, first - 0.3, shade(marble, 0.9), MAT_STONE);

  tower(g, place(11.9, -3.6, 0));
  for (const [x, y] of [[-7.5, 2.4], [4.5, -2.6], [-12.4, -2.5]]) {
    g.box(f, x, y, 0.95, 1.5, 9, 14.6, [0.3, 0.19, 0.155], MAT_STONE);
    g.box(f, x, y, 1.3, 1.85, 14.6, 14.95, [0.36, 0.235, 0.19], MAT_STONE);
  }

  // The rooms over the garage of 1928, behind the garden.
  const rear = box(-21.8, -8.4, -15.7, -4.3);
  facade(g, f, rear, [-1, 7], 3.1, 2, { ...pane, color: shade(wood, 0.94), wide: 0.4, tall: 0.5, deep: 0.3, lit: 0.4 });
  band(g, f, rear, 0.25, 6.6, 7, trim);
  hipped(g, f, [-21.8, -8.4], [-15.7, -4.3], 7.08, 2.1, slate, 0.5);

  // The fence on Franklin Street, open at the steps.
  for (const [a, b] of [[-16, mid - 2.1], [mid + 2.1, 7.4]]) {
    const n = Math.round((b - a) / 3.4), x = px + 3.9;
    for (let i = 0; i <= n; i++) g.box(f, x, a + ((b - a) * i) / n, 0.5, 0.5, -3.4, -0.35, shade(marble, 0.78), MAT_STONE);
    for (const z of [-1.45, -0.7]) g.panel(f, [x, a, z], [x, b, z], [x, b, z + 0.08], [x, a, z + 0.08], [0.1, 0.105, 0.1], MAT_STEEL);
    for (let y = a + 0.4; y < b; y += 0.28) g.panel(f, [x, y, -2.2], [x, y + 0.05, -2.2], [x, y + 0.05, -0.55], [x, y, -0.55], [0.1, 0.105, 0.1], MAT_STEEL);
  }
  [[-3.5, -13, 0.8], [4, -12.4, 0.5], [11.5, -13.2, -0.2], [15.5, -10.5, -0.8]].forEach(([x, y, z], i) => tree(g, f, [x, y], i, 0.55, z, 1));
}

/** A roof whose gable end looks along x, `long` deep, with fish-scale shingles. */
function gable(g: GeoBuilder, f: LocalFrame, long: number, half: number, z: number, rise: number, both = false) {
  const o = 0.45, low = z - (rise * o) / half, top = z + rise;
  for (const s of [-1, 1]) {
    const edge = s * (half + o);
    g.panel(f, [o, edge, low], [o, 0, top], [-long, 0, top], [-long, edge, low], shade(slate, 1 + s * 0.05), MAT_STONE);
    g.panel(f, [-long, edge, low - 0.22], [o, edge, low - 0.22], [o, edge, low], [-long, edge, low], trim, MAT_STONE);
    // The carved board along the slope.
    g.panel(f, [o, edge, low - 0.3], [o, 0, top - 0.42], [o, 0, top], [o, edge, low], trim, MAT_STONE);
  }
  const across = (h: number) => half * (1 - (h - z) / rise), rows = Math.round(rise / 0.42);
  for (const x of both ? [0, -long + 0.4] : [0]) for (let i = 0; i < rows; i++) {
    const [a, b] = [i, i + 1].map((k) => z + ((rise - 0.02) * k) / rows), [u, v] = [Math.max(0, across(a)), Math.max(0, across(b))];
    g.panel(f, [x, -u, a], [x, u, a], [x, v, b], [x, -v, b], shade(scale, i % 2 ? 0.92 : 1.12), MAT_STONE);
  }
  // Windows in a frame under the point.
  const wide = Math.min(1.5, half * 0.36), [z0, z1] = [z + 0.5, z + rise * 0.55], n = wide > 1.3 ? 3 : 2;
  g.box(f, 0, 0, 0.5, wide * 2 + 0.4, z0 - 0.2, z1 + 0.25, trim, MAT_STONE);
  for (let i = 0; i < n; i++) {
    const [a, b] = [i, i + 1].map((k) => -wide + (2 * wide * k) / n), lit = noise(i + long, half) < 0.5;
    g.panel(f, [0.42, a + 0.1, z0], [0.42, b - 0.1, z0], [0.42, b - 0.1, z1], [0.42, a + 0.1, z1], lit ? shade(pane.lamp, 0.8) : pane.glass, lit ? MAT_EMISSIVE : MAT_STONE);
  }
}

/** The corner tower: three rounds of windows and a tall pointed roof. */
function tower(g: GeoBuilder, f: LocalFrame) {
  const wheel = (r: number, n = 12): Point[] => Array.from({ length: n }, (_, i): Point => [r * Math.cos(((i + 0.5) * 2 * Math.PI) / n), r * Math.sin(((i + 0.5) * 2 * Math.PI) / n)]);
  const r = 2.75, top = 12.3;
  band(g, f, wheel(r), 0.2, -4, first - 0.33, shade(wood, 0.72));
  for (const [a, b, c, tall] of [[first - 0.2, second, wood, 0.62], [second, eaves, wood, 0.6], [eaves, top, scale, 0.46]] as [number, number, RGB, number][])
    facade(g, f, wheel(r), [a, b], 1.4, 1, { ...pane, color: c, wide: 0.5, tall, deep: 0.2, lit: 0.6 });
  for (const z of [second, eaves]) band(g, f, wheel(r), 0.22, z - 0.4, z - 0.05, trim);
  band(g, f, wheel(r), 0.3, top - 0.5, top - 0.1, trim);
  const cone = (r0: number, z0: number, r1: number, z1: number, color: RGB) => g.cylinder(f, 0, 0, r0, r0, z0, r1, r1, z1, 24, color, MAT_STONE);
  g.deck(f, wheel(r + 0.55, 24), top + 0.1, shade(trim, 0.6), MAT_STONE);
  cone(r + 0.6, top + 0.1, r + 0.6, top + 0.35, trim);
  for (let i = 0; i < 8; i++) {
    const at = (k: number): [number, number] => [(r + 0.6) * (1 - k / 8) ** 1.12 + 0.05, top + 0.35 + (5.6 * k) / 8];
    const [p, q] = [at(i), at(i + 1)];
    cone(p[0], p[1], q[0], q[1], shade(slate, i % 2 ? 1.12 : 0.95));
  }
  const tip: Vec3 = [0, 0, top + 5.9];
  g.cylinder(f, 0, 0, 0.09, 0.09, tip[2] - 0.2, 0.03, 0.03, tip[2] + 1.3, 6, [0.36, 0.33, 0.26], MAT_STEEL);
  g.dome(f, 0, 0, 0.2, 0.2, tip[2] + 0.1, 0.3, 3, 8, [0.36, 0.33, 0.26], MAT_STEEL);
}
