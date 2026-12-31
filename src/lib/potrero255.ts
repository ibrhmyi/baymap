import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit } from "./oldFronts";
import { brick, levels, metal, stone, tarred, teeth } from "./oldPaint";
import { plainBack } from "./plainBack";
import { doors, shutter, spaced, steel } from "./workshop";

/**
 * The Forderer Cornice Works, 255 Potrero Avenue, 1924: three buildings that
 * read as one. The city's Showplace Square survey (case 2010.0485U) describes
 * and shows them: at the corner of 16th Street two storeys of clinker brick, six
 * bays each way, with red-painted doors on both floors of the second and fifth
 * bays under hoisting beams, a sheet-metal course between the floors and a
 * cornice with dentils; north of it a maroon stucco front with windows of glass
 * brick, a set-back middle bay and a long sign; and on Utah Street a wall of
 * concrete block with three windows and a duct over a
 * dark foot. Guesses: the shades, the
 * measures, and the rest of the north and east sides. The sign is left blank.
 * https://sfplanning.s3.amazonaws.com/commissions/hpcpackets/2010.0485U.pdf
 */
const W = 0.14;

function cornice(kit: Kit) {
  const clinker = brick(0x6f4238), deep = brick(0x5e382f), maroon = metal(0x6d3132), stucco = stone(0x6b3f45), plum = stone(0x5f383d), sash = metal(0x7a3a38), black = metal(0x222325), glassBrick = stone(0xa9b4b5), joint = stone(0x8d999b), block = stone(0xa99387), foot = stone(0x3a3b3d), grey = metal(0x6e7273), silver = metal(0xa3adb3), sill = stone(0x8a5046);
  const z = levels(kit, [0, 4.5, 8.93]), rim = kit.deck + 0.05;

  const corner = (f: Front, potrero: boolean) => {
    const W = Math.max(0.14, f.proud + 0.12);
    const n = 6, pitch = f.span / n, w = Math.min(3, pitch - 1.4);
    const doorBay = (k: number) => k === 1 || k === 4;
    const low: Hole[] = Array.from({ length: n }, (_, k) => ({ u: (k + 0.5) * pitch - w / 2, w, lo: doorBay(k) ? 0.02 : 0.9, hi: z(3.6), back: 0.03 }));
    const high: Hole[] = Array.from({ length: n }, (_, k) => ({ ...low[k], lo: z(potrero && doorBay(k) ? 4.95 : 5.4), hi: z(7.4) }));
    f.wall(-1.2, z(4.5), W, clinker, low);
    f.wall(z(4.5), rim, W, clinker, high);
    const pair = (h: Hole) => {
      const m = h.u + h.w / 2;
      for (const [a, b] of [[h.u, m - 0.09], [m + 0.09, h.u + h.w]]) {
        f.glaze({ u: a + 0.06, w: b - a - 0.12, lo: h.lo + 0.06, hi: h.hi - 0.06, back: 0.03, sash: { cols: 2, rows: 2 } });
        for (const [p, q, l, t] of [[a, a + 0.06, h.lo, h.hi], [b - 0.06, b, h.lo, h.hi], [a, b, h.lo, h.lo + 0.06], [a, b, h.hi - 0.06, h.hi], [a, b, (h.lo + h.hi) / 2 - 0.035, (h.lo + h.hi) / 2 + 0.035]]) f.block(p, q, l, t, 0.03, 0.1, sash);
      }
      f.block(m - 0.09, m + 0.09, h.lo, h.hi, 0.03, W + 0.02, sash);
      f.block(h.u - 0.1, h.u + h.w + 0.1, h.lo - 0.16, h.lo, W, W + 0.12, sill);
    };
    /** Paired leaves, panelled below and glazed above. */
    const leaves = (h: Hole) => {
      const mid = h.lo + (h.hi - h.lo) * 0.5;
      f.rect(h.u, h.u + h.w, h.lo, mid, 0.03, maroon);
      steel(f, { ...h, lo: mid }, sash, { cols: 6, rows: 2, bars: [0.25, 0.5, 0.75] });
      f.block(h.u + h.w / 2 - 0.05, h.u + h.w / 2 + 0.05, h.lo, mid, 0.03, 0.09, sash);
    };
    low.forEach((h, k) => (doorBay(k) ? leaves(h) : pair(h)));
    high.forEach((h, k) => {
      if (!(potrero && doorBay(k))) return pair(h);
      leaves(h);
      const m = h.u + h.w / 2;
      f.block(m - 0.09, m + 0.09, h.hi + 0.2, h.hi + 0.42, W, W + 1.3, black);
    });
    // Soldier courses over the openings.
    for (const h of [...low, ...high]) f.block(h.u - 0.1, h.u + h.w + 0.1, h.hi, h.hi + 0.22, W, W + 0.03, deep);
    f.band(z(4.05), z(4.2), W, W + 0.16, maroon);
    f.band(z(4.2), z(4.35), W, W + 0.28, maroon);
    f.band(z(7.95), z(8.1), W, W + 0.1, maroon);
    f.wall(z(8.1), z(8.3), W + 0.02, maroon);
    teeth(f, 0.05, f.span - 0.05, 0.36, 0.18, z(8.1), z(8.3), W, W + 0.24, maroon);
    f.band(z(8.3), z(8.42), W, W + 0.34, maroon);
    f.band(z(8.42), z(8.55), W, W + 0.46, maroon);
    if (potrero) f.gable([[0, rim + 0.1], [pitch, rim + 0.1], [pitch, rim + 0.55], [5 * pitch, rim + 0.55], [5 * pitch, rim + 0.1], [f.span, rim + 0.1]], rim, W, 0.35, clinker, tarred);
    else f.parapet(W, kit.top, rim, 0.35, clinker, tarred);
  };
  const blocks = (f: Front, { u, w, lo, hi }: Hole) => {
    f.rect(u, u + w, lo, hi, 0.03, glassBrick);
    for (let q = u + 0.3; q < u + w - 0.05; q += 0.3) f.rect(q, q + 0.03, lo, hi, 0.042, joint);
    for (let q = lo + 0.3; q < hi - 0.05; q += 0.3) f.rect(u, u + w, q, q + 0.03, 0.044, joint);
  };
  /** The maroon front: glass brick on both floors, the sign over the middle door. */
  const plain = (f: Front, middle: boolean) => {
    const bays = Math.max(1, Math.round(f.span / 4.7)), high = spaced(0, f.span, bays, middle ? 1.9 : 1.6, z(5.7), z(7));
    const low = middle ? [] : spaced(0, f.span, bays, 1.6, 1.1, z(3)), gate: Hole[] = middle ? [{ u: f.span / 2 - 1.2, w: 2.4, lo: 0.02, hi: 3.1, back: 0.03 }] : [];
    f.wall(-1.2, z(4.6), W, stucco, [...low, ...gate]);
    f.wall(z(4.6), rim, W, stucco, high);
    for (const h of [...low, ...high]) blocks(f, h);
    for (const h of gate) { doors(f, h.u, h.w, 2.35, 0.03, black, foot); f.rect(h.u, h.u + h.w, 2.47, h.hi, 0.03, black); }
    if (middle) f.block(0.35, f.span - 0.35, z(3.45), z(4.9), W, W + 0.14, black);
    f.parapet(W, kit.top, rim, 0.3, stucco, tarred);
  };
  const utah = (f: Front) => {
    // The gabled shed takes the south end; what stands north of it is not shown.
    const to = 21, m = to / 2, high = [[0.4, 2.6], [9.6, 3.8], [16.8, 3]].map(([u, w]): Hole => ({ u, w, lo: z(5.3), hi: z(7), back: 0.03 }));
    const gate: Hole = { u: m - 2.1, w: 4.2, lo: 0.02, hi: z(3.4), back: 0.03 }, ways = [-1, 1].map((s): Hole => ({ u: m + s * 5.4 - 0.55, w: 1.1, lo: 0.02, hi: 2.3, back: 0.03 }));
    f.wall(-1.2, z(3.6), W, foot, [gate, ...ways]);
    f.wall(z(3.6), rim, W, block, high);
    for (const h of high) steel(f, h, black, { cols: 4, rows: 3, bars: [0.25, 0.5, 0.75], rails: [0.36] });
    shutter(f, gate, grey, black);
    for (const h of ways) f.rect(h.u, h.u + h.w, h.lo, h.hi, 0.03, black);
    // A square duct climbs the wall, where the survey has it stand out.
    f.block(3.3, 6.3, -1.2, z(3.6), W, 1, foot);
    f.block(3.3, 6.3, z(3.6), z(5), W, 1, block);
    f.block(3.3, 6.3, z(5), rim + 1.6, W, 1, silver);
    for (const q of [5.9, 6.9, 7.9]) f.block(3.24, 6.36, z(q), z(q) + 0.1, W, 1.06, grey);
    f.gable([[0, rim + 0.1], [m, rim + 1.7], [to, rim + 0.1], [f.span, rim + 0.1]], rim, W, 0.3, block, tarred);
  };

  const south = kit.fronts.filter((f) => f.faces(176, 20)).sort((p, q) => q.span - p.span)[0], wests = kit.fronts.filter((f) => f.faces(266, 20) && f.span > 2), main = wests.sort((p, q) => q.span - p.span)[0];
  const east = kit.fronts.filter((f) => f.faces(86, 20)).sort((p, q) => q.span - p.span)[0];
  kit.square([south, main, east, ...wests].filter((f) => !!f), 0.3);
  for (const f of kit.fronts) {
    if (f === south) corner(f, false);
    else if (f === main) corner(f, true);
    else if (wests.includes(f)) plain(f, f.span > 5 && f.span < 9);
    else if (f === east) utah(f);
    else plainBack(f, kit, rim, plum);
  }
}

export const potrero255: Record<string, Design> = { "b-255-potrero-ave": { floors: 2, build: cornice } };
