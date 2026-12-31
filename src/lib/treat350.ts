import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit } from "./oldFronts";
import { levels, metal, stone, tarred } from "./oldPaint";
import { plainBack } from "./plainBack";
import { spaced, steel } from "./workshop";

/**
 * 350 Treat Avenue, 1944: a long white works in two parts. The city's Showplace
 * Square survey (case 2010.0485U) describes and shows it: at the south end
 * blank walls under a flat roof with two monitors, stepping up over a truck
 * door with a pierced screen in its head and a boarded strip above; at the
 * north end a bowstring roof, and windows in groups of four at two levels, the
 * lower ones filled in; all of it white over grey over a black foot. Guesses:
 * the shades, the measures, how many groups of windows there are, and the other
 * three sides. The painted sign is left off.
 * https://sfplanning.s3.amazonaws.com/commissions/hpcpackets/2010.0485U.pdf
 */
const W = 0.28;

function works(kit: Kit) {
  const white = stone(0xd3d2cd), grey = stone(0x92979a), black = stone(0x2c2d2f), sash = metal(0xdedcd6), blank = metal(0xb4b6b4), door = metal(0xaeb1b0), screen = metal(0xc2b8a4), board = metal(0xb7aa92), glass = metal(0x3f474b);
  const z = levels(kit, [0, 4, 8]), rim = kit.deck + 0.05;

  const treat = (f: Front) => {
    const a = f.span * 0.125, b = f.span * 0.44, mid = z(4.1), gate: Hole = { u: a + 1.3, w: 5.6, lo: 0.02, hi: z(4.1), back: 0.03 };
    const groups = spaced(b + 1, f.span - 0.8, 7, 4, 0, 1).flatMap((g) => spaced(g.u, g.u + g.w, 4, 0.82, 0, 1));
    const high: Hole[] = groups.map((h) => ({ ...h, lo: z(4.85), hi: z(6.35), back: 0.02 })), low: Hole[] = groups.map((h) => ({ ...h, lo: z(1.75), hi: z(3.05), back: 0.02 }));
    const strip: Hole = { u: a + 4.4, w: 1.9, lo: z(5), hi: z(8.3), back: 0.1 };
    f.wall(-1.2, z(0.75), W, black, [{ ...gate, hi: z(0.75) }]);
    f.wall(z(0.75), mid, W, grey, [{ ...gate, lo: z(0.75) }, ...low]);
    f.wall(mid, rim, W, white, [strip, ...high]);
    for (const h of high) steel(f, h, sash, { cols: 1, rows: 2, rails: [0.5] });
    for (const h of low) { f.rect(h.u, h.u + h.w, h.lo, h.hi, 0.03, blank); f.block(h.u, h.u + h.w, (h.lo + h.hi) / 2 - 0.03, (h.lo + h.hi) / 2 + 0.03, 0.03, 0.12, sash); }
    f.rect(strip.u, strip.u + strip.w, strip.lo, strip.hi, 0.1, board);
    for (let q = strip.lo + 0.8; q < strip.hi - 0.2; q += 0.8) f.rect(strip.u, strip.u + strip.w, q, q + 0.05, 0.12, white);
    // The truck door: leaves below, the pierced screen above, a white frame round both.
    const { u, w, hi } = gate, head = hi * 0.62;
    f.rect(u, u + w, 0.02, head, 0.04, door);
    f.rect(u, u + w, head, hi, 0.03, glass);
    for (let q = u + 0.2; q < u + w; q += 0.32) f.rect(q, q + 0.15, head, hi, 0.07, screen);
    for (let q = head + 0.15; q < hi; q += 0.32) f.rect(u, u + w, q, q + 0.15, 0.08, screen);
    f.block(u, u + w, head - 0.06, head + 0.06, 0.04, 0.13, white);
    for (const t of [0.33, 0.66, 0.98]) f.rect(u + w * t - 0.03, u + w * t + 0.03, 0.02, head, 0.055, grey);
    for (const q of [u - 0.32, u + w]) f.block(q, q + 0.32, -1.2, hi, W, W + 0.16, white);
    f.block(u - 0.42, u + w + 0.42, hi, hi + 0.34, W, W + 0.24, white);
    // Low, high, and the long bow of the northern roof.
    const step = rim + 1.75, bow = Array.from({ length: 13 }, (_, i): [number, number] => { const t = i / 12; return [b + (f.span - b) * t, rim + 0.15 + 1.05 * Math.sin(Math.PI * t)]; });
    f.gable([[0, rim + 0.12], [a, rim + 0.12], [a, step], [b, step], ...bow], rim, W, 0.32, white, tarred);
    if (kit.bare) return;
    for (const [v0, v1] of [[-10.6, -6.4], [-20, -15.8]]) {
      kit.solid(f, [2.5, 21], [v0, v1], kit.deck, kit.deck + 1.15, white, tarred);
      for (let q = 3; q < 20.4; q += 1.45) for (const s of [0, 1]) {
        const v = s ? v1 + 0.02 : v0 - 0.02, back = [-f.n[0], -f.n[1]] as [number, number];
        f.quad([[q, v, kit.deck + 0.3], [q + 1.2, v, kit.deck + 0.3], [q + 1.2, v, kit.deck + 0.95], [q, v, kit.deck + 0.95]], glass, kit.heading(s ? f.n : back), [[0, 0], [1, 0], [1, 1], [0, 1]]);
      }
    }
  };

  const front = kit.fronts.find((f) => f.faces(102, 25));
  if (front) kit.square([front], 0.35);
  for (const f of kit.fronts) {
    if (f === front) treat(f);
    else plainBack(f, kit, rim, white);
  }
}

export const treat350: Record<string, Design> = { "b-350-treat-ave": { floors: 2, build: works } };
