import { islandGround } from "./alcatrazGround";
import { coast, islandCenter, shoreAngle } from "./islandShore";
import {
  type GeoBuilder,
  type LocalFrame,
  type RGB,
  type Vec3,
} from "./landmarks3d";
import {
  MAT_CASEMENT,
  MAT_EMISSIVE,
  MAT_FOLIAGE,
  MAT_SANDSTONE,
  MAT_SURF,
  MAT_TERRACOTTA,
  MAT_STEEL,
  MAT_STONE,
  MAT_ZINC,
} from "./materials";

// Local metres along the cellhouse, traced from OpenStreetMap / OpenFreeMap
// building outlines and USGS imagery. Approximate deck heights above sea level
// from the terrain tiles. The dock and the ridge differ in height by 40 m.
// https://www.nps.gov/goga/planyourvisit/upload/Alcatraz-map-Access-508.pdf
const plaster: RGB = [0.85, 0.79, 0.67];
const concrete: RGB = [0.63, 0.6, 0.53];
const metal: RGB = [0.2, 0.23, 0.25];
const zinc: RGB = [0.47, 0.51, 0.55];
const beacon: RGB = [1, 0.88, 0.62];

function cliffs(g: GeoBuilder, shore: LocalFrame) {
  // A narrow tidal wash follows the seaward side of the rocks. Share
  // edges at every turn so adjacent translucent strips never double up.
  const tide = coast.map(([x, y], i) => {
    const a = coast[Math.max(0, i - 1)];
    const b = coast[Math.min(coast.length - 1, i + 1)];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const scale = 12 / Math.hypot(dx, dy);
    return {
      near: [x, y, 0.56] as Vec3,
      far: [x + dy * scale, y - dx * scale, 0.24] as Vec3,
    };
  });
  let previous: Vec3[] | undefined;
  for (let i = 1; i < coast.length; i++) {
    const a = tide[i - 1];
    const b = tide[i];
    g.panel(shore, a.near, a.far, b.far, b.near, [0.17, 0.45, 0.53], MAT_SURF);
    const [x, y, z] = coast[i - 1];
    const [endX, endY, endZ] = coast[i];
    const length = Math.hypot(endX - x, endY - y);
    const samples = Math.ceil(length / 3.8);
    for (let j = 0; j < samples; j++) {
      const t = j / samples;
      const along = x + t * (endX - x);
      const across = y + t * (endY - y);
      const grain = Math.sin(along * 11.7 + across * 4.6);
      const peak = z + t * (endZ - z) + grain * 1.7;
      const ledge = 0.5 + 0.25 * Math.sin(along * 0.41 + across * 0.33);
      const at = (offset: number, height: number): Vec3 => [
        along - (offset * (endY - y)) / length,
        across + (offset * (endX - x)) / length,
        height,
      ];
      const face = [
        at(-3.5 + grain * 1.6, -1),
        at(-1.2 + grain * 1.7, 1.12 + grain * 0.62),
        at(1.6 - grain, peak * ledge),
        at(3.7 + grain, peak * (0.64 + ledge * 0.38)),
        at(8.3 - grain * 2.48, peak),
        at(13, peak * 0.48),
      ];
      if (previous) {
        const tone = 0.47 + grain * 0.07;
        const color: RGB = [tone, tone * 0.92, tone * 0.84];
        for (let k = 1; k < face.length; k++)
          g.panel(
            shore,
            previous[k - 1],
            face[k - 1],
            face[k],
            previous[k],
            color,
            MAT_SANDSTONE,
          );
      }
      previous = face;
    }
  }
}

