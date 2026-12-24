import type { Point } from "./catalog";
import { drape, rolling } from "./drape";
import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB, Vec3 } from "./landmarks3d";
import { noise, shade, stairs } from "./masonry";
import { MAT_EMISSIVE, MAT_FOLIAGE, MAT_STEEL, MAT_STONE } from "./materials";
import { palm } from "./planting";

/**
 * The Conservatory of Flowers in Golden Gate Park, 1879, in white painted wood
 * and glass on a masonry foot. Known: the outline; the eight-sided pavilion
 * with an arched roof, a clerestory and a dome nearly 60 feet high; dormers
 * with peaked roofs on three sides; the glazed vestibule to the south; L-shaped
 * wings of one storey on four-centred Tudor arches, 240 feet from end to end,
 * with a cupola where their arms meet; the steps up the bank. Guessed: the
 * heights between, the spacing of the ribs, the cupolas' form, the sheds'
 * height, the palms and the pattern of the flower beds.
 */
export const flowerConservatory: typeof LANDMARK_BUILDERS = [["Conservatory of Flowers", conservatory], ["Conservatory gardens", gardens]];

const white: RGB = [0.62, 0.61, 0.575];
const panes: RGB = [0.37, 0.41, 0.39];
const foot = 0.9;
const place = (g: GeoBuilder) => g.frame(-122.46018, 37.7726, 6);

const less = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: Vec3): Vec3 => {
  const long = Math.hypot(...a) || 1;
  return [a[0] / long, a[1] / long, a[2] / long];
};
const step = (a: Vec3, n: Vec3, by: number): Vec3 => [a[0] + n[0] * by, a[1] + n[1] * by, a[2] + n[2] * by];

/**
 * Panes between the points of a net, with white ribs up its columns and thin
 * bars along its rows. Rows climb; columns run so that the outside is on the
 * side of `cross(along, up)`.
 */
function lattice(g: GeoBuilder, f: LocalFrame, net: Vec3[][], seed: number, bars = net.map((_, i) => i), rib = 0.17) {
  const wood = (a: Vec3, b: Vec3, n: Vec3, half: number, out: number) => {
    // Two faces that meet in a ridge.
    const side = unit(cross(n, less(b, a))), [ra, rb] = [step(a, n, out), step(b, n, out)];
    g.panel(f, step(a, side, -half), step(b, side, -half), rb, ra, shade(white, 0.86), MAT_STONE);
    g.panel(f, step(b, side, half), step(a, side, half), ra, rb, white, MAT_STONE);
  };
  for (let i = 0; i + 1 < net.length; i++) for (let k = 0; k + 1 < net[i].length; k++) {
    const [a, b, c, d] = [net[i][k], net[i][k + 1], net[i + 1][k + 1], net[i + 1][k]];
    const n = unit(cross(less(b, a), less(d, a))), glow = noise(i * 3 + seed, k + seed * 7);
    const flat = Math.hypot(...less(c, d)) < 0.01 || Math.hypot(...n) < 0.5;
    // A lamp among the leaves here and there, and the green of the plants.
    const color: RGB = glow > 0.86 ? [0.47, 0.455, 0.36] : shade(panes, 0.8 + 0.45 * glow);
    if (flat) g.tri(f, a, b, d, color, MAT_STONE);
    else g.panel(f, a, b, c, d, color, glow > 0.86 ? MAT_EMISSIVE : MAT_STONE);
    wood(a, d, n, 0.1, rib);
    if (k + 2 === net[i].length && Math.hypot(...less(b, net[i][0])) > 0.1) wood(b, c, n, 0.1, rib);
    if (bars.includes(i)) wood(a, b, n, 0.06, rib - 0.04);
  }
}

/** The outline of a wing: glass walls that bend over in a Tudor arch. */
const arch: [number, number][] = [[1, foot], [1, 3.1], [0.955, 4.05], [0.83, 4.95], [0.62, 5.75], [0.34, 6.4], [0, 6.85]];

