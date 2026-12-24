import type { Point } from "./catalog";
import type { Design } from "./oldDesigns";
import type { Front, Kit } from "./oldFronts";
import { levels, metal, stone, tarred } from "./oldPaint";

/** Old company buildings whose street fronts are measured in the city's case files. */

/** The walls nobody drew. */
function blind(kit: Kit, drawn: Front[], paint: ReturnType<typeof stone>) {
  for (const f of kit.fronts) if (!drawn.includes(f)) {
    f.wall(-1.3, kit.deck + 0.1, 0.28, paint);
    f.parapet(0.28, kit.top, kit.deck + 0.1, 0.3, paint, tarred);
  }
}

/**
 * 1088 Sansome, on the corner of Green Street: the Bemis Bag Building of 1906,
 * concrete, architect unknown. The city's 2015 case file has photographs and
 * measured elevations of both streets, before and as approved, and the latter
 * are drawn here: piers in jointed courses, painted sage in the photographs
 * against an off-white wall, sunk panels under the windows and on the parapet,
 * dark steel sash of four panes, three windows to a bay on Green and two on
 * Sansome. The hill is left out: doors reach down to one level. The walls on
 * the yard are guesses.
 * https://sfplanning.s3.amazonaws.com/commissions/hpcpackets/2014-001006COA.pdf
 */
function bemis(kit: Kit) {
  const wall = stone(0xcdcbc1), sage = stone(0xa3a596), panel = stone(0x98998b), dark = metal(0x35373a), plain = stone(0xb9b8ad);
  const s = (kit.top + 1.2) / 13.08, W = 0.3, P = 0.46, out = 0.54, back = 0.06;
  const all = [0, 2.9 * s, 5.95 * s, 8.74 * s, kit.top], h = levels(kit, kit.bare && kit.floors < 4 ? [0, ...all.slice(2)] : all);
  const green = kit.fronts.find((f) => f.faces(351, 8) && f.span > 30)!, sansome = kit.fronts.find((f) => f.faces(261, 8) && f.span > 30)!;
  kit.square([green, sansome], out);
  for (const f of [green, sansome]) {
    // Both sheets are drawn thirteen dots to the foot.
    const north = f === green, from = north ? 55 : 228, long = north ? 1790 : 1458, first = north ? 575 : 673;
    const x = (e: number) => ((e - from) / long) * f.span, z = (e: number) => h(s * (2.9 + (first - e) / 42.65));
    const piers: Point[] = north
      ? [[55, 92], [289, 339], [543, 592], [797, 848], [1053, 1103], [1308, 1357], [1562, 1613], [1795, 1845]]
      : [[228, 281], [384, 436], [566, 618], [748, 800], [931, 983], [1114, 1165], [1296, 1348], [1478, 1529], [1661, 1686]];
    const bays = piers.slice(1).map((p, i): Point => [piers[i][1], p[0]]), last = bays.length - 1;
    const lights = (i: number): Point[] => {
      const [a, b] = bays[i];
      if (!north) return i ? [[a, a + 51], [b - 51, b]] : [[a, b]];
      return i === last ? [[a, a + 52], [a + 77, a + 103], [b - 54, b]] : [[a, a + 51], [(a + b) / 2 - 26, (a + b) / 2 + 26], [b - 51, b]];
    };
    const row = (lo: number, hi: number, keep = (i: number) => i >= 0, rows = 2) => bays.flatMap((_, i) => (keep(i) ? lights(i) : [])
      .map(([a, b]) => ({ u: x(a), w: x(b) - x(a), lo: z(lo), hi: z(hi), back, sash: { cols: b - a > 90 ? 4 : b - a < 30 ? 1 : 2, rows } })));
    const open = north ? [0, 2, 4] : [0, 5, 7], d = north ? 0 : 98, rim = kit.deck + 0.1;
    f.wall(z(290 + d), rim, W, wall, row(270 + d, 201 + d));
    f.wall(z(430 + d), z(290 + d), W, wall, row(404 + d, 335 + d));
    if (north) {
      f.wall(z(575), z(430), W, wall, row(524, 454));
      f.wall(-1.3, z(575), W, wall, [
        ...row(635, 584, (i) => !open.includes(i), 1),
        ...open.flatMap((i) => (i ? [[2, 33], [51, 153], [172, 204]] : [[2, 155]]).map(([a, b]) => ({ u: x(bays[i][0] + a), w: x(b) - x(a), lo: 0.05, hi: z(584), back, sash: { cols: b - a > 120 ? 4 : b - a > 60 ? 2 : 1, rows: 1, shop: true } }))),
      ]);
    } else f.wall(-1.3, z(528), W, wall, [
      ...row(621, 553, (i) => !open.includes(i)),
      ...open.map((i) => ({ u: x(bays[i][0]), w: x(bays[i][1]) - x(bays[i][0]), lo: 0.05, hi: z(553), back, sash: { cols: i === 5 ? 3 : 4, rows: 2, shop: true } })),
    ]);
    // Doors: a dark rail over them, and their leaves.
    for (const i of open) {
      const a = x(bays[i][0]) + (north && i ? x(from + 51) : 0), b = north ? x(bays[i][0] + (i ? 153 : 155)) : x(bays[i][1]), m = (a + b) / 2;
      f.block(a, b, 2.35, 2.5, back, back + 0.14, dark);
      for (const u of [m - 0.95, m, m + 0.95]) f.block(u - 0.05, u + 0.05, 0.05, 2.35, back, back + 0.12, dark);
    }
    const sunk = (a: number, b: number, lo: number, hi: number) => {
      f.block(x(a) + 0.02, x(b) - 0.02, z(lo), z(hi), W, W + 0.1, sage);
      f.block(x(a) + 0.2, x(b) - 0.2, z(lo) + 0.12, z(hi) - 0.12, W + 0.1, W + 0.14, panel);
    };
    bays.forEach(([a, b], i) => {
      sunk(a, b, 311 + d, 279 + d);
      sunk(a, b, 182 + d, 158 + d);
      f.block(x(a), x(b), z(428 + d), z(405 + d), W, W + 0.1, sage);
      if (!open.includes(i) || (north && i)) sunk(a, b, 559 + d, 536 + d);
      for (const sill of [272, ...(north ? [526] : open.includes(i) ? [] : [526])]) f.block(x(a), x(b), z(sill + 5 + d), z(sill - 2 + d), W, W + 0.16, sage);
    });
    // The piers, course by course.
    const [near, far] = f.ends(P), [left, right] = f.ends(out), tops = z(199 + d), courses = Math.round((tops + 0.2) / 0.5);
    piers.forEach(([a, b], i) => {
      const u0 = i ? x(a) : near, u1 = i < piers.length - 1 ? x(b) : far;
      f.block(u0, u1, -1.3, tops, W - 0.2, P, panel);
      for (let k = 0; k < courses; k++) {
        const lo = -0.2 + ((tops + 0.2) * k) / courses;
        f.block(i ? u0 : left, i < piers.length - 1 ? u1 : right, lo + 0.03, lo + (tops + 0.2) / courses - 0.03, P, out, sage);
      }
    });
    f.band(tops, tops + 0.12, W, P, sage);
    f.band(z(150 + d), z(150 + d) + 0.12, W, W + 0.12, sage);
    f.parapet(W, kit.top, rim, 0.35, wall, sage);
  }
  blind(kit, [green, sansome], plain);
}

export const offices: Record<string, Design> = {
  "b-1088-sansome-st": { floors: 4, build: bemis },
};
