import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit } from "./oldFronts";
import { boss, levels, metal, stone } from "./oldPaint";
import { plainBack } from "./plainBack";

/**
 * The Atlas Building, 604 Mission Street: ten storeys of 1904 by Frank S. Van
 * Trees, rebuilt in 1906 and given an Art Deco face in the 1930s. The survey
 * record in the city's case file 2007.0558MTZU describes and shows it: painted
 * terra cotta, fluted pilasters the whole height that end in reliefs of urns,
 * five windows to a floor, the fire escape down the middle, a pale green second
 * floor over green shopfronts, and dark awnings. Guesses: the shades, the
 * measures, and the sides and back.
 * https://sfplanning.s3.amazonaws.com/default/files/meetingarchive/planning_dept/commissions.sfplanning.org/hpcpackets/2007.0558MTZU.pdf
 */
const W = 0.18, P = 0.32;

function atlas(kit: Kit) {
  const cream = stone(0xd9d5c9), shade = stone(0xb0aca2), mint = stone(0xa9b6aa), tile = stone(0x33524a), trim = stone(0xe0dcd1), side = stone(0xbdb7ab), frame = metal(0x4b4a46), black = metal(0x1d1f20), iron = metal(0xa8a59c), coping = metal(0xa5a197);
  const T = 4.062, marks = [0, ...Array.from({ length: 10 }, (_, i) => 4.9 + i * T)], z = levels(kit, marks), rim = kit.deck + 0.05;

  const street = (f: Front) => {
    const s = f.span, columns = [[0.15, 1.2], [0.335, 1.4], [0.512, 0.95], [0.69, 1.4], [0.862, 1.2]];
    const row = (i: number): Hole[] => columns.map(([c, w]) => ({ u: c * s - w / 2, w, lo: z(marks[i] + 0.95), hi: z(marks[i] + 3.15), back: 0.03, sash: { cols: 1, rows: 2 } }));
    // The shops and the door between them.
    const left = { u: 0.055 * s, w: 0.36 * s, lo: 0.05, hi: z(4), back: 0.03 }, right = { ...left, u: 0.605 * s, w: 0.34 * s }, door = { u: 0.445 * s, w: 0.13 * s, lo: 0, hi: z(3.7), back: 0.03 };
    f.wall(-1.2, z(4.75), W, tile, [left, door, right]);
    for (const h of [left, right]) {
      f.glaze({ ...h, lo: 0.5, sash: { cols: 3, rows: 1, shop: true } });
      f.rect(h.u, h.u + h.w, 0, 0.5, h.back, tile);
      f.awning(h.u - 0.1, h.u + h.w + 0.1, z(4.05), 2.85, W, 1.25, black);
    }
    f.glaze({ ...door, lo: 0, hi: 2.5, sash: { cols: 2, rows: 2, shop: true } });
    f.rect(door.u, door.u + door.w, 2.5, door.hi, door.back + 0.01, frame);
    f.band(z(4.75), z(4.9), W, P + 0.05, tile);
    f.wall(z(4.9), z(8.85), W, mint, row(1));
    f.band(z(8.85), z(8.96), W, W + 0.08, trim);
    for (let i = 2; i < 10; i++) f.wall(i > 2 ? z(marks[i]) : z(8.96), z(marks[i + 1]), W, cream, row(i));
    for (let i = 1; i < 10; i++) for (const h of row(i)) {
      f.block(h.u - 0.08, h.u + h.w + 0.08, h.lo - 0.12, h.lo, W, W + 0.09, i === 1 ? mint : trim);
      for (const u of [h.u, h.u + h.w - 0.06]) f.block(u, u + 0.06, h.lo, h.hi, 0.03, 0.1, frame);
      f.block(h.u, h.u + h.w, (h.lo + h.hi) / 2 - 0.04, (h.lo + h.hi) / 2 + 0.04, 0.03, 0.1, frame);
    }
    f.wall(z(marks[10]), rim, W, cream);
    // Pilasters from the shops to the roof, each with four flutes and an urn.
    const top = kit.top - 0.35;
    for (const [c, w] of [[0.034, 0.84], [0.243, 0.62], [0.424, 0.5], [0.6, 0.5], [0.776, 0.62], [0.966, 0.84]]) {
      const u0 = Math.max(0, c * s - w / 2), u1 = Math.min(s, c * s + w / 2), flutes = w > 0.6 ? 4 : 3;
      f.block(u0, u1, z(4.9), z(8.85), W, P, mint);
      f.block(u0, u1, z(8.96), top, W, P, cream);
      for (let k = 0; k < flutes; k++) {
        const u = u0 + ((k + 0.5) * (u1 - u0)) / flutes;
        f.rect(u - 0.035, u + 0.035, z(9.3), top - 2.3, P + 0.012, shade);
      }
      const m = (u0 + u1) / 2, foot = top - 1.95;
      f.block(m - 0.2, m + 0.2, foot, foot + 0.14, P, P + 0.09, trim);
      f.face([[m - 0.07, foot + 0.14], [m + 0.07, foot + 0.14], [m + 0.26, foot + 0.8], [m - 0.26, foot + 0.8]], P + 0.06, shade);
      f.block(m - 0.3, m + 0.3, foot + 0.8, foot + 0.92, P, P + 0.1, trim);
      boss(f, m, foot + 1.25, 0.26, P, 0.08, trim);
    }
    for (const [a, b] of [[0, 1.9], [s - 1.9, s]]) f.block(a, b, rim - 0.02, rim + 0.5, -0.15, W + 0.04, cream);
    f.parapet(W, kit.top, rim, 0.35, cream, coping);
    f.fireEscape(0.512 * s - 1.35, 2.7, marks.slice(1, 10).map((m) => z(m) + 0.45), P, iron);
  };

  const front = kit.fronts.find((f) => f.faces(135, 25) && f.span > 10);
  if (front) kit.square([front], 0.3);
  for (const f of kit.fronts) {
    if (f === front) street(f);
    else plainBack(f, kit, rim, side, f.faces(315, 25) ? { z, rows: marks.slice(1, 10).map((m) => [m + 0.9, m + 3]), bay: 3.1 } : undefined);
  }
}

export const atlas604: Record<string, Design> = { "b-604-mission-st": { floors: 10, build: atlas } };
