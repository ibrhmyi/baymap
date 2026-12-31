import type { Design } from "./oldDesigns";
import type { Front, Kit } from "./oldFronts";
import { levels, letters, metal, stone, brick, teeth } from "./oldPaint";
import { plainBack } from "./plainBack";

/**
 * The Merritt Building, 612 Howard Street: six storeys of 1907 on heavy timber
 * and cast iron. The survey record in the city's case file 2007.0558MTZU
 * describes and shows it: five bays of paired windows between shallow
 * pilasters, moulded frames round the top floor, a fire escape on the middle
 * bay, glass shopfronts between iron piers, a white portal in the second bay,
 * and a plain parapet where the cornice was. Guesses: the shades, the
 * measures, and the sides and back.
 * https://sfplanning.s3.amazonaws.com/default/files/meetingarchive/planning_dept/commissions.sfplanning.org/hpcpackets/2007.0558MTZU.pdf
 */
const W = 0.16, P = 0.34;

function merritt(kit: Kit) {
  const white = stone(0xd6d2c8), trim = stone(0xdedbd2), soft = stone(0xb9b4a8), cast = metal(0x4d5457), dark = metal(0x23282a), frame = metal(0xc9c6bd), side = brick(0xa08a74), escape = metal(0xcfccc4), coping = metal(0xa9a59b);
  const marks = [0, 5.2, 9.25, 13.3, 17.35, 21.4, 25.7], z = levels(kit, marks), rim = kit.deck + 0.05;

  const street = (f: Front) => {
    const n = 5, pitch = f.span / n, pier = 0.92;
    const bay = (k: number) => ({ u0: k * pitch + pier / 2, u1: (k + 1) * pitch - pier / 2 });
    // The shopfronts: a tall light, a dark rail and a row of transoms.
    const shops = Array.from({ length: n }, (_, k) => { const { u0, u1 } = bay(k); return { u: u0 + 0.05, w: u1 - u0 - 0.1, lo: 0.05, hi: z(4.35), back: 0.03 }; });
    f.wall(-1.2, z(4.55), W, cast, shops);
    shops.forEach((h, k) => {
      f.glaze({ ...h, lo: 0.45, hi: z(2.95), sash: { cols: 3, rows: 1, shop: true } });
      f.glaze({ ...h, lo: z(3.2), sash: { cols: 3, rows: 1, shop: true } });
      f.rect(h.u, h.u + h.w, 0, 0.45, h.back, dark);
      f.block(h.u, h.u + h.w, z(2.95), z(3.2), h.back, W + 0.05, dark);
      if (k !== 1) return;
      // The way in to the floors above.
      const [a, b] = [h.u + h.w * 0.08, h.u + h.w * 0.72];
      for (const [p, q] of [[a, a + 0.22], [b - 0.22, b]]) f.block(p, q, 0, 2.95, h.back, W + 0.3, trim);
      f.block(a, b, 2.6, 2.95, h.back, W + 0.32, trim);
      f.rect(a + 0.22, b - 0.22, 0.05, 2.6, h.back + 0.02, dark);
      letters(f, "612", (a + b) / 2 - 0.27, 2.66, 0.22, W + 0.335, dark);
    });
    for (let k = 0; k <= n; k++) {
      const a = Math.max(0, k * pitch - 0.34), b = Math.min(f.span, k * pitch + 0.34);
      f.block(a, b, -1.2, z(4.35), W, W + 0.16, cast);
      f.rect(a + 0.2, b - 0.2, 0.7, z(4), W + 0.175, dark);
      f.block(a - 0.05, b + 0.05, -1.2, 0.5, W, W + 0.22, cast);
    }
    f.band(z(4.55), z(4.95), W, P, white);
    f.wall(z(4.95), z(5.24), W, soft);
    teeth(f, 0.1, f.span - 0.1, 0.3, 0.14, z(4.95), z(5.08), W, P + 0.12, trim);
    f.band(z(5.08), z(5.24), W, P + 0.24, trim);

    for (let i = 1; i < 6; i++) {
      const last = i === 5, lo = z(marks[i] + (last ? 0.95 : 0.75)), hi = z(marks[i] + (last ? 3 : 3.35)), foot = i === 1 ? z(5.24) : last ? z(21.72) : z(marks[i]), head = last ? z(24.85) : i === 4 ? z(21.2) : z(marks[i + 1]);
      const pairs = Array.from({ length: n }, (_, k) => { const { u0, u1 } = bay(k); return { u: u0 + 0.1, w: u1 - u0 - 0.2, lo, hi, back: 0.03 }; });
      f.wall(foot, head, W, white, pairs);
      for (const h of pairs) {
        const m = h.u + h.w / 2;
        for (const [a, b] of [[h.u + 0.05, m - 0.12], [m + 0.12, h.u + h.w - 0.05]]) {
          f.glaze({ u: a, w: b - a, lo: lo + 0.05, hi: hi - 0.05, back: 0.03, sash: { cols: 1, rows: 2 } });
          f.block(a, b, (lo + hi) / 2 - 0.035, (lo + hi) / 2 + 0.035, 0.03, 0.1, frame);
        }
        f.block(m - 0.12, m + 0.12, lo, hi, 0.03, W + 0.02, frame);
        for (const [a, b, c, d] of [[h.u, h.u + 0.05, lo, hi], [h.u + h.w - 0.05, h.u + h.w, lo, hi], [h.u, h.u + h.w, lo, lo + 0.05], [h.u, h.u + h.w, hi - 0.05, hi]]) f.rect(a, b, c, d, 0.06, frame);
        f.block(h.u - 0.08, h.u + h.w + 0.08, lo - 0.18, lo, W, W + 0.13, trim);
        f.rect(h.u, h.u + h.w, lo - 0.26, lo - 0.18, W + 0.012, soft);
        if (last) {
          for (const [a, b, c, d] of [[h.u - 0.16, h.u, lo, hi], [h.u + h.w, h.u + h.w + 0.16, lo, hi], [h.u - 0.16, h.u + h.w + 0.16, hi, hi + 0.18]]) f.block(a, b, c, d, W, W + 0.1, trim);
        } else f.block(h.u, h.u + h.w, hi, hi + 0.12, W, W + 0.07, trim);
      }
    }
    for (let k = 0; k <= n; k++) {
      const a = Math.max(0, k * pitch - pier / 2 + 0.02), b = Math.min(f.span, k * pitch + pier / 2 - 0.02);
      f.block(a, b, z(5.24), z(21.2), W, P, white);
      f.block(a - 0.03, b + 0.03, z(20.75), z(20.95), W, P + 0.06, trim);
      f.block(a, b, z(21.72), z(24.85), W, P - 0.08, white);
    }
    // The belt under the top floor, and the parapet.
    f.band(z(21.2), z(21.4), W, P + 0.08, white);
    f.wall(z(21.4), z(21.72), W, soft);
    teeth(f, 0.1, f.span - 0.1, 0.3, 0.14, z(21.4), z(21.54), W, P + 0.2, trim);
    f.band(z(21.54), z(21.72), W, P + 0.34, trim);
    f.band(z(24.85), z(25.02), W, P + 0.02, trim);
    f.wall(z(25.02), rim, W, white);
    f.band(rim - 0.42, rim - 0.2, W, P + 0.1, trim);
    f.parapet(W, kit.top, rim, 0.35, white, coping);
    f.fireEscape(2.5 * pitch - 1.9, 3.8, marks.slice(1, 6).map((m) => z(m) + 0.28), P + 0.12, escape);
    for (const u of [2.5 * pitch + 0.9, 2.5 * pitch + 1.3]) f.block(u, u + 0.05, z(21.7), rim + 0.9, P + 0.4, P + 0.45, escape);
  };

  const front = kit.fronts.find((f) => f.faces(135, 25) && f.span > 18);
  if (front) kit.square([front], 0.3);
  for (const f of kit.fronts) {
    if (f === front) street(f);
    else plainBack(f, kit, rim, side, f.faces(315, 25) ? { z, rows: marks.slice(1, 6).map((m) => [m + 0.9, m + 3]), bay: 3.8 } : undefined);
  }
}

export const merritt612: Record<string, Design> = { "b-612-howard-st": { floors: 6, build: merritt } };
