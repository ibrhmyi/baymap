import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB, Vec3 } from "./landmarks3d";
import { along, band, bar, grow, noise, openings, shade, stairs } from "./masonry";
import { MAT_EMISSIVE, MAT_MEADOW, MAT_PV, MAT_STEEL, MAT_STONE } from "./materials";

/**
 * California Academy of Sciences, by Renzo Piano, 2008. Known: the outline, the
 * seven hills of the living roof, the round skylights over the two domes, the
 * rim of glass with 60,000 solar cells on slender steel columns, the glazed
 * piazza in the middle, the terrace on the roof, limestone walls kept from the
 * old museum on the concourse and clear glass elsewhere. Guessed: the bays, the
 * number of columns and the net of the piazza's roof.
 */
export const calAcademy: typeof LANDMARK_BUILDERS = [["Cal Academy", academy]];

const steel: RGB = [0.5, 0.52, 0.53];
const limestone: RGB = [0.56, 0.525, 0.45];
const meadow: RGB = [0.31, 0.42, 0.2];
const sky: RGB = [0.33, 0.42, 0.46];
const lamp: RGB = [0.84, 0.63, 0.38];
const glass: RGB = [0.1, 0.13, 0.155];
// The ground falls away at the back, where the foot of the walls shows.
const [floor, eaves, bed] = [0.6, 9.9, 11.6];
const rect = (x0: number, x1: number, y0: number, y1: number): Point[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

function academy(g: GeoBuilder) {
  const f = g.frame(-122.46609, 37.76983, 42);
  g.prism(f, rect(-84, 84, 30, 62.3), -9, floor, [0.3, 0.295, 0.28], MAT_STONE, [0.33, 0.325, 0.305], MAT_STONE);
  stairs(g, g.frame(...g.lngLatAt(f, 0, 68.3), 222), [-14, 14], [0, 6], [-1.9, floor], 10, [0.42, 0.41, 0.385], -9);
  walls(g, f);
  canopy(g, f);
  roof(g, f);
  piazza(g, f);
}

/** Clear glass on every side, with the old museum's two stone halls at the front. */
function walls(g: GeoBuilder, f: LocalFrame) {
  const body = rect(-72, 72, -44, 44);
  body.forEach((a, i) => {
    const { wall, span } = along(g, f, a, body[(i + 1) % 4]);
    g.panel(wall, [0, 0, -8], [span, 0, -8], [span, 0, floor], [0, 0, floor], [0.3, 0.3, 0.29], MAT_STONE);
    // Three storeys of glass between fine mullions; the halls glow in the evening.
    const bays = Math.round(span / 3.2), wide = span / bays, high = (eaves - floor) / 3;
    for (let k = 0; k < 3; k++) for (let b = 0; b < bays; b++) {
      const n = noise(b + i * 57, k + 3), room = noise(Math.floor(b / 4) + i * 11, k), on = room < 0.38, z = floor + k * high;
      g.panel(wall, [b * wide, 0, z], [(b + 1) * wide, 0, z], [(b + 1) * wide, 0, z + high], [b * wide, 0, z + high],
        on ? shade(lamp, 0.4 + 0.35 * n) : shade(glass, 0.8 + 0.4 * n), on ? MAT_EMISSIVE : MAT_STONE);
    }
    for (let b = 0; b <= bays; b++) fin(g, wall, b * wide, floor, eaves, 0.16, 0.38);
    for (let k = 1; k < 3; k++) bar(g, wall, [0, span], [floor + k * high - 0.12, floor + k * high + 0.12], 0.22, steel, MAT_STEEL);
  });
  // The stone halls stand either side of the lobby, five tall windows each.
  for (const s of [-1, 1]) {
    const [x0, x1] = s < 0 ? [-67, -19.5] : [19.5, 67], ring = rect(x0, x1, 38, 47), top = 8.6;
    ring.forEach((a, i) => {
      if (i === 0) return;
      const { wall, span } = along(g, f, a, ring[(i + 1) % 4]);
      if (i !== 2) return g.panel(wall, [0, 0, floor], [span, 0, floor], [span, 0, top], [0, 0, top], limestone, MAT_STONE);
      const [lng, lat] = g.lngLatAt(wall, 0, 0.9);
      openings(g, { ...wall, lng, lat }, [0, span], [floor, top], { color: limestone, columns: 5, rows: 1, wide: 0.36, tall: 0.7, deep: 0.9, lit: 0.6, lamp, glass });
      // Fluted pilasters in pairs between the windows.
      for (let k = 0; k <= 5; k++) for (const side of k === 0 ? [1] : k === 5 ? [-1] : [-1, 1]) {
        const x = (k * span) / 5 + side * 1.35;
        bar(g, wall, [x - 0.62, x + 0.62], [floor + 0.8, top - 1.5], 0.36, shade(limestone, 1.06));
        bar(g, wall, [x - 0.85, x + 0.85], [top - 1.75, top - 1.1], 0.6, shade(limestone, 1.1));
      }
    });
    band(g, f, ring, 0.7, floor - 0.2, floor + 1.1, shade(limestone, 0.9));
    band(g, f, ring, 0.75, top - 1.12, top - 0.3, shade(limestone, 1.04));
    band(g, f, ring, 1.15, top - 0.3, top + 0.1, shade(limestone, 1.12));
  }
  // The way in: a tall lit lobby and three pairs of doors under a steel hood.
  const { wall } = along(g, f, [18, 44], [-18, 44]);
  for (let i = 0; i < 10; i++) for (const [z0, z1] of [[floor, floor + 3.2], [floor + 3.2, floor + 7.5]])
    g.panel(wall, [3 + i * 3, -0.55, z0], [6 + i * 3, -0.55, z0], [6 + i * 3, -0.55, z1], [3 + i * 3, -0.55, z1], shade(lamp, 0.42 + 0.4 * noise(i, z0)), MAT_EMISSIVE);
  for (let x = 3; x <= 33; x += 3) fin(g, wall, x, floor, floor + 7.5, 0.2, 0.42, -0.55);
  bar(g, wall, [2.6, 33.4], [floor + 7.3, floor + 7.65], 4.2, steel, MAT_STEEL);
  bar(g, wall, [2.8, 33.2], [floor + 2.6, floor + 2.78], 1.1, steel, MAT_STEEL);
  for (const x of [9, 18, 27]) bar(g, wall, [x - 1.3, x + 1.3], [floor - 0.3, floor + 2.38], 0.95, [0.09, 0.1, 0.11], MAT_STEEL);
}

/** An upright with a sharp edge, so its two faces never lie together. */
function fin(g: GeoBuilder, wall: LocalFrame, x: number, z0: number, z1: number, wide: number, out: number, y = 0) {
  g.panel(wall, [x - wide / 2, y, z0], [x, y - out, z0], [x, y - out, z1], [x - wide / 2, y, z1], shade(steel, 1.05), MAT_STEEL);
  g.panel(wall, [x, y - out, z0], [x + wide / 2, y, z0], [x + wide / 2, y, z1], [x, y - out, z1], shade(steel, 0.85), MAT_STEEL);
}

/** The thin brim of solar glass, its ribs and the slender columns that hold it. */
function canopy(g: GeoBuilder, f: LocalFrame) {
  g.box(f, 0, 0, 162, 106, eaves + 0.45, eaves + 0.75, steel, MAT_STEEL, [0.075, 0.115, 0.17], MAT_PV);
  const rib = (x0: number, y0: number, x1: number, y1: number) => {
    const { wall, span } = along(g, f, [x0, y0], [x1, y1]), z = eaves + 0.46;
    // Deep at the wall, a knife's edge at the rim.
    const side = (y: number): Vec3[] => [[0, y, z - 0.95], [span, y, z - 0.18], [span, y, z], [0, y, z]];
    const [a, b] = [side(-0.09), side(0.09)];
    g.panel(wall, a[0], a[1], a[2], a[3], shade(steel, 0.9), MAT_STEEL);
    g.panel(wall, b[1], b[0], b[3], b[2], shade(steel, 0.9), MAT_STEEL);
    g.panel(wall, b[0], b[1], a[1], a[0], shade(steel, 0.7), MAT_STEEL);
  };
  for (let x = -72; x <= 72; x += 6) for (const s of [-1, 1]) {
    rib(x, s * 44, x, s * 52.8);
    if (Math.abs(x) % 12 === 0) mast(g, f, x, s * 50.6);
  }
  for (let y = -42; y <= 42; y += 6) for (const s of [-1, 1]) {
    rib(s * 72, y, s * 80.8, y);
    if (Math.abs(y) % 12 === 6) mast(g, f, s * 78.6, y);
  }
}

/** Four thin rods round a cable: the Academy's columns are mostly air. */
function mast(g: GeoBuilder, f: LocalFrame, x: number, y: number) {
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    g.cylinder(f, x + a * 0.2, y + b * 0.2, 0.075, 0.075, -8, 0.075, 0.075, eaves + 0.35, 5, shade(steel, 1.25), MAT_STEEL);
  }
  for (const z of [1.7, 4.2, 6.7]) g.box(f, x, y, 0.56, 0.56, z, z + 0.2, shade(steel, 1.1), MAT_STEEL);
}

