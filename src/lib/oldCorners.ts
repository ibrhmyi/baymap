import type { Point } from "./catalog";
import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit, Paint } from "./oldFronts";
import { column, letters, levels, metal, stone, tarred } from "./oldPaint";

/** More company buildings whose street fronts are measured in the city's case files. */

/**
 * 200 California Street, on the corner of Front Street: Postmodern, 1989,
 * limestone over red sandstone, with a bay window that swells round the
 * corner between round columns. The city's 2013 case file has photographs and
 * measured elevations of both streets, as it stood and as approved. The latter
 * are drawn here: the clock tower over the corner taken down, for which a
 * permit followed in 2014, and both stones coated in two beiges sampled from
 * the file. That the work was finished as drawn is a guess, and the hedge and
 * trees along the roof are left out. The two walls towards the neighbours are
 * plain for want of a drawing.
 * https://sfplanning.s3.amazonaws.com/commissions/hpcpackets/2013.0726H.pdf
 * https://socketsite.com/archives/2013/12/a_plan_to_cut_the_clock_tower_from_atop_200_california.html
 */
function bow(kit: Kit) {
  const light = stone(0xe0dccf), beige = stone(0xafa893), groove = stone(0x958e7b), bronze = metal(0x5d4f40), deep = stone(0xc9c4b5);
  const california = kit.fronts.find((f) => f.faces(172, 8) && f.span > 10)!, front = kit.fronts.find((f) => f.faces(80, 8) && f.span > 20)!;
  // Dots of the elevations, 37.3 to the metre, from the pavement up to the parapet.
  const rim = kit.deck + 0.25, s = rim / (1496 - 621), h = levels(kit, [1496, 1368, 1229, 1087, 945, 803, 652].map((e) => (1496 - e) * s)), z = (e: number) => h((1496 - e) * s);
  const V = 0.26, P = 0.36, back = 0.06, rows: Point[] = [[1212, 1127], [1069, 985], [926, 842]];
  kit.square([california, front], P);
  for (const f of kit.fronts) if (f !== california && f !== front) {
    f.wall(-1.3, rim, V, light);
    f.parapet(V, kit.top, rim, 0.3, light, tarred);
  }

  for (const f of [california, front]) {
    // California Street runs up to the corner on its right, Front Street from the one on its left.
    const south = f === california, x = (e: number) => (south ? (e - 78) / 508 : (e - 932) / 1134) * f.span, m = f.span / (south ? 508 : 1134);
    const flip = (e: number) => (south ? e : 586 + 932 - e), [left, right] = f.ends(V);
    // The bay: from the return beside its column to the corner.
    const span = (a: number, b: number): Point => [x(Math.min(flip(a), flip(b))), x(Math.max(flip(a), flip(b)))];
    const [bay0, bay1] = span(401, 586), [open0, open1] = span(446, 556), side = span(401, 417);
    const from = south ? left : bay1, to = south ? bay0 : right;
    const bays = south ? [173, 315] : [1202, 1344.5, 1487, 1629, 1772, 1914];
    const hole = (c: number, half: number, lo: number, hi: number, cols: number, lights: number, shop = false) => ({ u: x(c - half), w: 2 * half * m, lo: z(lo), hi: z(hi), back, sash: { cols, rows: lights, shop } });
    const small = (lo: number, hi: number) => (south ? [] : [hole(2015.5, 16, lo, hi, 1, 1)]);

    // Sandstone to the third floor.
    const door = south ? { u: x(131), w: 85 * m, lo: 0, hi: z(1284), back } : { u: x(1999), w: 33 * m, lo: 0, hi: z(1417), back, fill: bronze };
    f.wall(-1.3, z(1284), V, beige, [door, ...bays.slice(south ? 1 : 0).map((c) => ({ ...hole(c, 42, 1482, 1284, 1, 1, true), sash: undefined }))], from, to);
    f.rect(from, to, z(1284), z(1240), V, beige);
    bays.forEach((c, i) => {
      const entry = south && !i, a = x(c - 42), b = x(c + 42);
      f.glaze({ ...hole(c, 42, entry ? 1397 : 1368, 1284, entry ? 2 : 1, entry ? 2 : 1, true) });
      if (entry) f.glaze(hole(c, 36, 1496, 1412, 2, 1, true));
      else f.glaze(hole(c, 42, 1482, 1398, 1, 1, true));
      f.block(a, b, z(entry ? 1412 : 1398), z(entry ? 1397 : 1368), back, back + 0.1, i > 3 ? groove : bronze);
      f.block(a - 0.08, b + 0.08, z(1284), z(1269), V, V + 0.05, beige);
    });
    // Courses of the base between the openings, and its lanterns.
    const gaps: Point[] = south ? [[84, 131], [216, 273], [359, 398]] : [[1120, 1159], ...bays.slice(1).map((c, i): Point => [bays[i] + 43, c - 43]), [1957, 1998], [2033, 2064]];
    for (const [a, b] of gaps) for (let e = 1298; e < 1480; e += 28.4) f.rect(x(a), x(b), z(e + 1), z(e - 1), V + 0.006, groove);
    for (const e of south ? [244, 379] : [1138, 1273, 1415, 1557, 1700, 1842]) f.block(x(e) - 0.2, x(e) + 0.2, z(1334), z(1318), V, V + 0.22, bronze);
    f.block(from, to, z(1240), z(1226), V, V + 0.16, beige);

    // Limestone above: windows in slightly sunk panels, smaller in the top storey.
    const tops = [z(1229), z(1087), z(945), z(803)];
    rows.forEach(([lo, hi], k) => f.wall(k ? tops[k] : z(1226), tops[k + 1], V, light, [...bays.map((c) => hole(c, 42, lo, hi, 2, 2)), ...small(lo - 26, hi + 26)], from, to));
    f.wall(tops[3], z(685), V, light, [...bays.map((c) => hole(c, 28, 770, 714, 1, 1)), ...small(758, 726)], from, to);
    for (const c of bays) {
      for (const [a, b, lo, hi] of [[c - 42, c - 29, 785, 700], [c + 29, c + 42, 785, 700], [c - 29, c + 29, 785, 771], [c - 29, c + 29, 713, 700]]) f.rect(x(a), x(b), z(lo), z(hi), V + 0.006, deep);
      for (const [lo] of rows) f.block(x(c - 42), x(c + 42), z(lo + 14), z(lo), V, V + 0.06, light);
    }

    // The bay itself: four storeys of bowed glass between bowed bands of stone.
    const mid = (bay0 + bay1) / 2, half = (bay1 - bay0) / 2, steps = 8;
    const swell = (u: number, out: number): Point => [u, V + out + 0.46 * Math.max(0, 1 - ((u - mid) / half) ** 2)];
    const curve = (a: number, b: number, out: number, each: (g: Front, i: number) => void, n = steps) => {
      for (let i = 0; i < n; i++) each(f.facet(swell(a + ((b - a) * i) / n, out), swell(a + ((b - a) * (i + 1)) / n, out)), i);
    };
    const band = (lo: number, hi: number, out: number, paint: typeof light, deeper = 1) => curve(bay0, bay1, out, (g) => g.block(0, g.span, lo, hi, -deeper, 0, paint));
    f.rect(bay0, bay1, -1.3, 0.02, 0.03, groove);
    band(z(1269), z(1240), 0, beige);
    band(z(1240), z(1226), 0.12, beige);
    for (const [lo, hi] of [[1114, 1085], [971, 942], [828, 799]]) band(z(lo), z(hi), 0, light);
    band(z(685), z(657), 0, beige);
    for (const [lo, hi] of [[1226, 1114], [1085, 971], [942, 828], [799, 685]]) {
      const seed = Math.floor(kit.random() * 256);
      curve(open0, open1, -0.34, (g) => {
        g.glaze({ u: 0, w: g.span, lo: z(lo), hi: z(hi), back: 0, sash: { cols: 1, rows: 4, seed } });
        g.block(-0.03, 0.03, z(lo), z(hi), -0.05, 0.05, bronze);
        for (let k = 1; k < 4; k++) g.rect(0, g.span, z(lo + ((hi - lo) * k) / 4) - 0.025, z(lo + ((hi - lo) * k) / 4) + 0.025, 0.04, bronze);
      }, 4);
      f.glaze({ u: side[0] + 0.02, w: side[1] - side[0] - 0.02, lo: z(lo), hi: z(hi), back: 0.05, sash: { cols: 1, rows: 4, seed } });
    }
    // Below it the glass is flat; the way in is on California Street.
    for (const [lo, hi, cols] of [[south ? 1496 : 1482, 1398, 2], [1368, 1284, south ? 1 : 2]]) f.glaze({ u: open0, w: open1 - open0, lo: z(lo), hi: z(hi), back: 0.06, sash: { cols, rows: 1, shop: true } });
    f.block(open0, open1, z(1398), z(1368), 0.05, 0.16, bronze);
    f.rect(open0, open1, z(1284), z(1255), 0.06, beige);
    f.glaze({ u: side[0], w: side[1] - side[0], lo: z(1453), hi: z(1269), back: 0.05, sash: { cols: 1, rows: 3, shop: true } });
    const stem = span(430, 431)[0], [end0, end1] = span(556, 586);
    f.rect(end0, end1, 0, z(685), 0.1, beige);
    column(f, stem, 0.36, -1.3, z(685), 0.16, beige);

    // The cornice: carved panels, a plain face and a lip, carried round the bay.
    f.rect(from, to, z(685), z(621), V, beige);
    f.block(from, to, z(657), z(633), V, V + 0.1, beige);
    f.block(from, to, z(633), rim, V - 0.36, V + 0.2, beige);
    f.quad([[from, V - 0.36, kit.top], [to, V - 0.36, kit.top], [to, V - 0.36, rim], [from, V - 0.36, rim]], beige, kit.heading([-f.n[0], -f.n[1]]), [[0, 0], [1, 0], [1, 1], [0, 1]]);
    for (const c of bays) f.carved(x(c - 56), x(c + 56), z(679), z(663), V + 0.02, 0xc3bca8);
    if (!south) f.carved(x(1999), x(2032), z(679), z(663), V + 0.02, 0xc3bca8);
    curve(bay0, bay1, 0.02, (g) => g.carved(0, g.span, z(679), z(663), 0, 0xc3bca8));
    for (const [lo, hi, out] of [[657, 645, 0.1], [645, 633, 0.2], [633, 621, 0.34]]) band(z(lo), hi === 621 ? rim : z(hi), out, beige);
  }

  // One column on the corner itself, thicker, the whole height.
  const r = 0.48, facets = 12, at = (i: number): Point => [california.span - 0.06 + Math.cos((i * Math.PI * 2) / facets) * r, -0.06 + Math.sin((i * Math.PI * 2) / facets) * r];
  for (let i = 0; i < facets; i++) {
    const g = california.facet(at(i + 1), at(i));
    g.rect(0, g.span, -1.3, rim, 0, beige);
  }
  california.quad([[california.span - 0.5, 0.42, rim], [california.span + 0.42, 0.42, rim], [california.span + 0.42, -0.5, rim], [california.span - 0.5, -0.5, rim]], beige, 7, [[0, 0], [1, 0], [1, 1], [0, 1]]);
}

