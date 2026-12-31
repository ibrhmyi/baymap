import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit } from "./oldFronts";
import { boss, brick, levels, letters, metal, stone, teeth } from "./oldPaint";
import { plainBack } from "./plainBack";

/**
 * The Veronica Building, 647 and 649 Mission Street: five storeys of 1907,
 * brick on heavy timber. The survey record in the city's case file
 * 2007.0558MTZU describes and shows it: yellow brick in three bays, the middle
 * one wider, rusticated pilasters with Art Nouveau terracotta at their heads,
 * jack arches, dark sash under transoms, a cornice between the fourth and fifth
 * floors, the name on a panel under a bracketed cornice, a fire escape on the
 * left bay, and three low arches at the street; red brick at the back on Minna
 * Street, two bays wide. Guesses: the shades and measures. The blue sign that
 * hung on the right pier is left off.
 * https://sfplanning.s3.amazonaws.com/default/files/meetingarchive/planning_dept/commissions.sfplanning.org/hpcpackets/2007.0558MTZU.pdf
 */
const W = 0.18, P = 0.4;

function veronica(kit: Kit) {
  const buff = brick(0xa39070), pale = stone(0xc3b48f), dark = metal(0x453f3a), infill = brick(0x5f4740), stoneBase = stone(0x8d8068), sash = metal(0x292623), door = metal(0x23262a), iron = metal(0xbcb399), red = brick(0x8a5444), side = brick(0x97836a), coping = metal(0x5d554c);
  const marks = [0, 2.5, 5, 9.15, 13.3, 17.45, 22.98], z = levels(kit, marks), rim = kit.deck + 0.05;
  const rows = [[5.75, 8.3], [9.9, 12.45], [14.05, 16.45], [18.1, 20.4]];

  const street = (f: Front) => {
    const s = f.span, x = (n: number) => n * s;
    const bays = [[0.075, 0.235, 2], [0.315, 0.665, 4], [0.745, 0.905, 2]].map(([a, b, cols]) => ({ u: x(a), w: x(b - a), cols }));
    // Three low arches in later brick, glazed; the way in is the middle one.
    const arches: Hole[] = [[0.06, 0.262], [0.315, 0.665], [0.72, 0.922]].map(([a, b], i) => ({ u: x(a), w: x(b - a), lo: 0.02, hi: z(3.5), arch: i === 1 ? 0.75 : 0.5, back: 0.03 }));
    f.wall(-1.2, z(4.35), W, infill, arches);
    for (const [i, h] of arches.entries()) {
      f.glaze({ ...h, lo: i === 1 ? 0.1 : 0.55, sash: { cols: i === 1 ? 4 : 2, rows: 2, shop: true } });
      f.rect(h.u, h.u + h.w, 0.02, i === 1 ? 0.1 : 0.55, 0.05, i === 1 ? door : infill);
      if (i === 1) for (const k of [0.3, 0.5, 0.7]) f.block(h.u + h.w * k - 0.05, h.u + h.w * k + 0.05, 0.05, 2.45, 0.05, 0.15, door);
      if (i === 1) f.block(h.u + 0.05, h.u + h.w - 0.05, 2.4, 2.52, 0.05, 0.15, door);
    }
    for (const [a, b] of [[0, 0.045], [0.955, 1]]) f.block(x(a), x(b), -1.2, z(4.35), W, P - 0.02, stoneBase);
    f.band(z(4.35), z(4.95), W, W + 0.12, stoneBase);
    f.band(z(4.95), z(5.08), W, P + 0.08, dark);

    rows.forEach(([a, b], i) => {
      const lo = z(a), hi = z(b), foot = i === 3 ? z(17.55) : i ? z(marks[i + 2]) : z(5.08), head = i === 2 ? z(17) : i === 3 ? z(20.95) : z(marks[i + 3]), rail = hi - (hi - lo) * 0.27;
      f.wall(foot, head, W, buff, bays.map(({ u, w }) => ({ u, w, lo, hi, back: 0.02 })));
      for (const { u, w, cols } of bays) {
        f.glaze({ u, w, lo: lo + 0.06, hi: rail - 0.05, back: 0.02, sash: { cols, rows: 1 } });
        f.glaze({ u, w, lo: rail + 0.05, hi: hi - 0.06, back: 0.02, sash: { cols, rows: 1 } });
        for (let k = 0; k <= cols; k++) { const e = u + (k * w) / cols, t = k % 2 ? 0.045 : 0.085; f.block(Math.max(u, e - t), Math.min(u + w, e + t), lo, hi, 0.02, W - 0.04, sash); }
        for (const [p, q] of [[lo, lo + 0.07], [rail - 0.07, rail + 0.07], [hi - 0.07, hi]]) f.block(u, u + w, p, q, 0.02, W - 0.05, sash);
        f.block(u - 0.12, u + w + 0.12, lo - 0.17, lo, W, W + 0.13, pale);
        // A jack arch, its end stones raked and one at the crown.
        const m = u + w / 2, tall = 0.42;
        for (const [l, r, L, R] of [[u, u + 0.42, u - 0.24, u + 0.26], [m - 0.18, m + 0.18, m - 0.25, m + 0.25], [u + w - 0.42, u + w, u + w - 0.26, u + w + 0.24]]) f.face([[l, hi + 0.01], [r, hi + 0.01], [R, hi + tall], [L, hi + tall]], W + 0.05, pale);
      }
    });
    // Pilasters: raised courses of brick from the second floor to the fourth.
    const piers = [[0.004, 0.062], [0.25, 0.3], [0.68, 0.73], [0.938, 0.996]];
    for (const [a, b] of piers) {
      const [l, r] = [x(a), x(b)], m = (l + r) / 2, top = 16.95;
      f.block(l, r, z(5.08), z(top), W, P - 0.14, buff);
      for (let q = 5.2; q < 14.8; q += 0.62) f.block(l - 0.03, r + 0.03, z(q), z(q + 0.46), W, P, buff);
      // Whiplash curls, a drop between them, and the metal capital.
      f.block(l - 0.02, r + 0.02, z(14.95), z(top), W, P - 0.06, pale);
      for (const d of [-1, 1]) { boss(f, m + d * 0.24, z(16.45), 0.2, P - 0.06, 0.1, pale); f.bar(m + d * 0.1, z(15.2), m + d * 0.3, z(16.2), 0.1, P - 0.06, P, pale); }
      f.block(m - 0.07, m + 0.07, z(15.05), z(16.3), P - 0.06, P + 0.04, pale);
      f.block(l - 0.06, r + 0.06, z(16.8), z(17), W, P + 0.06, dark);
      f.block(l, r, z(17.6), z(20.85), W, P - 0.12, buff);
      for (let q = 17.75; q < 20.4; q += 0.62) f.block(l - 0.03, r + 0.03, z(q), z(q + 0.46), W, P - 0.04, buff);
      f.block(l - 0.06, r + 0.06, z(20.6), z(20.95), W, P + 0.02, dark);
    }
    f.band(z(17), z(17.25), W, P + 0.08, dark);
    f.band(z(17.25), z(17.55), W, P + 0.34, dark);
    // The frieze with the name, and the cornice on its brackets.
    f.band(z(20.95), z(21.08), W, P + 0.06, dark);
    f.wall(z(21.08), z(22), W, buff);
    const text = "VERONICA BUILDING", size = 0.4, long = letters(f, text, 0, 0, size, 0, pale, false);
    f.block(s / 2 - long / 2 - 0.35, s / 2 + long / 2 + 0.35, z(21.2), z(21.9), W, W + 0.06, pale);
    letters(f, text, s / 2 - long / 2, z(21.55) - size / 2, size, W + 0.075, stone(0x6d5f49));
    f.band(z(22), z(22.2), W, P + 0.02, dark);
    f.wall(z(22.2), z(22.75), W, dark);
    teeth(f, 0.15, s - 0.15, 0.62, 0.24, z(22.2), z(22.75), W, P + 0.52, dark);
    f.band(z(22.75), z(23.2), W, P + 0.75, dark);
    f.wall(z(23.2), rim, W, buff);
    f.parapet(W, kit.top, rim, 0.35, buff, coping);
    f.fireEscape(bays[0].u - 0.45, bays[0].w + 0.9, [5.35, 9.5, 13.65, 17.8].map(z), P + 0.02, iron);
  };

  const front = kit.fronts.find((f) => f.faces(315, 25) && f.span > 10);
  if (front) kit.square([front], 0.3);
  for (const f of kit.fronts) {
    if (f === front) street(f);
    else plainBack(f, kit, rim, f.faces(135, 25) ? red : side, f.faces(135, 25) ? { z, rows: rows.map(([a, b]) => [a, b - 0.2]), bay: 4.2 } : undefined);
  }
}

export const veronica649: Record<string, Design> = { "b-649-mission-st": { floors: 6, build: veronica } };
