import type { Point } from "./catalog";
import { rolling } from "./drape";
import { layOut } from "./gardenPlan";
import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB } from "./landmarks3d";
import { along, band, bar, grow, openings, ribbons, shade } from "./masonry";
import { MAT_GLASS_MOD, MAT_STEEL, MAT_STONE } from "./materials";

/**
 * The buildings round the children's garden on the roof of Moscone South: the
 * Children's Creativity Museum, the ice rink, the bowling centre, the child
 * development center with its three small courts, the covered walk round the
 * lawn and the footbridge to Folsom Street. The names, the lift and the walks
 * come from OpenStreetMap, outlines and heights from the city's survey.
 * Everything else is a guess and kept plain: walls, windows and shades, posts, roof lights, and the grass and
 * trees in the south corner.
 */
export const yerbaSouth: typeof LANDMARK_BUILDERS = [["Yerba Buena south block", block]];

const LAND = rolling(-110, -155, 10, [
  [5.4, 5.4, 5.5, 5.6, 5.8, 5.9, 6, 6.1, 6.1, 6.2, 6.4, 6.5, 6.6, 6.8, 6.8, 6.9, 7, 7.1],
  [5.3, 5.7, 6.3, 5.7, 6, 6.5, 6.1, 6.8, 7.5, 5.9, 5.8, 5.9, 6, 6, 6.3, 7.9, 8.2, 7.2],
  [5.9, 7, 10, 11.3, 11.7, 12.2, 12.7, 14, 14.3, 9.5, 6.6, 6.2, 6.1, 6, 8.1, 11.7, 13.1, 11.6],
  [5.2, 6.1, 10.5, 13.3, 14.3, 14.6, 14.5, 14.5, 14.4, 11.6, 9.4, 8.1, 8.1, 8.3, 9.3, 12.1, 13.8, 13.1],
  [5.4, 5.8, 10.8, 13.1, 14.5, 14.5, 14.5, 14.5, 14.5, 13.8, 11.4, 10.1, 10.1, 10.4, 11.4, 12.7, 13.8, 13.7],
  [5.9, 6.8, 10.4, 13.3, 14.5, 14.5, 14.5, 14.5, 14.5, 14.5, 13.5, 12.2, 12.2, 12.5, 13.2, 14, 13.9, 13.9],
  [6.3, 6.8, 10.6, 12.9, 14.5, 14.5, 14.5, 14.5, 14.6, 14.8, 14.4, 14.1, 14.2, 14.2, 14.4, 14.4, 13.9, 13.9],
  [6.7, 7.3, 10.6, 13.9, 14.5, 14.5, 14.6, 14.6, 14.6, 15, 15.2, 15.2, 14.9, 14.9, 14.5, 14.3, 13.9, 13.9],
]);
/** Height of the terrace over the sea, where the model stands. */
const GROUND = 14.5;
const over = (up: number) => (x: number, y: number) => LAND(x, y) - GROUND + 0.35 + up;

const sand: RGB = [0.47, 0.44, 0.385], zinc: RGB = [0.37, 0.39, 0.4], clay: RGB = [0.4, 0.27, 0.2], roof: RGB = [0.33, 0.33, 0.32], steel: RGB = [0.24, 0.26, 0.27], glass: RGB = [0.12, 0.17, 0.19];

