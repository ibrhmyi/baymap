import type { Point } from "./catalog";
import { cathedralGrounds } from "./cathedralGrounds";
import type { GeoBuilder, LANDMARK_BUILDERS, RGB, Vec3 } from "./landmarks3d";
import { along, bar, facade, noise, shade } from "./masonry";
import { MAT_EMISSIVE, MAT_FOLIAGE, MAT_STEEL, MAT_STONE } from "./materials";
import { tree } from "./planting";

/**
 * Cathedral of Saint Mary of the Assumption on Cathedral Hill, by Pietro
 * Belluschi, Pier Luigi Nervi and the San Francisco architects McSweeney, Ryan
 * and Lee, 1971. Eight hyperbolic paraboloids clad in travertine climb from a
 * square to a cross, 190 feet up; a band of coloured glass by Gyorgy Kepes
 * parts them on each side (blue north, gold south, red west, green east) and
 * runs over the roof; a golden cross of 55 feet stands on top. The bronze doors
 * face Geary Boulevard, and the lower windows are clear. Known: those, the
 * outlines and heights of the parts. Guessed: the depth of the brim, the split
 * of the lower walls, the paving, the planting and the walls of the podium.
 */
export const assumptionCathedral: typeof LANDMARK_BUILDERS = [["Cathedral of Saint Mary", cathedral], ["Cathedral forecourt", forecourt], ["Cathedral halls", halls], ...cathedralGrounds];

const travertine: RGB = [0.6, 0.575, 0.525];
const bronze: RGB = [0.17, 0.125, 0.085];
const gold: RGB = [0.78, 0.56, 0.2];
const paving: RGB = [0.3, 0.285, 0.265];
// The square, the cross on top and the levels between them, in metres.
const [half, arm, slot, floor, brim, spring, top] = [31.4, 20.3, 1.5, 5.6, 16, 18.9, 60];
const court = 4.4;

const place = (g: GeoBuilder, turn = 0) => g.frame(-122.425388, 37.784235, 9.2 + turn);

function cathedral(g: GeoBuilder) {
  const f = place(g), square = (r: number): Point[] => [[-r, -r], [r, -r], [r, r], [-r, r]];
  g.prism(f, square(38.6), -6, floor, travertine, MAT_STONE, paving, MAT_STONE);
  // The brim: a flat white slab with a shadow line under it.
  g.prism(f, square(38.3), brim, spring, travertine, MAT_STONE, shade(travertine, 0.86), MAT_STONE);
  g.prism(f, square(36.4), brim - 0.7, brim, shade(travertine, 0.5), MAT_STONE, travertine, MAT_STONE);
  g.prism(f, square(half + 0.9), spring, spring + 0.5, shade(travertine, 0.95), MAT_STONE, shade(travertine, 0.8), MAT_STONE);

  // North, west, south and east, each with its element in the glass.
  const elements: [number, RGB][] = [[0, [0.1, 0.24, 0.62]], [90, [0.62, 0.12, 0.07]], [180, [0.66, 0.44, 0.1]], [270, [0.12, 0.42, 0.2]]];
  for (const [turn, color] of elements) {
    const s = place(g, turn);
    for (const side of [-1, 1]) shell(g, s, side);
    glass(g, s, color);
    // Seen from outside, facing in: the wall stands back under the brim.
    lowerWall(g, g.frame(...g.lngLatAt(s, 34.2, 34.2), 9.2 + turn + 180), turn === 0);
  }

  // The four bands meet at the foot of the cross.
  g.prism(f, square(slot + 0.25), top - 1.4, top + 0.5, shade(travertine, 0.9), MAT_STONE, bronze, MAT_STEEL);
  g.frustum(f, 0, 0, 1.5, 1.5, top + 0.5, 0.75, 0.75, top + 3, gold, MAT_STEEL);
  g.frustum(f, 0, 0, 0.75, 0.75, top + 3, 0.36, 0.36, top + 17.7, gold, MAT_STEEL);
  g.box(f, 0, 0, 6.6, 0.42, top + 11.6, top + 12.5, gold, MAT_STEEL);
  g.box(f, 0, 0, 0.42, 6.6, top + 11.75, top + 12.35, gold, MAT_STEEL);
}

/** One of the eight shells: straight lines from the edge of the square to an arm of the cross. */
function shell(g: GeoBuilder, f: ReturnType<GeoBuilder["frame"]>, side: number) {
  const at = (u: number, v: number): Vec3 => [
    side * (slot + (1 - u) * (half - slot) * (1 - v)),
    half + (slot + u * (arm - slot) - half) * v,
    spring + 0.5 + (top - spring - 0.5) * v,
  ];
  const lean = (u: number, v: number): Vec3 => {
    const [a, b, c, d] = [at(u - 0.01, v), at(u + 0.01, v), at(u, v - 0.01), at(u, v + 0.01)];
    const [p, q] = [b.map((x, i) => x - a[i]), d.map((x, i) => x - c[i])];
    const n: Vec3 = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
    return n[1] < 0 ? [-n[0], -n[1], -n[2]] : n;
  };
  const [wide, high] = [10, 22];
  for (let i = 0; i < wide; i++) for (let j = 0; j < high; j++) {
    const corners = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]): [number, number] => [a / wide, b / high]);
    if (side > 0) corners.reverse();
    const [a, b, c, d] = corners.map(([u, v]) => at(u, v)), [na, nb, nc, nd] = corners.map(([u, v]) => lean(u, v));
    // The slabs of stone differ a little.
    g.smoothPanel(f, a, b, c, d, na, nb, nc, nd, shade(travertine, 0.97 + 0.06 * noise(i * 7 + side, j * 3)), MAT_STONE);
  }
}