/**
 * 274 Brannan Street, the Hawley Terminal: a warehouse of reinforced concrete
 * finished in 1924, designed by the engineers Ellison & Russell for M. J.
 * Hawley. The city's 2016 case file has photographs and measured elevations of
 * the Brannan Street front and the east side: seven bays of steel sash, two
 * moulded courses, a parapet with two low gables and a raised middle, white
 * paint. The openings of the ground floor follow the photograph. Guesses: the
 * other two walls, which are plain, and the cream of the ground floor. The
 * billboard tower on the roof is left out.
 * https://sfplanning.s3.amazonaws.com/commissions/hpcpackets/2016-003416COA.pdf
 */
function hawley(kit: Kit) {
  const white = stone(0xdcd9d0), trim = stone(0xcbc7bc), cream = stone(0xcfc9b8), dark = metal(0x3f4549), leaf = stone(0x6d7452), door = metal(0xb9b6aa);
  // Dots of the elevation, 12.4 to the metre.
  const s = kit.top / 278 * 1.02, h = levels(kit, [883, 813, 771, 729.5, 688, 646, 605].map((e) => (883 - e) * s)), z = (e: number) => h((883 - e) * s);
  const f = kit.fronts.find((o) => o.faces(135, 8))!, east = kit.fronts.find((o) => o.faces(46, 8))!, V = 0.3, W = 0.28, rim = kit.deck + 0.1;
  kit.square([f], V);
  for (const o of kit.fronts) if (o !== f && o !== east) {
    o.wall(-1.3, rim, W, white);
    o.parapet(W, kit.top, rim, 0.3, white, tarred);
  }

  const u = (e: number) => ((e - 270) / 485) * f.span, [left, right] = f.ends(V), back = 0.04;
  const bays: Point[] = [[283, 339], [348, 406], [415, 473], [482, 541], [550, 607], [617, 674], [684, 740]];
  const rows: Point[] = [[805, 776], [763, 735], [722, 692], [680, 651], [639, 608]], floors = [813, 771, 729.5, 688, 646, 600];
  rows.forEach(([lo, hi], k) => {
    f.wall(z(floors[k]), z(floors[k + 1]), V, white, bays.map(([a, b]) => ({ u: u(a), w: u(b) - u(a), lo: z(lo), hi: z(hi), back, sash: { cols: 5, rows: 4 } })));
    for (const [a, b] of bays) f.block(u(a) - 0.08, u(b) + 0.08, z(lo) - 0.12, z(lo), V, V + 0.09, white);
  });
  // The ground floor: planted recesses, two service doors, the way into the garage.
  f.wall(-1.3, z(813), V, cream, bays.map(([a, b], i) => ({ u: u(a), w: u(b) - u(a), lo: i < 4 ? z(870) : i < 6 ? 0 : -0.02, hi: z(838), back, fill: i < 4 || i === 6 ? dark : door })));
  bays.forEach(([a, b], i) => {
    const [p, q] = [u(a), u(b)], w = q - p, head = z(838);
    if (i < 4) {
      f.glaze({ u: p + 0.25, w: w - 0.5, lo: z(870), hi: head - 0.2, back: back + 0.02, sash: { cols: 3, rows: 1, shop: true } });
      f.block(p + 0.1, q - 0.1, z(870), z(870) + 0.32, back + 0.04, V - 0.02, leaf);
    } else if (i < 6) {
      for (const c of [0.27, 0.73]) for (let k = 0; k < 5; k++) f.block(p + (c - 0.17) * w, p + (c + 0.17) * w, head - 0.4 - k * 0.13, head - 0.33 - k * 0.13, back, back + 0.06, dark);
      f.rect(p, q, head - 1.24, head - 1.18, back + 0.01, dark);
      f.rect(p + w / 2 - 0.02, p + w / 2 + 0.02, 0, head - 1.2, back + 0.01, dark);
      for (const e of [p + 0.3, q - 0.36]) f.rect(e, e + 0.04, 0, head - 1.2, back + 0.01, dark);
    }
    // Joints that run up from the piers.
    for (const e of [p - 0.12, q + 0.12]) f.rect(e - 0.02, e + 0.02, -1.3, z(819), V + 0.006, dark);
  });
  f.rect(left, right, z(838), z(838) + 0.04, V + 0.006, trim);
  for (const [lo, hi, out] of [[820, 817, 0.14], [817, 813, 0.32], [813, 811, 0.24]]) f.band(z(lo), z(hi), V, V + out, trim);
  for (const [lo, hi, out] of [[601, 598, 0.12], [598, 594, 0.26]]) f.band(z(lo), z(hi), V, V + out, trim);

  // The parapet, its outline as measured.
  const line: Point[] = [[300, 574], [343, 563], [388, 574.5], [418, 577], [418, 580], [474, 580], [474, 553], [512, 545], [549, 553], [549, 581], [604, 581], [604, 577], [636, 574.5], [677, 563], [720, 574]];
  f.gable([[left, z(575)], ...line.map(([a, b]): Point => [u(a), z(b)]), [right, z(575)]], z(600), V, 0.35, white, trim);

  // The east side, its windows walled up behind the glass when the neighbour rose.
  const b = (e: number) => ((e - 306) / 619) * east.span, y = (e: number) => h((472 - e) * s);
  const five = [479, 547, 615.5, 683.5, 751.5], opening = (lo: number, hi: number, half: number, cols: number) => five.map((c) => ({ u: b(c - half), w: b(c + half) - b(c - half), lo: y(lo), hi: y(hi), back: 0.1, sash: { cols, rows: 2 } }));
  const strip = (lo: number, hi: number, holes: Parameters<Front["wall"]>[4]) => east.wall(lo, hi, W, white, holes);
  strip(-1.3, y(402), opening(427, 405, 26, 4));
  strip(y(402), y(360), opening(386, 371, 15, 2));
  strip(y(360), y(318), opening(344, 330, 15, 2));
  strip(y(318), y(276), opening(302, 288, 15, 2));
  strip(y(276), y(235), opening(268, 239, 26, 4));
  strip(y(235), rim, [{ u: b(318), w: b(355) - b(318), lo: y(217), hi: y(203), back: 0.1, sash: { cols: 2, rows: 1 } }, ...opening(227, 197, 26, 4)]);
  east.parapet(W, kit.top, rim, 0.3, white, tarred);
}

/**
 * 875 Howard Street: six storeys of painted concrete, grey to the street and
 * lighter on the sides, with windows in threes and the number hung off the
 * front in red. The city's 2016 case file for the block has measured
 * elevations of Howard and Tehama Streets and of the side towards 5th Street,
 * and a photograph from that corner. Guesses: the colour of the Tehama side,
 * which the photograph does not show, the plain walls to the east, and that
 * the sign still hangs. The stair tower on the roof is left out.
 * https://sfplanning.s3.amazonaws.com/commissions/cpcpackets/2015-009141CUAOFAVAR.pdf
 */
