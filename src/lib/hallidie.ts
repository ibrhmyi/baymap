import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit } from "./oldFronts";
import { levels, metal, stone, tarred, teeth } from "./oldPaint";
import { plainBack } from "./plainBack";

/**
 * The Hallidie Building, 130 Sutter Street, Willis Polk, completed in 1918 for
 * the University of California: one of the first curtain walls of glass, hung
 * between Victorian ironwork. The city's case files 2011.0613A and 2013.0009A
 * describe, photograph and draw the front: 24 panes across and three to a
 * storey; balconies over the whole width at the second, third and seventh
 * floors, on friezes of tracery; fire escapes that frame both sides; a cornice
 * with pointed cresting, pinnacles and a mast in the middle; mullions,
 * balconies and cornices blue, the tracery in gold leaf. Heights and widths are
 * read off the elevation. Guesses: the shades, the depth of the balconies, the
 * shop fronts, which have changed since, and the plain sides and back.
 * https://sfplanning.s3.amazonaws.com/default/files/meetingarchive/planning_dept/commissions.sfplanning.org/hpcpackets/2011.0613A.pdf
 * https://sfplanning.s3.amazonaws.com/default/files/meetingarchive/planning_dept/commissions.sfplanning.org/hpcpackets/2013.0009A.pdf
 */
const W = 0.3, OUT = 1.35;
const blue = metal(0x40627f), dark = metal(0x2f485e), gold = metal(0xc39a3f), deepGold = metal(0x8d6c2a), concrete = stone(0xb4aea2);
/** Metres above the street: mezzanine, second to seventh floor, roof. */
const FLOORS = [0, 3.4, 6.9, 10.85, 14.8, 18.75, 22.7, 26.65, 30.1];

/** A band of gilded tracery under a balcony or the cornice, hung with drops. */
function tracery(f: Front, z: number, v: number) {
  const pane = f.span / 24;
  f.block(0, f.span, z - 0.42, z - 0.12, W, v, blue);
  teeth(f, 0.05, f.span - 0.05, 0.44, 0.2, z - 0.56, z - 0.42, W, v - 0.08, gold);
  f.block(0, f.span, z - 0.66, z - 0.56, W, v - 0.2, blue);
  for (let i = 0; i < 24; i++) {
    const [a, b] = [i * pane + 0.09, (i + 1) * pane - 0.09], m = (a + b) / 2, d = v - 0.3;
    f.carved(a, b, z - 1.16, z - 0.66, d, 0xc39a3f, 0.5);
    // Below, the tracery ends in two scallops.
    for (const [p, q] of [[a, m], [m, b]]) f.face([[p, z - 1.16], [p + 0.12, z - 1.4], [q - 0.12, z - 1.4], [q, z - 1.16]], d, deepGold);
  }
  for (let i = 0; i <= 24; i++) {
    const u = Math.min(f.span - 0.16, Math.max(0, i * pane - 0.08));
    f.block(u, u + 0.16, z - 1.55, z - 0.66, W, v - 0.24, blue);
    f.block(u + 0.03, u + 0.13, z - 1.72, z - 1.55, v - 0.5, v - 0.27, gold);
  }
}

/** A railing of crossed pickets along part of the front. */
function railing(f: Front, a: number, b: number, z: number, v: number) {
  f.block(a, b, z + 0.9, z + 0.98, v - 0.08, v, blue);
  f.block(a, b, z + 0.08, z + 0.13, v - 0.07, v - 0.01, blue);
  const n = Math.max(2, Math.round((b - a) / 0.33)), step = (b - a) / n;
  for (let i = 0; i < n; i++) {
    const u = a + i * step;
    f.face([[u, z + 0.13], [u + 0.05, z + 0.13], [u + step + 0.05, z + 0.9], [u + step, z + 0.9]], v - 0.03, blue);
    f.face([[u + step, z + 0.13], [u + step + 0.05, z + 0.13], [u + 0.05, z + 0.9], [u, z + 0.9]], v - 0.04, gold);
  }
}

