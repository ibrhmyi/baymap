import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, RGB } from "./landmarks3d";
import { along, bar, facade, grow, noise, openings, shade } from "./masonry";
import { MAT_EMISSIVE, MAT_STEEL, MAT_STONE } from "./materials";

/**
 * The Palace Hotel of 1909, by Trowbridge and Livingston: nine floors in a
 * Renaissance manner over Market and New Montgomery. Known: outline, light
 * court and the measured height of 37 m. Guessed: buff walls, bays, arches,
 * mouldings, balustrade, the canopy on New Montgomery Street and the flags.
 */
export const palaceHotel: typeof LANDMARK_BUILDERS = [["Palace Hotel", palace]];

const buff: RGB = [0.47, 0.41, 0.335];
const trim: RGB = [0.54, 0.49, 0.42];
const gravel: RGB = [0.3, 0.29, 0.275];

function palace(g: GeoBuilder) {
  const f = g.frame(-122.4019, 37.788, 45);
  const ring = grow([[-45, -53.8], [36.3, -53.8], [36.3, 51.4], [-45, 51.4]], 0.45);
  const court: Point[] = [[-27.2, 28.7], [18, 28.7], [18, 37.4], [-27.2, 37.4]];
  const lamp: RGB = [0.88, 0.67, 0.42];
  // Shops, then tall arched windows that take in two floors.
  frame(g, f, ring, grow(ring, -0.6), -3, 1, shade(trim, 0.8));
  facade(g, f, ring, [1, 5.6], 5.4, 1, { color: shade(trim, 0.92), wide: 0.66, tall: 0.78, lit: 0.8, lamp, deep: 0.4 });
  frame(g, f, grow(ring, 0.35), grow(ring, -0.6), 5.6, 6.3, trim);
  facade(g, f, ring, [6.3, 12.6], 5.4, 1, { color: shade(trim, 0.97), wide: 0.5, tall: 0.86, lit: 0.55, lamp, deep: 0.45, arch: true });
  frame(g, f, grow(ring, 0.45), grow(ring, -0.6), 12.6, 13.4, trim);
  facade(g, f, ring, [13.4, 29.9], 2.75, 5, { color: buff, wide: 0.46, tall: 0.58, lit: 0.22, deep: 0.32 });
  frame(g, f, grow(ring, 0.45), grow(ring, -0.6), 29.9, 30.5, trim);
  facade(g, f, ring, [30.5, 34.6], 2.75, 1, { color: shade(trim, 0.97), wide: 0.46, tall: 0.62, lit: 0.22, deep: 0.32, arch: true });

  // The cornice stands out over the street on brackets, with a balustrade.
  const eave = grow(ring, 1.5);
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % 4], { wall, span } = along(g, f, a, b), n = Math.round(span / 1.35);
    for (let k = 0; k <= n; k++) {
      const x = 0.4 + (k / n) * (span - 0.8);
      bar(g, wall, [x - 0.2, x + 0.2], [34.75, 35.8], 1.05, shade(trim, 0.9));
    }
    // Flat piers between every pair of windows, wider at the corners.
    const pairs = Math.round(Math.round((span - 0.64) / 2.75) / 2);
    for (let k = 0; k <= pairs; k++) {
      const half = k % pairs ? 0.32 : 0.36, x = Math.min(span - half, Math.max(half, 0.32 + (k / pairs) * (span - 0.64)));
      bar(g, wall, [x - half, x + half], [13.2, 30.1], 0.2, k % pairs ? shade(buff, 1.12) : trim);
    }
    const top = along(g, f, grow(ring, 0.25)[i], grow(ring, 0.25)[(i + 1) % 4]);
    const m = Math.round(top.span / 5.4);
    openings(g, top.wall, [0.95, top.span - 0.95], [36.35, 37.75], { columns: m * 6, rows: 1, wide: 0.55, tall: 0.62, deep: 0.3, color: trim, lit: 0, glass: shade(trim, 0.4) });
    for (let k = 0; k <= m; k++) {
      const x = 0.95 + (k / m) * (top.span - 1.9);
      g.box(top.wall, x, 0, 0.8, 1, 36.35, 38.3, trim, MAT_STONE);
    }
  });
  frame(g, f, eave, grow(ring, -0.95), 35.45, 36.35, trim);
  frame(g, f, ring, grow(ring, -1.2), 34.6, 35.7, trim);
  frame(g, f, grow(ring, 0.05), grow(ring, -0.45), 37.75, 38.1, trim);

  // The roof, open over the light court, and what stands on it.
  frame(g, f, grow(ring, -0.6), court, 36, 37.4, gravel);
  frame(g, f, grow(court, 0.55), grow(court, 0.2), 37.2, 38.2, shade(trim, 0.85));
  // The court's own walls look inward, down to the glass over the Garden Court.
  facade(g, f, [...court].reverse(), [8, 36], 3.2, 8, { color: shade(buff, 0.9), wide: 0.42, tall: 0.55, lit: 0.3, deep: 0.2 });
  g.box(f, -4.6, 33.05, 45.2, 8.7, 7.6, 8, shade(gravel, 0.8), MAT_STONE, [0.5, 0.42, 0.28], MAT_STONE);
  for (let i = 0; i < 9; i++) {
    const [x, y] = [-36 + 8 * i + 3 * noise(i, 2), i % 2 ? 16 + 6 * noise(i) : -38 + 12 * noise(i)], [w, d] = [4 + 3 * noise(i, 5), 3 + 3 * noise(i, 7)];
    g.box(f, x, y, w, d, 37.4, 39.4 + 1.6 * noise(i, 9), shade(gravel, 1.12), MAT_STONE, gravel, MAT_STONE);
  }

  // A glass canopy over the door on New Montgomery Street, and three flags.
  const { wall, span } = along(g, f, ring[1], ring[2]), door = span * 0.5, iron: RGB = [0.2, 0.19, 0.17];
  g.box(wall, door, -2.35, 16, 4, 4.7, 5.05, iron, MAT_STEEL, [0.36, 0.38, 0.37], MAT_STONE);
  bar(g, wall, [door - 7.8, door + 7.8], [4.52, 4.7], 3.9, lamp, MAT_EMISSIVE, -0.15);
  for (const x of [-7.4, -2.5, 2.5, 7.4]) g.strutLngLat([...g.lngLatAt(wall, door + x, -3.9), 5.05], [...g.lngLatAt(wall, door + x, -0.3), 7.6], 0.11, iron, MAT_STEEL);
  for (const [x, color] of [[-5.4, [0.36, 0.15, 0.15]], [0, [0.16, 0.2, 0.34]], [5.4, [0.5, 0.48, 0.44]]] as [number, RGB][]) {
    g.strutLngLat([...g.lngLatAt(wall, door + x, -0.6), 13.6], [...g.lngLatAt(wall, door + x, -4.4), 17], 0.11, [0.6, 0.56, 0.45], MAT_STEEL);
    g.panel(wall, [door + x, -4.3, 16.9], [door + x, -1.8, 14.7], [door + x + 0.3, -1.8, 12.6], [door + x + 0.3, -4.1, 13.9], color, MAT_STONE);
  }
}

/** A flat ring between two outlines of four corners, with its outer and inner walls. */
function frame(g: GeoBuilder, f: ReturnType<GeoBuilder["frame"]>, out: Point[], hole: Point[], z0: number, z1: number, color: RGB) {
  out.forEach((a, i) => {
    const n = (i + 1) % out.length, [b, c, d] = [out[n], hole[n], hole[i]];
    g.panel(f, [...a, z0], [...b, z0], [...b, z1], [...a, z1], color, MAT_STONE);
    g.panel(f, [...c, z0], [...d, z0], [...d, z1], [...c, z1], shade(color, 0.8), MAT_STONE);
    g.panel(f, [...a, z1], [...b, z1], [...c, z1], [...d, z1], color, MAT_STONE);
    g.panel(f, [...d, z0], [...c, z0], [...b, z0], [...a, z0], shade(color, 0.7), MAT_STONE);
  });
}
