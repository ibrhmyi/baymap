import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit } from "./oldFronts";
import { levels, metal, stone } from "./oldPaint";
import { plainBack } from "./plainBack";
import { shutter, steel } from "./workshop";

/**
 * 2505 Mariposa Street, built for Sunset Scavenger in 1923: two storeys of wood
 * frame under blue-grey stucco. The city's Showplace Square survey (case
 * 2010.0485U) describes and shows it: three even bays; a roll-up door in the
 * middle, and at either end a recessed door, a pair of fixed lights and a steel
 * transom over both; a thin dark belt; three big steel windows upstairs, each in
 * three parts; and a fire escape from a door in the right one. Guesses: the
 * shades, the measures, and the sides and back.
 * https://sfplanning.s3.amazonaws.com/commissions/hpcpackets/2010.0485U.pdf
 */
const W = 0.18;

function scavenger(kit: Kit) {
  const blue = stone(0x8d9a9f), sash = metal(0x5f686b), post = metal(0x8a979c), belt = metal(0x393b3f), silver = metal(0xa9acac), slat = metal(0x8d9090), white = metal(0xd2d2cd), black = metal(0x1c1d1f), iron = metal(0x6b7478), side = stone(0x868f92);
  const z = levels(kit, [0, 3.9, 7.8, 11.14]), rim = kit.deck + 0.05, H = rim;

  const street = (f: Front) => {
    const x = (n: number) => n * f.span, y = (n: number) => z(n * H * (kit.bare ? kit.top / H : 1));
    const high = [[0.045, 0.27], [0.37, 0.245], [0.665, 0.27]].map(([u, w]): Hole => ({ u: x(u), w: x(w), lo: y(0.6), hi: y(0.825), back: 0.03 }));
    const over = [[0.045, 0.27], [0.675, 0.28]].map(([u, w]): Hole => ({ u: x(u), w: x(w), lo: y(0.285), hi: y(0.435), back: 0.03 }));
    const pairs = [[0.17, 0.145], [0.675, 0.14]].map(([u, w]): Hole => ({ u: x(u), w: x(w), lo: y(0.11), hi: y(0.225), back: 0.03 }));
    const ways = [[0.04, 0.095], [0.84, 0.115]].map(([u, w]): Hole => ({ u: x(u), w: x(w), lo: 0.02, hi: y(0.225), back: 0.03 }));
    const dock: Hole = { u: x(0.36), w: x(0.285), lo: 0.02, hi: y(0.445), back: 0.03 }, a = y(0.255), b = y(0.52);
    f.wall(-1.2, a, W, blue, [...pairs, ...ways, { ...dock, hi: a }]);
    f.wall(a, b, W, blue, [...over, { ...dock, lo: a }]);
    f.wall(b, rim, W, blue, high);
    for (const h of over) steel(f, h, sash, { cols: 8, rows: 4, bars: [0.25, 0.75] });
    for (const h of high) {
      // Six panes by six, in three parts between posts.
      steel(f, h, sash, { cols: 9, rows: 6, rails: [0.5] });
      for (const t of [1 / 3, 2 / 3]) f.block(h.u + h.w * t - 0.08, h.u + h.w * t + 0.08, h.lo, h.hi, 0.03, W + 0.03, post);
      f.block(h.u - 0.12, h.u + h.w + 0.12, h.lo - 0.16, h.lo, W, W + 0.12, blue);
    }
    for (const h of pairs) { steel(f, h, white, { cols: 2, rows: 1, bars: [0.5] }); f.block(h.u - 0.08, h.u + h.w + 0.08, h.lo - 0.1, h.lo, W, W + 0.09, white); }
    f.rect(ways[0].u, ways[0].u + ways[0].w, 0.02, ways[0].hi, 0.03, black);
    f.glaze({ u: ways[0].u + 0.25, w: 0.95, lo: 0.3, hi: 2.3, back: 0.05, sash: { cols: 2, rows: 4, white: true } });
    f.rect(ways[1].u, ways[1].u + ways[1].w, 0.02, ways[1].hi, 0.03, black);
    for (const t of [0.05, 0.5, 0.95]) f.block(ways[1].u + ways[1].w * t - 0.05, ways[1].u + ways[1].w * t + 0.05, 0.02, ways[1].hi, 0.03, 0.09, belt);
    shutter(f, dock, silver, slat);
    f.block(dock.u - 0.12, dock.u + dock.w + 0.12, dock.hi, dock.hi + 0.14, W, W + 0.1, belt);
    for (const u of [dock.u - 0.12, dock.u + dock.w]) f.block(u, u + 0.12, 0.02, dock.hi, W, W + 0.06, blue);
    f.block(0, f.span, b - 0.1, b + 0.12, W, W + 0.1, belt);
    // The door in the right window, the iron balcony, and rungs on to the roof.
    const r = high[2], foot = y(0.548);
    f.rect(r.u + 0.55, r.u + 1.75, foot, foot + 2.2, 0.1, white);
    f.glaze({ u: r.u + 0.7, w: 0.9, lo: foot + 0.15, hi: foot + 2.05, back: 0.115, sash: { cols: 1, rows: 3, white: true } });
    f.fireEscape(r.u - 0.2, r.w + 0.5, [foot], W, iron);
    const u = r.u + r.w - 0.75, out = W + 0.5;
    for (const q of [u, u + 0.45]) f.block(q, q + 0.05, foot, rim + 1, out, out + 0.05, iron);
    for (let q = foot + 0.4; q < rim + 0.9; q += 0.4) f.block(u + 0.05, u + 0.45, q, q + 0.035, out + 0.005, out + 0.04, iron);
    f.gable([[0, rim + 0.1], [f.span, rim + 0.1]], rim, W, 0.32, blue, belt);
  };

  const front = kit.fronts.find((f) => f.faces(356, 25));
  if (front) kit.square([front], 0.3);
  for (const f of kit.fronts) {
    if (f === front) street(f);
    else plainBack(f, kit, rim, side);
  }
}

export const mariposa2505: Record<string, Design> = { "b-2505-mariposa-st": { floors: 3, build: scavenger } };
