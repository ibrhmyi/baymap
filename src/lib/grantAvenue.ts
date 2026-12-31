import type { Point } from "./catalog";
import { rolling } from "./drape";
import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB, Vec3 } from "./landmarks3d";
import { noise, shade } from "./masonry";
import { MAT_EMISSIVE, MAT_STEEL, MAT_STONE } from "./materials";

/**
 * Grant Avenue behind the Dragon Gate, from Bush Street to California Street.
 * From OpenStreetMap: the shops, one awning at each, two benches and the fronts
 * of the buildings; the slope is the map's terrain. Guessed: the strings of
 * lanterns, how many there are and where they hang, and the awnings' colours.
 */
export const grantAvenue: typeof LANDMARK_BUILDERS = [["Grant Avenue lanterns", lanterns], ["Grant Avenue awnings", awnings]];

const LAND = rolling(-10, -10, 10, [
  [23.8, 23.4, 23],
  [23.9, 23.5, 23.2],
  [25.2, 24.2, 24],
  [26.3, 25.4, 25.1],
  [27.4, 26.4, 26.1],
  [29, 27.5, 27.2],
  [29.7, 28.7, 28.1],
  [31.1, 29.5, 29.2],
  [31.7, 30.7, 30.1],
  [32.7, 31.7, 31.3],
  [32.9, 32.2, 31.8],
  [32.9, 32.1, 31.6],
  [33, 32, 31.8],
  [32.9, 31.8, 31.6],
  [33, 31.5, 31.4],
  [33.2, 31.4, 31.1],
  [34.3, 30.9, 30.8],
  [33.9, 30.9, 30.6],
  [33, 30.4, 30.2],
  [31.9, 30.1, 29.9],
  [30.5, 29.8, 29.6],
  [30.7, 29.8, 29.6],
]);
const BASE = 32;
/** The line of the front and how far along the street, a negative line being the west side. */
const SHOPS: Point[] = [[-4.5, 18], [-5.7, 25], [-5.7, 30.4], [-5.6, 38], [-5.1, 69], [-4.6, 116], [-4.3, 134], [-4.2, 141], [-4.2, 149], [-4.2, 157], [-4.1, 163], [6.3, 31], [6.6, 50], [7.1, 58], [6.8, 66], [6.8, 84], [7.2, 109], [8.4, 115], [8.0, 131], [8.9, 170], [8.5, 175.4]];
/** The fronts that hold a string, west and east, and where along the street. */
const STRINGS: Vec3[] = [[-4.6, 6.8, 17], [-5.3, 6.6, 47], [-5.3, 7.1, 57], [-5.2, 6.8, 67], [-5.1, 6.8, 77], [-4.6, 7.2, 107], [-4.6, 8.5, 117], [-4.3, 8.6, 136], [-4.2, 8.7, 146], [-4.3, 8.8, 156], [-4.1, 9.1, 166]];
const cloth: RGB[] = [[0.36, 0.075, 0.055], [0.07, 0.2, 0.135], [0.42, 0.29, 0.1], [0.1, 0.14, 0.24], [0.3, 0.09, 0.08]];
const red: RGB = [0.62, 0.085, 0.045], gold: RGB = [0.62, 0.43, 0.16], wire: RGB = [0.08, 0.08, 0.08];

const street = (g: GeoBuilder) => g.frame(-122.40559, 37.79066, 9.5);

function lanterns(g: GeoBuilder) {
  const f = street(g);
  for (const [i, [west, east, y]] of STRINGS.entries()) {
    const hook = LAND((west + east) / 2, y) - BASE + 7, sag = (t: number) => hook - 3.2 * t * (1 - t);
    const at = (t: number): Vec3 => [west + (east - west) * t, y, sag(t)];
    for (let k = 0; k < 8; k++) { const [a, b] = [at(k / 8), at((k + 1) / 8)]; g.panel(f, a, b, [b[0], b[1], b[2] + 0.07], [a[0], a[1], a[2] + 0.07], wire, MAT_STEEL); }
    for (let k = 0; k < 5; k++) lantern(g, f, at((k + 0.9) / 5.8), k % 2 ? 0.86 : 1, i + k);
  }
}

/** A round paper lantern with gilt rings and a tassel. */
function lantern(g: GeoBuilder, f: LocalFrame, [x, y, z]: Vec3, size: number, i: number) {
  const glow = shade(red, 0.85 + 0.3 * noise(i, 3)), r = 0.46 * size;
  const ring = (r0: number, z0: number, r1: number, z1: number, color: RGB, mat: number) => g.cylinder(f, x, y, r0, r0, z - z0 * size, r1, r1, z - z1 * size, 8, color, mat);
  ring(0.2 * size, 0.16, 0.2 * size, 0, gold, MAT_STONE);
  ring(r, 0.38, 0.22 * size, 0.16, shade(glow, 0.8), MAT_EMISSIVE);
  ring(r, 0.62, r, 0.38, glow, MAT_EMISSIVE);
  ring(0.22 * size, 0.84, r, 0.62, shade(glow, 0.7), MAT_EMISSIVE);
  ring(0.2 * size, 1, 0.2 * size, 0.84, gold, MAT_STONE);
  ring(0.13, 1.4, 0.13, 1, shade(red, 0.6), MAT_STONE);
}

function awnings(g: GeoBuilder) {
  const f = street(g);
  for (const [i, [x, y]] of SHOPS.entries()) {
    const s = Math.sign(x), wide = 2.1, z = LAND(x, y) - BASE + 2.4, out = x - s * 1.25, color = cloth[Math.floor(noise(i, 5) * cloth.length)], strip = 7;
    for (let k = 0; k < strip; k++) {
      const [a, b] = [k, k + 1].map((n) => y - wide + (2 * wide * n) / strip), c = k % 2 && i % 3 ? shade(gold, 0.62) : color;
      g.panel(f, [out, a, z + 0.3], [out, b, z + 0.3], [x, b, z + 0.78], [x, a, z + 0.78], c, MAT_STONE);
      g.panel(f, [out, a, z], [out, b, z], [out, b, z + 0.3], [out, a, z + 0.3], shade(c, 0.85), MAT_STONE);
    }
    for (const e of [-wide, wide]) g.panel(f, [out, y + e, z + 0.3], [x, y + e, z + 0.3], [x, y + e, z + 0.78], [out, y + e, z + 0.3], shade(color, 0.8), MAT_STONE);
    // Light from the shop falls out under the cloth.
    g.panel(f, [x - s * 0.2, y - 1.7, z - 0.25], [x - s * 0.2, y + 1.7, z - 0.25], [x - s * 0.2, y + 1.7, z], [x - s * 0.2, y - 1.7, z], [0.7, 0.5, 0.27], MAT_EMISSIVE);
  }
  for (const [x, y] of [[-4, 14.2], [3.2, 13.8]]) {
    const z = LAND(x, y) - BASE + 0.3;
    g.box(f, x, y, 0.55, 1.7, z + 0.32, z + 0.5, [0.29, 0.2, 0.13], MAT_STONE);
    for (const e of [-0.6, 0.6]) g.box(f, x, y + e, 0.45, 0.24, z - 0.6, z + 0.32, [0.12, 0.13, 0.13], MAT_STEEL);
  }
}
