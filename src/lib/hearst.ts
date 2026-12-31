import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB } from "./landmarks3d";
import { band, bar, grow, openings, shade } from "./masonry";
import { MAT_STEEL, MAT_STONE } from "./materials";
import { blank, edge, storeys } from "./mitred";

/**
 * The Hearst Building at Market, Third and Kearny, Kirby, Petit & Green,
 * 1909 to 1911, for William Randolph Hearst's San Francisco Examiner. The
 * city's case file 2016-007303 describes, photographs and draws it: thirteen
 * storeys in white terra cotta; fronts on Market and Third and one across the
 * corner, each with three bays of paired windows in dark strips between
 * piers; an ornate door two storeys high in the corner, a band over the
 * second floor, an ochre cornice over the third, a blank attic and a crested
 * cornice. Behind stand 17-29 Third Street, three storeys of brick, and 190
 * Stevenson Street, eight storeys. Floor heights are read off the elevation, the
 * outline comes from OpenStreetMap. Guesses: the shades, the shape of the
 * ornament, the bays at the back, the huts on the roof.
 * https://sfplanning.s3.amazonaws.com/commissions/cpcpackets/2016-007303PCADNXCUA.pdf
 */
export const hearst: typeof LANDMARK_BUILDERS = [["Hearst Building", examiner]];

const white: RGB = [0.66, 0.645, 0.6], ochre: RGB = [0.46, 0.37, 0.235], bronze: RGB = [0.1, 0.095, 0.09], brown: RGB = [0.27, 0.17, 0.115], soot: RGB = [0.13, 0.115, 0.1];
const tower: Point[] = [[26.9, 20.2], [27, 30.8], [8, 30.9], [-4.5, 11.4], [-4.6, -3.6], [12.9, -3.8], [12.9, -1.8], [24.2, -1.8], [24.4, 11.1], [12.1, 11.2], [12.1, 16.1], [15.1, 20.3]];
const stevenson: Point[] = [[12.5, -18], [25.8, -18], [25.8, -7.8], [17.8, -7.7], [17.8, -1], [12.5, -1]];
const third: Point[] = [[-4.2, -17.6], [13.5, -17.6], [13.5, -3], [-4.2, -3]];
/** The first of the walls on Market, on the corner and on Third, and the floors. */
const MARKET = 1, CORNER = 2, THIRD = 3, SECOND = 5.74, FOURTH = 13.06, ATTIC = 45.97, ROOF = 49.1;

/** A course along the three fronts only, with a short return at both ends. */
function course(g: GeoBuilder, f: LocalFrame, out: number, z0: number, z1: number, color: RGB) {
  const [far, near] = [grow(tower, out), grow(tower, -1)];
  g.prism(f, [far[1], far[2], far[3], far[4], near[4], near[3], near[2], near[1]], z0, z1, color, MAT_STONE, color, MAT_STONE);
}

