import type { Point } from "./catalog";
import { doloresStreet } from "./doloresStreet";
import { drape } from "./drape";
import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB, Vec3 } from "./landmarks3d";
import { along, band, bar, facade, grow, noise, openings, shade, stairs } from "./masonry";
import { MAT_EMISSIVE, MAT_FOLIAGE, MAT_STEEL, MAT_STONE } from "./materials";
import { palm, tree } from "./planting";
import { clay as fired, tiled } from "./tileRoofs";

/**
 * Mission Dolores: the adobe chapel of 1791, the city's oldest building, and
 * the basilica of 1918 beside it. Known: both outlines, the chapel's measured
 * height, its four thick columns under a balcony with six small ones and three
 * bells; the basilica's stucco, its tiled cross gable with two domes, its two
 * unequal towers and the Churrigueresque ornament of 1926; the graveyard to
 * the south. Guessed: the heights of the towers and which one is taller, the
 * pattern of the ornament, every window, and the garden's planting.
 */
export const missionDolores: typeof LANDMARK_BUILDERS = [
  ["Mission Dolores Basilica", basilica],
  ["Mission Dolores", chapel],
  ["Mission Dolores garden", garden],
  ...doloresStreet,
];

const frame = (g: GeoBuilder) => g.frame(-122.4269, 37.76425, 4.5);
const rect = (x0: number, x1: number, y0: number, y1: number): Point[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const clay = shade(fired, 0.84);
const cream: RGB = [0.56, 0.515, 0.43];
const carved = shade(cream, 1.14);
const lime: RGB = [0.62, 0.6, 0.55];
const wood: RGB = [0.17, 0.095, 0.055];
const bronze: RGB = [0.2, 0.19, 0.14];
const dark: RGB = [0.05, 0.05, 0.06];
const stained: RGB = [0.1, 0.12, 0.2];
/** The street falls to the east. */
const ground = (x: number, y: number) => 0.45 - 0.029 * x + 0.02 * (y + 20);

function basilica(g: GeoBuilder) {
  const f = frame(g), wall = { color: cream, arch: true, deep: 0.45, glass: stained, lamp: [0.72, 0.42, 0.26] as RGB, lit: 0.4 };
  const plinth = (ring: Point[], top = 1.6) => g.prism(f, grow(ring, 0.25), -4, top, shade(cream, 0.82), MAT_STONE, cream, MAT_STONE);
  // The nave, its lower aisles and the wide west end round the crossing.
  const [aisles, nave, west] = [rect(3.6, 20.4, 3.1, 23.6), rect(5.1, 23.7, 6.85, 20.2), rect(-19.9, 4.9, -0.2, 27.6)];
  for (const ring of [aisles, west]) plinth(ring, ring === west ? 1.6 : 1.2);
  facade(g, f, aisles, [1.2, 7.6], 4.8, 1, { ...wall, wide: 0.3, tall: 0.6 });
  band(g, f, aisles, 0.35, 7.6, 8.1, carved);
  // The aisles' roofs lean on the nave.
  for (const [low, high] of [[2.75, 6.65], [24.05, 20.4]]) {
    const [a, b, c, d]: Vec3[] = [[5, low, 8.12], [19.4, low, 8.12], [19.4, high, 9.7], [5, high, 9.7]];
    if (low < high) g.panel(f, a, b, c, d, clay, MAT_STONE);
    else g.panel(f, b, a, d, c, clay, MAT_STONE);
  }
  facade(g, f, nave, [8.1, 13.2], 4, 1, { ...wall, wide: 0.42, tall: 0.62 });
  tiled(g, f, [3.6, 6.85, 23.7, 20.2], 13.2, 3.6, { color: clay, eaves: 0.7, wall: cream });
  facade(g, f, west, [1.6, 7.4], 5, 1, { ...wall, wide: 0.24, tall: 0.6, lit: 0.2 });
  facade(g, f, west, [7.4, 13], 5, 1, { ...wall, wide: 0.42, tall: 0.7 });
  tiled(g, f, [-19.9, -0.2, 4.9, 27.6], 13, 4.4, { color: clay, eaves: 0.75, wall: cream });
  // The sacristy and the round apse.
  const sacristy = rect(-30, -18.6, -5.6, 1.2), choir = rect(-30, -18.6, 8.2, 27.3);
  for (const ring of [sacristy, choir]) {
    plinth(ring, 1.35);
    facade(g, f, ring, [1.35, 8], 4.4, 1, { ...wall, wide: 0.28, tall: 0.55, lit: 0.2 });
    tiled(g, f, [ring[0][0], ring[0][1], ring[2][0], ring[2][1]], 8, 2.2, { color: clay, eaves: 0.6, wall: cream });
  }
  g.cylinder(f, -30.1, 13.8, 4.6, 6.2, -4, 4.6, 6.2, 9.4, 14, cream, MAT_STONE, clay, MAT_STONE);
  g.dome(f, -30.1, 13.8, 4.9, 6.5, 9.4, 2.2, 4, 14, shade(clay, 0.95), MAT_STONE);

  crossing(g, f, -8.4, 13.7, 5.4, 13.6, 5.4);
  crossing(g, f, 12.6, 13.5, 2.5, 15.2, 2.4);
  front(g, f);
  tower(g, f, 4.6, [14.2, 21.6, 26.4], true);
  tower(g, f, 22.4, [14.2, 20.2, 20.2], false);
  // Steps along the whole front, up from Dolores Street.
  const { wall: street } = along(g, f, [31.6, 1.6], [31.6, 25.4]);
  stairs(g, street, [0.4, 23.4], [0, 4.2], [-0.7, 1.6], 11, [0.4, 0.385, 0.35], -4);
}

const turned = (cx: number, cy: number, r: number, n = 8): Point[] =>
  Array.from({ length: n }, (_, i) => [cx + r * Math.cos(((i + 0.5) / n) * 2 * Math.PI), cy + r * Math.sin(((i + 0.5) / n) * 2 * Math.PI)]);

/** A dome of tiles on an eight-sided drum, with a lantern. */
function crossing(g: GeoBuilder, f: LocalFrame, x: number, y: number, r: number, z: number, high: number) {
  const drum = turned(x, y, r), top = z + r * 1.15;
  facade(g, f, drum, [z, top], r * 0.76, 1, { color: cream, arch: true, wide: 0.42, tall: 0.4, deep: 0.35, glass: stained, lit: 0 });
  band(g, f, drum, r * 0.09, top, top + 0.5, carved);
  g.dome(f, x, y, r * 0.98, r * 0.98, top + 0.5, high * 0.8, 6, 16, clay, MAT_STONE);
  lantern(g, f, x, y, r * 0.19 + 0.1, top + 0.3 + high * 0.8);
}

function lantern(g: GeoBuilder, f: LocalFrame, x: number, y: number, r: number, z: number) {
  g.cylinder(f, x, y, r, r, z, r * 0.9, r * 0.9, z + r * 2, 8, carved, MAT_STONE);
  g.cylinder(f, x, y, r * 1.2, r * 1.2, z + r * 2, 0.05, 0.05, z + r * 3.6, 8, clay, MAT_STONE);
  g.box(f, x, y, 0.2, 0.2, z + r * 3.4, z + r * 3.4 + 1.7, bronze, MAT_STEEL);
  g.box(f, x, y, 0.16, 0.95, z + r * 3.4 + 0.95, z + r * 3.4 + 1.15, bronze, MAT_STEEL);
}

/** The west front of Spain, facing east: a carved frame over two storeys. */
function front(g: GeoBuilder, f: LocalFrame) {
  const { wall: w, span } = along(g, f, [25.6, 7.9], [25.6, 19.1]), mid = span / 2;
  const at = (x: number, y: number): LocalFrame => ({ ...g.frame(...g.lngLatAt(w, x, y), 0), cos: w.cos, sin: w.sin });
  const face = (z0: number, z1: number) => g.panel(w, [0, 0, z0], [span, 0, z0], [span, 0, z1], [0, 0, z1], cream, MAT_STONE);
  face(-2, 15.6);
  // The gable swings up in curves to a cross.
  const curve = [[0, 15.6], [0.9, 16.9], [2.2, 17.3], [2.7, 18.7], [3.9, 19.4], [mid, 20.3]];
  for (let i = 0; i < curve.length - 1; i++) for (const s of [0, 1]) {
    const [a, b] = [curve[i], curve[i + 1]].map(([x, z]) => [s ? span - x : x, z]);
    const [l, r] = s ? [b, a] : [a, b];
    g.panel(w, [l[0], 0, 15.6], [r[0], 0, 15.6], [r[0], 0, r[1]], [l[0], 0, l[1]], cream, MAT_STONE);
    g.panel(w, [r[0], 0.9, 15.6], [l[0], 0.9, 15.6], [l[0], 0.9, l[1]], [r[0], 0.9, r[1]], shade(cream, 0.85), MAT_STONE);
    g.panel(w, [l[0], -0.35, l[1]], [r[0], -0.35, r[1]], [r[0], 1.1, r[1]], [l[0], 1.1, l[1]], carved, MAT_STONE);
    g.panel(w, [l[0], -0.35, l[1] - 0.5], [r[0], -0.35, r[1] - 0.5], [r[0], -0.35, r[1]], [l[0], -0.35, l[1]], carved, MAT_STONE);
  }
  g.box(w, mid, 0.4, 0.24, 0.24, 20.2, 22.4, bronze, MAT_STEEL);
  g.box(w, mid, 0.4, 1.2, 0.2, 21.3, 21.56, bronze, MAT_STEEL);

  // The portal: three round arches, one within the other, over dark doors.
  const arch = (half: number, y: number, z0: number, spring: number, thick: number, tone: number) => {
    const steps = 12, p = (r: number, k: number, d: number): Vec3 => [mid - r * Math.cos((k / steps) * Math.PI), d, spring + r * Math.sin((k / steps) * Math.PI)];
    for (const s of [-1, 1]) bar(g, w, s < 0 ? [mid - half - thick, mid - half] : [mid + half, mid + half + thick], [z0, spring], -y, shade(carved, tone));
    for (let k = 0; k < steps; k++) {
      g.panel(w, p(half, k, y), p(half, k + 1, y), p(half + thick, k + 1, y), p(half + thick, k, y), shade(carved, tone * (k % 2 ? 0.95 : 1.05)), MAT_STONE);
      g.panel(w, p(half + thick, k, y), p(half + thick, k + 1, y), p(half + thick, k + 1, 0), p(half + thick, k, 0), shade(carved, tone * 0.9), MAT_STONE);
      g.panel(w, p(half, k, 0), p(half, k + 1, 0), p(half, k + 1, y), p(half, k, y), shade(carved, tone * 0.7), MAT_STONE);
    }
  };
  arch(2.75, -1.1, 1.62, 5.3, 0.5, 1);
  arch(2.1, -0.7, 1.72, 5.1, 0.45, 0.88);
  g.panel(w, [mid - 2.05, -0.2, 1.6], [mid + 2.05, -0.2, 1.6], [mid + 2.05, -0.2, 5], [mid - 2.05, -0.2, 5], wood, MAT_STONE);
  for (const x of [-1.05, 0, 1.05]) bar(g, w, [mid + x - 0.09, mid + x + 0.09], [1.64, 4.98], 0.42, shade(wood, 0.55));
  for (let k = 0; k < 10; k++) {
    const p = (i: number): Vec3 => [mid - 2.05 * Math.cos((i / 10) * Math.PI), -0.24, 5.1 + 2.05 * Math.sin((i / 10) * Math.PI)];
    g.tri(w, [mid, -0.24, 5.1], p(k), p(k + 1), k % 2 ? [0.4, 0.26, 0.15] : [0.34, 0.21, 0.13], MAT_EMISSIVE);
  }
  // Pairs of columns, thick with carving, carry the ledge and the window above.
  const pillar = (x: number, z: number, high: number, r: number) => {
    const s = at(x, z > 5 ? -0.8 : -0.95);
    g.box(s, 0, 0, r * 2.6, r * 2.6, z, z + high * 0.14, carved, MAT_STONE);
    const sizes = [0.8, 0.62, 1, 0.7, 1.05, 0.6, 0.78];
    for (let i = 0; i < sizes.length; i++) {
      const [a, b] = [i, i + 1].map((k) => z + high * (0.14 + (0.76 * k) / sizes.length)), next = sizes[i + 1] ?? 0.9;
      g.cylinder(s, 0, 0, r * sizes[i], r * sizes[i], a, r * next, r * next, b, 8, shade(carved, i % 2 ? 0.94 : 1.06), MAT_STONE);
    }
    g.box(s, 0, 0, r * 2.5, r * 2.5, z + high * 0.9, z + high, carved, MAT_STONE);
  };
  for (const s of [-1, 1]) for (const x of [3.8, 4.75]) pillar(mid + s * x, 1.61, 7.3, 0.29);
  bar(g, w, [0.3, span - 0.3], [8.66, 9.4], 1.6, carved);
  bar(g, w, [0.6, span - 0.6], [9.2, 9.75], 1.4, shade(carved, 0.92));
  openings(g, at(mid, -0.3), [-1.25, 1.25], [10.2, 14.3], { color: cream, columns: 1, rows: 1, arch: true, wide: 0.72, tall: 0.88, deep: 0.35, lit: 1, lamp: [0.5, 0.31, 0.2] });
  for (const s of [-1, 1]) {
    for (const x of [1.85, 2.75]) pillar(mid + s * x, 9.55, 5, 0.25);
    // Urns stand over the outer columns, scrolls of ornament between.
    const u = at(mid + s * 4.45, -0.75);
    g.cylinder(u, 0, 0, 0.26, 0.26, 9.7, 0.42, 0.42, 10.6, 8, carved, MAT_STONE);
    g.cylinder(u, 0, 0, 0.42, 0.42, 10.6, 0.08, 0.08, 11.9, 8, carved, MAT_STONE);
  }
  bar(g, w, [mid - 3.3, mid + 3.3], [14.34, 14.95], 1.55, carved);
  for (let i = 0; i < 22; i++) {
    const s = i % 2 ? 1 : -1, k = Math.floor(i / 2), r = 0.2 + 0.16 * noise(i, 4), up = 15 + noise(k, 1) * 0.2 + k * 0.27;
    const x = mid + s * (3 - k * 0.27) * (0.9 + 0.1 * noise(k, 8));
    g.dome(at(x, -0.35 - 0.02 * i), 0, 0, r, r, up, r * 1.7, 3, 6, shade(carved, 0.92 + 0.16 * noise(i, 2)), MAT_STONE);
  }
  // A shield in the gable.
  g.cylinder(at(mid, -0.3), 0, 0, 0.75, 0.22, 15.1, 0.95, 0.3, 17.3, 10, shade(carved, 1.05), MAT_STONE);
}

/** Plain below, carved above: one tower has a second stage, the other a dome at once. */
function tower(g: GeoBuilder, f: LocalFrame, y: number, [shaft, bells, upper]: number[], tall: boolean) {
  const x = 23, half = 3.25, ring = rect(x - half, x + half, y - half, y + half);
  const open = { color: cream, arch: true, deep: 0.6, lit: 0, glass: dark };
  g.prism(f, grow(ring, 0.25), -4, 1.4, shade(cream, 0.82), MAT_STONE, cream, MAT_STONE);
  facade(g, f, ring, [1.4, 8.6], half * 2, 1, { ...open, wide: 0.16, tall: 0.42, deep: 0.4, glass: stained });
  band(g, f, ring, 0.18, 8.6, 8.95, carved);
  facade(g, f, ring, [8.95, shaft], half * 2, 1, { ...open, wide: 0.12, tall: 0.5, deep: 0.8 });
  band(g, f, ring, 0.35, shaft, shaft + 0.4, carved);
  band(g, f, ring, 0.6, shaft + 0.4, shaft + 0.75, shade(carved, 1.06));
  const stage = grow(ring, -0.45);
  facade(g, f, stage, [shaft + 0.75, bells], 4, 1, { ...open, wide: 0.4, tall: 0.84, deep: 0.7 });
  const posts = (r: number, size: number, z0: number, z1: number) => {
    for (const [px, py] of turned(x, y, r * Math.SQRT2, 4)) {
      const mid = (z0 + z1) / 2;
      g.cylinder(f, px, py, size, size, z0, size * 0.72, size * 0.72, mid, 8, carved, MAT_STONE);
      g.cylinder(f, px, py, size * 0.72, size * 0.72, mid, size * 1.05, size * 1.05, z1, 8, shade(carved, 1.05), MAT_STONE);
    }
  };
  posts(half - 0.35, 0.5, shaft + 0.7, bells + 0.02);
  // The bells hang in the open arches.
  for (const [dx, dy] of [[1, 0], [0, 1], [0, -1]]) {
    const [bx, by] = [x + dx * (half - 0.75), y + dy * (half - 0.75)], z = bells - 2.6;
    g.cylinder(f, bx, by, 0.62, 0.62, z - 1.2, 0.3, 0.3, z, 10, bronze, MAT_STEEL);
  }
  band(g, f, stage, 0.4, bells, bells + 0.4, carved);
  band(g, f, stage, 0.7, bells + 0.4, bells + 0.8, shade(carved, 1.06));
  // Pinnacles over the corners.
  for (const [px, py] of turned(x, y, (half - 0.35) * Math.SQRT2, 4)) {
    g.cylinder(f, px, py, 0.42, 0.42, bells + 0.75, 0.3, 0.3, bells + 1.5, 8, carved, MAT_STONE);
    g.cylinder(f, px, py, 0.4, 0.4, bells + 1.5, 0.05, 0.05, bells + 3, 8, shade(carved, 1.05), MAT_STONE);
  }
  let top = bells + 0.8;
  if (tall) {
    const eight = turned(x, y, 2.35);
    facade(g, f, eight, [top, upper], 1.75, 1, { ...open, wide: 0.46, tall: 0.7, deep: 0.35 });
    for (const [px, py] of turned(x, y, 2.6)) g.cylinder(f, px, py, 0.26, 0.26, top, 0.15, 0.15, upper + 0.2, 5, carved, MAT_STONE);
    band(g, f, eight, 0.35, upper, upper + 0.5, carved);
    top = upper + 0.5;
  }
  const r = tall ? 2.2 : 2.5;
  g.dome(f, x, y, r, r, top, r * 0.98, 6, 16, clay, MAT_STONE);
  lantern(g, f, x, y, 0.48, top + r * 0.98 - 0.15);
}

function chapel(g: GeoBuilder) {
  const f = frame(g), adobe = { color: lime, deep: 0.8, lit: 0.3, lamp: [0.7, 0.44, 0.24] as RGB };
  const [y0, y1] = [-13.6, -1.9], eave = 6.1;
  // The long adobe walls with their few small high windows.
  const body = rect(-15.3, 28.7, y0, y1);
  g.prism(f, grow(body, 0.3), -4, 0.9, shade(lime, 0.8), MAT_STONE, lime, MAT_STONE);
  facade(g, f, body, [0.9, eave], 7.2, 1, { ...adobe, wide: 0.13, tall: 0.24 });
  tiled(g, f, [-15.3, y0, 28.4, y1], eave, 3.6, { color: clay, eaves: 0.9, wall: lime });
  // The little museum on the garden side.
  const side = rect(18.9, 26.6, -18, y0 - 0.95);
  g.prism(f, side, -4, 0.8, shade(lime, 0.82), MAT_STONE, lime, MAT_STONE);
  facade(g, f, side, [0.8, 3.7], 3.6, 1, { ...adobe, deep: 0.4, wide: 0.24, tall: 0.42 });
  tiled(g, f, [18.9, -18, 26.6, y0 - 0.95], 3.7, 1.3, { color: clay, eaves: 0.5, wall: lime });

  const { wall: w, span } = along(g, f, [30.4, y0], [30.4, y1]), half = span / 2;
  const at = (x: number, y: number): LocalFrame => { const [lng, lat] = g.lngLatAt(w, x, y); return { ...w, lng, lat }; };
  const slab = (x0: number, x1: number, z0: number, z1: number) => g.panel(w, [x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1], lime, MAT_STONE);
  // The front is one deep block of adobe, stepping up under the gable.
  for (const x of [0, span]) g.panel(w, [x, 0, -4], [x, 1.7, -4], [x, 1.7, eave - 0.1], [x, 0, eave - 0.1], shade(lime, 0.92), MAT_STONE);
  slab(0, half - 1.3, -4, 4.7); slab(half + 1.3, span, -4, 4.7); slab(half - 1.3, half + 1.3, 3.75, 4.7); slab(half - 1.3, half + 1.3, 0.35, 0.55);
  for (const s of [-1, 1]) g.panel(w, [half + s * 1.3, 0, 0.55], [half + s * 1.3, 0.6, 0.55], [half + s * 1.3, 0.6, 3.75], [half + s * 1.3, 0, 3.75], shade(lime, 0.7), MAT_STONE);
  g.panel(w, [half - 1.3, 0.6, 0.55], [half + 1.3, 0.6, 0.55], [half + 1.3, 0.6, 3.75], [half - 1.3, 0.6, 3.75], wood, MAT_STONE);
  g.panel(w, [half - 1.3, 0, 0.55], [half + 1.3, 0, 0.55], [half + 1.3, 0.6, 0.55], [half - 1.3, 0.6, 0.55], shade(lime, 0.8), MAT_STONE);
  g.panel(w, [half - 1.3, 0.6, 3.75], [half + 1.3, 0.6, 3.75], [half + 1.3, 0, 3.75], [half - 1.3, 0, 3.75], shade(wood, 0.8), MAT_STONE);
  for (const x of [-0.65, 0, 0.65]) bar(g, w, [half + x - 0.09, half + x + 0.09], [0.57, 3.73], 0.2, shade(wood, 0.6), MAT_STONE, 0.6);
  // Four thick columns on tall plinths, a pair on either side of the door.
  for (const x of [-4.55, -2.5, 2.5, 4.55]) {
    const c = at(half + x, -0.42);
    g.box(c, 0, 0, 1.5, 1.2, -4, 1.7, shade(lime, 0.96), MAT_STONE);
    g.box(c, 0, 0, 1.3, 1.15, 1.7, 1.95, shade(lime, 1.05), MAT_STONE);
    g.cylinder(c, 0, 0, 0.52, 0.52, 1.95, 0.45, 0.45, 4.2, 12, shade(lime, 1.04), MAT_STONE);
    g.box(c, 0, 0, 1.2, 1.15, 4.2, 4.72, shade(lime, 1.05), MAT_STONE);
  }
  // The balcony of dark timber, and above it six small columns and three bells.
  g.box(at(half, -0.65), 0, 0, span - 0.4, 2.1, 4.7, 4.92, wood, MAT_STONE);
  for (const [z, thick] of [[5.72, 0.16], [5.05, 0.12]]) g.box(at(half, -1.6), 0, 0, span - 0.5, 0.2, z, z + thick, wood, MAT_STONE);
  for (let x = 0.35; x <= span - 0.3; x += 0.42) g.box(at(x, -1.6), 0, 0, 0.09, 0.22, 4.91, 5.74, shade(wood, 1.2), MAT_STONE);
  const high = 9.75, over = (x: number) => high - 0.32 - Math.abs(x - half) * (3.6 / (half + 0.9));
  // The wall under the roof, with the three niches for the bells.
  const niche = [-2.75, 0, 2.75].map((x) => half + x), wide = 0.72, sill = 5.1, spring = 6.35;
  const cuts = [0, ...niche.flatMap((x) => [x - wide, x + wide]), span];
  for (let i = 0; i < cuts.length - 1; i++) {
    const [a, b] = [cuts[i], cuts[i + 1]], arched = i % 2 === 1, steps = arched || (a < half && b > half) ? 8 : 1;
    if (arched) slab(a, b, 4.7, sill);
    for (let k = 0; k < steps; k++) {
      const [p, q] = [k, k + 1].map((n) => a + ((b - a) * n) / steps);
      const from = (x: number) => (arched ? spring + Math.sqrt(Math.max(0, wide * wide - (x - (a + b) / 2) ** 2)) : 4.7);
      g.panel(w, [p, 0, from(p)], [q, 0, from(q)], [q, 0, over(q)], [p, 0, over(p)], lime, MAT_STONE);
    }
    if (!arched) continue;
    const c = (a + b) / 2;
    g.panel(w, [a, 0.75, sill], [b, 0.75, sill], [b, 0.75, spring + wide], [a, 0.75, spring + wide], dark, MAT_STONE);
    g.panel(w, [a, 0, sill], [b, 0, sill], [b, 0.75, sill], [a, 0.75, sill], shade(lime, 0.8), MAT_STONE);
    for (const x of [a, b]) g.panel(w, [x, 0, sill], [x, 0.75, sill], [x, 0.75, spring + 0.1], [x, 0, spring + 0.1], shade(lime, 0.7), MAT_STONE);
    g.cylinder(at(c, 0.34), 0, 0, 0.36, 0.3, 5.5, 0.17, 0.15, 6.2, 10, bronze, MAT_STEEL);
    g.box(at(c, 0.34), 0, 0, wide * 2, 0.18, 6.2, 6.36, wood, MAT_STONE);
  }
  for (const x of [-4.9, -4.1, -1.38, 1.38, 4.1, 4.9]) {
    const c = at(half + x, -0.18);
    g.cylinder(c, 0, 0, 0.24, 0.24, 4.9, 0.2, 0.2, over(half + x) - 0.05, 10, shade(lime, 1.05), MAT_STONE);
  }
  // The roof runs out over the front on heavy beams.
  for (const s of [-1, 1]) {
    const edge = half + s * (half + 0.9), low = eave;
    const [a, b, c, d]: Vec3[] = [[edge, -1.9, low], [half, -1.9, high], [half, 1.12, high], [edge, 1.12, low]];
    const down = ([x, y, z]: Vec3): Vec3 => [x, y, z - 0.3];
    if (s > 0) { g.panel(w, a, d, c, b, clay, MAT_STONE); g.panel(w, down(a), down(b), down(c), down(d), shade(wood, 1.2), MAT_STONE); g.panel(w, down(b), down(a), a, b, shade(clay, 0.85), MAT_STONE); }
    else { g.panel(w, a, b, c, d, clay, MAT_STONE); g.panel(w, down(a), down(d), down(c), down(b), shade(wood, 1.2), MAT_STONE); g.panel(w, down(a), down(b), b, a, shade(clay, 0.85), MAT_STONE); }
    g.panel(w, down(d), down(a), a, d, shade(clay, 0.85), MAT_STONE);
  }
  g.box(at(half, -0.4), 0, 0, 0.44, 3.02, high - 0.1, high + 0.22, shade(clay, 0.86), MAT_STONE);
  g.box(at(half, -1.5), 0, 0, 0.16, 0.16, high + 0.2, high + 1.7, bronze, MAT_STEEL);
  g.box(at(half, -1.5), 0, 0, 0.9, 0.14, high + 1.05, high + 1.22, bronze, MAT_STEEL);
  // Two steps up from the pavement.
  for (const [i, out] of [2.9, 2.2].entries()) g.box(at(half, 0.25 - i * 0.25 - out / 2), 0, 0, 2.55 - i * 0.4, out + 0.5 - i * 0.5, -4, -0.05 + i * 0.32, shade([0.38, 0.36, 0.33], 1 + i * 0.1), MAT_STONE);
}

/** The graveyard: old headstones among roses, cypresses and palms, behind a wall. */
function garden(g: GeoBuilder) {
  const f = frame(g), yard: Point[] = [[-29.6, -42.4], [27.4, -35.4], [27.6, -19.4], [18, -19.4], [18, -15.2], [-29.6, -15.6]];
  drape(g, f, yard, ground, [0.075, 0.115, 0.055]);
  // The walls lean with the slope, tiles along the top.
  const wall = (a: Point, b: Point, high: number) => {
    const { wall: w, span } = along(g, f, a, b), [p, q] = [ground(...a), ground(...b)];
    const run = (y: number, low: number, top: number, color: RGB) => {
      const at = (x: number, d: number, up: number): Vec3 => [x, d, (x ? q : p) + up];
      g.panel(w, at(0, -y, low), at(span, -y, low), at(span, -y, top), at(0, -y, top), color, MAT_STONE);
      g.panel(w, at(span, y, low), at(0, y, low), at(0, y, top), at(span, y, top), color, MAT_STONE);
      g.panel(w, at(0, -y, top), at(span, -y, top), at(span, y, top), at(0, y, top), color, MAT_STONE);
      for (const x of [0, span]) g.panel(w, at(x, -y, low), at(x, y, low), at(x, y, top), at(x, -y, top), color, MAT_STONE);
    };
    run(0.25, -4, high, shade(lime, 0.9));
    run(0.45, high, high + 0.3, clay);
  };
  wall([-30.2, -43.2], [28.2, -36], 2.3);
  wall([28.2, -35.5], [28.3, -19.2], 2.3);
  wall([-30.6, -15], [-30.6, -43.6], 2.6);
  // Paths of pale gravel cross at a statue.
  const path = (x0: number, x1: number, y0: number, y1: number) => drape(g, f, rect(x0, x1, y0, y1), (x, y) => ground(x, y) + 0.2, [0.25, 0.225, 0.18], 5);
  path(-27.5, 25.5, -27.6, -25.9); path(-1.9, -0.1, -36.4, -27.6); path(-1.9, -0.1, -25.9, -17);
  const z = ground(-1, -26.7);
  g.cylinder(f, -1, -26.75, 1.5, 1.5, z, 1.5, 1.5, z + 0.5, 12, [0.34, 0.33, 0.3], MAT_STONE);
  g.box(f, -1, -26.75, 0.95, 0.95, z + 0.45, z + 1.6, [0.4, 0.39, 0.36], MAT_STONE);
  g.cylinder(f, -1, -26.75, 0.36, 0.32, z + 1.6, 0.27, 0.22, z + 3.05, 8, [0.36, 0.35, 0.33], MAT_STONE);
  g.dome(f, -1, -26.75, 0.19, 0.19, z + 3, 0.4, 4, 8, [0.36, 0.35, 0.33], MAT_STONE);
  for (let i = 0; i < 120; i++) {
    const x = -27.5 + ((i * 7.31) % 53), y = -40 + ((i * 4.73) % 22.5), floor = -42.4 + (x + 29.6) * 0.123;
    if (y < floor + 1.4 || Math.abs(y + 26.75) < 1.5 || Math.abs(x + 1) < 2.2 || (x > 17 && y > -20.5)) continue;
    const [n, up] = [noise(i, 2), ground(x, y)];
    if (n < 0.42) {
      // A headstone: a slab, a rounded one or a little obelisk.
      const tone = shade([0.42, 0.41, 0.38], 0.8 + 0.35 * noise(i, 5)), high = 0.7 + 0.8 * noise(i, 6);
      g.box(f, x, y, 0.7, 1, up - 1, up + 0.22, shade(tone, 0.8), MAT_STONE);
      if (n < 0.09) { g.frustum(f, x, y, 0.55, 0.55, up + 0.2, 0.32, 0.32, up + 2.1, tone, MAT_STONE); g.frustum(f, x, y, 0.32, 0.32, up + 2.1, 0.04, 0.04, up + 2.5, tone, MAT_STONE); }
      else { g.box(f, x, y, 0.2, 0.74, up + 0.2, up + 0.2 + high, tone, MAT_STONE); g.frustum(f, x, y, 0.2, 0.74, up + 0.2 + high, 0.18, 0.36, up + 0.42 + high, tone, MAT_STONE); }
    } else if (n < 0.86) {
      const r = 0.45 + 0.5 * noise(i, 9), rose = noise(i, 12) < 0.35;
      g.dome(f, x, y, r, r * 0.9, up - 0.1, r * 1.5, 3, 7, rose ? [0.27, 0.12, 0.12] : shade([0.1, 0.165, 0.07], 0.8 + 0.5 * noise(i, 3)), MAT_FOLIAGE);
    }
  }
  const spots: Point[] = [[-25, -20.5], [-16, -34.5], [-10, -21], [6, -33.5], [9, -20.8], [15.5, -31], [-24.5, -36]];
  spots.forEach((p, i) => tree(g, f, p, i + 3, 0.7 + 0.35 * noise(i, 4), ground(...p)));
  // Cypresses, narrow and dark.
  for (const [i, [x, y]] of ([[-6, -30.5], [3.6, -30], [-6.2, -23], [3.8, -23.2], [23.6, -23.6]] as Point[]).entries()) {
    const [up, high] = [ground(x, y), 6 + 2.5 * noise(i, 7)];
    g.cylinder(f, x, y, 0.5, 0.5, up - 0.5, 0.95, 0.95, up + high * 0.3, 8, [0.055, 0.105, 0.06], MAT_FOLIAGE);
    g.cylinder(f, x, y, 0.95, 0.95, up + high * 0.3, 0.05, 0.05, up + high, 8, [0.065, 0.12, 0.065], MAT_FOLIAGE);
  }
  palm(g, f, [21.5, -31.5], 2, ground(21.5, -31.5));
  palm(g, f, [-20, -26], 5, ground(-20, -24));
}
