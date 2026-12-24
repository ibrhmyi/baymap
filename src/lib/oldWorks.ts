import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit } from "./oldFronts";
import { archivolt, brick, iron, letters, metal, stone, tarred } from "./oldPaint";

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

export const works: Record<string, Design> = {
  "b-601-townsend-st": { floors: 3, build: hardware },
};
