import type { Point } from "./catalog";
import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit } from "./oldFronts";
import { brick, metal, stone, tarred } from "./oldPaint";

/**
 * Sing Fat, 717 California Street at Grant Avenue: rebuilt in 1907, the year
 * after the fire. The city's case file 2019-021010CUA has both street
 * elevations to scale and photographs: buff brick, green glazed tile round the
 * corner bay and the uphill bay, a pale fringe of pointed arches, wooden sash
 * where the drawings put it, iron fire escapes, a white doorway up the hill.
 * The pagoda and the shops on Grant are in singFatPagoda.ts. The survey's
 * outline takes in the pagoda's eaves, so the wall between the end bays is
 * stretched by a fifth to a third to fill it. Guesses: the shades, and the two
 * walls that no street sees.
 * https://sfplanning.s3.amazonaws.com/commissions/cpcpackets/2019-021010CUA.pdf
 */
const W = 0.36, END = 5.5;
/** The drawings count from the pavement on Grant; the parapet is 16.65 m up. */
const PARAPET = 16.65;

type Row = [at: number, small?: 1][];
/** Windows, storey by storey from below, by their place across each bay. */
const grant: Row[][] = [
  [[[0.34], [0.81, 1]], [[0.158], [0.38], [0.674], [0.956, 1]], [[0.53]]],
  [[[0.34], [0.59], [0.88, 1]], [[0.158], [0.31], [0.55], [0.83, 1]], [[0.34], [0.66]]],
  [[[0.34], [0.69], [0.9, 1]], [[0.158], [0.36], [0.55], [0.82]], [[0.15, 1], [0.46]]],
];
const california: Row[][] = [
  [[[0.475]], [[0.03], [0.185], [0.314], [0.44], [0.567], [0.687]], []],
  [[[0.475]], [[0.095], [0.185, 1], [0.314], [0.44], [0.557, 1], [0.687], [0.83], [0.927]], [[0.28], [0.565]]],
  [[[0.34], [0.66]], [[0.095], [0.185], [0.314], [0.44], [0.567], [0.687], [0.81], [0.927]], [[0.22], [0.565]]],
];
const SILLS = [4.65, 8.3, 11.77];

