import type { Point } from "./catalog";
import { legionGrounds } from "./legionGrounds";
import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB, Vec3 } from "./landmarks3d";
import { along, band, bar, facade, grow, noise, openings, shade, stairs } from "./masonry";
import { MAT_EMISSIVE, MAT_STEEL, MAT_STONE } from "./materials";

/**
 * The Legion of Honor in Lincoln Park, by George Applegarth and Henri
 * Guillaume, 1924, after the Hotel de Salm in Paris. Known: the outline, the
 * heights of its parts (OpenStreetMap), the court of honor open to the front
 * through colonnades and an arch, the porch and the round domed hall behind
 * it, the glass pyramid of 1995, The Thinker, and El Cid and Joan of Arc on
 * horseback in front. Guessed: the Ionic order's sizes, the number of columns,
 * the blind panels on the outer walls and the lamps.
 */
export const legionOfHonor: typeof LANDMARK_BUILDERS = [["Legion of Honor", legion], ...legionGrounds];

const stone: RGB = [0.53, 0.5, 0.435];
const roofing: RGB = [0.27, 0.275, 0.27];
const paving: RGB = [0.35, 0.335, 0.3];
const bronze: RGB = [0.16, 0.19, 0.165];
const lamp: RGB = [0.86, 0.65, 0.4];
// The court is level; the ground falls away from it on three sides.
const [deep, cornice, screen] = [-6, 13.6, 8.3];

function legion(g: GeoBuilder) {
  const f = g.frame(-122.500448, 37.78475, 41.1);
  galleries(g, f);
  g.prism(f, [[-37, -17.2], [13.55, -17.2], [13.55, 17.2], [-37, 17.2]], deep, 0, shade(stone, 0.8), MAT_STONE, paving, MAT_STONE);
  court(g, f);
  arch(g, f);
  porch(g, f);
  rotunda(g, f);
  for (const y of [35.85, -41.2]) rider(g, f, 37.2, y, -2.6, y < 0);
}

/** The top-lit galleries: walls without windows round three sides of the court. */
function galleries(g: GeoBuilder, f: LocalFrame) {
  const body: Point[] = [[10.4, -30.25], [10.4, -17.9], [-38.5, -17.9], [-38.5, 17.9], [10.4, 17.9], [10.4, 30.25], [-77.6, 30.25], [-77.6, -30.25]];
  // Blind panels stand where windows would be.
  facade(g, f, body, [0.9, 9.6], 6.3, 1, { color: stone, wide: 0.46, tall: 0.72, deep: 0.4, lit: 0, glass: shade(stone, 0.84) });
  facade(g, f, body, [9.6, 12.6], 6.3, 1, { color: stone, wide: 0.7, tall: 0.46, deep: 0.3, lit: 0, glass: shade(stone, 0.9) });
  band(g, f, body, 0.35, deep, 0.9, shade(stone, 0.88));
  band(g, f, body, 0.28, 9.4, 9.75, shade(stone, 1.06));
  g.prism(f, body, 12.6, cornice - 0.4, stone, MAT_STONE, stone, MAT_STONE);
  band(g, f, body, 0.5, cornice - 0.55, cornice - 0.2, shade(stone, 1.05));
  band(g, f, body, 0.85, cornice - 0.2, cornice + 0.15, shade(stone, 1.12));
  g.prism(f, body, cornice + 0.1, cornice + 0.4, stone, MAT_STONE, roofing, MAT_STONE);
  const rail = grow(body, -0.62);
  rail.forEach((a, i) => balustrade(g, f, a, rail[(i + 1) % rail.length], cornice + 0.15));

  // Long skylights light the pictures from above.
  const glazed = (x0: number, x1: number, y0: number, y1: number) => {
    const [w, d] = [x1 - x0, y1 - y0], [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2], z = cornice + 0.4;
    g.box(f, cx, cy, w, d, z - 0.1, z + 0.7, shade(stone, 0.8), MAT_STONE, roofing, MAT_STONE);
    const long = w > d, inset = Math.min(w, d) * 0.5 - 0.7;
    g.frustum(f, cx, cy, w - 0.6, d - 0.6, z + 0.7, w - 0.6 - 2 * inset, d - 0.6 - 2 * inset, z + 3, [0.17, 0.215, 0.23], MAT_STEEL);
    const span = long ? w : d, bars = Math.round(span / 2.6);
    for (let i = 1; i < bars; i++) {
      const t = -span / 2 + 0.3 + inset + ((span - 0.6 - 2 * inset) * i) / bars;
      for (const s of [-1, 1]) {
        const across = (long ? d : w) / 2 - 0.3, top = across - inset;
        const [p, q]: [Point, Point] = long ? [[cx + t, cy + s * across], [cx + t, cy + s * top]] : [[cx + s * across, cy + t], [cx + s * top, cy + t]];
        g.lineLngLat([...g.lngLatAt(f, ...p), z + 0.78], [...g.lngLatAt(f, ...q), z + 3.06], [0.42, 0.43, 0.41]);
      }
    }
  };
  for (const s of [-1, 1]) {
    glazed(-73, -46, Math.min(s * 20.6, s * 27.4), Math.max(s * 20.6, s * 27.4));
    glazed(-40, 6, Math.min(s * 20.6, s * 27.4), Math.max(s * 20.6, s * 27.4));
  }
  glazed(-66, -43, -15, -9.4);
  glazed(-66, -43, 9.4, 15);
  glazed(-66, -43, -5.4, 5.4);
}

