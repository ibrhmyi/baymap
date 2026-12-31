import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit } from "./oldFronts";
import { boss, levels, letters, metal, stone } from "./oldPaint";
import { plainBack } from "./plainBack";

/**
 * 639 Howard Street: two storeys of 1910, refaced in the Late Moderne manner.
 * The survey record in the city's case file 2007.0558MTZU describes and shows
 * it: olive stucco, four shopfronts of the 1950s with doors in three of them,
 * a ribbon of four aluminium windows in one thin frame, three pale fleurs-de-lis
 * on the frieze, a flagpole and a simple cornice. The measures are read off the
 * photograph. Guesses: the shades, and the sides and back.
 * https://sfplanning.s3.amazonaws.com/default/files/meetingarchive/planning_dept/commissions.sfplanning.org/hpcpackets/2007.0558MTZU.pdf
 */
const W = 0.16;

function moderne(kit: Kit) {
  const olive = stone(0x71674f), deep = stone(0x625945), buff = stone(0x94876e), pale = stone(0xcfc6b2), silver = metal(0xb4b7b6), dark = metal(0x202224), side = stone(0x8d877a), coping = metal(0x7c735c);
  const z = levels(kit, [0, 4.6, 9.52]), rim = kit.deck + 0.05;

  const street = (f: Front) => {
    const s = f.span, x = (n: number) => n * s, head = 3.3;
    const shop = (a: number, b: number): Hole => ({ u: x(a), w: x(b - a), lo: 0.02, hi: head, back: 0.03 });
    const show = shop(0.055, 0.092), first = shop(0.12, 0.217), others = [shop(0.263, 0.453), shop(0.493, 0.69), shop(0.727, 0.946)];
    f.wall(-1.2, z(5.2), W, olive, [{ ...show, lo: 0.7 }, first, ...others]);
    f.glaze({ ...show, lo: 0.7, sash: { cols: 1, rows: 1, shop: true } });
    /** Two leaves under a light. */
    const doors = (u: number, w: number) => {
      f.glaze({ u, w, lo: 0.12, hi: 2.2, back: 0.05, sash: { cols: 2, rows: 1, shop: true } });
      for (const p of [u - 0.04, u + w / 2 - 0.05, u + w - 0.04]) f.block(p, p + 0.08, 0.02, 2.2, 0.05, 0.13, silver);
      f.block(u, u + w, 2.18, 2.28, 0.05, 0.13, silver);
      f.rect(u, u + w, 0.02, 0.12, 0.06, silver);
    };
    f.glaze({ ...first, lo: 2.28, sash: { cols: 1, rows: 1, shop: true } });
    doors(first.u + 0.05, first.w - 0.1);
    others.forEach((h, i) => {
      f.glaze({ ...h, lo: 2.28, sash: { cols: 3, rows: 1, shop: true } });
      const at = h.u + h.w * [0.24, 0.24, 0][i], wide = i < 2 ? 1.75 : 0;
      if (wide) doors(at, wide);
      for (const [a, b] of [[h.u, at], [at + wide, h.u + h.w]]) if (b - a > 0.3) {
        f.glaze({ u: a, w: b - a, lo: 0.42, hi: 2.2, back: 0.03, sash: { cols: b - a > 2.4 ? 2 : 1, rows: 1, shop: true } });
        f.rect(a, b, 0.02, 0.42, 0.04, dark);
        f.block(a, b, 2.18, 2.28, 0.03, 0.11, i ? dark : silver);
      }
      if (!i) letters(f, "639", h.u + h.w / 2 - 0.3, 2.68, 0.28, 0.07, pale);
      // The last two shops wear black frames.
      else for (const [a, b, c, d] of [[h.u - 0.16, h.u, 0, head + 0.12], [h.u + h.w, h.u + h.w + 0.16, 0, head + 0.12], [h.u, h.u + h.w, head, head + 0.12]]) f.block(a, b, c, d, W, W + 0.05, dark);
    });
    // The ribbon: four windows, three panes high, in a frame as wide as the front.
    const lo = z(5.4), hi = z(7.1), windows = [[0.044, 0.228], [0.26, 0.455], [0.49, 0.687], [0.73, 0.937]].map(([a, b]): Hole => ({ u: x(a), w: x(b - a), lo, hi, back: 0.05, sash: { cols: 4, rows: 3, white: true } }));
    f.wall(z(5.2), z(7.3), W + 0.02, buff, windows);
    for (const h of windows) f.block(h.u - 0.04, h.u + h.w + 0.04, lo - 0.07, lo, W, W + 0.08, silver);
    for (const [a, b, c, d] of [[0.02, s - 0.02, z(5.2) - 0.06, z(5.2)], [0.02, s - 0.02, z(7.3), z(7.3) + 0.06], [0.02, 0.08, z(5.2), z(7.3)], [s - 0.08, s - 0.02, z(5.2), z(7.3)]]) f.block(a, b, c, d, W, W + 0.14, silver);
    f.wall(z(7.3), z(9.05), W, olive);
    for (const c of [0.137, 0.47, 0.828]) {
      const u = x(c), m = z(8.2), v = W + 0.04;
      f.face([[u - 0.1, m - 0.05], [u + 0.1, m - 0.05], [u + 0.13, m + 0.2], [u, m + 0.42], [u - 0.13, m + 0.2]], v, pale);
      for (const side of [-1, 1]) {
        boss(f, u + side * 0.24, m + 0.1, 0.1, W, 0.04, pale);
        const [a, b] = side < 0 ? [u - 0.3, u - 0.06] : [u + 0.06, u + 0.3];
        f.bar(a, side < 0 ? m + 0.06 : m - 0.06, b, side < 0 ? m - 0.06 : m + 0.06, 0.08, W, v, pale);
      }
      f.rect(u - 0.2, u + 0.2, m - 0.12, m - 0.05, v + 0.01, pale);
      f.face([[u - 0.05, m - 0.35], [u + 0.05, m - 0.35], [u + 0.09, m - 0.12], [u - 0.09, m - 0.12]], v, pale);
    }
    f.band(z(9.05), z(9.16), W, W + 0.1, deep);
    f.wall(z(9.16), rim, W, olive);
    f.band(rim - 0.2, rim, W, W + 0.14, deep);
    f.parapet(W, kit.top, rim, 0.35, olive, coping);
    f.block(x(0.245) - 0.05, x(0.245) + 0.05, z(7.6), rim + 2.6, W + 0.18, W + 0.28, silver);
    f.block(x(0.245) - 0.07, x(0.245) + 0.07, z(7.7), z(7.85), W, W + 0.3, silver);
  };

  const front = kit.fronts.find((f) => f.faces(315, 25) && f.span > 12);
  if (front) kit.square([front], 0.3);
  for (const f of kit.fronts) {
    if (f === front) street(f);
    else plainBack(f, kit, rim, side, f.faces(135, 25) ? { z, rows: [[1.2, 3.2], [5.6, 7.6]], bay: 3.8 } : undefined);
  }
}

export const howard639: Record<string, Design> = { "b-639-howard-st": { floors: 2, build: moderne } };