function howard(kit: Kit) {
  const dark = stone(0x565b5e), green = stone(0x5c625f), light = stone(0xb7b2a6), line = metal(0x2f3436), red = metal(0xb3262b), panel = stone(0x4b5053);
  const street = kit.fronts.find((f) => f.faces(315, 8) && f.span > 40)!, side = kit.fronts.find((f) => f.faces(226, 8))!, alley = kit.fronts.find((f) => f.faces(135, 8) && f.span > 50)!;
  // Feet above the ground floor; the tall storey at the foot takes two of the map's floors.
  const V = 0.28, back = 0.06, rim = kit.deck + 0.1, h = levels(kit, [0, 8.75, 17.5, 29.75, 43.75, 57.75, 71.75, 89.5].map((e) => (e / 89.5) * kit.top)), z = (feet: number) => h((feet / 89.5) * kit.top);
  const rows: Point[] = [[20.5, 25.2], [32.9, 40], [47.2, 54.3], [61.4, 68.5], [75.6, 82.8]], floors = [17.5, 29.75, 43.75, 57.75, 71.75, 89.5];
  kit.square([street, side, alley], V);
  for (const f of kit.fronts) if (f !== street && f !== side && f !== alley) f.wall(-1.3, rim, V, light);
  for (const f of kit.fronts) f.parapet(V, kit.top, rim, 0.3, f === street ? dark : light, line);

  /** Windows in threes round the given centres, `half` to either side. */
  const upper = (f: Front, x: (e: number) => number, centres: number[], half: number, paint: typeof dark, from: number, to: number) => rows.forEach(([lo, hi], k) => {
    const inside = centres.filter((c) => x(c) > from && x(c) < to), top = k === 4 ? rim : z(floors[k + 1]);
    f.wall(z(floors[k]), top, V, paint, inside.map((c) => ({ u: x(c - half), w: x(c + half) - x(c - half), lo: z(lo), hi: z(hi), back, sash: { cols: 3, rows: 1, white: true } })), from, to);
  });
  const shop = (f: Front, u0: number, u1: number, lo: number, hi: number, bar: number) => {
    f.glaze({ u: u0, w: u1 - u0, lo, hi, back, sash: { cols: 3, rows: 1, shop: true } });
    f.block(u0, u1, bar - 0.08, bar + 0.08, back, back + 0.08, line);
  };
  const doors = (f: Front, u0: number, u1: number, hi: number) => [u0, (u0 + u1) / 2 - 0.03, u1 - 0.06].forEach((u) => f.block(u, u + 0.06, 0, hi, back + 0.02, back + 0.12, line));

  // Howard Street, in dots of the drawing; the paint changes tone beside the sign.
  const x = (e: number) => ((e - 441) / 1103) * street.span, [left, right] = street.ends(V), seam = x(1185);
  const centres = [522, 663, 775, 896.5, 1008.5, 1242, 1367.5, 1480];
  upper(street, x, centres, 47, dark, left, seam);
  upper(street, x, centres, 47, green, seam, right);
  const bays = [522, 663, 775, 896.5, 1008.5, 1130, 1242, 1367.5, 1480], head = z(13), openings = bays.map((c) => ({ u: x(c - 47), w: x(c + 47) - x(c - 47), lo: 0, hi: head, back }));
  street.wall(-1.3, z(17.5), V, dark, openings.slice(0, 6), left, seam);
  street.wall(-1.3, z(17.5), V, green, openings.slice(6), seam, right);
  bays.forEach((c, i) => {
    const [u0, u1] = [x(c - 47), x(c + 47)];
    if (i > 2 && i < 7) {
      const half = i === 4 ? 16.5 : 16;
      street.wall(0, head, back, panel, [{ u: x(c - half), w: x(c + half) - x(c - half), lo: i === 4 ? 0 : z(1.2), hi: z(6.3), back: 0.02, ...(i === 4 ? { fill: line } : { sash: { cols: 1, rows: 1, white: true } }) }], u0, u1);
    } else {
      shop(street, u0, u1, 0, head, z(7.2));
      if (!i || i === 8) doors(street, x(c - 19), x(c + 19), z(7.2));
    }
  });
  street.block(x(1320), x(1527), z(13), z(14.8), V, V + 0.3, line);
  street.block(x(475), x(569), z(7.9), z(8.4), V, V + 1.2, line);
  street.band(z(16.8), z(17.7), V, V + 0.07, dark);

  // The number, each figure standing out from the wall on two brackets.
  const at = x(1125), blade = (points: Point[], lo: number, closed = false) => {
    const all = points.map(([a, b]): Point => [V + 0.75 + a * 1.55, lo + b * 2.8]);
    for (let i = 0; i < all.length - (closed ? 0 : 1); i++) {
      const [p, q] = [all[i], all[(i + 1) % all.length]], long = Math.hypot(q[0] - p[0], q[1] - p[1]), n: Point = [(-(q[1] - p[1]) / long) * 0.17, ((q[0] - p[0]) / long) * 0.17], t: Point = [((q[0] - p[0]) / long) * 0.07, ((q[1] - p[1]) / long) * 0.07];
      const ring: Point[] = [[p[0] - t[0] + n[0], p[1] - t[1] + n[1]], [q[0] + t[0] + n[0], q[1] + t[1] + n[1]], [q[0] + t[0] - n[0], q[1] + t[1] - n[1]], [p[0] - t[0] - n[0], p[1] - t[1] - n[1]]];
      const uv: [Point, Point, Point, Point] = [[0, 0], [long, 0], [long, 0.3], [0, 0.3]];
      for (const s of [-1, 1]) {
        const [a, b, c, d] = ring.map(([v, w]): [number, number, number] => [at + s * 0.08, v, w]);
        street.quad([a, b, c, d], red, kit.heading([street.dir[0] * s, street.dir[1] * s]), uv);
      }
      for (const [a, b] of [[ring[0], ring[1]], [ring[2], ring[3]]]) street.quad([[at - 0.08, a[0], a[1]], [at + 0.08, a[0], a[1]], [at + 0.08, b[0], b[1]], [at - 0.08, b[0], b[1]]], red, 7, uv);
    }
  };
  const round = (cz: number, rz: number, from = 0, to = 10, r = 0.5): Point[] => Array.from({ length: to - from + 1 }, (_, i) => [0.5 + Math.sin(((from + i) * Math.PI) / 5) * r, cz + Math.cos(((from + i) * Math.PI) / 5) * rz]);
  const [five, seven, eight] = [[39.2, 48.5], [53.4, 62.7], [67.6, 76.9]].map(([lo, hi]) => (z(lo) + z(hi)) / 2 - 1.4);
  blade(round(0.76, 0.24, 0, 9, 0.42), eight, true);
  blade(round(0.27, 0.27, 0, 9), eight, true);
  blade([[0, 1], [1, 1], [0.35, 0]], seven);
  blade([[0.92, 1], [0.12, 1], [0.05, 0.56]], five);
  blade([[0.05, 0.56], ...round(0.31, 0.31, 0, 8)], five);
  for (const lo of [five, seven, eight]) for (const k of [0.25, 0.8]) street.block(at - 0.03, at + 0.03, lo + 2.8 * k - 0.03, lo + 2.8 * k + 0.03, V, V + 0.8, line);

  // The side over the lower neighbour on 5th Street.
  const w = (e: number) => ((e - 556) / 980) * side.span, [near, far] = side.ends(V);
  side.wall(-1.3, z(43.75), V, light);
  for (const k of [2, 3, 4]) side.wall(z(floors[k]), k === 4 ? rim : z(floors[k + 1]), V, light, [611, 707, 803, 899, 995, 1091, 1188, 1284, 1379, 1476].slice(k === 2 ? 4 : 0, k === 2 ? 8 : 10).map((c) => ({ u: w(c - 35), w: w(c + 35) - w(c - 35), lo: z(rows[k][0]), hi: z(rows[k][1]), back, sash: { cols: 3, rows: 1, white: true } })), near, far);

  // Tehama Street.
  const y = (e: number) => ((e - 1070) / 976) * alley.span, [a0, a1] = alley.ends(V);
  upper(alley, y, [1115, 1192.5, 1270, 1346.5, 1517.5, 1594.5, 1672, 1749.5, 1827], 32, light, a0, a1);
  const hole = (e0: number, e1: number, lo: number, hi: number, fill?: typeof line) => ({ u: y(e0), w: y(e1) - y(e0), lo: z(lo), hi: z(hi), back, ...(fill ? { fill } : {}) });
  alley.wall(-1.3, z(17.5), V, light, [hole(1084, 1149, 0, 12.5), { ...hole(1162, 1183, 8, 12.5), sash: { cols: 1, rows: 1, white: true } }, hole(1484, 1550, 0, 12.5), hole(1562, 1627, 0, 12.5), hole(1640, 1704, 0, 12.5), hole(1735, 1762, 0, 7.4, line)]);
  shop(alley, y(1084), y(1149), 0, z(8), z(7.6));
  doors(alley, y(1097), y(1140), z(7.6));
  for (let k = 0; k < 6; k++) alley.block(y(1084), y(1149), z(8 + k * 0.75), z(8.5 + k * 0.75), back, back + 0.1, line);
  alley.wall(0, z(12.5), back, light, [{ u: y(1506), w: y(1529) - y(1506), lo: z(1.2), hi: z(6.3), back: 0.02, sash: { cols: 1, rows: 1, white: true } }], y(1484), y(1550));
  for (const e of [1562, 1640]) shop(alley, y(e), y(e + 64.5), 0, z(12.5), z(6.4));
  alley.band(z(16.6), z(17.5), V, V + 0.07, light);
}