/** A rail of stone on small posts from a to b, open enough to see the sky through. */
function balustrade(g: GeoBuilder, f: LocalFrame, a: Point, b: Point, z: number, last = 0) {
  const { wall, span } = along(g, f, a, b), bays = Math.max(1, Math.round(span / 3.15)), step = span / bays;
  g.box(wall, span / 2, 0, span - 0.5, 0.3, z + 0.95, z + 1.17, shade(stone, 1.1), MAT_STONE);
  for (let i = 0; i < bays + last; i++) {
    g.box(wall, i * step, 0, 0.72, 0.72, z - 0.05, z + 1.36, stone, MAT_STONE, shade(stone, 1.12), MAT_STONE);
    if (i < bays) for (let k = 1; k < 5; k++) {
      g.box(wall, (i + 0.1 + k * 0.16) * step, 0, 0.2, 0.2, z - 0.05, z + 0.95, shade(stone, 0.95), MAT_STONE);
    }
  }
}

/** An Ionic column: base, shaft with a slight taper, scrolls and a square slab. */
function column(g: GeoBuilder, f: LocalFrame, x: number, y: number, z0: number, z1: number, r: number, along_x = true) {
  g.box(f, x, y, r * 2.7, r * 2.7, z0, z0 + 0.25, shade(stone, 0.95), MAT_STONE);
  g.cylinder(f, x, y, r * 1.28, r * 1.28, z0 + 0.25, r * 1.05, r * 1.05, z0 + 0.55, 12, stone, MAT_STONE);
  g.cylinder(f, x, y, r, r, z0 + 0.5, r * 0.84, r * 0.84, z1 - 0.5, 12, shade(stone, 1.06), MAT_STONE);
  g.box(f, x, y, along_x ? r * 2.7 : r * 1.9, along_x ? r * 1.9 : r * 2.7, z1 - 0.56, z1 - 0.2, shade(stone, 1.02), MAT_STONE);
  g.box(f, x, y, r * 2.2, r * 2.2, z1 - 0.2, z1 + 0.2, shade(stone, 1.12), MAT_STONE);
}

