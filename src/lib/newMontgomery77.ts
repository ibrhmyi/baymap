import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit } from "./oldFronts";
import { levels, metal, stone, teeth } from "./oldPaint";
import { plainBack } from "./plainBack";
import { shutter } from "./workshop";

/**
 * 77 and 79 New Montgomery Street, between Jessie and Mission. The Academy of
 * Art report in the city's case file 2008.0586E (site ES-27) describes and
 * shows it: five storeys, the lower two of 1913 and the upper three of 1920,
 * eight bays on New Montgomery and six on Mission, bands of sash windows
 * between sunk panels with an ornament each, a belt course over the second
 * floor, segmental arches along the top one, a stepped cornice, wide shop
 * windows under slim awnings, and the marble entrance Gardner Dailey set back
 * in 1960. Jessie Street is much the same, with openings filled in and a
 * roll-up door at its east end. Guesses: the shades, the measures, four windows
 * to a bay on every side, how many bays on Jessie and which are filled, the bay
 * the entrance takes, and the back.
 * https://sfplanning.s3.amazonaws.com/sfmea/2008.0586E_Volume%202%20Final%20AAU%20ESTM.pdf
 */
const W = 0.16, P = 0.3, FLOORS = [0, 5.7, 9.85, 14, 18.1, 23.54];

function lofts(kit: Kit) {
  const wall = stone(0xd5d1c4), sunk = stone(0xc3bfb2), trim = stone(0xdfdbcf), mark = stone(0x8d8c86), side = stone(0xb3afa4), marble = stone(0x8f8d88), dark = metal(0x2a2c2d), sash = metal(0x55534d), iron = metal(0xb9b5a9), steel = metal(0x85847e), coping = metal(0xa9a598);
  const z = levels(kit, FLOORS), rim = kit.deck + 0.08;

  const street = (f: Front, n: number, entry = -1, filled = 0) => {
    const s = f.span, edge = 0.35, bay = (s - 2 * edge) / n, pier = 0.95, cell = (bay - pier) / 4, glass = cell - 0.4;
    const at = (k: number) => edge + k * bay;
    const row = (i: number, lo: number, hi: number, arch = 0): Hole[] => Array.from({ length: n * 4 }, (_, k) => {
      const blank = i === 1 && k < filled * 4;
      return { u: at(Math.floor(k / 4)) + pier / 2 + ((k % 4) + 0.5) * cell - glass / 2, w: glass, lo: z(lo), hi: z(hi), arch, back: 0.02, ...(blank ? { fill: sunk } : { sash: { cols: 1, rows: 2 } }) };
    });

    // Shop windows from pier to pier, and a panelled band over them.
    const shops = Array.from({ length: n }, (_, k): Hole => ({ u: at(k) + 0.4, w: bay - 0.8, lo: k === entry ? 0.02 : 0.45, hi: z(3.7), back: 0.02 }));
    f.wall(-1.2, z(5.4), W, wall, shops);
    shops.forEach((h, k) => {
      if (k === entry) {
        // Marble cheeks, and paired glass doors well inside them.
        f.rect(h.u, h.u + h.w, h.lo, h.hi, 0.03, marble);
        const u = h.u + 1.1, w = h.w - 2.2;
        f.glaze({ u, w, lo: 0.05, hi: z(3.3), back: 0.05, sash: { cols: 4, rows: 1, shop: true } });
        f.block(u, u + w, z(2.35), z(2.43), 0.05, 0.12, dark);
      } else if (k < filled) {
        if (k === 0) shutter(f, h, steel, dark);
        else f.rect(h.u, h.u + h.w, h.lo, h.hi, 0.03, sunk);
      } else {
        f.glaze({ ...h, sash: { cols: 3, rows: 1, shop: true } });
        f.block(h.u, h.u + h.w, z(3), z(3.08), 0.02, 0.1, dark);
        f.block(h.u - 0.1, h.u + h.w + 0.1, z(3.66), z(3.76), W, 0.85, dark);
      }
      f.rect(at(k) + 0.55, at(k + 1) - 0.55, z(4.25), z(5.05), W + 0.02, sunk);
    });
    f.band(z(5.4), z(5.7), W, P + 0.12, trim);

    const rows = [row(1, 6.55, 8.75), row(2, 10.85, 12.95), row(3, 15, 17.1), row(4, 19.1, 21.3, 0.3)];
    rows.forEach((holes, i) => f.wall(z(FLOORS[i + 1]), i === 3 ? rim : z(FLOORS[i + 2]), W, sunk, holes));
    f.band(z(9.4), z(9.85), W, P + 0.18, trim);
    for (let k = 0; k <= n; k++) {
      const a = k ? at(k) - pier / 2 + 0.12 : 0, b = k < n ? at(k) + pier / 2 - 0.12 : s;
      f.block(a, b, -1.2, z(5.4), W, P, wall);
      f.block(a, b, z(5.7), z(9.4), W, P, wall);
      f.block(a, b, z(9.85), z(21.9), W, P, wall);
    }
    // Slender strips between the windows, and a panel under each.
    for (const [i, holes] of rows.entries()) holes.forEach((h, k) => {
      const m = h.u + h.w / 2, spring = h.hi - (h.arch ?? 0);
      if (k % 4 < 3) f.block(h.u + h.w + 0.1, h.u + h.w + 0.3, i === 1 ? z(9.85) : z(FLOORS[i + 1]), spring, W, W + 0.07, trim);
      f.block(h.u - 0.06, h.u + h.w + 0.06, h.lo - 0.12, h.lo, W, W + 0.12, trim);
      if (!h.fill) f.block(h.u, h.u + h.w, (h.lo + h.hi) / 2 - 0.04, (h.lo + h.hi) / 2 + 0.04, 0.02, 0.09, sash);
      if (i > 1) f.rect(h.u - 0.02, h.u + h.w + 0.02, h.lo - 1.42, h.lo - 1.34, W + 0.015, mark);
      if (i > 0) f.face([[m, h.lo - 0.9], [m + 0.15, h.lo - 0.68], [m, h.lo - 0.46], [m - 0.15, h.lo - 0.68]], W + 0.02, mark);
      if (i === 3) f.block(m - 0.09, m + 0.09, h.hi - 0.02, h.hi + 0.26, W, W + 0.12, trim);
    });

    // The cornice, in three steps.
    f.band(z(21.9), z(22.15), W, P + 0.06, trim);
    teeth(f, 0.05, s - 0.05, 0.6, 0.3, z(22.55), z(22.8), W, P + 0.2, trim);
    f.band(z(22.8), z(23.05), W, P + 0.36, trim);
    f.band(z(23.05), z(23.4), W, P + 0.62, wall);
    f.band(z(23.4), z(23.54), W, P + 0.78, trim);
    f.parapet(W, kit.top, rim, 0.35, wall, coping);
  };

  const find = (bearing: number) => kit.fronts.find((f) => f.faces(bearing, 20) && f.span > 30);
  const main = find(227), mission = find(135), jessie = find(315);
  const known = kit.fronts.filter((f) => f === main || f === mission || f === jessie);
  kit.square(known, 0.3);
  for (const f of kit.fronts) {
    if (f === main) street(f, 8, 3);
    else if (f === mission) {
      street(f, 6);
      f.fireEscape((f.span * 3.5) / 6 - 1.6, 3.2, [6.2, 10.45, 14.6, 18.7].map(z), P, iron);
    } else if (f === jessie) street(f, 6, -1, 2);
    else plainBack(f, kit, rim, side);
  }
}

export const newMontgomery77: Record<string, Design> = { "b-79-new-montgomery-st": { floors: 5, build: lofts } };