/**
 * 360 Spear Street, on the corner of Harrison Street: five storeys of white
 * painted concrete on a grey base, the corner bay raised one storey more. The
 * city's 2015 case file has the architects' photographs from eight sides and
 * their floor plans, which give the thirteen bays of Spear Street, the six of
 * Harrison Street and what stands behind each opening of the ground floor.
 * Heights are judged from the photographs. Guesses: the walls towards Main
 * Street and the tower at 301 Main, plain here. The blue sign panels at the
 * corner, the slope of Harrison Street and the plant on the roof are left out.
 * https://sfplanning.s3.amazonaws.com/commissions/cpcpackets/2013.1511OFA.pdf
 */
function digital(kit: Kit) {
  const white = stone(0xd8d6ce), grey = stone(0x6a6c6e), plinth = stone(0x77797a), panel = metal(0xa9b2ba), line = metal(0xb9bcbd), slat = metal(0x7d8385), dark = metal(0x3b4043);
  const spear = kit.fronts.find((f) => f.faces(45, 8) && f.span > 60)!, harrison = kit.fronts.find((f) => f.faces(135, 8) && f.span > 20)!, corner = kit.fronts.find((f) => f.faces(135, 8) && f.span < 12)!;
  const V = 0.28, back = 0.08, base = 5.6, first = 5.9, storey = (kit.top - first) / 4, rim = kit.deck + 0.1, crown = rim + 3.1;
  // The tall ground floor takes two of the map's floors.
  const h = levels(kit, [0, first / 2, ...[0, 1, 2, 3, 4].map((k) => first + k * storey)]);
  kit.square([spear, harrison, corner], V);
  for (const f of kit.fronts) if (f !== spear && f !== harrison && f !== corner) f.wall(-1.3, rim, V, white);
  for (const f of kit.fronts) if (f !== corner) f.parapet(V, kit.top, rim, 0.3, white, line);

  const tower = 6.8;
  /** The four storeys between two points: a wide window or a pair of narrow ones to a bay. */
  const storeys = (f: Front, bays: { at: number; w: number; wide?: boolean }[], from: number, to: number) => {
    for (let k = 0; k < 4; k++) {
      const z = (part: number) => h(first + (k + part) * storey), top = k < 3 ? z(1) : rim;
      const narrow = bays.filter((b) => !b.wide).flatMap(({ at, w }) => [0.34, 0.66].map((c) => ({ u: at + c * w - 0.5, w: 1, lo: z(0.27), hi: z(0.8), back, sash: { cols: 1, rows: 2, white: true } })));
      const wide = bays.filter((b) => b.wide).map(({ at, w }) => ({ u: at + 0.1 * w, w: 0.8 * w, lo: z(0.005), hi: z(0.8), back }));
      f.wall(k ? z(0) : h(base), top, V, white, [...narrow, ...wide], from, to);
      for (const o of wide) {
        f.glaze({ ...o, lo: z(0.29), sash: { cols: 3, rows: 1, white: true } });
        f.rect(o.u, o.u + o.w, o.lo, z(0.29), back, panel);
        for (const t of [1 / 3, 2 / 3]) f.rect(o.u + o.w * t - 0.025, o.u + o.w * t + 0.025, o.lo, z(0.29), back + 0.01, line);
      }
    }
  };
  const louvre = (f: Front, u0: number, u1: number, lo: number, hi: number) => {
    f.rect(u0, u1, lo, hi, back, dark);
    const n = Math.round((hi - lo) / 0.26);
    for (let i = 0; i < n; i++) f.block(u0, u1, lo + ((i + 0.2) * (hi - lo)) / n, lo + ((i + 0.75) * (hi - lo)) / n, back, back + 0.07, slat);
    for (const u of [u0, (u0 + u1) / 2 - 0.04, u1 - 0.08]) f.block(u, u + 0.08, lo, hi, back, back + 0.09, line);
  };
  /** Frosted glass over louvres, as at the corner. */
  const screen = (f: Front, u0: number, u1: number) => {
    louvre(f, u0, u1, 0.1, 1.5);
    f.rect(u0, u1, 0, 0.1, back, grey);
    f.glaze({ u: u0, w: u1 - u0, lo: 1.5, hi: h(base), back, sash: { cols: 2, rows: 2, white: true, shop: true } });
  };
  const foot = (f: Front, holes: Point[], lows: number[], from: number, to: number) => {
    f.wall(-1.3, h(base), V, grey, holes.map(([a, b], i) => ({ u: a, w: b - a, lo: lows[i], hi: h(base), back })), from, to);
    // A slightly thicker plinth between the openings.
    let u = from;
    for (const [i, [a, b]] of holes.entries()) if (!lows[i]) {
      f.block(u, a, 0, 1.55, V, V + 0.06, plinth);
      u = b;
    }
    f.block(u, to, 0, 1.55, V, V + 0.06, plinth);
  };

  // Spear Street, the raised corner on its left.
  const [left, right] = spear.ends(V), bay = (spear.span - tower) / 12, at = (i: number) => (i ? tower + (i - 1) * bay : 0);
  storeys(spear, Array.from({ length: 13 }, (_, i) => ({ at: at(i), w: i ? bay : tower, wide: i > 0 && i < 12 })), left, right);
  const doors = Array.from({ length: 13 }, (_, i): Point => (i ? [at(i) + 0.1 * bay, at(i) + 0.9 * bay] : [1.9, 5]));
  foot(spear, doors, doors.map(() => 0), left, right);
  doors.forEach(([a, b], i) => {
    const top = h(base);
    if (i < 4) screen(spear, a, b);
    else if (i === 4 || i === 5 || i === 8) {
      // Roller grilles: the garage and the loading dock.
      spear.rect(a, b, 0, top, back, dark);
      for (let k = 0; k < 16; k++) spear.rect(a, b, 0.15 + k * 0.29, 0.25 + k * 0.29, back + 0.02, slat);
      spear.block(a, b, 4.75, top, back, V - 0.02, grey);
    } else if (i === 6 || i === 7) {
      spear.glaze({ u: a, w: b - a, lo: 0, hi: top, back, sash: { cols: 4, rows: 2, white: true, shop: true } });
      for (const u of [a, a + 0.4]) spear.block(u, u + 0.1, 0, top, back, V - 0.04, line);
      if (i === 6) {
        spear.block(a - 0.4, b + 0.2, 3.1, 3.24, V, V + 2.1, metal(0x9fc3cf));
        spear.block(a - 0.4, b + 0.2, 3.02, 3.1, V + 2, V + 2.1, line);
        letters(spear, "360", (a + b) / 2 - 0.8, 3.26, 0.62, V + 2.06, line);
      }
    } else louvre(spear, a, b, 0, top);
  });

  // Harrison Street: a pair, four wide windows, then the corner.
  const [h0, h1] = harrison.ends(V), step = harrison.span / 5;
  storeys(harrison, Array.from({ length: 5 }, (_, i) => ({ at: i * step, w: step, wide: i > 0 })), h0, h1);
  const high = Array.from({ length: 5 }, (_, i): Point => [(i + 0.1) * step, (i + 0.9) * step]);
  foot(harrison, high, high.map(() => 3.3), h0, h1);
  for (const [a, b] of high) louvre(harrison, a, b, 3.3, h(base));
  const [c0, c1] = corner.ends(V);
  storeys(corner, [{ at: 0, w: corner.span }], c0, c1);
  foot(corner, [[3.2, 6.6]], [0], c0, c1);
  screen(corner, 3.2, 6.6);
  corner.block(1.4, corner.span - 0.6, h(base) - 0.02, h(base) + 0.14, V, V + 1.5, line);

  // Joints in the parapet over every pier, and the raised corner with its own pairs.
  for (let i = 1; i < 13; i++) spear.rect(at(i) - 0.03, at(i) + 0.03, rim - 0.75, rim, V + 0.01, line);
  for (let i = 1; i < 5; i++) harrison.rect(i * step - 0.03, i * step + 0.03, rim - 0.75, rim, V + 0.01, line);
  for (const [f, a, b, w] of [[spear, left, tower, tower], [corner, 0, c1, corner.span]] as const) {
    f.wall(rim, crown, V, white, [0.34, 0.66].map((c) => ({ u: c * w - 0.5, w: 1, lo: rim + 0.2, hi: rim + 2.25, back, sash: { cols: 1, rows: 2, white: true } })), a, b);
    f.block(a, b, rim - 0.08, rim + 0.02, V, V + 0.05, white);
    f.block(a, b, crown, crown + 0.12, V - 0.35, V + 0.04, line);
  }
  // Its two sides over the roof, and its own roof.
  const deep = corner.span - 0.02;
  spear.side(tower, -deep, V, rim, crown, white, 1);
  spear.quad([[tower, -deep, rim], [0, -deep, rim], [0, -deep, crown], [tower, -deep, crown]], white, kit.heading(spear.n.map((n) => -n) as Point), [[0, 0], [tower, 0], [tower, 3], [0, 3]]);
  spear.flat(0, tower, -deep, V, crown, tarred, true);
}

