import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB, Vec3 } from "./landmarks3d";
import { MAT_EMISSIVE, MAT_FOLIAGE, MAT_MOSAIC, MAT_PAVING, MAT_STEEL, MAT_STONE } from "./materials";
import { tree } from "./planting";
import { Side, sides } from "./walls";

/**
 * One Bush Plaza, built for Crown Zellerbach: Skidmore, Owings & Merrill with
 * Hertzka & Knowles, 1957-59, city landmark 183, San Francisco's first tower
 * behind a glass curtain wall. Documented: a slab in green-tinted glass and
 * aluminum on piers of green granite, spanned by trusses, so that the columns
 * stand only along its two long sides and 11 feet in from its ends; lifts and
 * stairs in a tower of their own on the south side, clad in more than five
 * million one-inch mosaic tiles of varying dark colours; a glass lobby with a
 * travertine floor that runs on outdoors to a round pavilion, once a bank,
 * under a roof folded like an accordion; a sunken garden round it all, with a
 * Japanese character, crossed by bridges. The garden's walls, paths, lawns and
 * row of street trees follow OpenStreetMap. Guesses: seven bays to a long side,
 * twenty-four folds to the roof, the shades, and what grows where. The map's
 * ground cannot be dug, so the platform stands a step above the garden instead.
 * https://www.som.com/projects/crown-zellerbach-headquarters/
 * https://www.tclf.org/landscapes/one-bush-plaza
 * https://en.wikipedia.org/wiki/One_Bush_Plaza
 */
export const crownZellerbach: typeof LANDMARK_BUILDERS = [["One Bush Plaza", build]];

const granite: RGB = [0.2, 0.27, 0.235], polished: RGB = [0.27, 0.35, 0.305], aluminum: RGB = [0.62, 0.66, 0.65], travertine: RGB = [0.66, 0.61, 0.52];
const cobble: RGB = [0.27, 0.27, 0.26], wall: RGB = [0.43, 0.44, 0.42], lawn: RGB = [0.13, 0.215, 0.1], mosaic: RGB = [0.2, 0.215, 0.235], pale: RGB = [0.7, 0.7, 0.66], dark: RGB = [0.1, 0.125, 0.125];
/** The top of the lobby, the top of the tower, and the travertine floor. */
const LOBBY = 7.85, TOP = 94.2, FLOOR = 0.62;
const TOWER: Point[] = [[7.51, 1], [32.81, 5.02], [29.07, 27.97], [-33.07, 18.14], [-29.34, -4.85], [-11.01, -1.93], [-10.3, -6.75], [-12.65, -7.1], [-10.92, -17.76], [12.79, -14.02], [11.01, -3.23], [8.21, -3.69]];
const PAVILION: Point = [-26.2, -36.5];

function build(g: GeoBuilder) {
  const f = g.frame(-122.400013, 37.790926);
  slab(g, f);
  services(g, f);
  pavilion(g, f);
  garden(g, f);
}