function court(g: GeoBuilder, f: LocalFrame) {
  // The entablature runs above the columns on every side of the court.
  const beam = (x0: number, x1: number, y0: number, y1: number) => {
    const [cx, cy, w, d] = [(x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0];
    g.box(f, cx, cy, w, d, screen, screen + 0.65, stone, MAT_STONE);
    g.box(f, cx, cy, w - 0.12, d - 0.12, screen + 0.65, screen + 1.35, shade(stone, 0.96), MAT_STONE);
    g.box(f, cx, cy, w + 0.6, d + 0.6, screen + 1.35, screen + 1.7, shade(stone, 1.1), MAT_STONE, shade(roofing, 1.1), MAT_STONE);
  };
  for (const s of [-1, 1]) {
    const near = Math.min(s * 15, s * 17.15), far = Math.max(s * 15, s * 17.15);
    beam(-35, 4.6, near, far);
    beam(5.42, 9.1, Math.min(s * 6.05, s * 17.15), Math.max(s * 6.05, s * 17.15));
    beam(-37.7, -35.92, Math.min(s * 7.1, s * 17.15), Math.max(s * 7.1, s * 17.15));
    balustrade(g, f, [-34.7, s * 15.3], [4.3, s * 15.3], screen + 1.7, 1);
    balustrade(g, f, [8.6, s * 6.5], [8.6, s * 16.8], screen + 1.7, 1);
    // Down the sides of the court, across its back and in two rows at the front.
    for (let i = 0; i <= 12; i++) column(g, f, -34.9 + i * 3.22, s * 15.65, 0, screen, 0.42);
    for (let i = 0; i < 3; i++) column(g, f, -36.6, s * (7.4 + i * 2.75), 0, screen, 0.42, false);
    for (let i = 0; i < 4; i++) for (const x of [6.1, 8.4]) column(g, f, x, s * (6.7 + i * 3.25), 0, screen, 0.42, false);
    // Doors with warm light in the side walls.
    const { wall } = along(g, f, s < 0 ? [10.4, -17.9] : [-38.5, 17.9], s < 0 ? [-38.5, -17.9] : [10.4, 17.9]);
    for (const x of [12.3, 24.7, 36.5]) {
      bar(g, wall, [x - 1.35, x + 1.35], [0.7, 5.1], 0.55, shade(stone, 1.05));
      g.panel(wall, [x - 0.95, -0.72, 0.95], [x + 0.95, -0.72, 0.95], [x + 0.95, -0.72, 4.6], [x - 0.95, -0.72, 4.6], shade(lamp, 0.62), MAT_EMISSIVE);
    }
  }
  // The pyramid turns its corners to the sides of the court.
  const [px, r, h] = [-19.9, 3.65, 2.7];
  g.cylinder(f, px, 0, r + 0.75, r + 0.75, -0.1, r + 0.75, r + 0.75, 0.32, 4, shade(stone, 0.9), MAT_STONE, paving, MAT_STONE);
  const rim = [0, 1, 2, 3, 4].map((k): Vec3 => [px + r * Math.cos((k * Math.PI) / 2), r * Math.sin((k * Math.PI) / 2), 0.36]), tip: Vec3 = [px, 0, h];
  for (let k = 0; k < 4; k++) {
    g.tri(f, rim[k], rim[k + 1], tip, [0.3, 0.33, 0.31], MAT_STEEL);
    const mix = (a: Vec3, b: Vec3, t: number): [number, number, number] => {
      const p = a.map((v, i) => v + (b[i] - v) * t);
      return [...g.lngLatAt(f, p[0], p[1]), p[2] + 0.05];
    };
    for (let i = 0; i <= 4; i++) {
      const t = i / 5, foot = (u: number): Vec3 => rim[k].map((v, j) => v + (rim[k + 1][j] - v) * u) as Vec3;
      g.lineLngLat(mix(rim[k], tip, t), mix(rim[k + 1], tip, t), [0.72, 0.7, 0.62]);
      g.lineLngLat(mix(foot(t), foot(t), 0), mix(rim[k], tip, 1 - t).map((v, j) => v + (mix(rim[k + 1], tip, 1 - t)[j] - v) * 0) as [number, number, number], [0.72, 0.7, 0.62]);
    }
  }
  thinker(g, f, -7.6);
}

/** Rodin's Thinker: elbow on knee, chin on hand, on a tall block. */
function thinker(g: GeoBuilder, f: LocalFrame, x: number) {
  g.box(f, x, 0, 3.1, 3.1, -0.1, 0.3, shade(stone, 0.92), MAT_STONE);
  g.box(f, x, 0, 1.64, 1.64, 0.25, 2.1, shade(stone, 0.98), MAT_STONE);
  g.box(f, x, 0, 2, 2, 2.05, 2.28, shade(stone, 1.08), MAT_STONE);
  const at = (a: number, b: number): Point => [x + a, b];
  const limb = (a: Vec3, b: Vec3, r: number) => {
    // Four sides are enough at this size.
    const side = (p: Vec3, k: number): Vec3 => [x + p[0] + r * Math.cos((k * Math.PI) / 2 + 0.4) * 0.8, p[1] + r * Math.sin((k * Math.PI) / 2 + 0.4), p[2] + (k % 2 ? r : -r) * 0.5];
    for (let k = 0; k < 4; k++) g.panel(f, side(a, k), side(a, k + 1), side(b, k + 1), side(b, k), shade(bronze, 0.85 + 0.12 * k), MAT_STEEL);
  };
  g.dome(f, ...at(-0.25, 0), 0.72, 0.66, 2.2, 0.75, 4, 10, shade(bronze, 0.8), MAT_STEEL);
  limb([-0.35, 0, 2.8], [0.12, 0, 3.85], 0.42);
  for (const s of [-1, 1]) {
    limb([-0.2, s * 0.24, 3], [0.68, s * 0.28, 3.12], 0.21);
    limb([0.68, s * 0.28, 3.12], [0.5, s * 0.26, 2.3], 0.16);
    limb([0.1, s * 0.4, 3.85], [0.62, s * 0.12, 3.3], 0.14);
  }
  limb([0.62, 0.05, 3.3], [0.46, 0, 3.98], 0.12);
  g.dome(f, ...at(0.34, 0), 0.23, 0.21, 3.9, 0.46, 4, 8, bronze, MAT_STEEL);
}

/** The gate: one tall arch between paired columns, with a carved attic. */
function arch(g: GeoBuilder, f: LocalFrame) {
  const [x0, x1, half, top] = [4.7, 9.75, 5.55, 12.9], [w, spring] = [2.35, 5.6];
  for (const s of [-1, 1]) {
    // Each face runs along y, so the frames look out and in.
    const { wall } = along(g, f, s > 0 ? [x1, -half] : [x0, half], s > 0 ? [x1, half] : [x0, -half]), c = half;
    g.panel(wall, [0, 0, deep], [c - w, 0, deep], [c - w, 0, top], [0, 0, top], stone, MAT_STONE);
    g.panel(wall, [c + w, 0, deep], [2 * half, 0, deep], [2 * half, 0, top], [c + w, 0, top], stone, MAT_STONE);
    for (let k = 0; k < 12; k++) {
      const [a, b] = [Math.PI * (1 - k / 12), Math.PI * (1 - (k + 1) / 12)];
      const [p, q]: [Point, Point] = [[c + w * Math.cos(a), spring + w * Math.sin(a)], [c + w * Math.cos(b), spring + w * Math.sin(b)]];
      g.panel(wall, [p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], 0, top], [p[0], 0, top], stone, MAT_STONE);
      if (s > 0) g.panel(wall, [p[0], 0, p[1]], [p[0], x1 - x0, p[1]], [q[0], x1 - x0, q[1]], [q[0], 0, q[1]], shade(stone, 0.8), MAT_STONE);
      const out = (r: number, t: number): Vec3 => [c + r * Math.cos(t), -0.18, spring + r * Math.sin(t)];
      g.panel(wall, out(w, a), out(w, b), out(w + 0.45, b), out(w + 0.45, a), shade(stone, 1.12), MAT_STONE);
    }
    for (const x of [1.15, 2.55, 2 * half - 2.55, 2 * half - 1.15]) column(g, wall, x, -0.9, 0.02, screen, 0.44);
    for (const x of [1.85, 2 * half - 1.85]) bar(g, wall, [x - 1.35, x + 1.35], [screen, screen + 1.55], 1.6, shade(stone, 1.03));
    bar(g, wall, [-0.3, 2 * half + 0.3], [screen + 1.35, screen + 1.75], 1.95, shade(stone, 1.12));
    // The attic's carved panel, with a figure above each pair of columns.
    bar(g, wall, [c - 2.9, c + 2.9], [screen + 2.25, top - 0.6], 0.24, shade(stone, 0.9));
    for (const x of [1.85, 2 * half - 1.85]) figure(g, wall, x, -0.95, screen + 1.75);
  }
  for (const s of [-1, 1]) {
    const { wall, span } = along(g, f, s > 0 ? [x1, half] : [x0, -half], s > 0 ? [x0, half] : [x1, -half]);
    g.panel(wall, [0, 0, deep], [span, 0, deep], [span, 0, top], [0, 0, top], shade(stone, 0.95), MAT_STONE);
    g.panel(f, [x0, s * w, 0], [x1, s * w, 0], [x1, s * w, spring], [x0, s * w, spring], shade(stone, 0.8), MAT_STONE);
  }
  const cap: Point[] = [[x0, -half], [x1, -half], [x1, half], [x0, half]];
  band(g, f, cap, 0.55, top, top + 0.42, shade(stone, 1.12));
  g.box(f, (x0 + x1) / 2, 0, x1 - x0 - 0.6, 2 * half - 0.6, top + 0.3, top + 1.5, stone, MAT_STONE, roofing, MAT_STONE);
  // Broad steps lead up from the drive.
  const front = g.frame(...g.lngLatAt(f, 18.2, 0), 41.1 + 90);
  stairs(g, front, [-16.02, 16.02], [0, 4.6], [-2.3, -0.02], 14, shade(paving, 1.12), deep);
  for (const s of [-1, 1]) {
    g.box(f, 15.2, s * 16.4, 6.6, 1.2, deep, 0.45, shade(stone, 0.92), MAT_STONE, shade(stone, 1.05), MAT_STONE);
    g.box(f, 17.2, s * 16.4, 0.5, 0.5, 0.4, 2.9, bronze, MAT_STEEL);
    g.dome(f, 17.2, s * 16.4, 0.34, 0.34, 2.9, 0.55, 4, 8, lamp, MAT_EMISSIVE);
  }
}