const hills: [number, number, number, number][] = [
  [-36, 0, 11.8, 30], [36, 0, 11.8, 30], [-57, 29, 4.5, 15], [0, 29, 5.4, 15], [57, 29, 4.5, 15], [-55, -27, 5, 17], [55, -27, 5, 17],
];

function roof(g: GeoBuilder, f: LocalFrame) {
  g.box(f, 0, 0, 146, 89, eaves + 0.7, bed, steel, MAT_STEEL, meadow, MAT_MEADOW);
  // A shallow bell joins each hill to the meadow, level at the foot and on top.
  for (const [cx, cy, rise, radius] of hills) {
    const at = (r: number, i: number): Vec3 => {
      const a = (i * Math.PI) / 12;
      return [cx + r * Math.cos(a), cy + r * Math.sin(a), bed - 0.04 + (rise * (1 + Math.cos((Math.PI * r) / radius))) / 2];
    };
    for (let ring = 0; ring < 9; ring++) {
      const [a, b] = [(ring * radius) / 9, ((ring + 1) * radius) / 9];
      for (let i = 0; i < 24; i++) g.panel(f, at(a, i), at(b, i), at(b, i + 1), at(a, i + 1), meadow, MAT_MEADOW);
    }
    if (cy !== 0) continue;
    // Portholes open by themselves over the planetarium and the rainforest.
    for (let ring = 0; ring < 4; ring++) {
      const count = Math.max(1, ring * 6);
      for (let i = 0; i < count; i++) {
        const [x, y, z] = at(ring * 4.8, (i * 24) / count), ajar = noise(i + cx, ring) < 0.35 ? 0.5 : 0.12;
        g.cylinder(f, x, y, 1.48, 1.48, z - 1.36, 1.33, 1.33, z + 0.6, 10, shade(steel, 1.1), MAT_STEEL, [0.07, 0.08, 0.09], MAT_STONE);
        // The lid tips up along the slope of the hill.
        const t = ring ? (i / count) * Math.PI * 2 : 0, [c, s] = [Math.cos(t), Math.sin(t)];
        const lid = (k: number, up: number): Vec3 => {
          const q = (k / 10) * Math.PI * 2, [u, v] = [1.42 * Math.cos(q), 1.42 * Math.sin(q)];
          return [x + u * c - v * s, y + u * s + v * c, z + 0.78 + ajar * (u / 1.42 + 1) + up];
        };
        for (let k = 0; k < 10; k++) {
          g.tri(f, [x, y, z + 0.78 + ajar + 0.16], lid(k, 0.1), lid(k + 1, 0.1), sky, MAT_STEEL);
          g.panel(f, lid(k, -0.08), lid(k + 1, -0.08), lid(k + 1, 0.1), lid(k, 0.1), shade(steel, 1.2), MAT_STEEL);
        }
      }
    }
  }
  // The terrace where visitors look over the hills, with its lift and rails.
  const [x0, x1, y0, y1, z] = [-40.2, -18.6, 25.6, 36.4, bed + 0.75];
  g.box(f, (x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0, bed - 0.2, z, [0.3, 0.28, 0.25], MAT_STONE, [0.36, 0.33, 0.29], MAT_STONE);
  g.box(f, x1 - 3, y1 - 2.4, 4.6, 3.4, z - 0.1, z + 3, [0.17, 0.19, 0.2], MAT_STEEL, steel, MAT_STEEL);
  g.box(f, x1 - 7.5, y1 - 2.4, 3.6, 3, z + 2.55, z + 2.75, steel, MAT_STEEL);
  for (let i = 0; i <= 12; i++) {
    const x = x0 + 0.3 + ((x1 - x0 - 0.6) * i) / 12;
    g.box(f, x, y0 + 0.3, 0.1, 0.1, z - 0.05, z + 1.1, shade(steel, 1.2), MAT_STEEL);
    if (i < 6) g.box(f, x, y1 - 0.3, 0.1, 0.1, z - 0.05, z + 1.1, shade(steel, 1.2), MAT_STEEL);
  }
  g.box(f, (x0 + x1) / 2, y0 + 0.3, x1 - x0 - 0.5, 0.18, z + 1.05, z + 1.22, shade(steel, 1.2), MAT_STEEL);
  for (const x of [x0 + 0.3, x1 - 0.3]) g.box(f, x, (y0 + y1) / 2 - 1.8, 0.18, y1 - y0 - 4.2, z + 1.05, z + 1.22, shade(steel, 1.2), MAT_STEEL);
}

/** The glazed court in the middle: a net of steel that sags to an open eye. */
function piazza(g: GeoBuilder, f: LocalFrame) {
  const [x0, x1, y0, y1] = [-12.2, 11.2, -11.4, 18.5], [nx, ny] = [12, 16];
  g.box(f, (x0 + x1) / 2, (y0 + y1) / 2, x1 - x0 + 1.2, y1 - y0 + 1.2, bed - 0.1, bed + 0.22, shade(steel, 0.9), MAT_STEEL, [0.24, 0.2, 0.15], MAT_STONE);
  const at = (i: number, k: number, up = 0): Vec3 => {
    const [u, v] = [(2 * i) / nx - 1, (2 * k) / ny - 1];
    return [x0 + ((x1 - x0) * i) / nx, y0 + ((y1 - y0) * k) / ny, bed + 2.3 - 1.6 * (1 - u * u) * (1 - v * v) + up];
  };
  const eye = (i: number, k: number) => i >= 4 && i < 8 && k >= 5 && k < 11;
  for (let i = 0; i < nx; i++) for (let k = 0; k < ny; k++) {
    if (eye(i, k)) continue;
    // The panes near the eye catch the light from the tables below.
    const near = Math.max(0, 1 - Math.hypot((i - 5.5) / 5.2, (k - 7.5) / 6.6)) ** 1.5;
    const tone = (n: number) => sky.map((c, j) => (c + (lamp[j] * 0.62 - c) * near) * (0.9 + 0.2 * n)) as RGB;
    g.tri(f, at(i, k), at(i + 1, k), at(i + 1, k + 1), tone(noise(i, k)), MAT_STEEL);
    g.tri(f, at(i, k), at(i + 1, k + 1), at(i, k + 1), tone(noise(k, i)), MAT_STEEL);
  }
  const line = (a: Vec3, b: Vec3) => g.lineLngLat([...g.lngLatAt(f, a[0], a[1]), a[2]], [...g.lngLatAt(f, b[0], b[1]), b[2]], shade(steel, 1.3));
  for (let i = 0; i <= nx; i++) for (let k = 0; k < ny; k++) if (!(eye(i, k) && eye(i - 1, k))) line(at(i, k, 0.06), at(i, k + 1, 0.06));
  for (let k = 0; k <= ny; k++) for (let i = 0; i < nx; i++) if (!(eye(i, k) && eye(i, k - 1))) line(at(i, k, 0.06), at(i + 1, k, 0.06));
  // The rim stands on the planted roof; the tables below catch the light.
  const rim = grow(rect(x0, x1, y0, y1), 0.12);
  rim.forEach((a, i) => {
    const { wall, span } = along(g, f, a, rim[(i + 1) % 4]);
    g.panel(wall, [0, 0, bed], [span, 0, bed], [span, 0, bed + 2.35], [0, 0, bed + 2.35], shade(steel, 0.8), MAT_STEEL);
    bar(g, wall, [-0.2, span + 0.2], [bed + 2.2, bed + 2.5], 0.3, shade(steel, 1.15), MAT_STEEL);
  });
  for (const [i, k] of [[4.8, 6], [6.6, 7.4], [5, 9], [7, 9.8]]) {
    const [x, y] = at(i, k);
    g.cylinder(f, x, y, 0.5, 0.5, bed + 0.2, 0.5, 0.5, bed + 0.42, 10, lamp, MAT_EMISSIVE, shade(lamp, 0.8), MAT_EMISSIVE);
  }
}
