import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, RGB } from "./landmarks3d";
import { MAT_EMISSIVE, MAT_FOLIAGE, MAT_MEADOW, MAT_PAVING, MAT_STEEL, MAT_STONE, MAT_WATER } from "./materials";
import { tree } from "./planting";

/**
 * The Sun Terrace beside 100 First, a public garden on the roof of its garage.
 * Known: seats in tiers under artificial grass, planters, benches, a water
 * wall of granite and glass ("Linear Fountain", John Luebtow), and a grand
 * stair up from Mission Street. OpenStreetMap maps the outline and the stair,
 * and the base map gives the garage 8.5 metres. Guesses: where the seats and
 * the water wall are on it, and the planting.
 */
export const sunTerrace: typeof LANDMARK_BUILDERS = [["100 First terrace", build]];

const granite: RGB = [0.55, 0.53, 0.5], pale: RGB = [0.64, 0.62, 0.58], paving: RGB = [0.5, 0.48, 0.45];
const grass: RGB = [0.2, 0.36, 0.13], leaf: RGB = [0.15, 0.25, 0.12], soil: RGB = [0.24, 0.2, 0.16];
const glass: RGB = [0.6, 0.86, 0.84], water: RGB = [0.1, 0.22, 0.26], foam: RGB = [0.7, 0.82, 0.84];
const wood: RGB = [0.44, 0.31, 0.21], dark: RGB = [0.09, 0.1, 0.11], glow: RGB = [1, 0.82, 0.58], cool: RGB = [0.62, 0.92, 0.95];
const DECK = 8.9;
const rect = (x0: number, y0: number, x1: number, y1: number): Point[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

function build(g: GeoBuilder) {
  // Along Mission Street and out toward it, from the middle of the garage.
  const f = g.frame(...g.lngLatAt(g.frame(-122.397511, 37.789295), -34, -27), 45);
  const outline: Point[] = [[-13.8, -24.3], [17.7, -24.3], [17.7, 1.8], [11.5, 1.8], [11.5, 25.7], [-15.9, 25.7], [-15.9, -0.2], [-13.8, -0.2]];
  g.prism(f, outline, -2.5, DECK, granite, MAT_STONE, paving, MAT_PAVING);

  // The garage's openings, in rows between granite piers.
  for (let level = 0; level < 2; level++) {
    const [z0, z1] = [1 + level * 3.7, 3.3 + level * 3.7];
    for (let k = 0; k < 6; k++) {
      const x = -14.6 + k * 4.4;
      g.panel(f, [x, 25.92, z0], [x + 3.3, 25.92, z0], [x + 3.3, 25.92, z1], [x, 25.92, z1], dark, MAT_STEEL);
    }
    for (let k = 0; k < 7; k++) {
      const x = -12.8 + k * 4.4;
      g.panel(f, [x, -24.52, z0], [x + 3.3, -24.52, z0], [x + 3.3, -24.52, z1], [x, -24.52, z1], dark, MAT_STEEL);
    }
  }

  // The grand stair, between the garage and the tower.
  const treads = 22, rise = DECK / treads, run = 1.1;
  for (let k = 0; k < treads - 1; k++) {
    const y = 25 - k * run, z = (k + 1) * rise;
    const tread = k % 7 === 6 ? pale : granite, [x0, x1] = [11.72, 17.5];
    g.panel(f, [x1, y, z - rise], [x0, y, z - rise], [x0, y, z], [x1, y, z], granite, MAT_STONE);
    g.panel(f, [x0, y - run, z], [x1, y - run, z], [x1, y, z], [x0, y, z], tread, MAT_STONE);
    g.panel(f, [x1, y - run, -1.5], [x1, y, -1.5], [x1, y, z], [x1, y - run, z], granite, MAT_STONE);
  }
  for (const x of [11.95, 17.25])
    for (let k = 0; k < 4; k++) {
      const [y0, y1] = [24.6 - k * 5.6, 24.6 - (k + 1) * 5.6 + 0.5], at = (y: number) => ((25 - y) / run) * rise + 1.35;
      g.panel(f, [x, y0, at(y0)], [x, y1, at(y1)], [x, y1, at(y1) + 0.12], [x, y0, at(y0) + 0.12], pale, MAT_STEEL);
    }

  // Planters round the edges.
  const bed = (ring: Point[], high: number) => {
    const [x0, y0, x1, y1] = [ring[0][0], ring[0][1], ring[2][0], ring[2][1]];
    g.prism(f, ring, DECK - 0.4, DECK + 0.62, pale, MAT_STONE, soil, MAT_STONE);
    g.prism(f, rect(x0 + 0.24, y0 + 0.24, x1 - 0.24, y1 - 0.24), DECK + 0.4, DECK + 0.62 + high, leaf, MAT_FOLIAGE, leaf, MAT_FOLIAGE);
  };
  bed(rect(-15.6, 23.4, 9.4, 25.4), 0.55);
  bed(rect(-13.5, -24, -11.3, -1.4), 0.8);
  bed(rect(15.3, -20.4, 17.4, -4.6), 0.6);
  bed(rect(-3.4, -9.6, 7, -7), 0.42);
  for (const [i, at] of ([[-12.4, -20], [-12.4, -13.4], [-12.4, -6.6], [16.3, -17.6], [16.3, -8.6], [-1, -8.3], [4.8, -8.3], [7.2, 24.4]] as Point[]).entries())
    tree(g, f, at, i + 2, 0.52, DECK + 0.6);

  // Tiers to sit on, granite in front and grass on top, facing the sun.
  for (let k = 0; k < 5; k++) {
    const z = DECK + 0.45 * (k + 1), x1 = -4.6 - k * 2.05;
    g.prism(f, rect(-15.5 + 0.24 * k, 2.6 + 0.24 * k, x1, 22.8 - 0.24 * k), DECK - 0.3 + 0.04 * k, z - 0.2, pale, MAT_STONE, grass, MAT_MEADOW);
    g.box(f, x1 - 0.02, 12.7, 0.5, 19.4 - 0.48 * k, DECK - 0.1 + 0.04 * k, z + 0.02, pale);
    g.panel(f, [x1 + 0.47, 3.4, z - 0.12], [x1 + 0.47, 22, z - 0.12], [x1 + 0.47, 22, z - 0.06], [x1 + 0.47, 3.4, z - 0.06], glow, MAT_EMISSIVE);
  }

  // Benches in the open half.
  for (const [x, y] of [[3, 6], [3, 12.5], [3, 19], [-6, -13.4], [2, -13.4], [10, -13.4]] as Point[]) {
    const long = y > 0;
    g.box(f, x, y, long ? 0.62 : 4.6, long ? 4.6 : 0.62, DECK + 0.34, DECK + 0.5, wood);
    g.box(f, x, y, long ? 0.3 : 3.8, long ? 3.8 : 0.3, DECK - 0.1, DECK + 0.34, granite);
  }

  fountain(g, f);
}

function fountain(g: GeoBuilder, f: ReturnType<GeoBuilder["frame"]>) {
  // Granite behind, water down its face, and sheets of glass on edge before it.
  const y = -20.6;
  g.box(f, 1.9, y, 22, 0.6, DECK - 0.3, DECK + 3.1, granite, MAT_STONE, pale, MAT_STONE);
  g.box(f, 1.9, y + 1.62, 21.4, 2.2, DECK - 0.3, DECK + 0.36, pale, MAT_STONE, pale, MAT_STONE);
  g.box(f, 1.9, y + 2.73, 20.9, 0.44, DECK + 0.1, DECK + 0.84, pale);
  g.panel(f, [-8.2, y + 0.75, DECK + 0.62], [12, y + 0.75, DECK + 0.62], [12, y + 2.38, DECK + 0.62], [-8.2, y + 2.38, DECK + 0.62], water, MAT_WATER);
  for (let k = 0; k < 7; k++) {
    const x = -8.4 + k * 3;
    g.panel(f, [x, y + 0.56, DECK + 0.64], [x + 2.5, y + 0.56, DECK + 0.64], [x + 2.5, y + 0.52, DECK + 2.9], [x, y + 0.52, DECK + 2.9], foam, MAT_WATER);
  }
  for (let k = 0; k < 13; k++) {
    const x = -7.7 + k * 1.62, high = 1.5 + 0.95 * Math.sin(k * 0.52) ** 2;
    g.panel(f, [x + 0.24, y + 1, DECK + 0.9], [x + 0.34, y + 1, DECK + 0.9], [x + 0.34, y + 2.1, DECK + 0.9], [x + 0.24, y + 2.1, DECK + 0.9], cool, MAT_EMISSIVE);
    const [a, b, c, d] = ([[y + 0.85, 0.5], [y + 2.15, 0.5], [y + 2.15, 0.5 + high], [y + 0.85, 0.5 + high * 0.94]])
      .map(([at, z]) => g["toWorld"](f, x, at, DECK + z));
    g["pushTri"](a, b, c, glass, MAT_STEEL, 0.5);
    g["pushTri"](a, c, d, glass, MAT_STEEL, 0.5);
  }
}
