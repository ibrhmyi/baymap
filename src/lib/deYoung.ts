import type { Point } from "./catalog";
import type { GeoBuilder, LocalFrame, RGB, Vec3 } from "./landmarks3d";
import { along, bar, noise, shade } from "./masonry";
import {
  MAT_COPPER,
  MAT_EMISSIVE,
  MAT_FOLIAGE,
  MAT_STEEL,
  MAT_STONE,
  MAT_WATER,
} from "./materials";
import { palm, tree } from "./planting";

// Herzog & de Meuron, 2005. The outline, its four courts, the twist of the
// tower and every tree are where OpenStreetMap has them, in metres along the
// museum: x runs with the Music Concourse, y away from it.
const trees: Point[] = [
  [44, -154], [44, -148], [39, -148], [48, -148], [54, -148], [57, -151], [51, -156], [57,
  -164], [57, -169], [62, -163], [62, -170], [62, -177], [72, -178], [71, -170], [72, -162],
  [78, -162], [78, -170], [78, -177], [84, -177], [83, -170], [38, -154], [33, -159], [28,
  -162], [23, -164], [24, -168], [31, -170], [37, -169], [29, -177], [23, -177], [23, -185],
  [29, -184], [35, -182], [44, -181], [44, -175], [44, -170], [44, -162], [51, -164], [52,
  -170], [50, -180], [56, -178], [-121, -162], [-120, -176], [-122, -182], [-121, -128], [-121,
  -111], [-144, -126], [-145, -140], [-143, -156], [-136, -163], [-133, -174], [-120, -92],
  [-119, -104], [-136, -91], [-140, -103], [-143, -114], [-135, -188], [-132, -194], [-141,
  -172], [-149, -158], [-143, -166], [-155, -143], [-166, -121], [-169, -111], [-169, -102],
  [-158, -96], [-148, -94], [-156, -110], [-154, -122], [-153, -133], [-26, -184], [-20, -184],
  [-14, -184], [-8, -184], [-1, -184], [7, -183], [12, -185], [-186, -72], [-183, -60], [-178,
  -69], [-119, -54], [-116, -50], [-138, -55], [-134, -47], [-180, -38], [-163, -36], [-162,
  -30], [-144, -32], [-165, -17], [-172, -37], [-178, -31], [-135, -18], [-170, -29], [-137,
  -33], [-159, -12], [-172, -3], [-158, 9], [-144, 1], [-155, 4], [-140, -59], [67, -47], [50,
  -47], [41, -47], [58, -55], [76, -90], [58, -90], [23, -56], [3, -56], [-5, -56], [-12, -48],
  [-21, -48], [-21, -56], [-47, -56], [-38, -48], [-55, -56], [-56, -48], [-75, -65], [-73,
  -93], [-46, -91], [-42, -94], [32, -93],
];
const palms: Point[] = [[98, -53], [103, -53], [97, -59], [131, -95], [83, -189], [54, -188], [27, -196], [-42, -196], [-47, -194]];

const west: Point[] = [[-71.2, -8.3], [-71.1, -23.7], [-60.6, -21.8], [-27.6, -15.6], [-60.7, -10]];
const entry: Point[] = [[16.8, -10], [16.9, -20.6], [31, -23], [54.6, -14.9], [32.6, -7.3]];
const fern: Point[] = [[-67.6, 11.8], [-58.7, 6.7], [-8.7, 7.3], [-23.9, 13.1], [-67, 12.4]];
const eucalyptus: Point[] = [[-0.5, 7.6], [32.4, 1.8], [60.7, 2.1], [61.1, 7.8], [0, 7.9]];

const outline: Point[] = [
  [-74, -41.2], [70.5, -40], [70.3, 1.3], [67.4, 1.3], [64.5, 7.8], [70.2, 7.9], [70, 19.5],
  [79.4, 35.8], [-74.7, 35],
];

// The roof is one sheet with the courts cut out of it. Three outlines
// without holes meet along the lines between them.
const wings: Point[][] = [
  [
    [-74, -41.2], [70.5, -40], [70.4, -14.9], [54.6, -14.9], [31, -23], [16.9, -20.6],
    [16.85, -15.6], [-27.6, -15.6], [-60.6, -21.8], [-71.1, -23.7], [-71.15, -15.6], [-74.2, -15.6],
  ],
  [
    [-74.2, -15.6], [-71.15, -15.6], [-71.2, -8.3], [-60.7, -10], [-27.6, -15.6], [16.85, -15.6],
    [16.8, -10], [32.6, -7.3], [54.6, -14.9], [70.4, -14.9], [70.3, 1.3], [67.4, 1.3], [66, 4.5],
    [60.9, 4.5], [60.7, 2.1], [32.4, 1.8], [-0.5, 7.6], [-8.7, 7.3], [-58.7, 6.7], [-67.6, 11.8],
    [-74.4, 11.8],
  ],
  [
    [-74.4, 11.8], [-67.6, 11.8], [-67, 12.4], [-23.9, 13.1], [-8.7, 7.3], [-0.5, 7.6], [0, 7.9],
    [61.1, 7.8], [60.9, 4.5], [66, 4.5], [64.5, 7.8], [70.2, 7.9], [70, 19.5], [79.4, 35.8], [-74.7, 35],
  ],
];