/** A robed figure in stone, no more than a shape against the sky. */
function figure(g: GeoBuilder, f: LocalFrame, x: number, y: number, z: number) {
  g.box(f, x, y, 0.95, 0.8, z - 0.05, z + 0.3, stone, MAT_STONE);
  g.cylinder(f, x, y, 0.36, 0.3, z + 0.3, 0.27, 0.22, z + 1.35, 8, shade(stone, 1.05), MAT_STONE);
  g.cylinder(f, x, y, 0.36, 0.23, z + 1.3, 0.2, 0.15, z + 1.95, 8, shade(stone, 1.1), MAT_STONE);
  g.dome(f, x, y, 0.17, 0.17, z + 1.95, 0.32, 3, 8, shade(stone, 1.1), MAT_STONE);
}

/** The way in: six taller columns under a pediment-less porch at the back of the court. */
function porch(g: GeoBuilder, f: LocalFrame) {
  const [x0, x1, half, high] = [-38.1, -29.1, 6.3, 10.6];
  const { wall, span } = along(g, f, [x0 + 3.1, -half], [x0 + 3.1, half]);
  openings(g, wall, [0, span], [0.45, 6.6], { color: shade(stone, 0.96), columns: 3, rows: 1, wide: 0.5, tall: 0.84, deep: 0.45, lit: 1, lamp });
  openings(g, wall, [0, span], [6.6, high], { color: shade(stone, 0.96), columns: 3, rows: 1, wide: 0.5, tall: 0.4, deep: 0.45, lit: 0.4, lamp });
  g.box(f, (x0 + x1) / 2 + 0.3, 0, x1 - x0 + 1.2, 2 * half + 0.5, -0.1, 0.45, shade(stone, 0.92), MAT_STONE, paving, MAT_STONE);
  for (let i = 0; i < 6; i++) column(g, f, x1 - 0.75, (i - 2.5) * 2.2, 0.43, high, 0.5, false);
  g.box(f, (x0 + x1) / 2, 0, x1 - x0, 2 * half, high, high + 1.7, stone, MAT_STONE);
  g.box(f, (x0 + x1) / 2 + 0.25, 0, x1 - x0 + 0.5, 2 * half + 0.9, high + 1.7, high + 2.1, shade(stone, 1.12), MAT_STONE);
  g.box(f, (x0 + x1) / 2, 0, x1 - x0 - 1.4, 2 * half - 0.8, high + 2.05, high + 3.7, shade(stone, 0.97), MAT_STONE, roofing, MAT_STONE);
  for (let i = 0; i < 6; i++) figure(g, f, x1 - 0.05, (i - 2.5) * 2.2, high + 2.1);
}

