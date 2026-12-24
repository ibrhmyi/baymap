import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit } from "./oldFronts";
import { archivolt, boss, brick, column, iron, letters, levels, metal, stone, tarred, teeth } from "./oldPaint";

/** More fronts drawn after the elevations and photographs in planning files. */

/** Part of a wall; its inner end stops square. */
function cut(f: Front, from: number, to: number) {
  const part = f.part(from, to);
  part.stop = [from > 0.1 ? 0 : Infinity, to < f.span - 0.1 ? 0 : Infinity];
  return part;
}

/**
 * 601 Townsend, Adobe's: the Pacific Hardware & Steel Company's store, later
 * Baker & Hamilton's. Sutton & Weeks, 1904-05, city landmark 193. After the
 * four measured elevations, the 1989 landmark report and the photographs in
 * its file (2011.1147B), and the King Street sheets of 2019-004935COA: orange
 * brick over a banded ground floor, tall segmental windows with a brick panel
 * between the storeys, toothed quoins, brick diamonds in the attic, a round
 * sandstone door in a sunburst of brick, green wood sash, sheet metal awnings
 * on Townsend and King, the name painted across the west wall and standing in
 * iron letters on the roof.
 *
 * The roof sign really stands slantwise over the corner of King and 7th; it
 * is set along King here and its frame is cut from seven metres to under
 * five, or it would stand in front of the roof's logo; its red is a guess
 * after the red and white of the painted one. The map draws
 * the entrance awning on Townsend as part of the building, so the wall
 * behind it stands forward. Its four storeys are really three, so an opened
 * office repeats the second. Adobe's own corner signs are left out.
 */
