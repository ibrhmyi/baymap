import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, RGB } from "./landmarks3d";
import { along, band, bar, facade, grow, openings, shade } from "./masonry";
import { MAT_EMISSIVE, MAT_STEEL, MAT_STONE, MAT_TERRACOTTA } from "./materials";

/**
 * The two hotels at California and Mason. The Fairmont (James and Merritt Reid,
 * repaired after the fire by Julia Morgan, opened in 1907) is Beaux-Arts, with
 * a tower of 29 floors from 1962. The InterContinental Mark Hopkins (Weeks and
 * Day, 1926) has 19 floors, part French château and part Spanish, and since
 * 1939 the glass walls of the Top of the Mark. Outlines and heights from
 * OpenStreetMap and the city's survey. Guessed: bays, mouldings, the colour of
 * walls, the Fairmont's columns and the tower's lift.
 */
export const nobHill: typeof LANDMARK_BUILDERS = [["Fairmont San Francisco", fairmont], ["Fairmont Tower", tower], ["InterContinental Mark Hopkins", hopkins]];

const cream: RGB = [0.56, 0.53, 0.46];
const brick: RGB = [0.45, 0.33, 0.25];
const terracotta: RGB = [0.58, 0.52, 0.43];
const gravel: RGB = [0.31, 0.3, 0.285];
const PLACE = [-122.4103, 37.792, 9] as const;

function fairmont(g: GeoBuilder) {
  const f = g.frame(...PLACE);
  const ring = grow([
    [-24.4, 2.4], [-6.5, 2.4], [-6.5, 4], [24.5, 4], [24.5, 2.3], [43.6, 2.3], [43.9, 63.4], [41, 63.4], [41, 69.8], [43, 71.6], [43, 89.6], [24.5, 89.6], [24.5, 87.7],
    [-5.9, 87.7], [-5.9, 88.8], [-24.3, 88.8], [-24.3, 53.5], [-30.3, 53.5], [-30.3, 36.4], [-24.7, 36.4], [-24.7, 20.7], [-24.4, 20.7],
  ], 0.7);
  facade(g, f, ring, [-9, 4.4], 4.3, 3, { color: shade(cream, 0.8), wide: 0.3, tall: 0.42, lit: 0.2 });
  band(g, f, ring, 0.3, 4.4, 5, shade(cream, 0.9));
  facade(g, f, ring, [5, 11.6], 4.3, 1, { color: shade(cream, 0.94), arch: true, wide: 0.48, tall: 0.8, lit: 0.45 });
  band(g, f, ring, 0.4, 11.6, 12.3, shade(cream, 1.1));
  facade(g, f, ring, [12.3, 27.4], 4.3, 4, { color: cream, wide: 0.36, tall: 0.58, lit: 0.22 });
  band(g, f, ring, 0.35, 27.4, 28, shade(cream, 1.08));
  facade(g, f, ring, [28, 32.4], 4.3, 1, { color: cream, wide: 0.42, tall: 0.6, lit: 0.22 });
  band(g, f, ring, 1.7, 32.4, 33.5, shade(cream, 1.14));
  g.prism(f, grow(ring, 0.2), 33.5, 35.8, cream, MAT_STONE, gravel, MAT_STONE);
  g.box(f, 9.5, 45, 24, 40, 35.8, 36.4, shade(cream, 0.6), MAT_STONE, shade(cream, 0.5), MAT_STONE);
  // Columns two floors tall carry the porch on Mason Street, under a row of flags.
  const x = -33.2, y0 = 34.6, y1 = 55.4, n = 7;
  g.box(f, x + 0.9, 45, 3.8, y1 - y0, 0, 5.45, shade(cream, 0.9), MAT_STONE);
  for (let i = 0; i < n; i++) {
    const y = y0 + 1.2 + (i * (y1 - y0 - 2.4)) / (n - 1);
    g.cylinder(f, x, y, 0.62, 0.62, 5.45, 0.52, 0.52, 14.1, 12, shade(cream, 1.16), MAT_STONE);
    g.box(f, x, y, 1.5, 1.5, 14.1, 14.6, shade(cream, 1.12), MAT_STONE);
    if (i % 2) continue;
    g.strutLngLat([...g.lngLatAt(f, x - 0.4, y), 16.9], [...g.lngLatAt(f, x - 2.4, y), 21.3], 0.115, [0.6, 0.6, 0.6], MAT_STEEL);
    g.panel(f, [x - 1.5, y, 19.4], [x - 2.4, y, 21.3], [x - 2.4, y + 1.9, 20.6], [x - 1.5, y + 1.9, 18.7], [[0.42, 0.12, 0.12], [0.5, 0.5, 0.48], [0.13, 0.19, 0.34]][(i / 2) % 3] as RGB, MAT_STONE);
  }
  g.box(f, x + 0.6, 45, 3.6, y1 - y0 + 0.4, 14.6, 16.7, shade(cream, 1.08), MAT_STONE);
  g.flatPoly(f, [[x - 0.2, y0 + 1], [x + 1.7, y0 + 1], [x + 1.7, y1 - 1], [x - 0.2, y1 - 1]], 14.4, [0.84, 0.66, 0.42], MAT_EMISSIVE);
}

