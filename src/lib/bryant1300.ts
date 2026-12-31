import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit } from "./oldFronts";
import { levels, metal, stone } from "./oldPaint";
import { plainBack } from "./plainBack";
import { doors, shutter, spaced } from "./workshop";

/**
 * 1300 Bryant Street, an ice company's plant of 1962: two storeys in a wedge
 * between Bryant, Treat and Division. The city's Showplace Square survey (case
 * 2010.0485U) describes and shows it: a wall of glass and pale panels in an
 * aluminium grid on Bryant Street, with a black awning over the doors, turning
 * the corner for a few bays; then a long curved wall of white concrete between
 * piers, with four loading docks behind roll-up doors, a door for people, and a
 * flush parapet. Guesses: the shades, the measures, where the docks stand, and
 * the north and west sides.
 * https://sfplanning.s3.amazonaws.com/commissions/hpcpackets/2010.0485U.pdf
 */
const W = 0.12, P = 0.3;

function ice(kit: Kit) {
  const white = stone(0xcfccc4), pier = stone(0xc3c0b8), panel = metal(0xc4cac9), frame = metal(0xa7acac), black = metal(0x1a1b1c), grey = metal(0x999c9b), dark = metal(0x6d7070), coping = metal(0xb2b1ab);
  const z = levels(kit, [0, 4, 8]), rim = kit.deck + 0.05;

  /** The window wall, from one point of a front to another. */
  const grid = (f: Front, from: number, to: number, entry: boolean) => {
    const n = Math.round((to - from) / 1.55), w = (to - from) / n, bands: [number, number, boolean][] = [[0.15, 1.15, false], [1.15, 3.35, true], [3.35, 5, false], [5, 7.35, true]];
    for (const [lo, hi, glass] of bands) {
      if (!glass) { f.rect(from, to, z(lo), z(hi), W, panel); continue; }
      const u0 = entry && lo < 2 ? from + 5 * w : from;
      f.glaze({ u: from, w: to - from, lo: z(lo), hi: z(hi), back: W, sash: { cols: n, rows: 1, shop: u0 > from } });
    }
    f.rect(from, to, -1.2, z(0.15), W, pier);
    f.rect(from, to, z(7.35), rim, W, panel);
    for (let i = 0; i <= n; i++) { const u = from + i * w; f.block(Math.max(from, u - 0.045), Math.min(to, u + 0.045), z(0.15), z(7.75), W, W + 0.14, frame); }
    for (const q of [0.15, 1.15, 3.35, 5, 7.35]) f.block(from, to, z(q) - 0.05, z(q) + 0.05, W, W + 0.12, frame);
    f.block(from, to, z(7.75), rim, W, W + 0.2, frame);
    if (!entry) return;
    const a = from + 5 * w, m = a + 4 * w;
    f.block(a, to - 1.4, z(3.42), z(4.15), W + 0.12, W + 1.35, black);
    doors(f, m - 0.95, 1.9, 2.4, W + 0.03, frame);
    for (let u = m - 1.5; u < m + 1.5; u += 0.2) f.block(u, u + 0.03, 0.1, 2.75, W + 0.3, W + 0.33, dark);
  };
  /** The curve on Treat Avenue: piers, and docks where they are given. */
  const curve = (f: Front, to: number, docks: number[], door?: number) => {
    const n = Math.max(2, Math.round(to / 6.2)), pitch = to / n;
    const gates: Hole[] = docks.map((k) => ({ ...spaced(k * pitch, (k + 1) * pitch, 1, 3.7, 0.9, z(4.1))[0] }));
    const way: Hole[] = door === undefined ? [] : [{ u: (door + 0.5) * pitch - 0.55, w: 1.1, lo: 0.02, hi: 2.3, back: 0.03 }];
    f.wall(-1.2, rim, W, white, [...gates, ...way], undefined, to < f.span ? to : undefined);
    for (const g of gates) {
      shutter(f, g, grey, dark);
      f.block(g.u - 0.15, g.u + g.w + 0.15, 0.6, 0.88, W, W + 0.35, black);
    }
    for (const h of way) f.rect(h.u, h.u + h.w, h.lo, h.hi, 0.03, dark);
    for (let k = 0; k <= n; k++) f.block(Math.max(0, k * pitch - 0.28), Math.min(to, k * pitch + 0.28), -1.2, rim, W, P, pier);
  };

  const bryant = kit.fronts.find((f) => f.faces(87, 12)), treat = kit.fronts.filter((f) => f.faces(158, 14)).sort((p, q) => p.bearing - q.bearing);
  kit.square([bryant, ...treat].filter((f) => !!f), 0.3);
  for (const f of kit.fronts) {
    if (f === bryant) grid(f, ...f.ends(W), true);
    else if (treat.includes(f)) {
      const last = f === treat[treat.length - 1], first = f === treat[0], to = last ? f.span - 9.3 : f.span;
      curve(f, to, last ? [] : first ? [1, 2, 4] : [1], last ? 0 : undefined);
      if (last) grid(f, to, f.ends(W)[1], false);
    } else { plainBack(f, kit, rim, white); continue; }
    f.parapet(W, kit.top, rim, 0.3, white, coping);
  }
}

export const bryant1300: Record<string, Design> = { "b-1300-bryant-st": { floors: 2, build: ice } };