export function buildDeYoung(g: GeoBuilder) {
  const f = g.frame(-122.46872, 37.7715, 41.6);
  const copper: RGB = [0.62, 0.36, 0.22];
  const roof: RGB = [0.36, 0.27, 0.21];
  const paving: RGB = [0.43, 0.4, 0.35];
  const lamp: RGB = [0.95, 0.68, 0.38];
  const gallery: RGB = [0.62, 0.45, 0.28];
  const floor = 0.6;
  const eaves = 5.2;
  const top = 13;

  g.prism(f, [[-73, -41], [70, -40], [70, 6], [79, 35.8], [-74, 35]], -4, floor, paving, MAT_STONE, paving, MAT_STONE);
  // Glass at the ground under a deep band of copper, which carries on past
  // the southwest end as a roof over the terrace.
  const walls = (ring: Point[], z0: number, z1: number, color: RGB, mat: number) =>
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length];
      g.panel(f, [...a, z0], [...b, z0], [...b, z1], [...a, z1], color, mat);
    });
  const [front, ...others] = outline.map(([x, y]): Point => [x < -70 ? x + 5 : x * 0.985, y * 0.97]);
  glazing(g, f, [front, [gate[0], -39.24]], floor, eaves);
  glazing(g, f, [[gate[1], -39.13], ...others, front], floor, eaves);
  entrance(g, f, floor, eaves);
  walls(outline, eaves, top, copper, MAT_COPPER);
  for (const wing of wings) g.deck(f, wing, top, roof, MAT_COPPER);
  g.prism(f, [[-91, -30], [-74, -41.2], [-74.6, 20], [-83, 14]], top - 1.1, top, copper, MAT_COPPER, roof, MAT_COPPER);
  terrace(g, f, top);
  for (const [x, y] of [[-86, -24], [-81, 8]] as Point[])
    g.cylinder(f, x, y, 0.3, 0.3, -4, 0.3, 0.3, top - 1.1, 8, copper, MAT_STEEL);

  // Galleries look into the courts through full-height glass, lit from within.
  for (const court of [west, entry, fern, eucalyptus]) {
    for (let i = 0; i < court.length; i++) {
      const a = court[i], b = court[(i + 1) % court.length];
      const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (length < 2) continue;
      const wall = (lo: number, hi: number, color: RGB, mat: number) =>
        g.panel(f, [...a, lo], [...b, lo], [...b, hi], [...a, hi], color, mat);
      // The way in passes under the first of the entry court's walls.
      const way = court === entry && i === 1;
      if (!way) wall(floor, 4.4, gallery, MAT_EMISSIVE);
      wall(4.4, 5.4, copper, MAT_COPPER);
      wall(5.4, 11.6, gallery.map((c) => c * 0.72) as RGB, MAT_EMISSIVE);
      wall(11.6, top, copper, MAT_COPPER);
      const steps = Math.max(1, Math.round(length / 2.4));
      for (let k = 0; k < steps; k++) {
        const t = k / steps;
        g.box(f, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 0.36, 0.36, way ? 5.4 : floor, 11.6, [0.2, 0.16, 0.13], MAT_STEEL);
      }
    }
    g.deck(f, court, floor + 0.3, court === entry ? [0.56, 0.52, 0.45] : [0.17, 0.27, 0.13], court === entry ? MAT_STONE : MAT_FOLIAGE);
    if (court === entry) continue;
    // Tree ferns and eucalyptus fill the narrow courts.
    const along = court.map((p) => p[0]);
    const [lo, hi] = [Math.min(...along), Math.max(...along)];
    for (let x = lo + 4, i = 0; x < hi - 6; x += 4.6, i++) {
      const across = [];
      for (let k = 0; k < court.length; k++) {
        const [a, b] = [court[k], court[(k + 1) % court.length]];
        if ((a[0] - x) * (b[0] - x) < 0) across.push(a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]));
      }
      const room = Math.abs(across[0] - across[1]);
      if (room > 1.6) {
        const y = (across[0] + across[1]) / 2;
        tree(g, f, [x, y], i, Math.min(1, room / 7 + 0.18));
        g.box(f, x + 2.2, y, 0.5, 0.5, floor, floor + 0.5, lamp, MAT_EMISSIVE);
      }
    }
  }
  // Long skylights over the galleries.
  for (const [y, start, end] of [[-32, -66, 62], [-28, -66, 10], [-1.5, -20, 12], [21, -66, 48], [27, -66, 48]])
    for (let x = start; x < end; x += 6.4)
      g.frustum(f, x, y, 5.9, 1.9, top, 5.6, 1.1, top + 0.8, copper, MAT_STEEL, 0, [0.42, 0.48, 0.52]);

  // The tower starts square to the museum and turns to the avenues as it
  // climbs: its two ends slide apart, one floor at a time.
  const ring = (z: number, inset = 0): Point[] => {
    const t = Math.max(0, (z - 9) / 35.5);
    const south = 61.1 - 5.5 * t, north = 60.8 + 11.8 * t;
    return [
      [south + inset, 7.8 + inset], [south + 9.1 - inset, 7.8 + inset],
      [north + 9.1 - inset, 35.8 - inset], [north + inset, 35.8 - inset],
    ];
  };
  const rise = (z0: number, z1: number, inset: number, color: RGB, mat: number) => {
    const a = ring(z0, inset), b = ring(z1, inset);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      // Long walls bend, so split them along their length.
      const cuts = i % 2 ? 7 : 2;
      for (let k = 0; k < cuts; k++) {
        const mix = (p: Point[], t: number): Point =>
          [p[i][0] + (p[j][0] - p[i][0]) * t, p[i][1] + (p[j][1] - p[i][1]) * t];
        const [s, e] = [k / cuts, (k + 1) / cuts];
        g.panel(f, [...mix(a, s), z0], [...mix(a, e), z0], [...mix(b, e), z1], [...mix(b, s), z1], color, mat);
      }
    }
  };
  for (let z = floor; z < 36; z += 3.54) rise(z, z + 3.54, 0, copper, MAT_COPPER);
  g.deck(f, ring(36), 36, roof, MAT_COPPER);
  rise(36, 40.6, 0.7, gallery, MAT_EMISSIVE);
  // Visitors look out between slim posts on the ninth floor.
  for (let k = 0; k < 4; k++) {
    const a = ring(38, 0.7)[k], b = ring(38, 0.7)[(k + 1) % 4];
    const posts = k % 2 ? 14 : 5;
    for (let i = 0; i < posts; i++)
      g.box(f, a[0] + ((b[0] - a[0]) * i) / posts, a[1] + ((b[1] - a[1]) * i) / posts, 0.42, 0.42, 36, 40.6, [0.16, 0.13, 0.11], MAT_STEEL);
  }
    rise(40.6, 44.5, -0.1, copper, MAT_COPPER);
  g.deck(f, ring(44.5, -0.1), 44.5, roof, MAT_COPPER);
  g.deck(f, ring(44.5, 2.4), 44.75, [0.2, 0.17, 0.15], MAT_STONE);

  // Pool of Enchantment, by the east corner.
  g.cylinder(f, 85, -40, 8, 9.5, 0, 8, 9.5, 0.5, 20, paving, MAT_STONE, [0.16, 0.3, 0.34], MAT_WATER);
  trees.forEach((at, i) => tree(g, f, at, i));
  palms.forEach((at, i) => palm(g, f, at, i));
}