/**
 * 945 Market Street, opened in 2017 as a shopping centre and now offices above:
 * a glass box in a thin white edge, frosted round the borders, with an atrium of
 * escalators in a white portal at its middle. The city's 2018 case file has a
 * photograph of the whole front, two along Market Street, the plans and a
 * section with every storey's height. The map stands it 20 m tall against the
 * section's 28 to the parapet, so the storeys keep their proportions and are
 * pressed by a quarter; widths are true. Guesses: the wall on Stevenson Street,
 * plain here, and the joints of the side walls. The screened plant on the roof
 * is left out, as the companies' marks stand there.
 * https://sfplanning.s3.amazonaws.com/commissions/cpcpackets/2017-011465CUAOFA.pdf
 */
function atrium(kit: Kit) {
  const white = metal(0xdfe2e2), panel = stone(0xd3d3cf), frost = metal(0xbccdcb), pale = metal(0xccd9d7), mullion = metal(0x8fa0a3), dark = metal(0x33393c), inner = stone(0xa9a59c), rail = metal(0x7f9a9c);
  const market = kit.fronts.find((f) => f.faces(315, 10))!, S = market.span, V = 0.4, back = 0.1, rim = kit.deck + 0.28;
  // Storeys of 20, three of 16 1/3 and one of 23 feet to the parapet.
  const h = levels(kit, [0, 4.6, 8.35, 12.1, 15.85, 20.4]), slab = 0.42;
  kit.square([market], V);
  for (const f of kit.fronts) if (f !== market) {
    f.wall(-1.3, rim, 0.22, panel);
    f.parapet(0.22, kit.top, rim, 0.3, panel, white);
    const n = Math.round(f.span / 6);
    for (let i = 1; i < n; i++) f.rect((i / n) * f.span - 0.03, (i / n) * f.span + 0.03, 0, rim, 0.23, mullion);
    for (const k of [1, 2, 3, 4]) f.rect(0, f.span, h([0, 4.6, 8.35, 12.1, 15.85][k]) - 0.03, h([0, 4.6, 8.35, 12.1, 15.85][k]) + 0.03, 0.23, mullion);
  }
  const f = market, z = [0, 4.6, 8.35, 12.1, 15.85].map(h), ceiling = kit.deck - 2.1, skirt = 3.3;
  f.wall(-1.3, 0.12, V, panel);
  f.close(V, 0.12, rim, white);
  f.parapet(V, kit.top, rim, 0.35, white, white);
  // The white edge of the box.
  for (const [a, b] of [[-0.05, 0.4], [S - 0.4, S + 0.05]]) f.block(a, b, 0, kit.deck - 0.1, V - 0.3, V + 0.5, white);
  f.block(-0.05, S + 0.05, kit.deck - 0.1, rim, V - 0.3, V + 0.5, white);

  const left = 34.3, right = 52.7;
  /** Upright joints of the glass skin, every five feet or so. */
  const joints = (a: number, b: number, lo: number, hi: number, v: number) => {
    const n = Math.max(1, Math.round((b - a) / 1.5));
    for (let i = 1; i < n; i++) f.rect(a + ((b - a) * i) / n - 0.025, a + ((b - a) * i) / n + 0.025, lo, hi, v, mullion);
  };
  for (const [a, b, columns] of [[0.4, left, [5.5, 15, 24.9]], [right, S - 0.4, [62.3, 71.2, 80.2]]] as [number, number, number[]][]) {
    // The clear strip at the corner, the frosted border, then the clear glass.
    const first = a < 1, out = first ? a : b, clear = 1.3, border = 2.2;
    const strip: Point = first ? [out, out + clear] : [out - clear, out];
    const x0 = first ? a + clear + border : a + border, x1 = first ? b - border : b - clear - border;
    for (const [u0, u1] of first ? [[a + clear, x0], [x1, b]] : [[a, x0], [x1, b - clear]]) {
      f.block(u0, u1, skirt, kit.deck - 0.1, back, V, frost);
      f.rect((u0 + u1) / 2 - 0.025, (u0 + u1) / 2 + 0.025, skirt, kit.deck - 0.1, V + 0.01, mullion);
    }
    f.block(x0, x1, ceiling, kit.deck - 0.1, back, V, frost);
    joints(x0, x1, ceiling, kit.deck - 0.1, V + 0.01);
    f.block(x0, x1, skirt, z[1] + 0.1, back, V, frost);
    joints(x0, x1, skirt, z[1] + 0.1, V + 0.01);
    for (let k = 1; k < 5; k++) {
      const lo = z[k] + 0.1, hi = k < 4 ? z[k + 1] - slab : ceiling;
      f.glaze({ u: strip[0], w: clear, lo: k > 1 ? z[k] - slab : skirt, hi: k < 4 ? hi : kit.deck - 0.1, back, sash: { cols: 1, rows: 1 } });
      const edges = [x0, ...columns, x1];
      for (let i = 1; i < edges.length; i++) {
        const u0 = edges[i - 1] + (i > 1 ? 0.4 : 0), u1 = edges[i] - (i < edges.length - 1 ? 0.4 : 0);
        f.glaze({ u: u0, w: u1 - u0, lo, hi, back, sash: { cols: Math.max(1, Math.round((u1 - u0) / 1.5)), rows: 1 } });
      }
      // The floor's edge and the columns stand white behind the glass.
      if (k > 1) f.block(x0, x1, z[k] - slab, lo, back, back + 0.12, pale);
      for (const u of columns) f.block(u - 0.4, u + 0.4, lo, hi, back, back + 0.1, white);
      // Thin fins that carry the outer glass.
      f.block(x0, x1, z[k] - 0.02, z[k] + 0.05, back + 0.12, V + 0.05, white);
    }
    // The shops, behind a line of white canopy.
    const bays = Math.round((b - a) / 6.6);
    for (let i = 0; i < bays; i++) {
      const u0 = a + ((b - a) * i) / bays, w = (b - a) / bays;
      f.glaze({ u: u0 + 0.12, w: w - 0.24, lo: 0.12, hi: skirt, back, sash: { cols: 4, rows: 2, group: 2, shop: true } });
      f.block(u0 - 0.12 * +(i > 0), u0 + 0.12, 0.12, skirt, back, V - 0.05, dark);
    }
    f.block(b - 0.12, b, 0.12, skirt, back, V - 0.05, dark);
    f.block(a, b, skirt - 0.1, skirt + 0.06, V - 0.05, V + 0.9, white);
  }

  // The atrium: landings on both sides, escalators climbing to the right between them.
  const a = left + 0.55, b = right - 0.55, top = kit.deck - 1.5, floor = z[1] - 0.3, e0 = a + (b - a) * 0.26, e1 = a + (b - a) * 0.72;
  f.rect(a, b, floor, top, 0.06, inner);
  for (const t of [0.1, 0.225, 0.69, 0.81]) for (let k = 1; k < 5; k++) f.rect(a + (b - a) * t, a + (b - a) * t + 0.75, z[k] + 0.1, z[k] + 1.9, 0.07, dark);
  for (let k = 1; k < 5; k++) {
    for (const [u0, u1] of [[a, e0], [e1, b]]) {
      f.block(u0, u1, z[k] - slab, z[k] + 0.08, 0.06, 0.34, white);
      f.rect(u0, u1, z[k] + 0.08, z[k] + 0.8, 0.3, rail);
    }
    if (k > 1) f.bar(e0, z[k - 1] - 0.35, e1, z[k] - 0.35, 0.75, 0.06, 0.32, white);
    if (k > 1) f.bar(e0, z[k - 1] + 0.4, e1, z[k] + 0.4, 0.5, 0.06, 0.26, rail);
  }
  joints(a, b, floor, top, V);
  for (const at of [z[2], z[3], z[4]]) f.rect(a, b, at - 0.02, at + 0.02, V, mullion);
  // Its white portal, and the doors under it.
  for (const u of [left, b]) f.block(u, u + 0.55, 0, top, 0.02, V + 0.75, white);
  f.block(left, right, top, top + 0.5, 0.02, V + 0.75, white);
  f.block(left, right, top + 0.5, kit.deck - 0.1, back, V, frost);
  f.block(left, right, floor - 0.45, floor, 0.02, V + 1.3, white);
  f.glaze({ u: a, w: b - a, lo: 0.12, hi: floor - 0.45, back, sash: { cols: 12, rows: 2, group: 2, shop: true } });
}

