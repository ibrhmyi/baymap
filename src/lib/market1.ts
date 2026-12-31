import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit, Paint } from "./oldFronts";
import { archivolt, brick, column, levels, metal, stone, tarred, teeth } from "./oldPaint";

/**
 * 1 Market Street, the Southern Pacific Building, Bliss & Faville, 1917.
 * Documented: the walls are Roman brick, red, and the ornament terracotta:
 * tall round arches with windows over the first two storeys, balustrades,
 * balconies and Corinthian columns on the ninth and tenth, roundels, and a
 * strong cornice on modillions. Its wings run back along Spear and Steuart
 * Streets with a third between them. Guesses: how many arches and windows
 * there are, all their sizes, the shades, twelve storeys where sources give
 * eleven or twelve, and the walls of the courts.
 * https://en.wikipedia.org/wiki/Southern_Pacific_Building
 * https://www.flickr.com/photos/98503046@N08/9577438435
 * https://noehill.com/sf/landmarks/poi_one_market.asp
 */
const W = 0.35, T = 4.55, up = (n: number) => 10 + (n - 3) * T;

/** A row of plain windows of one height, in one course of reveals. */
function row(f: Front, from: number, to: number, holes: Hole[], paint: Paint, deep = true) {
  if (!holes.length) { f.wall(from, to, W, paint); return; }
  const [a, b] = f.ends(W), { lo, hi, back = 0.1 } = holes[0];
  if (!deep && !f.kit.bare) {
    f.rect(a, b, from, to, W, paint);
    for (const o of holes) f.glaze({ ...o, back: W + 0.02 });
    return;
  }
  f.rect(a, b, from, lo, W, paint);
  f.rect(a, b, hi, to, W, paint);
  f.flat(a, b, back, W, lo, paint);
  f.flat(a, b, back, W, hi, paint, false);
  let x = a;
  for (const o of holes) {
    f.rect(x, o.u, lo, hi, W, paint);
    if (deep) for (const [u, turn] of [[o.u, 1], [o.u + o.w, -1]] as const) f.side(u, back, W, lo, hi, paint, turn);
    f.glaze(o);
    x = o.u + o.w;
  }
  f.rect(x, b, lo, hi, W, paint);
}

/** A round disk in the angle between two arches. */
function roundel(f: Front, u: number, z: number, r: number, paint: Paint) {
  f.face(Array.from({ length: 10 }, (_, i) => [u + Math.cos((i * Math.PI) / 5) * r, z + Math.sin((i * Math.PI) / 5) * r]), W + 0.06, paint);
}