function hardware(kit: Kit) {
  const red = brick(0xa85c40), deep = brick(0x94503a), sand = stone(0xb9a183), granite = stone(0x9a9791), green = metal(0x47604f), dark = metal(0x25292a), copper = metal(0x8a5a42), steel = metal(0x55595a), sheet = metal(0x8d8c85), white = stone(0xe9e3d3), scarlet = metal(0xb02a20), clear = metal(0x7f9c92);
  const W = 0.6, IN = 0.34, n = kit.floors, S = kit.storey, rim = kit.deck + 0.1, crown = rim + 0.6;
  // Heights are measured from the first floor, 33 units above the street.
  const k = crown / 403, z = (d: number) => (d + 33) * k;
  const strips: [number, number][] = [[-33, 111], [111, 206], [206, 300]];
  const at = (d: number, storey: number) => {
    if (!kit.bare) return z(d);
    const [lo, hi] = strips[storey === 0 ? 0 : storey === n - 1 ? 2 : 1];
    return d < lo ? z(d) : (storey + (d - lo) / (hi - lo)) * S;
  };
  const attic = (d: number) => (kit.bare ? n * S - 0.1 + ((d - 296) / 74) * (crown - n * S + 0.1) : z(d));

  type Sheet = { from: number; s: number; arches: number[]; flats: number[]; quoins: [number, number][]; blank?: number; door?: number; pipes: number[] };
  const wing = (f: Front, { from, s, arches, flats, quoins, blank, door, pipes }: Sheet, ornate: boolean, lift = 0) => {
    const u = (x: number) => (x - from) * s, wide = 66 * s, narrow = 40 * s, slim = 0.09;
    const [left, right] = f.ends(W), top = ornate ? crown : rim;
    const frame = (a: number, w: number, lo: number, hi: number, back: number, bars: number[], rail?: number) => {
      if (kit.bare) return;
      const v = back + 0.09;
      for (const e of [a, a + w - slim]) f.rect(e, e + slim, lo, hi, v, green);
      for (const e of bars) {
        const at = a + e * (w - slim);
        f.rect(at, at + slim, lo, hi, v, green);
        f.side(at, back, v, lo, hi, green, -1);
        f.side(at + slim, back, v, lo, hi, green, 1);
      }
      for (const r of rail ? [lo, rail] : [lo]) {
        f.rect(a, a + w, r, r + slim, v, green);
        f.flat(a, a + w, back, v, r + slim, green);
      }
    };
    // The banded or plain ground floor.
    const low = lift ? 0 : 16, holes: Hole[] = [];
    for (const x of arches) {
      const sill = at(ornate ? low : 0, 0), head = at(ornate ? 91 : 88, 0);
      holes.push({ u: u(x), w: wide, lo: sill, hi: head, arch: Math.min(wide / 2, (head - sill) * 0.46), back: IN, sash: { cols: 3, rows: ornate ? 4 : 5, shop: !ornate } });
    }
    for (const x of flats) holes.push({ u: u(x), w: narrow, lo: at(ornate ? 16 : 0, 0), hi: at(ornate ? 79 : 90, 0), back: IN, sash: { cols: 2, rows: 3 } });
    if (blank !== undefined) holes.push({ u: u(blank), w: narrow, lo: at(0, 0), hi: at(79, 0), back: IN, fill: green });
    if (door !== undefined) holes.push({ u: u(door) - 34 * s, w: 68 * s, lo: 0.2, hi: at(153, 0) > at(111, 0) ? at(110.9, 0) : 0, back: 0.1, sash: { cols: 4, rows: 3, shop: true } });
    f.wall(-1.3, at(111, 0), W, red, holes);
    for (const x of arches) {
      const head = at(ornate ? 91 : 88, 0), sill = at(ornate ? low : 0, 0), rise = Math.min(wide / 2, (head - sill) * 0.46);
      frame(u(x), wide, sill, head - rise, IN, [0.33, 0.66], head - rise);
      if (Math.abs(rise - wide / 2) < 0.01) archivolt(f, u(x) + wide / 2, head - rise, wide / 2, wide / 2 + 0.42, W, ornate ? 0.14 : 0.08, ornate ? red : deep);
      if (ornate) f.block(u(x) + wide / 2 - 0.2, u(x) + wide / 2 + 0.2, head, head + 0.62, W, W + 0.24, deep);
      else f.block(u(x), u(x) + wide, sill, sill + 0.75, IN, IN + 0.12, green);
    }
    for (const x of flats) {
      frame(u(x), narrow, at(ornate ? 16 : 0, 0), at(ornate ? 79 : 90, 0), IN, [0.5], at(ornate ? 52 : 56, 0));
      f.block(u(x) - 0.2, u(x) + narrow + 0.2, at(ornate ? 79 : 90, 0), at(ornate ? 86 : 97, 0), W, W + 0.1, deep);
    }
    if (ornate) {
      // Courses of brick stand forward between the openings, bent round the arches.
      const open = [...arches.map((x) => ({ c: u(x) + wide / 2, r: wide / 2, arch: true })), ...flats.map((x) => ({ c: u(x) + narrow / 2, r: narrow / 2, arch: false })),
        ...(blank === undefined ? [] : [{ c: u(blank) + narrow / 2, r: narrow / 2, arch: false }]), ...(door === undefined ? [] : [{ c: u(door), r: 34 * s, arch: false }])].sort((a, b) => a.c - b.c);
      const head = at(91, 0), rise = Math.min(wide / 2, (head - at(low, 0)) * 0.46), spring = head - rise;
      const course = (a: number, b: number, lo: number, hi: number) => {
        if (b - a < 0.1) return;
        f.rect(a, b, lo, hi, W + 0.09, red);
        f.flat(a, b, W, W + 0.09, hi, red);
        f.flat(a, b, W, W + 0.09, lo, red, false);
      };
      for (let i = 0; i < 9; i++) {
        const lo = at(14 + i * 10.6, 0), hi = at(14 + i * 10.6 + 8, 0), mid = (lo + hi) / 2;
        let x = left;
        for (const { c, r, arch } of open) {
          const up = mid - spring, ring = rise + 0.42;
          const half = !arch ? (mid < at(86, 0) || r > 1.2 ? r + 0.04 : 0) : up < 0 ? r + 0.04 : up < ring ? Math.sqrt(ring * ring - up * up) + 0.03 : mid < head + 0.62 ? 0.24 : 0;
          course(x, c - half, lo, hi);
          x = half ? c + half : x;
        }
        course(x, right, lo, hi);
      }
    }
    f.band(at(-3, 0), at(11, 0), W, W + 0.13, ornate ? granite : deep);
    f.band(at(105, 0), at(108, 0), W, W + 0.12, deep);
    f.band(at(108, 0), at(113, 0), W, W + 0.24, red);
    // Barred openings to the basement.
    for (const x of arches) for (const e of [0.02, 0.62]) f.block(u(x) + e * wide, u(x) + (e + 0.36) * wide, z(-28), z(-14), W - 0.2, W + 0.02, dark);

    for (let i = 1; i < n - 1; i++) {
      const sill = at(124, i), head = at(171, i), to = at(206, i), pair = 23 * s;
      const small = flats.map((x): Hole => ({ u: u(x), w: narrow, lo: sill, hi: head, back: IN, sash: { cols: 2, rows: 2 } }));
      f.wall(at(111, i), to, W, red, [...arches.map((x): Hole => ({ u: u(x), w: wide, lo: sill, hi: to, back: IN })), ...small,
        ...(blank === undefined ? [] : [{ u: u(blank), w: narrow, lo: sill, hi: head, back: W - 0.12, fill: red }])]);
      for (const x of arches) {
        const a = u(x), b = a + wide - pair, v = IN + 0.05;
        f.wall(sill, to, v, deep, [a + 0.05, b - 0.05].map((e) => ({ u: e, w: pair, lo: sill + 0.02, hi: head, back: v - 0.2, sash: { cols: 2, rows: 2 } })), a, a + wide);
        for (const e of [a + 0.05, b - 0.05]) frame(e, pair, sill, head, v - 0.2, [], (sill + head) / 2);
        f.block(a, a + wide, head + 0.06, head + 0.2, v, v + 0.08, red);
        f.block(a - 0.1, a + wide + 0.1, sill - 0.16, sill, W, W + 0.12, sand);
      }
      for (const x of flats) {
        frame(u(x), narrow, sill, head, IN, [0.5], (sill + head) / 2);
        f.block(u(x) - 0.2, u(x) + narrow + 0.2, head, at(179, i), W, W + 0.1, deep);
        f.block(u(x) - 0.1, u(x) + narrow + 0.1, sill - 0.16, sill, W, W + 0.12, sand);
      }
    }
    const i = n - 1, sill = at(206, i), head = at(281, i), rise = 12 * k, hat = kit.bare ? n * S - 0.1 : z(296);
    f.wall(sill, hat, W, red, [...arches.map((x): Hole => ({ u: u(x), w: wide, lo: sill, hi: head, arch: rise, back: IN, sash: { cols: 3, rows: 3 } })),
      ...(door === undefined ? [] : [{ u: u(door) - wide / 2, w: wide, lo: sill, hi: head, arch: rise, back: IN, sash: { cols: 3, rows: 3 } }]),
      ...flats.map((x): Hole => ({ u: u(x), w: narrow, lo: at(208, i), hi: at(275, i), back: IN, sash: { cols: 2, rows: 3 } })),
      ...(blank === undefined ? [] : [{ u: u(blank), w: narrow, lo: at(208, i), hi: at(275, i), back: W - 0.12, fill: red }])]);
    for (const x of [...arches.map((x) => u(x)), ...(door === undefined ? [] : [u(door) - wide / 2])]) {
      frame(x, wide, sill, head - rise, IN, [0.33, 0.66], sill + (head - sill) * 0.6);
      f.block(x, x + wide, sill, sill + 0.16, IN, W + 0.06, sand);
      // The flat arch of brick over each window.
      const steps = 6, high = (t: number) => head - rise + rise * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2 * 0.9));
      for (let j = 0; j < steps; j++) {
        const [p, q] = [j / steps, (j + 1) / steps].map((t) => [x - 0.12 + t * (wide + 0.24), high(t) + 0.06]);
        f.bar(p[0], p[1], q[0], q[1], 0.36, W, W + 0.1, deep);
      }
    }
    for (const x of flats) {
      frame(u(x), narrow, at(208, i), at(275, i), IN, [0.5], at(250, i));
      f.block(u(x) - 0.2, u(x) + narrow + 0.2, at(275, i), at(283, i), W, W + 0.1, deep);
    }

    // Toothed quoins.
    const foot = at(116, 1), step = (hat - 0.1 - foot) / 12;
    quoins.forEach(([a, b], q) => {
      const bearing = u(b) - u(a), flip = q % 2;
      for (let j = 0; j < 12; j++) {
        const short = j % 2 ? 0.28 * bearing : 0, z0 = foot + j * step;
        const from = Math.max(left, u(a) + (flip ? short : 0)), to = Math.min(right, u(b) - (flip ? 0 : short));
        const [p, q, z1] = [from <= 0.1 ? left : from, to >= f.span - 0.1 ? right : to, z0 + step * 0.72];
        f.rect(p, q, z0, z1, W + 0.1, red);
        f.flat(p, q, W, W + 0.1, z1, red);
        f.flat(p, q, W, W + 0.1, z0, red, false);
        f.side(flip ? p : q, W, W + 0.1, z0, z1, red, flip ? -1 : 1);
      }
    });
    f.wall(hat, top, W, red);
    f.band(hat, attic(304), W, W + 0.13, deep);
    if (ornate) {
      if (!kit.bare) for (const x of [...arches.map((x) => u(x) + wide / 2), ...flats.map((x) => u(x) + narrow / 2), ...(blank === undefined ? [] : [u(blank) + narrow / 2]), ...(door === undefined ? [] : [u(door)])]) {
        const c = z(321), a = 31 * s, b = 13 * k;
        f.face([[x - a, c], [x, c - b], [x + a, c], [x, c + b]], W + 0.05, deep);
        f.face([[x - a * 0.4, c], [x, c - b * 0.45], [x + a * 0.4, c], [x, c + b * 0.45]], W + 0.09, dark);
        for (const [p, q] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
          const [x0, x1] = p < 0 ? [x - a, x] : [x, x + a], [h0, h1] = p < 0 ? [c, c + q * b] : [c + q * b, c];
          f.bar(x0, h0 - 0.05, x1, h1 - 0.05, 0.1, W, W + 0.11, red);
        }
      }
      f.band(attic(342), attic(347), W, W + 0.2, deep);
      f.band(attic(347), attic(353), W, W + 0.42, red);
      f.band(attic(353), attic(359), W, W + 0.6, deep);
    }
    f.parapet(W, kit.top, top, 0.45, red, ornate ? deep : tarred);
    for (const x of pipes) {
      const p = u(x);
      f.block(p - 0.07, p + 0.07, at(12, 0), hat - 0.2, W + 0.02, W + 0.2, copper);
      f.block(p - 0.18, p + 0.18, hat - 0.2, hat + 0.18, W, W + 0.32, copper);
    }
  };

  const seventh = kit.fronts.find((f) => f.faces(45, 10) && f.span > 50)!, king = kit.fronts.find((f) => f.faces(135, 10))!;
  const west = kit.fronts.find((f) => f.faces(225, 10) && f.span > 50)!;
  {
    const s = seventh.span / 1824, mid = (1176 - 264) * s;
    wing(seventh, { from: 264, s, arches: [424, 534, 644, 754, 864, 974, 1310, 1420, 1532, 1642, 1753, 1863], flats: [308, 2003], quoins: [[264, 303], [355, 396], [1058, 1092], [1260, 1295], [1955, 1997], [2048, 2088]], door: 1176, pipes: [] }, true);
    // The door: a round arch of sandstone up into the second storey, in rays of brick.
    const f = seventh, r = 36 * s, spring = z(126), foot = z(2), head = z(105);
    f.block(mid - r - 0.45, mid - r, 0.2, spring, 0.1, W + 0.4, sand);
    f.block(mid + r, mid + r + 0.45, 0.2, spring, 0.1, W + 0.4, sand);
    archivolt(f, mid, spring, r, r + 0.45, W, 0.4, sand);
    f.block(mid - r, mid + r, head, spring - 0.12, W, W + 0.36, sand);
    const fan = [[mid - r, spring - 0.12] as [number, number], ...Array.from({ length: 9 }, (_, j): [number, number] => [mid - Math.cos((Math.PI * j) / 8) * r, spring + Math.sin((Math.PI * j) / 8) * r])];
    f.face([fan[0], [mid + r, spring - 0.12], ...fan.slice(1).reverse()], W + 0.05, clear);
    for (const e of [-0.33, 0, 0.33]) f.block(mid + e * r * 2 - 0.05, mid + e * r * 2 + 0.05, spring - 0.12, spring + r * (e ? 0.72 : 0.97), W + 0.05, W + 0.16, green);
    for (let j = 0; j < 13; j++) {
      const t = -1.35 + (2.7 * j) / 12, out = j % 2 ? 1.05 : 1.6, w = 0.2;
      const spot = (q: number, side: number): [number, number] => [mid + Math.sin(t) * (r + q) + Math.cos(t) * side, spring + Math.cos(t) * (r + q) - Math.sin(t) * side];
      f.face([spot(0.5, -w * 0.7), spot(0.5, w * 0.7), spot(0.5 + out, w * 1.25), spot(0.5 + out, -w * 1.25)], W + 0.16, j === 6 ? sand : deep);
      for (const side of [-1, 1]) {
        const [a, b] = [spot(0.5, side * w * 0.7), spot(0.5 + out, side * w * 1.25)];
        f.quad([[a[0], W, a[1]], [b[0], W, b[1]], [b[0], W + 0.16, b[1]], [a[0], W + 0.16, a[1]]], deep, side < 0 ? 7 : 8, [[0, 0], [1, 0], [1, 0.2], [0, 0.2]]);
      }
    }
    for (let j = 0; j < 5; j++) f.block(mid - r - 0.7, mid + r + 0.7, -0.6, foot * (1 - j / 5), W, W + 0.5 + j * 0.34, granite);
    // Steps to a second, smaller door in the fourth bay.
    const side = (787 - 264) * s;
    for (let j = 0; j < 4; j++) f.block(side - 1.9, side + 1.9, -0.6, foot * (1 - j / 4), W, W + 0.4 + j * 0.32, granite);
  }
  {
    const s = king.span / 1889, split = (1452 - 253) * s;
    wing(cut(king, 0, split), { from: 253, s, arches: [399, 509, 619, 952, 1061, 1171, 1274], flats: [282, 747, 851, 1406], quoins: [], pipes: [264, 596, 1037, 1254] }, false, 1);
    wing(cut(king, split, king.span), { from: 1452, s, arches: [1605, 1714, 1825, 1934], flats: [1490, 2073], quoins: [[1455, 1482], [1534, 1560], [2039, 2066], [2116, 2142]], pipes: [1574, 1801, 2028] }, true);
    // The loading dock and its awning of corrugated iron, glazed in the middle.
    const f = king, from = 1.6, to = f.span - 0.9, reach = 4, bay = (to - from) / 17, high = z(74), low = z(60);
    f.block(from, to, -1.3, z(-1), W, W + 3.7, granite);
    for (let i = 0; i < 17; i++) {
      const a = from + i * bay, b = a + bay, glass = i > 4 && i < 11;
      f.quad([[a, W + reach, low], [b, W + reach, low], [b, W, high], [a, W, high]], glass ? clear : sheet, 7, [[a, 0], [b, 0], [b, 4], [a, 4]]);
      f.quad([[a, W + reach, low - 0.06], [b, W + reach, low - 0.06], [b, W, high - 0.06], [a, W, high - 0.06]], glass ? clear : steel, 8, [[a, 0], [b, 0], [b, 4], [a, 4]]);
      for (const e of i === 16 ? [a, b - 0.1] : [a]) {
        for (const [p, q] of [[high - 0.3, low - 0.24], [high + 1.7, low]] as const) f.quad([[e, W, p], [e, W + reach, q], [e, W + reach, q + 0.13], [e, W, p + 0.13]], steel, kit.heading(f.dir), [[0, 0], [4, 0], [4, 0.1], [0, 0.1]]);
        f.block(e, e + 0.1, high - 0.3, high + 1.9, W, W + 0.12, steel);
      }
    }
    f.block(from, to, low - 0.2, low + 0.06, W + reach - 0.08, W + reach + 0.04, steel);
    for (const up of [0.35, 0.7, 1.05]) f.block(from, to, z(-1) + up, z(-1) + up + 0.05, W + 3.52, W + 3.57, steel);
    for (let i = 0; i <= 26; i++) f.block(from + (i * (to - from - 0.07)) / 26, from + (i * (to - from - 0.07)) / 26 + 0.07, z(-1), z(-1) + 1.1, W + 3.5, W + 3.6, steel);

    // BAKER & HAMILTON SINCE 1849, on an iron frame.
    const size = 2.15, text = "BAKER & HAMILTON", since = "SINCE 1849", long = letters(f, text, 0, 0, size, 0, white, false), a = f.span - long - 2.4, b = a + long;
    const v = -1.5, base = kit.top, peak = kit.deck + 4.7, floor = kit.deck;
    if (!kit.bare) {
      for (let i = 0; i <= 14; i++) {
        const u = a - 0.2 + (i * (long + 0.3)) / 14;
        f.block(u, u + 0.1, base, peak, v - 0.1, v, iron);
        if (i % 2 === 0) for (const h of [peak - 0.4]) f.quad([[u, v, h], [u, v - (h - floor) * 0.55, floor], [u, v - (h - floor) * 0.55 - 0.14, floor], [u, v - 0.14, h]], iron, kit.heading(f.dir), [[0, 0], [1, 0], [1, 1], [0, 1]]);
        if (i < 14) {
          const next = u + (long + 0.3) / 14, turn = i % 2;
          for (const [p, q] of [[floor + 0.1, floor + 1.35]]) f.bar(u, turn ? p : q, next, turn ? q : p, 0.09, v - 0.08, v - 0.02, iron);
        }
      }
      for (const h of [0.1, 1.35, 2.42, peak - floor - 0.1]) f.block(a - 0.2, b + 0.2, floor + h, floor + h + 0.1, v - 0.1, v, iron);
      letters(f, text, a, peak - size - 0.02, size, v + 0.06, scarlet);
      letters(f, since, a + (long - letters(f, since, 0, 0, 0.95, 0, white, false)) / 2, floor + 1.42, 0.95, v + 0.06, scarlet);
    }
  }
  // Townsend, in three pieces: the map brings the bay of the awning forward.
  const [near, porch, far] = kit.fronts.filter((f) => f.faces(315, 10) && f.span > 10).sort((a, b) => a.a[0] * a.dir[0] + a.a[1] * a.dir[1] - b.a[0] * b.dir[0] - b.a[1] * b.dir[1]);
  const s = 0.04595, seam = 219 + near.span / s;
  wing(near, { from: 219, s, arches: [360, 468, 577, 684], flats: [249], blank: 824, quoins: [[219, 245], [296, 322], [792, 820], [868, 896]], pipes: [331, 554, 776] }, true);
  wing(porch, { from: seam, s, arches: [1009, 1110, 1218, 1326], flats: [seam + 16, seam + porch.span / s - 56], quoins: [], pipes: [1091, 1305] }, false);
  wing(far, { from: seam + porch.span / s, s, arches: [1656, 1763, 1871], flats: [1555, 2013], quoins: [], pipes: [1741, 2068] }, false);
  for (const f of kit.fronts) if (f.span < 6) {
    f.wall(-1.3, rim, W, red);
    f.band(attic(296), attic(304), W, W + 0.13, deep);
    f.parapet(W, kit.top, rim, 0.45, red, tarred);
  }
  {
    // The awning of green glass on steel columns, over two flights of steps.
    const f = porch, lo = z(99), hi = z(109), reach = 2.7, cols = 5;
    for (const [a, b, v0, v1, p, q] of [[0.4, f.span - 0.4, W, W + reach, lo + 0.25, hi]] as const) {
      f.quad([[a, v1, q], [b, v1, q], [b, v0, p], [a, v0, p]], clear, 7, [[a, 0], [b, 0], [b, 3], [a, 3]]);
      f.quad([[a, v1, q - 0.08], [b, v1, q - 0.08], [b, v0, p - 0.08], [a, v0, p - 0.08]], clear, 8, [[a, 0], [b, 0], [b, 3], [a, 3]]);
      f.block(a, b, q - 0.18, q + 0.04, v1 - 0.06, v1 + 0.06, green);
    }
    for (let i = 0; i <= 20; i++) {
      const u = 0.4 + (i * (f.span - 0.9)) / 20;
      f.quad([[u, W, lo + 0.05], [u, W + reach, hi - 0.24], [u, W + reach, hi - 0.1], [u, W, lo + 0.22]], green, kit.heading(f.dir), [[0, 0], [3, 0], [3, 0.1], [0, 0.1]]);
    }
    for (let i = 0; i < cols; i++) {
      const u = 1.2 + (i * (f.span - 2.6)) / (cols - 1);
      f.block(u, u + 0.2, -0.6, z(130), W + 1.5, W + 1.7, dark);
    }
    const c = ((1110 + 1284) / 2 - seam) * s, wide = 4.2;
    for (let j = 0; j < 6; j++) f.block(c - wide, c + wide, -0.6, z(0) * (1 - j / 6), W, W + 0.5 + j * 0.34, granite);
    for (const e of [c - wide - 0.1, c, c + wide]) f.block(e, e + 0.08, 0.4, z(0) + 0.95, W + 0.4, W + 0.48, steel);
    // Ramps climb to the doors from either side, behind steel panels.
    for (const [g, from, to, up] of [[near, 9, near.span - 0.8, 1], [far, 0.8, 21, 0]] as const) {
      const tall = 1.05, p = up ? -0.2 : z(0), q = up ? z(0) : -0.2;
      g.bar(from, p - 0.9, to, q - 0.9, 0.95, W, W + 1.55, granite);
      g.bar(from, p, to, q, 0.5, W + 1.5, W + 1.56, steel);
      g.bar(from, p + tall, to, q + tall, 0.07, W + 1.5, W + 1.56, steel);
      for (let i = 0; i <= 14; i++) {
        const t = i / 14, u = from + t * (to - from - 0.07), h = p + (q - p) * t;
        g.block(u, u + 0.07, Math.max(-0.6, h - 0.6), h + tall, W + 1.48, W + 1.58, steel);
      }
    }
  }
  {
    // The plain west wall, with the name painted across it.
    const f = west, sw = f.span / 1811, u = (x: number) => (x - 186) * sw, pairs = [246, 356, 455, 681, 789, 1124, 1342, 1450, 1681, 1792, 1901], odd: [number, number][] = [[583, 30], [1014, 44], [1238, 42], [1571, 40]];
    const row = (lo: number, hi: number, i: number): Hole[] => [...pairs.map((x): [number, number] => [x, 48]), ...odd].map(([x, w]) => (
      { u: u(x), w: w * sw, lo: at(lo, i), hi: at(hi, i), back: IN, sash: { cols: w > 45 ? 2 : 3, rows: 2 } }));
    for (let i = 0; i < n; i++) {
      const [lo, hi] = i === 0 ? [14, 63] : i === n - 1 ? [212, 256] : [120, 164], from = i ? at(i === n - 1 ? 206 : 111, i) : -1.3;
      f.wall(from, i === n - 1 ? (kit.bare ? n * S - 0.1 : z(283)) : at(i ? 206 : 111, i), W, red, row(lo, hi, i));
      for (const x of pairs) {
        f.block(u(x) - 0.35, u(x) + 48 * sw + 0.35, at(hi, i), at(hi, i) + 0.18, W, W + 0.12, green);
        if (!kit.bare) f.block(u(x + 24) - 0.07, u(x + 24) + 0.07, at(lo, i), at(hi, i), IN, IN + 0.12, green);
      }
    }
    f.band(z(-3), z(8), W, W + 0.1, deep);
    const from = kit.bare ? n * S - 0.1 : z(283);
    f.wall(from, rim, W, red);
    f.parapet(W, kit.top, rim, 0.45, red, tarred);
    if (!kit.bare) {
      f.band(z(283), z(286), W, W + 0.06, deep);
      const size = 36 * k, text = "BAKER & HAMILTON", places = [246, 344, 445, 541, 641, 0, 830, 0, 1016, 1118, 1216, 1318, 1395, 1493, 1590, 1694];
      [...text].forEach((sign, i) => { if (sign !== " ") letters(f, sign, u(places[i]), z(290), size, W + 0.05, white); });
      letters(f, "SINCE", u(1840), z(309), 15 * k, W + 0.05, white);
      letters(f, "1849", u(1846), z(290), 15 * k, W + 0.05, white);
    }
    // Two smaller doors with hoods.
    f.block(u(898), u(954), z(-20), at(24, 0), W, W + 0.08, green);
    f.block(u(868), u(982), at(40, 0), at(44, 0), W, W + 1.3, green);
  }
}

