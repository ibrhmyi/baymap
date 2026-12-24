import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB, Vec3 } from "./landmarks3d";
import { along, band, bar, facade, grow, noise, openings, shade, stairs } from "./masonry";
import { MAT_EMISSIVE, MAT_STEEL, MAT_STONE } from "./materials";

/**
 * Saint Ignatius Church on its hilltop at Fulton and Parker, by Charles
 * Devlin, dedicated in 1914. Known: a brick basilica that faces south, its
 * outline, the twin towers' 57.9 m, the dome's place and width and the square
 * bell tower behind (OpenStreetMap), walls surveyed at 21.6 m, and a mix of
 * Italian Renaissance and Baroque. Guessed: the orders of columns, each
 * stage's height, the domes' profiles and the heights of the great dome and
 * the bell tower.
 */
export const saintIgnatius: typeof LANDMARK_BUILDERS = [["Saint Ignatius Church", church]];

const brick: RGB = [0.45, 0.385, 0.285];
const cream: RGB = [0.56, 0.52, 0.43];
const tile: RGB = [0.27, 0.165, 0.12];
const copper: RGB = [0.205, 0.275, 0.25];
const gilt: RGB = [0.6, 0.46, 0.18];
const glass: RGB = [0.1, 0.11, 0.135];
const lamp: RGB = [0.86, 0.6, 0.34];
// The first cornice, the second, and where the belfries end.
const [first, second, belfry] = [14.6, 26.6, 39.4];
const pane = { glass, lamp };
const box = (x0: number, x1: number, y0: number, y1: number): Point[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const wheel = (x: number, y: number, r: number, n = 8): Point[] => Array.from({ length: n }, (_, i) => [x + r * Math.cos(((i + 0.5) * 2 * Math.PI) / n), y + r * Math.sin(((i + 0.5) * 2 * Math.PI) / n)]);

function church(g: GeoBuilder) {
  const f = g.frame(...g.lngLatAt(g.frame(-122.45251, 37.77557, 9.2), 1.4, 0), 9.2);
  for (const s of [-1, 1]) tower(g, f, s * 14.7);
  centre(g, f);
  nave(g, f);
  dome(g, f);
  bells(g, f);
}

/** A moulded cornice in two steps round an outline. */
function cornice(g: GeoBuilder, f: LocalFrame, ring: Point[], z: number, out = 0.9) {
  band(g, f, ring, 0.28, z - 1.7, z - 0.7, cream);
  band(g, f, ring, out, z - 0.7, z, shade(cream, 1.08));
}

function column(g: GeoBuilder, wall: LocalFrame, x: number, y: number, z0: number, z1: number, r: number) {
  g.box(wall, x, y, r * 2.6, r * 2.6, z0, z0 + 0.7, cream, MAT_STONE);
  g.cylinder(wall, x, y, r, r, z0 + 0.6, r * 0.86, r * 0.86, z1 - 1, 12, shade(cream, 1.08), MAT_STONE);
  g.cylinder(wall, x, y, r * 0.88, r * 0.88, z1 - 1, r * 1.35, r * 1.35, z1 - 0.25, 10, cream, MAT_STONE);
  g.box(wall, x, y, r * 2.8, r * 2.8, z1 - 0.25, z1 + 0.05, cream, MAT_STONE);
}

function cross(g: GeoBuilder, f: LocalFrame, x: number, y: number, z: number, high: number) {
  g.box(f, x, y, 0.2, 0.2, z, z + high, gilt, MAT_STEEL);
  g.box(f, x, y, high * 0.6, 0.18, z + high * 0.6, z + high * 0.6 + 0.2, gilt, MAT_STEEL);
}

function tower(g: GeoBuilder, f: LocalFrame, x: number) {
  const ring = box(x - 5.6, x + 5.6, -45.5, -34), inner = grow(ring, -0.6);
  band(g, f, ring, 0.35, -3, 2.2, shade(cream, 0.86));
  inner.forEach((a, i) => {
    const { wall, span } = along(g, f, a, inner[(i + 1) % 4]), ends: Point = [-0.6, span + 0.6];
    if (i === 2) return;
    if (i === (x < 0 ? 1 : 3)) {
      // This side stands against the front.
      g.panel(wall, [-0.6, -0.6, 2], [span + 0.6, -0.6, 2], [span + 0.6, -0.6, second - 1.6], [-0.6, -0.6, second - 1.6], brick, MAT_STONE);
      return;
    }
    openings(g, wall, ends, [2, first - 1.6], { ...pane, columns: 1, rows: 1, wide: 0.24, tall: 0.62, deep: 0.6, arch: true, color: brick, lit: 0.5 });
    openings(g, wall, ends, [first - 0.1, second - 1.6], { ...pane, columns: 1, rows: 1, wide: 0.24, tall: 0.62, deep: 0.6, arch: true, color: brick, lit: 0.6 });
    // Paired pilasters at the corners of both storeys.
    for (const u of [0.55, 2.05, span - 2.05, span - 0.55]) for (const [z0, z1] of [[2.4, first - 1.8], [first + 0.2, second - 1.8]]) {
      bar(g, wall, [u - 0.45, u + 0.45], [z0, z1], 0.92, cream);
      bar(g, wall, [u - 0.62, u + 0.62], [z1 - 0.75, z1 - 0.2], 1.12, shade(cream, 1.06));
    }
  });
  const back = along(g, f, inner[2], inner[3]);
  g.panel(back.wall, [-0.6, -0.6, 16], [back.span + 0.6, -0.6, 16], [back.span + 0.6, -0.6, second - 1.6], [-0.6, -0.6, second - 1.6], brick, MAT_STONE);
  cornice(g, f, ring, first);
  cornice(g, f, ring, second);

  // The open belfry: a pier at each corner, an arch on each side and columns before them.
  const loft = box(x - 4.6, x + 4.6, -44.4, -35.2);
  band(g, f, loft, 1.25, second - 0.2, second + 1.5, cream);
  const core = grow(loft, -0.9);
  g.prism(f, grow(loft, -2.2), second + 1.2, belfry - 1.4, [0.05, 0.048, 0.045], MAT_STONE, [0.05, 0.048, 0.045], MAT_STONE);
  core.forEach((a, i) => {
    const { wall, span } = along(g, f, a, core[(i + 1) % 4]);
    openings(g, wall, [-0.9, span + 0.9], [second + 1.4, belfry - 1.6], { glass: [0.07, 0.065, 0.06], lamp: [0.75, 0.5, 0.27], columns: 1, rows: 1, wide: 0.36, tall: 0.84, deep: 0.9, arch: true, color: shade(brick, 1.04), lit: 0.75 });
    for (const u of [0.5, 1.75, span - 1.75, span - 0.5]) column(g, wall, u, -1.6, second + 1.45, belfry - 1.8, 0.36);
  });
  const crown = grow(loft, 0.95);
  cornice(g, f, crown, belfry, 0.7);
  crown.forEach(([a, b]) => urn(g, f, a + Math.sign(x - a) * 0.4, b + Math.sign(-39.8 - b) * 0.4, belfry));

  // An eight-sided lantern, a small dome and a cupola with the cross.
  const y = -39.8;
  g.prism(f, wheel(x, y, 4.7), belfry - 0.2, belfry + 1.2, cream, MAT_STONE, cream, MAT_STONE);
  facade(g, f, wheel(x, y, 3.6), [belfry + 1, belfry + 7.4], 2.6, 1, { ...pane, color: shade(brick, 1.06), wide: 0.42, tall: 0.76, deep: 0.35, arch: true, lit: 0.8 });
  for (const [a, b] of wheel(x, y, 4.15)) column(g, f, a, b, belfry + 1.2, belfry + 7.4, 0.24);
  band(g, f, wheel(x, y, 3.7), 0.95, belfry + 7.4, belfry + 8, shade(cream, 1.06));
  g.dome(f, x, y, 3.8, 3.8, belfry + 8, 4.3, 7, 24, copper, MAT_STEEL);
  ribs(g, f, x, y, 3.8, belfry + 8, 4.3, 8);
  g.cylinder(f, x, y, 0.95, 0.95, belfry + 12, 0.85, 0.85, belfry + 14, 10, cream, MAT_STONE);
  g.dome(f, x, y, 1.05, 1.05, belfry + 14, 1.1, 4, 12, copper, MAT_STEEL);
  cross(g, f, x, y, belfry + 15, 57.9 - belfry - 15);
}

function urn(g: GeoBuilder, f: LocalFrame, x: number, y: number, z: number) {
  g.box(f, x, y, 0.8, 0.8, z - 0.1, z + 0.6, cream, MAT_STONE);
  g.cylinder(f, x, y, 0.22, 0.22, z + 0.5, 0.46, 0.46, z + 1.3, 8, cream, MAT_STONE);
  g.dome(f, x, y, 0.46, 0.46, z + 1.3, 0.75, 3, 8, cream, MAT_STONE);
}

/** Ribs that follow a dome from its foot to its crown. */
function ribs(g: GeoBuilder, f: LocalFrame, x: number, y: number, r: number, z: number, high: number, count: number) {
  for (let i = 0; i < count; i++) {
    const a = ((i + 0.5) * 2 * Math.PI) / count, p = (k: number, side: number): Vec3 => {
      const t = (k * Math.PI) / 2 / 6, out = (r + 0.16) * Math.cos(t);
      return [x + out * Math.cos(a) - side * Math.sin(a), y + out * Math.sin(a) + side * Math.cos(a), z + (high + 0.16) * Math.sin(t)];
    };
    for (let k = 0; k < 6; k++) g.panel(f, p(k, -0.14), p(k, 0.14), p(k + 1, 0.14), p(k + 1, -0.14), shade(copper, 1.35), MAT_STEEL);
  }
}

/** The front between the towers: doors, a great window, a pediment. */
function centre(g: GeoBuilder, f: LocalFrame) {
  const { wall, span } = along(g, f, [-9.1, -42.4], [9.1, -42.4]), third = span / 3;
  openings(g, wall, [0, span], [2, first - 1.6], { ...pane, columns: 3, rows: 1, wide: 0.42, tall: 0.72, deep: 0.8, arch: true, color: shade(brick, 1.03), lit: 1 });
  openings(g, wall, [0, span], [first - 0.1, second - 1.6], { ...pane, columns: 3, rows: 1, wide: 0.46, tall: 0.74, deep: 0.8, arch: true, color: shade(brick, 1.03), lit: 1 });
  for (let i = 0; i < 3; i++) {
    const x = (i + 0.5) * third;
    for (const s of [-1, 1]) bar(g, wall, [x + s * 0.62 - 0.47, x + s * 0.62 + 0.47], [2.7, 7.6], 0.26, [0.15, 0.09, 0.055]);
    bar(g, wall, [x - 1.5, x + 1.5], [7.4, 7.85], 0.5, cream);
    bar(g, wall, [x - 0.1, x + 0.1], [first + 1.2, second - 3.2], 0.24, shade(cream, 0.6));
    bar(g, wall, [x - 1.6, x + 1.6], [first + 4.6, first + 4.85], 0.42, shade(cream, 0.6));
  }
  for (const u of [0.8, 2.1, third, third * 2, span - 2.1, span - 0.8]) for (const [z0, z1] of [[2.4, first - 2.05], [first - 0.1, second - 2.05]]) column(g, wall, u, -1.6, z0, z1, 0.4);
  g.box(wall, span / 2, -2, 16.9, 3.4, -3, 2.4, shade(cream, 0.88), MAT_STONE);
  const ledge = box(-9.4, 9.4, -44.85, -40.6);
  for (const z of [first, second]) {
    g.prism(f, ledge, z - 1.95, z - 0.98, cream, MAT_STONE, cream, MAT_STONE);
    g.prism(f, box(-9.4, 9.4, -45.5, -40.6), z - 0.98, z - 0.28, shade(cream, 1.08), MAT_STONE, cream, MAT_STONE);
  }
  // The pediment, its raking cornice and a round window.
  const [z, high, w, y] = [second - 0.28, second + 5, 9.05, -44.6];
  g.tri(f, [-w, y, z], [w, y, z], [0, y, high], shade(brick, 1.05), MAT_STONE);
  for (const s of [-1, 1]) {
    const a: Vec3 = [s * (w + 0.2), y - 0.72, z + 0.1], b: Vec3 = [0, y - 0.72, high + 0.55], back = (p: Vec3): Vec3 => [p[0], -33, p[2]], low = (p: Vec3): Vec3 => [p[0], p[1], p[2] - 0.75];
    g.panel(f, low(a), low(b), b, a, shade(cream, 1.06), MAT_STONE);
    g.panel(f, a, b, back(b), back(a), tile, MAT_STONE);
  }
  // The block behind the front, which stands above the nave's roof.
  g.prism(f, box(-8.5, 8.5, -41.2, -32.8), 13, second - 0.5, shade(brick, 0.96), MAT_STONE, tile, MAT_STONE);
  g.tri(f, [w, -32.8, z], [-w, -32.8, z], [0, -32.8, high], shade(brick, 0.96), MAT_STONE);
  for (let k = 0; k < 16; k++) {
    const p = (n: number, r: number, out: number): Vec3 => [r * Math.cos((n * Math.PI) / 8), y - out, z + 2 + r * Math.sin((n * Math.PI) / 8)];
    g.tri(f, [0, y - 0.2, z + 2], p(k, 1, 0.2), p(k + 1, 1, 0.2), shade(lamp, 0.8), MAT_EMISSIVE);
    g.panel(f, p(k, 1, 0.35), p(k + 1, 1, 0.35), p(k + 1, 1.4, 0.35), p(k, 1.4, 0.35), cream, MAT_STONE);
  }
  cross(g, f, 0, y - 0.3, high + 0.4, 3);
  const street = g.frame(...g.lngLatAt(f, 0, -51.4), 9.2);
  stairs(g, street, [-13.5, 13.5], [0, 5.5], [-1.6, 2.15], 14, shade(cream, 0.8), -4);
}

/** Aisles, the tall nave between them, and the round-ended sanctuary. */
function nave(g: GeoBuilder, f: LocalFrame) {
  const aisle = 13.2, wall = 21.4, windows = { ...pane, rows: 1, deep: 0.5, arch: true, lit: 0.85 };
  for (const s of [-1, 1]) {
    const ring = s < 0 ? box(-24.2, -12, -33, 30.6) : box(12, 23.2, -33, 30.6);
    band(g, f, ring, 0.3, -3, 1.8, shade(cream, 0.82));
    const inner = grow(ring, -0.5);
    inner.forEach((a, i) => {
      if (i === (s < 0 ? 1 : 3)) return;
      const side = along(g, f, a, inner[(i + 1) % 4]);
      openings(g, side.wall, [-0.5, side.span + 0.5], [1.6, aisle - 1.2], { ...windows, columns: Math.max(2, Math.round(side.span / 5.8)), wide: 0.34, tall: 0.66, color: brick });
      const n = Math.max(2, Math.round(side.span / 5.8));
      for (let k = 1; k < n; k++) bar(g, side.wall, [(k * side.span) / n - 0.4, (k * side.span) / n + 0.4], [2, aisle - 1.4], 0.85, cream);
    });
    band(g, f, ring, 0.25, aisle - 1.2, aisle - 0.5, cream);
    band(g, f, ring, 0.5, aisle - 0.5, aisle, shade(cream, 1.06));
    // The aisle's lean-to roof meets the nave under its windows.
    const [out, wallX] = s < 0 ? [-24.6, -11.6] : [23.6, 11.6];
    g.panel(f, [out, -33.5, aisle + 0.15], [out, 30.9, aisle + 0.15], [wallX, 30.9, aisle + 2.7], [wallX, -33.5, aisle + 2.7], tile, MAT_STONE);
    for (const y of [-32.85, 30.6]) g.tri(f, [out, y, aisle], [wallX, y, aisle], [wallX, y, aisle + 2.65], brick, MAT_STONE);
    const from: Point = s < 0 ? [-11.5, 30.6] : [11.5, -36], to: Point = s < 0 ? [-11.5, -36] : [11.5, 30.6], high = along(g, f, from, to);
    openings(g, high.wall, [0, high.span], [aisle + 2, wall - 1], { ...windows, columns: 9, wide: 0.36, tall: 0.72, color: shade(brick, 1.03) });
  }
  const top = box(-12, 12, -36, 31.4);
  g.prism(f, top, wall - 1, wall - 0.4, cream, MAT_STONE, cream, MAT_STONE);
  g.prism(f, grow(top, 0.7), wall - 0.4, wall, shade(cream, 1.08), MAT_STONE, tile, MAT_STONE);
  g.panel(f, [-12, 31.4, 0], [12, 31.4, 0], [12, 31.4, wall - 1], [-12, 31.4, wall - 1], brick, MAT_STONE);
  // A gabled roof of red tile runs from the front to the sanctuary.
  const ridge = 26.4;
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) {
    const [a, b] = [i, i + 1].map((k) => -36 + (k * 67.4) / 6);
    g.panel(f, [s * 12.6, a, wall + 0.2], [s * 12.6, b, wall + 0.2], [0, b, ridge], [0, a, ridge], shade(tile, 0.92 + 0.16 * noise(i, s)), MAT_STONE);
  }
  g.tri(f, [-12.3, 31.4, wall], [12.3, 31.4, wall], [0, 31.4, ridge], brick, MAT_STONE);
  const apse: Point[] = [[8.6, 30.6], ...Array.from({ length: 9 }, (_, i): Point => [9.3 * Math.cos(((i + 0.5) * Math.PI) / 9), 31.6 + 4.6 * Math.sin(((i + 0.5) * Math.PI) / 9)]), [-8.6, 30.6]];
  g.prism(f, apse, -3, 15.2, shade(brick, 0.96), MAT_STONE, tile, MAT_STONE);
  g.prism(f, grow(apse, 0.5), 15.2, 15.9, cream, MAT_STONE, tile, MAT_STONE);
}