function lighthouse(g: GeoBuilder, f: LocalFrame) {
  const white: RGB = [0.98, 0.97, 0.92];
  const shaft = (z: number, top: number, r: number, end: number, color: RGB) =>
    g.cylinder(
      f,
      78.5,
      10,
      r,
      r,
      z,
      end,
      end,
      top,
      8,
      color,
      color === white ? MAT_STONE : color === beacon ? MAT_EMISSIVE : MAT_STEEL,
    );
  // Octagonal plinth and the narrow windows facing the approach.
  shaft(35, 42.32, 4.25, 4.25, concrete);
  shaft(42.32, 42.58, 3.58, 3.58, plaster);
  shaft(42.58, 43, 2.8, 2.8, white);
  for (const z of [46, 51, 56]) {
    const radius = 2.35 - ((z - 43) * 0.91) / 19;
    g.box(f, 78.5, 10 - radius + 0.1, 0.57, 0.4, z, z + 1.27, metal);
    g.box(f, 78.5, 10 - radius + 0.04, 0.79, 0.48, z - 0.16, z, plaster);
  }
  shaft(43, 62, 2.35, 1.44, white);
  shaft(62, 63, 1.44, 2.15, white);
  shaft(63, 63.4, 2.28, 2.28, metal);
  shaft(63.4, 64.6, 1.33, 1.33, metal);
  shaft(64.6, 66.4, 1.19, 1.19, beacon);
  shaft(66.4, 66.8, 1.53, 1.53, metal);
  shaft(66.8, 67.8, 1.44, 0.18, metal);
  shaft(67.8, 68.6, 0.11, 0.06, metal);
  for (let i = 0; i < 8; i++) {
    const point = (
      j: number,
      r: number,
      z: number,
    ): [number, number, number] => {
      const angle = (j * Math.PI) / 4;
      return [
        ...g.lngLatAt(f, 78.5 + r * Math.cos(angle), 10 + r * Math.sin(angle)),
        z,
      ];
    };
    g.strutLngLat(point(i, 1.24, 64.6), point(i, 1.24, 66.4), 0.08, metal);
    g.strutLngLat(point(i, 2.13, 63.4), point(i, 2.13, 64.4), 0.06, metal);
    g.strutLngLat(point(i, 2.13, 64.4), point(i + 1, 2.13, 64.4), 0.07, metal);
  }
}

function waterTower(g: GeoBuilder, f: LocalFrame) {
  const rust: RGB = [0.51, 0.23, 0.12];
  const leg = (i: number, z: number): [number, number, number] => {
    const radius = 6 - (z - 30) * 0.073;
    const a = (Math.PI * i) / 3;
    return [
      ...g.lngLatAt(f, -127 + radius * Math.cos(a), 9 + radius * Math.sin(a)),
      z,
    ];
  };
  for (let i = 0; i < 6; i++) {
    g.strutLngLat(leg(i, 24), leg(i, 50), 0.34, plaster);
    for (const z of [27, 34, 41]) {
      g.strutLngLat(leg(i, z), leg(i + 1, z + 7), 0.14, plaster);
      g.strutLngLat(leg(i + 1, z), leg(i, z + 7), 0.14, plaster);
      g.strutLngLat(leg(i, z), leg(i + 1, z), 0.17, plaster);
    }
  }
  g.cylinder(f, -127, 9, 0.6, 0.6, 45, 5.6, 5.6, 49, 24, concrete, MAT_STEEL);
  g.cylinder(f, -127, 9, 5.6, 5.6, 49, 5.6, 5.6, 59, 24, plaster, MAT_STEEL);
  for (const z of [49.3, 52, 55, 58.7])
    g.cylinder(
      f,
      -127,
      9,
      5.84,
      5.84,
      z,
      5.84,
      5.84,
      z + 0.12,
      24,
      metal,
      MAT_STEEL,
    );
  g.cylinder(f, -127, 9, 5.97, 5.97, 59, 0.4, 0.4, 60.3, 24, rust, MAT_STEEL);
}

// The west yard steps back up to the dining hall. The bleachers sit
// below the perimeter wall, which continues down over the cliff edge.
function recreationYard(g: GeoBuilder, f: LocalFrame) {
  const paving: RGB = [0.5, 0.48, 0.44];
  g.box(f, -72, -23, 66, 20, 23, 34.9, concrete, MAT_STONE, paving);
  for (const y of [-33, -13]) g.box(f, -72, y, 66.4, 0.72, 26, 39, concrete);
  for (const x of [-105, -39])
    g.box(f, x, -23, 0.74, 19.58, 26, 38.71, concrete);
  for (let i = 0; i < 8; i++)
    g.box(f, -48 + i, -23, 0.82, 18, 34.9, 35.28 + i * 0.38, plaster);
  for (let x = -103; x < -39; x += 6)
    g.box(f, x, -33.54, 0.58, 0.78, 26.1, 38.74, plaster);
  g.box(f, -72, -33, 67, 1.06, 39, 39.34, plaster);
}

