import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB, Vec3 } from "./landmarks3d";
import { along, band, bar, facade, grow, noise, openings, shade } from "./masonry";
import { MAT_EMISSIVE, MAT_STEEL, MAT_STONE } from "./materials";

/**
 * The Exposition Auditorium of 1915, now the Bill Graham Civic Auditorium, by
 * John Galen Howard, Frederick Meyer and John Reid Jr. Known: the outline with
 * its two end pavilions and the canopy on Grove Street, 37 m to the top
 * (OpenStreetMap), walls surveyed at 23 m, and a front of large arched
 * windows between paired columns under big cartouches. Guessed: how many
 * arches there are, the storeys' heights and the form of the hall's roof.
 */
export const civicAuditorium: typeof LANDMARK_BUILDERS = [["Civic Auditorium", auditorium]];

const stone: RGB = [0.52, 0.495, 0.45];
const lead: RGB = [0.215, 0.225, 0.235];
const flat: RGB = [0.29, 0.285, 0.275];
const bronze: RGB = [0.16, 0.13, 0.09];
const glass: RGB = [0.1, 0.12, 0.145];
const lamp: RGB = [0.84, 0.62, 0.37];
const [main, frieze, cornice, top] = [6.6, 17.8, 20.3, 23];
const box = (x0: number, x1: number, y0: number, y1: number): Point[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

function auditorium(g: GeoBuilder) {
  // Grove Street and the plaza lie down -y.
  const at = g.lngLatAt(g.frame(-122.41741, 37.77807, 9.2), 7, 0), f = g.frame(...at, 189.2);
  const body = box(-62, 62, -34.3, 41.3);
  walls(g, f, body, [0]);
  for (const s of [-1, 1]) {
    // The pavilions at both ends of the front, and the stairs on the sides.
    const x: Point = s < 0 ? [-41.5, -28.6] : [28.6, 41.5];
    pavilion(g, f, x);
    for (const [y0, y1] of [[-4.3, 5.8], [10.3, 20.1]]) {
      const bay = s < 0 ? box(-65.6, -61.2, y0, y1) : box(61.2, 65.6, y0, y1);
      g.prism(f, bay, -2, 18.6, shade(stone, 0.94), MAT_STONE, flat, MAT_STONE);
      band(g, f, bay, 0.3, 18.6, 19.2, stone);
      const { wall } = s < 0 ? along(g, f, [-65.6, y1], [-65.6, y0]) : along(g, f, [65.6, y0], [65.6, y1]);
      for (const c of [0.27, 0.73]) for (const z of [8, 12.6]) pane(g, wall, (y1 - y0) * c, 1.5, z, 2.9, noise(z, c + y0) < 0.4);
    }
    wing(g, f, s < 0 ? [-62, -41.5] : [41.5, 62]);
  }
  centre(g, f);
  canopy(g, f);
  hall(g, f);
}

/** The plain walls to the south, east and west, with the parapet all round. */
function walls(g: GeoBuilder, f: LocalFrame, ring: Point[], front: number[]) {
  g.prism(f, grow(ring, -1.2), -2, main - 0.3, shade(stone, 0.5), MAT_STONE, flat, MAT_STONE);
  band(g, f, ring, 0.35, -2, 0.9, shade(stone, 0.84));
  const inner = grow(ring, -0.45), o = { color: shade(stone, 0.95), glass, lamp, deep: 0.45 };
  inner.forEach((a, i) => {
    if (front.includes(i)) return;
    const { wall, span } = along(g, f, a, inner[(i + 1) % 4]), n = Math.round(span / 6.2);
    openings(g, wall, [-0.45, span + 0.45], [0.7, main], { ...o, columns: n, rows: 1, wide: 0.4, tall: 0.6, lit: 0.3 });
    openings(g, wall, [-0.45, span + 0.45], [main, frieze], { ...o, columns: n, rows: 2, wide: 0.42, tall: 0.62, lit: 0.35 });
  });
  band(g, f, ring, 0.35, main - 0.55, main + 0.05, stone);
  band(g, f, ring, 0.25, frieze, cornice - 0.8, stone);
  band(g, f, ring, 1.05, cornice - 0.8, cornice, shade(stone, 1.08));
  g.prism(f, grow(ring, -0.2), cornice, top, stone, MAT_STONE, flat, MAT_STONE);
  g.prism(f, grow(ring, 0.05), top - 0.35, top + 0.25, shade(stone, 1.06), MAT_STONE, flat, MAT_STONE);
  // Plant and stair heads on the roof, clear of the hall.
  for (const [x, y, w, d, h] of [[-48, -12, 9, 5, 2.4], [-46, 24, 12, 7, 3], [48, 22, 10, 8, 2.8], [47, -14, 7, 5, 2.2], [-20, 36, 14, 4, 1.8], [22, 36, 11, 4, 1.8]]) g.box(f, x, y, w, d, top + 0.1, top + h, shade(flat, 0.9 + 0.2 * noise(x, y)), MAT_STONE);
}

/** A framed pane on a plain wall. */
function pane(g: GeoBuilder, wall: LocalFrame, x: number, w: number, z: number, h: number, on: boolean) {
  bar(g, wall, [x - w / 2 - 0.25, x + w / 2 + 0.25], [z - 0.25, z + h + 0.25], 0.2, stone);
  g.panel(wall, [x - w / 2, -0.4, z], [x + w / 2, -0.4, z], [x + w / 2, -0.4, z + h], [x - w / 2, -0.4, z + h], on ? shade(lamp, 0.7) : glass, on ? MAT_EMISSIVE : MAT_STONE);
}

/** Three great arches between paired columns, over a row of doors. */
function centre(g: GeoBuilder, f: LocalFrame) {
  const { wall, span } = along(g, f, [-28.6, -33.4], [28.6, -33.4]), bay = span / 3, deep = 0.9;
  openings(g, wall, [0, span], [0.7, main], { columns: 15, rows: 1, wide: 0.52, tall: 0.72, deep, color: shade(stone, 0.92), glass, lamp, lit: 0.8 });
  openings(g, wall, [0, span], [main, frieze], { columns: 3, rows: 1, wide: 0.62, tall: 0.88, deep, arch: true, steps: 14, color: stone, glass, lamp, lit: 1 });
  for (let i = 0; i < 3; i++) {
    const x = (i + 0.5) * bay, half = bay * 0.31, z0 = main + (frieze - main) * 0.066, head = z0 + (frieze - main) * 0.88;
    // Bronze bars divide each window, and a keystone closes the arch.
    for (let k = -3; k <= 3; k++) {
      const u = (k * half) / 3.5, high = head - half + Math.sqrt(half * half - u * u);
      bar(g, wall, [x + u - 0.11, x + u + 0.11], [z0, high - 0.05], 0.3, bronze, MAT_STEEL);
    }
    for (const z of [z0 + 2.4, z0 + 4.6]) bar(g, wall, [x - half + 0.2, x + half - 0.2], [z, z + 0.32], 0.48, bronze, MAT_STEEL);
    bar(g, wall, [x - 0.65, x + 0.65], [head - 0.4, frieze + 0.1], 1.6, shade(stone, 1.08));
    // The moulding that follows the arch.
    for (let k = 0; k < 14; k++) {
      const p = (n: number, r: number): Vec3 => [x + r * Math.cos(Math.PI * (1 - n / 14)), -deep - 0.2, head - half + r * Math.sin(Math.PI * (1 - n / 14))];
      g.panel(wall, p(k, half), p(k + 1, half), p(k + 1, half + 0.7), p(k, half + 0.7), shade(stone, 1.1), MAT_STONE);
    }
  }
  for (const x of [3.25, bay, bay * 2, span - 3.25]) {
    for (const s of [-1, 1]) column(g, wall, x + s * 1.15, -2.05);
    g.box(wall, x, -1.85, 4.3, 2.4, main - 0.6, main + 0.35, stone, MAT_STONE);
    g.box(wall, x, -1.9, 4.5, 2.5, frieze - 0.3, cornice - 0.98, stone, MAT_STONE);
    cartouche(g, wall, x, -3.25, cornice + 1.5, 1.35);
    g.box(wall, x, -2.2, 3.2, 1.7, cornice - 0.2, top + 0.6, stone, MAT_STONE);
  }
  bar(g, wall, [0.6, span - 0.6], [0.4, 1.15], 1.5, shade(stone, 0.84));
}

function column(g: GeoBuilder, wall: LocalFrame, x: number, y: number) {
  g.box(wall, x, y, 1.55, 1.55, main + 0.35, main + 0.75, stone, MAT_STONE);
  g.cylinder(wall, x, y, 0.66, 0.66, main + 0.7, 0.55, 0.55, frieze - 1.4, 16, shade(stone, 1.08), MAT_STONE);
  g.cylinder(wall, x, y, 0.56, 0.56, frieze - 1.4, 0.88, 0.88, frieze - 0.5, 12, shade(stone, 1.03), MAT_STONE);
  g.box(wall, x, y, 1.8, 1.7, frieze - 0.5, frieze - 0.1, stone, MAT_STONE);
}

/** An oval shield in a scrolled frame. */
function cartouche(g: GeoBuilder, wall: LocalFrame, x: number, y: number, z: number, r: number) {
  const n = 18, p = (k: number, by: number, out: number): Vec3 => {
    const t = (k * 2 * Math.PI) / n, scroll = by > 1 ? 1 + 0.09 * Math.cos(4 * t) : 1;
    return [x + r * by * scroll * 0.86 * Math.cos(t), y - out, z + r * by * scroll * 1.1 * Math.sin(t)];
  };
  for (let k = 0; k < n; k++) {
    g.tri(wall, [x, y - 0.62, z], p(k, 0.72, 0.4), p(k + 1, 0.72, 0.4), shade(stone, 1.12), MAT_STONE);
    g.panel(wall, p(k, 0.72, 0.3), p(k + 1, 0.72, 0.3), p(k + 1, 1, 0.55), p(k, 1, 0.55), shade(stone, 0.85), MAT_STONE);
    g.panel(wall, p(k, 1, 0.55), p(k + 1, 1, 0.55), p(k + 1, 1.3, 0.2), p(k, 1.3, 0.2), shade(stone, 1.05), MAT_STONE);
    g.panel(wall, p(k, 1.3, 0.2), p(k + 1, 1.3, 0.2), p(k + 1, 1.3, -0.25), p(k, 1.3, -0.25), shade(stone, 0.8), MAT_STONE);
  }
}

/** An end pavilion: one arch between pilasters, a little proud of the front. */
function pavilion(g: GeoBuilder, f: LocalFrame, [x0, x1]: Point) {
  const ring = box(x0, x1, -37.1, -30), { wall, span } = along(g, f, [x0, -36.4], [x1, -36.4]);
  band(g, f, ring, 0.35, -2, 0.7, shade(stone, 0.84));
  openings(g, wall, [0, span], [0.7, main], { columns: 3, rows: 1, wide: 0.42, tall: 0.62, deep: 0.7, color: shade(stone, 0.92), glass, lamp, lit: 0.5 });
  openings(g, wall, [0, span], [main, frieze], { columns: 1, rows: 1, wide: 0.42, tall: 0.8, deep: 0.7, arch: true, color: stone, glass, lamp, lit: 1 });
  for (const u of [-0.9, 0.9]) bar(g, wall, [span / 2 + u - 0.1, span / 2 + u + 0.1], [main + 0.9, frieze - 2], 0.28, bronze, MAT_STEEL);
  bar(g, wall, [span * 0.31, span * 0.69], [main + 4.4, main + 4.7], 0.46, bronze, MAT_STEEL);
  for (const x of [x0, x1]) {
    const side = x === x0 ? along(g, f, [x0, -33.2], [x0, -37.1]) : along(g, f, [x1, -37.1], [x1, -33.2]);
    g.panel(side.wall, [0, 0, 0.7], [side.span, 0, 0.7], [side.span, 0, frieze], [0, 0, frieze], shade(stone, 0.96), MAT_STONE);
  }
  for (const u of [1.1, 2.7, span - 2.7, span - 1.1]) {
    bar(g, wall, [u - 0.55, u + 0.55], [main + 0.05, frieze - 0.45], 1.15, shade(stone, 1.07));
    bar(g, wall, [u - 0.72, u + 0.72], [frieze - 1, frieze - 0.2], 1.4, stone);
  }
  band(g, f, ring, 0.7, main - 0.75, main + 0.25, stone);
  band(g, f, ring, 0.45, frieze - 0.2, cornice - 0.6, stone);
  band(g, f, ring, 1.25, cornice - 0.6, cornice + 0.2, shade(stone, 1.08));
  g.prism(f, grow(ring, 0.05), cornice, top + 1.3, stone, MAT_STONE, flat, MAT_STONE);
  g.prism(f, grow(ring, 0.35), top + 1, top + 1.6, shade(stone, 1.06), MAT_STONE, flat, MAT_STONE);
  cartouche(g, wall, span / 2, -0.95, cornice + 2.62, 1.45);
}

/** The outer wings of the front. */
function wing(g: GeoBuilder, f: LocalFrame, [x0, x1]: Point) {
  const { wall, span } = along(g, f, [x0, -33.85], [x1, -33.85]), o = { color: shade(stone, 0.97), glass, lamp, deep: 0.45 };
  openings(g, wall, [0, span], [0.7, main], { ...o, columns: 4, rows: 1, wide: 0.4, tall: 0.6, lit: 0.5 });
  openings(g, wall, [0, span], [main, frieze], { ...o, columns: 4, rows: 1, wide: 0.44, tall: 0.72, arch: true, lit: 0.6 });
  for (let i = 0; i <= 4; i++) {
    const x = Math.min(span - 0.8, Math.max(0.8, (i * span) / 4));
    bar(g, wall, [x - 0.4, x + 0.4], [main + 0.48, frieze - 0.3], 0.85, shade(stone, 1.06));
  }
}

/** The canopy over the doors: a thin roof on slender posts, bright below. */
function canopy(g: GeoBuilder, f: LocalFrame) {
  const z = 5, dark: RGB = [0.1, 0.1, 0.105];
  g.prism(f, box(-27, 27, -43.6, -34.6), z, z + 0.45, dark, MAT_STEEL, shade(dark, 1.6), MAT_STONE);
  g.deck(f, box(-26.6, 26.6, -43.2, -35), z - 0.05, shade(lamp, 0.55), MAT_EMISSIVE);
  for (let i = 0; i < 7; i++) g.cylinder(f, -25.8 + i * 8.6, -42.6, 0.14, 0.14, -1, 0.14, 0.14, z, 8, dark, MAT_STEEL);
}

/** The hall in the middle rises as an eight-sided roof to a lantern. */
function hall(g: GeoBuilder, f: LocalFrame) {
  const eight = (r: number): Point[] => Array.from({ length: 8 }, (_, i) => [r * Math.cos(((i + 0.5) * Math.PI) / 4), 2 + r * Math.sin(((i + 0.5) * Math.PI) / 4)]);
  const [drum, eave] = [27.4, 26.6];
  facade(g, f, eight(drum), [top - 0.2, eave], 4.2, 1, { color: shade(stone, 0.85), glass, lamp, wide: 0.6, tall: 0.55, deep: 0.35, lit: 0.6 });
  band(g, f, eight(drum), 0.7, eave, eave + 0.5, stone);
  const steps = 4, rim = (i: number) => eight(drum - 0.4 - i * 5.2), z = (i: number) => eave + 0.5 + i * 1.95;
  for (let i = 0; i < steps; i++) {
    const [a, b] = [rim(i), rim(i + 1)];
    a.forEach((p, k) => {
      const j = (k + 1) % 8;
      g.panel(f, [...p, z(i)] as Vec3, [...a[j], z(i)] as Vec3, [...b[j], z(i + 1)] as Vec3, [...b[k], z(i + 1)] as Vec3, shade(lead, 0.92 + 0.14 * noise(k, i)), MAT_STONE);
    });
  }
  // Ribs down the corners.
  const [foot, head] = [rim(0), rim(steps)];
  foot.forEach((p, k) => {
    const q = head[k], long = Math.hypot(...p), side: Point = [(-p[1] / long) * 0.3, (p[0] / long) * 0.3];
    g.panel(f, [p[0] - side[0], p[1] - side[1], z(0) + 0.25], [p[0] + side[0], p[1] + side[1], z(0) + 0.25], [q[0] + side[0], q[1] + side[1], z(steps) + 0.25], [q[0] - side[0], q[1] - side[1], z(steps) + 0.25], shade(lead, 1.35), MAT_STONE);
  });
  const crown = z(steps);
  facade(g, f, eight(5.6), [crown - 0.3, crown + 1.6], 2, 1, { color: shade(stone, 0.8), glass, lamp, wide: 0.7, tall: 0.6, deep: 0.25, lit: 1 });
  band(g, f, eight(5.6), 0.35, crown + 1.6, crown + 1.85, stone);
  const cap = eight(5.4);
  cap.forEach((p, k) => g.tri(f, [...p, crown + 1.85] as Vec3, [...cap[(k + 1) % 8], crown + 1.85] as Vec3, [0, 2, 37], shade(lead, 0.95 + 0.1 * noise(k, 9)), MAT_STONE));
}