/** The band of coloured glass up one side and over its arm of the roof, between two lips of stone. */
function glass(g: GeoBuilder, f: ReturnType<GeoBuilder["frame"]>, color: RGB) {
  const run = (v: number, back: number): [number, number] => [half - back + (arm - half) * v, spring + 0.5 + (top - spring - 0.5) * v];
  const rows = 26;
  for (let i = 0; i < rows; i++) {
    const [y0, z0] = run(i / rows, 0.7), [y1, z1] = run((i + 1) / rows, 0.7);
    for (const [k, x] of [-slot, -slot / 3, slot / 3].entries()) {
      const tone = 0.55 + 0.75 * noise(i * 5 + k, k * 11 + color[2] * 40);
      const pane: RGB = [color[0] * tone, color[1] * (0.7 + 0.6 * noise(k, i)) * tone, color[2] * tone];
      g.panel(f, [x + slot / 1.5, y0, z0], [x, y0, z0], [x, y1, z1], [x + slot / 1.5, y1, z1], pane, noise(i, k * 3) > 0.62 ? MAT_EMISSIVE : MAT_STONE);
    }
    const [ya, za] = run(i / rows, 0.52);
    if (i) g.box(f, 0, ya, 2 * slot, 0.24, za - 0.08, za + 0.08, bronze, MAT_STEEL);
  }
  for (const s of [-1, 1]) {
    const line = [0, 1].map((v) => [run(v, 0), run(v, 1)]);
    const x = s * (slot - 0.18);
    const lip = [[x, line[0][0][0], line[0][0][1]], [x, line[1][0][0], line[1][0][1]], [x, line[1][1][0], line[1][1][1]], [x, line[0][1][0], line[0][1][1]]] as Vec3[];
    if (s > 0) lip.reverse();
    g.panel(f, lip[0], lip[1], lip[2], lip[3], shade(travertine, 0.7), MAT_STONE);
  }
  // Over the roof the glass lies flat between the shells.
  for (let i = 0; i < 9; i++) {
    const y0 = 2.05 + (i * (arm - 2.9)) / 9, y1 = y0 + (arm - 2.9) / 9 - 0.2;
    const tone = 0.6 + 0.5 * noise(i, color[0] * 50);
    g.box(f, 0, (y0 + y1) / 2, 2 * slot - 0.2, y1 - y0, top - 1, top - 0.35, color.map((c) => c * tone) as RGB, MAT_STONE);
  }
  g.panel(f, [-slot, arm - 0.7, top - 0.9], [slot, arm - 0.7, top - 0.9], [slot, slot, top - 0.9], [-slot, slot, top - 0.9], bronze, MAT_STEEL);
}

/** Solid in the middle, clear glass towards the corners, on a wall of 68.4 m. */
function lowerWall(g: GeoBuilder, wall: ReturnType<GeoBuilder["frame"]>, doors: boolean) {
  const span = 68.4, middle = span / 2, solid = doors ? 13 : 11, head = brim - 0.7;
  for (const s of [-1, 1]) {
    const [a, b] = s < 0 ? [0, middle - solid] : [middle + solid, span];
    const n = 10;
    for (let i = 0; i < n; i++) {
      const x0 = a + ((b - a) * i) / n, x1 = a + ((b - a) * (i + 1)) / n;
      const lit = noise(i + (doors ? 3 : 0), s * 5) > 0.45;
      g.panel(wall, [x0, 0, floor], [x1, 0, floor], [x1, 0, head], [x0, 0, head], lit ? [0.62, 0.45, 0.27] : [0.12, 0.13, 0.14], lit ? MAT_EMISSIVE : MAT_STONE);
      if (i) bar(g, wall, [x0 - 0.11, x0 + 0.11], [floor - 0.2, head], 0.35, bronze, MAT_STEEL);
    }
    bar(g, wall, [a, b], [floor + 3.2, floor + 3.45], 0.25, bronze, MAT_STEEL);
    // The pylon that carries the shells shows as a pier next to the glass.
    const pier = s < 0 ? [middle - solid, middle - 3.4] : [middle + 3.4, middle + solid];
    bar(g, wall, pier as [number, number], [floor - 0.4, head], 1.1, travertine, MAT_STONE);
  }
  if (!doors) {
    bar(g, wall, [middle - 3.6, middle + 3.6], [floor - 0.2, head - 0.2], 0.4, shade(travertine, 0.84), MAT_STONE);
    bar(g, wall, [middle - 1.5, middle + 1.5], [floor - 0.6, floor + 3], 0.65, bronze, MAT_STEEL);
    return;
  }
  // Four bronze leaves under the panel of the risen Christ.
  g.panel(wall, [middle - 3.4, 0, floor], [middle + 3.4, 0, floor], [middle + 3.4, 0, head], [middle - 3.4, 0, head], shade(bronze, 0.6), MAT_STEEL);
  for (let i = 0; i < 4; i++) bar(g, wall, [middle - 3.2 + i * 1.62, middle - 1.76 + i * 1.62], [floor - 0.2, floor + 4.6], 0.3, shade(bronze, 1.5), MAT_STEEL);
  bar(g, wall, [middle - 3.2, middle + 3.2], [floor + 5.1, head - 0.4], 0.45, shade(bronze, 1.75), MAT_STEEL);
  for (let i = 0; i < 7; i++) {
    const x = middle - 2.6 + i * 0.86;
    bar(g, wall, [x - 0.17, x + 0.17], [floor + 5.6, floor + 7 + 0.8 * noise(i, 4)], 0.7, shade(bronze, 2), MAT_STEEL);
  }
  bar(g, wall, [middle - 0.45, middle + 0.45], [floor + 7.4, floor + 10.2], 0.75, shade(bronze, 2.2), MAT_STEEL);
}