function gardens(g: GeoBuilder, f: LocalFrame) {
  const bed: RGB = [0.17, 0.29, 0.14];
  // West Road switchback, planted terraces below the cellhouse.
  for (let i = 0; i < 3; i++) {
    const base = 35.8 - i * 2.1;
    const y = -31 - i * 6;
    g.box(f, 4, y, 64, 5.78, 24, base, concrete, MAT_STONE, bed);
    g.box(f, 4, y - 3, 64.5, 0.74, 24.2, base + 0.2, plaster);
  }
  // Landing in front of the keeper's quarters and the ridge path.
  g.prism(
    f,
    [
      [43, -8],
      [63, -8],
      [73, -4],
      [79, 1],
      [84, 7],
      [84, 14],
      [80, 18],
      [43, 18],
    ],
    32,
    42.15,
    concrete,
    MAT_TERRACOTTA,
    [0.49, 0.46, 0.42],
    MAT_STONE,
  );
  g.box(f, 53, -11.2, 20, 6, 31, 42.17, concrete, MAT_TERRACOTTA);
  // Retaining walls descend toward the agave trail. Break the edge
  // with planting beds at the height of each terrace.
  for (let i = 0; i < 4; i++) {
    const x = 73 + i * 4.3;
    const y = -7 - i * 4.42;
    const z = 40.35 - i * 3.25;
    g.prism(
      f,
      [
        [x - 9.51, y - 4.8],
        [x, y - 1],
        [x + 8, y + 6],
        [x + 12, y + 13],
        [x + 9, y + 16],
        [x - 9.51, y + 5],
      ],
      22,
      z,
      concrete,
      MAT_TERRACOTTA,
      bed,
      MAT_FOLIAGE,
    );
  }
  const edge = [
    [63, -7.6],
    [72.8, -3.6],
    [78.7, 1.3],
    [83.6, 7.2],
    [83.6, 13.7],
    [80, 17.6],
  ];
  for (let i = 1; i < edge.length; i++) {
    const [x, y] = edge[i - 1];
    const dx = edge[i][0] - x;
    const dy = edge[i][1] - y;
    const posts = Math.ceil(Math.hypot(dx, dy) / 1.8);
    for (let j = 0; j < posts; j++) {
      const at = g.lngLatAt(f, x + (dx * j) / posts, y + (dy * j) / posts);
      g.strutLngLat([...at, 42.15], [...at, 43.27], 0.085, metal);
    }
    const start = g.lngLatAt(f, x, y);
    const end = g.lngLatAt(f, x + dx, y + dy);
    for (const level of [42.76, 43.27])
      g.strutLngLat([...start, level], [...end, level], 0.074, metal);
  }
  g.box(f, 65, 22, 38, 7.7, 35, 42.37, concrete, MAT_STONE, bed);
}

// Long landing quay on the sheltered northeast side.
function landing(g: GeoBuilder, shore: LocalFrame) {
  g.box(shore, 88, 99, 92, 13, -2, 5.7, concrete);
  g.box(shore, 89, 109, 63, 7.54, -1, 5.43, concrete);
  g.box(
    shore,
    89,
    108.43,
    24,
    5,
    5.43,
    9.5,
    plaster,
    MAT_CASEMENT,
    [0.65, 0.29, 0.16],
  );
  for (let x = 61; x < 120; x += 6) {
    g.cylinder(shore, x, 112.53, 0.42, 0.42, -1, 0.42, 0.42, 6.4, 8, metal);
  }
  for (let x = 49; x < 119; x += 5.6)
    g.box(shore, x, 83.73, 0.6, 0.91, 4, 22.83, concrete);
  g.box(shore, 82, 75, 73.9, 18, 23, 23.56, plaster, MAT_STONE, zinc, MAT_ZINC);
  for (let x = 49; x < 116; x += 8.25) {
    g.box(shore, x, 75, 1.3, 1.8, 23.56, 25.2, concrete);
    g.box(shore, x, 75, 1.7, 2.2, 25.2, 25.43, metal);
  }
}

export const islandLandmarks: [string, (g: GeoBuilder) => void][] = [
  ["Alcatraz Island", buildAlcatraz],
];