/**
 * 135 Townsend, SAP's: a warehouse of 1911 in the South End district. After
 * the measured elevations in its office allocation file (2014.1315OFA, sheet
 * A3.11): five storeys of concrete under scored stucco, five bays of paired
 * steel sash, a plain box cornice, two iron escapes with ladders to the roof,
 * and the black steel shopfronts the file proposed. The rear is drawn with
 * its one escape. The pale paint is the drawing's; the party walls are plain.
 */
function storage(kit: Kit) {
  const pale = stone(0xd6d4ce), grey = stone(0xaaaaa7), trim = stone(0xc4c2bc), black = metal(0x2b2e30), frame = metal(0x3a4144), pipe = metal(0xb5b3ad);
  const W = 0.5, rim = kit.deck + 0.1, k = rim / 72.5, h = levels(kit, [0, 16, 28.67, 41.33, 54, kit.top / k].map((z) => z * k)), z = (feet: number) => h(feet * k);
  for (const f of kit.fronts) {
    if (!f.faces(315) && !f.faces(135)) {
      f.wall(-1.3, rim, 0.35, trim);
      f.parapet(0.35, kit.top, rim, 0.3, trim, tarred);
      continue;
    }
    const front = f.faces(315), s = f.span / 555, [left, right] = f.ends(W);
    const windows = [35, 139, 245, 350, 455].flatMap((x) => [x, x + 36]);
    const last = kit.bare ? kit.top + 0.02 : 66.6 * k;
    for (const [i, floor] of [16, 28.67, 41.33, 54].entries()) {
      const lo = z(floor + 2.7), hi = z(floor + 10);
      f.wall(z(floor), i < 3 ? z([28.67, 41.33, 54][i]) : last, W, pale, windows.map((x) => ({ u: x * s, w: 29 * s, lo, hi, back: 0.22, sash: { cols: 4, rows: 5 } })));
      for (let j = 0; j < 5; j++) f.block(windows[2 * j] * s - 0.1, (windows[2 * j + 1] + 29) * s + 0.1, lo - 0.14, lo, W, W + 0.12, trim);
      // The stucco is scored in broad courses.
      if (!kit.bare) for (const at of [floor + 0.6, floor + 11.4]) f.rect(left, right, z(at) - 0.025, z(at) + 0.025, W + 0.015, trim);
    }
    f.wall(last, rim, W, pale);
    const escape = (x: number) => {
      const u = x * s, w = 84 * s;
      f.fireEscape(u, w, [16.6, 28.9, 41.6, 54.2].map(z), W, iron);
      const ladder = u + w * (x < 200 ? 0.78 : 0.14);
      for (const e of [ladder, ladder + 0.44]) f.block(e, e + 0.05, z(54.2), rim + 1.2, W + 1, W + 1.05, iron);
      for (let t = z(54.2) + 0.3; t < rim + 1.1; t += 0.32) f.block(ladder, ladder + 0.48, t, t + 0.035, W + 1.01, W + 1.04, iron);
      for (const e of [ladder, ladder + 0.44]) f.block(e, e + 0.05, rim + 1.15, rim + 1.2, W - 0.5, W + 1.05, iron);
    };
    if (front) {
      const doors: [number, number, boolean][] = [[22, 82, true], [121, 96, false], [231, 94, false], [339, 95, false], [452, 82, true]];
      f.wall(-1.3, z(14.3), W, grey, doors.map(([x, w]) => ({ u: x * s, w: w * s, lo: 0, hi: z(13.2), back: 0.16 })));
      f.wall(z(14.3), z(16), W, grey);
      for (const [x, w, entry] of doors) {
        const a = x * s, b = a + w * s, split = z(9.6);
        f.glaze({ u: a, w: b - a, lo: z(10.4), hi: z(13.2), back: 0.16, sash: { cols: 4, rows: 1, shop: true } });
        f.block(a, b, split, z(10.4), 0.16, 0.3, black);
        f.glaze({ u: a, w: b - a, lo: entry ? 0.1 : 0.55, hi: split, back: 0.16, sash: { cols: entry ? 4 : 3, rows: 1, shop: true } });
        if (!entry) f.block(a, b, 0, 0.55, 0.16, 0.28, black);
        for (const e of entry ? [0, 0.36, 0.66, 1] : [0, 0.34, 0.66, 1]) f.block(a + e * (b - a - 0.08), a + e * (b - a - 0.08) + 0.08, 0, z(13.2), 0.16, 0.3, black);
      }
      f.band(z(14.3), z(14.9), W, W + 0.14, trim);
      f.band(z(17.6), z(18.1), W, W + 0.16, trim);
      f.band(z(18.1), z(18.6), W, W + 0.3, pale);
      // The box cornice.
      const base = kit.bare ? kit.top + 0.02 : 67.2 * k, tall = rim - base;
      f.band(base, base + tall * 0.18, W, W + 0.28, trim);
      f.band(base + tall * 0.18, base + tall * 0.34, W, W + 0.52, pale);
      f.band(base + tall * 0.34, base + tall * 0.94, W, W + 0.82, pale);
      f.band(base + tall * 0.94, rim, W, W + 0.95, trim);
      f.parapet(W + 0.3, kit.top, rim, 0.7, pale, trim);
      escape(25);
      escape(447);
      f.block(5 * s, 5 * s + 0.13, 0.4, last, W, W + 0.15, pipe);
    } else {
      const doors: [number, number][] = [[22, 82], [129, 82], [237, 82], [345, 82], [452, 82]];
      f.wall(-1.3, z(16), W, pale, doors.map(([x, w], i) => ({ u: x * s, w: w * s, lo: i === 4 ? z(3) : 0.2, hi: z(13.4), back: 0.18, sash: { cols: i === 4 ? 6 : 3, rows: i === 4 ? 4 : 3, shop: i < 4 } })));
      for (const [x, w] of doors.slice(1, 4)) f.block(x * s, (x + w) * s, z(9.3), z(10.2), 0.18, W - 0.05, frame);
      f.parapet(W, kit.top, rim, 0.4, pale, tarred);
      escape(445);
    }
  }
}

