import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit, Paint } from "./oldFronts";
import { iron, levels, metal, stone, tarred } from "./oldPaint";

/**
 * 3130 20th Street, a three-storey industrial building of 1949. The site
 * photograph in the city's case file 2013.0992B shows its south-east corner
 * from Alabama Street across a parking lot: concrete painted dark grey, scored
 * at the floors, narrow steel windows far apart, the number in tall pale
 * figures, a run of red awnings the length of the lot with a taller hood near
 * the corner, a gate in a white frame, and a ladder on the 20th Street end.
 * Guesses: the windows a tree hides, the doors under the awnings, and the west
 * and north sides, left plain. It may have been repainted since.
 * https://sfplanning.s3.amazonaws.com/commissions/cpcpackets/2013.0992B.pdf
 */
const W = 0.25;

/** Upright figures as strokes on a grid three wide and five tall. */
const strokes: Record<string, [number, number, number, number][]> = {
  "3": [[0, 0, 3, 0.55], [0.4, 2.22, 3, 2.78], [0, 4.45, 3, 5], [2.4, 0.55, 3, 2.22], [2.4, 2.78, 3, 4.45]],
  "1": [[1.2, 0, 1.85, 5], [0.5, 3.8, 1.2, 4.35]],
  "0": [[0, 0, 3, 0.55], [0, 4.45, 3, 5], [0, 0.55, 0.6, 4.45], [2.4, 0.55, 3, 4.45]],
};
function number(f: Front, text: string, u: number, z: number, tall: number, v: number, paint: Paint) {
  const s = tall / 5;
  [...text].forEach((c, i) => strokes[c].forEach(([a, b, d, e]) => f.rect(u + (i * 3.9 + a) * s * 0.9, u + (i * 3.9 + d) * s * 0.9, z + b * s, z + e * s, v, paint)));
}