/** Half of a round hall stands out at the back, under a shallow dome. */
function rotunda(g: GeoBuilder, f: LocalFrame) {
  const [cx, r, segs] = [-76.4, 6.8, 40];
  g.cylinder(f, cx, 0, r + 0.4, r + 0.4, deep, r + 0.4, r + 0.4, 1.15, segs, shade(stone, 0.88), MAT_STONE);
  g.cylinder(f, cx, 0, r, r, 0.8, r, r, 15.4, segs, stone, MAT_STONE);
  g.cylinder(f, cx, 0, r + 0.7, r + 0.7, 15.2, r + 0.7, r + 0.7, 15.65, segs, shade(stone, 1.12), MAT_STONE);
  g.cylinder(f, cx, 0, r - 0.2, r - 0.2, 15.6, r - 0.2, r - 0.2, 16.6, segs, shade(stone, 0.96), MAT_STONE);
  g.dome(f, cx, 0, r - 0.5, r - 0.5, 16.55, 4.4, 9, segs, shade(roofing, 1.05), MAT_STEEL);
  for (let i = 0; i < 6; i++) {
    const t = Math.PI * (0.62 + (i * 0.76) / 5), [c, s] = [Math.cos(t), Math.sin(t)];
    column(g, f, cx + (r + 0.35) * c, (r + 0.35) * s, 1.1, 12.3, 0.42);
    if (i === 5) continue;
    // Tall windows between the columns look out to the sea.
    const m = t + (Math.PI * 0.76) / 10, wall = g.frame(...g.lngLatAt(f, cx + (r - 0.05) * Math.cos(m), (r - 0.05) * Math.sin(m)), 41.1 + (m * 180) / Math.PI + 90);
    bar(g, wall, [-1, 1], [1.8, 8.4], 0.3, shade(stone, 1.06));
    g.panel(wall, [-0.7, -0.5, 2.1], [0.7, -0.5, 2.1], [0.7, -0.5, 8], [-0.7, -0.5, 8], noise(i, 4) < 0.6 ? shade(lamp, 0.55) : [0.12, 0.14, 0.16], noise(i, 4) < 0.6 ? MAT_EMISSIVE : MAT_STONE);
  }
  g.cylinder(f, cx, 0, r + 0.95, r + 0.95, 12.3, r + 0.95, r + 0.95, 12.85, segs, shade(stone, 1.02), MAT_STONE);
}