/**
 * 525 20th, Gusto's: the machine shop of the Union Iron Works at Pier 70, two
 * brick sheds of 1885 and 1886 that a concrete hall joined in 1914. After the
 * photographs, plan and part elevation in the Port's file (2013.1168E). On
 * 20th Street the west shed has two rows of small arched windows, mostly in
 * threes, the east one a single great arch to a bay; between them stands the
 * pale hall with its round portal, sash in threes and shields under the
 * parapet. Pilasters and cream rain pipes mark the bays, courses of brick step
 * out under the eaves, and each end is a broad gable with arched windows.
 *
 * The map gives the whole building one flat height, so the walls are drawn a
 * third too tall and only the two ends of the pitched, corrugated roof are
 * there, half its length: the middle stays flat and clear for the logos. The
 * east gable and the south wall are guesses after the west and north ones.
 */
function shipyard(kit: Kit) {
  const red = brick(0x8f4e3b), deep = brick(0x7a4032), white = stone(0xdedbd0), lime = stone(0xcfcbbf), cream = metal(0xcbbd97), dark = metal(0x2f3437), sheet = metal(0x9c988d), board = metal(0xa98d6b), clear = metal(0x4d5a60), shed = metal(0x6f726f);
  const W = 0.6, IN = 0.22, rim = kit.deck + 0.1, k = 0.4, S = kit.storey, n = kit.floors, foot = 0.3055, hat = 11.6;
  const [north, west, , east] = [356, 266, 176, 86].map((way) => kit.fronts.find((f) => f.faces(way, 12))!);

  const arched = (u: number, w: number, lo: number, hi: number, rows: number, cols = 2): Hole => ({ u, w, lo, hi, arch: w / 2, back: IN, sash: { cols, rows } });
  const threes = (f: Front, a: number, bay: number, count = 3) => {
    const w = 1.02, gap = (bay - 1.5 - count * w) / (count + 1), us = Array.from({ length: count }, (_, i) => a + 0.75 + gap + i * (w + gap));
    if (kit.bare) return Array.from({ length: n }, (_, i) => us.map((u) => arched(u, w, (i + 0.18) * S, (i + 0.84) * S, 4)));
    return [us.map((u) => arched(u, w, 1.5 * k, 12 * k, 5)), us.map((u) => arched(u, w, 19 * k, 27.4 * k, 5))];
  };
  /** Heads and sills of a row of arched windows. */
  const dress = (f: Front, holes: Hole[]) => {
    for (const { u, w, lo, hi } of holes) {
      archivolt(f, u + w / 2, hi - w / 2, w / 2, w / 2 + (w > 2 ? 0.4 : 0.22), W, 0.07, deep, Math.PI / 2, w > 2 ? 8 : 4);
      f.block(u - 0.08, u + w + 0.08, lo - 0.14, lo, W, W + 0.1, deep);
      if (w > 2 && !kit.bare) for (const e of [0.26, 0.74]) f.block(u + e * w - 0.05, u + e * w + 0.05, lo, hi - w * 0.12, IN, IN + 0.1, dark);
    }
  };
  const eaves = (f: Front, from: number, to: number) => {
    // Brick stepping out under the gutter, over a row of small vents.
    for (const [lo, hi, out] of [[hat, hat + 0.2, 0.1], [hat + 0.85, hat + 1.05, 0.12], [hat + 1.25, hat + 1.5, 0.24], [hat + 1.5, hat + 1.8, 0.4], [hat + 1.8, rim - 0.2, 0.56]])
      f.block(from, to, lo, hi, W, W + out, lo > hat + 1.6 ? red : deep);
    f.block(from, to, rim - 0.2, rim, W, W + 0.7, shed);
  };
  const shaft = (f: Front, u: number, wide = 0.75) => {
    f.block(u - wide / 2, u + wide / 2, -1.3, hat + 0.2, W, W + 0.2, red);
    f.block(u - wide / 2 - 0.12, u + wide / 2 + 0.12, hat + 0.2, hat + 0.5, W, W + 0.32, deep);
    f.block(u - wide / 2 - 0.22, u + wide / 2 + 0.22, hat + 0.5, hat + 0.85, W, W + 0.42, red);
  };
  const pipe = (f: Front, u: number) => {
    f.block(u - 0.06, u + 0.06, 0.2, 5.2, W + 0.2, W + 0.34, cream);
    f.block(u - 0.13, u + 0.13, 5.2, 5.6, W + 0.2, W + 0.42, cream);
  };
  const run = (f: Front, from: number, to: number, bays: number, kind: "threes" | "great", odd: number[] = []) => {
    const bay = (to - from) / bays, rows: Hole[][] = kind === "threes" ? Array.from({ length: kit.bare ? n : 2 }, () => []) : [[]];
    for (let i = 0; i < bays; i++) {
      const a = from + i * bay;
      if (kind === "great") rows[0].push(arched(a + bay / 2 - 1.8, 3.6, 4 * k, 23.6 * k, 7, 6));
      else threes(f, a, bay, odd.includes(i) ? 4 : 3).forEach((row, j) => rows[j].push(...row));
    }
    const [left, right] = f.ends(W), a = from < 0.1 ? left : from, b = to > f.span - 0.1 ? right : to;
    rows.forEach((row, i) => {
      const edge = (j: number) => (j === 0 ? -1.3 : j === rows.length ? (kit.bare ? kit.top : hat) : kit.bare ? j * S : 15.5 * k);
      f.wall(edge(i), edge(i + 1), W, red, row, a, b);
      dress(f, row);
    });
    f.wall(kit.bare ? kit.top : hat, rim, W, red, [], a, b);
    if (!kit.bare) {
      eaves(f, a, b);
      if (kind === "threes") f.block(a, b, 17.6 * k, 18.1 * k, W, W + 0.08, deep);
    }
    for (let i = 0; i <= bays; i++) {
      const u = Math.max(a + 0.4, Math.min(b - 0.4, from + i * bay));
      if (!kit.bare) {
        shaft(f, u);
        if (i && i < bays) pipe(f, u);
        for (const e of [0.3, 0.5, 0.7]) if (i < bays) f.rect(u + e * bay - 0.14, u + e * bay + 0.14, hat + 0.32, hat + 0.6, W + 0.03, dark);
      }
    }
    f.parapet(W, kit.top, rim, 0.4, red, shed);
  };

  /** The gable: brick below, boarded in the middle, four arched windows. */
  const gable = (f: Front, high: number) => {
    const c = f.span / 2, rise = (u: number) => rim + 0.1 + (high - rim - 0.1) * (1 - Math.abs(u - c) / c), [a, b] = f.ends(W);
    const low = rim + 0.75, windows: [number, number, number][] = [[c - 5.6, 2.1, 2.7], [c - 2.6, 2.2, 3.75], [c + 0.4, 2.2, 3.75], [c + 3.5, 2.1, 2.7]];
    const holes = windows.map(([u, w, tall]) => ({ u, w, lo: low, hi: low + tall, arch: w / 2, back: W - 0.2, ...(kit.bare ? { fill: clear } : { sash: { cols: 4, rows: 6 } }) }));
    f.gable([[a, rim + 0.1], [c, high], [b, rim + 0.1]], rim, W - 0.02, 0.4, red, shed);
    // The boarding stands just clear of the brick, cut round the glass.
    const from = c - 8.2, to = c + 7.6, steps = 24, edges = [...new Set([from, to, c, ...windows.flatMap(([u, w]) => Array.from({ length: 9 }, (_, i) => u + w / 2 - (Math.cos((Math.PI * i) / 8) * w) / 2)), ...Array.from({ length: steps }, (_, i) => from + (i * (to - from)) / steps)])].sort((p, q) => p - q);
    for (let i = 1; i < edges.length; i++) {
      const [p, q] = [edges[i - 1], edges[i]], hole = windows.find(([u, w]) => (p + q) / 2 > u && (p + q) / 2 < u + w);
      if (q - p < 0.001) continue;
      const roof = (u: number) => rise(u) - 0.02;
      if (!hole) { f.face([[p, rim + 0.05], [q, rim + 0.05], [q, roof(q)], [p, roof(p)]], W + 0.06, board); continue; }
      const [u, w, tall] = hole, head = (x: number) => low + tall - w / 2 + Math.sqrt(Math.max(0, (w / 2) ** 2 - (x - u - w / 2) ** 2));
      f.face([[p, rim + 0.05], [q, rim + 0.05], [q, low], [p, low]], W + 0.06, board);
      f.face([[p, head(p)], [q, head(q)], [q, roof(q)], [p, roof(p)]], W + 0.06, board);
    }
    for (const hole of holes) {
      f.glaze({ ...hole, back: W + 0.02 });
      archivolt(f, hole.u + hole.w / 2, hole.hi - hole.w / 2, hole.w / 2, hole.w / 2 + 0.16, W + 0.06, 0.06, dark, Math.PI / 2, 8);
      for (const e of [hole.u - 0.12, hole.u + hole.w]) f.block(e, e + 0.12, hole.lo, hole.hi - hole.w / 2, W + 0.06, W + 0.12, dark);
      f.block(hole.u - 0.12, hole.u + hole.w + 0.12, hole.lo - 0.14, hole.lo, W + 0.06, W + 0.16, board);
    }
  };
  const end = (f: Front, high: number) => {
    const span = f.span, u = (x: number) => (x / 42.3) * span, [a, b] = f.ends(W);
    const pairs = [1.6, 3.35, 6.1, 7.85, 10.6, 12.35], greats: [number, number][] = [[15.2, 3.9], [21, 3.9], [26.8, 3.9], [32.4, 2.6], [36.2, 2.6]];
    if (kit.bare) {
      for (let i = 0; i < n; i++) f.wall(i ? i * S : -1.3, i === n - 1 ? rim : (i + 1) * S, W, red, [...pairs, 16.6, 22.4, 28.2, 33, 36.8, 40].map((x) => arched(u(x), 1.1, (i + 0.18) * S, (i + 0.82) * S, 4)));
    } else {
      const low = pairs.map((x) => arched(u(x), 1.05, 0.9, 10 * k, 4)), upper = [...pairs, 39.8].map((x) => arched(u(x), 1.05, 18 * k, 27.4 * k, 5));
      const tall = greats.map(([x, w]): Hole => ({ ...arched(u(x), w, 0.2, w > 3 ? 21.5 * k : 20.5 * k, 7, w > 3 ? 6 : 4) })), c = u(14.4), d = u(39.2);
      f.wall(-1.3, 14 * k, W, red, low, a, c);
      f.wall(14 * k, hat, W, red, upper.slice(0, 6), a, c);
      f.wall(-1.3, hat, W, red, tall, c, d);
      f.wall(-1.3, hat, W, red, upper.slice(6), d, b);
      f.wall(hat, rim, W, red);
      dress(f, [...low, ...upper, ...tall]);
      eaves(f, a, b);
      for (const x of [a + 0.4, c, d, b - 0.4]) shaft(f, x, 0.6);
    }
    gable(f, high);
  };

  // 20th Street, from the east shed on the left to the west one.
  const scale = north.span / (483.2 * foot), hall: [number, number] = [196.2 * foot * scale, 279.2 * foot * scale];
  run(north, 0, hall[0], 11, "great");
  run(north, hall[1], north.span, 12, "threes", [3, 7]);
  {
    const f = north, u = (feet: number) => hall[0] + feet * foot * scale, V = W + 0.32, top = rim + 1.9;
    const lights = [7, 13.7, 20.5, 57.3, 64, 70.8].map((x) => ({ u: u(x), w: 5.2 * foot * scale }));
    const portal: Hole = { u: u(32), w: 19.4 * foot * scale, lo: 0.05, hi: 29.6 * k, arch: (19.4 * foot * scale) / 2, back: 0.5, sash: { cols: 8, rows: 8, shop: true } };
    const strip = (lo: number, hi: number, a: number, b: number, holes: Hole[]) => f.wall(lo, hi, V, white, holes, a, b);
    const [a, p, q, b] = [u(0), u(30.5), u(52.9), u(83)];
    for (const [from, to, side] of [[a, p, lights.slice(0, 3)], [q, b, lights.slice(3)]] as const) {
      if (kit.bare) for (let i = 0; i < n; i++) strip(i ? i * S : -1.3, i === n - 1 ? rim : (i + 1) * S, from, to, side.map((l) => ({ ...l, lo: (i + 0.16) * S, hi: (i + 0.84) * S, back: 0.5 })));
      else {
        strip(-1.3, 10.6 * k, from, to, side.map((l, i) => ({ ...l, lo: i === 1 ? 1.1 : 0.1, hi: 9.9 * k, back: 0.5, sash: { cols: 3, rows: 5 } })));
        strip(10.6 * k, 18 * k, from, to, [{ u: side[0].u, w: side[2].u + side[2].w - side[0].u, lo: 11.2 * k, hi: 16.6 * k, back: V - 0.16, fill: lime }]);
        strip(18 * k, rim, from, to, side.map((l) => ({ ...l, lo: 19 * k, hi: 30 * k, back: 0.5, sash: { cols: 4, rows: 6 } })));
        for (const l of side) f.block(l.u - 0.05, l.u + l.w + 0.05, 19 * k - 0.16, 19 * k, V, V + 0.12, lime);
      }
    }
    strip(-1.3, rim, p, q, [portal]);
    archivolt(f, portal.u + portal.w / 2, portal.hi - portal.arch!, portal.w / 2, portal.w / 2 + 0.36, V, 0.18, lime, Math.PI / 2, 14);
    for (const e of [portal.u - 0.36, portal.u + portal.w]) f.block(e, e + 0.36, 0, portal.hi - portal.arch!, V, V + 0.18, lime);
    if (!kit.bare) for (const e of [0.25, 0.5, 0.75]) f.block(portal.u + e * portal.w - 0.07, portal.u + e * portal.w + 0.07, 0.05, portal.hi - (e === 0.5 ? 0.1 : 0.55), 0.5, 0.64, dark);
    if (!kit.bare) for (const h of [7, 14, 20.5]) f.block(portal.u, portal.u + portal.w, h * k, h * k + 0.12, 0.5, 0.62, dark);
    for (const [u0, face] of [[a, -1], [b, 1]] as const) f.side(u0, 0, V, -1.3, top, white, face);
    // Broad piers, the entablature and the shields on it.
    for (const [x, w] of [[1.2, 4.6], [26.6, 3.6], [53.2, 3.6], [77.2, 4.6]]) f.block(u(x), u(x + w), -1.3, 30.6 * k, V, V + 0.16, white);
    f.wall(rim, top, V, white, [], a, b);
    f.block(a - 0.1, b + 0.1, 30.6 * k, 31.4 * k, V, V + 0.26, lime);
    f.block(a - 0.2, b + 0.2, rim + 0.35, rim + 0.7, V, V + 0.4, white);
    f.block(a - 0.35, b + 0.35, rim + 0.7, rim + 1.1, V, V + 0.7, white);
    f.block(a - 0.45, b + 0.45, rim + 1.1, rim + 1.25, V, V + 0.8, lime);
    f.block(a, b, rim, top, V - 0.5, V - 0.02, white);
    f.block(a - 0.05, b + 0.05, top, top + 0.14, V - 0.55, V + 0.06, lime);
    for (const x of [4.1, 28.4, 54.9, 79.4]) {
      const c = u(x), h = 31.6 * k, r = 0.62;
      f.face([[c, h - 1], [c + r * 0.72, h - 0.2], [c + r, h + 0.7], [c + r * 0.7, h + 1.25], [c - r * 0.7, h + 1.25], [c - r, h + 0.7], [c - r * 0.72, h - 0.2]], V + 0.34, white);
      f.face([[c, h - 0.6], [c + r * 0.45, h], [c + r * 0.6, h + 0.65], [c, h + 0.95], [c - r * 0.6, h + 0.65], [c - r * 0.45, h]], V + 0.42, lime);
    }
  }
  const south = kit.fronts.find((f) => f.faces(176, 12))!;
  run(south, 0, south.span, 27, "great");

  // The roofs over the two sheds, ridge, raised skylight and all.
  const high = rim + 6, c = west.span / 2, long = 37;
  end(west, high);
  end(east, high);
  if (kit.bare) return;
  for (const f of [west, east]) {
    const glassy = metal(0x8fa0a5), wall = metal(0x5d6366), lift = 1.25, half = 2.9;
    const slope = (u: number) => rim + 0.16 + (high - rim - 0.1) * (1 - Math.abs(u - c) / c);
    for (const [a, b] of [[-0.55, c], [f.span + 0.55, c]]) {
      const turn = 7, z0 = rim + 0.02;
      f.quad([[a, 0.62, z0], [a, -long, z0], [b, -long, high + 0.14], [b, 0.62, high + 0.14]], sheet, turn, [[0, 0], [long, 0], [long, c], [0, c]]);
      // A strip of skylights halfway up.
      const [p, q] = [a + (b - a) * 0.4, a + (b - a) * 0.56], over = 0.1;
      for (let i = 0; i < 4; i++) f.quad([[p, -4 - i * 8, slope(p) + over], [p, -10.5 - i * 8, slope(p) + over], [q, -10.5 - i * 8, slope(q) + over], [q, -4 - i * 8, slope(q) + over]], glassy, turn, [[0, 0], [6, 0], [6, 3], [0, 3]]);
    }
    kit.solid(f, [c - half, c + half], [-long + 3, -5], slope(c - half) - 0.3, high + lift, wall, sheet);
    for (const e of [c - half - 0.25, c + half]) f.flat(e, e + 0.25, -long + 2.8, -4.8, high + lift, sheet);
    // Inside the yard the shed ends in steel and glass.
    const back = -long;
    f.quad([[0, back, kit.top], [f.span, back, kit.top], [f.span, back, rim], [0, back, rim]], wall, kit.heading([-f.n[0], -f.n[1]]), [[0, 0], [40, 0], [40, 1], [0, 1]]);
    f.face([[0, rim], [f.span, rim], [c, high + 0.14]], back, wall);
    for (let i = 1; i < 14; i++) {
      const u = (i * f.span) / 14, w = f.span / 14 - 0.3;
      const tall = Math.min(slope(u), slope(u - w)) - kit.deck - 0.5;
      if (tall > 0.5) f.quad([[u, back - 0.04, kit.deck + 0.25], [u - w, back - 0.04, kit.deck + 0.25], [u - w, back - 0.04, slope(u - w) - 0.3], [u, back - 0.04, slope(u) - 0.3]], glassy, kit.heading([-f.n[0], -f.n[1]]), [[0, 0], [2, 0], [2, 2], [0, 2]]);
    }
    for (const v of [-8, -18.5, -29]) kit.solid(f, [c - 0.5, c + 0.5], [v - 0.5, v + 0.5], high + lift, high + lift + 0.9, shed, shed, 0.15);
  }
}

