import type { Point } from "./catalog";
import { drape, rolling } from "./drape";
import type { GeoBuilder, RGB } from "./landmarks3d";
import { shade } from "./masonry";
import { MAT_EMISSIVE, MAT_STEEL, MAT_STONE, MAT_WATER } from "./materials";
import { tree } from "./planting";

// The sunken garden before the Temple of Music, in metres from the temple: x
// along its front, y behind it. Known (OpenStreetMap): the lawns, the three
// basins, the benches, the lamps and the trees of the south-west quarter. A
// regular grid of pollarded planes and elms fills the bowl (Wikipedia); where
// each stands in the other quarters is a guess, and so are the fountains'
// pedestals. The Rideout Fountain's bronze tiger is left out.
const lawns: Point[][] = [
  [[34.4, -209.8], [36.6, -207.4], [39.2, -201.4], [40.1, -190.5], [39.8, -181.8], [14.5, -181], [11.9, -185.7], [8, -188.3], [8.5, -204], [9.2, -205.1], [12.4, -206.3], [32, -210.8]],
  [[-3.1, -187.4], [-5.4, -185], [-7.2, -181.2], [-33.7, -180.9], [-35.3, -182.6], [-35.5, -186.6], [-33.9, -199.6], [-30.5, -207.8], [-28.3, -210.2], [-25.4, -211], [-15.2, -208.2], [-1.6, -205.6], [0.3, -203.9], [-0.2, -188.6]],
  [[-31.9, -84], [-39.4, -83.9], [-40.3, -84.8], [-40.5, -125.7], [-31.8, -125.4]],
  [[-15.7, -133.2], [-40.7, -134.1], [-40, -146.7], [-35.6, -168.5], [-35.3, -174.4], [-34.2, -175.3], [-6.9, -175], [-5.7, -172.4], [-2.9, -169], [-0.9, -168], [-1.3, -148.4], [-5.4, -146.8], [-9.4, -143.7], [-13, -139.8]],
  [[23.1, -132.8], [21.9, -137.3], [19.7, -140.8], [14.5, -145.7], [7.9, -148.4], [7.9, -149.8], [9.4, -152.6], [7.7, -154.6], [7.1, -167.1], [12.3, -170.8], [15.2, -176], [34.2, -175.1], [39.8, -174.1], [41.4, -161.2], [46.2, -144.6], [46.9, -134.2], [45.8, -133]],
  [[37.9, -77.5], [46.9, -77.1], [47.2, -30.7], [44.6, -29.4], [38, -29.4]],
  [[38.1, -83.5], [37.7, -125.5], [45.9, -125], [46, -123.5], [46.8, -122.7], [47, -84.5], [45.9, -83.6]],
];
const trees: Point[] = [
  [-39, -135], [-39, -123], [-39, -98], [-38, -141], [-38, -111], [-38, -104], [-38, -91], [-38, -86], [-37, -118],
  [-36, -147], [-35, -155], [-34, -162], [-33, -168], [-32, -184], [-32, -135], [-31, -196], [-31, -190], [-31, -174],
  [-31, -141], [-29, -156], [-25, -190], [-24, -195], [-24, -183], [-24, -174], [-24, -169], [-24, -163], [-24, -156],
  [-24, -149], [-24, -143], [-22, -136], [-18, -169], [-18, -163], [-18, -135], [-17, -190], [-17, -174], [-17, -155],
  [-16, -183], [-16, -140], [-13, -145], [-10, -163], [-8, -156], [-8, -150], [-6, -169],
];
const benches: Point[] = [
  [-14.6, -121.1], [-13.4, -138.3], [-13.1, -118.3], [-12.1, -140.1], [-9.9, -142.5], [-8.7, -113.8], [-8.1, -144.3], [-8.1, -85.4], [-7.7, -74.9],
  [-7.5, -183.5], [-6, -173.6], [-5.4, -186.4], [-4.8, -111.6], [-4.5, -88.8], [-4.3, -171], [-3.8, -70.4], [-2.1, -169.2], [-1.9, -188.4],
  [-1.5, -98.6], [-1.4, -103.4], [-0.7, -165.2], [-0.7, -160.7], [-0.5, -151.4], [-0.3, -155.3], [6.7, -165.2], [6.7, -98.5], [7, -160.2],
  [7, -104.1], [7.3, -155.7], [7.5, -150.9], [8.2, -187.9], [8.2, -70.9], [9.1, -169.5], [10.5, -88.1], [10.9, -185.7], [11.1, -171.2],
  [12.3, -112.8], [12.6, -174], [12.6, -146], [12.6, -85.9], [12.7, -75.4], [13.1, -183.2], [15.2, -144.5], [15.2, -114.7], [18.2, -117.7],
  [18.6, -141.2], [20.1, -121], [20.6, -136.6],
];
const lamps: Point[] = [[-39.5, -183.1], [-24.3, -209.1], [-40.4, -173.6], [-46.1, -75.9], [-45.9, -86], [-46.1, -124], [-46.1, -135.2]];
const basins: [number, number, number][] = [[3.4, -80.6, 4.1], [3.5, -129.4, 10.4], [3.5, -178, 4.2]];
const floor: Point[] = [
  [-41, -34], [-41.5, -100], [-41, -140], [-38, -160], [-36, -190], [-32, -212], [-14, -209], [4, -208], [22, -210], [34, -212],
  [40.5, -200], [41, -175], [46, -152], [47.5, -130], [48, -80], [47.5, -34],
];
// Measured ground in tenths of a metre over 71 m, every eight metres.
const ground: number[][] = [
  [39, 30, 12, 12, 15, 21, 24, 24, 22, 18, 13, 11, 12, 11],
  [37, 22, 7, 9, 10, 12, 12, 14, 11, 11, 10, 9, 7, 8],
  [37, 24, 10, 9, 6, 7, 8, 9, 8, 7, 8, 9, 10, 21],
  [36, 27, 10, 7, 3, 3, 3, 6, 3, 1, 4, 8, 15, 28],
  [36, 25, 11, 7, 2, 2, 2, 2, 2, 2, 3, 9, 15, 29],
  [29, 17, 11, 7, 4, 3, 2, 0, 2, 3, 5, 8, 15, 29],
  [33, 21, 12, 7, 4, 3, 3, 1, 2, 2, 3, 8, 14, 28],
  [34, 21, 12, 5, 4, 4, 4, 4, 3, 2, 2, 6, 12, 24],
  [29, 16, 12, 5, 4, 4, 4, 4, 4, 2, 2, 5, 12, 21],
  [30, 16, 11, 5, 5, 5, 5, 5, 5, 4, 4, 6, 10, 19],
  [26, 15, 11, 5, 5, 5, 3, 3, 4, 5, 5, 5, 11, 18],
  [25, 15, 10, 6, 5, 4, 1, 1, 1, 5, 5, 7, 11, 16],
  [15, 15, 12, 6, 5, 4, 1, 1, 3, 5, 5, 7, 12, 14],
  [14, 14, 12, 7, 6, 6, 5, 4, 5, 6, 6, 8, 14, 13],
  [26, 16, 12, 8, 6, 6, 6, 6, 6, 6, 6, 10, 14, 18],
  [28, 17, 13, 8, 7, 6, 6, 6, 6, 6, 6, 10, 14, 21],
  [27, 17, 13, 9, 7, 6, 7, 6, 8, 8, 8, 11, 15, 22],
  [26, 17, 13, 10, 9, 8, 6, 4, 7, 8, 9, 11, 15, 22],
  [28, 16, 14, 10, 9, 8, 7, 5, 8, 8, 9, 11, 15, 22],
  [29, 16, 14, 9, 8, 8, 8, 8, 9, 9, 9, 12, 16, 21],
  [24, 17, 16, 9, 9, 9, 9, 9, 9, 9, 9, 11, 17, 22],
  [18, 15, 15, 10, 10, 9, 9, 9, 10, 9, 9, 13, 18, 21],
  [27, 18, 16, 10, 10, 10, 10, 10, 10, 10, 10, 12, 18, 22],
  [29, 19, 16, 12, 11, 11, 11, 11, 11, 11, 11, 13, 18, 23],
  [28, 19, 16, 11, 11, 12, 12, 12, 12, 12, 11, 12, 18, 23],
];
// The model rests on the ground at its middle, 71.1 m.
const MEAN = 0.1;
const grass: RGB = [0.085, 0.125, 0.075];
const paving: RGB = [0.235, 0.225, 0.205];
const stone: RGB = [0.42, 0.4, 0.355];
const green: RGB = [0.1, 0.13, 0.11];