function twentieth(kit: Kit) {
  const grey = stone(0x54565c), score = stone(0x3c3e43), red = metal(0xa81f2b), white = metal(0xc9cbc9), pale = metal(0xc4c8ca), dark = metal(0x232528), coping = metal(0x6b6d72);
  const z = levels(kit, [0, 4.6, 8.75, 12.9]), rim = kit.deck + 0.45;
  const steel = (u: number, lo: number, w = 1.15, tall = 1.75): Hole => ({ u: u - w / 2, w, lo, hi: lo + tall, back: 0.06, sash: { cols: 2, rows: 3, white: true } });
  for (const f of kit.fronts) {
    const lot = f.faces(86, 20) && f.span > 8, end = f.faces(176, 20) && f.span > 20;
    const second = z(4.6), third = z(8.75);
    if (lot) {
      // The outline steps out once along the lot, and a wing hides its far end.
      const on = f.span > 30, off = on ? 11.4 : 0, reach = on ? 42.4 : f.span;
      const here = (list: Hole[]) => list.map((h) => ({ ...h, u: h.u - off })).filter((h) => h.u > 0.25 && h.u + h.w < reach - 0.25);
      const high: Hole[] = [steel(5.4, third + 1.3, 1.7, 1.4), ...[11.5, 17, 22.5, 28, 33.4, 38.8, 44.2, 49.6].map((u) => steel(u, third + 1.15))];
      const low: Hole[] = [steel(5.5, second + 2.6, 1.5, 1.35), ...[11.5, 17, 22.5, 28, 31, 34, 41, 45.5].map((u) => steel(u, second + 1.3, 0.85, 1.35))];
      f.wall(third, rim, W, grey, here(high));
      f.wall(second, third, W, grey, here(low));
      f.wall(-1.2, second, W, grey, here([
        { u: 8, w: 2.4, lo: 0, hi: 2.9, back: 0.05, fill: dark }, { u: 14, w: 4.4, lo: 0.7, hi: 2.9, back: 0.06, sash: { cols: 4, rows: 2, shop: true } },
        { u: 29.1, w: 2.6, lo: 0, hi: 2.8, back: 0.06, sash: { cols: 3, rows: 1, shop: true } },
        { u: 36, w: 4.6, lo: 0, hi: 3.1, back: 0.05, fill: dark }, { u: 43.5, w: 4.6, lo: 0, hi: 3.1, back: 0.05, fill: dark },
      ]));
      if (!on) number(f, "3130", 0.7, second + 0.75, 1.75, W + 0.02, pale);
      // The awnings: round-topped by the corner, a tall hood, then a long slope.
      const hood = (a: number, b: number, foot: number, top: number, out: number) => {
        const pts = Array.from({ length: 6 }, (_, i) => [W + Math.sin((i * Math.PI) / 10) * out, foot + 0.35 + Math.cos((i * Math.PI) / 10) * (top - foot - 0.35)]);
        for (let i = 0; i < 5; i++) f.quad([[a, pts[i + 1][0], pts[i + 1][1]], [b, pts[i + 1][0], pts[i + 1][1]], [b, pts[i][0], pts[i][1]], [a, pts[i][0], pts[i][1]]], red, i < 3 ? 7 : kit.heading(f.n), [[a, 0], [b, 0], [b, 1], [a, 1]]);
        f.rect(a, b, foot, foot + 0.35, W + out, red);
        for (const [u, s] of [[a, -1], [b, 1]] as const) for (let i = 0; i < 5; i++)
          f.quad([[u, pts[i][0], foot], [u, pts[i + 1][0], foot], [u, pts[i + 1][0], pts[i + 1][1]], [u, pts[i][0], pts[i][1]]], red, kit.heading([f.dir[0] * s, f.dir[1] * s]), [[0, 0], [1, 0], [1, 1], [0, 1]]);
      };
      if (!on) hood(0.2, f.span - 0.1, 3.05, 4.5, 1.3);
      else {
        hood(0.1, 13.4, 3.25, 5.15, 1.9);
        f.awning(13.6, 16.8, 4.4, 3.35, W, 1.5, red);
        f.awning(21.2, reach - 0.2, 4.4, 3.35, W, 1.5, red);
        // The gate: a white frame filled with bars under a red cap.
        const g0 = 17, g1 = 21, out = W + 2.4;
        for (const u of [g0, g1 - 0.1]) for (const v of [W, out - 0.1]) f.block(u, u + 0.1, 0, 4.7, v, v + 0.1, white);
        for (const h of [2.5, 4.6]) f.block(g0 + 0.1, g1 - 0.1, h, h + 0.1, out - 0.1, out, white);
        for (let k = 1; k < 16; k++) f.block(g0 + k * 0.25, g0 + k * 0.25 + 0.03, 0.05, 4.6, out - 0.07, out - 0.03, white);
        for (let k = 1; k < 7; k++) f.rect(g0 + 0.1, g1 - 0.1, 2.6 + k * 0.28, 2.63 + k * 0.28, out - 0.01, white);
        f.awning(g0 - 0.2, g1 + 0.2, 5.35, 4.75, W, 2.6, red);
      }
    } else if (end) {
      const s = f.span;
      f.wall(third, rim, W, grey, [steel(s - 12, third + 1.2)]);
      f.wall(second, third, W, grey, [steel(s - 4, second + 1.2), steel(s - 12, second + 1.2)]);
      f.wall(-1.2, second, W, grey, [{ u: s - 3.4, w: 1.2, lo: 0, hi: 2.35, back: 0.05, fill: dark }]);
      f.awning(s - 4, s - 1.6, 3.7, 2.75, W, 1.2, red);
      // A red ladder on to the roof, from a landing at the top floor.
      const u = s - 13.4, lo = third + 0.9;
      f.block(u - 1, u + 3.2, lo - 0.08, lo, W, W + 1, red);
      for (const h of [0.5, 1]) f.block(u - 1, u + 3.2, lo + h, lo + h + 0.05, W + 0.95, W + 1, red);
      for (const x of [u, u + 0.45]) f.block(x, x + 0.05, lo, rim + 1.1, W + 0.3, W + 0.36, red);
      for (let h = lo + 0.3; h < rim + 1; h += 0.33) f.block(u + 0.05, u + 0.45, h, h + 0.03, W + 0.31, W + 0.35, iron);
    } else f.wall(-1.2, rim, 0.12, grey);
    const v = lot || end ? W : 0.12, [a, b] = f.ends(v + 0.02);
    for (const h of [second, third]) f.rect(a, b, h + (lot && h === second ? 0.62 : 0), h + (lot && h === second ? 0.67 : 0.05), v + 0.02, score);
    f.parapet(v, kit.top, rim, 0.3, grey, lot || end ? coping : tarred);
  }
}

export const twentiethDesign: Record<string, Design> = { "b-3130-20th-st": { floors: 3, build: twentieth } };