function front(g: GeoBuilder, f: LocalFrame, i: number) {
  const { wall, span, ends } = edge(g, f, tower, i), corner = i === CORNER, out = 0.55;
  const [first, last] = ends(out), pier = corner ? 4.1 : 1.9, step = (span - 2 * pier) / 3, half = 0.55;
  // The end piers: small single windows on the corner, bare walls elsewhere.
  for (const side of [[first, pier - half], [span - pier + half, last]] as Point[]) {
    if (corner) {
      openings(g, wall, side, [0, SECOND], { columns: 1, rows: 1, wide: 0.42, tall: 0.62, deep: out, color: white });
      openings(g, wall, side, [SECOND, ATTIC], { columns: 1, rows: 11, wide: 0.3, tall: 0.52, deep: out, color: white, lit: 0.2 });
    } else g.panel(wall, [side[0], -out, 0], [side[1], -out, 0], [side[1], -out, ATTIC], [side[0], -out, ATTIC], white, MAT_STONE);
  }
  for (let k = 0; k < 4; k++) bar(g, wall, [pier + k * step - half, pier + k * step + half], [0, ATTIC], out, white);
  for (let k = 0; k < 3; k++) {
    const [l, r] = [pier + k * step + half, pier + (k + 1) * step - half], door = corner && k === 1;
    if (door) entrance(g, wall, l - 0.45, r + 0.45);
    else {
      openings(g, wall, [l, r], [0, SECOND - 0.3], { columns: 2, rows: 1, wide: 0.88, tall: 0.86, deep: 0.16, color: bronze, lit: 0.5 });
      openings(g, wall, [l, r], [SECOND - 0.3, FOURTH], { columns: 2, rows: 2, wide: 0.84, tall: 0.64, deep: 0.16, color: shade(white, 0.86), lit: 0.25 });
    }
    openings(g, wall, [l, r], [FOURTH, ATTIC], { columns: 2, rows: 9, wide: 0.84, tall: 0.62, deep: 0.16, color: bronze, lit: 0.22 });
  }
  // The ochre cornice over the third floor, on brackets, as wide as the bays.
  const [a, b] = [pier - 0.9, span - pier + 0.9], teeth = Math.round((b - a) / 1.1);
  bar(g, wall, [a, b], [12.5, 12.9], 0.85, shade(ochre, 0.9));
  bar(g, wall, [a - 0.2, b + 0.2], [13.3, 13.8], 1.5, ochre);
  for (let k = 0; k <= teeth; k++) {
    const x = a + 0.25 + ((b - a - 0.5) * k) / teeth;
    bar(g, wall, [x - 0.2, x + 0.2], [12.9, 13.3], 1.2, shade(ochre, 0.8));
    bar(g, wall, [x - 0.2, x + 0.2], [13.8, 14.25], 1.45, shade(ochre, 1.15), MAT_STONE, -1);
  }
  // Brackets under the great cornice, and its cresting.
  const n = Math.round(span / 1.25), crest = edge(g, f, grow(tower, 1.55), i);
  for (let k = 0; k <= n; k++) bar(g, wall, [(k * span) / n - 0.24, (k * span) / n + 0.24], [47.5, 48.35], 1.05, shade(ochre, 0.85), MAT_STONE, -0.5);
  const m = Math.round(crest.span / 1.15);
  for (let k = 0; k < m; k++) {
    const x = ((k + 0.5) * crest.span) / m, tall = k % 3 === 1;
    g.box(crest.wall, x, 0.25, tall ? 0.62 : 0.4, 0.32, 49.45, tall ? 50.6 : 50.05, shade(ochre, tall ? 1.2 : 1), MAT_STONE);
  }
}

/** The door: an arch of bronze and glass in a carved frame, a shield over it. */
function entrance(g: GeoBuilder, wall: LocalFrame, l: number, r: number) {
  const m = (l + r) / 2, out = 0.95, cream = shade(white, 1.06);
  openings(g, wall, [l, r], [0, 9.4], { columns: 1, rows: 1, wide: 0.62, tall: 0.86, deep: out, color: cream, arch: true, lit: 0, glass: [0.13, 0.11, 0.085], steps: 8 });
  for (const x of [l, r]) g.panel(wall, [x, 0, 0], [x, -out, 0], [x, -out, 9.4], [x, 0, 9.4], shade(cream, 0.85), MAT_STONE);
  openings(g, wall, [l + 0.45, r - 0.45], [9.4, FOURTH], { columns: 2, rows: 1, wide: 0.84, tall: 0.6, deep: 0.16, color: shade(white, 0.86) });
  bar(g, wall, [l - 0.15, r + 0.15], [9.4, 9.85], 1.3, ochre);
  for (const x of [l + 0.42, r - 0.42]) {
    g.cylinder(wall, x, -1.15, 0.24, 0.24, 0, 0.24, 0.24, 7.2, 8, shade(ochre, 1.05), MAT_STONE);
    g.box(wall, x, -1.15, 0.7, 0.62, 7.2, 7.7, ochre, MAT_STONE);
  }
  // Bronze bars, and the shield with its crown.
  for (const [a, b, z0, z1] of [[-1.5, 1.5, 3.1, 3.4], [-0.07, 0.07, 0, 8]]) bar(g, wall, [m + a, m + b], [z0, z1], 0.2, [0.3, 0.2, 0.09], MAT_STEEL);
  g.panel(wall, [m, -1.45, 8.3], [m + 0.85, -1.45, 9.4], [m + 0.85, -1.45, 10.9], [m - 0.85, -1.45, 10.9], shade(ochre, 1.3), MAT_STONE);
  g.tri(wall, [m, -1.45, 8.3], [m - 0.85, -1.45, 10.9], [m - 0.85, -1.45, 9.4], shade(ochre, 1.3), MAT_STONE);
  g.box(wall, m, -0.9, 1.9, 1, 10.9, 11.4, ochre, MAT_STONE);
}