/** A glass vault along the frame's x axis, closed by a glazed end where asked. */
function vault(g: GeoBuilder, f: LocalFrame, [x0, x1]: Point, half: number, ends: [boolean, boolean], seed: number, tall = 1) {
  const n = Math.round((x1 - x0) / 1.35), at = (i: number) => x0 + ((x1 - x0) * i) / n, lift = (z: number) => foot + (z - foot) * tall;
  for (const s of [-1, 1]) {
    const net = arch.map(([w, z]) => Array.from({ length: n + 1 }, (_, i): Vec3 => [at(s < 0 ? i : n - i), s * half * w, lift(z)]));
    lattice(g, f, net, seed + s, [1, 3, 5]);
  }
  g.box(f, (x0 + x1) / 2, 0, x1 - x0, 0.3, lift(6.85) - 0.1, lift(6.85) + 0.4, white, MAT_STONE);
  for (const [k, x] of [x0, x1].entries()) {
    if (!ends[k]) continue;
    const s = k ? 1 : -1, wide = half < 3 ? [-1, -0.62, 0, 0.62, 1] : [-1, -0.955, -0.83, -0.62, -0.34, 0, 0.34, 0.62, 0.83, 0.955, 1];
    const top = wide.map((w) => lift(arch.find(([a]) => a === Math.abs(w) && a < 1)?.[1] ?? 3.1));
    const net = [0, 0.42, 1].map((t) => wide.map((w, i): Vec3 => [x + s * 0.05, s * w * half, foot + (top[i] - foot) * t]));
    lattice(g, f, net, seed + 5 + k, [1]);
    // The arch of the end wall, proud of the vault.
    for (let i = 0; i + 1 < wide.length; i++) {
      const [a, b]: Vec3[] = [i, i + 1].map((j) => [x + s * 0.3, s * wide[j] * half, top[j] + 0.1]);
      g.panel(f, step(a, [0, 0, 1], -0.35), step(b, [0, 0, 1], -0.35), step(b, [0, 0, 1], 0.15), step(a, [0, 0, 1], 0.15), white, MAT_STONE);
      g.panel(f, step(a, [0, 0, 1], 0.15), step(b, [0, 0, 1], 0.15), [b[0] - s * 0.3, b[1], b[2] + 0.15], [a[0] - s * 0.3, a[1], a[2] + 0.15], white, MAT_STONE);
    }
    knob(g, f, x + s * 0.1, 0, lift(6.85) + 0.3, 0.8);
  }
}

/** A turned wooden finial. */
function knob(g: GeoBuilder, f: LocalFrame, x: number, y: number, z: number, high: number) {
  g.cylinder(f, x, y, high * 0.09, high * 0.09, z, high * 0.06, high * 0.06, z + high * 0.4, 6, white, MAT_STONE);
  g.cylinder(f, x, y, high * 0.17, high * 0.17, z + high * 0.4, high * 0.12, high * 0.12, z + high * 0.58, 6, white, MAT_STONE, white, MAT_STONE);
  g.cylinder(f, x, y, high * 0.07, high * 0.07, z + high * 0.58, 0.01, 0.01, z + high, 6, white, MAT_STONE);
}

/** An eight-sided net: square with cut corners, `half` wide, `cut` off each corner, by level. */
function octagon(x: number, y: number, levels: [number, number, number][], long: number, short: number): Vec3[][] {
  return levels.map(([half, cut, z]) => {
    const c = half - cut, corners: Point[] = [[-c, -half], [c, -half], [half, -c], [half, c], [c, half], [-c, half], [-half, c], [-half, -c]];
    const row: Vec3[] = [];
    corners.forEach((p, i) => {
      const q = corners[(i + 1) % 8], n = i % 2 ? short : long;
      for (let k = 0; k < n; k++) row.push([x + p[0] + ((q[0] - p[0]) * k) / n, y + p[1] + ((q[1] - p[1]) * k) / n, z]);
    });
    return [...row, row[0]];
  });
}