/** The great dome behind, on a drum with windows all round. */
function dome(g: GeoBuilder, f: LocalFrame) {
  const [y, r, z0, z1] = [20, 7.2, 24.8, 32.4];
  g.prism(f, box(-8.6, 8.6, y - 8.6, y + 8.6), 21.6, z0, shade(brick, 1.02), MAT_STONE, cream, MAT_STONE);
  facade(g, f, wheel(0, y, r, 16), [z0, z1], 2.8, 1, { ...pane, color: shade(brick, 1.06), wide: 0.44, tall: 0.7, deep: 0.4, arch: true, lit: 0.9 });
  for (const [a, b] of wheel(0, y, r + 0.6, 16)) column(g, f, a, b, z0, z1, 0.26);
  band(g, f, wheel(0, y, r, 32), 0.95, z1, z1 + 0.8, shade(cream, 1.06));
  g.dome(f, 0, y, r + 0.1, r + 0.1, z1 + 0.8, 6.6, 9, 32, copper, MAT_STEEL);
  ribs(g, f, 0, y, r + 0.1, z1 + 0.8, 6.6, 16);
  const top = z1 + 7.2;
  facade(g, f, wheel(0, y, 1.5), [top - 0.2, top + 2.6], 1.1, 1, { ...pane, color: cream, wide: 0.4, tall: 0.7, deep: 0.2, lit: 1 });
  g.dome(f, 0, y, 1.75, 1.75, top + 2.6, 1.5, 4, 16, copper, MAT_STEEL);
  cross(g, f, 0, y, top + 4, 2.4);
}