/**
 * 433 California, the Insurance Exchange: Willis Polk, 1913. From written
 * descriptions only (the San Francisco Call of 1912 among them): eleven
 * storeys of cream terracotta on a steel frame, a ground floor of marble and
 * stone, a Corinthian order three storeys tall under a cornice of its own, a
 * plain shaft and a classical cornice, all made to match the Merchants
 * Exchange next door. The bays, the exact colour and the plain rear walls are
 * guesses. The map has a twelfth floor, which an opened office gets too.
 */
function exchange(kit: Kit) {
  const cream = stone(0xcdc3ad), trim = stone(0xdad1bd), marble = stone(0xb5afa3), plain = brick(0xb09f86), carve = 0xd2c8b3, bronze = metal(0x3b352c);
  const W = 0.3, rim = kit.deck + 0.1, many = kit.bare ? 7 : 6, floors = [0, 6.2, 10.2, 14.2, 18.6, ...Array.from({ length: many }, (_, i) => 18.6 + ((i + 1) * 24) / many), kit.top];
  const h = levels(kit, floors), attic = floors[floors.length - 2];

  const wall = (f: Front, bays: number, columns: boolean, door = -1) => {
    const [left, right] = f.ends(W), edge = 0.85, pitch = (f.span - 2 * edge) / bays;
    const mids = Array.from({ length: bays }, (_, i) => edge + (i + 0.5) * pitch), lines = Array.from({ length: bays + 1 }, (_, i) => edge + i * pitch);
    const wide = Math.min(3, pitch - 1.7), one = Math.min(1.35, (pitch - 1.7) / 2);

    f.wall(-1.3, h(6.2), W, marble, mids.map((c, i) => ({ u: c - wide / 2 - 0.15, w: wide + 0.3, lo: i === door ? 0.1 : 0.9, hi: h(4.9), back: 0.06, sash: { cols: 3, rows: 2, shop: true } })));
    for (const c of mids) {
      f.block(c - wide / 2 - 0.15, c + wide / 2 + 0.15, h(3.5), h(3.72), 0.06, 0.2, bronze);
      f.block(c - 0.24, c + 0.24, h(4.8), h(5.55), W, W + 0.24, trim);
    }
    // Joints in the stone, between the openings.
    for (let j = 0; j < 7; j++) for (let i = 0; i <= bays; i++) {
      const a = i ? mids[i - 1] + wide / 2 + 0.2 : left, b = i < bays ? mids[i] - wide / 2 - 0.2 : right;
      f.block(a, b, h(0.95 + j * 0.62), h(0.95 + j * 0.62) + 0.52, W, W + 0.08, marble);
    }
    f.band(-1.3, 0.8, W, W + 0.18, marble);
    f.band(h(5.5), h(5.75), W, W + 0.2, trim);
    f.band(h(5.75), h(6.2), W, W + 0.5, trim);
    if (door >= 0) {
      const c = mids[door], w = wide / 2 + 0.25;
      for (const side of [-1, 1]) {
        const u = c + side * (w + 0.25);
        f.block(u - 0.27, u + 0.27, 0, 0.8, W, W + 0.7, marble);
        column(f, u, 0.22, 0.8, h(4.5), W + 0.4, trim);
        f.block(u - 0.3, u + 0.3, h(4.5), h(4.8), W, W + 0.72, trim);
      }
      f.block(c - w - 0.6, c + w + 0.6, h(4.8), h(5.3), W, W + 0.76, trim);
      f.gable([[c - w - 0.75, h(5.3)], [c, h(6.15)], [c + w + 0.75, h(5.3)]], h(5.3), W + 0.8, 0.8, trim, trim);
    }

    // The order: three storeys of glass behind columns or pilasters.
    f.wall(h(6.2), h(16.7), W, cream, mids.map((c) => ({ u: c - wide / 2, w: wide, lo: h(7), hi: h(16.3), back: 0.04 })));
    for (const c of mids) {
      const [a, b] = [c - wide / 2, c + wide / 2];
      for (const [lo, hi] of [[7, 9.75], [10.75, 13.75], [14.75, 16.3]]) f.glaze({ u: a, w: wide, lo: h(lo), hi: h(hi), back: 0.04, sash: { cols: 3, rows: 2 } });
      for (const lo of [9.75, 13.75]) {
        f.block(a, b, h(lo), h(lo + 1), 0.04, 0.16, bronze);
        f.block(a + 0.25, b - 0.25, h(lo + 0.22), h(lo + 0.78), 0.16, 0.21, trim);
      }
      if (!kit.bare) for (const u of [a + wide / 3, b - wide / 3]) f.block(u - 0.05, u + 0.05, h(7), h(16.3), 0.04, 0.17, bronze);
    }
    lines.forEach((u, i) => {
      const end = i === 0 || i === bays, [a, b] = [i === 0 ? left : u - 0.5, i === bays ? right : u + 0.5];
      f.block(a - (i ? 0.1 : 0), b + (i < bays ? 0.1 : 0), h(6.2), h(7), W, W + 0.86, trim);
      if (columns && !end) {
        column(f, u, 0.5, h(7), h(7.35), W + 0.28, trim, 0.44);
        column(f, u, 0.43, h(7.35), h(15.3), W + 0.28, trim, 0.37, 8);
        column(f, u, 0.38, h(15.3), h(16.45), W + 0.28, { hex: carve, skin: "carved" }, 0.68, 8);
      } else {
        const out = W + (columns ? 0.42 : 0.3);
        f.block(a, b, h(7), h(15.3), W, out, cream);
        for (const e of [0.22, 0.42, 0.62]) if (!kit.bare) f.block(a + e * (b - a), a + (e + 0.12) * (b - a), h(7.5), h(15), out, out + 0.05, trim);
        f.block(a - (i ? 0.08 : 0), b + (i < bays ? 0.08 : 0), h(15.3), h(16.45), W, out + 0.12, trim);
        f.carved(a, b, h(15.35), h(16.4), out + 0.15, carve, 0.9);
      }
      f.block(a - (i ? 0.18 : 0), b + (i < bays ? 0.18 : 0), h(16.45), h(16.7), W, W + 0.92, trim);
    });
    f.wall(h(16.7), h(18.6), W, cream);
    f.band(h(16.7), h(17.2), W, W + 0.72, trim);
    f.band(h(17.2), h(17.7), W, W + 0.64, cream);
    teeth(f, left - 0.4, right + 0.4, 0.62, 0.3, h(17.7), h(17.95), W, W + 0.92, trim);
    f.band(h(17.95), h(18.25), W, W + 1.15, trim);
    f.band(h(18.25), h(18.5), W, W + 1.35, trim);

    // The shaft: plain, two windows to a bay.
    const pair = (lo: number, hi: number): Hole[] => mids.flatMap((c) => [c - one - 0.22, c + 0.22].map((u) => ({ u, w: one, lo: h(lo), hi: h(hi), back: 0.06, sash: { cols: 1, rows: 2 } })));
    for (let i = 4; i < 4 + many; i++) {
      const z = floors[i], next = floors[i + 1];
      f.wall(h(z), h(next), W, cream, pair(z + 1, z + 3.05));
      for (const c of mids) f.block(c - one - 0.4, c + one + 0.4, h(z + 0.82), h(z + 1), W, W + 0.16, trim);
    }
    f.band(h(attic - 0.35), h(attic - 0.05), W, W + 0.3, trim);
    f.band(h(attic - 0.05), h(attic + 0.2), W, W + 0.5, trim);
    f.wall(h(attic), rim, W, cream, pair(attic + 0.75, attic + 2.55));
    lines.forEach((u, i) => {
      const [a, b] = [i === 0 ? left : u - 0.55, i === bays ? right : u + 0.55];
      f.block(a, b, h(attic + 0.2), h(attic + 2.8), W, W + 0.16, trim);
      f.carved(a + 0.1, b - 0.1, h(attic + 0.6), h(attic + 2.4), W + 0.2, carve, 0.9);
    });
    const base = h(attic + 2.8), tall = rim - base, k = (e: number) => base + e * tall;
    f.band(k(0), k(0.13), W, W + 0.24, trim);
    teeth(f, left - 0.2, right + 0.2, 0.5, 0.26, k(0.13), k(0.26), W, W + 0.42, trim);
    f.band(k(0.26), k(0.34), W, W + 0.55, trim);
    teeth(f, left - 0.4, right + 0.4, 1.05, 0.42, k(0.34), k(0.5), W, W + 1.25, trim);
    f.band(k(0.5), k(0.64), W, W + 1.4, trim);
    f.band(k(0.64), k(0.78), W, W + 1.6, trim);
    f.band(k(0.78), k(0.86), W, W + 1.7, trim);
    f.parapet(W + 0.1, kit.top, rim, 0.6, trim, tarred);
  };

  const north = kit.fronts.find((f) => f.faces(351, 8) && f.span > 20)!, west = kit.fronts.filter((f) => f.faces(261, 8) && f.span > 5);
  // The outline steps out two metres at the corner by the next building and
  // again along that side, less than a front of its own: both are wrapped.
  const step = 2.2, face = north.part(-step, north.span);
  face.stop = [W, Infinity];
  Object.defineProperty(face, "right", { value: north.right });
  wall(face, 7, true, 3);
  kit.solid(north, [-step - W, -0.8], [-3.2, W - 0.02], -1.3, rim, cream, tarred);
  kit.solid(north, [-0.8, 0], [-3.18, -0.05], -1.3, rim - 0.02, cream, tarred);
  const east = kit.fronts.find((f) => f.faces(80, 6) && f.span > 20);
  if (east) kit.solid(east, [-0.4, 4.8], [0, 1.75], -1.3, rim, plain, tarred);
  // Leidesdorff Street: two end bays stand forward of the long wall.
  for (const f of west) {
    const long = f.span > 20, part = f.part(0, f.span), next = kit.fronts[(kit.fronts.indexOf(f) + 1) % kit.fronts.length], first = next.span < 3;
    part.stop = long ? [0, 0] : first ? [Infinity, W] : [W, Infinity];
    wall(part, long ? 6 : 1, false);
  }
  for (const f of kit.fronts) {
    if (f === north || west.includes(f)) continue;
    const jog = f.span < 3 && (f.faces(173, 8) || f.faces(350, 8)) && west.some((w) => Math.hypot(w.a[0] - f.a[0], w.a[1] - f.a[1]) < 32);
    const bays = Math.floor(f.span / 3.4), p = f.span / Math.max(1, bays);
    for (let i = 0; i < floors.length - 1; i++) {
      const lo = h(floors[i]), hi = i === floors.length - 2 ? rim : h(floors[i + 1]);
      f.wall(i ? lo : -1.3, hi, W, jog ? cream : plain, bays && !jog ? Array.from({ length: bays }, (_, j) => ({ u: (j + 0.5) * p - 0.65, w: 1.3, lo: lo + 1, hi: Math.min(lo + 3, hi - 0.5), back: 0.06, sash: { cols: 1, rows: 2 } })) : []);
    }
    f.parapet(W, kit.top, rim, 0.6, plain, tarred);
  }
}