function sutter(f: Front, kit: Kit) {
  const z = levels(kit, FLOORS), s = f.span / 32, pane = f.span / 24, rim = kit.deck + 0.1;
  // Shops and mezzanine behind plain glass, between slim posts.
  const shops: Hole[] = [[0.75, 5.7, 3], [6.75, 5.9, 6], [13, 6, 3], [19.3, 7, 4], [26.7, 4.4, 4]].flatMap(([u, w, cols]) => [
    { u: u * s, w: w * s, lo: 0.25, hi: z(3.35), back: 0.02, sash: { cols, rows: 1, shop: true } },
  ]);
  f.wall(-1.2, z(3.5), W, dark, shops);
  f.wall(z(3.5), z(5.4), W, dark, shops.map((h) => ({ ...h, lo: z(3.75), hi: z(5.3), back: 0.04, sash: { cols: 4, rows: 1 } })));
  f.block(0.75 * s, 26.3 * s, z(3.38), z(3.72), W, W + 0.5, blue);
  // The curtain wall: six storeys, each three panes high.
  f.wall(z(5.4), z(6.9), W, dark);
  for (let k = 2; k < 8; k++) {
    const [lo, hi] = [z(FLOORS[k]), k === 7 ? kit.top : z(FLOORS[k + 1])];
    f.wall(lo, hi, W, blue, Array.from({ length: 12 }, (_, i) => ({ u: i * 2 * pane + 0.05, w: 2 * pane - 0.1, lo: lo + 0.05, hi: hi - 0.05, back: W - 0.07, sash: { cols: 2, rows: 3 } })));
  }
  f.wall(kit.top, rim, W, blue);
  f.parapet(W, kit.top, rim, 0.35, dark, tarred);
  // Balconies as wide as the front.
  for (const k of [2, 3, 7]) {
    const at = z(FLOORS[k]), v = W + OUT;
    tracery(f, at, v);
    f.block(0, f.span, at - 0.12, at, W, v + 0.06, blue);
    railing(f, 0, f.span, at, v);
  }
  // Fire escapes on both sides, bowed out, with a flight to every storey.
  for (const left of [true, false]) {
    const u = (x: number) => (left ? x : 32 - x) * s, span = (a: number, b: number): [number, number] => (left ? [u(a), u(b)] : [u(b), u(a)]);
    for (const k of [4, 5, 6]) {
      const at = z(FLOORS[k]), [a, b] = span(0.65, 3.55), bend = (b - a) / 4;
      for (const [p, q, v] of [[a, b, W + 0.75], [a + bend * 0.4, b - bend * 0.4, W + 1.1], [a + bend, b - bend, W + OUT]]) f.block(p, q, at - 0.1, at, W, v, blue);
      railing(f, a, a + bend, at, W + 0.8);
      railing(f, b - bend, b, at, W + 0.8);
      railing(f, a + bend, b - bend, at, W + OUT);
      for (const x of [a + bend, b - bend]) f.block(x - 0.04, x + 0.04, at, at + 0.98, W + 0.76, W + OUT, blue);
      f.block((a + b) / 2 - 0.2, (a + b) / 2 + 0.2, at - 0.45, at - 0.1, W, W + 0.8, gold);
    }
    for (const k of [2, 3, 4, 5, 6]) {
      const [lo, hi] = [z(FLOORS[k]), z(FLOORS[k + 1])];
      for (const v of [W + 0.2, W + 0.68]) f.bar(u(2.55), lo, u(1.35), hi - 0.1, 0.2, v, v + 0.05, blue);
      for (let i = 1; i < 11; i++) {
        const x = u(2.55 - 1.2 * (i / 11)), h = lo + (hi - lo) * (i / 11);
        f.block(x - 0.09, x + 0.09, h, h + 0.04, W + 0.22, W + 0.7, blue);
      }
    }
  }
  // The cornice, its cresting of pointed arches, and the pinnacles.
  const crest = rim + 0.12, v = W + 1.2, posts = [0.42, 3.75, 13.7, 18.3, 28.25, 31.58];
  tracery(f, kit.top - 0.05, v);
  f.block(0, f.span, kit.top - 0.17, crest, W, v + 0.12, blue);
  f.block(0, f.span, kit.top + 0.42, kit.top + 0.56, W, v + 0.2, gold);
  f.block(0, f.span, crest, crest + 0.14, v - 0.3, v + 0.2, gold);
  for (let i = 0; i < 24; i++) {
    const [a, b] = [i * pane + 0.1, (i + 1) * pane - 0.1], m = (a + b) / 2;
    if (m > 14.2 * s && m < 17.8 * s) continue;
    f.gable([[a, crest + 0.75], [m, crest + 1.4], [b, crest + 0.75]], crest + 0.62, v - 0.08, 0.1, gold, gold);
    for (const x of [a, b - 0.12]) f.block(x, x + 0.12, crest, crest + 0.7, v - 0.18, v - 0.08, gold);
    f.block(m - 0.05, m + 0.05, crest, crest + 0.62, v - 0.18, v - 0.08, blue);
  }
  for (const u of posts.map((x) => x * s)) {
    for (const at of [z(FLOORS[2]), z(FLOORS[3]), z(FLOORS[7]), kit.top]) f.block(u - 0.2, u + 0.2, at - 1.95, at - 0.12, W, W + OUT - 0.05, gold);
    kit.solid(f, [u - 0.22, u + 0.22], [v - 0.4, v + 0.04], crest, crest + 1.1, blue);
    kit.solid(f, [u - 0.2, u + 0.2], [v - 0.38, v + 0.02], crest + 1.1, crest + 2.3, gold, gold, 0.17);
  }
  // The middle rises in a curve under the mast.
  const mid = f.span / 2, swell: [number, number][] = [-2, -1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2].map((x) => [mid + x, crest + 0.15 + 1.15 * Math.cos((x * Math.PI) / 4) ** 2]);
  f.gable(swell, crest, v + 0.05, 0.3, blue, gold);
  f.carved(mid - 0.6, mid + 0.6, crest + 0.1, crest + 0.9, v + 0.07, 0xc39a3f, 0.8);
  const mast = (r: number, lo: number, hi: number, inset: number, paint = gold) => kit.solid(f, [mid - r, mid + r], [v - 0.2 - r, v - 0.2 + r], crest + lo, crest + hi, paint, paint, inset);
  mast(0.42, 1.2, 2.3, 0.12);
  mast(0.24, 2.3, 3.4, 0.08, blue);
  mast(0.3, 3.4, 3.7, 0.12);
  mast(0.15, 3.7, 8.6, 0.12);
}

function hallidie(kit: Kit) {
  const z = levels(kit, FLOORS), rim = kit.deck + 0.1, front = kit.fronts.filter((f) => f.faces(170, 25)).sort((a, b) => b.span - a.span)[0];
  if (front) kit.square([front], 0.3);
  for (const f of kit.fronts) {
    if (f === front) sutter(f, kit);
    else plainBack(f, kit, rim, concrete, f.faces(350, 25) ? { z, rows: FLOORS.slice(2, 8).map((h) => [h + 0.9, h + 3] as [number, number]), bay: 4 } : undefined);
  }
}

export const hallidieDesign: Record<string, Design> = { "b-150-sutter-st": { floors: 8, build: hallidie } };
