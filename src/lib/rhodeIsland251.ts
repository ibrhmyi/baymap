import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit } from "./oldFronts";
import { levels, metal, stone, surround, tarred } from "./oldPaint";
import { plainBack } from "./plainBack";
import { doors, shutter, spaced, steel } from "./workshop";

/**
 * 251 Rhode Island Street, a concrete works of 1925 made over as a design
 * centre: two storeys, a hundred and twenty metres long. The city's Showplace
 * Square survey (case 2010.0485U) describes and shows it: fifteen bays in olive
 * stucco; from the left, five openings behind bars and a roll-up door, an
 * arched canopy over the way in, and eight display windows; above, a window of
 * six panes in each bay; and at both ends a low gable, the south one with four
 * shopfronts under dark red awnings. Guesses: the shades, the measures and the
 * east side. The old letters on the front are left off.
 * https://sfplanning.s3.amazonaws.com/commissions/hpcpackets/2010.0485U.pdf
 */
const W = 0.16, P = 0.36;

function works(kit: Kit) {
  const olive = stone(0x746d54), dull = stone(0x69634d), sand = stone(0x9c8f6b), buff = stone(0x8d8468), cream = stone(0xb4ac97), frame = metal(0x2c3033), bars = metal(0x33342f), dark = metal(0x1f2122), steelGrey = metal(0x8c8c84), red = metal(0x5d2a2c);
  const z = levels(kit, [0, 4.2, 7.4, 10.83]), rim = kit.deck + 0.05;

  /** The frame of a bay's upper window, and the glass in it. */
  const upper = (f: Front, h: Hole, cols = 3) => {
    steel(f, h, frame, { cols, rows: 2, bars: Array.from({ length: cols - 1 }, (_, i) => (i + 1) / cols), rails: [0.36] });
    surround(f, h.u, h.u + h.w, h.lo, h.hi, 0.22, W, W + 0.08, buff);
  };
  const street = (f: Front) => {
    const n = 15, pitch = f.span / n, lower: Hole[] = Array.from({ length: n }, (_, k) => {
      const w = k === 6 ? 5.4 : pitch - 1.9;
      return { u: (k + 0.5) * pitch - w / 2, w, lo: k > 6 ? 0.75 : 0.02, hi: z(k === 6 ? 3.6 : 3.9), back: 0.03, arch: k === 6 ? 1.1 : 0 };
    });
    const over = spaced(0, f.span, n, 4.3, z(6.1), z(8.2));
    f.wall(-1.2, z(5), W, olive, lower);
    f.wall(z(5), rim + 0.25, W, olive, over);
    over.forEach((h) => upper(f, h));
    lower.forEach((h, k) => {
      if (k < 5) {
        f.rect(h.u, h.u + h.w, h.lo, h.hi, 0.03, dark);
        for (let q = 0.35; q < h.hi - 0.1; q += 0.32) f.rect(h.u, h.u + h.w, q, q + 0.08, 0.06, bars);
        for (const t of [0.25, 0.5, 0.75]) f.block(h.u + h.w * t - 0.05, h.u + h.w * t + 0.05, 0.02, h.hi, 0.03, 0.12, bars);
      } else if (k === 5) shutter(f, h, steelGrey, bars);
      else if (k === 6) {
        f.glaze({ ...h, sash: { cols: 6, rows: 3, shop: true } });
        for (let i = 1; i < 6; i++) f.block(h.u + (h.w * i) / 6 - 0.04, h.u + (h.w * i) / 6 + 0.04, 0.02, h.hi - 1.1, 0.03, 0.11, frame);
        doors(f, h.u + h.w / 2 - 0.95, 1.9, 2.3, 0.05, frame);
      } else {
        f.glaze({ ...h, sash: { cols: 4, rows: 1, shop: true } });
        for (const t of [0.25, 0.5, 0.75]) f.block(h.u + h.w * t - 0.04, h.u + h.w * t + 0.04, h.lo, h.hi, 0.03, 0.11, frame);
        f.block(h.u, h.u + h.w, h.hi - 0.75, h.hi - 0.67, 0.03, 0.1, frame);
        f.block(h.u - 0.1, h.u + h.w + 0.1, h.lo - 0.15, h.lo, W, W + 0.14, buff);
      }
    });
    // The arched hood over the pavement, on two cheeks.
    const m = 6.5 * pitch, spring = z(3.6) - 1.1;
    for (const s of [-1, 1]) f.block(m + s * 3.2 - 0.25, m + s * 3.2 + 0.25, -1.2, spring, W, W + 1.9, dull);
    const arc = (r: number, i: number): [number, number] => { const t = Math.PI * (1 - i / 14); return [m + Math.cos(t) * r, spring + Math.sin(t) * r * 0.46]; };
    for (let i = 0; i < 14; i++) {
      const [a, b, c, d] = [arc(2.95, i), arc(2.95, i + 1), arc(3.45, i + 1), arc(3.45, i)];
      f.face([a, b, c, d], W + 1.9, buff);
      f.quad([[d[0], W, d[1]], [c[0], W, c[1]], [c[0], W + 1.9, c[1]], [d[0], W + 1.9, d[1]]], dull, 7, [[0, 0], [0.4, 0], [0.4, 1.9], [0, 1.9]]);
      f.quad([[a[0], W, a[1]], [b[0], W, b[1]], [b[0], W + 1.9, b[1]], [a[0], W + 1.9, a[1]]], dull, 8, [[0, 0], [0.4, 0], [0.4, 1.9], [0, 1.9]]);
    }
    for (let k = 0; k <= n; k++) f.block(Math.max(0, k * pitch - 0.62), Math.min(f.span, k * pitch + 0.62), -1.2, z(9.5), W, P, olive);
    f.band(z(9.5), z(9.72), W, P + 0.06, dull);
    f.band(rim - 0.05, rim + 0.25, W, P + 0.02, dull);
    f.parapet(W, kit.top, rim + 0.25, 0.35, olive, tarred);
  };
  const end = (f: Front, south: boolean) => {
    const paint = south ? sand : cream, n = 4, pitch = f.span / n, m = f.span / 2;
    // North of the way through there are fewer openings, and a door for lorries.
    const over = spaced(0, f.span, n, 4.2, z(6), z(8)).filter((_, k) => south || k !== 1);
    const shops: Hole[] = south ? spaced(0, f.span, n, 5.2, 0.6, z(3.4)) : [{ u: 0.8, w: 6, lo: 0.02, hi: z(4), back: 0.03 }, { u: 9.4, w: 1, lo: 0.02, hi: 2.3, back: 0.03 }, { u: 12.6, w: 1, lo: 0.02, hi: 2.3, back: 0.03 }, ...spaced(f.span / 2, f.span, 2, 4.6, 0.8, z(3.6))];
    f.wall(-1.2, z(5), W, paint, shops);
    f.wall(z(5), rim, W, paint, over);
    over.forEach((h) => upper(f, h, 4));
    shops.forEach((h, k) => {
      if (!south && k < 3) { if (k) f.rect(h.u, h.u + h.w, h.lo, h.hi, h.back!, dark); else shutter(f, h, cream, steelGrey); return; }
      f.glaze({ ...h, sash: { cols: 4, rows: 1, shop: true } });
      for (const t of [0.25, 0.5, 0.75]) f.block(h.u + h.w * t - 0.04, h.u + h.w * t + 0.04, h.lo, h.hi, 0.03, 0.11, frame);
      if (south) f.awning(h.u - 0.2, h.u + h.w + 0.2, h.hi + 0.35, h.hi - 0.5, W, 1, red);
    });
    if (south) for (let k = 0; k <= n; k++) f.block(Math.max(0, k * pitch - 0.5), Math.min(f.span, k * pitch + 0.5), -1.2, z(9.4), W, W + 0.12, paint);
    f.gable([[0, rim + 0.2], [m - 5, rim + 0.75], [m, rim + 1.1], [m + 5, rim + 0.75], [f.span, rim + 0.2]], rim, W, 0.35, paint, tarred);

  };

  const front = kit.fronts.find((f) => f.faces(266, 25)), south = kit.fronts.find((f) => f.faces(176, 25)), north = kit.fronts.find((f) => f.faces(356, 25));
  kit.square([front, south, north].filter((f) => !!f), 0.3);
  for (const f of kit.fronts) {
    if (f === front) street(f);
    else if (f === south || f === north) end(f, f === south);
    else plainBack(f, kit, rim, dull, { z, rows: [[1.4, 3.6], [6.1, 8.2]], bay: 8.28 });
  }
}

export const rhodeIsland251: Record<string, Design> = { "b-251-rhode-island-st": { floors: 3, build: works } };