/** The foot of the glass tower: its piers, the lit lobby between them and the edge they carry. */
function slab(g: GeoBuilder, f: LocalFrame) {
  const all = sides(g, f, TOWER);
  // East, north, west, and the two pieces of the south wall either side of the services.
  const [southEast, east, north, west, southWest] = all;
  // Where the piers stand, measured along the north side from its west end.
  const first = 3.35, step = (north.long - 2 * first) / 7, piers = Array.from({ length: 8 }, (_, i) => first + i * step);
  const along = new Map<Side, number[]>([
    [north, piers.map((u) => north.long - u)],
    [southWest, piers.filter((u) => u < southWest.long - 0.8)],
    [southEast, piers.map((u) => u - (north.long - southEast.long)).filter((u) => u > 0.8)],
  ]);
  for (const s of [southEast, east, north, west, southWest]) {
    const stand = along.get(s) ?? [];
    for (const u of stand) pier(s, u);
    const inner = s === southEast ? [0.3, s.long] : s === southWest ? [0, s.long - 0.3] : [0, s.long];
    const out = [s === southEast ? 0.3 : -0.6 * s.left, s === southWest ? s.long - 0.3 : s.long + 0.6 * s.right];
    glass(s, inner[0], inner[1], 0.05, 0.35, LOBBY - 0.55, stand);
    // The edge of the first office floor, and its dark underside.
    s.rect(out[0], out[1], 0.6, LOBBY - 0.5, LOBBY + 0.45, aluminum, MAT_STEEL);
    g.panel(f, s.at(inner[0], 0, LOBBY + 0.45), s.at(out[0], 0.6, LOBBY + 0.45), s.at(out[1], 0.6, LOBBY + 0.45), s.at(inner[1], 0, LOBBY + 0.45), aluminum, MAT_STEEL);
    g.panel(f, s.at(inner[0], 0, LOBBY - 0.5), s.at(inner[1], 0, LOBBY - 0.5), s.at(out[1], 0.6, LOBBY - 0.5), s.at(out[0], 0.6, LOBBY - 0.5), dark, MAT_STONE);
    s.rect(inner[0], inner[1], 0.26, -1, 0.35, granite);
  }
}
const pier = (s: Side, u: number) => s.fin(u - 0.62, u + 0.62, 0.05, 0.47, -1, LOBBY - 0.5, polished);

/** The lobby at dusk: sheets of glass from floor to ceiling, brightest at the top under its lamps. */
function glass(s: Side, a: number, b: number, v: number, lo: number, hi: number, piers: number[]) {
  const n = Math.max(1, Math.round((b - a) / 2.7)), w = (b - a) / n;
  const bands: [number, number, RGB][] = [[lo, hi * 0.42, [0.44, 0.37, 0.27]], [hi * 0.42, hi * 0.8, [0.56, 0.48, 0.35]], [hi * 0.8, hi, [0.84, 0.74, 0.56]]];
  for (let i = 0; i < n; i++) {
    const tone = 0.86 + 0.14 * Math.abs(Math.sin(i * 12.9898 + a));
    for (const [p, q, c] of bands) s.rect(a + i * w, a + (i + 1) * w, v, p, q, [c[0] * tone, c[1] * tone, c[2] * tone], MAT_EMISSIVE);
    if (i && !piers.some((u) => Math.abs(u - a - i * w) < 1)) s.fin(a + i * w - 0.11, a + i * w + 0.11, v, v + 0.2, lo, hi, aluminum, MAT_STEEL);
  }
}

/** The tower of lifts and stairs, without a window. */
function services(g: GeoBuilder, f: LocalFrame) {
  const out = 0.3;
  sides(g, f, TOWER).slice(5).forEach((s) => {
    const [p, q] = [-out * s.left, s.long + out * s.right];
    s.rect(p, q, out, -1, TOP + 1.9, mosaic, MAT_MOSAIC);
    // The parapet's back and its coping.
    const inner = (0.5 - out) * s.left, far = s.long + (out - 0.5) * s.right;
    g.panel(f, s.at(far, out - 0.5, TOP), s.at(inner, out - 0.5, TOP), s.at(inner, out - 0.5, TOP + 1.9), s.at(far, out - 0.5, TOP + 1.9), mosaic, MAT_MOSAIC);
    g.panel(f, s.at(p, out, TOP + 1.9), s.at(q, out, TOP + 1.9), s.at(far, out - 0.5, TOP + 1.9), s.at(inner, out - 0.5, TOP + 1.9), aluminum, MAT_STEEL);
  });
}

