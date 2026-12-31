import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, RGB } from "./landmarks3d";
import { band, bar, grow, shade } from "./masonry";
import { MAT_STEEL, MAT_STONE } from "./materials";
import { blank, edge, storeys } from "./mitred";

/**
 * The San Christina Building, 1000 Market Street, Miller & Colmesnil, 1913: a
 * wedge of four storeys between Market Street and Golden Gate Avenue. The
 * city's case file 2019-000539 describes and shows it: steel in pale terra
 * cotta, a round bay at the point, shops and offices behind altered fronts,
 * two storeys of wooden windows in three parts, a sheet metal cornice on
 * brackets that turns the corners at the party walls, a fire escape on Golden
 * Gate Avenue. Outline from OpenStreetMap, height from the city's survey.
 * Guesses: the shades, the number of bays, the shop fronts, the huts on the
 * roof.
 * https://sfplanning.s3.amazonaws.com/commissions/hpcpackets/2019-000539PTA_1000%20Market.pdf
 */
export const sanChristina: typeof LANDMARK_BUILDERS = [["San Christina Building", wedge]];

const pale: RGB = [0.62, 0.575, 0.55], plum: RGB = [0.27, 0.195, 0.16], sash: RGB = [0.12, 0.1, 0.09], putty: RGB = [0.42, 0.375, 0.35];
/** The round bay at the point: a circle a little outside the two fronts. */
const ROUND = 6;
const point: Point[] = Array.from({ length: ROUND + 1 }, (_, i) => {
  const t = ((-54.6 + (144.6 * i) / ROUND) * Math.PI) / 180;
  return [-37 + Math.cos(t) * 2.35, 13.05 + Math.sin(t) * 2.35];
});
const ring: Point[] = [[-71, -13.4], ...point, [-80.1, 15.4], [-79.7, -1.5]];