export function buildMusicConcourse(g: GeoBuilder) {
  const f = g.frame(-122.46857, 37.76985, 131.7);
  const roll = rolling(-52, -220, 8, ground), at = (x: number, y: number) => roll(x, y) / 10 - MEAN;
  drape(g, f, [...floor].reverse(), (x, y) => at(x, y) + 0.12, paving, 6.5, MAT_STONE);
  for (const lawn of lawns) drape(g, f, lawn, (x, y) => at(x, y) + 0.36, grass);

  const planted = [...trees];
  const plant = (p: Point) => {
    if (planted.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) > 4.5)) planted.push(p);
  };
  for (const [x, y] of trees) plant([7 - x, y]);
  for (const x of [-27, -18, 25, 34]) for (let y = -119; y < -44; y += 9) plant([x, y]);
  planted.forEach((p, i) => tree(g, f, p, i, 0.62, at(...p), 1));

  for (const [x, y] of benches) {
    // Each bench has its back to the lawn and looks at the nearest basin.
    const [bx, by] = basins.reduce((a, b) => (Math.hypot(b[0] - x, b[1] - y) < Math.hypot(a[0] - x, a[1] - y) ? b : a));
    const turn = Math.abs(x - bx) < 6 && Math.abs(y - by) > 14 ? (x < bx ? 90 : -90) : (Math.atan2(y - by, x - bx) * 180) / Math.PI - 90;
    const seat = g.frame(...g.lngLatAt(f, x, y), 131.7 + turn), z = at(x, y) + 0.1;
    g.box(seat, 0, 0, 1.7, 0.45, z + 0.32, z + 0.48, green, MAT_STEEL);
    g.panel(seat, [-0.85, 0.25, z + 0.5], [0.85, 0.25, z + 0.5], [0.85, 0.34, z + 0.95], [-0.85, 0.34, z + 0.95], green, MAT_STEEL);
    for (const s of [-0.6, 0.6]) g.panel(seat, [s, -0.18, z - 0.3], [s, 0.18, z - 0.3], [s, 0.18, z + 0.32], [s, -0.18, z + 0.32], green, MAT_STEEL);
  }
  for (const [x, y] of lamps) for (const u of [x, 7 - x]) {
    const z = at(u, y);
    g.cylinder(f, u, y, 0.13, 0.13, z - 1, 0.07, 0.07, z + 3.7, 6, green, MAT_STEEL);
    g.cylinder(f, u, y, 0.16, 0.16, z + 3.7, 0.24, 0.24, z + 4.2, 8, [0.95, 0.76, 0.48], MAT_EMISSIVE, green, MAT_STEEL);
  }
  for (const [x, y, r] of basins) fountain(g, f, x, y, r, at(x, y));
}

