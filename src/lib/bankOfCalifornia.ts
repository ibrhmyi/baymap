import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB, Vec3 } from "./landmarks3d";
import { along, noise, shade } from "./masonry";
import { MAT_EMISSIVE, MAT_STEEL, MAT_STONE } from "./materials";
import { letters } from "./oldPaint";
import { tree } from "./planting";

/**
 * The Bank of California at 400 California Street, Bliss & Faville, 1908, the
 * temple at the foot of the tower at 430. Documented by the plan, elevation
 * and photographs in the city's case file 2020-010710CUA: six fluted
 * Corinthian columns on California and six on Sansome Street, where they
 * stand, plain corner blocks, pilasters on Halleck; tall windows behind bronze
 * lattice, the pedimented door with its wooden leaves, the inscription, the
 * dentils and modillions, a parapet 70 ft 4 in high and a garden on the roof.
 * Guesses: the shades, how finely the capitals are cut, and what grows on the
 * roof and where.
 * https://sfplanning.s3.amazonaws.com/commissions/cpcpackets/2020-010710CUA.pdf
 */
export const bankOfCalifornia: typeof LANDMARK_BUILDERS = [["Bank of California", bank]];

const granite: RGB = [0.62, 0.6, 0.56], pale = shade(granite, 1.12), deep = shade(granite, 0.8), bronze: RGB = [0.12, 0.09, 0.06], wood: RGB = [0.24, 0.12, 0.06];
// The plan, from its corner at California Street and the tower.
const WIDE = 27.8, LONG = 39.4;
// Where the columns stand and end, and the levels over them.
const FOOT = 1.65, SILL = 3.9, NECK = 14.4, HEAD = 15.9, DECK = 20.4, TOP = 21.4;

/** The outline `o` metres out; along the tower's wall it stays put. */
const ring = (o: number): Point[] => [[-o, -o], [WIDE + o, -o], [WIDE + o, LONG + o], [0.6, LONG + o], [0.6, 3.2], [-o, 3.2]];

/** Only the seen faces of a block, or the hidden ones would flicker: n, s, e, w and the top. */
function solid(g: GeoBuilder, f: LocalFrame, faces: string, [x0, x1, y0, y1, z0, z1]: number[], color: RGB, lid = color) {
  const sides: Record<string, [Point, Point]> = { s: [[x0, y0], [x1, y0]], e: [[x1, y0], [x1, y1]], n: [[x1, y1], [x0, y1]], w: [[x0, y1], [x0, y0]] };
  for (const key of faces) {
    if (key === "t") g.panel(f, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], lid, MAT_STONE);
    else if (key === "b") g.panel(f, [x0, y1, z0], [x1, y1, z0], [x1, y0, z0], [x0, y0, z0], color, MAT_STONE);
    else g.panel(f, [...sides[key][0], z0], [...sides[key][1], z0], [...sides[key][1], z1], [...sides[key][0], z1], color, MAT_STONE);
  }
}