/**
 * 420 Taylor, Nextdoor's: Radio City, built for NBC in 1940-42 by Albert F.
 * Roller. From written descriptions only: an austere Streamline Moderne block
 * of two boxes, pink, the larger one turning the corner of O'Farrell with a
 * ribbon of glass round every storey (glass brick, until offices replaced the
 * studios), the other a blank tower with the entrance under a tall mosaic of
 * 2,560 tiles. The shade, the lines in the stucco, the canopy and the plain
 * walls to the neighbours are guesses. C. J. Fitzgerald's mural is only hinted
 * at, by rings of its colours in a panel of its size: it is not copied.
 */
function radio(kit: Kit) {
  const pink = stone(0xc9a295), pale = stone(0xdcc0b4), deep = stone(0xa98377), block = metal(0x9db8ab), dark = stone(0x35302f), steel = metal(0xb9bab4);
  const W = 0.5, S = kit.storey, n = kit.floors, rim = kit.deck + 0.1;
  const side = kit.fronts.filter((f) => f.faces(260, 6)), tower = side.filter((f) => f.span > 6 && f.span < 10), south = kit.fronts.find((f) => f.faces(171, 6) && f.span > 20)!;
  const first = tower.find((f) => f.faces(262, 1.6)) ?? tower[0], steps = kit.fronts.filter((f) => f.span < 3);

  const ribbons = (f: Front, from: number, to: number) => {
    const w = to - from, cols = Math.max(2, Math.round(w / 1.45));
    for (let i = 0; i < n; i++) {
      const lo = (i + (i ? 0.3 : 0.2)) * S, hi = (i + 0.72) * S;
      f.wall(i ? i * S : -1.3, i === n - 1 ? rim : (i + 1) * S, W, pink, [{ u: from, w, lo, hi, back: 0.14, sash: { cols, rows: 2, shop: i === 0 } }]);
      // A course of glass brick is kept under and over the clear panes.
      if (!kit.bare) for (const [a, b] of [[lo, lo + 0.34], [hi - 0.34, hi]]) f.block(from, to, a, b, 0.14, 0.3, block);
      f.band(lo - 0.2, lo, W, W + 0.16, pale);
      f.band(hi, hi + 0.2, W, W + 0.24, pale);
      if (!kit.bare) for (const e of [0.4, 0.62]) f.band(hi + e, hi + e + 0.06, W, W + 0.04, deep);
    }
    f.parapet(W, kit.top, rim, 0.4, pink, pale);
    f.band(rim - 0.3, rim, W, W + 0.12, pale);
    f.band(-1.3, 0.5, W, W + 0.08, dark);
  };
  for (const f of side) if (!tower.includes(f)) ribbons(f, f.span > 10 ? 1.1 : 0.5, f.span - 0.45);
  ribbons(south, 0.45, south.span - 5);
  for (const f of kit.fronts) {
    if (side.includes(f) || f === south || steps.includes(f)) continue;
    f.wall(-1.3, rim, W, deep);
    f.parapet(W, kit.top, rim, 0.4, deep, pale);
  }

  // The tower, one flat plane across a slight bend in the map's outline.
  const wide = tower[0].span + tower[1].span, f = first.part(0, wide), high = kit.deck + 2.3, c = wide / 2;
  f.stop = [0, 0];
  const door: [number, number] = [c - 3, c + 3];
  f.wall(-1.3, high, W, pink, [{ u: door[0], w: 6, lo: 0.05, hi: 3.45, back: 0.14, sash: { cols: 6, rows: 2, shop: true } }]);
  f.side(0, -3, W, -1.3, high, pink, -1);
  f.side(wide, -3, W, -1.3, high, pink, 1);
  kit.solid(f, [0, wide], [-7.4, W - 0.25], kit.top, high - 0.02, pink, deep);
  f.block(-0.06, wide + 0.06, high - 0.25, high + 0.05, W - 0.4, W + 0.14, pale);
  for (let i = 0; i < 3; i++) f.block(0, wide, high - 0.85 - i * 0.4, high - 0.75 - i * 0.4, W, W + 0.07, pale);
  f.block(door[0] - 0.7, door[0], -1.3, 3.6, W, W + 0.16, dark);
  f.block(door[1], door[1] + 0.7, -1.3, 3.6, W, W + 0.16, dark);
  for (const e of [0, 1 / 3, 2 / 3, 1]) f.block(door[0] + e * 5.9, door[0] + e * 5.9 + 0.1, 0, 3.45, 0.14, 0.34, steel);
  // The canopy, in three steps.
  for (const [i, out] of [2.7, 2.85, 2.7].entries()) f.block(door[0] - 0.9, door[1] + 0.9, 3.55 + i * 0.2, 3.72 + i * 0.2, W, W + out, i === 1 ? steel : pale);
  f.block(door[0] - 0.8, door[1] + 0.8, 3.5, 4.1, W, W + 2.6, dark);

  // The mosaic, sixteen feet by forty.
  const half = 2.44, foot = 4.75, head = foot + 12.2, V = W + 0.1, hub = foot + 1.9;
  f.block(c - half - 0.16, c + half + 0.16, foot - 0.16, head + 0.16, W, V, pale);
  f.rect(c - half, c + half, foot, head, V + 0.02, stone(0x27496c));
  const waves = [0xe3b04b, 0xc9603c, 0xefe2c4, 0x4c948f, 0x8c3f4d, 0xe3b04b, 0x5f86b3, 0xd98a3d];
  for (let i = 0; i < 17; i++) {
    const r0 = 0.75 + i * 0.54, r1 = r0 + 0.3 + (i % 3) * 0.06;
    if (hub + r1 > head) break;
    archivolt(f, c, hub, r0, r1, V + 0.02, 0.04, stone(waves[i % waves.length]), r1 < half ? Math.PI / 2 : Math.asin((half - 0.02) / r1), 10);
  }
  for (const [i, colour] of [0xc9603c, 0xe3b04b, 0x4c948f].entries()) f.block(c - half + 0.02, c + half - 0.02, foot + 0.12 + i * 0.5, foot + 0.42 + i * 0.5, V, V + 0.05, stone(colour));
  boss(f, c, hub, 0.5, V, 0.08, stone(0xefe2c4));
}

export const works: Record<string, Design> = {
  "b-601-townsend-st": { floors: 3, build: hardware },
  "b-135-townsend-st": { floors: 5, build: storage },
  "b-525-20th-st": { floors: 3, build: shipyard },
  "b-433-california-st": { floors: 11, build: exchange },
  "b-420-taylor-st": { floors: 4, build: radio },
};