/** Where the passage from the Music Concourse to the first court begins and ends. */
const gate: Point = [17.2, 30.8];

/** Tall panes between slim bronze fins; some of the rooms behind are lit. */
function glazing(g: GeoBuilder, f: LocalFrame, line: Point[], z0: number, z1: number) {
  for (let i = 0; i + 1 < line.length; i++) {
    const { wall, span } = along(g, f, line[i], line[i + 1]);
    if (span < 1) continue;
    const bays = Math.max(1, Math.round(span / 2.7)), wide = span / bays;
    for (let k = 0; k < bays; k++) {
      const n = noise(k + i * 31, span), lit = noise(Math.floor(k / 3) + i * 7, span) < 0.42;
      const [a, b] = [k * wide, (k + 1) * wide];
      g.panel(wall, [a, 0, z0], [b, 0, z0], [b, 0, z1], [a, 0, z1],
        lit ? shade([0.8, 0.58, 0.35], 0.4 + 0.35 * n) : shade([0.09, 0.105, 0.115], 0.8 + 0.5 * n), lit ? MAT_EMISSIVE : MAT_STONE);
      const [m, out] = [a + wide / 2, -0.3];
      g.panel(wall, [a - 0.07, 0, z0], [a, out, z0], [a, out, z1], [a - 0.07, 0, z1], [0.24, 0.19, 0.15], MAT_STEEL);
      g.panel(wall, [a, out, z0], [a + 0.07, 0, z0], [a + 0.07, 0, z1], [a, out, z1], [0.17, 0.14, 0.11], MAT_STEEL);
      if (n > 0.6) bar(g, wall, [m - wide / 2 + 0.2, m + wide / 2 - 0.2], [z1 - 1.36, z1 - 1.16], 0.16, [0.2, 0.16, 0.13], MAT_STEEL);
    }
    bar(g, wall, [0, span], [z0 - 0.2, z0 + 0.5], 0.18, [0.2, 0.165, 0.135], MAT_STEEL);
  }
}