function bank(g: GeoBuilder) {
  const f = g.frame(-122.401598, 37.7931205, 9.18);
  const block = (faces: string, at: number[], color: RGB, lid?: RGB) => solid(g, f, faces, at, color, lid);

  // The base, open before the door; the hall; and the blocks at its corners.
  const [gap, end] = [11.64, 15.96];
  block("swet", [0, gap, 0, 2.6, -3, FOOT], deep, granite);
  block("swet", [end, WIDE, 0, 2.6, -3, FOOT], deep, granite);
  block("ent", [0.6, WIDE, 2.6, LONG, -3, FOOT], deep, granite);
  block("sen", [0.6, 25.6, 3.1, 38.7, FOOT, HEAD], shade(granite, 0.7));
  for (const [y0, y1] of [[2.6, 6.5], [35, 39.2]]) {
    block("sewn", [25, WIDE - 0.2, y0, y1, FOOT, HEAD - 0.55], granite);
    block("sewnb", [24.8, WIDE, y0 - 0.2, y1 + 0.2, HEAD - 0.55, HEAD], pale);
  }

  const [south, east, north] = [[[0, 0], [WIDE, 0]], [[WIDE, 0], [WIDE, LONG]], [[WIDE, LONG], [0, LONG]]].map(([a, b]) => along(g, f, a as Point, b as Point).wall);
  const front = [1.9, 6.2, 10.7, 16.9, 21.4, 25.9], flank = [10.2, 14.4, 18.7, 23, 27.2, 31.5];
  front.forEach((x) => column(g, south, x, 1.05));
  flank.forEach((x) => column(g, east, x, 1.05));
  hall(g, south, 3.1, [0.9, 24.8], front.slice(0, 5), true);
  hall(g, east, 2.2, [6.5, 35], flank, false);
  hall(g, north, 0.7, [3, WIDE - 0.8], [6.4, 10.9, 17.1, 21.6, 25.9], false);
  door(g, south, (gap + end) / 2);

  // Architrave, frieze, and a cornice on dentils and modillions.
  for (const [out, lo, hi, tone] of [
    [-0.3, HEAD, 16.4, 1], [-0.12, 16.4, 16.9, 1], [0.08, 16.9, 17.15, 1.12], [-0.3, 17.15, 18.05, 1.02], [-0.05, 18.05, 18.2, 1.1], [-0.12, 18.2, 18.5, 0.8],
    [0.25, 18.5, 18.66, 1.1], [0.1, 18.66, 18.98, 0.8], [1, 18.98, 19.24, 1.08], [1.3, 19.24, 19.5, 1.14],
  ]) g.prism(f, ring(out), lo, hi, shade(granite, tone), MAT_STONE, shade(granite, tone), MAT_STONE);
  for (const [wall, long, start] of [[south, WIDE, 0], [east, LONG, 0], [north, WIDE - 0.8, 0]] as const) {
    const teeth = (step: number, wide: number, out: number, back: number, lo: number, hi: number, color: RGB) => {
      const n = Math.round((long - start) / step);
      for (let k = 0; k <= n; k++) {
        const x = start + ((long - start) * k) / n;
        g.panel(wall, [x - wide / 2, -out, lo], [x + wide / 2, -out, lo], [x + wide / 2, -out, hi], [x - wide / 2, -out, hi], color, MAT_STONE);
        for (const u of [x - wide / 2, x + wide / 2]) g.panel(wall, [u, -out, lo], [u, back, lo], [u, back, hi], [u, -out, hi], shade(color, 0.86), MAT_STONE);
      }
    };
    teeth(0.46, 0.24, 0.12, 0.12, 18.21, 18.49, pale);
    teeth(0.93, 0.36, 0.82, -0.1, 18.7, 18.97, pale);
  }
  const cut = { rect: (a: number, b: number, lo: number, hi: number, _: number, color: RGB) => g.panel(south, [a, 0.12, lo], [b, 0.12, lo], [b, 0.12, hi], [a, 0.12, hi], color, MAT_STONE) };
  const write = letters as unknown as (f: typeof cut, text: string, u: number, z: number, size: number, v: number, color: RGB, draw?: boolean) => number;
  const name = "THE BANK OF CALIFORNIA", size = 0.52;
  write(cut, name, (WIDE - write(cut, name, 0, 0, size, 0, deep, false)) / 2, 17.34, size, 0, shade(granite, 0.42));

  // The parapet, and the garden behind it.
  g.prism(f, ring(-0.25), 19.5, DECK, granite, MAT_STONE, [0.42, 0.4, 0.36], MAT_STONE);
  for (const [faces, x0, x1, y0, y1] of [["swen", 0.25, WIDE - 0.25, 0.25, 0.8], ["ew", WIDE - 0.8, WIDE - 0.25, 0.8, LONG - 0.8], ["swen", 0.6, WIDE - 0.25, LONG - 0.8, LONG - 0.25]] as const) {
    block(faces, [x0, x1, y0, y1, DECK, TOP - 0.16], granite);
    const [x, y] = faces === "ew" ? [0.08, -0.08] : [0.08, 0.08];
    block(faces + "t", [x0 - x, x1 + x, y0 - y, y1 + y, TOP - 0.16, TOP], pale);
  }
  for (const [i, [x0, x1, y0, y1]] of ([[9.5, 25.2, 2.6, 5], [22.8, 25.2, 7.5, 32], [9.5, 25.2, 34.4, 36.8]] as const).entries()) {
    block("senwt", [x0, x1, y0, y1, DECK, DECK + 0.55], pale, [0.13, 0.17, 0.09]);
    for (let k = 0; k < 4; k++) tree(g, f, i === 1 ? [24, y0 + 3 + k * 6] : [x0 + 2 + k * 3.9, (y0 + y1) / 2], i * 7 + k, 0.3 + 0.1 * noise(k, i), DECK + 0.4, 0.3);
  }
}