function conservatory(g: GeoBuilder) {
  const f = place(g), [cx, cy] = [-4, 1.75], stone = shade(white, 0.72);
  const at = (x: number, y: number, turn = 0) => g.frame(...g.lngLatAt(f, x, y), 6 + turn);
  // The wings: a long arm to each side and a short one towards the garden.
  for (const [s, far, mid] of [[-1, 41.25, -35.2], [1, 33.15, 27.4]]) {
    const y = s < 0 ? 1.75 : 2, near = s < 0 ? 12.4 : 4.4, half = 5.4;
    g.prism(f, [[s * near, y - half - 0.2], [s * (far + 0.2), y - half - 0.2], [s * (far + 0.2), y + half + 0.2], [s * near, y + half + 0.2]], -3, foot, stone, MAT_STONE, stone, MAT_STONE);
    g.prism(f, [[mid - half - 0.15, -13.2], [mid + half + 0.15, -13.2], [mid + half + 0.15, 1], [mid - half - 0.15, 1]], -3, foot - 0.2, stone, MAT_STONE, stone, MAT_STONE);
    vault(g, at(0, y), s < 0 ? [-far, -near] : [near, far], half, [s < 0, s > 0], s * 10);
    vault(g, at(mid, 0, -90), [-1.2, 13], half, [false, true], s * 20, 1.03);
    // A small porch at the end of the short arm.
    vault(g, at(mid, 0, -90), [13.3, 14.3], 1.7, [false, true], s * 30, 0.62);
    // The cupola over the crossing.
    const [x, z] = [mid, 6.4];
    g.cylinder(f, x, y, 2.5, 2.5, z, 2.3, 2.3, z + 1.2, 8, white, MAT_STONE, white, MAT_STONE);
    lattice(g, f, octagon(x, y, [[1.95, 0.8, z + 1.1], [1.95, 0.8, z + 2.3]], 3, 2), s * 3);
    g.cylinder(f, x, y, 2.45, 2.45, z + 2.3, 2.45, 2.45, z + 2.55, 8, white, MAT_STONE, white, MAT_STONE);
    lattice(g, f, octagon(x, y, [[1.95, 0.8, z + 2.55], [1.7, 0.7, z + 3.4], [1.05, 0.43, z + 4.1], [0.2, 0.08, z + 4.45]], 3, 2), s * 4, []);
    knob(g, f, x, y, z + 4.4, 1.7);
  }

  // The pavilion: glass walls, an arched roof, a clerestory and the dome.
  g.prism(f, octagon(cx, cy, [[9, 3.05, 0]], 1, 1)[0].slice(0, 8).map(([x, y]): Point => [x, y]), -3, foot + 0.2, stone, MAT_STONE, stone, MAT_STONE);
  lattice(g, f, octagon(cx, cy, [[8.7, 3, foot + 0.2], [8.7, 3, 4.6], [8.7, 3, 6]], 8, 3), 1, [1]);
  const eave = octagon(cx, cy, [[9.05, 3.1, 0]], 1, 1)[0].slice(0, 8).map(([x, y]): Point => [x, y]);
  g.prism(f, eave, 6, 6.45, white, MAT_STONE, white, MAT_STONE);
  lattice(g, f, octagon(cx, cy, [[8.7, 3, 6.45], [8.25, 2.9, 7.7], [7.35, 2.65, 8.8], [6.1, 2.3, 9.7], [4.9, 2, 10.3]], 8, 3), 2, [2]);
  const ring = (half: number, cut: number): Point[] => octagon(cx, cy, [[half, cut, 0]], 1, 1)[0].slice(0, 8).map(([x, y]): Point => [x, y]);
  g.prism(f, ring(5.1, 2.1), 10.2, 10.7, white, MAT_STONE, white, MAT_STONE);
  lattice(g, f, octagon(cx, cy, [[4.6, 1.85, 10.7], [4.6, 1.85, 12.5]], 6, 4), 3);
  g.prism(f, ring(5, 2.05), 12.5, 12.95, white, MAT_STONE, white, MAT_STONE);
  lattice(g, f, octagon(cx, cy, [[4.6, 1.85, 12.95], [4.45, 1.8, 14.1], [3.95, 1.6, 15.2], [3.05, 1.25, 16.15], [1.8, 0.74, 16.85], [0.7, 0.28, 17.15]], 6, 4), 4, [2]);
  g.cylinder(f, cx, cy, 0.95, 0.95, 17, 0.8, 0.8, 17.6, 8, white, MAT_STONE, white, MAT_STONE);
  knob(g, f, cx, cy, 17.6, 2.6);

  // Dormers with peaked roofs to the west, south and east.
  for (const turn of [-90, 0, 90]) {
    const d = at(cx, cy, turn), y = -8.6, half = 2.1;
    const wide = [-1, -0.5, 0, 0.5, 1];
    lattice(g, d, [6.6, 8.3].map((z) => wide.map((w): Vec3 => [w * half, y, z])), turn, [0, 1]);
    g.tri(d, [-half - 0.35, y - 0.25, 8.4], [half + 0.35, y - 0.25, 8.4], [0, y - 0.25, 10.1], white, MAT_STONE);
    g.tri(d, [-half * 0.6, y - 0.42, 8.65], [half * 0.6, y - 0.42, 8.65], [0, y - 0.42, 9.55], shade(panes, 0.8), MAT_STONE);
    for (const s of [-1, 1]) {
      const roof: Vec3[] = [[s * (half + 0.35), y - 0.25, 8.4], [s * (half + 0.35), y + 3, 8.4], [0, y + 4.4, 10.1], [0, y - 0.25, 10.1]];
      const cheek: Vec3[] = [[s * half, y, 6.5], [s * half, y + 2.6, 6.5], [s * half, y + 2.6, 8.4], [s * half, y, 8.4]];
      if (s < 0) for (const list of [roof, cheek]) list.reverse();
      g.panel(d, roof[0], roof[1], roof[2], roof[3], shade(white, 0.92), MAT_STONE);
      g.panel(d, cheek[0], cheek[1], cheek[2], cheek[3], panes, MAT_STONE);
    }
    knob(g, d, 0, y - 0.2, 10, 1);
  }

  // The glazed vestibule, one storey under a gable, and its doors.
  g.prism(f, [[-8, -14], [0.2, -14], [0.2, -6.5], [-8, -6.5]], -3, foot - 0.1, stone, MAT_STONE, stone, MAT_STONE);
  const hall = at(cx + 0.1, 0, -90), [h0, h1, hh, he, hr] = [7, 13.9, 3.85, 3.8, 5.9], bays = 5;
  for (const s of [-1, 1]) {
    const run = (y: number, z: number) => Array.from({ length: bays + 1 }, (_, i): Vec3 => [h0 + ((h1 - h0) * (s < 0 ? i : bays - i)) / bays, y, z]);
    lattice(g, hall, [run(s * hh, foot), run(s * hh, he), run(0, hr)], 40 + s, [1]);
  }
  const front = [-1, -0.6, -0.27, 0, 0.27, 0.6, 1];
  lattice(g, hall, [foot, 3, 99].map((z) => front.map((w): Vec3 => [h1 + 0.05, w * hh, Math.min(z, hr - (hr - he) * Math.abs(w))])), 44, [1]);
  for (const s of [-1, 1]) {
    const lip: Vec3[] = [[h1 + 0.3, s * (hh + 0.3), he - 0.25], [h1 + 0.3, 0, hr - 0.05], [h1 + 0.3, 0, hr + 0.4], [h1 + 0.3, s * (hh + 0.3), he + 0.15]];
    if (s > 0) lip.reverse();
    g.panel(hall, lip[0], lip[1], lip[2], lip[3], white, MAT_STONE);
  }
  g.box(f, cx + 0.1, -14.4, 3.2, 1.6, -1, 3.5, shade(white, 0.95), MAT_STONE);
  for (const s of [-1, 1]) g.box(f, cx + 0.1 + s * 0.72, -15.5, 1.25, 0.2, foot - 0.2, 3.1, shade(panes, 0.55), MAT_STONE);
  g.tri(f, [cx - 1.8, -15.75, 3.5], [cx + 2, -15.75, 3.5], [cx + 0.1, -15.75, 4.7], white, MAT_STONE);
  for (const s of [-1, 1]) {
    const roof: Vec3[] = [[cx + 0.1 + s * 1.9, -15.75, 3.5], [cx + 0.1 + s * 1.9, -13.9, 3.5], [cx + 0.1, -13.9, 4.7], [cx + 0.1, -15.75, 4.7]];
    if (s < 0) roof.reverse();
    g.panel(f, roof[0], roof[1], roof[2], roof[3], shade(white, 0.9), MAT_STONE);
  }
  // Work rooms at the back.
  const back = shade(white, 0.6);
  g.prism(f, [[-7.6, 10.95], [15.5, 10.95], [15.5, 19.5], [-7.6, 19.5]], -1, 3.9, back, MAT_STONE, shade(back, 0.7), MAT_STONE);
  g.prism(f, [[15.7, 10.95], [30.7, 10.95], [30.7, 13.8], [15.7, 13.8]], -1, 3.2, back, MAT_STONE, shade(back, 0.75), MAT_STONE);
  g.prism(f, [[-35.8, 10.95], [-7.8, 10.95], [-7.8, 18.7], [-29.4, 18.7], [-29.4, 16.1], [-35.8, 16.1]], -1, 3.2, back, MAT_STONE, shade(back, 0.75), MAT_STONE);
}