const MUSEUM: Point[] = [
  [-81.8, -26.3], [-81.9, -18.5], [-75.4, -18.3], [-72.4, -19.7], [-71.3, -16.2], [-69.3, -13.5], [-66.4, -11.3], [-63.1, -10.3], [-59.8, -10.3], [-56.4, -11.3], [-53.8, -13.3], [-51.6, -16.2], [-50.6, -19.5], [-50.6, -22.8], [-51.6, -26.2], [-53.4, -28.7],
  [-51.1, -30.7], [-59.4, -37.3], [-61.1, -46.3], [-59.6, -51.2], [-58.1, -53.3], [-52.9, -57.5], [-51.3, -59.8], [-49.6, -64.8], [-49.9, -67.8], [-52.3, -75.5], [-85.9, -75.5], [-85.9, -73.2], [-87.3, -69.8], [-85.9, -65.2], [-85.9, -62.8], [-83.8, -62.7],
  [-85.6, -59.2], [-85.8, -55.3], [-83.8, -51.5], [-85.9, -51.5], [-86.9, -44.2], [-85.6, -38.8], [-83.8, -38.7], [-85.6, -34.8], [-85.6, -30.8],
];
const RINK: Point[] = [[-22.6, -95.8], [-24.1, -140.4], [44.9, -140.7], [45.3, -95.9]];
const BOWLING: Point[] = [[-64.3, -97], [-55.5, -97], [-54.3, -134.5], [-30.6, -134.5], [-30.4, -99], [-32.4, -97.3], [-36.9, -96.2], [-41.8, -93.7], [-46.6, -88.5], [-48.9, -83.4], [-54.1, -83.4], [-57, -85.7], [-64.3, -86.8]];
const CARE: Point[] = [
  [-83.9, -81.5], [-84.3, -90.2], [-85.9, -90.2], [-86.9, -97.2], [-85.9, -102.8], [-82.8, -103], [-82.8, -105], [-84.4, -106.7], [-84.9, -109.5], [-82.8, -112.7], [-82.6, -114.8], [-86.1, -114.7], [-85.8, -117], [-86.9, -118.8], [-87.3, -122.2], [-86.1, -127.3], [-82.8, -127.3], [-82.8, -129.3], [-84.4, -131.3], [-84.8, -135.1], [-82.8, -135], [-82.8, -140.7],
  [-57.1, -140.7], [-56.9, -126.8], [-60.1, -127], [-60.1, -115.3], [-56.9, -115.2], [-56.9, -105.5], [-64.3, -105.5], [-64.3, -114.8], [-66.3, -114.8], [-66.3, -118.5], [-68.8, -119.3], [-69.6, -121.5], [-68.3, -123.5], [-66.4, -123.7], [-66.4, -127.7], [-64.3, -127.5], [-64.3, -132.5], [-67.4, -132.7], [-68.1, -130.7], [-69.9, -129.8],
  [-71.6, -123.5], [-70.4, -121.7], [-71.4, -119], [-70.4, -115], [-72.1, -109], [-70.3, -102.8], [-71.4, -99], [-70.3, -97.2], [-71.8, -94.3], [-73.4, -94], [-73.3, -89.8], [-75.4, -89.7], [-75.9, -84.2], [-80.9, -84.2], [-80.9, -81.8],
];
/** Courts cut into the child development center. */
const COURTS: Point[][] = [[[-75.6, -103.5], [-73.3, -103.5], [-73.1, -99.3], [-71.9, -102.8], [-73.8, -109], [-73.4, -114.3], [-75.6, -114.2]], [[-75.8, -132.3], [-72.6, -132.5], [-71.4, -130.3], [-73.3, -123.8], [-73.4, -128], [-75.8, -128]]];

/** Walls with a top edge and a roof a little lower. */
function shell(g: GeoBuilder, f: LocalFrame, ring: Point[], foot: number, top: number, color: RGB, lid = roof) {
  g.prism(f, ring, foot, top - 0.5, color, MAT_STONE, lid, MAT_STONE);
  const inner = grow(ring, -0.45);
  ring.forEach((a, i) => {
    const j = (i + 1) % ring.length, [b, c, d] = [ring[j], inner[j], inner[i]];
    g.panel(f, [...a, top - 0.5], [...b, top - 0.5], [...b, top], [...a, top], color, MAT_STONE);
    g.panel(f, [...a, top], [...b, top], [...c, top], [...d, top], shade(color, 1.15), MAT_STONE);
    g.panel(f, [...c, top - 0.5], [...d, top - 0.5], [...d, top], [...c, top], shade(color, 0.8), MAT_STONE);
  });
}

/** Panes set on one wall of an outline, between slim posts. */
function windows(g: GeoBuilder, f: LocalFrame, a: Point, b: Point, z: Point, bay: number, ends = 0.8) {
  const { wall, span } = along(g, f, a, b);
  if (span < 2 * ends + 1) return;
  openings(g, wall, [ends, span - ends], z, { columns: Math.max(1, Math.round((span - 2 * ends) / bay)), rows: 1, wide: 0.9, tall: 0.92, deep: 0.12, color: steel, mat: MAT_STEEL, lit: 0.35, glass });
}
/** The same, held just off the wall so that the panes show. */
const lifted = (a: Point, b: Point, by = 0.2): [Point, Point] => {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]), n: Point = [((b[1] - a[1]) / long) * by, ((a[0] - b[0]) / long) * by];
  return [[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]]];
};

/** A thin roof between two lines, on posts. */
function canopy(g: GeoBuilder, f: LocalFrame, far: Point[], near: Point[], z: number, foot: (x: number, y: number) => number, every = 1) {
  g.prism(f, [...far, ...near.slice().reverse()], z - 0.3, z, zinc, MAT_STEEL, shade(zinc, 1.1), MAT_STEEL);
  for (let i = 0; i < far.length; i += every) for (const [p, q] of [[far[i], near[i]], [near[i], far[i]]]) {
    const [x, y] = [p[0] + (q[0] - p[0]) * 0.14, p[1] + (q[1] - p[1]) * 0.14];
    g.box(f, x, y, 0.3, 0.3, foot(x, y) - 0.3, z - 0.3, steel, MAT_STEEL);
  }
}