/** A drum of glass, and over it a round roof in folds, each running down to the rim. */
function pavilion(g: GeoBuilder, f: LocalFrame) {
  const [x, y] = PAVILION, folds = 24, wide = 13.3, tau = 2 * Math.PI, HEAD = 4.35;
  g.cylinder(f, x, y, 14.6, 14.6, -0.8, 14.6, 14.6, FLOOR, 48, travertine, MAT_STONE, travertine);
  const at = (r: number, i: number, z: number): Vec3 => [x + Math.cos((tau * i) / (2 * folds)) * r, y + Math.sin((tau * i) / (2 * folds)) * r, z];
  // Where the glass meets the underside of the folds.
  const head = (k: number) => HEAD + (k % 2 ? 0.04 : 0.64);
  for (let i = 0; i < 2 * folds; i++) {
    const [p, q] = [i, i + 1], warm: RGB = i % 7 === 2 ? [0.4, 0.36, 0.29] : [0.62, 0.52, 0.37];
    g.panel(f, at(11, p, FLOOR), at(11, q, FLOOR), at(11, q, head(q)), at(11, p, head(p)), warm, MAT_EMISSIVE);
    if (i % 2) g.panel(f, at(11.12, p - 0.05, FLOOR), at(11.12, p + 0.05, FLOOR), at(11.12, p + 0.05, head(p)), at(11.12, p - 0.05, head(p)), aluminum, MAT_STEEL);
    // Ridges on the even lines, valleys on the odd ones; they flatten out at the middle.
    const rim = (k: number) => HEAD + (k % 2 ? 0.1 : 1.35), mid = (k: number) => HEAD + (k % 2 ? 0.95 : 1.55), hub = HEAD + 1.75;
    const roof = (r: number, k: number, z: number) => at(k % 2 ? r * 0.965 : r, k, z);
    g.panel(f, roof(wide, p, rim(p)), roof(wide, q, rim(q)), roof(5.5, q, mid(q)), roof(5.5, p, mid(p)), pale, MAT_STONE);
    g.tri(f, roof(5.5, p, mid(p)), roof(5.5, q, mid(q)), [x, y, hub], pale, MAT_STONE);
    // The underside, seen from the paving, and the edge between the two.
    g.panel(f, roof(wide, q, rim(q) - 0.22), roof(wide, p, rim(p) - 0.22), at(11, p, mid(p) - 0.9), at(11, q, mid(q) - 0.9), [0.5, 0.48, 0.42], MAT_STONE);
    g.panel(f, roof(wide, p, rim(p) - 0.22), roof(wide, q, rim(q) - 0.22), roof(wide, q, rim(q)), roof(wide, p, rim(p)), [0.78, 0.78, 0.74], MAT_STONE);
  }
}

/** A strip along a line of points: the travertine floor, or a wall. */
function walk(g: GeoBuilder, f: LocalFrame, line: Point[], half: number, z: number, top = travertine, material = MAT_PAVING, side = travertine) {
  const across = line.map((_, i): Point => {
    const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]], long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [(-(b[1] - a[1]) / long) * half, ((b[0] - a[0]) / long) * half];
  });
  const at = (i: number, s: number, h: number): Vec3 => [line[i][0] + across[i][0] * s, line[i][1] + across[i][1] * s, h];
  for (let i = 1; i < line.length; i++) {
    g.panel(f, at(i - 1, -1, z), at(i, -1, z), at(i, 1, z), at(i - 1, 1, z), top, material);
    for (const s of [-1, 1]) g.panel(f, at(i - (s > 0 ? 0 : 1), s, -0.8), at(i - (s > 0 ? 1 : 0), s, -0.8), at(i - (s > 0 ? 1 : 0), s, z), at(i - (s > 0 ? 0 : 1), s, z), side, MAT_STONE);
  }
}

