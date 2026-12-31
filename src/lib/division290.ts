import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit } from "./oldFronts";
import { column, levels, letters, metal, stone } from "./oldPaint";
import { plainBack } from "./plainBack";
import { doors, spaced, steel } from "./workshop";

/**
 * 290 Division Street, the Richmond Sanitary Manufacturing Company's building of
 * 1924: four storeys of concrete frame, nearly all glass between the piers. The
 * city's Showplace Square survey (case 2010.0485U) describes and shows it: five
 * bays of steel sash on Division Street and the same on 10th; a doorway between
 * two Composite pilasters under a pediment; a moulded course over the third
 * floor with ornament on the piers; mismatched sash above; a cornice; a fire
 * escape on the second bay; and a blank cut corner. Guesses: the shades, the
 * measures, and the two sides towards the freeway.
 * https://sfplanning.s3.amazonaws.com/commissions/hpcpackets/2010.0485U.pdf
 */
function sanitary(kit: Kit) {
  const beige = stone(0xbdad90), pale = stone(0xd3cab4), tan = stone(0x9a7f5e), green = stone(0x9aa28d), back = stone(0xb2a78f), sash = metal(0xb9b3a2), black = metal(0x27292b), silver = metal(0xa8abab), iron = metal(0xb9ad93), coping = metal(0x8d8371);
  const z = levels(kit, [0, 4.55, 8.35, 12.3, 16.31]), rim = kit.deck + 0.05;

  const street = (f: Front, n: number, main: boolean) => {
    const W = Math.max(0.16, f.proud + 0.12), P = W + 0.14;
    const pitch = f.span / n, pier = main ? 0.95 : 0.8, w = pitch - pier;
    const floor = (lo: number, hi: number, wide = w) => spaced(0, f.span, n, wide, z(lo), z(hi));
    const shops = floor(0.95, 3.85), entry = main ? shops.splice(2, 1)[0] : undefined;
    const gate: Hole[] = entry ? [{ u: 2.5 * pitch - 1.5, w: 3, lo: 0.02, hi: 3.55, back: 0.03 }] : [];
    f.wall(-1.2, z(4.55), W, beige, [...shops, ...gate]);
    shops.forEach((h, k) => {
      f.glaze({ ...h, sash: { cols: 6, rows: 2, shop: true } });
      for (let i = 1; i < 6; i++) f.block(h.u + (w * i) / 6 - 0.03, h.u + (w * i) / 6 + 0.03, h.lo, h.hi, 0.03, 0.1, black);
      f.block(h.u, h.u + w, h.lo + 0.85 + (k % 2) * 0.9, h.lo + 0.93 + (k % 2) * 0.9, 0.03, 0.1, black);
    });
    const second = floor(5.05, 7.7), third = floor(8.95, 11.3), fourth = floor(13.1, 14.85, w * 0.92);
    f.wall(z(4.55), z(8.35), W, beige, second);
    f.wall(z(8.35), z(12.3), W, beige, third);
    f.wall(z(12.3), rim, W, beige, fourth);
    for (const h of [...second, ...third]) { steel(f, h, sash, { cols: 10, rows: 5, bars: [0.2, 0.8], rails: [0.4] }); f.block(h.u - 0.05, h.u + w + 0.05, h.lo - 0.12, h.lo, W, W + 0.1, pale); }
    fourth.forEach((h, k) => { const old = k % 3 === 2; steel(f, h, old ? sash : silver, old ? { cols: 10, rows: 3, bars: [0.2, 0.8] } : { cols: 4, rows: 2, bars: [0.25, 0.75], rails: [0.4] }); f.block(h.u - 0.05, h.u + h.w + 0.05, h.lo - 0.12, h.lo, W, W + 0.1, pale); });
    for (let k = 0; k <= n; k++) {
      const a = Math.max(0, k * pitch - pier / 2 + 0.06), b = Math.min(f.span, k * pitch + pier / 2 - 0.06);
      f.block(a, b, -1.2, z(11.75), W, P, beige);
      f.block(a, b, z(12.75), z(15.2), W, P - 0.04, beige);
      const m = (a + b) / 2;
      for (const d of [-0.2, 0, 0.2]) f.block(m + d - 0.06, m + d + 0.06, z(11.93), z(12.2), P + 0.04, P + 0.1, tan);
    }
    // The course over the third floor, and the cornice.
    f.band(z(11.75), z(11.87), W, P + 0.1, pale);
    f.band(z(11.87), z(12.27), W, P + 0.04, pale);
    f.band(z(12.27), z(12.42), W, P + 0.22, pale);
    f.band(z(12.42), z(12.75), W, P + 0.36, pale);
    f.band(z(15.2), z(15.36), W, P + 0.06, pale);
    f.band(z(15.7), z(15.95), W, P + 0.24, pale);
    f.parapet(W, kit.top, rim, 0.35, beige, coping);
    if (!main) return;

    // The doorway.
    const m = 2.5 * pitch, [h] = gate, order = z(3.75);
    f.rect(h.u, h.u + h.w, 2.75, h.hi, 0.03, black);
    f.rect(h.u, h.u + h.w, 0.02, 0.5, 0.03, tan);
    f.glaze({ u: h.u, w: h.w, lo: 0.5, hi: 2.75, back: 0.03, sash: { cols: 4, rows: 1, shop: true } });
    doors(f, m - 0.9, 1.8, 2.6, 0.05, silver);
    for (let i = 0; i < 2; i++) f.block(m - 1.5, m + 1.5, -1.2, 0.3 - i * 0.15, W, W + 0.35 + i * 0.32, pale);
    for (const s of [-1, 1]) {
      const c = m + s * 1.85;
      f.block(c - 0.42, c + 0.42, -1.2, 0.55, W, P + 0.3, pale);
      f.block(c - 0.3, c + 0.3, 0.55, order - 0.45, W, P + 0.16, pale);
      for (const d of [-0.16, 0, 0.16]) f.rect(c + d - 0.03, c + d + 0.03, 0.75, order - 0.6, P + 0.172, tan);
      f.block(c - 0.42, c + 0.42, order - 0.45, order - 0.08, W, P + 0.28, pale);
      f.block(c - 0.5, c + 0.5, order - 0.08, order, W, P + 0.36, pale);
      for (const d of [-0.36, 0.36]) column(f, c + d, 0.1, order - 0.3, order - 0.1, P + 0.3, pale);
    }
    f.block(m - 2.35, m + 2.35, order, order + 0.42, W, P + 0.3, pale);
    f.block(m - 2.6, m + 2.6, order + 0.42, order + 0.56, W, P + 0.5, pale);
    const foot = order + 0.56;
    f.face([[m - 2.3, foot], [m + 2.3, foot], [m, foot + 0.95]], P + 0.24, green);
    f.bar(m - 2.6, foot, m, foot + 1.05, 0.2, W, P + 0.52, pale);
    f.bar(m, foot + 1.05, m + 2.6, foot, 0.2, W, P + 0.52, pale);
    letters(f, "290", m + 2.72, z(4.05), 0.42, W + 0.16, black);
    f.fireEscape(1.5 * pitch - 0.2, 2.6, [z(4.95), z(8.75), z(12.95)], P + 0.05, iron);
  };

  const wide = kit.fronts.filter((f) => f.span > 9);
  const main = wide.find((f) => f.faces(176, 12)), tenth = wide.filter((f) => f.faces(225, 12));
  const cut = kit.fronts.filter((f) => f.span < 9 && f.faces(180, 75));
  for (const f of kit.fronts) {
    if (f === main) street(f, 5, true);
    else if (tenth.includes(f)) street(f, Math.max(2, Math.round(f.span / 6.2)), false);
    else {
      plainBack(f, kit, rim, back);
      if (cut.includes(f)) for (const [lo, hi, out] of [[11.75, 12.27, 0.34], [12.27, 12.75, 0.6], [15.7, 15.95, 0.54]]) f.band(z(lo), z(hi), 0.3, out + 0.1, pale);
    }
  }
}

export const division290: Record<string, Design> = { "b-290-division-st": { floors: 4, build: sanitary } };