/**
 * 575 Market Street, Hertzka & Knowles 1975, built for Standard Oil of
 * California: a pale tower of single windows, each with a light panel above
 * and below its glass, on a tall base of projecting portals. The city's 2019
 * case file for the plaza has measured elevations of the lower storeys on Market
 * and Stevenson Streets and the architects' views of the sides, which give the
 * ten foot module, eight windows to the narrow fronts and a portal to every
 * third one. The long sides are counted from that module. Guesses: the west
 * side like the plaza side, the colour of the stone, and the top storeys, which
 * no drawing shows. A row of windows stands to every floor of the map, 39 where
 * the drawn storeys would make about 36.
 * https://sfplanning.s3.amazonaws.com/commissions/cpcpackets/2018-004711DNXCUA.pdf
 */
function plazaTower(kit: Kit) {
  const wall = stone(0xc9c2b4), light = stone(0xd9d4c8), sill = metal(0xdcd9d0), bronze = metal(0x6a5d4d), tan = stone(0x97897a), frame = metal(0x33312e);
  const V = 0.32, back = 0.1, low = 0.12, out = 0.62, step = 9.4, crown = 11.1, floor = kit.storey, rim = kit.deck + 0.5;
  for (const f of kit.fronts) {
    const long = f.span > 40, n = long ? 15 : 8, pitch = 2.97, wide = 1.7, first = (f.span - (n - 1) * pitch) / 2;
    const at = (i: number) => first + i * pitch - wide / 2, [a, b] = f.ends(V);
    // Upright strips of stone, then the short piece over each window.
    for (let i = 0; i <= n; i++) f.rect(i ? at(i - 1) + wide : a, i < n ? at(i) : b, step, rim, V, wall);
    for (let i = 0; i < n; i++) {
      const u = at(i), w = wide;
      let from = step;
      for (let k = 3; k < 42; k++) {
        const lo = k * floor + 0.42, hi = lo + 3.1;
        f.rect(u, u + w, from, lo, V, wall);
        if (kit.bare) {
          f.rect(u, u + w, lo, lo + 0.5, back, sill);
          f.rect(u, u + w, hi - 0.42, hi, back, sill);
        } else {
          f.rect(u, u + w, lo, hi, back, sill);
          f.glaze({ u: u + 0.05, w: w - 0.1, lo: lo + 0.5, hi: hi - 0.42, back: back + 0.04, sash: { cols: 1, rows: 1 } });
        }
        f.side(u, back, V, lo, hi, wall, 1);
        f.side(u + w, back, V, lo, hi, wall, -1);
        f.flat(u, u + w, back, V, lo, wall);
        from = hi;
      }
      f.rect(u, u + w, from, rim, V, wall);
    }
    f.parapet(V, kit.top, rim, 0.4, wall, light);

    // The base: a wall set back, and portals that stand out from it.
    const doors = long ? [1, 4, 7, 10, 13].map((i) => first + i * pitch) : [0.5, 3.5, 6.5].map((i) => first + i * pitch), rear = f.faces(135, 20);
    const between = doors.slice(1).map((c, i) => (c + doors[i]) / 2);
    f.wall(-1.3, step, low, light, between.map((c) => ({ u: c - 0.9, w: 1.8, lo: 0.5, hi: 8.5, back: 0.05, ...(rear ? { fill: light } : { sash: { cols: 1, rows: 3, shop: true } }) })));
    f.flat(0, 0, low, V, step, wall, false, true);
    for (const c of doors) {
      const u = c - 3.45, w = 6.9, jamb = 1;
      f.block(u, u + jamb, -1.3, step, low, out, light);
      f.block(u + w - jamb, u + w, -1.3, step, low, out, light);
      f.block(u, u + w, step, crown, low, out, light);
      const x = u + jamb, across = w - 2 * jamb;
      if (rear) {
        f.rect(x, x + across, -1.3, step, low + 0.04, tan);
        f.rect(x + across - 1.4, x + across - 0.35, 0, 2.3, low + 0.06, bronze);
        continue;
      }
      f.rect(x, x + across, 7.3, step, low + 0.06, bronze);
      f.glaze({ u: x, w: across, lo: 0.7, hi: 7.3, back: low + 0.05, sash: { cols: 4, rows: 2, group: 2, shop: true } });
      f.block(x, x + across, 0, 0.7, low, low + 0.3, light);
      f.block(x, x + across, 2.7, 2.95, low + 0.05, low + 0.2, frame);
    }
  }
}

/** A strip along a wall, broken where the openings are. */
function course(f: Front, lo: number, hi: number, v: number, paint: Paint, holes: Hole[], from: number, to: number) {
  let u = from;
  for (const cut of [...holes.filter((o) => o.lo < hi - 0.001 && o.hi > lo + 0.001).sort((p, q) => p.u - q.u), { u: to, w: 0 }]) {
    if (cut.u > u + 0.005) f.rect(u, cut.u, lo, hi, v, paint);
    u = Math.max(u, cut.u + cut.w);
  }
}

/** A wall whose openings may stand at any height, also one over another. */
function pierce(f: Front, lo: number, hi: number, v: number, paint: Paint, holes: Hole[], from: number, to: number) {
  const cuts = [...new Set([lo, hi, ...holes.flatMap((o) => [o.lo, o.hi])])].filter((at) => at >= lo && at <= hi).sort((p, q) => p - q);
  for (let i = 1; i < cuts.length; i++) course(f, cuts[i - 1], cuts[i], v, paint, holes, from, to);
  for (const hole of holes) {
    const { u, w, lo: sill, hi: head, back = v - 0.14 } = hole;
    f.side(u, back, v, sill, head, paint, 1);
    f.side(u + w, back, v, sill, head, paint, -1);
    f.flat(u, u + w, back, v, sill, paint);
    f.flat(u, u + w, back, v, head, paint, false);
    f.glaze({ ...hole, back });
  }
}

/**
 * 1863 Mission Street, by Stephen Antonaros: seven storeys of grey fibre
 * cement panels with three bays, white window frames and a white cornice, over
 * shops under canopies of rusted steel, and behind them a wing in pale blue
 * boards on Minna Street. Known from the elevations and renderings in the
 * city's 2018 case file; a housing tracker lists its permit as complete. The map
 * raises the four-storey wing to the full height, so its boards stop where
 * the real roof lies and the wall of the front building goes on above them.
 * Guesses: that it was built as drawn, the bays along the wing, the plain
 * party walls, and the greys.
 * https://sfplanning.s3.amazonaws.com/commissions/cpcpackets/2009.1011DRP.pdf
 */