/**
 * The way in: a passage cut through the ground floor to the first court. Andy
 * Goldsworthy's Drawn Stone, a crack that runs from the road through the paving
 * and splits the boulders it meets, is known; its path here is a guess.
 */
function entrance(g: GeoBuilder, f: LocalFrame, z0: number, z1: number) {
  const [l, r] = gate, dark: RGB = [0.3, 0.19, 0.125], stone: RGB = [0.42, 0.36, 0.28];
  glazing(g, f, [[l, -39.2], [l, -20.7]], z0, z1);
  glazing(g, f, [[r, -23.4], [r, -39.1]], z0, z1);
  g.panel(f, [l, -40.45, z1 + 0.02], [r, -40.35, z1 + 0.02], [r, -22.95, z1 + 0.02], [l, -20.65, z1 + 0.02], dark, MAT_COPPER);
  // Two lines of light lead in under the copper.
  for (const x of [l + 3.4, r - 3.4]) g.box(f, x, -31.4, 0.22, 15.5, z1 - 0.44, z1 - 0.24, [0.9, 0.68, 0.42], MAT_EMISSIVE);
  g.box(f, 24, -47.5, 16.5, 12.6, -3, z0 - 0.45, shade(stone, 0.85), MAT_STONE, stone, MAT_STONE);
  let last: Vec3 = [23, -53.6, z0 - 0.39];
  for (let i = 1; i <= 30; i++) {
    const y = -53.6 + i * 1.32, next: Vec3 = [23.6 + 2.2 * Math.sin(y * 0.21) + (noise(i, 9) - 0.5) * 1.1, y, (y > -41 ? z0 : z0 - 0.45) + 0.06];
    if (y < -22 || y > -20) g.lineLngLat([...g.lngLatAt(f, last[0], last[1]), last[2] + (y > -21 ? 0.3 : 0)], [...g.lngLatAt(f, next[0], next[1]), next[2] + (y > -21 ? 0.3 : 0)], [0.1, 0.085, 0.07]);
    last = next;
  }
  for (const [x, y, size] of [[21.6, -46, 1.5], [27.8, -50, 1.2], [19.4, -51.3, 1.1], [22.4, -17.6, 1.3], [29.6, -17.9, 1.2], [35.4, -15.5, 1.4]]) {
    const z = y > -40 ? z0 + 0.3 : z0 - 0.45;
    for (const s of [-1, 1]) g.dome(f, x + s * size * 0.52, y + s * 0.12, size * 0.5, size * 0.62, z - 0.1, size * 0.52, 3, 8, shade(stone, 1.05 + s * 0.05), MAT_STONE);
  }
}

/** The cafe's terrace under the long copper roof, which is slit to let light through. */
function terrace(g: GeoBuilder, f: LocalFrame, top: number) {
  g.prism(f, [[-90.4, -29.6], [-74.6, -40], [-74.9, 19], [-83, 13.4]], -4, 0.35, [0.34, 0.32, 0.28], MAT_STONE, [0.38, 0.355, 0.31], MAT_STONE);
  for (let y = -28; y < 12; y += 1.6) {
    const left = -91 + ((y + 30) * 8) / 44 + 1.2;
    g.lineLngLat([...g.lngLatAt(f, left, y), top + 0.08], [...g.lngLatAt(f, -75.6, y), top + 0.08], [0.12, 0.085, 0.065]);
  }
  for (let i = 0; i < 14; i++) {
    const [x, y] = [-85.5 + (i % 2) * 5.4 + noise(i, 2) * 1.6, -27 + i * 2.7];
    g.cylinder(f, x, y, 0.06, 0.06, 0.3, 0.06, 0.06, 1.05, 6, [0.2, 0.2, 0.2], MAT_STEEL);
    g.cylinder(f, x, y, 0.55, 0.55, 1.05, 0.55, 0.55, 1.12, 12, [0.5, 0.48, 0.44], MAT_STEEL);
    for (const s of [-1, 1]) g.box(f, x + s * 0.95, y, 0.45, 0.45, 0.3, 0.8, [0.17, 0.14, 0.12], MAT_STEEL);
  }
}