/** The square bell tower at the back on the east side. */
function bells(g: GeoBuilder, f: LocalFrame) {
  const ring = box(19.6, 27.4, 15.9, 23.8), [shaft, top] = [25, 34], inner = grow(ring, -0.45);
  band(g, f, ring, 0.45, -3, 2.5, shade(cream, 0.82));
  g.prism(f, ring, 1.6, shaft - 1, brick, MAT_STONE, brick, MAT_STONE);
  for (const x of [20.4, 26.6]) for (const y of [16.7, 23]) g.box(f, x, y, 2, 2, 2, shaft - 1.2, cream, MAT_STONE);
  cornice(g, f, grow(ring, 0.25), shaft, 0.7);
  inner.forEach((a, i) => {
    const { wall, span } = along(g, f, a, inner[(i + 1) % 4]);
    openings(g, wall, [-0.45, span + 0.45], [shaft - 0.1, top - 1.5], { ...pane, columns: 2, rows: 1, wide: 0.46, tall: 0.8, deep: 0.45, arch: true, color: shade(brick, 1.04), lit: 0.6 });
  });
  cornice(g, f, ring, top, 0.8);
  const peak: Vec3 = [23.5, 19.85, top + 4.2], roof = grow(ring, 0.4);
  roof.forEach((a, i) => g.tri(f, [...a, top + 0.2] as Vec3, [...roof[(i + 1) % 4], top + 0.2] as Vec3, peak, shade(tile, 0.95 + 0.1 * i), MAT_STONE));
  cross(g, f, peak[0], peak[1], peak[2] - 0.1, 2.2);
}