function examiner(g: GeoBuilder) {
  const f = g.frame(-122.4031, 37.7873, 45), foot = -2.5;
  band(g, f, tower, 0.6, foot, 0.2, soot);
  for (const i of [MARKET, CORNER, THIRD]) front(g, f, i);
  // The rest is white and plain.
  for (let i = 0; i < tower.length; i++) {
    if (i === MARKET || i === CORNER || i === THIRD) continue;
    const { span } = edge(g, f, tower, i);
    if (i === 0 || span < 6) blank(g, f, tower, i, [0, ATTIC], shade(white, 0.92));
    else {
      blank(g, f, tower, i, [0, FOURTH], shade(white, 0.92));
      storeys(g, f, tower, i, [FOURTH, ATTIC], 2.9, 9, { wide: 0.42, tall: 0.5, color: shade(white, 0.92), lit: 0.2 });
    }
  }
  band(g, f, tower, 0.4, ATTIC, ROOF - 0.6, shade(white, 0.97));
  band(g, f, tower, 0.45, ROOF - 0.6, ROOF - 0.3, shade(white, 0.7));
  course(g, f, 0.85, 9.05, 9.45, white);
  course(g, f, 0.85, ATTIC - 0.2, ATTIC + 0.25, shade(white, 0.85));
  course(g, f, 0.95, 47, 47.5, shade(ochre, 1.1));
  course(g, f, 1.4, 48.35, 48.8, ochre);
  course(g, f, 1.75, 48.8, 49.45, shade(ochre, 1.15));
  // Huts for lifts and stairs.
  for (const [x, y, w, d, top] of [[18.5, 25, 7.5, 6, 53.6], [18, 4.8, 8, 8.5, 54.2], [4.5, 7, 5, 6, 52]])
    g.box(f, x, y, w, d, ROOF - 0.4, top, shade(white, 0.9), MAT_STONE, shade(white, 0.6), MAT_STONE);

  // 190 Stevenson Street: white, with windows in threes over a dark ground floor.
  band(g, f, stevenson, 0.4, foot, 0.2, soot);
  for (let i = 0; i < stevenson.length - 1; i++) {
    const street = i === 0, tone = shade(white, 0.9);
    if (street) {
      storeys(g, f, stevenson, i, [0.2, 4], 3.3, 1, { wide: 0.6, tall: 0.7, color: soot, lit: 0.3 });
      storeys(g, f, stevenson, i, [4, 8], 6.6, 1, { wide: 0.8, tall: 0.72, color: tone });
      storeys(g, f, stevenson, i, [8, 29.6], 2.2, 6, { wide: 0.62, tall: 0.6, color: tone, lit: 0.2 });
    } else {
      blank(g, f, stevenson, i, [0.2, 11.6], tone);
      storeys(g, f, stevenson, i, [11.6, 29.6], 3.3, 5, { wide: 0.45, tall: 0.55, color: tone, lit: 0.2 });
    }
  }
  storeys(g, f, stevenson, 5, [14, 29.6], 3.4, 4, { wide: 0.4, tall: 0.55, color: shade(white, 0.9), lit: 0.2 });
  band(g, f, stevenson, 0.4, 29.6, 30, shade(white, 0.9));
  band(g, f, stevenson, 0.6, 30, 30.5, shade(white, 0.8));
  g.box(f, 21.6, -12.8, 4, 4, 30.5, 33.4, shade(white, 0.8), MAT_STONE, shade(white, 0.55), MAT_STONE);

  // 17-29 Third Street: brown brick over dark shops, pale lintels, a deep cornice.
  band(g, f, third, 0.4, foot, 0.2, soot);
  for (const i of [0, 3]) {
    const { wall, span, ends } = edge(g, f, third, i), n = i ? 3 : 5, [l, r] = ends(0.35), step = (r - l) / n;
    openings(g, wall, [l, r], [0.2, 4.6], { columns: n, rows: 1, wide: 0.78, tall: 0.72, color: soot, lit: i ? 0.6 : 0.2 });
    bar(g, wall, [l, r], [4.4, 4.9], 0.6, brown);
    openings(g, wall, [l, r], [4.6, 12], { columns: n, rows: 2, wide: 0.44, tall: 0.55, color: shade(brown, 1.15), lit: 0.2 });
    for (let k = 0; k < n; k++) for (const z of [4.6, 8.3]) {
      const x = l + (k + 0.5) * step, head = z + 3.7 * (0.45 * 0.55 + 0.55);
      bar(g, wall, [x - step * 0.27, x + step * 0.27], [head, head + 0.45], 0.55, ochre);
      bar(g, wall, [x - 0.09, x + 0.09], [head - 2, head], 0.18, bronze);
    }
    // Quoins at the ends.
    for (let z = 5; z < 11.6; z += 0.9) for (const x of [0, span]) bar(g, wall, [Math.max(l, x - 0.45), Math.min(r, x + 0.45)], [z, z + 0.45], 0.52, ochre);
  }
  band(g, f, third, 0.5, 11.9, 12.2, ochre);
  band(g, f, third, 1.05, 12.2, 12.8, shade(brown, 0.55));
  band(g, f, third, 0.35, 12.8, 13.2, shade(brown, 0.9));
}
