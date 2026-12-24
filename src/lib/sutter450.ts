import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB } from "./landmarks3d";
import { MAT_EMISSIVE, MAT_GLYPH, MAT_STEEL, MAT_STONE } from "./materials";
import { Side, sides, wider } from "./walls";

/**
 * 450 Sutter Street, the Medical-Dental Office Building, Timothy L. Pflueger
 * with J. R. Miller, 1929; National Register 09001118. Known: twenty-six
 * storeys that go up without a setback; triangular bays that thrust out from
 * the wall and run unbroken from foot to top; a thin skin of glass and terra
 * cotta, its spandrels cast with Mayan patterns; windows that wrap round the
 * corners; more Mayan carving over the shops. The tower's outline is the
 * map's. Guesses: how wide a bay is and how far it stands out, the pattern
 * itself, the shop front and its doorway, the crest, the warm grey.
 * https://en.wikipedia.org/wiki/450_Sutter_Street
 * https://en.wikipedia.org/wiki/Timothy_L._Pflueger
 * https://noehill.com/sf/landmarks/nat2009001118.asp
 */
export const sutter450: typeof LANDMARK_BUILDERS = [["450 Sutter Street", build]];

const TOP = 96.3, STOREY = TOP / 26, FOOT = 2 * STOREY, CREST = TOP + 1.15;
/** The low wings beside the tower and behind it hide it up to about here. */
const WINGS = 6 * STOREY;
const TOWER: Point[] = [[-8, -3.8], [-12.7, 23.5], [4.2, 25.9], [8.5, -0.5], [18.4, 0.9], [21.7, -17.5], [-14.6, -23.2], [-17.4, -5.2]];
const clay: RGB = [0.62, 0.555, 0.46], shadow: RGB = [0.36, 0.315, 0.255], bronze: RGB = [0.2, 0.15, 0.095], sash: RGB = [0.13, 0.125, 0.12];
/** How far the wall stands out in the folds, and at the points of the bays. */
const FOLD = 0.35, POINT = 1.15, HALF_BAY = 2.15;

function build(g: GeoBuilder) {
  const f = g.frame(-122.407866, 37.789608);
  const walls = sides(g, f, TOWER), outer = wider(TOWER, 0.8), inner = wider(TOWER, 0.4);
  // A corner that stands out is the point of a bay, one that turns in is a fold.
  const juts = walls.map((s) => s.left > 0);
  const corner = (i: number) => (juts[i] ? outer[i] : inner[i]);
  walls.forEach((s, i) => {
    const next = (i + 1) % walls.length, street = s.long > 30, foot = street ? FOOT : WINGS;
    let count = Math.round(s.long / HALF_BAY);
    if ((count % 2 === 0) !== (juts[i] === juts[next])) count++;
    const step = s.long / count;
    const line = Array.from({ length: count + 1 }, (_, k): Point => {
      if (!k) return corner(i);
      if (k === count) return corner(next);
      const [x, y] = s.at(k * step, (k % 2 === 0) === juts[i] ? POINT : FOLD, 0);
      return [x, y];
    });
    for (let k = 0; k < count; k++) facet(g, f, line[k], line[k + 1], foot, i * 101 + k * 17);
    // The crest's top and back.
    const [from, to] = [0.15 * s.left, s.long - 0.15 * s.right], along = (k: number) => (k === 0 ? from : k === count ? to : k * step);
    for (let k = 0; k < count; k++) {
      const [a, b] = [line[k], line[k + 1]], [p, q] = [s.at(along(k), -0.15, CREST), s.at(along(k + 1), -0.15, CREST)];
      g.panel(f, [...a, CREST], [...b, CREST], q, p, clay, MAT_STONE);
    }
    g.panel(f, s.at(to, -0.15, TOP), s.at(from, -0.15, TOP), s.at(from, -0.15, CREST), s.at(to, -0.15, CREST), shadow, MAT_STONE);
    if (street) shops(g, f, s);
  });
}