function block(g: GeoBuilder) {
  const f = g.frame(-122.4015, 37.7838, 45), ccw = (ring: Point[]) => (ring.reduce((n, [x, y], i) => n + x * ring[(i + 1) % ring.length][1] - y * ring[(i + 1) % ring.length][0], 0) > 0 ? ring : ring.slice().reverse());
  south(g, f);

  // The museum: a curved shell with windows low down, and a tall front to the lawn.
  const museum = ccw(MUSEUM);
  shell(g, f, museum, -5, 9.6, sand);
  band(g, f, museum, 0.18, 6.6, 6.95, shade(sand, 1.18));
  museum.forEach((a, i) => {
    const b = museum[(i + 1) % museum.length], mid: Point = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], [p, q] = lifted(a, b), lawn = mid[0] > -62 && mid[1] < -30.5;
    if (lawn) windows(g, f, p, q, [0.7, 6.2], 2.2, 0.35);
    else if (mid[0] < -80 || mid[1] > -14) windows(g, f, p, q, [2.6, 5], 2.2, 0.7);
  });
  for (const [x, y, w, d, h] of [[-72, -66, 9, 7, 1.7], [-72, -52, 5, 5, 1.3], [-76, -38, 6, 4, 1.5], [-63, -20, 4, 4, 1.2]])
    g.box(f, x, y, w, d, 9.05, 9.6 + h, shade(zinc, 0.95), MAT_STEEL, shade(zinc, 1.2), MAT_STEEL);

  // The rink: a big plain hall, glazed high up toward the garden, with roof lights.
  const rink = ccw(RINK), high = 10.6;
  shell(g, f, rink, -10.5, high, zinc, shade(roof, 1.05));
  rink.forEach((a, i) => {
    const b = rink[(i + 1) % rink.length], [p, q] = lifted(a, b), { wall, span } = along(g, f, p, q), garden = a[1] > -100 && b[1] > -100, street = a[1] < -130 && b[1] < -130;
    if (garden) openings(g, wall, [3, span - 3], [4.2, 8.8], { columns: 14, rows: 1, wide: 0.92, tall: 0.94, deep: 0.12, color: steel, mat: MAT_STEEL, lit: 0.45, glass });
    if (street) ribbons(g, wall, [3, span - 3], [-4.5, 7], 2, 4.6, { color: shade(zinc, 0.9), tall: 0.42, deep: 0.14, lit: 0.2, glass });
    const n = Math.round(span / 4.8);
    for (let k = 0; k <= n; k++) bar(g, wall, [Math.max(0, (k * span) / n - 0.16), Math.min(span, (k * span) / n + 0.16)], [-10, high - 0.6], 0.3, shade(zinc, 0.82), MAT_STEEL, 0.2);
  });
  for (let k = 0; k < 5; k++) {
    const x = -13 + k * 12;
    for (const s of [-1, 1]) g.panel(f, [x + s * 1.5, -132, high - 0.4], [x + s * 1.5, -104, high - 0.4], [x, -104, high + 0.9], [x, -132, high + 0.9], [0.23, 0.29, 0.31], MAT_GLASS_MOD);
    for (const y of [-132, -104]) g.tri(f, [x - 1.5, y, high - 0.4], [x + 1.5, y, high - 0.4], [x, y, high + 0.9], steel, MAT_STEEL);
  }
  for (const [x, y, w, d] of [[-17, -100, 6, 4], [38, -100, 7, 4], [38, -136, 6, 4]]) g.box(f, x, y, w, d, high - 0.55, high + 1.6, shade(zinc, 0.85), MAT_STEEL, zinc, MAT_STEEL);

  // Bowling: low, in a warmer colour, its curved glass front to the lawn.
  const bowling = ccw(BOWLING);
  shell(g, f, bowling, -4, 5.7, clay, shade(roof, 0.9));
  bowling.forEach((a, i) => {
    const b = bowling[(i + 1) % bowling.length], [p, q] = lifted(a, b);
    if (a[1] > -98.5 && b[1] > -98.5 && a[0] > -49.5 && b[0] > -49.5) windows(g, f, p, q, [0.7, 4.4], 1.9, 0.3);
    else if (a[1] < -130 && b[1] < -130) windows(g, f, p, q, [1.2, 3.8], 3, 1.5);
  });
  for (const [x, y, w, d] of [[-42, -108, 5, 4], [-42, -122, 5, 4], [-36, -102, 3, 3]]) g.box(f, x, y, w, d, 5.15, 7, shade(zinc, 0.9), MAT_STEEL, shade(zinc, 1.1), MAT_STEEL);

  // The child development center: low scalloped walls round small courts.
  const care = ccw(CARE);
  shell(g, f, care, -6, 5, shade(sand, 1.1), shade(roof, 1.12));
  care.forEach((a, i) => {
    const b = care[(i + 1) % care.length], [p, q] = lifted(a, b);
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 4.4) windows(g, f, p, q, [1.1, 3.5], 1.9, 0.5);
  });
  for (const court of COURTS) {
    g.deck(f, court, 4.62, [0.12, 0.17, 0.08], MAT_STONE);
    band(g, f, court, 0.12, 4.4, 4.56, shade(sand, 0.8));
  }

  // The covered walk: round the lawn on the east, along the museum on the west.
  const turn = (r: number, n = 14): Point[] => Array.from({ length: n + 1 }, (_, i) => {
    const t = ((-80 + (168 * i) / n) * Math.PI) / 180;
    return [-27 + Math.cos(t) * r, -67.5 + Math.sin(t) * r];
  });
  canopy(g, f, turn(25.2), turn(22.2), 5.2, over(0));
  canopy(g, f, [[-52.4, -31.8], [-59.2, -37.6], [-60.8, -46.3], [-59.3, -51], [-52.8, -57.2], [-49.4, -64.8], [-52, -75.3]], [[-49.8, -35], [-56.3, -39.2], [-57.9, -45.5], [-56.6, -50.5], [-49.9, -56.5], [-46.4, -65.3], [-48.9, -77.2]], 5.45, over(0));
  bridge(g, f);
}

