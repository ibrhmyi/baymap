import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit } from "./oldFronts";
import { levels, metal, stone, tarred } from "./oldPaint";

/**
 * 350 Rhode Island Street: two equal four-storey buildings back to back, says
 * the city's case file 2014-000507CUA, whose photographs show four of the six
 * street fronts. At 16th and Rhode Island a block of concrete panels with
 * windows set singly over a glazed ground floor; at 16th and Kansas glass bays
 * between concrete slabs and round columns, hung with screens of wooden slats
 * that stop at different heights; blank concrete over green slate, and a
 * garage door, between them. The outline is the same turned half round, so the
 * southern building is drawn as the northern one turned, which its Rhode
 * Island front in the photographs bears out. Guesses: the shades, the lengths,
 * read off by eye, which bays have screens where the photographs don't reach,
 * and the 17th Street side.
 * https://sfplanning.s3.amazonaws.com/commissions/cpcpackets/2014-000507CUA.pdf
 */
const W = 0.4, FLOORS = [0, 4.7, 8.45, 12.15, 15.82];

function rhodeIsland(kit: Kit) {
  const panel = stone(0x9b9689), seam = stone(0x7b766b), blank = stone(0x8f8c84), slab = stone(0xa8a294), slate = stone(0x66736d), joint = stone(0x4f5a55);
  const cedar = metal(0x937861), post = metal(0x665041), frit = metal(0x8fb3aa), mullion = metal(0x8d9694), dark = metal(0x23272a);
  const z = levels(kit, FLOORS), rim = kit.deck + 0.55, base = z(FLOORS[1]);

  const slates = (f: Front, a: number, b: number, hi: number, v: number) => {
    f.rect(a, b, -1.2, hi, v, slate);
    for (let h = 0.62, i = 0; h < hi - 0.1; h += 0.62, i++) {
      f.rect(a, b, h, h + 0.03, v + 0.02, joint);
      for (let u = a + (i % 2 ? 0.5 : 1); u < b - 0.1; u += 1) f.rect(u, u + 0.025, h - 0.59, h, v + 0.02, joint);
    }
  };
  /** Shop glass with a transom over a low wall of slate. */
  const shops = (f: Front, a: number, b: number) => {
    const n = Math.max(1, Math.round((b - a) / 4.4)), w = (b - a) / n;
    f.wall(-1.2, base, W - 0.12, panel, Array.from({ length: n }, (_, k): Hole => ({ u: a + k * w + 0.12, w: w - 0.24, lo: 0.75, hi: base - 0.45, back: 0.06 })), a, b);
    for (let k = 0; k < n; k++) {
      const u = a + k * w + 0.12, bar = 3.15;
      f.glaze({ u, w: w - 0.24, lo: 0.75, hi: bar, back: 0.06, sash: { cols: 3, rows: 1, shop: true } });
      f.glaze({ u, w: w - 0.24, lo: bar, hi: base - 0.45, back: 0.06, sash: { cols: 3, rows: 1, shop: true } });
      f.block(u, u + w - 0.24, bar - 0.05, bar + 0.05, 0.06, 0.2, mullion);
    }
    slates(f, a, b, 0.75, W);
  };

  /** Panels of concrete with a window to each, from one end to the other. */
  const punched = (f: Front, n: number, street: boolean) => {
    const [x0, x1] = f.ends(W), bay = f.span / n;
    for (let i = 1; i < 4; i++) f.wall(z(FLOORS[i]), i === 3 ? rim : z(FLOORS[i + 1]), W, panel, Array.from({ length: n }, (_, k): Hole => (
      { u: (k + 0.5) * bay - 1.05, w: 2.1, lo: z(FLOORS[i]) + 0.95, hi: z(FLOORS[i]) + 3.1, back: 0.14, sash: { cols: 2, rows: 2, white: true } })));
    for (let i = 1; i <= 4; i++) f.rect(x0, x1, z(FLOORS[i]) - 0.02 + (i === 1 ? 0.1 : 0), z(FLOORS[i]) + 0.02 + (i === 1 ? 0.1 : 0), W + 0.02, seam);
    for (let k = 1; k < n; k++) for (let i = 1; i < 4; i++) f.rect(k * bay - 0.02, k * bay + 0.02, z(FLOORS[i]) + 0.12, z(FLOORS[i + 1]) - 0.02, W + 0.02, seam);
    if (!street) { f.wall(-1.2, base, W, panel); return; }
    shops(f, 0, f.span);
    const piers = Math.round(f.span / 8.8);
    for (let k = 0; k <= piers; k++) {
      const u = Math.min(f.span - 0.45, Math.max(0.45, (k * f.span) / piers));
      f.block(k ? u - 0.45 : x0, k === piers ? x1 : u + 0.45, -1.2, base, 0, W + 0.02, panel);
    }
  };

  /** Slats in a frame, hung in front of the glass. */
  const screen = (f: Front, a: number, b: number, lo: number, hi: number) => {
    const v = W + 0.22;
    for (const u of [a, b - 0.09]) f.block(u, u + 0.09, lo, hi, v - 0.12, v, post);
    const n = Math.round((hi - lo) / 0.235);
    for (let k = 0; k < n; k++) {
      const h = lo + (k * (hi - lo)) / n;
      f.rect(a, b, h, h + 0.15, v + 0.05, cedar);
      f.flat(a, b, v - 0.06, v + 0.05, h + 0.15, cedar);
    }
  };
  /** Which halves of which bays have a screen: 0 none, 1 the upper part, 2 all of it. */
  const hung = [[0, 1, 1, 2, 2, 0, 1, 1], [1, 1, 2, 2, 1, 1, 0, 2], [1, 0, 0, 1, 2, 1, 1, 2]];
  const glassy = (f: Front, a: number, b: number, n: number, first: number, screens: boolean, garage = -1) => {
    const bay = (b - a) / n, [x0, x1] = [a < 0.1 ? f.ends(W + 0.55)[0] : a, b > f.span - 0.1 ? f.ends(W + 0.55)[1] : b];
    for (let i = 1; i < 4; i++) {
      const lo = z(FLOORS[i]) + 0.22, hi = z(FLOORS[i + 1]) - 0.16;
      f.wall(z(FLOORS[i]), z(FLOORS[i + 1]), 0.08, slab, Array.from({ length: n }, (_, k): Hole => ({ u: a + k * bay + 0.02, w: bay - 0.04, lo, hi, back: 0.03 })), a, b);
      for (let k = 0; k < n; k++) {
        const u = a + k * bay + 0.02, w = bay - 0.04;
        f.glaze({ u, w, lo: lo + 0.85, hi, back: 0.07, sash: { cols: 5, rows: 1 } });
        f.rect(u, u + w, lo, lo + 0.85, 0.1, frit);
        for (let j = 0; j <= 5; j++) f.block(Math.max(u, u + (j * w) / 5 - 0.03), Math.min(u + w, u + (j * w) / 5 + 0.03), lo, hi, 0.07, 0.16, mullion);
        f.block(u, u + w, lo + 0.82, lo + 0.9, 0.07, 0.18, mullion);
        if (screens) for (const half of [0, 1]) {
          const kind = hung[i - 1][(2 * (k + first) + half) % 8];
          if (kind) screen(f, u + 0.35 + (half * (w - 0.7)) / 2 + 0.04, u + 0.35 + ((half + 1) * (w - 0.7)) / 2 - 0.04, kind === 2 ? lo - 0.05 : hi - 1.35, hi - 0.03);
        }
      }
    }
    // Slabs that run out past the glass, and a column at every line.
    for (let i = 1; i <= 4; i++) f.block(x0, x1, z(FLOORS[i]) - 0.16, z(FLOORS[i]) + (i === 4 ? 0.24 : 0.12), 0, W + 0.55, slab);
    f.block(x0, x1, z(FLOORS[4]) + 0.24, rim, 0, W + 0.1, blank);
    for (let k = 0; k <= n; k++) {
      const u = Math.min(b - 0.24, Math.max(a + 0.24, a + k * bay));
      for (let i = 1; i < 4; i++) f.block(u - 0.22, u + 0.22, z(FLOORS[i]) + 0.12, z(FLOORS[i + 1]) - 0.16, 0.08, W + 0.12, slab);
    }
    if (garage < 0) { shops(f, a, b); return; }
    const [p, q] = [a + garage * bay, a + (garage + 1) * bay];
    if (p > a + 0.1) shops(f, a, p);
    if (q < b - 0.1) shops(f, q, b);
    f.wall(-1.2, base, W, slate, [{ u: p + 0.8, w: q - p - 1.3, lo: 0, hi: 3.5, back: 0.04, fill: dark }], p, q);
    f.block(p + 0.2, q - 0.1, 3.6, 3.85, W, W + 1, slab);
  };
  /** Cast concrete over slate. */
  const plain = (f: Front, a: number, b: number) => {
    f.wall(base, rim, W + 0.05, blank, [], a, b);
    f.side(a, 0, W + 0.05, base, rim, blank, -1); f.side(b, 0, W + 0.05, base, rim, blank, 1);
    for (let h = base + 1.85; h < rim - 0.5; h += 1.85) f.rect(a, b, h, h + 0.04, W + 0.07, seam);
    f.rect((a + b) / 2, (a + b) / 2 + 0.04, base, rim, W + 0.07, seam);
    slates(f, a, b, base, W + 0.08);
  };

  const middle = [0, 1].map((k) => kit.outline.reduce((n, p) => n + p[k], 0) / kit.outline.length);
  for (const f of kit.fronts) {
    const north = f.faces(356, 20), south = f.faces(176, 20), kansas = f.faces(266, 20), side = kansas || f.faces(86, 20);
    const [x, y] = f.at(f.span / 2, 0, 0).map((n, k) => n - (middle[k] ?? 0)), top = y < 0;
    if (f.span < 6 || (side && f.span < 40)) {
      // Where the two buildings touch, and the ends of the courts between them.
      f.wall(-1.2, rim, 0.1, blank);
      continue;
    }
    if (side && f.span > 60) {
      // Kansas Street, and Rhode Island Street the other way about.
      const end = 32, wall = 46.5, g = f.span - wall;
      if (kansas) { glassy(f, g + wall - end, f.span, 4, 0, true, 0); plain(f, g, g + wall - end); glassy(f, 0, g, 2, 1, true); }
      else { glassy(f, 0, end, 4, 0, true); plain(f, end, wall); glassy(f, wall, f.span, 2, 2, true, 1); }
    } else if (side) punched(f, 10, true);
    else {
      const outer = Math.abs(y) > 40, glass = outer && (top ? north && x < -10 : south && x > 10);
      if (glass) glassy(f, 0, f.span, 3, 1, false);
      else if (outer && f.span < 10) plain(f, 0, f.span);
      else punched(f, outer ? 5 : 4, outer);
    }
    if (!side || f.span < 60) f.parapet(W, kit.top, rim, 0.35, panel, tarred);
  }
}

export const rhodeIslandDesign: Record<string, Design> = { "b-350-rhode-island-st": { floors: 4, build: rhodeIsland } };
