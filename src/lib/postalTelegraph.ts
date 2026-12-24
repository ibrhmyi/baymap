import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit } from "./oldFronts";
import { archivolt, boss, brick, metal, stone, tarred, teeth } from "./oldPaint";

/**
 * The Postal Telegraph Building, 22 Battery Street, Lewis P. Hobart, 1908,
 * for the Crocker Estate. Known: red brick; a front in three parts, foot, shaft
 * and crown, with ornament of the Renaissance and Baroque; the crown a
 * classical arcade with decorated keystones and medallions; the broad cornice
 * over it taken off when a storey was put on top; a penthouse of varied
 * brickwork. Guesses: how many bays and storeys each part has (the map's
 * count is itself an estimate), the plain shop floors at the foot, the wall on
 * the lot line, the pattern of the penthouse and where it stands, all shades.
 * https://noehill.com/sf/landmarks/poi_postal_telegraph_building.asp
 * https://www.flickr.com/photos/sftrajan/14043454018
 */
const red = brick(0x8a4636), dark = brick(0x6d372c), pale = brick(0xb08a68), trim = stone(0xcfc3ab), iron = metal(0x33302c);
const W = 0.4;

function telegraph(kit: Kit) {
  const S = kit.storey, FOOT = 2 * S, CROWN = 8 * S, SCAR = 10 * S, rim = kit.deck + 0.5;
  for (const f of kit.fronts) {
    const [left, right] = f.ends(W);
    if (f.faces(82)) {
      f.wall(-1.3, rim, W, dark);
      f.parapet(W, kit.top, rim, 0.4, dark, tarred);
      continue;
    }
    const edge = 0.9, bays = Math.round((f.span - 2 * edge) / 4.6), bay = (f.span - 2 * edge) / bays;
    const mids = Array.from({ length: bays }, (_, i) => edge + (i + 0.5) * bay), wide = bay - 1.3, half = wide / 2;
    const pairs = (lo: number, hi: number, back = 0.14): Hole[] =>
      mids.flatMap((c) => [-1, 1].map((s) => ({ u: c + s * (0.72 + 0.12) - 0.72, w: 1.44, lo, hi, back, sash: { cols: 1, rows: 2 } })));

    // The foot: shops, and a floor of offices over them.
    f.wall(-1.3, S, W, trim, mids.map((c) => ({ u: c - half, w: wide, lo: 0.55, hi: S - 0.75, back: 0.12, sash: { cols: 3, rows: 2, shop: true } })));
    for (const c of mids) f.block(c - half, c + half, S - 1.55, S - 1.43, 0.13, 0.28, iron);
    f.wall(S, FOOT, W, trim, pairs(S + 0.75, FOOT - 0.85));
    f.band(S - 0.3, S, W, W + 0.16, trim);
    f.band(FOOT - 0.42, FOOT, W, W + 0.42, trim);
    teeth(f, left, right, 0.5, 0.2, FOOT - 0.66, FOOT - 0.42, W, W + 0.26, trim);

    // The shaft: windows in pairs, brick piers between the bays.
    for (let k = 2; k < 8; k++) {
      const lo = k * S + 0.85, hi = (k + 1) * S - 0.75;
      f.wall(k * S, (k + 1) * S, W, red, pairs(lo, hi));
      for (const c of mids) {
        f.block(c - 1.62, c + 1.62, lo - 0.16, lo, W, W + 0.13, trim);
        f.block(c - 1.62, c + 1.62, hi, hi + 0.24, W, W + 0.05, dark);
      }
    }
    for (let i = 0; i <= bays; i++) {
      const u = edge + i * bay, [a, b] = [i ? u - 0.42 : left, i < bays ? u + 0.42 : right];
      f.block(a, b, FOOT, CROWN - 0.4, W, W + 0.16, red);
    }

    // The crown: an arcade two storeys high.
    f.band(CROWN - 0.4, CROWN, W, W + 0.38, trim);
    const spring = SCAR - 0.75 - half;
    f.wall(CROWN, SCAR, W, red, mids.map((c) => ({ u: c - half, w: wide, lo: CROWN + 0.6, hi: SCAR - 0.75, arch: half, back: 0.06 })));
    for (const c of mids) arch(f, c, half, CROWN + 0.6, spring, CROWN + S);
    for (let i = 0; i <= bays; i++) {
      const u = edge + i * bay, [a, b] = [i ? u - 0.5 : left, i < bays ? u + 0.5 : right];
      f.block(a, b, spring - 0.32, spring, W, W + 0.2, trim);
      f.block(a, b, CROWN, CROWN + 0.6, W, W + 0.2, trim);
      if (i && i < bays) {
        boss(f, u, SCAR - 1.15, 0.42, W, 0.12, trim);
      }
    }

    // A plain course is what the cornice left; the storey over it came later.
    f.band(SCAR - 0.3, SCAR + 0.15, W, W + 0.24, trim);
    f.wall(SCAR, rim, W, red, pairs(SCAR + 0.95, kit.top - 0.7));
    f.band(rim - 0.3, rim, W, W + 0.12, trim);
    f.parapet(W, kit.top, rim, 0.4, dark, trim);
  }
  penthouse(kit.fronts.find((f) => f.faces(261))!, 2.2, 9.6, -23.2, -19.4, kit.deck);
}

