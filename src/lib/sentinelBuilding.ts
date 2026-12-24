import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, RGB } from "./landmarks3d";
import { along, band, bar, facade, grow, shade } from "./masonry";
import { MAT_STEEL, MAT_STONE } from "./materials";

/**
 * The Sentinel Building of 1907, by Salfield and Kohlberg: a copper-green
 * flatiron where Columbus Avenue meets Kearny Street, with oriels and a domed
 * corner turret. Known: those, the outline and the height of 29 m. Guessed:
 * pale walls, the number of oriels, windows, mouldings and the dome's size.
 */
export const sentinelBuilding: typeof LANDMARK_BUILDERS = [["Sentinel Building", sentinel]];

const pale: RGB = [0.5, 0.475, 0.42];
const copper: RGB = [0.215, 0.33, 0.275];
const patina: RGB = [0.29, 0.42, 0.35];

function sentinel(g: GeoBuilder) {
  const f = g.frame(-122.40494, 37.79637, 45);
  const ring: Point[] = [[13.8, 7.3], [12.18, 28.6], [8, 29.7], [-0.5, 17.5]];
  const turret: Point[] = Array.from({ length: 12 }, (_, i) => [9.9 + 2.75 * Math.cos((i * Math.PI) / 6), 28.4 + 2.75 * Math.sin((i * Math.PI) / 6)]);
  const window = { wide: 0.46, tall: 0.62, lit: 0.35, deep: 0.3 };

  // Shops behind dark frames, six floors above them, then the copper cornice.
  for (const outline of [ring, turret]) {
    facade(g, f, outline, [outline === ring ? -2.5 : -3.1, 5], outline === ring ? 3 : 1.4, 1, { color: copper, wide: 0.72, tall: 0.46, lit: 0.85, deep: 0.3 });
    band(g, f, outline, 0.3, 5, outline === ring ? 5.6 : 5.85, patina);
  }
  g.prism(f, ring, 5.4, 6.18, pale, MAT_STONE, pale, MAT_STONE);
  facade(g, f, ring, [6.18, 25.58], 1.9, 6, { ...window, color: pale });
  g.prism(f, ring, 25.58, 26.4, pale, MAT_STONE, pale, MAT_STONE);
  g.prism(f, turret, 5.4, 6.6, copper, MAT_STONE, copper, MAT_STONE);
  g.prism(f, turret, 26, 27, copper, MAT_STONE, copper, MAT_STONE);
  facade(g, f, turret, [6.6, 26], 1.4, 6, { ...window, color: copper, wide: 0.6 });
  for (const i of [0, 2]) {
    const { wall, span } = along(g, f, ring[i], ring[i + 1]), n = i ? 3 : 4, step = (span - 2.8) / n;
    for (let k = 0; k < n; k++) {
      const x = (i ? 2.8 : 0) + (k + 0.5) * step;
      const oriel: Point[] = [[x - 1.6, 0.8], [x - 0.95, -0.95], [x + 0.95, -0.95], [x + 1.6, 0.8]];
      facade(g, wall, oriel, [6.4, 25.8], 1.5, 6, { ...window, color: copper, wide: 0.66 });
      for (let floor = 0; floor <= 6; floor++) {
        const z = 6.18 + (floor * 19.4) / 6;
        g.prism(wall, grow(oriel, 0.24), z, z + 0.35, patina, MAT_STONE, patina, MAT_STONE);
      }
      g.frustum(wall, x, -0.15, 1.2, 0.6, 5.3, 2.5, 1.7, 6.35, copper, MAT_STONE);
    }
    for (let k = 0; k <= span / 1.1; k++) {
      const at = 0.4 + k * 1.1;
      if (at < span - 0.3) bar(g, wall, [at - 0.17, at + 0.17], [26.6, 27.45], 0.8, patina);
    }
  }
  band(g, f, ring, 1.15, 27.25, 28, copper);
  g.prism(f, grow(ring, 0.25), 26.4, 29.5, copper, MAT_STONE, [0.29, 0.285, 0.27], MAT_STONE);

  // The turret rises clear of the roof under its dome.
  const [cx, cy] = [9.9, 28.4];
  g.cylinder(f, cx, cy, 3.6, 3.6, 26.9, 3.6, 3.6, 27.7, 24, patina, MAT_STONE, patina, MAT_STONE);
  facade(g, f, turret, [27.7, 30.9], 1.4, 1, { ...window, color: copper, wide: 0.6, lit: 1 });
  g.cylinder(f, cx, cy, 3.25, 3.25, 30.9, 3.35, 3.35, 31.4, 24, patina, MAT_STONE, patina, MAT_STONE);
  for (let k = 0; k < 6; k++) {
    const [a, b] = [k, k + 1].map((n) => (n / 6) * Math.PI * 0.47), at = (t: number) => [2.85 * Math.cos(t), 31.4 + 3 * Math.sin(t)];
    const [[r0, z0], [r1, z1]] = [at(a), at(b)];
    g.cylinder(f, cx, cy, r0, r0, z0, r1, r1, z1, 20, shade(copper, 1.05 + 0.04 * k), MAT_STONE);
  }
  g.cylinder(f, cx, cy, 0.42, 0.42, 34.2, 0.36, 0.36, 35, 10, patina, MAT_STONE, patina, MAT_STONE);
  g.cylinder(f, cx, cy, 0.3, 0.3, 35, 0.03, 0.03, 37.6, 8, [0.55, 0.52, 0.42], MAT_STEEL);
}