/** One of the two faces of a bay, storey over storey. */
function facet(g: GeoBuilder, f: LocalFrame, a: Point, b: Point, foot: number, seed: number) {
  const s = new Side(g, f, a, b), first = Math.round(foot / STOREY), jamb = 0.17, back = -0.16;
  // The carving is drawn from the middle of the face, so the face has a frame of its own.
  const [lng, lat] = g.lngLatAt(f, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
  const own = g.frame(lng, lat, (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI), half = s.long / 2;
  const carved = (lo: number, hi: number) => g.panel(own, [-half, 0, lo], [half, 0, lo], [half, 0, hi], [-half, 0, hi], clay, MAT_GLYPH);
  for (let k = first; k < 26; k++) {
    const sill = k * STOREY + 0.8, head = (k + 1) * STOREY - 0.75, low = k === first ? foot : k * STOREY - 0.75;
    carved(low, sill);
    s.pane(jamb, s.long - jamb, back, sill, head, seed + k * 7);
    s.rect(0, jamb, 0, sill, head, clay);
    s.rect(s.long - jamb, s.long, 0, sill, head, clay);
    s.flat(jamb, s.long - jamb, back, 0, sill, clay);
    g.panel(f, s.at(jamb, back, head), s.at(s.long - jamb, back, head), s.at(s.long - jamb, 0, head), s.at(jamb, 0, head), shadow, MAT_STONE);
    g.panel(f, s.at(jamb, 0, sill), s.at(jamb, back, sill), s.at(jamb, back, head), s.at(jamb, 0, head), shadow, MAT_STONE);
    g.panel(f, s.at(s.long - jamb, back, sill), s.at(s.long - jamb, 0, sill), s.at(s.long - jamb, 0, head), s.at(s.long - jamb, back, head), shadow, MAT_STONE);
  }
  carved(TOP - 0.75, CREST);
}

/** The two lowest storeys on Sutter Street: a flat front of shops, and the way in. */
function shops(g: GeoBuilder, f: LocalFrame, s: Side) {
  const v = 0.5, count = 9, wide = (s.long - 1) / count, head = 4.9, mid = 4;
  const [x, y] = s.at(s.long / 2, v, 0), [p, q] = [s.at(0, 0, 0), s.at(s.long, 0, 0)];
  const [lng, lat] = g.lngLatAt(f, x, y), own = g.frame(lng, lat, (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI);
  const end = s.long / 2 + v;
  g.panel(own, [-end, 0, head], [end, 0, head], [end, 0, FOOT - 0.3], [-end, 0, FOOT - 0.3], clay, MAT_GLYPH);
  for (let i = 0; i <= count; i++) {
    const u = 0.5 + i * wide, a = i ? u - 0.32 : -v, b = i < count ? u + 0.32 : s.long + v;
    s.rect(a, b, v, -1, head, clay);
    if (i === count) break;
    const c = u + wide - (i + 1 < count ? 0.32 : 0.3), top = i === mid ? head : head - 0.55, back = i === mid ? 0.2 : 0.28;
    s.rect(b, c, back, i === mid ? 0 : 0.5, top, i === mid ? [0.9, 0.66, 0.36] : i % 4 === 1 ? [0.4, 0.37, 0.31] : [0.8, 0.68, 0.48], MAT_EMISSIVE);
    if (i !== mid) {
      s.rect(b, c, v - 0.02, -1, 0.5, shadow);
      s.flat(b, c, back, v - 0.02, 0.5, shadow);
      s.rect(b, c, v, top, head, bronze, MAT_STEEL);
      s.rect((b + c) / 2 - 0.04, (b + c) / 2 + 0.04, 0.48, 0.5, top, sash, MAT_STEEL);
    } else {
      // Doors of bronze and glass under a grille.
      for (let k = 0; k <= 4; k++) s.rect(b + (k / 4) * (c - b - 0.09), b + (k / 4) * (c - b - 0.09) + 0.09, 0.44, 0, 2.6, bronze, MAT_STEEL);
      s.rect(b, c, 0.44, 2.6, 2.95, bronze, MAT_STEEL);
      for (let k = 0; k < 9; k++) s.rect(b + 0.12 + (k / 9) * (c - b - 0.1), b + 0.2 + (k / 9) * (c - b - 0.1), 0.44, 2.95, top, bronze, MAT_STEEL);
    }
    for (const [u0, up] of [[b, 1], [c, -1]]) {
      const [n, m] = up > 0 ? [v, back] : [back, v];
      g.panel(f, s.at(u0, n, 0), s.at(u0, m, 0), s.at(u0, m, top), s.at(u0, n, top), shadow, MAT_STONE);
    }
  }
  // The ledge the bays stand on.
  s.block(-1.1, s.long + 1.1, 0.02, 1.35, FOOT - 0.3, FOOT + 0.02, clay);
}