/** One arch of the crown: glass on two floors, a panel between them, a keystone. */
function arch(f: Front, c: number, half: number, lo: number, spring: number, floor: number) {
  const [a, b] = [c - half, c + half], sash = { cols: 3, rows: 2 };
  f.glaze({ u: a, w: 2 * half, lo, hi: floor - 0.4, back: 0.06, sash });
  f.glaze({ u: a, w: 2 * half, lo: floor + 0.55, hi: spring + half, arch: half, back: 0.06, sash });
  f.block(a, b, floor - 0.4, floor + 0.55, 0.06, 0.24, iron);
  for (const s of [-1, 1]) f.block(c + s * half / 3 - 0.05, c + s * half / 3 + 0.05, lo, spring + half * 0.9, 0.06, 0.2, iron);
  archivolt(f, c, spring, half + 0.02, half + 0.34, W, 0.1, trim);
  // The keystone, with a scroll on its face.
  f.block(c - 0.24, c + 0.24, spring + half - 0.12, spring + half + 0.6, W, W + 0.3, trim);
  f.block(c - 0.15, c + 0.15, spring + half + 0.12, spring + half + 0.42, W + 0.3, W + 0.42, trim);
}

/** The penthouse, its brick laid in bands and diamonds of two shades. */
function penthouse(f: Front, u0: number, u1: number, v0: number, v1: number, z: number) {
  const top = z + 3.4;
  f.block(u0, u1, z, top, v0, v1, red, tarred);
  for (const lo of [z + 0.35, top - 0.75]) f.block(u0 - 0.06, u1 + 0.06, lo, lo + 0.22, v0 - 0.06, v1 + 0.06, pale);
  f.block(u0 - 0.16, u1 + 0.16, top - 0.02, top + 0.2, v0 - 0.16, v1 + 0.16, trim, tarred);
  const count = Math.round((u1 - u0) / 1.35), step = (u1 - u0) / count, mid = z + 1.62;
  for (let i = 0; i < count; i++) {
    const c = u0 + (i + 0.5) * step;
    f.face([[c, mid - 0.8], [c + 0.52, mid], [c, mid + 0.8], [c - 0.52, mid]], v1 + 0.05, pale);
    f.face([[c, mid - 0.42], [c + 0.27, mid], [c, mid + 0.42], [c - 0.27, mid]], v1 + 0.09, dark);
  }
}

export const telegraphs: Record<string, Design> = { "b-22-battery-st": { floors: 11, build: telegraph } };
