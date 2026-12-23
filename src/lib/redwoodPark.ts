import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, RGB } from "./landmarks3d";
import { MAT_EMISSIVE, MAT_FOLIAGE, MAT_GLASS_MOD, MAT_RIPPLE, MAT_STEEL, MAT_STONE } from "./materials";
import { redwood } from "./planting";

/**
 * Transamerica Redwood Park, on the east side of the Pyramid. Its outline,
 * paths, fountain, stage, benches, fences and glass pavilion stand where
 * OpenStreetMap maps them, in metres from the middle of the Pyramid and along
 * its walls. About fifty redwoods came from the Santa Cruz Mountains and are
 * now more than 30 m tall. OpenStreetMap has nine of them; the places of the
 * others, the lamps and the tables are guesses that keep to the planting beds
 * and the terrace.
 */
export const redwoodPark: typeof LANDMARK_BUILDERS = [["Transamerica Redwood Park", build]];

const beds: Point[][] = [
  [[44.6, 2.7], [44.2, 3.2], [43.7, 34.9], [44.2, 35.4], [71.7, 35.4], [72.1, 34.9], [72.1, 27.4], [71.6, 26.9], [68.7, 26.9], [68.2, 2.7], [67, 2.2], [66.5, 2.7], [67.3, 31.7], [66.8, 32.2], [57.1, 32.5], [56.6, 32], [55.9, 3], [55.4, 2.5]],
  [[63.6, -3.5], [64.1, -2.9], [67.6, -3], [68.1, -3.5], [67.7, -31.1], [67.3, -31.6], [66.8, -31.2], [66.1, -24.3], [64.1, -10]],
  [[44.7, -38.1], [44.2, -37.6], [44.2, -30.8], [49.4, -25.3], [63.1, -26], [64.4, -38], [63.9, -38.6]],
  [[44.3, -16.1], [44.2, -2.9], [44.7, -2.5], [55.7, -2.7], [56.2, -3.2], [55.1, -4.5], [54.5, -5.7], [54.3, -7], [54.5, -8.3], [55.1, -9.5], [56.1, -10.5], [57.3, -11.1], [58.6, -11.3], [61, -10.8], [62.8, -22.3], [62.3, -22.9], [50.5, -22.2]],
  [[27.9, -37.6], [23.8, -34.6], [23.8, -30.1], [27, -29.2], [27.2, -14.5], [27.7, -14], [28.5, -14.4], [31.1, -29.6], [32.3, -30.7], [40.6, -31.6], [41, -32.1], [41, -37.5], [40.5, -38]],
  [[31.3, -15], [31.8, -14.4], [39, -14.6], [40.2, -14.1], [40.6, -15.3], [33.4, -22.7], [32.5, -22.4]],
  [[30.1, 10.1], [29.6, 10.8], [33, 17.1], [33.2, 17.9], [32.2, 28.3], [33.5, 35.1], [34, 35.5], [39.8, 35.5], [40.3, 35], [40.7, 10.1], [40.2, 9.6], [39, 10.1]],
  [[32.8, -24.2], [33.3, -23.6], [37.9, -28.1], [37.3, -28.6], [33.6, -28.1]],
  [[27.3, 31.7], [29.3, 33.8], [30.1, 33.3], [29.2, 28.3], [30.1, 18.3], [28.3, 14.6], [27.5, 14.5]],
];
const mapped: Point[] = [
  [34.6, 18.1], [34.6, 27.2], [47.9, 27.4], [47.9, 17.5], [47.8, 6.5], [35.1, -18.9], [29.2, -31.7], [35.2, -35.4], [38.2, 12.8],
];
const filled: Point[] = [
  [60.7, -21.8], [49.8, -17.8], [53.1, 11], [46.7, -31.5], [67.6, 3.8], [48.4, -7.8], [52.7, -6.5], [63, -34.8], [46.6, -13],
  [54.4, -17.8], [53.8, 21.7], [39.9, -37.3], [56.5, -27.1], [36, 34.8], [70.6, 32.2], [56.1, -34.7], [54.5, 3.6], [56.2, -13.9],
  [38.5, 23.1], [39, 28.6], [28, -27.5], [67.3, -10.8], [51.6, -12.4], [53.8, -31.2], [51.5, 30.5], [28.4, -19.2], [28.6, -35.7],
  [66, -19.3], [55, 27.5], [32.6, 14.4], [29, -23.4], [45, 20.4], [29, 17.6], [62, -31], [44.8, 15.4], [66.3, 33.5],
];