function boards(kit: Kit) {
  const panel = stone(0x85858c), seam = stone(0x6c6c73), white = stone(0xdedfe0), blue = stone(0x9db3c6), lap = stone(0x74899d), cement = stone(0xbfc1c3), rust = metal(0x8a4b2c), wood = metal(0x9a5a35), dark = metal(0x2c2f32), gate = metal(0x8b9094);
  const V = 0.3, out = 0.65, rim = kit.deck + 0.3, k = kit.top / 65;
  const h = levels(kit, [0, 8.42, 18.33, 27.67, 37, 46.33, 55.67, 65].map((ft) => ft * k)), z = (ft: number) => h(ft * k);
  const wall = (deg: number, span: number) => kit.fronts.find((f) => f.faces(deg, 8) && Math.abs(f.span - span) < 1)!;
  const mission = wall(266, 18.1), south = wall(176, 52.5), north = wall(356, 28.4), end = wall(86, 4.3);
  const [yard, minna] = kit.fronts.filter((f) => f.faces(86, 8) && f.span > 6).sort((a, b) => a.at(0, 0, 0)[0] - b.at(0, 0, 0)[0]);
  const eaves = z(38.3), rows = [57.3, 48, 38.6, 29.3, 20];
  kit.square(kit.fronts, V);

  // Boards or panels, with a dark line under each course.
  const clad = (f: Front, lo: number, hi: number, v: number, holes: Hole[], boarded: boolean, from = f.ends(V)[0], to = f.ends(V)[1]) => {
    const step = boarded ? 0.3 : (z(18.33) - z(8.42)) / 3;
    pierce(f, lo, hi, v, boarded ? blue : panel, holes, from, to);
    for (let at = lo + step; at < hi - 0.05; at += step) course(f, at - 0.014, at + 0.014, v + 0.012, boarded ? lap : seam, holes, from, to);
  };
  const pane = (u: number, w: number, lo: number, hi: number, v: number, cols = 1): Hole => ({ u, w, lo, hi, back: v - 0.14, sash: { cols, rows: 2, white: true } });
  const framed = (f: Front, { u, w, lo, hi }: Hole, v: number) => {
    for (const [a, b, c, d] of [[u - 0.13, u, lo, hi], [u + w, u + w + 0.13, lo, hi], [u - 0.13, u + w + 0.13, hi, hi + 0.12], [u - 0.16, u + w + 0.16, lo - 0.16, lo]]) f.block(a, b, c, d, v, v + 0.05, white);
  };
  // A bay: a pair of sashes on each floor, a cap, and the gap it leaves in the wall.
  const bay = (f: Front, u: number, w: number, lo: number, hi: number, sills: number[], boarded: boolean, tall = 6.5): Hole => {
    const v = V + out, skin = boarded ? blue : panel, sides = w * 0.09;
    const holes = sills.map((ft) => pane(u + sides, w - sides * 2, z(ft), z(ft + tall), v, 2));
    clad(f, lo, hi, v, holes, boarded, u, u + w);
    for (const hole of holes) {
      framed(f, hole, v);
      f.block(u + w / 2 - 0.07, u + w / 2 + 0.07, hole.lo, hole.hi, v - 0.13, v + 0.045, white);
    }
    f.side(u, V, v, lo, hi, skin, -1);
    f.side(u + w, V, v, lo, hi, skin, 1);
    f.flat(u, u + w, V, v, lo, skin, false);
    f.block(u - 0.08, u + w + 0.08, hi, hi + 1.4 * k, V - 0.02, v + 0.12, white);
    return { u, w, lo, hi, back: V - 0.02 };
  };

  for (const f of kit.fronts) f.parapet(V, kit.top, rim, 0.3, panel, white);
  for (const f of [south, north]) clad(f, -1.3, rim, V, [], false);
  for (const f of [mission, yard]) f.block(...f.ends(V), z(67.4), rim + 0.02, V, V + 0.4, white);

  // Mission Street, in dots of the elevation.
  const m = mission.span / 1115, x = (e: number) => (e - 134) * m, base = z(17.1);
  const slits = rows.map((ft) => pane(x(826), 88 * m, z(ft), z(ft + 6.4), V));
  clad(mission, base, rim, V, [...[190, 547, 962].map((e) => bay(mission, x(e), 231 * m, base, z(63.8), rows, false)), ...slits], false);
  for (const slit of slits) framed(mission, slit, V);
  // The ordinary wall stands on the outline, so nothing may lie behind it.
  const deep = 0.06;
  const shop = (a: number, b: number, lo: number, hi: number, cols: number): Hole => ({ u: x(a), w: (b - a) * m, lo: z(lo), hi: z(hi), back: deep, sash: { cols, rows: 1, shop: true } });
  const doors = [[177, 400, 14.6], [553, 765, 14.6], [798, 1215, 14.6]] as const;
  clad(mission, -1.3, base, V, doors.map(([a, b, top]) => ({ u: x(a), w: (b - a) * m, lo: 0, hi: z(top), back: deep })), false);
  for (const [a, b, top] of doors) {
    const n = Math.round((b - a) / 70), head = 9.6;
    mission.glaze(shop(a, b, head + 1, top, n));
    mission.glaze(shop(a, b, a < 500 ? 0 : 2, head, n));
    mission.rect(x(a), x(b), z(head), z(head + 1), deep + 0.01, dark);
    mission.block(x(a) - 0.05, x(b) + 0.05, z(head), z(head + (a < 500 ? 2 : 1)), deep, V + (a < 500 ? 0.5 : 0.8), a < 500 ? wood : rust);
  }
  for (const [a, b] of [[553, 688], [798, 1028], [1108, 1215]]) mission.block(x(a), x(b), 0, z(2), deep, deep + 0.12, cement);
  for (const [a, b] of [[690, 760], [1030, 1105]]) {
    mission.glaze({ ...shop(a, b, 0, 7.2, 1), back: deep + 0.05 });
    for (const u of [x(a) - 0.05, x(b)]) mission.block(u, u + 0.06, 0, z(7.2), deep, deep + 0.12, dark);
  }
  // Pale cement round the openings and along the foot.
  for (const [a, b, lo, hi] of [[153, 177, 0, 15.7], [400, 421, 0, 15.7], [177, 400, 14.6, 15.7], [421, 531, 0, 3.5], [531, 553, 0, 15.7], [1215, 1238, 0, 15.7], [553, 1215, 14.6, 15.7]]) mission.block(x(a), x(b), z(lo) - (lo ? 0 : 0.6), z(hi), V, V + 0.07, cement);

  // The back of the front building, over the yard.
  const low = [[18.8, 25.6, 1.2], [9.2, 15.8, 1.2], [0.4, 7, 1.2]].map(([a, b, u]) => ({ ...pane(u, 3.9, z(a), z(b), V, 2) }));
  clad(yard, -1.3, rim, V, [bay(yard, 2.5, 3.75, z(26.4), z(63.8), rows.slice(0, 4), false), ...low], false);
  for (const hole of low) framed(yard, hole, V);

  // The wing: boards up to its own roof, the grey wall above.
  const wing = kit.fronts.filter((f) => ![mission, south, north, yard].includes(f));
  for (const f of wing) {
    const [left, right] = f.ends(V), holes: Hole[] = [], small: Hole[] = [];
    if (f === minna) {
      holes.push(bay(f, 1.53, 3.8, z(17.1), z(37.6), [28.5, 19.2], true, 7.1), pane(2.1, 2.5, z(9.9), z(16.2), V, 2), { u: 0.25, w: 3.9, lo: -0.9, hi: z(6.7), back: 0.05, fill: gate });
      for (const [a, b] of [[31.2, 36.2], [21.8, 26.8], [11.8, 16.8], [1.9, 6.9]]) holes.push(pane(5.75, 1.45, z(a), z(b), V));
      for (const ft of [59.8, 50.4]) small.push(pane(4.1, 1, z(ft), z(ft + 2.7), V), pane(5.3, 1, z(ft), z(ft + 2.7), V));
    } else if (f === end) for (const [a, b] of [[31.2, 36.2], [21.8, 26.8], [11.8, 16.8], [1.9, 6.9]]) holes.push(pane(f.span / 2 - 0.65, 1.3, z(a), z(b), V));
    else if (f.span > 6) for (let i = 0, n = f.span > 9 ? 2 : 1; i < n; i++) {
      const u = (f.span * (i + 0.5)) / n - 1.4;
      holes.push(bay(f, u, 2.8, z(8.2), z(37.6), [28.9, 19.6, 10.2], true, 6.6), { u: u + 0.5, w: 1.8, lo: 0, hi: z(7), back: 0.05, sash: { cols: 2, rows: 1, white: true } });
    }
    clad(f, -1.3, eaves, V, holes, true);
    clad(f, eaves, rim, V, small, false);
    for (const hole of [...holes.filter((o) => o.sash), ...small]) framed(f, hole, V);
    f.block(left, right, eaves - 0.1, eaves + 0.3, V, V + 0.1, white);
  }
  for (let u = 0.45; u < 4.1; u += 0.3) minna.block(u, u + 0.06, -0.9, z(6.7), 0.05, 0.1, seam);
}

/**
 * 505 Brannan Street, by Heller Manus: two blocks of pale limestone, each with
 * a deep white grid of glass that wraps a corner, raised over a glazed ground
 * floor on round columns, and curtain wall between them behind a slanted fin.
 * All four sides follow the measured elevations and renderings in the city's
 * 2014 case file, in which the plan is the map's. The map is 24 metres high
 * and the roof was drawn at 85 feet, so it is pressed by a fourteenth.
 * Guesses: that it was built as drawn, the shades, and an overhang of one
 * metre where two are drawn. The two metal screens on the roof are left out.
 * https://sfplanning.s3.amazonaws.com/commissions/cpcpackets/2012.1187BCX.pdf
 */