function wedge(g: GeoBuilder) {
  const f = g.frame(-122.4103, 37.7821, 9.5), MARKET = 0, GATE = ROUND + 1, n = ring.length;
  band(g, f, ring, 0.45, -2.5, 0.35, shade(plum, 0.6));
  for (let i = 0; i < n; i++) {
    const long = i === MARKET || i === GATE;
    if (i > GATE) {
      blank(g, f, ring, i, [0.3, 14.6], shade(pale, 0.86));
      continue;
    }
    const bay = long ? 4.2 : 3;
    storeys(g, f, ring, i, [0.3, 3.7], bay, 1, { wide: long ? 0.86 : 0.7, tall: 0.82, deep: 0.3, color: i === GATE ? putty : shade(putty, 0.8), lit: i === GATE ? 0.15 : 0.55 });
    storeys(g, f, ring, i, [3.7, 6.7], bay, 1, { wide: long ? 0.9 : 0.7, tall: 0.72, deep: 0.3, color: putty, lit: 0.25 });
    storeys(g, f, ring, i, [6.7, 13.1], bay, 2, { wide: long ? 0.56 : 0.6, tall: 0.6, deep: 0.35, color: pale, lit: 0.25 });
    blank(g, f, ring, i, [13.1, 14.3], pale);
    const { wall, ends } = edge(g, f, ring, i), [l, r] = ends(0.35);
    if (!long) continue;
    // Each window in three parts, with a transom, over a sunk panel.
    const count = Math.round((r - l) / bay), step = (r - l) / count, w = step * 0.28;
    for (let k = 0; k < count; k++) for (const z of [6.7, 9.9]) {
      const x = l + (k + 0.5) * step, sill = z + 3.2 * 0.22, head = sill + 3.2 * 0.6;
      for (const at of [-w * 0.42, w * 0.42]) bar(g, wall, [x + at - 0.06, x + at + 0.06], [sill, head], 0.12, sash);
      bar(g, wall, [x - w, x + w], [head - 0.6, head - 0.48], 0.14, sash);
      bar(g, wall, [x - w - 0.12, x + w + 0.12], [sill - 0.16, sill], 0.52, shade(pale, 1.08));
      if (z > 7) for (const at of [-0.5, 0.5]) bar(g, wall, [x + at * w - 0.42 * w, x + at * w + 0.42 * w], [sill - 0.62, sill - 0.26], 0.41, shade(pale, 0.86));
    }
  }
  const strip = (out: number, z0: number, z1: number, color: RGB, mat = MAT_STONE) => {
    // Along the fronts, and a short way back along the party walls.
    const far = grow(ring, out), near = grow(ring, -0.5), back = (a: Point, b: Point, by: number): Point => {
      const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
      return [a[0] + ((b[0] - a[0]) * by) / long, a[1] + ((b[1] - a[1]) * by) / long];
    };
    const [m, q] = [GATE + 1, n - 1];
    g.prism(f, [...far.slice(0, m + 1), back(far[m], far[q], 2.6), back(near[m], near[q], 2.1), ...near.slice(0, m + 1).reverse(), back(near[0], near[q], 2.1), back(far[0], far[q], 2.6)], z0, z1, color, mat, color, mat);
  };
  strip(0.5, 3.6, 4, plum);
  strip(0.62, 6.45, 6.8, shade(pale, 0.9));
  // The cornice: a dentil course, brackets, a deep soffit and small crests.
  strip(0.55, 13.6, 13.9, shade(plum, 1.2));
  strip(1.55, 14.5, 14.85, shade(plum, 1.3), MAT_STEEL);
  strip(1.72, 14.85, 15.15, shade(plum, 1.4), MAT_STEEL);
  band(g, f, ring, 0.35, 14.3, 14.55, shade(pale, 0.55));
  for (let i = 0; i <= GATE; i++) {
    const { wall, span } = edge(g, f, ring, i), long = i === MARKET || i === GATE, count = long ? Math.round(span / 1.05) : 1;
    for (let k = 0; k < count; k++) {
      const x = ((k + 0.5) * span) / count;
      bar(g, wall, [x - 0.17, x + 0.17], [13.9, 14.5], 1.35, shade(plum, 1.3), MAT_STONE, -0.3);
      if (!(k % 2)) g.box(wall, x, -1.55, 0.34, 0.26, 15.15, 15.5, shade(plum, 1.55), MAT_STEEL);
    }
  }
  fireEscape(g, f);
  // A parapet at the party walls, vents and huts.
  for (const [x, y, w, d, top] of [[-70, 6, 6, 5, 16.8], [-60, 9.5, 4, 4, 16.4], [-52, 7.5, 3, 2.4, 15.7], [-65, -1, 2.4, 2.4, 15.6]])
    g.box(f, x, y, w, d, 14.5, top, shade(pale, 0.75), MAT_STONE, shade(pale, 0.5), MAT_STONE);
}

function fireEscape(g: GeoBuilder, f: ReturnType<GeoBuilder["frame"]>) {
  const { wall, span } = edge(g, f, ring, ROUND + 1), rust: RGB = [0.27, 0.17, 0.14];
  for (const u of [span * 0.36, span * 0.86]) {
    for (const z of [7, 10.2]) {
      g.box(wall, u, -0.95, 3.6, 1.1, z, z + 0.12, rust, MAT_STEEL);
      for (const h of [0.55, 0.98]) bar(g, wall, [u - 1.8, u + 1.8], [z + h, z + h + 0.09], 1.5, rust, MAT_STEEL, -1.42);
      for (let k = 0; k <= 6; k++) g.box(wall, u - 1.75 + k * 0.583, -1.46, 0.09, 0.09, z + 0.12, z + 0.98, rust, MAT_STEEL);
    }
    for (const y of [-0.75, -1.2]) g.panel(wall, [u - 1.2, y, 7.12], [u - 0.95, y, 7.12], [u + 1.2, y, 10.2], [u + 0.95, y, 10.2], rust, MAT_STEEL);
    for (let k = 1; k < 10; k++) g.box(wall, u - 1.08 + (k / 10) * 2.15, -0.975, 0.24, 0.45, 7.12 + k * 0.308, 7.18 + k * 0.308, rust, MAT_STEEL);
    // The drop ladder, drawn up.
    for (const x of [-0.25, 0.25]) g.box(wall, u + x, -1.46, 0.08, 0.08, 4.9, 7, rust, MAT_STEEL);
  }
}
