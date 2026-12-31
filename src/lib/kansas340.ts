import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit } from "./oldFronts";
import { barrel, levels, metal, stone, tarred } from "./oldPaint";
import { plainBack } from "./plainBack";
import { doors, steel } from "./workshop";

/**
 * 340 Kansas Street, 1941: two storeys of concrete under white stucco and a
 * barrel roof. The city's Showplace Square survey (case 2010.0485U) describes
 * and shows it: from the left, panels of glass round a wood door; two pairs of
 * four-light windows in dark wood, one above the other; a loading dock with
 * panelled doors; and a glass door under a purple awning, between openings
 * filled with a wood lattice; shallow piers, and a flush parapet. Guesses: the
 * shades, the measures, and the sides and back. The painted signs are left off,
 * heights are in proportion to the map's building, and the roof is drawn flat.
 * https://sfplanning.s3.amazonaws.com/commissions/hpcpackets/2010.0485U.pdf
 */
const W = 0.14;

function antiques(kit: Kit) {
  const white = stone(0xcfcdc6), pier = stone(0xd8d6cf), brown = metal(0x4b3a33), wood = metal(0x5a443a), pale = metal(0xd6d3ca), shade = metal(0xa79f88), lattice = metal(0x3a302c), purple = metal(0x3f2f3f), alu = metal(0x9fa5a6), side = stone(0xaeaca6), grey = stone(0x9a9892);
  const z = levels(kit, [0, 4, 8]), rim = kit.deck + 0.05;

  const street = (f: Front) => {
    const x = (n: number) => n * f.span;
    const screen: Hole = { u: x(0.05), w: x(0.125), lo: 0.02, hi: z(6.5), back: 0.03 };
    const four = [0.255, 0.435].flatMap((u) => [[1.75, 3.35], [4.6, 6.25]].map(([lo, hi]): Hole => ({ u: x(u), w: x(0.095), lo: z(lo), hi: z(hi), back: 0.03 })));
    const dock: Hole = { u: x(0.605), w: x(0.075), lo: 0.75, hi: z(3.45), back: 0.03 }, entry: Hole = { u: x(0.79), w: x(0.15), lo: 0.02, hi: z(3), back: 0.03 };
    const nets = [0.725, 0.955].map((u): Hole => ({ u: x(u), w: x(0.028), lo: z(2.1), hi: z(3.95), back: 0.03 }));
    const mid = z(4.15), low = [screen, ...four.filter((h) => h.lo < mid), dock, entry, ...nets];
    f.wall(-1.2, mid, W, white, low.map((h) => ({ ...h, hi: Math.min(h.hi, mid) })));
    f.wall(mid, rim, W, white, [{ ...screen, lo: mid }, ...four.filter((h) => h.lo > mid)]);
    // Two tall lights and three short ones in white bars, over a wood door.
    const { u, w } = screen, m = u + w * 0.5, head = 2.65;
    f.glaze({ u, w: m - u, lo: 0.7, hi: screen.hi, back: 0.03, sash: { cols: 1, rows: 3, shop: true } });
    f.glaze({ u: m, w: u + w - m, lo: head, hi: screen.hi, back: 0.03, sash: { cols: 1, rows: 3 } });
    f.rect(u, m, 0.02, 0.7, 0.03, shade);
    f.rect(m, u + w, 0.02, head, 0.03, wood);
    for (const [p, q] of [[u, u + 0.12], [m - 0.09, m + 0.09], [u + w - 0.12, u + w]]) f.block(p, q, 0.02, screen.hi, 0.03, W + 0.04, pale);
    for (const [p, q, h] of [[u, m, z(3)], [u, m, z(4.9)], [m, u + w, head], [m, u + w, z(3.95)], [m, u + w, z(5.2)], [u, u + w, screen.hi - 0.12]]) f.block(p, q, h, h + 0.12, 0.03, W + 0.02, pale);
    for (const h of four) {
      steel(f, h, brown, { cols: 2, rows: 2, bars: [0.5], rails: [0.5] });
      for (const [p, q, lo, hi] of [[h.u - 0.1, h.u, h.lo - 0.1, h.hi + 0.1], [h.u + h.w, h.u + h.w + 0.1, h.lo - 0.1, h.hi + 0.1], [h.u, h.u + h.w, h.lo - 0.1, h.lo], [h.u, h.u + h.w, h.hi, h.hi + 0.1]]) f.block(p, q, lo, hi, W, W + 0.08, brown);
    }
    f.rect(dock.u, dock.u + dock.w, dock.lo, dock.hi, 0.03, wood);
    for (const s of [0, 1]) for (const [lo, hi] of [[0.95, 1.9], [2.05, dock.hi - 0.2]]) f.block(dock.u + 0.1 + (s * dock.w) / 2, dock.u + ((s + 1) * dock.w) / 2 - 0.1, lo, hi, 0.03, 0.07, brown);
    f.block(dock.u - 0.15, dock.u + dock.w + 0.15, 0.55, 0.75, W, W + 0.28, grey);
    for (const h of nets) {
      f.rect(h.u, h.u + h.w, h.lo, h.hi, 0.03, purple);
      for (let q = h.lo; q < h.hi - 0.05; q += 0.2) f.rect(h.u, h.u + h.w, q, q + 0.07, 0.06, lattice);
      for (const t of [0.1, 0.45, 0.8]) f.rect(h.u + h.w * t, h.u + h.w * t + 0.07, h.lo, h.hi, 0.075, lattice);
    }
    f.rect(entry.u, entry.u + entry.w, 0.02, entry.hi, 0.03, lattice);
    f.glaze({ u: entry.u + 0.15, w: entry.w - 0.3, lo: 0.1, hi: entry.hi - 0.1, back: 0.045, sash: { cols: 4, rows: 1, shop: true } });
    doors(f, entry.u + entry.w / 2 - 0.9, 1.8, 2.3, 0.06, alu);
    barrel(f, entry.u + entry.w / 2, entry.w + 0.5, z(3.05), 0.95, W, 1.15, purple);
    // Shallow piers, and a beam at the second floor and the roof.
    for (const u of [0, 0.2, 0.57, 0.705, 0.985]) f.block(x(u), x(u) + 0.3, -1.2, z(7.3), W, W + 0.07, pier);
    f.block(0, f.span, z(7.3), z(7.3) + 0.3, W, W + 0.07, pier);
    f.gable([[0, rim + 0.1], [f.span, rim + 0.1]], rim, W, 0.32, white, tarred);
  };

  const front = kit.fronts.find((f) => f.faces(86, 25));
  if (front) kit.square([front], 0.3);
  for (const f of kit.fronts) {
    if (f === front) street(f);
    else plainBack(f, kit, rim, side);
  }
}

export const kansas340: Record<string, Design> = { "b-340-kansas-st": { floors: 2, build: antiques } };