// Heights of the bank above the sea, every ten metres.
const BASE = 74.2;
const ground = rolling(-40, -52, 10, [
  [71.8, 71.9, 71.9, 71.8, 71.8, 72, 71.8, 71.8, 71.9, 72.1],
  [72.8, 72.6, 73.1, 73.9, 73.5, 73.2, 72.9, 72.7, 72.7, 72.4],
  [74.5, 74.7, 74.8, 74.9, 75, 75.1, 74.5, 74.6, 74.4, 73.2],
  [75.1, 75.1, 75.2, 75.1, 75.1, 75.2, 75.2, 75.2, 74.7, 73.2],
  [75.3, 75.4, 75.3, 75.4, 75.3, 75.4, 75.3, 75.2, 75.2, 73.2],
]);

/** The steps up the bank, carpets of flowers beside them and palms on the terrace. */
function gardens(g: GeoBuilder) {
  const f = place(g), lie = (x: number, y: number) => ground(x, y) - BASE;
  stairs(g, f, [-6.6, -1.4], [-46, -38.4], [lie(-4, -47) + 0.1, lie(-4, -38) + 0.25], 18, [0.36, 0.35, 0.33], -4);
  for (const x of [-7.1, -0.9]) g.box(f, x, -42.2, 0.5, 8, -4, lie(-4, -38) + 0.5, [0.4, 0.39, 0.36], MAT_STONE);
  const hues: RGB[] = [[0.23, 0.085, 0.09], [0.27, 0.2, 0.085], [0.19, 0.11, 0.19], [0.29, 0.275, 0.23]];
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    // Round beds: a clipped edge, a ring of one flower and a heart of another.
    const [x, y] = [-4 + s * (10 + i * 10.5), -42.5], turn = Math.PI * 2;
    const disc = (r: number, up: number, color: RGB) =>
      drape(g, f, Array.from({ length: 18 }, (_, k): Point => [x + r * Math.cos((k / 18) * turn), y + r * 0.82 * Math.sin((k / 18) * turn)]), (a, b) => lie(a, b) + up, color, 2.6);
    disc(4.2, 0.45, [0.08, 0.15, 0.065]);
    disc(3.5, 0.65, hues[(i + (s > 0 ? 1 : 0)) % 4]);
    disc(1.9, 0.85, shade(hues[(i + (s > 0 ? 1 : 0)) % 4], 1.3));
    disc(0.9, 1.05, [0.1, 0.2, 0.08]);
  }
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) palm(g, f, [-4 + s * (15 + i * 9), -27], i * 2 + s, lie(0, -26), 0.75);
  // The paths OpenStreetMap draws: to the door, along the front and down to the drive.
  const path = (x0: number, x1: number, y0: number, y1: number) =>
    drape(g, f, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], (x, y) => lie(x, y) + 0.22, [0.2, 0.195, 0.185], 4);
  path(-5.9, -2.1, -38.4, -21.9); path(-38, 36, -21.9, -18.9); path(-5.6, -2.4, -18.9, -15.6); path(-5.9, -2.1, -50.4, -46.1);
  // Two kiosks throw pictures on the glass at night.
  for (const x of [-14.2, 6]) {
    g.box(f, x, -24.8, 4.5, 2.7, -2, lie(x, -24) + 2.7, [0.13, 0.17, 0.14], MAT_STONE);
    g.box(f, x, -24.8, 5, 3.2, lie(x, -24) + 2.7, lie(x, -24) + 2.95, [0.2, 0.23, 0.2], MAT_STONE);
  }
  // Low hedges along the path to the door.
  for (const s of [-1, 1]) g.box(f, -4 + s * 2.9, -29, 0.9, 11, -1, lie(0, -28) + 0.7, [0.085, 0.15, 0.07], MAT_FOLIAGE);
  for (const s of [-1, 1]) for (const y of [-23, -34]) {
    g.cylinder(f, -4 + s * 4.6, y, 0.1, 0.1, 0, 0.095, 0.095, lie(0, y) + 3.6, 6, [0.12, 0.13, 0.12], MAT_STEEL);
    g.dome(f, -4 + s * 4.6, y, 0.26, 0.26, lie(0, y) + 3.6, 0.45, 3, 8, [0.8, 0.68, 0.46], MAT_EMISSIVE);
  }
}