function garden(g: GeoBuilder, f: LocalFrame) {
  // Retaining walls along Market, Sansome and Bush Street, in three stretches; the bridges cross between them.
  const market: Point[] = [[-0.7, -35.2], [-15.2, -49.6], [-17.5, -51.5], [-19.6, -52.7], [-22.1, -53.5]];
  const sansome: Point[] = [[-26.2, -54.2], [-28.1, -54.3], [-30.2, -54.1], [-32.3, -53.6], [-34.9, -52.7], [-36.9, -51.5], [-39.2, -49.8], [-40.9, -48.2], [-42.5, -45.9], [-43.9, -43.2], [-44.5, -41.2], [-44.9, -38.8], [-45.2, -33.9], [-44.3, -30.9], [-42.5, -27], [-39.7, -23.2], [-41.4, -21.7], [-40.4, -20], [-40.2, -18.4], [-40.9, -16.6], [-42.1, -15.4], [-43.5, -14.6], [-45.2, -14.6], [-47, -15.7], [-48.6, -13.7], [-53.7, 19.8], [-36, 22.5]];
  const beds: Point[][] = [
    [[0.4, -31.8], [2.9, -29.1], [-3.9, -22], [-9.9, -19.9], [-13.2, -20.4], [-14.6, -9.8], [-14.6, -5], [-16.1, -4.5], [-21, -7.6], [-25, -12], [-25.4, -14.8], [-24.6, -18.1], [-22, -21.1]],
    [[7.6, -28.5], [-0.5, -20.2], [4.6, -19.5], [11.3, -16.7], [14.9, -14.4], [15.5, -10.7], [15.4, -7.5], [13.7, -5.4], [13.1, -2.4], [21.3, -2.5], [24.4, -4.5], [25, -7.2], [25, -9.8], [22.4, -14.1]],
  ];
  g.prism(f, [[-22.1, -53.5], [-0.7, -35.2], [7.6, -28.5], [30, -7.5], [33.2, 4], [7.7, 0], [-29.8, -5.6], [-33.6, 17], [-36, 22.5], [-53.7, 19.8], [-48.6, -13.7], [-45.2, -33.9], [-42.5, -45.9], [-34.9, -52.7]], -0.8, 0.06, cobble, MAT_STONE, cobble, MAT_PAVING);
  for (const bed of beds) g.prism(f, bed, -0.8, 0.26, wall, MAT_STONE, lawn, MAT_FOLIAGE);
  for (const line of [market, sansome]) walk(g, f, line, 0.22, 1.02, polished, MAT_STONE, wall);
  // From the lobby round the services and across the garden to the pavilion, and the bridges in from the street.
  walk(g, f, [[11.4, 1.1], [12.4, -2.4], [14.4, -5.4], [15.8, -9.6], [15.4, -13.6], [12.4, -16.8], [7.3, -18.8], [1.4, -20.4], [-3.4, -21.4]], 1.35, FLOOR);
  walk(g, f, [[5.7, -29.5], [1.4, -32.6], [-6, -29.2], [-12.4, -26.8]], 1.6, FLOOR - 0.16);
  walk(g, f, [[0.5, -23.8], [1.6, -25], [4.1, -27.85]], 1.3, FLOOR - 0.16);
  walk(g, f, [[-24.2, -51.3], [-24.2, -54.8]], 1.7, FLOOR);
  walk(g, f, [[-28.4, -22.6], [-28.2, -17], [-27.6, -11.2], [-26, -7.4], [-24.4, -5.4]], 1.5, FLOOR - 0.16);

  const trees: [x: number, y: number, size: number][] = [[-20.4, -14.4, 0.62], [-17.6, -17.6, 0.5], [-9.4, -25, 0.55], [-2.4, -28.2, 0.6], [6.6, -24, 0.62], [13.4, -20.6, 0.5], [20.4, -9.6, 0.66], [18.4, -5.2, 0.45], [-36.6, -8, 0.6], [-40, 0.6, 0.72], [-42.4, 9.4, 0.64], [-37.4, -16.4, 0.45]];
  trees.forEach(([x, y, size], i) => tree(g, f, [x, y], i, size, 0.3, 0.6));
  for (let i = 0; i < 8; i++) {
    const t = i / 7;
    tree(g, f, [-13.6 + 45 * t, -59.4 + 46.6 * t], 20 + i, 0.78, 0.1, 2);
  }
  // Boulders in the garden.
  for (const [i, [x, y]] of ([[-31, -10.4], [-33.4, -12.2], [-39.4, -5.4], [-37, 4.4], [-44.6, -8.6], [21.4, -16.4]] as Point[]).entries()) g.dome(f, x, y, 0.9 + 0.3 * (i % 3), 0.7, 0.05, 0.7 + 0.2 * (i % 2), 2, 6, [0.36, 0.37, 0.35], MAT_STONE);
}