function tower(g: GeoBuilder) {
  const f = g.frame(...PLACE), pale: RGB = [0.47, 0.46, 0.43];
  const ring = grow([[46.3, 88.1], [48.4, 69.1], [56.3, 69.1], [56.3, 65.4], [70.7, 65.8], [74.3, 88.4]], 0.5), rows = 28;
  ring.forEach((a, i) => {
    const { wall, span } = along(g, f, a, ring[(i + 1) % ring.length]);
    if (span < 7) {
      g.panel(wall, [0, 0, -8], [span, 0, -8], [span, 0, 108.4], [0, 0, 108.4], pale, MAT_STONE);
      return;
    }
    openings(g, wall, [0, span], [-8, 104.4], { columns: Math.round(span / 3.7), rows, wide: 0.62, tall: 0.56, deep: 0.25, color: pale, lit: 0.18 });
    openings(g, wall, [0, span], [104.4, 108.4], { columns: Math.round(span / 3.7), rows: 1, wide: 0.86, tall: 0.8, deep: 0.25, color: pale, lit: 0.6 });
  });
  g.prism(f, grow(ring, 0.7), 108.4, 109.4, shade(pale, 1.15), MAT_STONE, gravel, MAT_STONE);
  g.box(f, 60, 78, 14, 9, 109.4, 112, shade(pale, 0.7), MAT_STONE, shade(pale, 0.55), MAT_STONE);
  // The glass lift that climbs the outside of the east wall.
  const { wall, span } = along(g, f, ring[4], ring[5]);
  bar(g, wall, [span / 2 - 1.7, span / 2 + 1.7], [-8, 110.6], 1.5, shade(pale, 0.72));
  g.box(wall, span / 2, -2, 2.8, 1.4, 61, 64.4, [0.84, 0.66, 0.42], MAT_EMISSIVE, pale, MAT_STONE);
}

function hopkins(g: GeoBuilder) {
  const f = g.frame(...PLACE);
  // Two wings and a lower back lean on a tower that faces the corner.
  const wings: Point[][] = [
    [[-33.7, -78.8], [-13.8, -78.9], [-13.6, -63.4], [-16.4, -63], [-28, -52], [-28, -49.4], [-33.7, -49.4]],
    [[2.2, -46.9], [19.5, -46.9], [19.4, -27.3], [-11.8, -27.1], [-11.9, -33], [-9, -33.3], [2.2, -44.4]],
  ];
  const back: Point[] = [[-13.4, -79.4], [26, -79.4], [26, -45.7], [-1.5, -45.7], [-13.4, -59]];
  const tall = grow([[-28.4, -52.2], [-16.6, -63.6], [-14, -63.6], [2.6, -46.6], [2.7, -44.3], [-9.1, -32.9], [-11.5, -32.7], [-28.3, -49.9]], 0.75);
  const style = { color: brick, mat: MAT_TERRACOTTA, wide: 0.34, tall: 0.52, deep: 0.28, lit: 0.2 };
  // The base fills the whole corner, with the way in at the cut-off side.
  const base = grow([
    [-32.8, -89.7], [25.9, -89.7], [25.9, -27.2], [16.7, -26.4], [-12.9, -26.4], [-12.9, -32.5], [-16, -35.6], [-18.1, -33.6], [-27, -42.5], [-25.1, -44.6], [-28.5, -48.2], [-34.1, -48.2], [-34.1, -79.2],
  ], 0.5);
  facade(g, f, base, [-13, 6.2], 4.2, 4, { ...style, color: shade(terracotta, 0.85), mat: MAT_STONE });
  band(g, f, base, 0.3, 6.2, 6.9, shade(terracotta, 1.05));
  facade(g, f, base, [6.9, 20], 4.2, 3, { ...style, color: terracotta, mat: MAT_STONE, tall: 0.62 });
  g.prism(f, grow(base, 0.35), 20, 21.2, shade(terracotta, 1.1), MAT_STONE, gravel, MAT_STONE);
  for (const ring of wings) {
    facade(g, f, ring, [19, 64.2], 3.9, 13, style);
    band(g, f, ring, 0.7, 64.2, 65.2, shade(terracotta, 1.12));
    g.prism(f, grow(ring, 0.15), 65.2, 68.5, terracotta, MAT_STONE, gravel, MAT_STONE);
    // Small pinnacles along the edge of the roof.
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length], long = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (long > 12) for (const t of [0.04, 0.35, 0.65, 0.96])
        g.frustum(f, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 1, 1, 68.5, 0.12, 0.12, 71.7, terracotta, MAT_STONE);
    });
  }
  facade(g, f, back, [20, 22.6], 3.9, 1, style);
  g.prism(f, grow(back, 0.4), 22.6, 23.55, terracotta, MAT_STONE, gravel, MAT_STONE);
  facade(g, f, tall, [19, 86.4], 3.9, 20, style);
  band(g, f, tall, 0.6, 86.4, 87.4, shade(terracotta, 1.12));
  // The Top of the Mark: glass all round, always lit.
  facade(g, f, tall, [87.4, 93], 2.9, 1, { color: terracotta, wide: 0.82, tall: 0.78, deep: 0.28, lit: 0.85, lamp: [0.9, 0.7, 0.44] });
  g.prism(f, grow(tall, 0.8), 93, 95.2, shade(terracotta, 1.1), MAT_STONE, gravel, MAT_STONE);
  const [cx, cy] = [-12.8, -48.2], turned = g.frame(...g.lngLatAt(f, cx, cy), PLACE[2] + 45);
  g.box(turned, 0, 0, 15, 10, 95.2, 98.6, terracotta, MAT_STONE);
  g.frustum(turned, 0, 0, 16.2, 11.2, 98.6, 8, 3, 103, [0.27, 0.33, 0.31], MAT_STONE);
  g.cylinder(turned, 0, 0, 0.14, 0.14, 103, 0.06, 0.06, 113.6, 6, [0.6, 0.6, 0.6], MAT_STEEL);
  g.panel(turned, [0.1, 0, 110.2], [4.2, 0.6, 110], [4.2, 0.6, 112.6], [0.1, 0, 113], [0.4, 0.13, 0.13], MAT_STONE);
}