/** A bronze rider on a long pedestal, facing the drive. */
function rider(g: GeoBuilder, f: LocalFrame, x: number, y: number, z: number, sword: boolean) {
  g.box(f, x, y, 5.2, 4.2, z - 3, z + 0.45, shade(stone, 0.86), MAT_STONE);
  g.box(f, x, y, 4, 2, z + 0.4, z + 2.9, shade(stone, 0.96), MAT_STONE);
  g.box(f, x, y, 4.4, 2.4, z + 2.85, z + 3.1, shade(stone, 1.08), MAT_STONE);
  const base = z + 3.05;
  // Rings of eight points, joined one after another, make smooth limbs.
  const tube = (rings: [number, number, number, number, number][]) => {
    const at = ([a, b, h, w, t]: (typeof rings)[0], k: number): Vec3 => [x + a, y + b + w * Math.cos((k * Math.PI) / 4), base + h + t * Math.sin((k * Math.PI) / 4)];
    for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < 8; k++) {
      g.panel(f, at(rings[i], k), at(rings[i], k + 1), at(rings[i + 1], k + 1), at(rings[i + 1], k), shade(bronze, 0.8 + 0.4 * Math.max(0, Math.sin(((k + 0.5) * Math.PI) / 4))), MAT_STEEL);
    }
  };
  tube([[-1.62, 0, 1.95, 0.05, 0.05], [-1.45, 0, 1.95, 0.42, 0.44], [-0.9, 0, 1.92, 0.5, 0.52], [0, 0, 1.86, 0.44, 0.48], [0.8, 0, 1.95, 0.47, 0.55], [1.2, 0, 2.15, 0.36, 0.5], [1.55, 0, 2.7, 0.24, 0.36], [1.85, 0, 3.1, 0.18, 0.24], [2.35, 0, 2.86, 0.12, 0.13], [2.45, 0, 2.84, 0.02, 0.02]]);
  const leg = (a: number, b: number, foot: number, lift = 0) => {
    for (const [p, q, r] of [[[a, 1.75], [a + (foot - a) * 0.4, 0.95 + lift], 0.19], [[a + (foot - a) * 0.4, 0.95 + lift], [foot, lift], 0.11]] as [Point, Point, number][]) {
      const at = (e: Point, k: number): Vec3 => [x + e[0] + r * Math.cos((k * Math.PI) / 2 + 0.78), y + b + r * Math.sin((k * Math.PI) / 2 + 0.78), base + e[1]];
      for (let k = 0; k < 4; k++) g.panel(f, at(p, k), at(p, k + 1), at(q, k + 1), at(q, k), shade(bronze, 0.75 + 0.12 * k), MAT_STEEL);
    }
  };
  leg(-1.2, 0.27, -1.45); leg(-1.2, -0.27, -0.95); leg(0.95, 0.24, 0.9); leg(0.95, -0.24, 1.6, 0.55);
  tube([[-1.55, 0, 2.1, 0.1, 0.1], [-1.95, 0, 1.75, 0.13, 0.14], [-2.05, 0, 1, 0.05, 0.08]]);
  // The rider, standing in the stirrups with an arm raised.
  g.cylinder(f, x + 0.05, y, 0.3, 0.42, base + 2.1, 0.27, 0.34, base + 3.1, 8, shade(bronze, 1.05), MAT_STEEL);
  g.cylinder(f, x + 0.05, y, 0.27, 0.36, base + 3.1, 0.2, 0.26, base + 3.7, 8, shade(bronze, 1.1), MAT_STEEL);
  g.dome(f, x + 0.07, y, 0.18, 0.17, base + 3.68, 0.42, 4, 8, shade(bronze, 1.2), MAT_STEEL);
  for (const s of [-1, 1]) leg(0.1, s * 0.52, 0.35, 0.75);
  const reach: Vec3 = [x + 0.35, y - 0.55, base + 4.35], shoulder: Vec3 = [x + 0.05, y - 0.32, base + 3.55];
  const thin = (a: Vec3, b: Vec3, r: number) => {
    for (const [u, v] of [[r, 0], [-r / 2, r], [-r / 2, -r]].map((p, k, all) => [p, all[(k + 1) % 3]])) {
      g.panel(f, [a[0], a[1] + u[0], a[2] + u[1]], [a[0], a[1] + v[0], a[2] + v[1]], [b[0], b[1] + v[0], b[2] + v[1]], [b[0], b[1] + u[0], b[2] + u[1]], bronze, MAT_STEEL);
    }
  };
  thin(shoulder, reach, 0.11);
  // Joan holds up a sword, El Cid a lance with its pennon.
  if (sword) thin(reach, [reach[0] + 0.2, reach[1] - 0.05, reach[2] + 1.35], 0.05);
  else {
    thin([reach[0] - 0.75, reach[1], reach[2] - 1.5], [reach[0] + 0.8, reach[1], reach[2] + 1.6], 0.05);
    g.tri(f, [reach[0] + 0.75, reach[1], reach[2] + 1.5], [reach[0] + 0.45, reach[1], reach[2] + 0.9], [reach[0] - 0.5, reach[1], reach[2] + 1.45], shade(bronze, 1.2), MAT_STEEL);
  }
}
