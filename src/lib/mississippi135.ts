import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit } from "./oldFronts";
import { archivolt, boss, levels, metal, stone, surround, tarred } from "./oldPaint";
import { plainBack } from "./plainBack";
import { doors, spaced, steel } from "./workshop";

/**
 * 135 Mississippi Street, built for Berger & Carter about 1925: three storeys
 * of concrete. The city's Showplace Square survey (case 2010.0485U) describes
 * and shows it: five bays of steel windows, four to a middle bay and three in
 * the end ones; pale piers that end in shields, tied by a moulded cornice; a
 * parapet with a gable and a medallion over each end bay; and a two-storey
 * wing of two bays on the south, under a gable of its own. The map gives the
 * whole one height, so the wing is a face on a plain wall. Guesses: the
 * shades, the measures, and the other three sides.
 * https://sfplanning.s3.amazonaws.com/commissions/hpcpackets/2010.0485U.pdf
 */
const W = 0.18, P = 0.42;

function guardian(kit: Kit) {
  const wall = stone(0x958a78), shade = stone(0x857b6b), pale = stone(0xc9c3b2), green = stone(0x8c9a88), sash = metal(0x3b3c3b), dark = metal(0x26282a), iron = metal(0x2f3031);
  const z = levels(kit, [0, 4.7, 9.1, 11.6, 14.2]), rim = kit.deck + 0.05;

  const street = (f: Front) => {
    const main = f.span * 0.76, pitch = main / 5, half = 0.42, wing = f.span - main;
    const inner = (k: number): [number, number] => [k * pitch + half + 0.12, (k + 1) * pitch - half - 0.12];
    const row = (lo: number, hi: number, door = false) => Array.from({ length: 5 }, (_, k): Hole[] => {
      const [a, b] = inner(k), end = k === 0 || k === 4;
      if (door && k === 4) return [{ u: a, w: b - a, lo: 0.02, hi: z(3.5), back: 0.03 }];
      return end ? spaced(a, b, 3, (b - a) / 3 - 0.3, z(lo), z(hi)) : [{ u: a, w: b - a, lo: z(lo), hi: z(hi), back: 0.03 }];
    }).flat();
    const glass = (h: Hole) => { const wide = h.w > 3; steel(f, h, sash, { cols: wide ? 16 : 4, rows: 5, bars: wide ? [0.25, 0.5, 0.75] : [] }); f.block(h.u - 0.06, h.u + h.w + 0.06, h.lo - 0.14, h.lo, W, W + 0.12, pale); };

    const one = row(1.1, 3.7, true), two = row(5.7, 8.3), three = row(9.9, 12.5), entry = one.pop()!;
    const wide = wing / 2 - 1.1, low = spaced(main + 0.3, f.span - 0.3, 2, wide, z(1.1), z(3.7)), high = spaced(main + 0.3, f.span - 0.3, 2, wide, z(5.9), z(8.5));
    f.wall(-1.2, z(4.7), W, wall, [...one, entry, ...low]);
    f.wall(z(4.7), z(9.1), W, wall, [...two, ...high]);
    f.wall(z(9.1), rim, W, wall, three);
    [...one, ...two, ...three].forEach(glass);
    for (const h of [...low, ...high]) { steel(f, h, sash, { cols: 10, rows: 5, bars: [0.5] }); f.block(h.u - 0.06, h.u + h.w + 0.06, h.lo - 0.14, h.lo, W, W + 0.12, pale); }
    f.rect(entry.u, entry.u + entry.w, 0.02, entry.hi, 0.03, dark);
    doors(f, entry.u + entry.w * 0.52, 1.8, 2.4, 0.06, metal(0xa9adad));
    f.glaze({ u: entry.u + 0.2, w: entry.w * 0.52 - 0.4, lo: 0.3, hi: 2.4, back: 0.06, sash: { cols: 2, rows: 1, shop: true } });

    // Piers, their shields, and the cornice between them.
    for (let k = 0; k <= 5; k++) {
      const a = k ? k * pitch - half : 0, b = k ? k * pitch + half : half + 0.1, m = (a + b) / 2;
      f.block(a, b, -1.2, z(12.75), W, P, pale);
      f.block(a - (k ? 0.04 : 0), b + 0.04, z(12.75), z(13.55), W, P + 0.06, wall);
      surround(f, m - 0.24, m + 0.24, z(12.9), z(13.4), 0.05, P + 0.06, P + 0.1, pale);
      f.face([[m, z(12.94)], [m + 0.14, z(13.1)], [m + 0.14, z(13.34)], [m - 0.14, z(13.34)], [m - 0.14, z(13.1)]], P + 0.08, pale);
    }
    for (let k = 0; k < 5; k++) {
      const a = k * pitch + half + (k ? 0 : 0.1), b = (k + 1) * pitch - half;
      for (const [lo, hi, out, paint] of [[12.85, 12.98, 0.14, pale], [12.98, 13.3, 0.05, green], [13.3, 13.48, 0.2, pale]] as const) f.block(a, b, z(lo), z(hi), W, W + out, paint);
    }
    // The parapet: low gables at the ends, flat between.
    const flat = rim + 0.35, peak = rim + 1.25;
    f.gable([[0, flat], [pitch / 2, peak], [pitch, flat], [4 * pitch, flat], [4.5 * pitch, peak], [main, flat]], rim, W, 0.35, wall, tarred);
    for (const m of [pitch / 2, 4.5 * pitch]) {
      archivolt(f, m, rim + 0.28, 0.32, 0.42, W, 0.06, pale, Math.PI, 14);
      boss(f, m, rim + 0.28, 0.2, W, 0.06, pale);
    }
    // The wing: a face a little forward, gabled, against a plain wall.
    const base = z(9.1), foot = 9.15, top = [[main + 0.42, z(foot + 0.1)], [main + wing / 2, z(foot + 1.15)], [f.span, z(foot + 0.1)]] as [number, number][];
    f.face([[top[0][0], base], [top[2][0], base], top[2], top[1], top[0]], W + 0.05, wall);
    for (let i = 1; i < 3; i++) f.bar(top[i - 1][0], top[i - 1][1], top[i][0], top[i][1], 0.14, W, W + 0.22, tarred);
    f.block(main + wing / 2 - 0.35, main + wing / 2 + 0.35, -1.2, z(9), W, W + 0.1, shade);
    f.block(main + 0.42, f.span, z(4.55), z(4.8), W, W + 0.08, shade);
    // An iron balcony on the third floor of the first bay.
    f.fireEscape(0.75, pitch - 1.2, [z(9.35)], P, iron);
  };

  const front = kit.fronts.find((f) => f.faces(266, 25));
  if (front) kit.square([front], 0.3);
  for (const f of kit.fronts) {
    if (f === front) street(f);
    else plainBack(f, kit, rim, shade, { z, rows: [[1.3, 3.5], [5.9, 8.1], [10.1, 12.3]], bay: 4.3 });
  }
}

export const mississippi135: Record<string, Design> = { "b-135-mississippi-st": { floors: 4, build: guardian } };
