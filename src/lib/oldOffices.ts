import type { Point } from "./catalog";
import type { Design } from "./oldDesigns";
import type { Front, Kit } from "./oldFronts";
import { archivolt, boss, brick, iron, letters, levels, metal, stone, tarred, teeth } from "./oldPaint";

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

/**
 * 660 3rd Street: William Koenig for Lotta Farnsworth, about 1900, a red brick
 * warehouse in the South End landmark district. The city's 2014 case file has
 * it in words and in a photograph of the whole front: seven bays of two
 * wood-sash windows between piers, belts of dentils from pier to pier, moulded
 * hoods, sunk panels with stepped corbels, shops under small-paned transoms, a
 * parapet notched over every other bay and raised over the fourth, and two
 * fire escapes. All heights are judged from that photograph and fitted to the
 * map's; the other three walls are guesses.
 * https://sfplanning.s3.amazonaws.com/commissions/cpcpackets/2013.0627BC.pdf
 */
function farnsworth(kit: Kit) {
  const red = brick(0xa46c49), deep = brick(0x8c5a3e), shade = brick(0x7a4e37), cap = stone(0xb4ab9b), dark = metal(0x2c3137);
  const s = kit.top / 15.7, h = levels(kit, [0, 5 * s, 8.4 * s, 11.8 * s, kit.top]), H = (z: number) => h(z * s);
  const f = kit.fronts.find((g) => g.faces(45, 10))!, W = 0.35, P = 0.56, back = 0.05, rim = kit.deck + 0.2, bays = 7, pitch = f.span / bays, half = 0.58;
  kit.square([f], P);
  const [left, right] = f.ends(P), w = 1.25;
  const cells = Array.from({ length: bays }, (_, i): Point => [i ? i * pitch + half : 1.1, i < bays - 1 ? (i + 1) * pitch - half : f.span - 1.1]);
  const piers = Array.from({ length: bays + 1 }, (_, i): Point => [i ? cells[i - 1][1] : left, i < bays ? cells[i][0] : right]);

  // Shops: plate glass and a door under steel transoms, between dark posts.
  f.wall(-1.3, H(4.95), W, red, cells.map(([a, b]) => ({ u: a, w: b - a, lo: 0.05, hi: H(4.25), back })));
  cells.forEach(([a, b], i) => {
    const parts = i === 2 ? 2 : 3, step = (b - a) / parts;
    for (let k = 0; k < parts; k++) {
      const u = a + k * step, door = i === 2 || k === 1;
      f.glaze({ u, w: step, lo: door ? 0.05 : 0.7, hi: H(2.95), back, sash: { cols: 1, rows: 1, shop: true } });
      f.glaze({ u, w: step, lo: H(3.05), hi: H(4.25), back, sash: { cols: 5, rows: 4 } });
      if (!door) f.block(u, u + step, 0.05, 0.7, back, W - 0.08, deep);
      if (k) f.block(u - 0.14, u + 0.14, 0.05, H(4.25), back, W - 0.04, dark);
    }
    f.block(a, b, H(2.9), H(3.1), back, W - 0.06, dark);
    if (i === 2) f.block(a - 0.5, b + 0.5, H(2.95), H(3.3), W - 0.1, W + 1.15, dark);
  });
  // The belt over the shops.
  f.band(H(4.95), H(5.05), W, W + 0.1, red);
  teeth(f, left, right, 0.24, 0.12, H(5.05), H(5.3), W, W + 0.2, deep);
  f.band(H(5.3), H(5.42), W, W + 0.28, red);

  // Three storeys of windows, two to a bay.
  const storeys: Point[] = [[6, 8.05], [9.4, 11.45], [12.7, 14.6]], pairs = cells.map(([a, b]) => [a + 0.62, b - 0.62 - w]);
  storeys.forEach(([lo, hi], i) => {
    f.wall(H([5.42, 8.4, 11.8][i]), i < 2 ? H([8.4, 11.8][i]) : H(16.1), W, red, pairs.flat().map((u) => ({ u, w, lo: H(lo), hi: H(hi), back, sash: { cols: 1, rows: 2 } })));
    const mid = lo + 1.02;
    cells.forEach(([a, b], k) => {
      const [p, q] = pairs[k];
      for (const [c, d] of [[a, p], [p + w, q], [q + w, b]]) {
        f.block(c, d, H(mid + 0.24), H(mid + 0.32), W, W + 0.13, deep);
        f.block(c, d, H(mid - 0.06), H(mid + 0.02), W, W + 0.07, deep);
        teeth(f, c + 0.04, d - 0.04, 0.2, 0.1, H(mid + 0.06), H(mid + 0.24), W, W + 0.1, deep);
      }
      for (const [c, d] of i ? [[p, q + w]] : [[p, p + w], [q, q + w]]) {
        f.block(c - 0.12, d + 0.12, H(lo - 0.14), H(lo), W, W + 0.18, deep);
        f.block(c - 0.06, d + 0.06, H(lo - 0.26), H(lo - 0.14), W, W + 0.1, red);
      }
      if (i < 2) for (const u of [p, q]) for (const [gap, out] of [[0.14, 0.07], [0.36, 0.13]]) {
        f.block(u - gap - 0.09, u + w + gap + 0.09, H(hi + gap), H(hi + gap + 0.09), W, W + out, deep);
        for (const x of [u - gap - 0.09, u + w + gap]) f.block(x, x + 0.09, H(mid + 0.32), H(hi + gap), W, W + out, deep);
      }
    });
  });

  // Piers with a sunk panel below and one at the top, on stepped corbels.
  piers.forEach(([a, b]) => {
    const m = (a + b) / 2, edge = (b - a) / 2 - 0.24;
    f.block(a, b, -1.3, H(4.95), W, P, red);
    f.block(a, b, H(5.42), H(15.1), W, P, red);
    f.block(a, b, -1.3, 0.9, P, P + 0.08, deep);
    for (const [lo, hi] of [[1.5, 4.05], [12, 14.55]]) {
      for (const [c, d] of [[a, m - edge], [m + edge, b]]) f.block(c, d, H(lo - 0.3), H(hi + 0.3), P, P + 0.09, red);
      f.block(a, b, H(hi + 0.3), H(hi + 0.42), P, P + 0.12, deep);
      for (let k = 0; k < 3; k++) {
        f.block(m - edge + 0.08 * k, m + edge - 0.08 * k, H(hi + 0.2 - 0.1 * k), H(hi + 0.3 - 0.1 * k), P, P + 0.14 - 0.04 * k, deep);
        f.block(m - edge + 0.08 * k, m + edge - 0.08 * k, H(lo - 0.1 * k), H(lo + 0.1 - 0.1 * k), P, P + 0.14 - 0.04 * k, deep);
      }
    }
    teeth(f, a, b, 0.22, 0.11, H(15), H(15.2), P, P + 0.12, deep);
    f.block(a - 0.06, b + 0.06, H(15.2), H(15.45), W, P + 0.2, red);
  });
  for (const [a, b] of cells) for (const [z, out] of [[14.85, 0.05], [15.2, 0.09], [15.33, 0.15]]) f.block(a, b, H(z), H(z + 0.08), W, W + out, deep);
  // Dentils the whole length, and the parapet.
  f.band(H(15.62), H(15.72), W, W + 0.16, red);
  teeth(f, left, right, 0.24, 0.12, H(15.72), H(15.92), W, W + 0.28, deep);
  f.band(H(15.92), H(16.08), W, W + 0.36, red);
  const notches = cells.flatMap(([a, b], i) => {
    const n = Math.floor((b - a) / 0.62), step = (b - a) / n;
    return i % 2 ? [] : Array.from({ length: n }, (_, k) => ({ u: a + (k + 0.27) * step, w: step * 0.46, lo: rim - 0.52, hi: rim - 0.16, back: W - 0.2, fill: shade }));
  });
  f.wall(H(16.1), rim, W, red, notches);
  f.parapet(W, kit.top, rim, 0.4, red, cap);
  f.block(cells[3][0], cells[3][1], rim, rim + 0.5, W - 0.4, W + 0.02, red, cap);
  piers.forEach(([a, b], i) => {
    const up = rim + (i === 3 || i === 4 ? 0.85 : 0.4);
    f.block(a, b, H(16.1), up, W - 0.42, W + 0.16, red);
    f.block(a - 0.06, b + 0.06, up, up + 0.12, W - 0.48, W + 0.24, cap);
  });
  for (const i of [0, 4]) {
    const u = cells[i][0] + 0.05, long = pairs[i][1] + 0.35 - u, x = pairs[i][0] + w + 0.9;
    f.fireEscape(u, long, [5.95, 9.35, 12.65].map(H), W + 0.16, dark);
    for (const e of [x, x + 0.45]) f.block(e, e + 0.05, H(12.65), rim + 1, W + 0.5, W + 0.55, dark);
    for (let z = H(13); z < rim + 0.8; z += 0.4) f.block(x, x + 0.5, z, z + 0.04, W + 0.51, W + 0.54, dark);
  }
  blind(kit, [f], deep);
}

