import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB } from "./landmarks3d";
import { along, band, bar, facade, grow, openings, shade } from "./masonry";
import { MAT_EMISSIVE, MAT_STEEL, MAT_STONE } from "./materials";

/**
 * The Hibernia Bank at 1 Jones Street, by Albert Pissis, 1892, extended in
 * 1908. Known: the outline with its round corner (OpenStreetMap), walls
 * surveyed at 14.2 m, granite, the domed rotunda that holds the entrance, the
 * giant colonnade, and a glass dome over the banking hall. Guessed: the number
 * of columns, the arched windows between them, the profile and copper of the
 * corner dome, and the shape of the skylight from outside.
 */
export const hiberniaBank: typeof LANDMARK_BUILDERS = [["Hibernia Bank", bank]];

const granite: RGB = [0.46, 0.45, 0.42];
const copper: RGB = [0.215, 0.27, 0.25];
const roof: RGB = [0.17, 0.17, 0.17];
// Where the columns stand, where they end, the cornice and the parapet.
const [foot, head, cornice, top] = [1.7, 10.5, 12.7, 14.2];
const pane = { glass: [0.09, 0.1, 0.115] as RGB, lamp: [0.86, 0.62, 0.36] as RGB, deep: 0.7, color: granite };
const box = (x0: number, x1: number, y0: number, y1: number): Point[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const wheel = (x: number, y: number, r: number, n: number, turn = 0): Point[] =>
  Array.from({ length: n }, (_, i) => [x + r * Math.cos(((i + turn) * 2 * Math.PI) / n), y + r * Math.sin(((i + turn) * 2 * Math.PI) / n)]);
const [cx, cy] = [7.3, -7.2];

function bank(g: GeoBuilder) {
  const f = g.frame(-122.41235, 37.78132, 9.2);
  // The hall wraps round the corner that the rotunda fills.
  const ring: Point[] = [[-24.6, -11.4], [2.4, -11.4], [2.4, -2.3], [11.6, -2.3], [11.6, 27.4], [-24.6, 27.4]];
  band(g, f, ring, 1.25, -3, foot, shade(granite, 0.82));
  const inner = grow(ring, -0.7);
  inner.forEach((a, i) => {
    const { wall, span } = along(g, f, a, inner[(i + 1) % inner.length]);
    if (i === 0 || i === 3) front(g, wall, span, i === 0 ? 7 : 8, [-0.7, span + 0.7]);
    else g.panel(wall, [-0.7, -0.7, 1.4], [span + 0.7, -0.7, 1.4], [span + 0.7, -0.7, head + 0.2], [-0.7, -0.7, head + 0.2], shade(granite, 0.9), MAT_STONE);
  });
  crown(g, f, ring, 1.2);
  g.deck(f, grow(ring, -0.5), top - 0.9, roof, MAT_STONE);
  skylight(g, f);
  rotunda(g, f);
}

/** Entablature, cornice and a parapet that stands clear of the roof. */
function crown(g: GeoBuilder, f: LocalFrame, ring: Point[], out: number) {
  band(g, f, ring, out - 0.05, head, head + 1.05, shade(granite, 0.96));
  band(g, f, ring, out - 0.3, head + 1.05, cornice - 0.3, granite);
  band(g, f, ring, out + 0.55, cornice - 0.55, cornice, shade(granite, 1.08));
  const outer = grow(ring, 0.1), inner = grow(ring, -0.5);
  outer.forEach((a, i) => {
    const j = (i + 1) % ring.length, [b, c, d] = [outer[j], inner[j], inner[i]];
    g.panel(f, [...a, cornice], [...b, cornice], [...b, top], [...a, top], granite, MAT_STONE);
    g.panel(f, [...d, cornice], [...c, cornice], [...c, top], [...d, top], shade(granite, 0.8), MAT_STONE);
    g.panel(f, [...a, top], [...b, top], [...c, top], [...d, top], shade(granite, 1.1), MAT_STONE);
  });
}

function column(g: GeoBuilder, f: LocalFrame, x: number, y: number, r = 0.46) {
  const white = shade(granite, 1.12);
  g.box(f, x, y, r * 2.1, r * 2.1, foot - 0.1, foot + 0.35, granite, MAT_STONE);
  g.cylinder(f, x, y, r * 1.12, r * 1.12, foot + 0.35, r, r, foot + 0.65, 14, white, MAT_STONE);
  g.cylinder(f, x, y, r, r, foot + 0.65, r * 0.84, r * 0.84, head - 1.05, 14, white, MAT_STONE);
  g.cylinder(f, x, y, r * 0.86, r * 0.86, head - 1.05, r * 1.4, r * 1.4, head - 0.2, 12, granite, MAT_STONE);
  g.box(f, x, y, r * 2.8, r * 2.8, head - 0.2, head + 0.1, white, MAT_STONE);
}

/** A colonnade before tall arched windows, with a small square one above each. */
function front(g: GeoBuilder, wall: LocalFrame, span: number, columns: number, ends: Point) {
  openings(g, wall, ends, [foot - 0.2, 8.2], { ...pane, columns, rows: 1, wide: 0.52, tall: 0.84, arch: true, lit: 0.62 });
  openings(g, wall, ends, [8.2, head + 0.4], { ...pane, columns, rows: 1, wide: 0.4, tall: 0.5, lit: 0.35 });
  const bay = (ends[1] - ends[0]) / columns;
  for (let i = 1; i < columns; i++) column(g, wall, ends[0] + i * bay, -1);
  for (let i = 0; i < columns; i++) {
    const mid = ends[0] + (i + 0.5) * bay;
    bar(g, wall, [mid - 0.22, mid + 0.22], [7.15, 7.95], 0.28, shade(granite, 1.1), MAT_STONE, -0.7);
    // Bronze bars divide the glass.
    for (const x of [mid - bay * 0.09, mid + bay * 0.09]) g.panel(wall, [x - 0.06, -0.2, foot + 0.4], [x + 0.06, -0.2, foot + 0.4], [x + 0.06, -0.2, 6.5], [x - 0.06, -0.2, 6.5], [0.16, 0.14, 0.11], MAT_STEEL);
    g.panel(wall, [mid - bay * 0.26, -0.2, 5.3], [mid + bay * 0.26, -0.2, 5.3], [mid + bay * 0.26, -0.2, 5.5], [mid - bay * 0.26, -0.2, 5.5], [0.16, 0.14, 0.11], MAT_STEEL);
  }
  for (const x of [ends[0] + 0.72, ends[1] - 0.72]) {
    bar(g, wall, [x - 0.48, x + 0.48], [foot - 0.25, head - 0.8], 0.45, granite, MAT_STONE, -0.7);
    bar(g, wall, [x - 0.65, x + 0.65], [head - 0.55, head + 0.1], 0.65, shade(granite, 1.08), MAT_STONE, -0.7);
  }
}

/** The round entrance: arches between columns, a drum of windows, a ribbed dome and a lantern. */
function rotunda(g: GeoBuilder, f: LocalFrame) {
  const n = 12, turn = 0.5;
  // Round steps spill on to the corner.
  for (let k = 0; k < 6; k++) g.prism(f, wheel(cx, cy, 5.5 + k * 0.38, 36), -3, foot - 0.22 - k * 0.26, shade(granite, 0.8 + (k % 2) * 0.05), MAT_STONE, shade(granite, 0.95), MAT_STONE);
  facade(g, f, wheel(cx, cy, 4.45, n, turn), [foot - 0.2, head + 0.4], 2.3, 1, { ...pane, wide: 0.56, tall: 0.8, deep: 0.5, arch: true, lit: 1 });
  for (const [x, y] of wheel(cx, cy, 4.95, n, turn)) column(g, g.frame(...g.lngLatAt(f, x, y), 9.2 + (Math.atan2(y - cy, x - cx) * 180) / Math.PI), 0, 0, 0.36);
  const round = (r: number) => wheel(cx, cy, r, 36);
  g.prism(f, round(5.65), head + 0.02, head + 0.85, shade(granite, 0.96), MAT_STONE, granite, MAT_STONE);
  g.prism(f, round(5.2), head + 0.85, cornice - 0.55, granite, MAT_STONE, granite, MAT_STONE);
  g.prism(f, round(6.15), cornice - 0.55, cornice + 0.2, shade(granite, 1.08), MAT_STONE, shade(granite, 1.08), MAT_STONE);
  g.prism(f, round(5.2), cornice + 0.1, 14.6, granite, MAT_STONE, shade(granite, 1.05), MAT_STONE);
  facade(g, f, wheel(cx, cy, 4.7, n, turn), [14.5, 17], 2.4, 1, { ...pane, wide: 0.4, tall: 0.62, deep: 0.35, lit: 0.8 });
  for (const [x, y] of wheel(cx, cy, 4.72, n, turn)) g.box(g.frame(...g.lngLatAt(f, x, y), 9.2 + (Math.atan2(y - cy, x - cx) * 180) / Math.PI), 0, 0, 0.5, 0.62, 14.5, 17.1, shade(granite, 1.08), MAT_STONE);
  g.prism(f, round(5.35), 17, 17.6, shade(granite, 1.08), MAT_STONE, shade(granite, 1.05), MAT_STONE);
  g.cylinder(f, cx, cy, 4.75, 4.75, 17.6, 4.6, 4.6, 18.1, 36, copper, MAT_STEEL, shade(copper, 0.9), MAT_STEEL);
  g.dome(f, cx, cy, 4.35, 4.35, 18.1, 3.9, 8, 36, copper, MAT_STEEL);
  // Ribs run up over the copper.
  for (let k = 0; k < n; k++) {
    const t = ((k + turn) * 2 * Math.PI) / n;
    const at = (step: number, side: number): [number, number, number] => {
      const e = 0.03 + (step / 8) * 1.3, r = 4.5 * Math.cos(e);
      return [cx + r * Math.cos(t) - side * Math.sin(t), cy + r * Math.sin(t) + side * Math.cos(t), 18.12 + 4.05 * Math.sin(e)];
    };
    for (let s = 0; s < 8; s++) g.panel(f, at(s, -0.13), at(s, 0.13), at(s + 1, 0.1), at(s + 1, -0.1), shade(copper, 1.3), MAT_STEEL);
  }
  g.cylinder(f, cx, cy, 1.15, 1.15, 21.7, 1.05, 1.05, 22.2, 16, shade(copper, 1.15), MAT_STEEL, copper, MAT_STEEL);
  g.cylinder(f, cx, cy, 0.62, 0.62, 22.2, 0.62, 0.62, 23.3, 10, [0.7, 0.5, 0.29], MAT_EMISSIVE);
  for (const [x, y] of wheel(cx, cy, 0.86, 8)) g.cylinder(f, x, y, 0.09, 0.09, 22.2, 0.09, 0.09, 23.3, 6, shade(copper, 1.2), MAT_STEEL);
  g.dome(f, cx, cy, 1.08, 1.08, 23.3, 0.9, 5, 16, copper, MAT_STEEL);
  g.cylinder(f, cx, cy, 0.07, 0.07, 24.1, 0.02, 0.02, 25.6, 6, shade(copper, 1.3), MAT_STEEL);
}

/** The glass over the banking hall, glowing faintly between its bars. */
function skylight(g: GeoBuilder, f: LocalFrame) {
  const [x0, x1, y0, y1, low, high] = [-19, 5, 4, 20, top - 0.4, top + 2.4];
  g.prism(f, box(x0 - 0.5, x1 + 0.5, y0 - 0.5, y1 + 0.5), top - 1.2, low, shade(granite, 0.75), MAT_STONE, shade(granite, 0.7), MAT_STONE);
  const base = box(x0, x1, y0, y1), ridge = box(x0 + 7, x1 - 7, y0 + 7, y1 - 7), glass: RGB = [0.3, 0.235, 0.15], dark: RGB = [0.14, 0.14, 0.14];
  base.forEach((a, i) => {
    const j = (i + 1) % 4, [b, c, d] = [base[j], ridge[j], ridge[i]];
    g.panel(f, [...a, low + 0.2], [...b, low + 0.2], [...c, high], [...d, high], glass, MAT_EMISSIVE);
    // Bars run square to the edge and stop at the hip or the ridge.
    const { wall, span } = along(g, f, a, b), count = Math.round(span / 2);
    for (let k = 1; k < count; k++) {
      const x = (k * span) / count, reach = Math.min(x, span - x, 7), z = low + 0.38 + ((high - low - 0.2) * reach) / 7;
      g.panel(wall, [x - 0.08, 0, low + 0.38], [x + 0.08, 0, low + 0.38], [x + 0.08, reach, z], [x - 0.08, reach, z], dark, MAT_STEEL);
    }
  });
  g.box(f, (x0 + x1) / 2, (y0 + y1) / 2, x1 - x0 - 13.4, y1 - y0 - 13.4, high - 0.1, high + 0.35, dark, MAT_STEEL);
  // A lift house and two fans at the back.
  g.box(f, -20.5, 24, 4, 4, top - 1, top + 2.2, shade(granite, 0.7), MAT_STONE, roof, MAT_STONE);
  for (const x of [-10, -4]) g.box(f, x, 24.2, 2.6, 1.8, top - 1, top + 0.7, shade(granite, 0.55), MAT_STEEL);
}
