import type { Point } from "./catalog";
import { concourseGrounds } from "./concourseGrounds";
import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB, Vec3 } from "./landmarks3d";
import { band, bar, grow, shade, stairs } from "./masonry";
import { MAT_STONE } from "./materials";
import { buildMusicConcourse } from "./musicConcourse";

/**
 * The Spreckels Temple of Music at the head of the Music Concourse, by the
 * Reid brothers, 1900. Known: the outline (OpenStreetMap), a coffered shell 70
 * feet high faced in Colusa sandstone, a platform 45 feet wide, and a
 * peristyle on each side. Guessed: the number of columns, the depth of the
 * shell, and the height of the colonnades and of each moulding.
 */
export const templeOfMusic: typeof LANDMARK_BUILDERS = [
  ["Spreckels Temple of Music", temple],
  ["Music Concourse", buildMusicConcourse],
  ["Concourse grounds", concourseGrounds],
];

const stone: RGB = [0.47, 0.44, 0.37];
const warm: RGB = [0.6, 0.5, 0.36];
const flat: RGB = [0.24, 0.23, 0.21];
// The stage, the spring of the arch, its half width, and the top of the front.
const [stage, spring, half, attic, top] = [1.7, 9.3, 6.1, 18.2, 21.3];
const [front, side, mid, rear] = [-8.1, 8.9, 0.7, 11.9];
const box = (x0: number, x1: number, y0: number, y1: number): Point[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

function temple(g: GeoBuilder) {
  const f = g.frame(...g.lngLatAt(g.frame(-122.46857, 37.76985, 41.7), 0, 1.3), 131.7);
  shell(g, f);
  arch(g, f);
  for (const s of [-1, 1]) wing(g, f, s);
  // The house behind the shell: plain walls and a low roof.
  const back = box(-side + 0.6, side - 0.6, mid, rear), y = (mid + rear) / 2;
  for (const [a, b] of [[1, 2], [2, 3], [3, 0]]) g.panel(f, [...back[a], -3], [...back[b], -3], [...back[b], 12.4], [...back[a], 12.4], shade(stone, 0.9), MAT_STONE);
  const eaves = box(-side + 0.25, side - 0.25, mid + 0.25, rear + 0.4);
  g.prism(f, eaves, 12.4, 13.1, stone, MAT_STONE, stone, MAT_STONE);
  g.frustum(f, 0, y + 0.1, side * 2 - 1, rear - mid - 0.4, 13.1, 8, 2, 15, flat, MAT_STONE);
}

/** The curved back wall of the stage and the coffered half dome above it. */
function shell(g: GeoBuilder, f: LocalFrame) {
  const y0 = front + 1.9, bays = 10, rows = 5;
  g.deck(f, [[-half, front + 0.2], [half, front + 0.2], ...Array.from({ length: 21 }, (_, i): Point => [half * Math.cos((i * Math.PI) / 20), y0 + half * Math.sin((i * Math.PI) / 20)])], stage, shade(stone, 0.8), MAT_STONE);
  const on = (a: number, e: number, r: number): Vec3 => [r * Math.cos(e) * Math.cos(a), y0 + r * Math.cos(e) * Math.sin(a), spring + r * Math.sin(e)];
  for (let i = 0; i < bays; i++) {
    const [a, b] = [(i * Math.PI) / bays, ((i + 1) * Math.PI) / bays], glow = 0.62 + 0.3 * Math.sin((a + b) / 2);
    const low = (t: number, z: number, r = half): Vec3 => [r * Math.cos(t), y0 + r * Math.sin(t), z];
    g.panel(f, low(a, stage), low(b, stage), low(b, spring - 0.7), low(a, spring - 0.7), shade(warm, glow), MAT_STONE);
    g.panel(f, low(a, spring - 0.7, half - 0.25), low(b, spring - 0.7, half - 0.25), low(b, spring, half - 0.25), low(a, spring, half - 0.25), shade(warm, glow + 0.12), MAT_STONE);
    g.panel(f, low(a, spring, half - 0.25), low(b, spring, half - 0.25), low(b, spring), low(a, spring), warm, MAT_STONE);
    // A pilaster at each joint of the wall.
    if (i) g.panel(f, low(a - 0.05, stage, half - 0.2), low(a + 0.05, stage, half - 0.2), low(a + 0.05, spring - 0.7, half - 0.2), low(a - 0.05, spring - 0.7, half - 0.2), shade(warm, glow + 0.1), MAT_STONE);
    for (let k = 0; k < rows; k++) {
      const [e0, e1] = [(k * Math.PI) / 2 / rows, ((k + 1) * Math.PI) / 2 / rows], [da, de] = [(b - a) * 0.17, (e1 - e0) * 0.17];
      const outer = [on(a, e0, half), on(b, e0, half), on(b, e1, half), on(a, e1, half)];
      const inner = [on(a + da, e0 + de, half), on(b - da, e0 + de, half), on(b - da, e1 - de, half), on(a + da, e1 - de, half)];
      const deep = [on(a + da * 1.5, e0 + de * 1.5, half + 0.3), on(b - da * 1.5, e0 + de * 1.5, half + 0.3), on(b - da * 1.5, e1 - de * 1.5, half + 0.3), on(a + da * 1.5, e1 - de * 1.5, half + 0.3)];
      for (let n = 0; n < 4; n++) {
        const m = (n + 1) % 4;
        g.panel(f, outer[n], outer[m], inner[m], inner[n], shade(warm, glow * (1.05 - k * 0.05)), MAT_STONE);
        g.panel(f, inner[n], inner[m], deep[m], deep[n], shade(warm, glow * (n === 2 ? 0.75 : 0.52)), MAT_STONE);
      }
      g.panel(f, deep[0], deep[1], deep[2], deep[3], shade(warm, glow * 0.7), MAT_STONE);
    }
  }
}

/** The great front: an arch between paired columns, a cornice and a parapet. */
function arch(g: GeoBuilder, f: LocalFrame) {
  const deep = front + 1.9, steps = 22;
  for (const s of [-1, 1]) {
    g.panel(f, [s * half, front, -3], [s * side, front, -3], [s * side, front, attic - 2.4], [s * half, front, attic - 2.4], stone, MAT_STONE);
    g.panel(f, [s * half, front, stage], [s * half, deep, stage], [s * half, deep, spring], [s * half, front, spring], shade(warm, 0.75), MAT_STONE);
    g.panel(f, [s * side, front, -3], [s * side, mid, -3], [s * side, mid, attic - 2.4], [s * side, front, attic - 2.4], shade(stone, 0.94), MAT_STONE);
    // Columns in pairs on tall pedestals.
    g.box(f, s * 7.5, front - 0.97, 2.9, 1.54, -3, stage + 1.1, stone, MAT_STONE);
    for (const x of [6.72, 8.28]) column(g, f, s * x, front - 0.97, stage + 1.1, attic - 2.4, 0.47);
    // A raised panel in each corner over the arch, where the carved figures are.
    const cut = (t: number, r: number): Point => [s * r * Math.cos(t), spring + r * Math.sin(t)];
    for (let i = 0; i < 7; i++) {
      const [a, b] = [i, i + 1].map((n) => cut(0.35 + n * 0.115, half + 0.55)), ends: Point = [s * 5.75, attic - 2.75];
      g.tri(f, [a[0], front - 0.2, a[1]], [b[0], front - 0.2, b[1]], [ends[0], front - 0.2, ends[1]], shade(stone, 1.12), MAT_STONE);
    }
  }
  const at = (i: number, r = half): Point => [r * Math.cos((i * Math.PI) / steps), spring + r * Math.sin((i * Math.PI) / steps)];
  for (let i = 0; i < steps; i++) {
    const [a, b, c, d] = [at(i), at(i + 1), at(i + 1, half + 0.45), at(i, half + 0.45)], z = attic - 2.4;
    g.panel(f, [a[0], front, a[1]], [b[0], front, b[1]], [b[0], front, z], [a[0], front, z], stone, MAT_STONE);
    g.panel(f, [a[0], front - 0.22, a[1]], [b[0], front - 0.22, b[1]], [b[0], deep, b[1]], [a[0], deep, a[1]], shade(warm, 0.8), MAT_STONE);
    g.panel(f, [a[0], front - 0.22, a[1]], [b[0], front - 0.22, b[1]], [c[0], front - 0.22, c[1]], [d[0], front - 0.22, d[1]], shade(stone, i % 2 ? 1.12 : 1.05), MAT_STONE);
    g.panel(f, [d[0], front - 0.22, d[1]], [c[0], front - 0.22, c[1]], [c[0], front, c[1]], [d[0], front, d[1]], shade(stone, 1.1), MAT_STONE);
  }
  bar(g, f, [-0.5, 0.5], [spring + half - 0.15, attic - 2.5], 0.5, shade(stone, 1.15), MAT_STONE, front);
  g.panel(f, [-side, mid, 12], [side, mid, 12], [side, mid, attic], [-side, mid, attic], shade(stone, 0.85), MAT_STONE);
  const cap = box(-side, side, front - 1.2, mid + 0.25);
  band(g, f, cap, 0.2, attic - 2.4, attic - 1.5, stone);
  band(g, f, cap, 0.05, attic - 1.5, attic - 0.7, shade(stone, 0.95));
  band(g, f, cap, 0.95, attic - 0.7, attic, shade(stone, 1.1));
  // The attic steps back, with a tablet in the middle.
  const upper = box(-side, side, front, -3.6);
  g.prism(f, grow(upper, -0.3), attic - 0.1, top - 0.9, stone, MAT_STONE, flat, MAT_STONE);
  band(g, f, upper, 0.05, top - 0.9, top - 0.45, shade(stone, 1.08));
  g.box(f, 0, front + 1.9, 7.4, 2.6, top - 0.45, top, stone, MAT_STONE);
  bar(g, f, [-3.4, 3.4], [attic + 0.5, top - 1.2], 0.25, shade(stone, 1.1), MAT_STONE, front + 0.3);
  stairs(g, f, [-half + 0.4, half - 0.4], [front - 2.2, front + 0.1], [0.1, stage], 7, stone, -3);
}

function column(g: GeoBuilder, f: LocalFrame, x: number, y: number, z0: number, z1: number, r: number) {
  const white = shade(stone, 1.12);
  g.box(f, x, y, r * 2.6, r * 2.6, z0 - 0.02, z0 + 0.3, stone, MAT_STONE);
  g.cylinder(f, x, y, r * 1.2, r * 1.2, z0 + 0.3, r, r, z0 + 0.6, 14, white, MAT_STONE);
  g.cylinder(f, x, y, r, r, z0 + 0.6, r * 0.84, r * 0.84, z1 - 1.1, 14, white, MAT_STONE);
  g.cylinder(f, x, y, r * 0.86, r * 0.86, z1 - 1.1, r * 1.35, r * 1.35, z1 - 0.2, 10, stone, MAT_STONE);
  g.box(f, x, y, r * 2.7, r * 2.7, z1 - 0.2, z1 + 0.05, white, MAT_STONE);
}

/** One peristyle: two rows of columns under a roof with a balustrade. */
function wing(g: GeoBuilder, f: LocalFrame, s: number) {
  const [x0, x1, y0, y1] = [side, 27.1, -5.3, 1.2], [floor, beam, roof] = [0.9, 7.6, 9.4];
  const ring = box(Math.min(s * (x0 - 1.2), s * x1), Math.max(s * (x0 - 1.2), s * x1), y0, y1);
  g.prism(f, ring, -3, floor, shade(stone, 0.85), MAT_STONE, shade(stone, 0.8), MAT_STONE);
  const count = 6;
  for (let i = 0; i < count; i++) for (const y of [y0 + 0.7, y1 - 0.7]) column(g, f, s * (x0 + 1.5 + (i * (x1 - x0 - 2.3)) / (count - 1)), y, floor, beam, 0.38);
  g.deck(f, grow(ring, -0.2), beam + 0.3, shade(stone, 0.7), MAT_STONE);
  band(g, f, ring, 0.0, beam + 0.05, beam + 0.6, stone);
  band(g, f, ring, -0.2, beam + 0.6, roof - 0.5, shade(stone, 0.94));
  band(g, f, ring, 0.55, roof - 0.5, roof, shade(stone, 1.1));
  // Balusters between posts, under a rail.
  const rail = (a: Point, b: Point, posts: number) => {
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]], n = Math.round(Math.hypot(dx, dy) / 0.55);
    for (let i = dx ? 0 : 1; i <= (dx ? posts : posts - 1); i++) g.box(f, a[0] + (dx * i) / posts, a[1] + (dy * i) / posts, 0.72, 0.72, roof - 0.02, roof + 1.25, stone, MAT_STONE);
    for (let i = 1; i < n; i++) {
      const [x, y] = [a[0] + (dx * i) / n, a[1] + (dy * i) / n], along = Math.abs(dx) > Math.abs(dy);
      const [u, v] = along ? [0.11, 0] : [0, 0.11];
      g.panel(f, [x - u, y - v, roof], [x + u, y + v, roof], [x + u, y + v, roof + 0.85], [x - u, y - v, roof + 0.85], shade(stone, 0.95), MAT_STONE);
    }
    g.box(f, a[0] + dx / 2, a[1] + dy / 2, dx ? Math.abs(dx) : 0.32, dy ? Math.abs(dy) - 0.32 : 0.32, roof + 0.85, roof + 1.08, shade(stone, 1.08), MAT_STONE);
  };
  const [p, q] = [s * (x0 + 0.6), s * (x1 - 0.3)];
  rail([p, y0 + 0.3], [q, y0 + 0.3], 5);
  rail([q, y0 + 0.3], [q, y1 - 0.3], 2);
  rail([p, y1 - 0.3], [q, y1 - 0.3], 5);
}
