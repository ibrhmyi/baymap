import type { Point } from "./catalog";
import type { Design } from "./oldDesigns";
import type { Front, Kit } from "./oldFronts";
import { archivolt, brick, levels, metal, stone, tarred, teeth } from "./oldPaint";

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

/**
 * 207 Powell: William Mooser, 1906, a steel frame and brick. The city's 2020
 * case file has a measured elevation and three photographs: three windows a
 * floor in tall arches from the third to the seventh, framed in carved
 * moulding, with squared panels between storeys; a frieze of rings over the
 * shops; an attic with scrolled brackets under a deep dentilled cornice; and
 * a fire escape at the right. The heights agree with the map to half a metre;
 * its front is a third wider than the drawing, which is stretched to fit. The
 * cream is judged from the photographs and the party walls are plain.
 * https://sfplanning.s3.amazonaws.com/commissions/cpcpackets/2015-013876PTA.pdf
 */
function mooser(kit: Kit) {
  const cream = stone(0xcfc8b6), pale = stone(0xdad4c4), worn = stone(0xb7b0a0), clay = brick(0x9a7a63), dark = metal(0x38332f), rust = metal(0xa89c84), carve = 0xc6bea9;
  const s = kit.top / 30.94, storeys = [0, 5.12, 8.87, 12.44, 16.03, 19.63, 23.2, 26.8].map((v) => v * s), h = levels(kit, [...storeys, kit.top]);
  const f = kit.fronts.find((g) => g.faces(82, 10))!, W = 0.45, back = 0.06, rim = Math.max(kit.deck + 0.15, 31.9 * s);
  kit.square([f], W);
  // Dots of the drawing, forty to the metre.
  const x = (e: number) => ((e - 69) / 542) * f.span, z = (e: number) => h((s * (1467 - e)) / 40.6), [left, right] = f.ends(W);
  const arches: Point[] = [[130, 254], [278, 403], [427, 551]], wide: Point[] = [[104, 253], [279, 402], [428, 578]];

  // Shops between brick ends.
  f.wall(-1.3, z(1298), W, worn, [[104, 165], [185, 358], [362, 484], [505, 578]].map(([a, b], i) => ({
    u: x(a), w: x(b) - x(a), lo: 0.05, hi: z(1309), back, ...(i < 3 ? { sash: { cols: i ? 2 : 1, rows: 1, shop: true } } : { fill: dark }),
  })));
  for (const [a, b] of [[69, 102], [580, 611]]) f.block(a < 80 ? left : x(a), a < 80 ? x(b) : right, -1.3, z(1298), W, W + 0.08, clay);
  for (const [a, b] of [[104, 165], [185, 358], [362, 484], [505, 578]]) f.block(x(a), x(b), z(1358), z(1350), back, back + 0.16, dark);
  for (const [a, b] of [[104, 165], [376, 446]]) for (const e of [a, (a + b) / 2, b]) f.block(x(e) - 0.05, x(e) + 0.05, 0.05, z(1358), back, back + 0.14, dark);
  f.wall(z(1298), z(1259), W, cream);
  f.block(x(104), x(578), z(1298), z(1272), W, W + 0.08, pale);
  f.carved(x(106), x(576), z(1296), z(1274), W + 0.1, carve, 0.62);

  // The second floor, and the mouldings over it.
  f.wall(z(1259), z(1107), W, cream, wide.map(([a, b]) => ({ u: x(a), w: x(b) - x(a), lo: z(1257), hi: z(1140), back, sash: { cols: 3, rows: 1 } })));
  f.band(z(1138), z(1121), W, W + 0.12, pale);
  f.band(z(1121), z(1109), W, W + 0.34, pale);
  f.band(z(1109), z(1097), W, W + 0.2, pale);

  // Five storeys in arches.
  const foot = z(1096), head = z(391), rows = [[1095, 980], [947, 832], [800, 686], [655, 541], [510, 391]];
  const sunk = W - 0.24;
  f.wall(z(1107), z(360), W, cream, arches.map(([a, b]) => ({ u: x(a), w: x(b) - x(a), lo: foot, hi: head, arch: Math.min(z(391) - z(454), (x(b) - x(a)) / 2), back: sunk })));
  for (const [a, b] of arches) {
    const u = x(a), w = x(b) - x(a), rise = Math.min(z(391) - z(454), w / 2), r = (w * w / 4 + rise * rise) / (2 * rise);
    rows.forEach(([lo, hi], i) => {
      const crown = i === 4;
      f.glaze({ u, w, lo: z(lo), hi: z(hi), back, sash: { cols: 2, rows: 1 }, ...(crown ? { arch: rise } : {}) });
      f.block(u + w / 2 - 0.06, u + w / 2 + 0.06, z(lo), z(hi) - (crown ? 0.04 : 0), back, sunk, dark);
      f.block(u, u + w, z(crown ? 458 : lo - 20), z(crown ? 452 : lo - 26), back, back + 0.1, dark);
      if (!i) return;
      f.block(u, u + w, z(rows[i - 1][1]), z(lo), back, sunk - 0.04, cream);
      f.block(u, u + w, z(lo) - 0.1, z(lo), back, sunk + 0.06, pale);
      const squares = 9, step = w / squares;
      for (let k = 0; k < squares; k++) f.rect(u + (k + 0.12) * step, u + (k + 0.88) * step, z(rows[i - 1][1] - 6), z(lo + 7), sunk - 0.02, pale);
    });
    // Rope moulding up the sides and round the head.
    for (const e of [u - 0.28, u + w]) f.carved(e, e + 0.28, foot, z(454), W + 0.05, carve, 0.28);
    for (const e of [u - 0.28, u + w]) f.block(e, e + 0.28, foot, z(454), W, W + 0.04, pale);
    if (!kit.bare) archivolt(f, u + w / 2, z(391) - r, r, r + 0.28, W, 0.08, pale, Math.asin(Math.min(1, w / 2 / r)), 14);
  }

  // The attic.
  f.band(z(360), z(348), W, W + 0.26, pale);
  const lights: Point[] = [[144, 242], [292, 390], [441, 539]];
  f.wall(z(348), rim, W, cream, lights.map(([a, b]) => ({ u: x(a), w: x(b) - x(a), lo: z(347), hi: z(250), back, sash: { cols: 2, rows: 1 } })));
  for (const [a, b] of lights) {
    for (const e of [a - 11, b]) f.carved(x(e), x(e + 11), z(347), z(239), W + 0.08, carve, 0.33);
    f.block(x(a - 11), x(b + 11), z(250), z(239), W, W + 0.08, pale);
    const m = x((a + b) / 2);
    f.block(m - 0.26, m + 0.26, z(238), z(205), W, W + 0.3, pale);
    f.block(m - 0.34, m + 0.34, z(205), z(168), W, W + 0.62, pale);
  }
  f.band(z(205), z(193), W, W + 0.1, pale);
  teeth(f, left, right, 0.34, 0.17, z(166), z(156), W, W + 0.3, pale);
  f.band(z(156), z(150), W, W + 0.42, pale);
  teeth(f, left, right, 0.95, 0.3, z(150), z(143), W, W + 1.05, pale);
  f.band(z(143), Math.max(z(137), rim), W, W + 1.25, pale);
  f.parapet(W, kit.top, rim, 0.4, cream, pale);
  f.fireEscape(x(489), x(606) - x(489), [1262, 1109, 964, 818, 672, 527, 356].map(z), W + 0.36, rust);
  blind(kit, [f], worn);
}

export const offices: Record<string, Design> = {
  "b-1088-sansome-st": { floors: 4, build: bemis },
  "b-207-powell-st": { floors: 8, build: mooser },
};
