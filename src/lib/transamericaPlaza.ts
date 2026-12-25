import type { GeoBuilder, LANDMARK_BUILDERS, RGB } from "./landmarks3d";
import { MAT_EMISSIVE, MAT_FOLIAGE, MAT_GALLERY, MAT_STEEL, MAT_STONE, MAT_WASH } from "./materials";
import { row } from "./planting";

/**
 * The street level of the Transamerica Pyramid: paving, steps, planters and
 * seats around it, the lit lobby, and light on the white legs, in metres from
 * the middle of the tower and along its walls. The renovation of 2024 opened
 * the lobby to the street and put planters and seats on the plaza. Where they
 * stand, the steps, the doors and the lamps are guesses.
 */
export const transamericaPlaza: typeof LANDMARK_BUILDERS = [["Transamerica plaza", build]];

const FLOOR = 2.2;
const quartz: RGB = [0.93, 0.91, 0.87];
const granite: RGB = [0.46, 0.45, 0.44];
const edge: RGB = [0.56, 0.55, 0.53];
const bronze: RGB = [0.3, 0.25, 0.2];
const wood: RGB = [0.47, 0.33, 0.21];
const lamp: RGB = [1, 0.8, 0.54];
const signs = [-1, 1];

function build(g: GeoBuilder) {
  const f = g.frame(-122.40278, 37.79518, 9.3);

  // Paving on half the legs' own bay, brighter where the lobby shines on it.
  const slab = 3, gap = 0.05;
  for (let x = -28.2; x < 28; x += slab)
    for (let y = -28.2; y < 28; y += slab) {
      const right = Math.min(x + slab, 28.2), far = Math.min(y + slab, 28.2);
      const out = Math.max(Math.abs(x + 1.5), Math.abs(y + 1.5)) - 17.4;
      if (out < -2) continue;
      const shade = 0.72 + 0.5 * Math.exp(-Math.max(0, out) / 4) + 0.07 * Math.abs(Math.sin(x * 12.9 + y * 78.2));
      g.flatPoly(f, [[x + gap, y + gap], [right - gap, y + gap], [right - gap, far - gap], [x + gap, far - gap]], FLOOR,
        granite.map((c, i) => c * shade * [1.05, 1, 0.92][i]) as RGB);
    }

  // Steps down to Montgomery, Washington and Clay. The park is on the fourth side.
  const rise = 0.27, tread = 0.34;
  for (const [turn, half] of [[90, 28.2], [180, 28.2], [270, 28.2]]) {
    const s = g.frame(f.lng, f.lat, 9.3 + turn);
    for (let i = 0; i < 8; i++) {
      const [near, far, z] = [28.2 + tread * i, 28.2 + tread * (i + 1), FLOOR - rise * i];
      if (i) g.panel(s, [near, -half, z], [far, -half, z], [far, half, z], [near, half, z], i % 2 ? granite : edge, MAT_STONE);
      const front = i ? far : near;
      g.panel(s, [front, -half, z - rise], [front, half, z - rise], [front, half, z], [front, -half, z], edge, MAT_STONE);
    }
    for (const y of [-half + 0.6, half - 0.6]) g.box(s, 29.35, y, 2.8, 0.5, -1, FLOOR + 0.4, edge, MAT_STONE);
    for (const y of [-9, 9]) {
      const rail = (x: number, z: number): [number, number, number] => [...g.lngLatAt(s, x, y), z];
      g.strutLngLat(rail(28.4, FLOOR + 0.95), rail(30.8, FLOOR - 0.95), 0.035, bronze, MAT_STEEL);
      g.strutLngLat(rail(28.4, FLOOR), rail(28.4, FLOOR + 0.95), 0.035, bronze, MAT_STEEL);
      g.strutLngLat(rail(30.8, 0), rail(30.8, FLOOR - 0.95), 0.035, bronze, MAT_STEEL);
    }

    // Planters with a seat along the side that looks at the tower.
    for (const y of [-21, -14.5, 14.5, 21]) {
      const bed = g.frame(...g.lngLatAt(s, 26.5, y), 9.3 + turn + 90);
      g.box(bed, 0, 0, 5, 1.7, FLOOR, FLOOR + 0.62, edge, MAT_STONE, [0.14, 0.2, 0.11], MAT_FOLIAGE);
      row(g, bed, -2.1, 2.1, 0, FLOOR + 0.62, y + turn, 0.62);
      g.box(bed, 0, 1.32, 4.4, 0.5, FLOOR + 0.36, FLOOR + 0.47, wood);
      g.box(bed, 0, 1.3, 4, 0.16, FLOOR + 0.06, FLOOR + 0.3, lamp, MAT_EMISSIVE);
    }
  }

  // The lobby's tall glass, its bronze head and sill and one pair of doors to a street.
  g.box(f, 0, 0, 35.4, 35.4, 9.6, 10.3, bronze, MAT_STEEL);
  g.box(f, 0, 0, 35.2, 35.2, FLOOR - 0.1, FLOOR + 0.25, bronze, MAT_STEEL);
  for (let i = 0; i < 4; i++) {
    const s = g.frame(f.lng, f.lat, 9.3 + 90 * i), at = 17.35;
    g.facet(s, [at, -at], [at, at], FLOOR, 9.6, [0.9, 0.82, 0.7], MAT_GALLERY);
    for (let k = -3; k <= 3; k++) if (k) g.box(s, at + 0.12, k * 4.62, 0.6, 0.18, FLOOR + 0.25, 9.6, bronze, MAT_STEEL);
    if (!i) continue;
    g.box(s, at + 0.95, 0, 1.5, 5.4, 5.3, 5.55, bronze, MAT_STEEL);
    g.box(s, at + 0.95, 0, 1.1, 4.8, 5.14, 5.28, lamp, MAT_EMISSIVE);
    for (const y of [-2.5, 0, 2.5]) g.box(s, at + 0.5, y, 0.2, 0.2, FLOOR, 5.3, bronze, MAT_STEEL);
    for (const y of signs) g.box(s, at + 0.7, y * 0.35, 0.05, 0.05, FLOOR + 0.8, FLOOR + 1.5, quartz, MAT_STEEL);
  }

  // Lamps in the soffit, and the glow they leave on the legs below them.
  for (let i = 0; i < 4; i++) {
    const s = g.frame(f.lng, f.lat, 9.3 + 90 * i);
    for (let y = -18; y <= 18; y += 6) g.box(s, 19.4, y, 0.55, 0.55, 21.6, 21.9, lamp, MAT_EMISSIVE);
    for (let y = -18; y <= 18; y += 12) {
      for (const dy of [-6, 6]) {
        const p = (x: number, v: number, z: number): [number, number, number] => [...g.lngLatAt(s, x, v), z];
        g.strutLngLat(p(20.76, y - dy * 0.08, FLOOR - 1.58), p(24, y + dy, 21.9), 1.34, quartz, MAT_WASH);
      }
    }
  }
}