/** The forecourt towards Geary Boulevard and the bridges to the streets at the sides. */
function forecourt(g: GeoBuilder) {
  const f = place(g);
  g.prism(f, [[-20, 38.8], [22, 38.8], [22, 97.4], [-20, 97.4]], -4, court, travertine, MAT_STONE, paving, MAT_STONE);
  for (const s of [-1, 1]) {
    g.prism(f, [[s * 38.8, -8.9], [s * 60, -8.9], [s * 60, 8.8], [s * 38.8, 8.8]], court - 1.2, court, travertine, MAT_STONE, paving, MAT_STONE);
    for (const y of [-8.7, 8.6]) g.box(f, s * 49.4, y, 21.2, 0.4, court, court + 1, travertine, MAT_STONE);
    g.box(f, s * (s > 0 ? 21.8 : 19.8), 68.1, 0.4, 58.4, court, court + 0.9, travertine, MAT_STONE);
    for (let i = 0; i < 5; i++) {
      const y = 46 + i * 10.6, x = s * 15.5 + 1;
      g.box(f, x, y, 4, 4, court, court + 0.6, shade(travertine, 0.9), MAT_STONE);
      tree(g, f, [x, y], i * 3 + s, 0.8, court + 0.5);
    }
  }
  // Joints in the paving lead to the doors.
  for (let i = 1; i < 10; i++) g.box(f, 1, 38.8 + i * 5.8, 24, 0.25, court, court + 0.2, shade(travertine, 0.8), MAT_STONE);
  for (const x of [-11, 13]) g.box(f, x, 68, 0.25, 57, court, court + 0.24, shade(travertine, 0.8), MAT_STONE);
}

/** The parish halls and offices down the slope to the south; their roof is the terrace. */
function halls(g: GeoBuilder) {
  const f = place(g), roof = 9.4;
  const ring: Point[] = [[-52.6, -87.3], [54.4, -87.3], [54.4, -49.2], [39.6, -49.2], [39.6, -39.2], [-37.6, -39.2], [-37.6, -49.2], [-52.6, -49.2]];
  g.prism(f, ring, -6, 1.2, shade(travertine, 0.9), MAT_STONE, travertine, MAT_STONE);
  facade(g, f, ring, [1.2, 8.2], 5.4, 2, { color: travertine, deep: 0.5, wide: 0.56, tall: 0.74, lit: 0.3 });
  ring.forEach((a, i) => {
    const { wall, span } = along(g, f, a, ring[(i + 1) % ring.length]);
    const inner = (k: number) => (k % 8 === 3 || k % 8 === 6 ? 0.55 : 0);
    bar(g, wall, [inner(i), span - inner(i + 1)], [8, roof + 0.9], 0.3, travertine);
  });
  // The terrace lies round the open courts.
  const terrace = [[-52.2, -86.9, 54, -74.6], [-52.2, -74.6, -45.6, -49.6], [-34.3, -74.6, 35.3, -64.4], [-45.6, -59.4, -20.7, -49.6], [46.8, -74.6, 54, -49.6],
    [21.7, -59.5, 46.8, -49.6], [-34.3, -64.4, -20.7, -59.4], [21.7, -64.4, 35.3, -59.5], [-37.2, -49.6, -20.7, -39.6], [21.7, -49.6, 39.2, -39.6]];
  for (const [x0, y0, x1, y1] of terrace) g.deck(f, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], roof, paving, MAT_STONE);
  for (let i = 0; i < 9; i++) g.box(f, -44 + i * 11.2, -81, 6.4, 2.2, roof, roof + 0.9, [0.1, 0.16, 0.085], MAT_FOLIAGE);
}