/** A fluted shaft on a round base, with a Corinthian capital of two rows of leaves. */
function column(g: GeoBuilder, wall: LocalFrame, x: number, y: number) {
  const flutes = 16, low = 0.79, high = 0.67;
  solid(g, wall, "sewt", [x - 0.94, x + 0.94, y - 0.94, y + 0.94, FOOT, FOOT + 0.3], pale);
  g.cylinder(wall, x, y, 0.96, 0.96, FOOT + 0.3, 0.96, 0.96, FOOT + 0.5, 20, pale);
  g.cylinder(wall, x, y, 0.84, 0.84, FOOT + 0.5, 0.9, 0.9, FOOT + 0.72, 20, granite);
  const at = (i: number, z: number, r: number): Vec3 => {
    const a = (i / (2 * flutes)) * Math.PI * 2, out = i % 2 ? r : r * 0.89;
    return [x + Math.cos(a) * out, y + Math.sin(a) * out, z];
  };
  // Three lengths, for the swelling of the shaft.
  const lengths = [[FOOT + 0.72, low], [6.2, low * 0.985], [10.6, 0.735], [NECK, high]];
  for (let k = 1; k < lengths.length; k++) {
    const [[lo, from], [hi, to]] = [lengths[k - 1], lengths[k]];
    for (let i = 0; i < 2 * flutes; i++) g.panel(wall, at(i, lo, from), at(i + 1, lo, from), at(i + 1, hi, to), at(i, hi, to), pale, MAT_STONE);
  }
  g.cylinder(wall, x, y, 0.74, 0.74, NECK, 0.74, 0.74, NECK + 0.12, 16, pale);
  g.cylinder(wall, x, y, 0.64, 0.64, NECK + 0.12, 0.78, 0.78, HEAD - 0.02, 16, shade(granite, 0.72));
  const leaf = (a: number, z: number, tall: number, r: number, out: number, w: number, color: RGB) => {
    const p = (side: number, reach: number, h: number): Vec3 => [x + Math.cos(a) * reach - Math.sin(a) * side, y + Math.sin(a) * reach + Math.cos(a) * side, h];
    g.panel(wall, p(-w, r, z), p(w, r, z), p(w, r + out * 0.45, z + tall * 0.8), p(-w, r + out * 0.45, z + tall * 0.8), color, MAT_STONE);
    g.panel(wall, p(-w, r + out * 0.45, z + tall * 0.8), p(w, r + out * 0.45, z + tall * 0.8), p(w * 0.6, r + out, z + tall), p(-w * 0.6, r + out, z + tall), pale, MAT_STONE);
    g.panel(wall, p(-w * 0.6, r + out, z + tall), p(w * 0.6, r + out, z + tall), p(w * 0.4, r + out * 1.05, z + tall * 0.76), p(-w * 0.4, r + out * 1.05, z + tall * 0.76), color, MAT_STONE);
  };
  for (let k = 0; k < 8; k++) {
    leaf(((k + 0.5) * Math.PI) / 4, NECK + 0.12, 0.52, 0.68, 0.24, 0.2, granite);
    leaf((k * Math.PI) / 4, NECK + 0.42, 0.56, 0.72, 0.28, 0.18, pale);
  }
  // Volutes curl out under the corners of the abacus.
  for (let k = 0; k < 4; k++) leaf(((k + 0.5) * Math.PI) / 2, NECK + 0.7, 0.52, 0.74, 0.5, 0.13, pale);
  solid(g, wall, "sewb", [x - 0.93, x + 0.93, y - 0.93, y + 0.93, HEAD - 0.24, HEAD], pale);
}