/** The footbridge that runs out to Folsom Street, and its lift. */
function bridge(g: GeoBuilder, f: LocalFrame) {
  const concrete = shade(sand, 0.85);
  const [west, east, z]: [Point[], Point[], number] = [[[-30, -147], [-30, -136]], [[-24.8, -147], [-24.8, -136]], 0.35];
  g.prism(f, [...east, ...west.slice().reverse()], z - 0.9, z, concrete, MAT_STONE, shade(sand, 0.95), MAT_STONE);
  for (const [a, b] of [west, east]) {
    const { wall, span } = along(g, f, a, b);
    g.box(wall, span / 2, 0, span, 0.24, z + 1.02, z + 1.16, steel, MAT_STEEL);
    for (let k = 0; k < 5; k++) g.box(wall, (k + 0.5) * (span / 5), 0, 0.24, 0.24, z, z + 1.02, steel, MAT_STEEL);
    g.panel(wall, [0, 0, z + 0.12], [span, 0, z + 0.12], [span, 0, z + 0.95], [0, 0, z + 0.95], shade(steel, 0.7), MAT_STEEL);
  }
  for (const y of [-145.5, -138]) g.box(f, -27.4, y, 3, 0.9, -11, -0.55, shade(concrete, 0.85), MAT_STONE);
  g.box(f, -32.1, -139.6, 3.2, 3.2, -10, 3.6, shade(zinc, 0.9), MAT_STEEL, zinc, MAT_STEEL);
}

/** The south corner: paving, grass along the ramp, a walk and some trees. */
function south(g: GeoBuilder, f: LocalFrame) {
  const lawns: Point[][] = [[[-96.4, -140], [-89.4, -140], [-88.4, -124], [-88.2, -108.2], [-96.4, -108.2]]];
  const beds: Point[][] = [[[-80.6, -146.4], [-63, -146.4], [-63, -142], [-80.6, -142]]];
  const trees: Point[] = [[-93.2, -112], [-91.6, -119], [-94, -126], [-91.8, -133], [-94, -138.6], [-77, -144.2], [-67.5, -144.4], [-51, -139.4], [-43, -139.4]];
  layOut(g, f, {
    park: [[[-97.5, -146.6], [-55, -146.6], [-54.6, -141], [-30.4, -141], [-30.4, -94.3], [-97.5, -94.3]]], paved: true, lawns, beds, trees, half: 1.2, fine: 6, size: 0.85, apart: 2.4,
    walks: [[[-98.3, -138.4], [-97.4, -94.5]], [[-61.5, -88], [-61, -104]]], taken: lawns,
    walls: [[[-99.7, -60.9], [-100, -122.4], [-102.5, -124], [-108.4, -123.9]], [[-55, -141], [-31, -141]]],
  }, over);
}
