import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB, Vec3 } from "./landmarks3d";
import { along, band, bar, facade, grow, hipped, openings, shade, stairs } from "./masonry";
import { MAT_EMISSIVE, MAT_STEEL, MAT_STONE, MAT_WATER } from "./materials";
import { tree } from "./planting";

/**
 * Temple Emanu-El on Lake Street, by Arthur Brown Jr., dedicated in 1926.
 * Known: Byzantine Revival, a dome 150 feet high in clay tile, an entrance
 * through a great arch on the dome's axis; the outline, the courtyard and the
 * dome's place and width (OpenStreetMap); 18.3 and 16.5 m surveyed for the
 * roofs. Guessed: how those heights are shared out, the drum, the number of
 * windows, the courtyard's arcade and its fountain.
 */
export const templeEmanuEl: typeof LANDMARK_BUILDERS = [["Temple Emanu-El", temple]];

const stucco: RGB = [0.5, 0.455, 0.375];
const trim = shade(stucco, 1.14);
const tile: RGB = [0.36, 0.205, 0.125];
const pane = { glass: [0.09, 0.1, 0.13] as RGB, lamp: [0.88, 0.62, 0.34] as RGB };
const box = (x0: number, x1: number, y0: number, y1: number): Point[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const wheel = (r: number, n: number, turn = 0): Point[] => Array.from({ length: n }, (_, i) => [r * Math.cos(((i + turn) * 2 * Math.PI) / n), r * Math.sin(((i + turn) * 2 * Math.PI) / n)]);
const [low, cube, spring, crown] = [16.5, 25.4, 31, 43.4];

function temple(g: GeoBuilder) {
  const f = g.frame(...g.lngLatAt(g.frame(-122.4597, 37.7869, 0), -2, 73.8), 3.6);
  sanctuary(g, f);
  dome(g, f);
  court(g, f);
  house(g, f);
}

function sanctuary(g: GeoBuilder, f: LocalFrame) {
  // Low aisles and stairs round the foot of the great square.
  const foot = box(-17.8, 18.2, -18.4, 27.6);
  band(g, f, foot, 0.3, -7, 1.4, shade(stucco, 0.84));
  facade(g, f, grow(foot, -0.02), [1.2, low - 1], 5.2, 1, { ...pane, color: stucco, wide: 0.26, tall: 0.62, deep: 0.5, arch: true, lit: 0.6 });
  band(g, f, foot, 0.22, low - 1, low - 0.4, trim);
  band(g, f, foot, 0.5, low - 0.4, low, shade(trim, 0.95));
  // The square itself: a great arch in every side, with five windows under it.
  const w = 15.2, deep = 1.5, ring = box(-w, w, -w, w), inner = grow(ring, -deep);
  inner.forEach((a, i) => {
    const { wall, span } = along(g, f, a, inner[(i + 1) % 4]), mid = span / 2, r = 9.6, n = 16;
    const [z0, foot0] = [low - 0.2, low - 0.2], at = (k: number, by = r): Point => [mid - by * Math.cos((k * Math.PI) / n), foot0 - 1.6 + by * Math.sin((k * Math.PI) / n)];
    for (const [l, q] of [[-deep, mid - r], [mid + r, span + deep]]) g.panel(wall, [l, -deep, z0], [q, -deep, z0], [q, -deep, cube], [l, -deep, cube], stucco, MAT_STONE);
    for (let k = 0; k < n; k++) {
      const [p, q] = [at(k), at(k + 1)].map(([x, z]): Point => [x, Math.max(z, z0)]);
      g.panel(wall, [p[0], -deep, p[1]], [q[0], -deep, q[1]], [q[0], -deep, cube], [p[0], -deep, cube], stucco, MAT_STONE);
      g.panel(wall, [p[0], -deep, p[1]], [q[0], -deep, q[1]], [q[0], 0, q[1]], [p[0], 0, p[1]], shade(stucco, 0.66), MAT_STONE);
      const [c, d, e, h] = [at(k), at(k + 1), at(k + 1, r + 0.7), at(k, r + 0.7)];
      if (Math.min(c[1], d[1]) > z0) g.panel(wall, [c[0], -deep - 0.2, c[1]], [d[0], -deep - 0.2, d[1]], [e[0], -deep - 0.2, e[1]], [h[0], -deep - 0.2, h[1]], trim, MAT_STONE);
    }
    g.panel(wall, [mid - r, 0, z0], [mid + r, 0, z0], [mid + r, 0, cube - 0.4], [mid - r, 0, cube - 0.4], shade(stucco, 0.8), MAT_STONE);
    for (let k = -2; k <= 2; k++) {
      const [x, top] = [mid + k * 3.1, 21.9 - Math.abs(k) * 1.35];
      bar(g, wall, [x - 1.05, x + 1.05], [low + 0.6, top + 0.3], 0.2, trim);
      g.panel(wall, [x - 0.78, -0.4, low + 0.9], [x + 0.78, -0.4, low + 0.9], [x + 0.78, -0.4, top], [x - 0.78, -0.4, top], shade(pane.lamp, 0.62 + 0.09 * Math.abs(k)), MAT_EMISSIVE);
      g.panel(wall, [x - 0.07, -0.58, low + 0.9], [x + 0.07, -0.58, low + 0.9], [x + 0.07, -0.58, top], [x - 0.07, -0.58, top], shade(stucco, 0.4), MAT_STONE);
    }
  });
  band(g, f, ring, 0.25, cube, cube + 0.6, trim);
  band(g, f, ring, 0.7, cube + 0.6, cube + 1.2, shade(trim, 1.04));
  // Small tiled caps on the four corners step back to the drum.
  for (const x of [-1, 1]) for (const y of [-1, 1]) {
    const c = g.frame(...g.lngLatAt(f, x * 12.4, y * 12.4), 3.6);
    g.prism(c, box(-2.2, 2.2, -2.2, 2.2), cube + 1, cube + 3.2, stucco, MAT_STONE, stucco, MAT_STONE);
    hipped(g, c, [-2.2, 2.2], [-2.2, 2.2], cube + 3.28, 1.3, tile, 0.4);
  }
}

function dome(g: GeoBuilder, f: LocalFrame) {
  facade(g, f, wheel(12.9, 24), [cube + 1, spring - 0.9], 3.3, 1, { ...pane, color: stucco, wide: 0.3, tall: 0.62, deep: 0.5, arch: true, lit: 0.85 });
  band(g, f, wheel(12.9, 48), 0.3, spring - 0.9, spring - 0.4, trim);
  band(g, f, wheel(12.9, 48), 0.65, spring - 0.4, spring, shade(trim, 1.05));
  g.dome(f, 0, 0, 12.9, 12.9, spring, crown - spring, 14, 56, tile, MAT_STONE);
  // Courses of tile show as faint rings.
  for (let k = 1; k < 9; k++) {
    const t = (k * Math.PI) / 20, [r, z] = [(12.9 + 0.17) * Math.cos(t), spring + (crown - spring + 0.17) * Math.sin(t)];
    const [ring, up] = [wheel(r, 56), wheel(r - 0.3 * Math.sin(t), 56)], h = 0.22 * Math.cos(t);
    ring.forEach((a, i) => { const j = (i + 1) % 56; g.panel(f, [...a, z], [...ring[j], z], [...up[j], z + h], [...up[i], z + h], shade(tile, 0.8), MAT_STONE); });
  }
  g.cylinder(f, 0, 0, 1.5, 1.5, crown - 0.4, 1.3, 1.3, crown + 0.5, 16, trim, MAT_STONE, trim, MAT_STONE);
  g.cylinder(f, 0, 0, 0.5, 0.5, crown + 0.5, 0.12, 0.12, 45.7, 10, [0.5, 0.39, 0.18], MAT_STEEL);
}

/** The courtyard, its arcades, and the gate on Lake Street. */
function court(g: GeoBuilder, f: LocalFrame) {
  const arches = { ...pane, rows: 1, wide: 0.66, tall: 0.86, deep: 0.9, arch: true, color: stucco, glass: [0.12, 0.1, 0.08] as RGB };
  // The porch before the sanctuary rises above the arcades.
  g.prism(f, box(-17.6, 17.6, -29.2, -17.2), -8, 12.6, stucco, MAT_STONE, tile, MAT_STONE);
  const face = along(g, f, [-8.5, -29.4], [8.5, -29.4]);
  openings(g, face.wall, [0, face.span], [0.4, 11.4], { ...arches, columns: 3, wide: 0.7, lit: 1, lamp: [0.8, 0.52, 0.27] });
  for (const x of [face.span / 3, (face.span * 2) / 3]) g.cylinder(face.wall, x, -1.25, 0.34, 0.34, 0.4, 0.3, 0.3, 7.4, 12, shade(trim, 1.1), MAT_STONE);
  hipped(g, f, [-17.6, 17.6], [-30.2, -18], 12.08, 2.7, tile, 0.35);
  for (const s of [-1, 1]) {
    const [x0, x1] = s < 0 ? [-17.6, -8.6] : [8.6, 17.6], h = s < 0 ? 9.6 : 9.6;
    const inside = along(g, f, s < 0 ? [-9.5, -50.6] : [9.5, -30.2], s < 0 ? [-9.5, -30.2] : [9.5, -50.6]);
    openings(g, inside.wall, [0, inside.span], [0.4, 5.6], { ...arches, columns: 6, lit: 0.8, lamp: [0.62, 0.41, 0.22] });
    openings(g, inside.wall, [0, inside.span], [5.6, h], { ...pane, columns: 6, rows: 1, wide: 0.34, tall: 0.55, deep: 0.9, color: stucco, lit: 0.5 });
    const out = along(g, f, s < 0 ? [-17.1, -30.2] : [17.1, -50.6], s < 0 ? [-17.1, -50.6] : [17.1, -30.2]);
    g.panel(out.wall, [0, -0.5, -8], [out.span, -0.5, -8], [out.span, -0.5, 0.8], [0, -0.5, 0.8], shade(stucco, 0.86), MAT_STONE);
    openings(g, out.wall, [0, out.span], [0.8, h], { ...pane, columns: 5, rows: 2, wide: 0.32, tall: 0.58, deep: 0.5, color: stucco, lit: 0.4 });
    hipped(g, f, [x0, x1], [-51.4, -28.8], h + 0.08, 2.5, tile, 0.5);
  }
  // The gate house and its arch.
  const gate = box(-17.6, 17.6, -60, -50.6), front = along(g, f, [-17.6, -59.2], [17.6, -59.2]), h = 11.2;
  g.prism(f, box(-17.6, -4.4, -59, -50.6), -9, h, stucco, MAT_STONE, stucco, MAT_STONE);
  g.prism(f, box(4.4, 17.6, -59, -50.6), -9, h, stucco, MAT_STONE, stucco, MAT_STONE);
  for (const [l, r] of [[0, 10.3], [24.9, 35.2]]) openings(g, front.wall, [l, r], [-4, h], { ...pane, columns: 2, rows: 2, wide: 0.3, tall: 0.55, deep: 0.8, color: stucco, lit: 0.5 });
  g.panel(front.wall, [0, -0.8, -9], [35.2, -0.8, -9], [35.2, -0.8, -4], [0, -0.8, -4], shade(stucco, 0.84), MAT_STONE);
  band(g, f, gate, 0.25, h, h + 0.6, trim);
  hipped(g, f, [-17.6, 17.6], [-60, -50.6], h + 0.68, 2.4, tile);
  // A taller block frames the great arch, open to the court behind.
  const [w, r, top, up] = [7.2, 4.4, 15.2, 6.4];
  for (const y of [-61.2, -49.7]) {
    for (const s of [-1, 1]) g.panel(f, [s * r, y, -9], [s * w, y, -9], [s * w, y, top], [s * r, y, top], trim, MAT_STONE);
    for (let k = 0; k < 14; k++) {
      const [a, b] = [k, k + 1].map((n): Point => [-r * Math.cos((n * Math.PI) / 14), up + r * Math.sin((n * Math.PI) / 14)]);
      g.panel(f, [a[0], y, a[1]], [b[0], y, b[1]], [b[0], y, top], [a[0], y, top], trim, MAT_STONE);
      if (y < -60) g.panel(f, [a[0], y, a[1]], [b[0], y, b[1]], [b[0], -49.7, b[1]], [a[0], -49.7, a[1]], shade(stucco, 0.75), MAT_STONE);
    }
  }
  for (const s of [-1, 1]) {
    g.panel(f, [s * w, -61.2, -9], [s * w, -49.7, -9], [s * w, -49.7, top], [s * w, -61.2, top], shade(trim, 0.92), MAT_STONE);
    g.panel(f, [s * (r - 0.2), -61.2, -6], [s * (r - 0.2), -49.7, -6], [s * (r - 0.2), -49.7, up], [s * (r - 0.2), -61.2, up], shade(stucco, 0.75), MAT_STONE);
    g.cylinder(f, s * 3.4, -57, 0.3, 0.3, 4.8, 0.2, 0.2, 5.8, 8, [0.95, 0.72, 0.42], MAT_EMISSIVE);
  }
  hipped(g, f, [-w, w], [-61.2, -49.7], top + 0.08, 2.6, tile, 0.6);
  stairs(g, f, [-4, 4], [-64.5, -57], [-2.2, 0.4], 15, shade(trim, 0.86), -9);
  g.deck(f, box(-4.2, 4.2, -57, -50.6), 0.4, shade(stucco, 0.75), MAT_STONE);

  g.prism(f, box(-9, 9, -51.2, -29.6), -8, 0.2, shade(stucco, 0.8), MAT_STONE, [0.3, 0.27, 0.235], MAT_STONE);
  g.cylinder(f, 0, -40.4, 2.4, 2.4, 0.2, 2.4, 2.4, 0.85, 8, trim, MAT_STONE);
  g.deck(f, wheel(2.1, 8).map(([x, y]): Point => [x, y - 40.4]), 1.05, [0.11, 0.17, 0.19], MAT_WATER);
  g.cylinder(f, 0, -40.4, 0.3, 0.3, 0.85, 0.22, 0.22, 1.9, 8, trim, MAT_STONE);
  g.cylinder(f, 0, -40.4, 0.25, 0.25, 1.9, 1, 1, 2.2, 12, trim, MAT_STONE, [0.11, 0.17, 0.19], MAT_WATER);
  [[-6, -46], [6, -46], [-6, -34.6], [6, -34.6]].forEach((p, i) => tree(g, f, p as Point, i, 0.5, 0.2, 1));
}

/** The Temple House with its classrooms, west of the court. */
function house(g: GeoBuilder, f: LocalFrame) {
  const ring = box(-54.6, -18.4, -60, -33.4), h = 15.4;
  band(g, f, ring, 0.25, -9, -1.2, shade(stucco, 0.84));
  facade(g, f, ring, [-1.4, h], 4.4, 4, { ...pane, color: shade(stucco, 0.98), wide: 0.4, tall: 0.55, deep: 0.4, lit: 0.35 });
  band(g, f, ring, 0.3, h, h + 0.6, trim);
  hipped(g, f, [-54.6, -18.4], [-60, -33.4], h + 0.68, 2.2, tile, 0.6, 5);
  // Its roof is flat in the middle.
  g.deck(f, box(-50, -23, -55.4, -38), h + 3.35, [0.19, 0.18, 0.17], MAT_STONE);
  const peak: Vec3 = [-36.5, -46.7, h + 3.3];
  g.box(f, peak[0], peak[1], 7, 5, peak[2], peak[2] + 2, shade(stucco, 0.8), MAT_STONE);
}
