import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, RGB, Vec3 } from "./landmarks3d";
import { along, band, bar, facade, grow, shade, stairs } from "./masonry";
import { MAT_STONE } from "./materials";

/**
 * The Old Mint at Fifth and Mission, Alfred B. Mullett, finished in 1874: one
 * of the few buildings here that the fire of 1906 left standing. Known: Greek
 * Revival in a sober Doric order, a portico with a pediment between projecting
 * wings, upper floors of blue-grey sandstone from Newcastle Island over a
 * granite basement, a closed court in the middle and a roof 52.5 feet up.
 * Guessed: six columns, the number of windows, the steps and the roof's slopes.
 */
export const oldMint: typeof LANDMARK_BUILDERS = [["The Old Mint", mint]];

const sandstone: RGB = [0.5, 0.48, 0.44];
const granite: RGB = [0.42, 0.42, 0.42];
const lead: RGB = [0.3, 0.32, 0.33];

const outline: Point[] = [
  [-35.4, -52.1], [-21.9, -52.1], [-21.9, -48.5], [2.6, -48.5], [2.6, -52.1], [16.4, -52.1], [16.4, -38.5], [12.8, -38.5], [12.8, -27.9], [19.9, -27.9],
  [19.9, -7.3], [12.9, -7.3], [12.9, 3.3], [16.6, 3.3], [16.6, 16.9], [2.9, 16.9], [2.9, 13.4], [-21.6, 13.4], [-21.6, 16.9], [-35.3, 16.9],
  [-35.3, -7.4], [-38.8, -7.4], [-38.8, -28.1], [-35.3, -28.1],
];

function mint(g: GeoBuilder) {
  const f = g.frame(-122.4073, 37.7829, 45);
  const ring = grow(outline, 0.75);
  facade(g, f, ring, [0.6, 4], 3.5, 1, { color: granite, wide: 0.36, tall: 0.5, lit: 0.12 });
  band(g, f, ring, 0.25, -1.5, 0.6, shade(granite, 0.85));
  band(g, f, ring, 0.25, 4, 4.5, granite);
  facade(g, f, ring, [4.5, 13.4], 3.5, 2, { color: sandstone, wide: 0.42, tall: 0.62, lit: 0.22 });
  // Flat pilasters carry a plain frieze and a deep cornice.
  ring.forEach((a, i) => {
    const { wall, span } = along(g, f, a, ring[(i + 1) % ring.length]), n = Math.round(span / 3.5);
    if (n > 1) for (let k = 0; k <= n; k += 1) {
      const x = Math.min(span - 0.56, Math.max(0.56, (k * span) / n));
      bar(g, wall, [x - 0.34, x + 0.34], [4.66, 13.2], 0.22, shade(sandstone, 1.08));
    }
  });
  band(g, f, ring, 0.3, 13.4, 14.7, shade(sandstone, 1.05));
  band(g, f, ring, 1, 14.7, 15.25, shade(sandstone, 1.12));
  band(g, f, ring, 0.1, 15.25, 16.5, sandstone);
  // Four low roofs in lead round the court, which lies in shadow.
  const [x0, x1, y0, y1] = [-32, 13, -48, 12.6], [i0, i1, k0, k1] = [-18.5, -4, -28, -8];
  const eave: Vec3[] = [[x0, y0, 16.55], [x1, y0, 16.55], [x1, y1, 16.55], [x0, y1, 16.55]];
  const ridge: Vec3[] = [[(x0 + i0) / 2, (y0 + k0) / 2, 18.4], [(x1 + i1) / 2, (y0 + k0) / 2, 18.4], [(x1 + i1) / 2, (y1 + k1) / 2, 18.4], [(x0 + i0) / 2, (y1 + k1) / 2, 18.4]];
  const court: Vec3[] = [[i0, k0, 16.8], [i1, k0, 16.8], [i1, k1, 16.8], [i0, k1, 16.8]];
  for (let i = 0; i < 4; i++) {
    const n = (i + 1) % 4;
    g.panel(f, eave[i], eave[n], ridge[n], ridge[i], shade(lead, 0.95 + 0.05 * i), MAT_STONE);
    g.panel(f, ridge[i], ridge[n], court[n], court[i], shade(lead, 0.8), MAT_STONE);
  }
  g.panel(f, court[0], court[1], court[2], court[3], [0.05, 0.055, 0.06], MAT_STONE);

  // The portico on Fifth Street: a wall, six columns and a pediment.
  const [front, mid, half] = [20.65, -17.6, 11.1];
  g.box(f, front + 2.05, mid, 3.2, half * 2, -1.5, 4.4, granite, MAT_STONE, shade(granite, 1.1), MAT_STONE);
  for (let i = 0; i < 6; i++) {
    const y = mid + (i - 2.5) * 3.9, x = front + 2.1;
    g.cylinder(f, x, y, 0.86, 0.86, 4.4, 0.82, 0.82, 7, 16, shade(sandstone, 1.18), MAT_STONE);
    g.cylinder(f, x, y, 0.82, 0.82, 7, 0.66, 0.66, 12.7, 16, shade(sandstone, 1.18), MAT_STONE);
    g.cylinder(f, x, y, 0.66, 0.66, 12.7, 0.98, 0.98, 13.1, 16, shade(sandstone, 1.2), MAT_STONE);
    g.box(f, x, y, 2, 2, 13.1, 13.45, shade(sandstone, 1.2), MAT_STONE);
  }
  g.box(f, front + 2, mid, 2.9, half * 2 + 0.6, 13.45, 15.45, shade(sandstone, 1.12), MAT_STONE);
  g.box(f, front + 1.95, mid, 4.2, half * 2 + 1.9, 15.45, 15.95, shade(sandstone, 1.2), MAT_STONE);
  const [near, far, peak] = [front + 3.9, 8, 20];
  for (const s of [-1, 1]) {
    const edge = mid + s * (half + 0.95);
    g.panel(f, [near, edge, 15.95], [near, mid, peak], [far, mid, peak], [far, edge, 15.95], shade(lead, s > 0 ? 1.1 : 0.95), MAT_STONE);
    g.panel(f, [near + 0.15, edge, 15.95], [near + 0.15, mid, peak], [near + 0.15, mid, peak - 0.75], [near + 0.15, edge - s * 2.1, 15.95], shade(sandstone, 1.2), MAT_STONE);
  }
  g.tri(f, [near - 0.35, mid - half - 0.9, 15.95], [near - 0.35, mid + half + 0.9, 15.95], [near - 0.35, mid, peak - 0.1], shade(sandstone, 0.9), MAT_STONE);
  g.tri(f, [far, mid - half - 0.9, 15.95], [far, mid + half + 0.9, 15.95], [far, mid, peak - 0.1], sandstone, MAT_STONE);
  const up = g.frame(...g.lngLatAt(f, front + 3.65, mid), 135);
  stairs(g, up, [-7.4, 7.4], [-6.4, 0], [-0.6, 4.35], 16, shade(granite, 1.1), -1.5);
  for (const s of [-1, 1]) g.box(up, s * 8.45, -2.6, 1.7, 5.6, -1.5, 4.7, granite, MAT_STONE);
}