/**
 * 400 Alabama, a two-storey industrial building along 17th Street between
 * Alabama and Harrison. The city's case file has measured elevations (2014) of
 * all three streets: steel sash of twenty panes, nine, five
 * and five to a floor, a wall of glass at the Harrison Street corner, roll-up
 * doors, and a market's awnings and canopy as approved then. The drawings are
 * a tenth taller than the map and are pressed to fit; the hill
 * is left out, so Harrison Street starts a few metres lower than it does. The colours are guesses and the penthouse, which
 * would stand by the logo, is left out.
 * https://sfplanning.s3.amazonaws.com/commissions/cpcpackets/2014.0703C.pdf
 */
function alabama(kit: Kit) {
  const wall = stone(0xb5ada0), foot = stone(0x76797a), pale = stone(0xc6c0b4), dark = metal(0x3a3d40), door = metal(0x8d8f8d), canvas = metal(0x55625c);
  const W = 0.3, back = 0.05, rim = kit.deck + 0.12, s = rim / 11.54, second = 5.2 * s, h = levels(kit, [0, second, kit.top]);
  const [east, south, west] = [86, 174, 266].map((d) => kit.fronts.find((f) => f.faces(d, 8))!);
  kit.square([west, south, east], W);
  // Dots of the sheet, 15.6 to the metre, measured down from the roof line.
  for (const f of [east, south, west]) {
    const [from, long, top] = f === east ? [420, 972, 640] : f === south ? [420, 577, 1134] : [420, 972, 242];
    const x = (e: number) => ((e - from) / long) * f.span, z = (e: number) => h(Math.max(0, rim - ((e - top) / 15.6) * s)), box = ([a, b]: Point) => ({ u: x(a), w: x(b) - x(a), back });
    const sash = { cols: 5, rows: 4 }, lo = z(top + 84), hi = z(top + 34), split = h(second);
    if (f === east) {
      f.wall(split, rim, W, wall, Array.from({ length: 9 }, (_, i) => ({ ...box([531 + i * 96, 609 + i * 96]), lo, hi, sash })));
      f.wall(-1.3, split, W, foot, [
        { ...box([440, 514]), lo: z(802), hi: z(785), sash: { cols: 5, rows: 1, shop: true } },
        { ...box([530, 611]), lo: 0.05, hi: z(780), sash: { cols: 4, rows: 1, shop: true } },
        { ...box([823, 852]), lo: 0.05, hi: z(770), fill: dark }, { ...box([865, 895]), lo: 0.05, hi: z(774), fill: dark },
        { ...box([981, 997]), lo: 0.05, hi: z(784), fill: dark },
        ...[1011, 1107, 1203].map((a) => ({ ...box([a, a + 78]), lo: 0.05, hi: z(751), fill: door })),
        { ...box([1364, 1380]), lo: 0.05, hi: z(784), fill: dark },
      ]);
      for (const a of [1011, 1107, 1203]) for (let v = 0.35; v < z(753); v += 0.4) f.block(x(a), x(a + 78), v, v + 0.06, back, back + 0.05, foot);
      f.awning(x(425), x(514), z(762), z(777), W, 1.1, canvas);
      f.awning(x(626), x(802), z(762), z(777), W, 1.1, canvas);
      f.block(x(520), x(622), z(778), z(748), W, W + 1.3, dark);
    } else if (f === south) {
      f.wall(split, rim, W, wall, [[524, 609], [619, 704], [713, 796], [811, 890], [907, 984]].map((e) => ({ ...box(e as Point), lo, hi: z(top + 35), sash })));
      f.wall(-1.3, split, W, foot, [{ ...box([817, 885]), lo: z(1296), hi: z(1268), sash: { cols: 5, rows: 2 } }]);
      f.awning(x(811), x(890), z(1256), z(1266), W, 0.9, canvas);
    } else {
      // Glass from the floor to the head of the windows, through both storeys.
      const rows = [324, 299, 324, 324, 324, 324], from2 = [532, 629, 820, 916, 1012, 1108], to2 = [608, 704, 895, 991, 1087, 1164];
      f.wall(split, rim, W, wall, [...from2.map((a, i) => ({ ...box([a, to2[i]]), lo: Math.max(split + 0.05, z(rows[i])), hi: z(276), sash: { cols: i === 5 ? 4 : 5, rows: i === 1 ? 2 : 4 } })), { ...box([1198, 1380]), lo: split, hi: z(276), sash: { cols: 8, rows: 4 } }]);
      f.wall(-1.3, split, W, foot, [
        { ...box([630, 701]), lo: 0.05, hi: Math.min(split - 0.3, z(310)), sash: { cols: 4, rows: 4 } }, { ...box([731, 755]), lo: 0.05, hi: 2.4, fill: dark },
        { ...box([820, 895]), lo: 0.05, hi: 2.7, sash: { cols: 4, rows: 1, shop: true } },
        { ...box([1224, 1330]), lo: 0.9, hi: split, sash: { cols: 5, rows: 3 } }, { ...box([1339, 1380]), lo: 0.05, hi: split, sash: { cols: 2, rows: 2, shop: true } },
      ]);
      f.block(x(1198), x(1380), split - 0.06, split + 0.06, back, back + 0.12, dark);
      f.block(x(809), x(905), 3, 3.25, W, W + 1.3, dark);
      f.block(x(531), x(1380), z(275), z(272), W, W + 0.22, pale);
    }
    f.band(rim - 0.32, rim - 0.2, W, W + 0.06, pale);
    f.parapet(W, kit.top, rim, 0.3, wall, pale);
  }
  blind(kit, [east, south, west], wall);
}