function singFat(kit: Kit) {
  const buff = brick(0xb48a5f), patch = brick(0xb97f62), tile = stone(0x3c7a4c), light = stone(0x579261), belt = stone(0x86837d), pale = stone(0xd8d2bf);
  const cream = metal(0xd9cfae), white = stone(0xe9e6de), dark = metal(0x2c2d2e), red = metal(0x9c2a2c), slate = metal(0x35403c), gilt = metal(0xc79a3f);
  const rim = kit.deck + 0.75, z = (real: number) => real - PARAPET + rim;
  const streets = (bearing: number) => kit.fronts.filter((f) => f.faces(bearing, 25) && f.span > 5);
  const walls: [Front[], Row[][]][] = [[streets(81), grant], [streets(351), california]];

  for (const [fronts, rows] of walls) {
    const west = rows === california, total = fronts.reduce((n, f) => n + f.span, 0);
    // The three bays, counted along both pieces of the street wall.
    const bays: Point[] = [[0, END], [END, total - END], [total - END, total]];
    let start = 0;
    for (const f of fronts) {
      const from = start, to = (start += f.span), on = (u: number) => u - from;
      const holes: Hole[][] = rows.map((row, i) => row.flatMap((places, b) => places.flatMap(([t, small]): Hole[] => {
        const mid = bays[b][0] + t * (bays[b][1] - bays[b][0]), w = small ? 0.52 : 1.07, tall = small ? 0.86 : 1.68, lo = z(SILLS[i] + (small ? 0.72 : 0));
        return mid > from && mid < to ? [{ u: on(mid) - w / 2, w, lo, hi: lo + tall, back: 0.1, sash: { cols: 1, rows: 2, white: true } }] : [];
      })));
      const shop = west && to === total;
      if (shop) {
        const [a, b] = bays[1], [c, d] = bays[2], at = (t: number) => a + t * (b - a), door = (t: number) => c + t * (d - c);
        holes[0].push({ u: on(at(0.784)), w: at(0.99) - at(0.784), lo: z(4.65), hi: z(7.1), back: 0.1, sash: { cols: 2, rows: 1, shop: true } });
        holes[0].push({ u: on(door(0.235)), w: door(0.79) - door(0.235), lo: z(4.4), hi: z(7.1), back: 0.02, sash: { cols: 3, rows: 2, shop: true } });
      }
      const cuts = [-1.5, z(8.2), z(11.1), rim];
      cuts.slice(1).forEach((hi, i) => f.wall(cuts[i], hi, W, buff, holes[i]));
      for (const h of holes.flat()) if (!h.sash!.shop) f.block(h.u - 0.06, h.u + h.w + 0.06, h.lo - 0.15, h.lo, W, W + 0.17, pale);
      // Newer, redder brick round the middle storey's windows.
      f.band(z(4.38), z(4.6), W, W + 0.17, patch);
      f.band(z(7.28), z(8.05), W, W + 0.2, belt);
      f.parapet(W, kit.top, rim, 0.35, buff, tarred);

      const span = (a: number, b: number): Point | undefined => {
        const lo = Math.max(a, from), hi = Math.min(b, to);
        return hi - lo > 0.1 ? [lo === from && from === 0 ? f.ends(W + 0.18)[0] : on(lo), hi === to && to === total ? f.ends(W + 0.18)[1] : on(hi)] : undefined;
      };
      /** Glazed tile, a course at a time so that no two are quite the same green. */
      const strip = (a: number, b: number, lo: number, hi: number, paint = tile) => {
        const s = span(a, b);
        if (s) f.block(s[0], s[1], lo, hi, W, W + 0.18, paint);
      };
      const quoin = (edge: number, way: 1 | -1, both = false) => {
        const n = 15, lo = z(8.05), hi = z(14.3), step = (hi - lo) / n;
        for (let k = 0; k < n; k++) {
          const w = k % 2 ? 0.42 : 0.66;
          strip(way > 0 ? edge - (both ? w : 0) : edge - w, way > 0 ? edge + w : edge + (both ? w : 0), lo + k * step, lo + (k + 1) * step, kit.random() > 0.5 ? tile : light);
        }
      };
      // The end bays are framed in it, the corner one twice over.
      for (const b of [0, 2]) {
        const [a, c] = bays[b], outer = b ? c : a, inner = b ? a : c;
        quoin(outer, b ? -1 : 1);
        quoin(inner, b ? 1 : -1, true);
        const corner = west ? b === 0 : b === 2;
        strip(a, c, z(14.3), z(15.2));
        if (corner) strip(a + 0.66, c - 0.66, z(10.75), z(11.15), light);
      }
      // The fringe: a pale moulding with points hanging from it, over green.
      const [a, b] = bays[1];
      strip(a, b, z(14.3), z(14.95));
      const s = span(a, b);
      if (s) {
        f.block(s[0], s[1], z(15.02), z(15.2), W, W + 0.36, pale);
        const n = Math.round((s[1] - s[0]) / 0.56), w = (s[1] - s[0]) / n, hi = z(15.02), lo = z(14.52);
        for (let k = 0; k <= n; k++) {
          const u = s[0] + k * w, l = k ? w / 2 : 0, r = k < n ? w / 2 : 0;
          f.face([[u - l, hi - 0.06], [u + r, hi - 0.06], [u + r, hi], [u - l, hi]], W + 0.34, pale);
          f.face([[u - l, hi - 0.06], [u - l * 0.42, hi - 0.24], [u + r * 0.42, hi - 0.24], [u + r, hi - 0.06]], W + 0.34, pale);
          f.face([[u - l * 0.42, hi - 0.24], [u, lo], [u + r * 0.42, hi - 0.24]], W + 0.34, pale);
        }
      }
      if (shop) {
        const [c, d] = [on(bays[2][0]), f.span], w = d - c, l = c + 0.235 * w, r = c + 0.79 * w;
        // The plastered doorway, its steps and its name plate.
        f.block(c + 0.05, l, -1.5, z(7.2), W, W + 0.24, white);
        f.block(r, d - 0.05, -1.5, z(7.2), W, W + 0.24, white);
        f.block(l, r, z(7.1), z(7.2), W, W + 0.24, white);
        f.block(l, r, -1.5, z(4.4), 0.02, W + 0.24, stone(0x8d8a84));
        if (!kit.bare) for (const u of [l + (r - l) / 3, l + (2 * (r - l)) / 3]) f.block(u - 0.05, u + 0.05, z(4.4), z(7.1), 0.02, 0.2, dark);
        // A roof of its own over the uphill bay, red at the edge, turned up at the ends.
        const lo = z(14.75), hi = z(15.75), out = W + 1.15, n = 8, at = (k: number) => c - 0.55 + ((w + 0.95) * k) / n, lift = (k: number) => 0.38 * Math.abs((2 * k) / n - 1) ** 5;
        for (let k = 0; k < n; k++) {
          const [p, q, e, g] = [at(k), at(k + 1), lo + lift(k), lo + lift(k + 1)];
          f.quad([[p, out, e], [q, out, g], [q, W + 0.02, hi], [p, W + 0.02, hi]], slate, 7, [[p, 0], [q, 0], [q, 1], [p, 1]]);
          f.quad([[p, W + 0.02, lo - 0.1], [q, W + 0.02, lo - 0.1], [q, out, g - 0.16], [p, out, e - 0.16]], gilt, 8, [[p, 0], [q, 0], [q, 1], [p, 1]]);
          f.face([[p, e - 0.16], [q, g - 0.16], [q, g], [p, e]], out, red);
        }
        for (const [k, way] of [[0, -1], [n, 1]]) {
          f.quad([[at(k), W, lo - 0.1], [at(k), out, lo + 0.38 - 0.16], [at(k), out, lo + 0.38], [at(k), W, hi]], red, kit.heading([f.dir[0] * way, f.dir[1] * way]), [[0, 0], [1, 0], [1, 1], [0, 1]]);
          kit.solid(f, [at(k) - 0.13, at(k) + 0.13], [out - 0.2, out + 0.12], lo + 0.2, lo + 0.95, red, red, 0.06);
        }
        for (const [p, q] of [[c - 0.1, c + 0.9], [d - 1.1, d - 0.1]]) kit.solid(f, [p, q], [-0.1, W + 0.2], rim, rim + 0.55, buff, tarred);
      }
      const levels = [z(4.45), z(8.1), z(11.55)];
      if (west ? from > 0 : from === 0) {
        const mid = west ? on(bays[1][0] + 0.38 * (bays[1][1] - bays[1][0])) : on(bays[1][0] + 1.5);
        f.fireEscape(mid - 1.95, 3.9, levels, W + 0.2, cream);
        for (const u of [mid + 0.7, mid + 1.1]) f.block(u, u + 0.05, levels[2], rim + 0.9, W + 0.5, W + 0.55, cream);
        for (let h = levels[2] + 0.4; h < rim + 0.8; h += 0.4) f.block(mid + 0.75, mid + 1.1, h, h + 0.04, W + 0.505, W + 0.545, cream);
      }
    }
  }
  for (const f of kit.fronts) if (!walls.some(([fronts]) => fronts.includes(f))) {
    f.wall(-1.5, rim, W, buff);
    f.parapet(W, kit.top, rim, 0.35, buff, tarred);
    if (f.span < 5) f.band(z(7.28), z(8.05), W, W + 0.2, belt);
  }
}

export const singFatDesign: Record<string, Design> = { "b-717-california-st": { floors: 3, build: singFat } };
