import type { GeoBuilder, LANDMARK_BUILDERS, RGB, Vec3 } from "./landmarks3d";
import { MAT_EMISSIVE, MAT_GLASS_MOD, MAT_PAVING, MAT_STEEL, MAT_STONE } from "./materials";
import { tree } from "./planting";

/**
 * The Green House behind 55 Second: an indoor public garden, trees and seats
 * under a glass roof. OpenStreetMap maps its outline and the passage from the
 * tower. Guesses: the shape of the roof, its steel, and where the trees stand.
 * The base map fills it with a block nine metres high, so the garden is drawn
 * on top of that, higher than it really is.
 */
export const greenHouse: typeof LANDMARK_BUILDERS = [["55 Second green house", build]];

const steel: RGB = [0.66, 0.71, 0.69], pane: RGB = [0.66, 0.86, 0.8], wall: RGB = [0.36, 0.5, 0.46];
const stone: RGB = [0.62, 0.59, 0.54], soil: RGB = [0.24, 0.2, 0.16], glow: RGB = [1, 0.84, 0.6];
const X = 12, Y = 10.3, FLOOR = 9.3, EAVE = 10.6, RIDGE = 15.6, BAYS = 8;

function build(g: GeoBuilder) {
  // Its long side runs southeast, away from Stevenson Street.
  const f = g.frame(...g.lngLatAt(g.frame(-122.400347, 37.788803), 15.6, 34), -45);
  g.box(f, 0, 0, X * 2, Y * 2, -2, 0.9, stone, MAT_STONE);
  g.box(f, 0, 0, X * 2 - 0.5, Y * 2 - 0.5, 0.6, FLOOR, wall, MAT_GLASS_MOD, stone, MAT_PAVING);

  // Planters down the middle, a path either side.
  for (const [i, x] of [-7.6, 0, 7.6].entries()) {
    g.box(f, x, 0, 5.6, 4.4, FLOOR - 0.3, FLOOR + 0.55, stone, MAT_STONE, soil, MAT_STONE);
    tree(g, f, [x - 1.3, 0.5], i + 3, 0.47, FLOOR + 0.5);
    tree(g, f, [x + 1.5, -0.6], i + 8, 0.4, FLOOR + 0.5);
  }
  const lamp = (x: number, y: number) =>
    g.panel(f, [x - 1.6, y, FLOOR + 0.25], [x + 1.6, y, FLOOR + 0.25], [x + 1.6, y + 0.24, FLOOR + 0.25], [x - 1.6, y + 0.24, FLOOR + 0.25], glow, MAT_EMISSIVE);
  for (const x of [-7.6, 0, 7.6]) for (const y of [-3, 2.8]) lamp(x, y);

  const world = ([x, y, z]: Vec3): Vec3 => [...g.lngLatAt(f, x, y), z];
  const rod = (a: Vec3, b: Vec3, radius: number) => {
    const t = 0.16 / Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const [p, q] = [t, 1 - t].map((k) => a.map((v, n) => v + (b[n] - v) * k) as Vec3);
    g.strutLngLat(world(p), world(q), radius, steel, MAT_STEEL);
  };
  const [w, d] = [X - 0.3, Y - 0.3];
  const at = (i: number, side: number, up: number): Vec3 =>
    [-w + (i / BAYS) * 2 * w, side * d * (1 - up), EAVE + (RIDGE - EAVE) * up];
  rod(at(0, 1, 1), at(BAYS, 1, 1), 0.2);
  for (const side of [-1, 1]) {
    for (const up of [0, 0.5]) rod(at(0, side, up), at(BAYS, side, up), up ? 0.11 : 0.18);
    for (let i = 0; i <= BAYS; i++) {
      rod(at(i, side, 0), at(i, side, 1), i % BAYS ? 0.12 : 0.17);
      const foot = at(i, side, 0);
      rod([foot[0], foot[1], FLOOR - 0.2], foot, 0.14);
    }
  }
  for (const x of [-w, w]) {
    for (const y of [-d / 2, 0, d / 2]) rod([x, y, FLOOR - 0.2], [x, y, RIDGE - ((RIDGE - EAVE) * Math.abs(y)) / d], 0.12);
    rod([x, -d, EAVE], [x, d, EAVE], 0.13);
  }

  // The glass comes last, so that the garden shows through it.
  const glaze = (alpha: number, ...corners: Vec3[]) => {
    const [a, ...rest] = corners.map((corner) => g["toWorld"](f, ...corner));
    for (let k = 1; k < rest.length; k++) g["pushTri"](a, rest[k - 1], rest[k], pane, MAT_STEEL, alpha);
  };
  const over = ([x, y, z]: Vec3): Vec3 => [x, y, z + 0.26];
  for (const side of [-1, 1]) for (let i = 0; i < BAYS; i++) {
    for (const up of [0, 0.5])
      glaze(0.3 + 0.08 * ((i * 3 + up * 2) % 3), over(at(i, side, up)), over(at(i + 1, side, up)), over(at(i + 1, side, up + 0.5)), over(at(i, side, up + 0.5)));
    const [a, b] = [at(i, side, 0), at(i + 1, side, 0)], out = side * 0.36;
    glaze(0.3, [a[0], a[1] + out, FLOOR], [b[0], b[1] + out, FLOOR], [b[0], b[1] + out, EAVE + 0.2], [a[0], a[1] + out, EAVE + 0.2]);
  }
  for (const x of [-w - 0.36, w + 0.36]) glaze(0.3, [x, -d, FLOOR], [x, d, FLOOR], [x, d, EAVE], [x, 0, RIDGE], [x, -d, EAVE]);
}
