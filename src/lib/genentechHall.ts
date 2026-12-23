import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB } from "./landmarks3d";
import { MAT_EMISSIVE, MAT_GLASS_MOD, MAT_PAVING, MAT_STEEL, MAT_STONE } from "./materials";

/**
 * UCSF's Genentech Hall: SmithGroup with Zimmer Gunsul Frasca, 2003. Reviews
 * describe monumental entry stairs and a porch toward the campus green, and
 * pyramids on the roof. OpenStreetMap maps the Roger Evans Terrace in the
 * building's northeast corner and the round of steps cut into it. Guesses: how
 * high the terrace is, the porch's columns, and where the pyramids stand and
 * how big they are.
 */
export const genentechHall: typeof LANDMARK_BUILDERS = [["Genentech Hall", build]];

const stone: RGB = [0.7, 0.65, 0.56], pale: RGB = [0.78, 0.74, 0.66], paving: RGB = [0.52, 0.49, 0.45];
const metal: RGB = [0.62, 0.65, 0.67], glass: RGB = [0.4, 0.52, 0.57], glow: RGB = [1, 0.84, 0.6];
const ROOF = 47, TERRACE = 2.6, STREET = 0.2;

function build(g: GeoBuilder) {
  const f = g.frame(-122.392434, 37.767187, 5);
  // Along the building: x runs east down its long walls, y north.
  terrace(g, f);
  porch(g, f);
  pyramid(g, f, -45.5, 31, 8.4, 9.5);
  pyramid(g, f, 50, 2, 8.4, 9.5);
}

const [CX, CY] = [56.6, 41.4];

function terrace(g: GeoBuilder, f: LocalFrame) {
  // Everything but the round of steps, which opens to the north.
  const arc = (r: number, n = 20): Point[] => Array.from({ length: n + 1 }, (_, k) => {
    const a = Math.PI + (k / n) * Math.PI;
    return [CX + Math.cos(a) * r, CY + Math.sin(a) * r];
  });
  g.prism(f, [[39.4, 41.4], ...arc(11), [75, 41.4], [75, 22.2], [39.4, 22.2]], -2, TERRACE, stone, MAT_STONE, paving, MAT_PAVING);
  const rows = 7;
  for (let k = 0; k < rows; k++) {
    const r = 10.78 - k * 0.92, z = TERRACE - ((k + 1) * (TERRACE - STREET)) / (rows + 1);
    const end = 0.02 + 0.045 * k;
    g.arcBand(f, CX, CY, r - 0.92, r + 0.48, Math.PI + end, Math.PI * 2 - end, z - 0.7, z, 20, k % 2 ? stone : pale, MAT_STONE, pale, MAT_STONE);
  }
  g.prism(f, [...arc(4.7, 12)], -1, STREET, stone, MAT_STONE, paving, MAT_PAVING);
  // Low walls at the ends of the terrace.
  for (const x of [40.6, 73.6]) g.box(f, x, 39.2, 1.3, 3.6, TERRACE - 0.4, TERRACE + 1, pale, MAT_STONE);
}

function porch(g: GeoBuilder, f: LocalFrame) {
  const high = 15.5, y = 27.8;
  for (let k = 0; k < 7; k++) {
    const x = 42.1 + k * 5.05;
    g.box(f, x, y, 1.5, 1.5, TERRACE - 0.3, TERRACE + 0.8, pale, MAT_STONE);
    g.cylinder(f, x, y, 0.55, 0.55, TERRACE + 0.7, 0.5, 0.5, high + 0.2, 14, pale, MAT_STONE);
  }
  g.box(f, 57.2, 25.5, 34.6, 6.4, high, high + 1.7, pale, MAT_STONE, stone, MAT_STONE);
  g.box(f, 57.2, 25.6, 35.4, 7.2, high + 1.5, high + 2, stone, MAT_STONE, pale, MAT_STONE);
  // Glass doors in the shade, lit from within.
  for (let k = 0; k < 6; k++) {
    const x = 42.6 + k * 5.05;
    g.panel(f, [x, 22.65, TERRACE + 0.1], [x + 4, 22.65, TERRACE + 0.1], [x + 4, 22.65, high - 1], [x, 22.65, high - 1], glass, MAT_GLASS_MOD);
    g.panel(f, [x, 22.9, TERRACE + 3.4], [x + 4, 22.9, TERRACE + 3.4], [x + 4, 22.9, TERRACE + 3.56], [x, 22.9, TERRACE + 3.56], metal, MAT_STEEL);
    g.panel(f, [x + 0.6, 25.6, high - 0.12], [x + 3.4, 25.6, high - 0.12], [x + 3.4, 25.9, high - 0.12], [x + 0.6, 25.9, high - 0.12], glow, MAT_EMISSIVE);
  }
}

function pyramid(g: GeoBuilder, f: LocalFrame, x: number, y: number, half: number, high: number) {
  g.box(f, x, y, half * 2, half * 2, ROOF - 0.5, ROOF + 3.4, stone, MAT_STONE, pale, MAT_STONE);
  const reach = half + 0.5, z = ROOF + 3.6;
  const at = (k: number, up: number): [number, number, number] => {
    const [u, v] = [[-1, -1], [1, -1], [1, 1], [-1, 1]][k % 4], r = reach * (1 - up);
    return [x + u * r, y + v * r, z + high * up];
  };
  for (let k = 0; k < 4; k++) {
    // Standing seams, a shade apart, course by course.
    for (let n = 0; n < 6; n++) {
      const [lo, hi] = [n / 6, (n + 1) / 6 - 0.012], tone = metal.map((c) => c * (n % 2 ? 0.96 : 1)) as RGB;
      g.panel(f, at(k, lo), at(k + 1, lo), at(k + 1, hi), at(k, hi), tone, MAT_STEEL);
    }
    g.panel(f, at(k, 0), at(k + 1, 0), [at(k + 1, 0)[0], at(k + 1, 0)[1], z - 0.45], [at(k, 0)[0], at(k, 0)[1], z - 0.45], pale, MAT_STEEL);
  }
}
