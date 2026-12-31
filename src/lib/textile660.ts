import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit } from "./oldFronts";
import { boss, brick, levels, metal, stone, teeth } from "./oldPaint";
import { plainBack } from "./plainBack";

/**
 * The Textile Building, 658 and 660 Mission Street at the corner of Annie: four
 * storeys of yellow brick, 1906. The survey record in the city's case file
 * 2007.0558MTZU describes and shows it: four bays on Mission and six on Annie,
 * a white ground floor with an entablature, on plain columns in front and
 * rusticated piers down the alley; a rusticated second floor with paired
 * windows, each under a broken pediment of sheet metal round a cartouche; two
 * plainer floors between brick pilasters, and a moulded cornice with dentils.
 * Guesses: the shades, the measures, glass in the shopfronts that were boarded
 * up in the photograph, and the other two sides.
 * https://sfplanning.s3.amazonaws.com/default/files/meetingarchive/planning_dept/commissions.sfplanning.org/hpcpackets/2007.0558MTZU.pdf
 */
const W = 0.2, P = 0.42;

function textile(kit: Kit) {
  const wall = brick(0xa39781), sunk = brick(0x978b76), trim = stone(0xbdb4a1), white = stone(0xcfccc4), shade = stone(0xb3b0a8), sash = metal(0xc6c1b4), dark = metal(0x2b2e30), crown = metal(0x6d706a), side = brick(0x9a8d78), iron = metal(0x8d8778), coping = metal(0x6c6a62);
  const marks = [0, 4.95, 8.75, 12.45, 17.71], z = levels(kit, marks), rim = kit.deck + 0.05;

  const street = (f: Front, n: number, mission: boolean) => {
    const s = f.span, edge = 0.85, pitch = (s - 2 * edge) / n, at = (k: number) => edge + k * pitch, pair = Math.min(1.95, pitch * 0.62);
    const holes = (lo: number, hi: number): Hole[] => Array.from({ length: n }, (_, k) => ({ u: at(k + 0.5) - pair / 2, w: pair, lo: z(lo), hi: z(hi), back: 0.02 }));
    const pairs = (list: Hole[]) => {
      for (const { u, w, lo, hi } of list) {
        const m = u + w / 2, mid = (lo + hi) / 2;
        for (const [a, b] of [[u + 0.05, m - 0.09], [m + 0.09, u + w - 0.05]]) {
          f.glaze({ u: a, w: b - a, lo: lo + 0.05, hi: hi - 0.05, back: 0.02, sash: { cols: 1, rows: 2 } });
          f.block(a, b, mid - 0.035, mid + 0.035, 0.02, 0.08, sash);
        }
        f.block(m - 0.09, m + 0.09, lo, hi, 0.02, W - 0.02, sash);
        for (const [a, b, c, d] of [[u, u + 0.05, lo, hi], [u + w - 0.05, u + w, lo, hi], [u, u + w, lo, lo + 0.05], [u, u + w, hi - 0.05, hi]]) f.rect(a, b, c, d, 0.05, sash);
      }
    };
    // The white ground floor.
    if (mission) {
      const shops = Array.from({ length: n }, (_, k) => ({ u: at(k) + 0.32, w: pitch - 0.64, lo: 0.02, hi: z(3.75), back: 0.02 }));
      f.wall(-1.2, z(4.05), W, white, shops);
      shops.forEach((h, k) => {
        f.glaze({ ...h, lo: k === 3 ? 0.1 : 0.6, hi: z(2.7), sash: { cols: 2, rows: 1, shop: true } });
        f.glaze({ ...h, lo: z(2.85), sash: { cols: 4, rows: 1, shop: true } });
        f.block(h.u, h.u + h.w, z(2.7), z(2.85), 0.02, 0.14, white);
        f.rect(h.u, h.u + h.w, 0.02, k === 3 ? 0.1 : 0.6, 0.05, k === 3 ? dark : white);
      });
      for (let k = 0; k <= n; k++) { const a = k ? at(k) - 0.27 : 0, b = k < n ? at(k) + 0.27 : s; f.block(a, b, -1.2, z(3.85), W, P, white); f.block(a, b, z(3.85), z(4.05), W, P + 0.08, white); }
    } else {
      const low = Array.from({ length: n }, (_, k): Hole => ({ u: at(k + 0.5) - 0.7, w: 1.4, lo: k === 4 ? 0.02 : z(1.5), hi: z(3.3), back: 0.02, ...(k % 2 ? { fill: k === 1 ? shade : dark } : { sash: { cols: 2, rows: 2 } }) }));
      f.wall(-1.2, z(4.05), W, white, low);
      for (let k = 0; k <= n; k++) {
        const a = k ? at(k) - 0.5 : 0, b = k < n ? at(k) + 0.5 : s;
        for (let q = -1.2; q < 3.7; q += 0.62) f.block(a, b, q < 0 ? q : z(q), z(Math.min(q + 0.5, 3.85)), W, P, white);
      }
    }
    f.band(z(4.05), z(4.45), W, P, white);
    f.band(z(4.45), z(4.72), W, P + 0.12, white);
    f.band(z(4.72), z(4.95), W, P + 0.26, trim);

    // The rusticated floor, courses standing clear of the joints.
    const second = holes(5.7, 7.65);
    f.wall(z(4.95), z(8.75), W, sunk, second);
    pairs(second);
    for (let k = 0; k <= n; k++) {
      const a = k ? second[k - 1].u + pair + 0.12 : 0, b = k < n ? second[k].u - 0.12 : s;
      for (let q = 5.02; q < 7.7; q += 0.55) f.block(a, b, z(q), z(q + 0.44), W, P - 0.04, wall);
    }
    for (const h of second) {
      const m = h.u + h.w / 2, l = h.u - 0.42, r = h.u + h.w + 0.42, base = z(7.98);
      f.block(h.u - 0.1, h.u + h.w + 0.1, h.lo - 0.16, h.lo, W, P + 0.04, trim);
      for (const [a, b] of [[h.u + 0.06, h.u + h.w * 0.22], [m - 0.16, m + 0.16], [h.u + h.w * 0.78, h.u + h.w - 0.06]]) f.face([[a + 0.04, h.hi + 0.02], [b - 0.04, h.hi + 0.02], [b, base], [a, base]], P, wall);
      f.block(l, r, base, base + 0.16, W, P + 0.32, trim);
      teeth(f, l + 0.1, r - 0.1, 0.2, 0.09, base - 0.12, base, W, P + 0.2, trim);
      // Two slopes that stop short and curl, and the shield between them.
      for (const d of [-1, 1]) {
        const out = d < 0 ? l : r, stop = m + d * 0.38, low = base + 0.16, high = base + 0.52;
        if (d < 0) f.bar(out, low, stop, high, 0.17, W, P + 0.34, trim);
        else f.bar(stop, high, out, low, 0.17, W, P + 0.34, trim);
        f.face(d < 0 ? [[out + 0.3, low], [stop, low], [stop, high]] : [[stop, low], [out - 0.3, low], [stop, high]], W + 0.06, trim);
        boss(f, stop + d * 0.02, high + 0.13, 0.17, W, P + 0.18, trim);
      }
      f.face([[m - 0.12, base + 0.2], [m + 0.12, base + 0.2], [m + 0.26, base + 0.55], [m + 0.2, base + 0.92], [m - 0.2, base + 0.92], [m - 0.26, base + 0.55]], P + 0.3, trim);
      boss(f, m, base + 0.58, 0.16, P + 0.3, 0.1, trim);
    }

    // Two plainer floors, their windows sunk between tall pilasters.
    f.band(z(8.75), z(8.9), W, W + 0.1, trim);
    const third = holes(9.4, 11.6), fourth = holes(13, 15.2);
    f.wall(z(8.9), z(12.45), W, sunk, third);
    f.wall(z(12.45), z(16), W, sunk, fourth);
    pairs(third); pairs(fourth);
    for (const h of [...third, ...fourth]) f.block(h.u - 0.1, h.u + h.w + 0.1, h.lo - 0.15, h.lo, W, W + 0.13, trim);
    for (const h of third) f.block(h.u, h.u + h.w, z(11.95), z(12.45), W, W + 0.05, trim);
    for (let k = 0; k <= n; k++) {
      const a = k ? third[k - 1].u + pair + 0.2 : 0, b = k < n ? third[k].u - 0.2 : s;
      f.block(a, b, z(8.9), z(15.7), W, P, wall);
      f.block(a - (k ? 0.05 : 0), b + (k < n ? 0.05 : 0), z(15.5), z(15.7), W, P + 0.06, trim);
      // The moulded strip that frames each bay.
      for (const [u, on] of [[a - 0.09, k > 0], [b, k < n]] as const) if (on) f.block(u, u + 0.09, z(8.9), z(15.5), W, W + 0.12, trim);
    }
    f.band(z(16), z(16.4), W, P, trim);
    f.wall(z(16.4), z(17.45), W, sunk);
    teeth(f, 0.02, s - 0.02, 0.36, 0.2, z(16.4), z(16.66), W, P + 0.24, trim);
    f.band(z(16.66), z(16.86), W, P + 0.3, trim);
    f.band(z(16.86), z(17.25), W, P + 0.62, crown);
    f.band(z(17.25), z(17.45), W, P + 0.76, crown);
    f.wall(z(17.45), rim, W, wall);
    f.parapet(W, kit.top, rim, 0.35, wall, coping);
    if (!mission) f.fireEscape(at(2.5) - 1.5, 3, [5.2, 9, 12.6].map(z), P, iron);
  };

  const mission = kit.fronts.find((f) => f.faces(135, 25) && f.span > 12), annie = kit.fronts.find((f) => f.faces(225, 25) && f.span > 18);
  const known = kit.fronts.filter((f) => f === mission || f === annie);
  kit.square(known, 0.3);
  for (const f of kit.fronts) {
    if (known.includes(f)) street(f, f === mission ? 4 : 6, f === mission);
    else plainBack(f, kit, rim, side, f.faces(315, 25) ? { z, rows: marks.slice(1, 4).map((m) => [m + 0.8, m + 2.8]), bay: 3.6 } : undefined);
  }
}

export const textile660: Record<string, Design> = { "b-660-mission-st": { floors: 4, build: textile } };