function twoBlocks(kit: Kit) {
  const lime = stone(0xcfc4b0), plaster = stone(0xc2b7a3), white = stone(0xdcdcd7), rail = metal(0x7d868a), spandrel = metal(0x4b5a61), gate = metal(0x7a7d7e), dark = metal(0x34393c);
  // The limestone, the curtain wall and the glass behind the columns, which
  // stays in front of the outline: the ordinary wall stands there.
  const U = 0.95, C = 0.2, G = 0.06, rim = kit.deck + 0.25, k = kit.top / 85;
  const h = levels(kit, [0, 14, 28, 42, 56, 70, 85].map((ft) => ft * k)), z = (ft: number) => h(ft * k);
  const wall = (deg: number, span: number) => kit.fronts.find((f) => f.faces(deg, 12) && Math.abs(f.span - span) < 1)!;
  const brannan = wall(315, 37.2), plaza = wall(45, 42), notch = wall(135, 2.6), middle = wall(45, 18.5), step = wall(135, 1.4), side = wall(45, 13.7), bluxome = wall(135, 24.3), west = wall(225, 37.6), yard = wall(135, 8.8), rear = wall(225, 36.5);
  // A wall reaches the next one, whichever of the two stands further out.
  const reach = (f: Front): Point => [Math.min(f.ends(U)[0], f.ends(C)[0]), Math.max(f.ends(U)[1], f.ends(C)[1])];

  // Glass to the floor lines, with a rail over the sill and one under the head.
  const rails = (f: Front, a: number, b: number, ft: number, v: number) => {
    for (const at of [3.6, 11.4]) f.rect(a, b, z(ft + at), z(ft + at) + 0.05, v, rail);
  };
  const curtain = (f: Front, a: number, b: number) => {
    const rooms = Math.max(1, Math.round((b - a) / 4.4)), w = (b - a) / rooms;
    for (let ft = 0; ft < 84; ft += 14) {
      for (let i = 0; i < rooms; i++) f.glaze({ u: a + i * w, w, lo: ft ? z(ft + 0.9) : -0.6, hi: z(ft + 13.4), back: C, sash: { cols: Math.max(1, Math.round(w / 1.4)), rows: 1 } });
      f.block(a, b, z(ft + 13.4), ft < 70 ? z(ft + 14.9) : rim, C - 0.05, C + 0.06, spandrel);
      rails(f, a, b, ft + 1, C + 0.015);
    }
  };
  // The white grid: uprights at `lines`, a slab at each floor from `first` up.
  const grid = (f: Front, lines: number[], first: number, over: Point = [0, 0]): Hole => {
    const [a, b] = [lines[0], lines[lines.length - 1]], lo = z(first), hi = z(83), deep = U - 0.12;
    for (let ft = first; ft < 83; ft += 14) {
      const [foot, head] = [z(ft), ft > 69 ? hi : z(ft + 14)];
      for (let i = 1; i < lines.length; i++) f.glaze({ u: lines[i - 1], w: lines[i] - lines[i - 1], lo: foot, hi: head, back: deep + 0.02, sash: { cols: Math.round((lines[i] - lines[i - 1]) / 1.4), rows: 1 } });
      rails(f, a, b, ft + 0.5, deep + 0.035);
      f.block(a - over[0], b + over[1], foot - 0.2, foot + 0.2, deep, U + 0.42, white);
    }
    f.block(a - over[0], b + over[1], hi - 0.2, hi + 0.2, deep, U + 0.42, white);
    for (const u of lines) f.block(u - 0.16, u + 0.16, lo + 0.2, hi - 0.2, deep, U + 0.26, white);
    return { u: a, w: b - a, lo, hi, back: deep };
  };
  // The ground floor under an overhang: glass set back, a soffit, columns.
  const under = (f: Front, a: number, b: number, head: number, columns: number[]) => {
    const [l, r] = [Math.max(a, f.ends(G)[0]), Math.min(b, f.ends(G)[1])], cols = Math.max(2, Math.round((r - l) / 1.4)), door = z(10.4);
    f.glaze({ u: l, w: r - l, lo: -0.6, hi: door, back: G, sash: { cols, rows: 1, shop: true } });
    f.glaze({ u: l, w: r - l, lo: door + 0.12, hi: z(head), back: G, sash: { cols: Math.ceil(cols / 2), rows: 1, shop: true } });
    f.block(l, r, door, door + 0.12, G - 0.02, G + 0.08, rail);
    f.flat(a, b, G, U, z(head), lime, false);
    for (const u of columns) column(f, u, 0.36, -0.8, z(head), 0.45, white);
  };

  const top = 9.5, corner = side.part(0, top), bay = side.part(top, side.span), pale = [plaza, notch, brannan, bluxome, corner];
  for (const f of [...kit.fronts.filter((f) => f !== side), corner, bay]) {
    const glass = f === middle || f === step || f === bay;
    f.parapet(glass ? C : U, kit.top, rim, 0.35, glass ? spandrel : pale.includes(f) ? lime : plaster, glass ? rail : lime);
  }

  // Brannan Street: the grid, a slot of curtain wall and a fin.
  const [b0, b1] = reach(brannan), b = (e: number) => ((e - 398) / 406) * brannan.span;
  pierce(brannan, z(22), rim, U, lime, [grid(brannan, [b0 + 0.16, ...[429, 481, 534, 586, 638, 690].map(b)], 28, [0.58, 0])], b0, b(715));
  pierce(brannan, -1.3, z(22), U, lime, [], b(691), b(715));
  pierce(brannan, -1.3, rim, U, lime, [], b(789), b1);
  brannan.side(b(691), G, U, -1.3, z(22), lime, -1);
  brannan.side(b(715), C, U, -1.3, rim, lime, 1);
  brannan.side(b(789), C, U, -1.3, rim, lime, -1);
  under(brannan, b0, b(691), 22, [429, 533, 638].map(b));
  curtain(brannan, b(715), b(789));

  // The side over the plaza, the glass between the blocks, and Bluxome's corner.
  const [p0, p1] = reach(plaza), p = (e: number) => ((e - 1760) / 465) * plaza.span;
  pierce(plaza, z(22), rim, U, lime, [grid(plaza, [...[1799, 1853, 1906, 1958, 2010, 2062, 2114, 2166].map(p), p1 - 0.16], 28)], p0, p1);
  under(plaza, p0, p1, 22, [1852, 1957, 2061, 2165].map(p));
  pierce(notch, z(22), rim, U, lime, [], ...reach(notch));
  under(notch, ...reach(notch), 22, []);
  curtain(middle, ...middle.ends(C));
  curtain(step, ...step.ends(C));
  const s0 = reach(side)[0], slant = (at: number) => top + 2.25 * (1 - at / rim), foot = 8.6, low = z(13);
  curtain(side, top, side.ends(C)[1]);
  pierce(side, low, rim, U, lime, [grid(side, [s0 + 0.16, 3.6, 8.27], 14, [0.58, 0])], s0, top);
  side.face([[top, low], [slant(low), low], [top, rim]], U, lime);
  side.face([[foot, -1.3], [slant(-1.3), -1.3], [slant(low), low], [foot, low]], U, lime);
  side.quad([[slant(-1.3), C, -1.3], [slant(-1.3), U, -1.3], [top, U, rim], [top, C, rim]], lime, kit.heading(side.dir), [[0, 0], [U - C, 0], [U - C, rim], [0, rim]]);
  side.side(foot, G, U, -1.3, low, lime, -1);
  under(side, s0, foot, 13, [foot - 0.7]);

  // Bluxome Street: the garage, a glazed corner and five storeys of grid.
  const [x0, x1] = reach(bluxome), x = (e: number) => ((e - 497) / 253) * bluxome.span, turn = x(625);
  pierce(bluxome, low, rim, U, lime, [grid(bluxome, [...[512, 557, 609, 661, 713].map(x), x1 - 0.16], 14)], x0, x1);
  pierce(bluxome, -1.3, low, U, lime, [
    { u: x(515), w: 1.1, lo: 0, hi: z(7.6), back: U - 0.3, fill: dark }, { u: x(546), w: x(614) - x(546), lo: -0.3, hi: z(12), back: U - 0.4, fill: gate },
  ], x0, turn);
  for (let at = 0.3; at < z(12); at += 0.5) bluxome.rect(x(546), x(614), at, at + 0.04, U - 0.39, dark);
  bluxome.side(turn, G, U, -1.3, low, lime, 1);
  under(bluxome, turn, x1, 13, [660, 731].map(x));

  // The two sides towards the neighbours: plaster, piers and bands.
  const back = (f: Front, piers: number[], floors: number[], holes: Hole[]) => {
    const [l, r] = reach(f);
    pierce(f, -1.3, rim, U, plaster, holes, l, r);
    for (const ft of floors) f.block(l, r, z(ft) - 0.16, z(ft) + 0.16, U, U + 0.07, lime);
    for (const u of piers) course(f, z(floors[0]) + 0.16, rim, U + 0.04, lime, [], u - 0.25, u + 0.25);
  };
  const w = (e: number) => ((e - 1415) / 409) * west.span, r = (e: number) => ((e - 1824) / 428) * rear.span;
  const light = (u: number, wide: number, ft: number, cols: number): Hole => ({ u, w: wide, lo: z(ft + 0.9), hi: z(ft + 12.6), sash: { cols, rows: 2 } });
  back(west, [1539, 1649, 1748].map(w), [42, 56, 70], [
    ...[1455, 1507, 1559, 1612, 1664, 1716].flatMap((e) => [56, 70].map((ft) => light(w(e), 2, ft, 2))), ...[14, 28, 42].map((ft) => light(w(1455), 2, ft, 2)),
  ]);
  back(rear, [0, 1, 2, 3, 4, 5, 6].map((i) => r(1880 + 52 * i)), [14, 28, 42, 56, 70], [0, 1, 2, 3, 4, 5, 6, 7].flatMap((i) => [42, 56, 70].map((ft) => light(r(1836 + 52 * i), 3, ft, 3))));
  pierce(yard, -1.3, rim, U, plaster, [], ...reach(yard));
}

export const corners: Record<string, Design> = {
  "b-200-california-st": { floors: 6, build: bow },
  "b-274-brannan-st": { floors: 6, build: hawley },
  "b-875-howard-st": { floors: 6, build: howard },
  "b-360-spear-st": { floors: 5, build: digital },
  "b-945-market-st": { floors: 5, build: atrium },
  "b-575-market-st": { floors: 42, build: plazaTower },
  "b-1863-mission-st": { floors: 7, build: boards },
  "b-505-brannan-st": { floors: 6, build: twoBlocks },
};