function buildAlcatraz(g: GeoBuilder) {
  const f = g.frame(...islandCenter, -46);
  lighthouse(g, f);
  waterTower(g, f);
  gardens(g, f);
  recreationYard(g, f);
  islandGround(g, f);

  // The main cellhouse, projecting end block and dining hall.
  g.prism(
    f,
    [
      [-22.5, -25.9],
      [25.5, -25.9],
      [25.5, -14.5],
      [42.3, -14.5],
      [42.3, 23.5],
      [-5.7, 23.5],
      [-5.7, 13],
      [-22.5, 13],
    ],
    26,
    55,
    plaster,
    MAT_CASEMENT,
    zinc,
    MAT_ZINC,
  );
  g.box(f, 50, 6, 15, 35, 31, 54.2, plaster, MAT_CASEMENT, zinc, MAT_ZINC);
  g.box(f, -45.2, -2, 45, 20, 27, 50, plaster, MAT_CASEMENT, zinc, MAT_ZINC);
  g.box(f, -71.4, -2, 7, 13, 28, 48, concrete, MAT_CASEMENT, zinc);
  g.box(f, 67.5, 9, 11, 19, 35, 47, plaster, MAT_CASEMENT, zinc);
  for (const side of [-1, 1]) {
    const x = side > 0 ? 18 : 1.5;
    const y = side > 0 ? 23.5 : -25.9;
    for (let i = -5; i <= 5; i++)
      g.box(f, x + i * 4.2, y, 0.47, 0.69, 37, 54.6, concrete);
    g.box(f, x, y, 49.2, 0.98, 54.6, 55.6, plaster);
  }
  for (const y of [-9, 0, 9]) {
    g.box(f, 10, y, 58, 2.9, 55, 56, metal, MAT_STEEL, zinc, MAT_ZINC);
    for (let i = -17; i <= 35; i += 4)
      g.box(
        f,
        i,
        y,
        3.6,
        2.6,
        56,
        56.3,
        zinc,
        MAT_STEEL,
        [0.51, 0.61, 0.65],
        MAT_STEEL,
      );
  }
  // Projecting cornices and central entry surround.
  g.box(f, 50, 6, 15.94, 35.6, 54.2, 54.65, plaster, MAT_STONE, zinc, MAT_ZINC);
  for (const side of [-1, 1])
    g.box(f, 50 + side * 6.89, 6, 0.53, 35.15, 54.65, 55.17, concrete);
  for (const y of [-10, -4, 2, 8, 14, 20]) {
    g.box(f, 46, y, 2.4, 2, 54.65, 55.8, metal, MAT_STEEL, zinc, MAT_STEEL);
    g.box(f, 49, y, 3.12, 1, 54.65, 55.2, zinc, MAT_STEEL);
  }
  for (const x of [62.4, 65.8, 69.2, 72.6])
    g.box(f, x, -0.48, 0.45, 0.65, 42, 47.18, concrete);
  g.box(
    f,
    67.5,
    9,
    11.72,
    19.64,
    47.18,
    47.63,
    plaster,
    MAT_STONE,
    zinc,
    MAT_ZINC,
  );
  g.box(f, 67.5, -0.56, 2.45, 0.54, 42, 45, metal);
  g.box(f, 67.5, -0.7, 3.4, 1.42, 45, 45.36, plaster);
  // Open ruins of the warden's house beside the lighthouse.
  for (const y of [33, 44]) {
    g.box(f, 96, y, 17, 0.75, 32, 40.5, concrete);
    for (let i = 0; i < 6; i++) {
      const high = y === 44 || i > 3;
      g.box(
        f,
        88.1 + 3.16 * i,
        y,
        1.24,
        0.79,
        40.5,
        high ? 46.3 : 43.1,
        concrete,
      );
      if (i < 5) {
        g.box(f, 89.68 + 3.16 * i, y, 2.38, 0.46, 42.58, 42.92, concrete);
        if (high)
          g.box(f, 89.68 + 3.16 * i, y, 2.38, 0.46, 45.62, 46.07, concrete);
      }
    }
  }
  for (const x of [88, 104]) {
    g.box(f, x, 38.5, 0.8, 9.85, 32, 44, concrete);
    g.box(f, x, 34.29, 1.04, 1.2, 44, 48, plaster);
  }
  // Barracks, sally port, power house and the two workshop buildings.
  const shore = g.frame(...islandCenter, shoreAngle);
  cliffs(g, shore);
  landing(g, shore);
  g.box(shore, 82, 75, 73, 17, 1, 23, plaster, MAT_CASEMENT, zinc, MAT_ZINC);
  g.box(shore, 121, 71, 14, 24, 1, 22, plaster, MAT_CASEMENT, zinc);
  g.box(shore, 4, 82, 33, 12, 3, 20, plaster, MAT_CASEMENT, [0.7, 0.33, 0.19]);
  g.box(shore, -171, 57, 34, 12, 7, 24, plaster, MAT_CASEMENT, zinc, MAT_ZINC);
  g.box(shore, -213, 41, 28, 24, 7, 26, concrete, MAT_CASEMENT, zinc, MAT_ZINC);
  g.cylinder(shore, -210, 39, 2, 2, 26, 1.23, 1.23, 52, 14, plaster);
  g.prism(
    shore,
    [
      [-270, -6],
      [-251, -6],
      [-251, -20],
      [-227, -20],
      [-227, -29],
      [-241, -29],
      [-241, -34],
      [-260, -34],
      [-260, -25],
      [-270, -25],
    ],
    6,
    25,
    plaster,
    MAT_CASEMENT,
    zinc,
    MAT_ZINC,
  );
  g.box(
    g.frame(-122.4246535, 37.8274804, -61),
    0,
    0,
    93,
    20,
    4,
    24,
    concrete,
    MAT_CASEMENT,
    zinc,
    MAT_ZINC,
  );
}
