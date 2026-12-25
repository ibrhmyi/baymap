import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, RGB } from "./landmarks3d";
import { along, band, bar, facade, grow, hipped, openings, shade } from "./masonry";
import { MAT_EMISSIVE, MAT_STONE } from "./materials";

/**
 * The Beach Chalet on the Great Highway, by Willis Polk, 1925. Known: two
 * storeys in the Spanish Colonial Revival, pale walls under a hipped red tile
 * roof, 12 m to the ridge of which the roof is 5 m, the outline and the lower
 * glass-fronted hall behind (OpenStreetMap and the survey). Guessed: the
 * loggia's columns, the number of windows, and the chimneys.
 */
export const beachChalet: typeof LANDMARK_BUILDERS = [["Beach Chalet", chalet]];

const wall: RGB = [0.54, 0.515, 0.46];
const trim = shade(wall, 1.12);
const tile: RGB = [0.27, 0.165, 0.135];
const pane = { glass: [0.1, 0.115, 0.13] as RGB, lamp: [0.88, 0.64, 0.38] as RGB };
const box = (x0: number, x1: number, y0: number, y1: number): Point[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

function chalet(g: GeoBuilder) {
  const f = g.frame(...g.lngLatAt(g.frame(-122.5104, 37.7695, 5.4), 16, -5.3), 5.4);
  const [w, d, mid, eaves] = [9.1, 16.5, 3.6, 6.9], ring = box(-w, w, -d, d);
  band(g, f, ring, 0.2, -2, 0.5, shade(wall, 0.8));
  // The upper storey: tall windows over the ocean on every side.
  facade(g, f, ring, [mid, eaves], 3.66, 1, { ...pane, color: wall, wide: 0.58, tall: 0.72, deep: 0.4, lit: 0.75 });
  // The street front is an open loggia between two solid ends.
  const sides: [Point, Point][] = [[[-w + 0.4, -d + 0.4], [w - 0.4, -d + 0.4]], [[w - 0.4, -d + 0.4], [w - 0.4, d - 0.4]], [[w - 0.4, d - 0.4], [-w + 0.4, d - 0.4]]];
  for (const [a, b] of sides) {
    const s = along(g, f, a, b);
    openings(g, s.wall, [-0.4, s.span + 0.4], [0.3, mid], { ...pane, columns: Math.round(s.span / 3.66), rows: 1, wide: 0.42, tall: 0.6, deep: 0.4, arch: true, color: wall, lit: 0.5 });
  }
  const back = along(g, f, [-w + 2.6, d], [-w + 2.6, -d]), n = 9, bay = (d * 2) / n;
  openings(g, back.wall, [0, back.span], [0.3, mid - 0.3], { ...pane, columns: n, rows: 1, wide: 0.6, tall: 0.6, deep: 0.3, color: shade(wall, 0.9), lit: 0.9 });
  g.prism(f, box(-w, -w + 3.4, -d + 1.05, d - 1.05), -2, 0.7, shade(wall, 0.8), MAT_STONE, [0.33, 0.24, 0.2], MAT_STONE);
  g.deck(f, box(-w + 0.1, -w + 2.6, -d, d), mid - 0.3, shade(wall, 0.6), MAT_STONE);
  const street = along(g, f, [-w, d], [-w, -d]).wall;
  bar(g, street, [0, d * 2], [mid - 0.55, mid + 0.02], 0.02, wall, MAT_STONE, 0);
  g.panel(street, [0, 0.5, mid - 0.55], [d * 2, 0.5, mid - 0.55], [d * 2, 0.5, mid], [0, 0.5, mid], shade(wall, 0.8), MAT_STONE);
  for (let i = 0; i <= n; i++) {
    const x = i * bay;
    if (i < 1 || i > n - 1) { g.box(street, i ? x - 0.55 : 0.55, 0.55, 0.6, 0.6, -0.2, mid - 0.1, wall, MAT_STONE); continue; }
    g.box(street, x, 0.45, 0.72, 0.72, 0.7, 0.95, trim, MAT_STONE);
    g.cylinder(street, x, 0.45, 0.28, 0.28, 0.95, 0.24, 0.24, mid - 0.85, 12, trim, MAT_STONE);
    g.box(street, x, 0.45, 0.7, 0.7, mid - 0.85, mid - 0.5, trim, MAT_STONE);
  }
  for (let i = 0; i < n; i++) g.cylinder(street, (i + 0.5) * bay, 1.3, 0.16, 0.16, 2.35, 0.22, 0.22, 2.85, 6, [0.92, 0.7, 0.42], MAT_EMISSIVE);
  band(g, f, ring, 0.2, mid + 0.02, mid + 0.32, trim);
  band(g, f, ring, 0.3, eaves - 0.25, eaves, trim);
  hipped(g, f, [-w, w], [-d, d], eaves + 0.08, 4.9, tile, 0.9);
  for (const y of [-7.5, 7.5]) {
    g.box(f, 2.8, y, 1.1, 1.5, 9, 12.5, wall, MAT_STONE);
    g.box(f, 2.8, y, 1.4, 1.8, 12.5, 12.8, tile, MAT_STONE);
  }

  // The low hall behind, open to the park through glass.
  for (const [hall, low, top] of [[box(w + 1.6, 22.4, -12.5, 15.4), 3.5, 4.1], [box(20.8, 27.2, -11.2, 11.1), 3.3, 3.8]] as [Point[], number, number][]) {
    const foot = low - 4.1;
    facade(g, f, hall, [foot, low], 3.2, 1, { ...pane, color: shade(wall, 0.92), wide: 0.72, tall: 0.72, deep: 0.35, lit: 0.6 });
    band(g, f, hall, 0.05, -2, foot, shade(wall, 0.75));
    g.prism(f, grow(hall, 0.35), low, top, trim, MAT_STONE, shade(wall, 0.62), MAT_STONE);
  }
  g.box(f, w + 0.785, 0, 1.97, 4.1, -2, 3.7, shade(wall, 0.9), MAT_STONE);
  g.cylinder(f, 13.9, -9.5, 1.3, 1.3, -2, 1.15, 1.15, 6, 16, wall, MAT_STONE, shade(wall, 0.4), MAT_STONE);
}
