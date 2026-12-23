import { LANDMARK_ORIGIN } from "./bay";
import {
  MAT_STONE,
  MAT_STEEL,
  MAT_EMISSIVE,
  MAT_ZINC,
} from "./materials";
import type { GeoBuilder, RGB } from "./landmarks3d";

// Centre of the seaward gable in metres east and north of LANDMARK_ORIGIN,
// bearing, length, width, eave height and distance to open water (zero
// for inland sheds on a shared platform). Traced on DataSF
// footprints with the OSM water edge as a check. The paired sheds at
// Piers 48 and 50 share a wide platform along Mission Rock.
const sheds = [
  [1188, 2225, 93.6, 275, 47, 13.2, 5],
  [1391, 2092, 70, 208, 34, 10.6, 5],
  [1533, 1994, 57.2, 200, 33, 10.5, 5],
  [1632, 1874, 48, 165, 33, 9, 0],
  [1892, 1601, 36.8, 180, 34, 10.1, 9],
  [1961, 1515, 35.2, 207, 33, 10.1, 5],
  [2020, 1428, 35.2, 169, 33, 9.9, 5],
  [2083, 1340, 35.2, 230, 23, 9.9, 5],
  [2142, 1255, 35.1, 208, 33, 8.1, 7],
  [2366, 896, 35, 151, 26, 9.7, 13],
  [3050, -51, 17, 189, 48, 14.5, 5],
  [3054, -186, 12, 175, 32, 8.3, 5],
  [3098, -808, 4.2, 249, 34, 10.8, 5],
  [3026, -916, 4.2, 125, 32, 9.3, 7],
  [3073, -1546, 8, 174, 36, 7.4, 5],
  [3083, -1604, 8, 178, 36, 7.4, 5],
  [3086, -1755, 4.2, 168, 34, 8.3, 0],
  [3092, -1821, 4.2, 179, 34, 8.3, 0],
  [3306, -1752, 4.2, 165, 32, 8.3, 0],
  [3305, -1927, -30, 201, 43, 8.1, 0],
];

const zinc: RGB = [0.4, 0.46, 0.52];
const trim: RGB = [0.8, 0.79, 0.73];

export const piers = sheds.map(
  ([east, north, angle, length, width, height, edge]): [
    string,
    (g: GeoBuilder) => void,
  ] => [
    "Pier shed",
    (g) => {
      const origin = g.frame(...LANDMARK_ORIGIN);
      const f = g.frame(...g.lngLatAt(origin, east, north), angle);
      const eave = height + 0.38;
      const ridge = width * 0.11;
      g.box(f, -length / 2, 0, length, width, eave - 1.2, eave, trim);
      g.gableRoof(
        f,
        -length / 2,
        0,
        length,
        width,
        eave,
        ridge,
        zinc,
        trim,
        MAT_STONE,
        true,
        MAT_ZINC,
      );
      // Clerestory interrupted by fire breaks.
      for (let x = -18; x > 14 - length; x -= 32) {
        const z = eave + ridge;
        g.box(
          f,
          x,
          0,
          28,
          6,
          z - 0.8,
          z + 1.35,
          [0.59, 0.46, 0.32],
          MAT_EMISSIVE,
        );
        g.box(f, x, 0, 29, 7, z + 1.35, z + 1.82, zinc, MAT_STEEL);
      }
      if (!edge) return;
      g.box(f, edge - 3.4, 0, 4.2, width + 2, 0, 2.1, zinc);
    },
  ],
);