/**
 * 631 Howard Street, the Volker Building: George Kelham, 1929, an Art Deco loft
 * of concrete clad in glazed brick. The city's 2012 case file has a plan of the
 * Howard Street front, from which come its nine piers in three steps, each as
 * wide as drawn, and the eight bays between them, and measured elevations of
 * the east side and of Tehama Street: steel sash of forty panes, the battlements
 * and storey heights. It gives the front in words only: a double-height ground
 * floor of modern shopfronts, many-paned sash above, a crenellated parapet with
 * terracotta. Its windows are set at the heights of the measured ones. The
 * colours, the small battlements between the piers and the west wall are
 * guesses; the two-storey annex on the east is as tall as the rest on the map.
 * https://sfplanning.s3.amazonaws.com/commissions/hpcpackets/2012.1320H.pdf
 */
function volker(kit: Kit) {
  const glazed = brick(0xc9bb9d), panel = stone(0xb7aa90), cast = stone(0xd6ceba), render = stone(0xc4bcab), dark = metal(0x2d2f31);
  // Dots of the elevations, 26.8 to the metre, from the ground floor up.
  const s = kit.top / 444, all = [0, 162, 256, 350, 444].map((e) => e * s), h = levels(kit, all), z = (e: number) => h((759 - e) * s);
  const howard = kit.fronts.find((f) => f.faces(315, 8) && f.span > 30)!, tehama = kit.fronts.find((f) => f.faces(135, 8) && f.span > 30)!;
  const W = 0.26, B = 0.28, back = 0.02, rows: Point[] = [[583, 527], [482, 427], [388, 333]], rim = kit.deck + 0.15, P = [0.45, 0.67, 0.74];
  kit.square([howard], P[2]);

  // The plan is 2091 dots wide: pier, middle step, face.
  const x = (e: number) => ((e - 162) / 2091) * howard.span;
  const piers = [[162, 178, 190, 234, 246, 266], [413, 434, 446, 490, 501, 522], [670, 689, 701, 742, 754, 775], [923, 945, 957, 989, 1002, 1008], [1190, 1197, 1208, 1240, 1251, 1259], [1440, 1448, 1459, 1491, 1502, 1509], [1691, 1698, 1710, 1743, 1755, 1762], [1931, 1938, 1949, 1982, 1995, 2002], [2178, 2185, 2196, 2229, 2241, 2253]];
  const bays = piers.slice(1).map((p, i): Point => [x(piers[i][5]), x(p[0])]), [left, right] = howard.ends(W);
  howard.wall(-1.3, h(all[1]), W, panel, bays.map(([a, b]) => ({ u: a, w: b - a, lo: 0.05, hi: h(all[1]) - 0.75, back })));
  howard.wall(h(all[1]), rim, W, panel, bays.map(([a, b]) => ({ u: a, w: b - a, lo: z(rows[0][0]), hi: z(rows[2][1]), back })));
  bays.forEach(([a, b], i) => {
    const door = i === 1 || i === 4 || i === 6, head = h(all[1]) - 0.75, w = b - a, c = (a + b) / 2;
    howard.glaze({ u: a, w, lo: 0.05, hi: h(2.7), back, sash: { cols: door ? 4 : 3, rows: 1, shop: true } });
    howard.glaze({ u: a, w, lo: h(2.95), hi: head, back, sash: { cols: 3, rows: 2, shop: true } });
    howard.block(a, b, h(2.7), h(2.95), back, W - 0.04, dark);
    if (door) for (const u of [c - 0.95, c + 0.89]) howard.block(u, u + 0.06, 0.05, h(2.7), back, W - 0.08, dark);
    howard.block(a, b, h(all[1]) - 0.3, h(all[1]), W, W + 0.12, cast);
    rows.forEach(([lo, hi], k) => {
      howard.glaze({ u: a, w, lo: z(lo), hi: z(hi), back, sash: { cols: 8, rows: 4, group: 4 } });
      if (k) howard.block(a, b, z(rows[k - 1][1]), z(lo), back, W, panel);
      howard.block(a, b, z(lo) - 0.12, z(lo), W, W + 0.1, cast);
    });
    // Between the piers the parapet is notched too.
    howard.block(a, b, rim - 0.5, rim - 0.3, W, W + 0.1, cast);
    for (const e of [0.2, 0.5, 0.8]) howard.block(a + e * w - 0.24, a + e * w + 0.24, rim, rim + 0.38, W - 0.35, W + 0.06, cast);
  });
  howard.parapet(W, kit.top, rim, 0.35, panel, cast);
  piers.forEach((p) => {
    const tops = [rim + 0.45, rim + 0.8, rim + 1.15];
    P.forEach((v, k) => {
      const a = Math.max(left, x(p[k])), b = Math.min(right, x(p[5 - k])), foot = k ? P[k - 1] : W;
      howard.block(a, b, -1.3, rim - 0.9, foot, v, glazed);
      howard.block(a, b, rim - 0.9, tops[k], k ? P[0] - 0.8 - 0.02 * k : W - 0.42, v + 0.04, cast);
      if (k === 1) howard.block(a, b, h(all[1]) - 0.3, h(all[1]), P[0], P[2] + 0.06, cast);
    });
  });

  // The sides: render, and the drawn windows.
  const side = (f: Front, holes: [number, number, number, number][]) => {
    const zs = [-1.3, h(all[1]), h(all[2]), h(all[3]), rim];
    zs.slice(1).forEach((hi, k) => f.wall(zs[k], hi, B, render, k < 1 ? [] : holes.filter(([, , , from]) => k > from).map(([u, w, cols]) => {
      const small = cols === 3, [lo, head] = rows[k - 1];
      return { u, w, lo: z(small ? lo - 28 : lo), hi: z(head), back: 0.12, sash: { cols, rows: small ? 2 : 4, group: small ? 0 : cols / 2 } };
    })));
    f.parapet(B, kit.top, rim, 0.3, render, render);
  };
  const east = kit.fronts.filter((f) => f.faces(46, 8));
  for (const f of kit.fronts) {
    if (f === howard) continue;
    const u = (e: number) => ((e - 461) / 981) * 38;
    const spans: [number, number, number][] = [[492, 573, 8], [799, 899, 10], [952, 982, 3], [1003, 1033, 3], [1082, 1143, 6], [1196, 1296, 10], [1336, 1416, 8]];
    if (f === tehama) {
      side(f, spans.map(([a, b, cols]) => [u(a), u(b) - u(a), cols, a > 1190 ? 0 : 1]));
      for (const [a, b] of [[1041, 1082], [1143, 1196], [1296, 1336], [1417, 1442]]) f.block(u(a), u(b), rim, rim + 0.7, B - 0.34, B + 0.04, render);
      f.block(u(650), u(675), -1.3, rim + 0.4, B, B + 0.5, render);
    } else if (east.includes(f)) {
      // Two and a half windows of ten panes to each stretch, eleven metres in five.
      const far = f.span > 23, holes: [number, number, number, number][] = far ? [] : f.span > 15 ? [[0.8, 3.7, 10, 0], [6.6, 3.7, 10, 0], [12.4, 3.7, 10, 0], [16.8, 2.7, 8, 0]] : [[1.1, 3.8, 10, 0]];
      side(f, holes);
      for (let v = 5.6; v < f.span; v += 5.75) f.block(v, v + 0.6, rim, rim + 0.27, B - 0.34, B + 0.04, render);
    } else side(f, []);
  }
}

