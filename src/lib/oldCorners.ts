import type { Point } from "./catalog";
import type { Design } from "./oldDesigns";
import type { Front, Kit } from "./oldFronts";
import { column, levels, metal, stone, tarred } from "./oldPaint";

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

export const corners: Record<string, Design> = {
  "b-200-california-st": { floors: 6, build: bow },
};
