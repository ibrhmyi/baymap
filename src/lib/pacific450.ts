import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit } from "./oldFronts";
import { balcony, brick, levels, metal, stone } from "./oldPaint";

/**
 * 450 Pacific Avenue, the Kentucky Stables, begun before 1887 and rebuilt after
 * the fire of 1906. The owners' Mills Act application (case 2020-004819MLS,
 * photographs of 2019 and 2020) describes it: three bays of paired windows over
 * an arcade behind an iron fence, square heads on the second storey and flat
 * arches above, a crenellated parapet with recessed panels under a metal cap,
 * and thirteen groups of windows along Osgood Place, the third with a balcony,
 * the ninth and the last in three lights, the lowest shrinking as the street
 * climbs. The way in under the arcade can't stand back here, so it is drawn on
 * the wall. Guesses: the shades and the exact heights. The two skylights are
 * left off the roof.
 * https://sfplanning.s3.amazonaws.com/commissions/hpcpackets/Mills%20Act%20Applications%20HPC%2010.7.20.pdf
 */
const W = 0.42;

function stables(kit: Kit) {
  const red = brick(0xa66a4e), lintel = brick(0xb07355), deep = brick(0x8d5841), cap = metal(0xb9bdbf), black = metal(0x1c1e1f), pale = stone(0xc9b79c), frame = metal(0x3b3532), sill = brick(0x9a624a);
  const z = levels(kit, [0, 4.75, 7.05, 9.5, 13.54]), rim = kit.deck - 0.18, tooth = kit.deck + 0.2;
  // Sill and head of the upper storeys, as they line up on both streets.
  const second = [5.5, 6.75], third = [7.35, 9.1], fourth = [9.95, 11.75];

  const pane = (u: number, w: number, [lo, hi]: number[], arch = 0, cols = 2): Hole => ({ u: u - w / 2, w, lo: z(lo), hi: z(hi), arch, back: 0.06, sash: { cols, rows: 1 } });
  /** The openings of one storey, with their sills and flared lintels. */
  const storey = (f: Front, lo: number, hi: number, holes: Hole[]) => {
    f.wall(lo, hi, W, red, holes);
    for (const { u, w, lo: foot, hi: head, arch = 0 } of holes) {
      f.block(u - 0.1, u + w + 0.1, foot - 0.13, foot, W, W + 0.09, sill);
      if (!arch) { f.rect(u, u + w, head - 0.02, head + 0.24, W + 0.015, deep); continue; }
      const ring = Array.from({ length: 7 }, (_, i) => {
        const t = i / 6, rise = 4 * arch * t * (1 - t);
        return { in: [u + t * w, head - arch + rise], out: [u - 0.14 + t * (w + 0.28), head + 0.22 + rise * 0.55] } as const;
      });
      for (let i = 1; i < 7; i++) f.face([[...ring[i - 1].in], [...ring[i].in], [...ring[i].out], [...ring[i - 1].out]], W + 0.015, lintel);
      // The wood that fills the arch over a square-topped casement.
      f.rect(u, u + w, head - arch - 0.05, head - arch + 0.03, 0.09, frame);
    }
  };
  /** Black iron bars with a spear on each, or a grille over a window. */
  const bars = (f: Front, u0: number, u1: number, lo: number, hi: number, v: number, step = 0.17) => {
    const n = Math.max(2, Math.round((u1 - u0) / step));
    for (let k = 0; k <= n; k++) f.rect(u0 + ((u1 - u0) * k) / n - 0.014, u0 + ((u1 - u0) * k) / n + 0.014, lo, hi, v, black);
    for (const h of [lo + 0.12, hi - 0.3]) f.block(u0, u1, h, h + 0.05, v - 0.04, v + 0.01, black);
  };
  const parapet = (f: Front, bays: number) => {
    const pitch = f.span / bays, [a, b] = f.ends(W), step = 0.75;
    f.wall(z(fourth[1]) + 0.5, rim, W, red);
    f.band(rim - 0.2, rim, W, W + 0.12, red);
    f.band(rim - 1.62, rim - 1.5, W, W + 0.07, red);
    for (let k = 0; k <= bays; k++) {
      const u = k * pitch, l = k ? u - step : a, r = k < bays ? u + step : b;
      f.block(l, r, rim, tooth, W - 0.35, W + 0.1, red);
      f.block(l, r, tooth, tooth + 0.12, W - 0.4, W + 0.2, cap);
      f.block(l, r, rim - 1.45, rim - 0.2, W, W + 0.09, red);
      if (k === bays) continue;
      f.block(r, u + pitch - step, rim, rim + 0.1, W - 0.4, W + 0.16, cap);
      // The sunken panel, on Pacific Avenue only, and the corbels along its head.
      if (bays > 1) f.rect(r + 0.3, u + pitch - step - 0.3, rim - 1.2, rim - 0.62, W + 0.012, deep);
      const n = Math.round((pitch - 2 * step) / 0.3);
      for (let i = 0; i < n; i++) f.block(r + 0.06 + i * 0.3, r + 0.2 + i * 0.3, rim - 0.36, rim - 0.2, W, W + 0.12, red);
    }
  };

  for (const f of kit.fronts) {
    const [a, b] = f.ends(W), cuts = [z(4.75), z(7.05), z(9.5), z(fourth[1]) + 0.5];
    if (f.faces(170, 15)) {
      const pitch = f.span / 3, at = [0, 1, 2].flatMap((k) => [-1.08, 1.08].map((d) => (k + 0.5) * pitch + d));
      storey(f, cuts[0], cuts[1], at.map((u) => pane(u, 1.12, second)));
      storey(f, cuts[1], cuts[2], at.map((u) => pane(u, 1.12, third, 0.2)));
      storey(f, cuts[2], cuts[3], at.map((u) => pane(u, 1.12, fourth, 0.2)));
      // Between second and third the brick falls back in each pair.
      for (const u of at) f.rect(u - 0.56, u + 0.56, z(6.99), z(7.22), W + 0.012, deep);
      const pier = 0.48, holes: Hole[] = [0, 1, 2].map((k) => ({
        u: k * pitch + pier, w: pitch - 2 * pier, lo: 0.12, hi: 3.7, back: 0.05,
        ...(k ? { sash: { cols: 4, rows: 1, shop: true } } : { fill: pale }),
      }));
      f.wall(-1.2, cuts[0], W, red, holes);
      f.wall(0.12, 3, 0.09, pale, [{ u: pitch / 2 - 0.85, w: 1.7, lo: 0.12, hi: 2.75, arch: 0.45, back: 0.06, fill: black }], pier, pitch - pier);
      for (const { u, w } of holes) {
        f.block(u, u + w, 3.42, 3.7, W - 0.2, W - 0.05, black);
        for (const x of [u, u + w - 0.14]) f.block(x, x + 0.14, 0.12, 3.42, W - 0.2, W - 0.05, black);
        bars(f, u + 0.14, u + w - 0.14, 0.15, 2.35, W - 0.08);
      }
    } else if (f.faces(81, 15)) {
      const pitch = f.span / 13, u = (k: number) => (k - 0.5) * pitch;
      const all = Array.from({ length: 13 }, (_, i) => i + 1), odd = [3, 5, 11];
      storey(f, cuts[2], cuts[3], all.map((k) => pane(u(k), 1.05, fourth, 0.2)));
      storey(f, cuts[1], cuts[2], all.filter((k) => !odd.includes(k)).map((k) => pane(u(k), k === 9 || k === 13 ? 2.3 : 1.05, third, 0.2, k === 9 || k === 13 ? 3 : 2)));
      storey(f, cuts[0], cuts[1], all.map((k) => (odd.includes(k) ? pane(u(k), 1.35, [4.95, 6.98], 0.24) : k === 13 ? pane(u(k), 2.3, second, 0, 3) : pane(u(k), 1.05, second))));
      balcony(f, u(3) - 0.95, 1.9, z(4.95), W, 0.6, black);
      for (const k of [5, 11]) bars(f, u(k) - 0.7, u(k) + 0.7, z(4.95), z(6.9), W + 0.04);
      const low: Hole[] = all.slice(1, 12).map((k) => ({ u: u(k) - 0.55, w: 1.1, lo: 0.2 + (k - 2) * 0.2, hi: 3.1, arch: 0.22, back: 0.06, sash: { cols: 2, rows: 1 } }));
      f.wall(-1.2, cuts[0], W, red, [
        { u: 0.5, w: 2.35, lo: 0.12, hi: 3.7, back: 0.05, sash: { cols: 2, rows: 1, shop: true } }, ...low,
        { u: u(13) - 0.6, w: 1.2, lo: 1.1, hi: 3.45, arch: 0.24, back: 0.06, fill: black },
      ]);
      bars(f, 0.5, 2.85, 0.15, 2.35, W - 0.08);
      for (const h of low) {
        f.block(h.u - 0.1, h.u + 1.2, h.lo - 0.13, h.lo, W, W + 0.09, sill);
        bars(f, h.u + 0.05, h.u + 1.05, h.lo + 0.02, h.hi - 0.1, W + 0.03);
      }
    } else {
      f.wall(-1.2, rim, 0.12, deep);
      f.parapet(0.12, kit.top, rim, 0.35, deep, cap);
      continue;
    }
    if (f.faces(170, 15)) f.band(4.28, 4.42, W, W + 0.1, red);
    for (const [lo, hi, out] of [[4.42, 4.56, 0.16], [4.56, 4.7, 0.22]]) f.rect(a, f.faces(170, 15) ? b : 3.2, lo, hi, W + out, red);
    f.block(f.faces(170, 15) ? a : 0, f.faces(170, 15) ? b : 3.2, 4.4, 4.72, W, W + 0.2, red);
    parapet(f, f.faces(170, 15) ? 3 : 1);
    f.parapet(W, kit.top, rim - 0.14, 0.35, red, red);
  }
}

export const pacificDesign: Record<string, Design> = { "b-450-pacific-ave": { floors: 4, build: stables } };