/**
 * 320 Judah Street, City Landmark 265: the house builder Henry Doelger's sales
 * office. The Art Deco lobby is of 1932, by Charles O. Clausen, and the
 * Streamline Moderne wing beside it, with its clock, glass brick and speed
 * lines, of 1940. Heights, widths and the plan of the front come from the
 * measured drawings of the 2013 case file, the white stucco and the red brick
 * at the foot from the photograph in the landmark report. That brick was not
 * original and may since have been replaced. The one-storey garage on the right
 * is of 1932 too; its colour is a guess, and so are the blank side and rear
 * walls. The map rounds this building's corners off; the front is square, as
 * drawn, and the portal is a little shallower. The slope is left out.
 * https://sfplanning.s3.amazonaws.com/commissions/hpcpackets/2011.0688L.pdf
 * https://sfplanning.s3.amazonaws.com/commissions/hpcpackets/2011.0913A.pdf
 */
function doelger(kit: Kit) {
  const white = stone(0xdedbd3), red = brick(0x8d4a3c), steel = metal(0xa9acab), dark = metal(0x34383a), line = metal(0x77797a), beige = stone(0xc9bfa9), door = stone(0xbdb298);
  const f = kit.fronts.find((o) => o.faces(177, 6) && o.span > 5)!, along = (p: Point) => (p[0] - f.a[0]) * f.dir[0] + (p[1] - f.a[1]) * f.dir[1];
  const west = along(kit.fronts.find((o) => o.faces(267, 6) && o.span > 20)!.a) - 0.28, east = along(kit.fronts.find((o) => o.faces(87, 6))!.a) + 0.28;
  // The drawing: from the west wall to the far side of the garage, 41.2 dots to the metre.
  const u = (e: number) => west + ((e - 255) / 772) * (east - west), z = (e: number) => (485 - e) / 41.2;
  const back = -5.6, third = 0.25, wing = 1.2, lobby = 1.5, foot = -1.3, rim = kit.deck + 0.1, roof = kit.deck - 0.03, home = -0.8, gravel = metal(0xa4a8ae), l = u(569), r = u(898);
  blind(kit, kit.fronts.filter((o) => o === f || o.faces(244, 8) || o.faces(199, 8)), white);
  const blocks = (a: number, b: number, lo: number, hi: number, v: number, cols: number, rows: number) => ({ u: u(a), w: u(b) - u(a), lo: z(lo), hi: z(hi), back: v, sash: { cols, rows, white: true } });

  // The third storey, set back behind the wing.
  f.wall(z(216) - 0.3, rim, third, white, [{ ...blocks(428, 513, 181, 130, third - 0.1, 10, 6) }], west, l);
  f.block(u(386), u(418), z(213), z(130), third, third + 0.05, white);
  f.rect(u(390), u(414), z(213), z(134), third + 0.06, dark);
  f.side(west, back, third, z(216) - 0.3, rim, white, -1);
  f.flat(west, l, back, third, roof, gravel);
  f.block(west, l, roof, rim + 0.13, third - 0.3, third + 0.05, white);
  f.block(west, west + 0.3, roof, rim + 0.13, back, third - 0.3, white);

  // The wing: mezzanine, clock, and the marquee with its three speed lines.
  f.wall(z(361), z(216), wing, white, [blocks(390, 560, 315, 264, wing - 0.12, 17, 5)], west, l);
  f.side(west, back, wing, foot, z(216), white, -1);
  f.flat(west, l, third, wing, z(216) - 0.2, tarred);
  f.block(west, l, z(216) - 0.2, z(216), wing - 0.25, wing, white);
  f.flat(west, l, 0, wing, z(361), white, false);
  boss(f, u(332), z(275), 0.43, wing, 0.06, dark);
  f.face(Array.from({ length: 16 }, (_, i): Point => [u(332) + Math.cos((i * Math.PI) / 8) * 0.34, z(275) + Math.sin((i * Math.PI) / 8) * 0.34]), wing + 0.13, white);
  f.bar(u(332), z(275), u(332) + 0.02, z(275) + 0.22, 0.04, wing + 0.15, wing + 0.17, white);
  f.bar(u(332), z(275), u(332) + 0.16, z(275) + 0.08, 0.04, wing + 0.15, wing + 0.17, white);
  f.block(u(265) + 0.3, l, z(361), z(346), wing, wing + 0.42, white);
  f.quad([[u(265), wing, z(361)], [u(265) + 0.3, wing + 0.42, z(361)], [u(265) + 0.3, wing + 0.42, z(346)], [u(265), wing, z(346)]], white, kit.heading([f.n[0] - f.dir[0], f.n[1] - f.dir[1]]), [[0, 0], [1, 0], [1, 1], [0, 1]]);
  for (const e of [350, 353.5, 357]) f.block(u(265) + 0.3, l, z(e) - 0.035, z(e) + 0.035, wing + 0.42, wing + 0.45, line);

  // Under it the driveway and its gate, and glass brick that curves in from the street.
  f.block(west, u(265), foot, z(361), 0.1, wing, white);
  f.rect(u(265), u(392), foot, z(361), 0.1, dark);
  const bend = (k: number, out: number): Point => [u(433) - Math.sin((k * Math.PI) / 12) * (u(433) - u(390)), 0.12 + out + Math.cos((k * Math.PI) / 12) * 0.68];
  const skin = (out: number, lo: number, hi: number, paint: typeof white) => {
    for (let k = 0; k < 6; k++) {
      const [a, b] = [bend(k + 1, out), bend(k, out)], turn = ((k + 0.5) * Math.PI) / 12;
      f.quad([[...a, lo], [...b, lo], [...b, hi], [...a, hi]], paint, kit.heading([f.n[0] * Math.cos(turn) - f.dir[0] * Math.sin(turn), f.n[1] * Math.cos(turn) - f.dir[1] * Math.sin(turn)]), [[k, lo], [k + 0.2, lo], [k + 0.2, hi], [k, hi]]);
    }
    f.rect(u(433), l, lo, hi, 0.8 + out, paint);
  };
  skin(0.12, foot, z(457), red);
  for (let k = 0; k < 6; k++) f.quad([[...bend(k + 1, 0.12), z(457)], [...bend(k, 0.12), z(457)], [...bend(k, 0), z(457)], [...bend(k + 1, 0), z(457)]], red, 7, [[0, 0], [1, 0], [1, 1], [0, 1]]);
  f.flat(u(433), l, 0.8, 0.92, z(457), red);
  skin(0, z(457), z(444), white);
  skin(0, z(377), z(361), white);
  skin(0, z(444), z(377), metal(0x7f9396));
  f.glaze(blocks(433, 569, 444, 377, 0.82, 14, 7));
  for (let row = 0; row <= 7; row++) for (let k = 0; k < 6; k++) {
    const at = z(444) + ((z(377) - z(444)) * row) / 7, a = bend(k + 1, 0.01), b = bend(k, 0.01), turn = kit.heading(f.n) + ((k + 0.5) * Math.PI) / 12;
    f.quad([[...a, at - 0.015], [...b, at - 0.015], [...b, at + 0.015], [...a, at + 0.015]], white, turn, [[0, 0], [1, 0], [1, 1], [0, 1]]);
    if (!row) f.quad([[a[0], a[1], z(444)], [a[0] + 0.03, a[1] + 0.02, z(444)], [a[0] + 0.03, a[1] + 0.02, z(377)], [a[0], a[1], z(377)]], white, turn, [[0, 0], [1, 0], [1, 1], [0, 1]]);
  }
  for (const [a, b] of [[266, 324], [327, 385]]) {
    const lo = foot + 0.7, hi = z(424), w = u(b) - u(a);
    for (const e of [lo, hi - 0.06]) f.block(u(a), u(b), e, e + 0.06, 0.5, 0.56, iron);
    for (const e of [u(a), u(b) - 0.06]) f.block(e, e + 0.06, lo, hi, 0.5, 0.56, iron);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) {
      const x = u(a) + (w * i) / 4, y = lo + ((hi - lo) * j) / 5, X = x + w / 4, Y = y + (hi - lo) / 5;
      f.face([[x, y], [x + 0.05, y], [X, Y], [X - 0.05, Y]], 0.53, iron);
      f.face([[X - 0.05, y], [X, y], [x + 0.05, Y], [x, Y]], 0.535, iron);
    }
    for (let i = 0; i < 8; i++) f.rect(u(a) + (w * (i + 0.5)) / 8 - 0.015, u(a) + (w * (i + 0.5)) / 8 + 0.015, hi, z(390), 0.53, iron);
  }

  // The lobby: a slab whose corners are planed off as it rises, the portal stepping in.
  const steps = [[632, 836, 182], [645, 823, 193], [657, 811, 202], [665, 803, 210]], deep = [lobby, 1.24, 0.98, 0.72, 0.12];
  const lean = (e: number) => ((216 - e) / 144) * 14, shoulder = z(72), crown = z(56), waist = z(216), cut = 0.34;
  const show = (a: number, b: number) => ({ u: u(a), w: u(b) - u(a), lo: z(456), hi: z(412), back: lobby - 0.4, sash: { cols: 1, rows: 1, shop: true } });
  f.wall(foot, waist, lobby, white, [show(586, 615)], l, u(632));
  f.wall(foot, waist, lobby, white, [show(853, 882)], u(836), r);
  f.face([[l, waist], [u(632), waist], [u(632), z(182)], [u(569 + lean(182)), z(182)]], lobby, white);
  f.face([[u(836), waist], [r, waist], [u(898 - lean(182)), z(182)], [u(836), z(182)]], lobby, white);
  f.face([[u(569 + lean(182)), z(182)], [u(898 - lean(182)), z(182)], [u(884), shoulder], [u(583), shoulder]], lobby, white);
  f.rect(u(643), u(825), shoulder, crown, lobby, white);
  for (const [x, top, facing] of [[l, u(583), -1], [r, u(884), 1]] as [number, number, 1 | -1][]) {
    const out = kit.heading([f.dir[0] * facing, f.dir[1] * facing]), skew = kit.heading([f.n[0] + f.dir[0] * facing, f.n[1] + f.dir[1] * facing]);
    f.side(x, back, lobby, foot, waist, white, facing);
    f.side(x, back, home, waist, roof, white, facing);
    f.quad([[x, home, waist], [x, lobby, waist], [x, lobby - cut, shoulder], [x, home, shoulder]], white, out, [[home, waist], [lobby, waist], [lobby - cut, shoulder], [home, shoulder]]);
    f.quad([[x, lobby, waist], [top, lobby, shoulder], [x, lobby - cut, shoulder], [x, lobby, waist]], white, skew, [[0, waist], [0.3, shoulder], [0, shoulder], [0, waist]]);
    // Its side parapets, cut short of what stands on the map's roof.
    f.side(x - facing * 0.3, home, lobby - 0.4, roof, shoulder, white, facing === 1 ? -1 : 1);
    f.flat(Math.min(x, x - facing * 0.3), Math.max(x, x - facing * 0.3), home, lobby - cut, shoulder, white);
    f.block(Math.min(x, x - facing * 0.3), Math.max(x, x - facing * 0.3), roof, shoulder, home - 0.05, home, white);
  }
  const behind = kit.heading([-f.n[0], -f.n[1]]), inner = lobby - 0.4;
  for (const [a, b, lo, hi] of [[l, r, roof, shoulder], [u(643), u(825), shoulder, crown]]) f.quad([[a, inner, lo], [b, inner, lo], [b, inner, hi], [a, inner, hi]], white, behind, [[a, lo], [b, lo], [b, hi], [a, hi]]);
  f.flat(u(583), u(643), inner, lobby, shoulder, white);
  f.flat(u(825), u(884), inner, lobby, shoulder, white);
  f.flat(u(643), u(825), inner, lobby, crown, white);
  f.side(u(643), inner, lobby, shoulder, crown, white, -1);
  f.side(u(825), inner, lobby, shoulder, crown, white, 1);
  f.flat(l, r, back, inner, roof, gravel);
  steps.forEach(([a, b, top], k) => {
    f.side(u(a), deep[k + 1], deep[k], foot, z(top), white, 1);
    f.side(u(b), deep[k + 1], deep[k], foot, z(top), white, -1);
    f.flat(u(a), u(b), deep[k + 1], deep[k], z(top), white, false);
    const next = steps[k + 1];
    if (!next) return;
    f.rect(u(a), u(next[0]), foot, z(top), deep[k + 1], white);
    f.rect(u(next[1]), u(b), foot, z(top), deep[k + 1], white);
    f.rect(u(next[0]), u(next[1]), z(next[2]), z(top), deep[k + 1], white);
  });
  // The foot, in brick.
  f.block(l, u(632), foot, z(457), lobby, lobby + 0.05, red);
  f.block(u(836), r, foot, z(457), lobby, lobby + 0.05, red);
  for (const [a, b] of [[586, 615], [853, 882]]) for (const [p, q, lo, hi] of [[a - 2, b + 2, 458, 455], [a - 2, b + 2, 413, 410], [a - 2, a + 1, 456, 412], [b - 1, b + 2, 456, 412]]) f.block(u(p), u(q), z(lo), z(hi), lobby, lobby + 0.07, steel);

  // The great window, the hood with the number, the doors with their half circles.
  const pane = deep[4], mid = u(734);
  f.wall(foot, z(210), pane, white, [{ u: u(668), w: u(800) - u(668), lo: z(485), hi: z(212), back: pane - 0.02, fill: dark }], u(665), u(803));
  f.glaze({ u: u(668), w: u(800) - u(668), lo: z(388), hi: z(212), back: pane + 0.01, sash: { cols: 1, rows: 1, shop: true } });
  for (const [a, b, lo, hi] of [[668, 800, 238, 235], [668, 800, 265, 263], [684, 686, 264, 212], [782, 784, 264, 212], [700, 702, 388, 236], [767, 769, 388, 236], [668, 670, 388, 212], [798, 800, 388, 212], [668, 800, 214, 211]]) f.block(u(a), u(b), z(lo), z(hi), pane, pane + 0.09, steel);
  f.block(u(665), u(803), z(397), z(387), pane, pane + 0.62, steel);
  const size = 0.26, wide = letters(f, "320", 0, 0, size, 0, dark, false);
  letters(f, "320", mid - wide / 2, z(387) + 0.02, size, pane + 0.55, dark);
  for (const [a, b] of [[668, 695], [773, 800]]) f.glaze(blocks(a, b, 485, 397, pane + 0.02, 3, 10));
  f.block(u(696), u(772), 0, z(397), pane, pane + 0.06, steel);
  f.block(mid - 0.012, mid + 0.012, 0, z(397), pane + 0.06, pane + 0.07, dark);
  for (const s of [-1, 1]) {
    const arc = Array.from({ length: 9 }, (_, i): Point => [mid + s * (0.1 + Math.sin((i * Math.PI) / 8) * 0.52), z(427) - s * Math.cos((i * Math.PI) / 8) * 0.6]);
    f.face(arc, pane + 0.075, dark);
    f.block(mid + s * 0.06 - 0.012, mid + s * 0.06 + 0.012, z(470), z(440), pane + 0.06, pane + 0.13, dark);
  }

  // The garage of the same year, its opening stepped like the portal.
  const low = z(344), gate = [[905, 370, 0.98], [909, 374, 0.84], [913, 378, 0.7]];
  f.rect(r, u(905), foot, low, 1.1, beige);
  f.rect(u(1022), east, foot, low, 1.1, beige);
  f.rect(u(905), u(1022), z(370), low, 1.1, beige);
  f.side(east, back, 1.1, foot, low, beige, 1);
  f.flat(r, east, back, 1.1, low, tarred);
  f.block(r, east, low, low + 0.12, 0.85, 1.14, beige);
  gate.forEach(([a, top, v], k) => {
    const b = 1927 - a, from = k ? gate[k - 1][2] : 1.1, next = gate[k + 1];
    f.side(u(a), v, from, foot, z(top), beige, 1);
    f.side(u(b), v, from, foot, z(top), beige, -1);
    f.flat(u(a), u(b), v, from, z(top), beige, false);
    if (!next) return f.rect(u(a), u(b), foot, z(top), v, door);
    f.rect(u(a), u(next[0]), foot, z(top), v, beige);
    f.rect(u(1927 - next[0]), u(b), foot, z(top), v, beige);
    f.rect(u(next[0]), u(1927 - next[0]), z(next[1]), z(top), v, beige);
  });
  for (let k = 0; k < 5; k++) for (const [a, b] of [[919, 960], [967, 1008]]) {
    f.block(u(a), u(b), z(475 - k * 19), z(464 - k * 19), 0.7, 0.72, iron);
    f.rect(u(a) + 0.05, u(b) - 0.05, z(475 - k * 19) + 0.05, z(464 - k * 19) - 0.05, 0.73, door);
  }
}

export const offices: Record<string, Design> = {
  "b-1088-sansome-st": { floors: 4, build: bemis },
  "b-207-powell-st": { floors: 8, build: mooser },
  "b-660-3rd-st": { floors: 4, build: farnsworth },
  "b-400-alabama-st": { floors: 2, build: alabama },
  "b-631-howard-st": { floors: 4, build: volker },
  "b-320-judah-st": { floors: 2, build: doelger },
};