/** A side of the hall: pilasters, and between them windows behind bronze lattice. */
function hall(g: GeoBuilder, wall: LocalFrame, y: number, [from, to]: Point, pilasters: number[], entry: boolean) {
  const plate = (l: number, r: number, out: number, lo: number, hi: number, color: RGB, ends = false) => {
    g.panel(wall, [l, y - out, lo], [r, y - out, lo], [r, y - out, hi], [l, y - out, hi], color, MAT_STONE);
    for (const u of ends ? [l, r] : []) g.panel(wall, [u, y, lo], [u, y - out, lo], [u, y - out, hi], [u, y, hi], shade(color, 0.8), MAT_STONE);
    g.panel(wall, [l, y, hi], [r, y, hi], [r, y - out, hi], [l, y - out, hi], color, MAT_STONE);
  };
  const half = 0.76, edges = [from, ...pilasters.flatMap((x) => [x - half, x + half]), to];
  for (const x of pilasters) {
    plate(x - half, x + half, 0.5, FOOT, NECK, granite, true);
    plate(x - half, x + half, 0.72, NECK, HEAD + 0.2, pale, true);
    for (let k = -2; k <= 2; k++) g.panel(wall, [x + k * 0.27 - 0.05, y - 0.66, FOOT + 0.9], [x + k * 0.27 + 0.05, y - 0.66, FOOT + 0.9], [x + k * 0.27 + 0.05, y - 0.66, NECK - 0.4], [x + k * 0.27 - 0.05, y - 0.66, NECK - 0.4], deep, MAT_STONE);
  }
  for (let i = 0; i < edges.length; i += 2) {
    const [l, r] = [edges[i], edges[i + 1]], wide = r - l;
    if (wide < 0.8) continue;
    const over = entry && l < 13.8 && r > 13.8, sill = over ? 6.6 : SILL;
    if (!over) {
      plate(l, r, 0.3, FOOT, SILL - 0.3, granite);
      plate(l, r, 0.48, SILL - 0.3, SILL, pale);
    }
    g.panel(wall, [l, y - 0.17, sill], [r, y - 0.17, sill], [r, y - 0.17, HEAD], [l, y - 0.17, HEAD], bronze, MAT_STEEL);
    // Panes shaped by the lattice: four to a square, split by its diagonals.
    const across = Math.max(2, Math.round(wide / 0.66)), up = Math.round((HEAD - sill) / 0.68), [w, h] = [wide / across, (HEAD - sill) / up];
    for (let k = 0; k < across * up; k++) {
      const [a, z] = [l + ((k % across) + 0.5) * w, sill + (Math.floor(k / across) + 0.5) * h];
      const height = Math.floor(k / across) / up, tone = shade([0.5, 0.29, 0.13], (0.45 + 0.75 * height) * (0.7 + 0.5 * noise(k, l)));
      for (const [s, t] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
        const p = (d: number, e: number): Vec3 => [a + (s * d - t * e) * w, y - 0.34, z + (t * d + s * e) * h];
        g.panel(wall, p(0.1, -0.035), p(0.44, -0.36), p(0.44, 0.36), p(0.1, 0.035), tone, MAT_EMISSIVE);
      }
    }
  }
}

/** The way in: carved jambs, an entablature and pediment, and wooden leaves. */
function door(g: GeoBuilder, wall: LocalFrame, x: number) {
  const part = (faces: string, l: number, r: number, y0: number, y1: number, lo: number, hi: number, color: RGB) => solid(g, wall, faces, [x + l, x + r, y0, y1, lo, hi], color);
  for (const s of [-1, 1]) part("sew", s > 0 ? 1.5 : -1.95, s > 0 ? 1.95 : -1.5, 1.9, 3.1, -3, 5.4, pale);
  part("sewb", -1.95, 1.95, 1.9, 3.1, 5.4, 5.9, pale);
  part("sew", -1.78, 1.78, 2.12, 3.1, 5.9, 6.45, granite);
  part("sewb", -2.15, 2.15, 1.5, 3.1, 6.45, 6.75, pale);
  const peak: Point[] = [[-2.15, 6.75], [2.15, 6.75], [0, 8.1]];
  const [a, b, c] = peak.map(([u, z]) => (y: number): Vec3 => [x + u, y, z]);
  g.panel(wall, a(1.5), b(1.5), c(1.5), c(1.5), pale, MAT_STONE);
  g.panel(wall, a(1.5), c(1.5), c(3), a(3), pale, MAT_STONE);
  g.panel(wall, c(1.5), b(1.5), b(3), c(3), pale, MAT_STONE);
  g.panel(wall, [x - 1.35, 1.3, 6.95], [x + 1.35, 1.3, 6.95], [x, 1.3, 7.75], [x, 1.3, 7.75], deep, MAT_STONE);
  part("s", -1.5, 1.5, 2.6, 3, -3, 5.4, wood);
  for (const s of [-1, 1]) for (const [lo, hi] of [[0.5, 1.9], [2.2, 3.5], [3.8, 5]])
    g.panel(wall, [x + s * 0.2, 2.4, lo], [x + s * 1.25, 2.4, lo], [x + s * 1.25, 2.4, hi], [x + s * 0.2, 2.4, hi], shade(wood, 1.35), MAT_STONE);
}