/** A round stone basin with a pedestal, a bowl and a plume of water. */
function fountain(g: GeoBuilder, f: ReturnType<GeoBuilder["frame"]>, x: number, y: number, r: number, z: number) {
  const water: RGB = [0.11, 0.17, 0.19], big = r > 6, n = big ? 40 : 24, rim = 0.45;
  const ring = (k: number, radius: number): Point => [x + radius * Math.cos((k * 2 * Math.PI) / n), y + radius * Math.sin((k * 2 * Math.PI) / n)];
  for (let k = 0; k < n; k++) {
    const [a, b, c, d] = [ring(k, r + rim), ring(k + 1, r + rim), ring(k + 1, r), ring(k, r)];
    g.panel(f, [...a, z - 1], [...b, z - 1], [...b, z + 0.75], [...a, z + 0.75], shade(stone, 0.9), MAT_STONE);
    g.panel(f, [...d, z + 0.75], [...c, z + 0.75], [...c, z - 1], [...d, z - 1], shade(stone, 0.7), MAT_STONE);
    g.panel(f, [...a, z + 0.75], [...b, z + 0.75], [...c, z + 0.75], [...d, z + 0.75], shade(stone, 1.1), MAT_STONE);
  }
  g.deck(f, Array.from({ length: n }, (_, k) => ring(k, r)), z + 0.5, water, MAT_WATER);
  const s = big ? 1.35 : 0.8;
  if (big) g.cylinder(f, x, y, 2.9, 2.9, z, 2.7, 2.7, z + 1, 16, shade(stone, 0.92), MAT_STONE, stone, MAT_STONE);
  const foot = z + (big ? 1 : 0.1);
  g.cylinder(f, x, y, 0.75 * s, 0.75 * s, foot, 0.42 * s, 0.42 * s, foot + 1.9 * s, 12, stone, MAT_STONE);
  g.cylinder(f, x, y, 0.45 * s, 0.45 * s, foot + 1.9 * s, 1.9 * s, 1.9 * s, foot + 2.5 * s, 20, shade(stone, 1.05), MAT_STONE, water, MAT_WATER);
  g.cylinder(f, x, y, 0.16 * s, 0.16 * s, foot + 2.5 * s, 0.05, 0.05, foot + 4.1 * s, 6, [0.5, 0.55, 0.57], MAT_WATER);
}