function railway(kit: Kit) {
  const red = brick(0x8a4f3f), clay = stone(0xbfb09a), pale = stone(0xcabca7), deep = stone(0xa6967f), bronze = metal(0x3a352c), dark = metal(0x25241f), tan = brick(0x8d6350);
  const z = levels(kit, [0, 3.5, 6.7, ...[3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(up), 53.1, 57.61]), rim = kit.deck + 1.5, shelf = kit.deck - 0.5;

  const street = (f: Front, bays: number, doors: number[]) => {
    const step = f.span / bays, mids = Array.from({ length: bays }, (_, k) => (k + 0.5) * step);
    const pairs = (lo: number, hi: number) => mids.flatMap((m): Hole[] => [-1.16, 1.16].map((d) => ({ u: m + d - 0.62, w: 1.24, lo: z(lo), hi: z(hi), back: 0.1, sash: { cols: 1, rows: 2 } })));

    // The arcade: two storeys of glass under round arches.
    const r = 2.05, crown = 9.05, base = z(10);
    f.wall(-1.2, base, W, clay, mids.map((m): Hole => ({ u: m - r, w: 2 * r, lo: 0.55, hi: z(crown), arch: kit.bare ? 1.2 : r, back: 0.06, sash: { cols: 4, rows: 5, shop: true } })));
    f.band(-1.2, 0.55, W, W + 0.1, deep);
    for (const h of [1.6, 2.65, 3.7, 4.75, 5.8]) {
      // Joints in the stonework of the piers.
      mids.forEach((m, k) => f.rect(k ? m - step + r + 0.24 : f.ends(W)[0], m - r - 0.24, h, h + 0.05, W + 0.012, deep));
      f.rect(f.span - step / 2 + r + 0.24, f.ends(W)[1], h, h + 0.05, W + 0.012, deep);
    }
    mids.forEach((m, k) => {
      if (!kit.bare) {
        archivolt(f, m, crown - r, r, r + 0.32, W, 0.1, pale, Math.PI / 2, 6);
        f.block(m - 0.24, m + 0.24, crown - 0.1, crown + 0.62, W, W + 0.26, pale);
        // The floor between, a bronze panel, and the frame of the glass.
        f.block(m - r, m + r, 4.55, 5.35, 0.06, 0.2, bronze);
        for (const d of [-0.72, 0.72]) f.rect(m + d - 0.05, m + d + 0.05, 0.55, crown - 0.4, 0.14, bronze);
        f.rect(m - r, m + r, crown - r - 0.06, crown - r + 0.06, 0.16, bronze);
      }
      for (const s of [-1, 1]) f.block(m + s * (r + 0.16) - 0.2, m + s * (r + 0.16) + 0.2, z(crown - r) - 0.3, z(crown - r), W, W + 0.16, pale);
      if (k) roundel(f, m - step / 2, z(8.55), 0.42, pale);
      if (!doors.includes(k)) return;
      f.block(m - r, m - 1.4, 0, 3.4, 0.06, 0.24, bronze);
      f.block(m + 1.4, m + r, 0, 3.4, 0.06, 0.24, bronze);
      f.rect(m - 1.4, m + 1.4, -0.2, 0.62, 0.18, dark);
      f.block(m - r - 0.3, m + r + 0.3, 3.4, 3.72, 0.1, 2, bronze);
    });
    f.band(base - 0.42, base - 0.22, W, W + 0.16, pale);
    f.band(base - 0.22, base + 0.12, W, W + 0.5, pale);

    // The third storey, still terracotta, then five of plain brick.
    const third = pairs(up(3) + 1.2, up(3) + 3.5);
    row(f, base, z(up(4)), third, clay);
    for (const o of third) f.rect(o.u - 0.1, o.u + o.w + 0.1, o.lo - 0.2, o.lo, W + 0.05, pale);
    f.band(z(up(4)) - 0.36, z(up(4)), W, W + 0.28, pale);
    const storey = (n: number, sill: number, head: number) => {
      const holes = pairs(up(n) + sill, up(n) + head);
      row(f, z(up(n)), n === 12 ? shelf : z(up(n + 1)), holes, red);
      for (const o of holes) f.rect(o.u - 0.08, o.u + o.w + 0.08, o.lo - 0.2, o.lo, W + 0.05, pale);
    };
    for (const n of [4, 5, 6, 7, 8]) storey(n, 1, 3.45);

    // The loggia of the ninth and tenth, all terracotta.
    const foot = z(up(9)), head = z(up(11)), q = 1.95, top = up(9) + 8.3;
    f.wall(foot, head, W, clay, mids.map((m): Hole => ({ u: m - q, w: 2 * q, lo: z(up(9) + 0.75), hi: z(top), arch: kit.bare ? 1.2 : q, back: 0.1, sash: { cols: 3, rows: 4 } })));
    f.band(foot - 0.3, foot, W, W + 0.95, pale);
    mids.forEach((m, k) => {
      if (!kit.bare) {
        archivolt(f, m, top - q, q, q + 0.26, W, 0.08, pale, Math.PI / 2, 6);
        f.block(m - q, m + q, up(10) - 0.35, up(10) + 0.65, 0.1, 0.26, deep);
        for (const d of [-0.66, 0.66]) f.rect(m + d - 0.07, m + d + 0.07, up(9) + 0.75, top - q + 1.6, 0.22, pale);
      }
      // A balcony on brackets, its balusters in front of the shade behind.
      f.block(m - q - 0.2, m + q + 0.2, foot + 0.88, foot + 1.04, W + 0.62, W + 0.92, pale);
      f.rect(m - q - 0.2, m + q + 0.2, foot, foot + 0.88, W + 0.66, deep);
      for (let i = 0; i < 12; i++) f.rect(m - q - 0.1 + i * 0.35, m - q + 0.1 + i * 0.35, foot, foot + 0.88, W + 0.86, pale);
      if (k) roundel(f, m - step / 2, z(up(9) + 8.05), 0.32, pale);
    });
    for (let k = 0; k <= bays; k++) {
      const u = Math.min(f.span - 0.42, Math.max(0.42, k * step)), lo = foot + 0.75, cap = z(top - q) - 0.1;
      f.block(u - 0.5, u + 0.5, foot, lo, W, W + 0.66, pale);
      f.block(u - 0.3, u + 0.3, foot - 1.1, foot - 0.3, W, W + 0.62, pale);
      column(f, u, 0.4, lo, cap - 0.75, W + 0.12, pale, 0.35);
      column(f, u, 0.36, cap - 0.75, cap - 0.12, W + 0.12, deep, 0.56);
      f.block(u - 0.56, u + 0.56, cap - 0.12, cap + 0.1, W, W + 0.7, pale);
    }
    f.band(head - 0.3, head + 0.1, W, W + 0.36, pale);

    // Two storeys more, a frieze, and the cornice on its modillions.
    storey(11, 1.05, 3.35);
    storey(12, 0.95, 3.1);
    f.band(z(55.2), z(55.2) + 0.24, W, W + 0.2, pale);
    f.wall(shelf, rim, W, clay);
    teeth(f, 0.1, f.span - 0.1, step / 4, 0.42, shelf + 0.35, shelf + 0.95, W, W + 1.15, pale);
    f.band(shelf, shelf + 0.35, W, W + 0.32, pale);
    f.band(shelf + 0.95, shelf + 1.2, W, W + 1.45, pale);
    f.band(shelf + 1.2, shelf + 1.55, W, W + 1.7, pale);
  };

  const court = (f: Front) => {
    const n = Math.max(1, Math.round(f.span / 5)), step = f.span / n;
    const line = (lo: number, hi: number, a: number, b: number) => row(f, lo, hi, f.span < 4 ? [] : Array.from({ length: n }, (_, k): Hole => (
      { u: (k + 0.5) * step - 1.1, w: 2.2, lo: a, hi: b, back: 0.12, sash: { cols: 2, rows: 2 } })), tan, false);
    line(-1.2, z(3.5), 1, z(3.1));
    line(z(3.5), z(6.7), z(4.3), z(6.2));
    line(z(6.7), z(10), z(7.4), z(9.4));
    for (let i = 3; i < 12; i++) line(z(up(i)), z(up(i + 1)), z(up(i) + 1), z(up(i) + 3.4));
    line(z(up(12)), rim, z(up(12) + 0.95), z(up(12) + 3.1));
  };

  const fronts = kit.fronts.filter((f) => f.span > 60);
  kit.square(fronts, W);
  for (const f of kit.fronts) {
    if (f.faces(315, 15) && f.span > 80) street(f, 15, [7]);
    else if (fronts.includes(f)) street(f, 12, [5]);
    else court(f);
    f.parapet(W, kit.top, rim, 0.4, fronts.includes(f) ? clay : tan, tarred);
  }
}

export const market1Design: Record<string, Design> = { "b-1-market-st": { floors: 14, build: railway } };