function build(g: GeoBuilder) {
  const f = g.frame(-122.40278, 37.79518, 9.3);
  const paving: RGB = [0.5, 0.48, 0.45];
  const kerb: RGB = [0.58, 0.56, 0.53];
  const fern: RGB = [0.15, 0.24, 0.13];
  const wood: RGB = [0.5, 0.35, 0.22];
  const iron: RGB = [0.13, 0.14, 0.15];
  const lamp: RGB = [1, 0.8, 0.54];

  const outline: Point[] = [
    [42.1, 35.9], [30.9, 36], [26.7, 32.1], [26.7, 9.5], [38.4, 9.5], [38.3, -13.6], [26.7, -13.5], [26.5, -28.9],
    [23.4, -28.9], [23.4, -35.1], [27.6, -38], [42.6, -38.5], [66.2, -39.1], [68.1, -39.2], [68.7, 3.5], [69.1, 26.5], [72.6, 26.5], [72.6, 35.8],
  ];
  g.prism(f, outline, -3, 0.35, kerb, MAT_STONE, paving, MAT_STONE);
  for (const bed of beds) g.prism(f, bed, 0.35, 0.8, kerb, MAT_STONE, fern, MAT_FOLIAGE);

  // The fountain is a square basin turned on its corner.
  const square = (r: number): Point[] => [[42.1, -23.2 - r], [42.1 + r, -23.2], [42.1, -23.2 + r], [42.1 - r, -23.2]];
  g.prism(f, square(5.4), 0.35, 0.85, kerb, MAT_STONE, kerb, MAT_STONE);
  g.flatPoly(f, square(4.8), 1.06, [0.1, 0.2, 0.2], MAT_RIPPLE);
  square(5.4).forEach((a, i, ring) => {
    const b = ring[(i + 1) % 4], u = square(4.8)[i], v = square(4.8)[(i + 1) % 4];
    g.panel(f, [...a, 0.85], [...b, 0.85], [...b, 1.3], [...a, 1.3], kerb, MAT_STONE);
    g.panel(f, [...a, 1.3], [...b, 1.3], [...v, 1.3], [...u, 1.3], kerb, MAT_STONE);
    g.panel(f, [...v, 1.06], [...u, 1.06], [...u, 1.3], [...v, 1.3], kerb, MAT_STONE);
  });

  // The round stage and its two wooden steps up from the paths.
  g.cylinder(f, 58.4, -7.2, 3.1, 3.1, 0.35, 3.1, 3.1, 1.25, 28, wood, MAT_STONE, [0.57, 0.41, 0.27]);
  for (const [i, r] of [3.45, 3.8].entries()) g.cylinder(f, 58.4, -7.2, r, r, 0.35, r, r, 0.95 - 0.3 * i, 28, wood);

  const benches: Point[] = [
    [50.5, -16], [51.2, -28.6], [51.5, -19.2], [49, -30.6], [53.1, -26.5], [53.7, -21.5], [47.2, -32], [35.2, -24.4],
  ];
  for (const [x, y] of benches) {
    // Each one looks at the water.
    const b = g.frame(...g.lngLatAt(f, x, y), 9.3 + (Math.atan2(-23.2 - y, 42.1 - x) * 180) / Math.PI);
    g.box(b, 0, 0, 0.55, 2, 1.1, 1.22, wood);
    for (const side of [-0.75, 0.75]) g.box(b, 0, side, 0.45, 0.18, 0.6, 1.1, iron, MAT_STEEL);
  }

  // One storey of glass, joined to the Pyramid's lobby.
  g.box(f, 32.3, -2, 9.6, 19.8, 0.3, 4.5, [0.5, 0.56, 0.6], MAT_GLASS_MOD);
  g.box(f, 32.2, -2, 10.6, 20.6, 4.5, 4.85, [0.78, 0.77, 0.74], MAT_STONE, [0.36, 0.4, 0.43]);

  // Tables on the terrace, with a parasol over every second one.
  for (let row = 0; row < 3; row++)
    for (let k = 0; k < 6; k++) {
      const x = 58.8 + row * 2.9, y = 6.4 + k * 4.4 + (row % 2) * 1.1;
      g.cylinder(f, x, y, 0.07, 0.07, 0.35, 0.07, 0.07, (k + row) % 2 ? 1.05 : 2.9, 3, iron, MAT_STEEL);
      g.cylinder(f, x, y, 0.45, 0.45, 1.05, 0.45, 0.45, 1.1, 12, [0.72, 0.7, 0.66]);
      for (const a of [0.4, 2.5, 4.6])
        g.box(f, x + Math.cos(a) * 0.85, y + Math.sin(a) * 0.85, 0.42, 0.42, 0.6, 0.85, wood);
      if ((k + row) % 2 === 0) g.cylinder(f, x, y, 1.45, 1.45, 2.55, 0.05, 0.05, 3.1, 8, [0.72, 0.69, 0.62]);
    }

  // Railings along both streets, open at the gates.
  for (const [a, b] of [
    [[72.4, 35.6], [44.2, 35.7]], [[40, 35.7], [34, 35.8]], [[23.6, -34.9], [27.7, -37.8]], [[27.7, -37.8], [40.8, -38.3]],
    [[44.4, -38.4], [64.2, -38.9]],
  ] as Point[][]) {
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(length / 0.75);
    const r = g.frame(...g.lngLatAt(f, ...a), 9.3 + (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI);
    for (const z of [1.15, 2.55]) g.panel(r, [0, 0, z], [length, 0, z], [length, 0, z + 0.09], [0, 0, z + 0.09], iron, MAT_STEEL);
    for (let i = 0; i <= n; i++) g.cylinder(r, (i / n) * length, 0, 0.055, 0.055, 0.35, 0.055, 0.055, 2.75, 3, iron, MAT_STEEL);
  }

  // Low pillar lights along the paths and lanterns under the trees.
  for (const [x, y] of [
    [41.1, 32.5], [41.2, 24], [41.3, 15.5], [44, 6], [44, 20], [44, 30], [41.8, -8], [44, -5], [55.6, 1.9], [64.7, -2.4],
    [63.4, -15], [65.1, -28], [43.8, -35.5], [41.4, -35.5], [31.6, -28.6], [30.6, -20], [31.4, 12.6], [32.7, 23], [31.7, 31],
  ] as Point[]) {
    g.box(f, x, y, 0.22, 0.22, 0.35, 2.9, iron, MAT_STEEL);
    g.box(f, x, y, 0.3, 0.3, 2.9, 3.6, lamp, MAT_EMISSIVE, iron, MAT_STEEL);
  }
  mapped.forEach((at, i) => redwood(g, f, at, i, 1.08));
  filled.forEach((at, i) => redwood(g, f, at, i + 9, 1));
}
