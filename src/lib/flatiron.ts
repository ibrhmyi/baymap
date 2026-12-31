import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit } from "./oldFronts";
import { levels, metal, stone, teeth } from "./oldPaint";
import { plainBack } from "./plainBack";

/**
 * The Flatiron Building, 540 to 548 Market Street, where Sutter runs into it:
 * ten storeys of 1913 on a three-cornered lot. The historical resources tables
 * of the city's Better Market Street report, case 2014.0012E, list what makes
 * it: three street fronts of concrete and stucco, bay windows of galvanized
 * iron, two parts one over the other, evenly spaced bays of grouped windows and
 * spandrel panels, arched windows in groups along the top floor, and a
 * projecting cornice hung with Gothic pendants. Guesses: how many bays, their
 * shape, how many windows in each, the shops, the shades, the measures, and the
 * bare wall to the west.
 * https://sfplanning.s3.amazonaws.com/sfmea/Appendix%206%20-%20Cultural%20Resources%20Supporting%20Material.pdf
 */
const W = 0.18, P = 0.42, OUT = 0.72, S = 3.69, MARKS = Array.from({ length: 11 }, (_, i) => (i ? 5.25 + (i - 1) * S : 0));

function flatiron(kit: Kit) {
  const wall = stone(0xcbc6ba), pale = stone(0xd8d4c9), shade = stone(0xa9a499), tin = metal(0x9ca19c), panel = metal(0x868c88), sash = metal(0x3f4342), dark = metal(0x262829), side = stone(0xaaa59b), coping = metal(0x9c988e);
  const z = levels(kit, MARKS), rim = kit.deck + 0.08;

  const street = (f: Front, n: number) => {
    const s = f.span, pitch = s / n, half = Math.min(2.45, pitch / 2 - 0.55), slant = 0.62;
    const mid = (k: number) => (k + 0.5) * pitch;
    const three = (lo: number, hi: number, arch = 0): Hole[] => Array.from({ length: n * 3 }, (_, i) => {
      const w = (2 * half - 0.9) / 3;
      return { u: mid(Math.floor(i / 3)) - half + 0.15 + (i % 3) * (w + 0.3), w, lo: z(lo), hi: z(hi), arch, back: 0.02, sash: { cols: 1, rows: 2 } };
    });

    // Shops, and a low second floor over them: the lower of the two parts.
    const shops = Array.from({ length: n }, (_, k): Hole => ({ u: mid(k) - half, w: 2 * half, lo: 0.5, hi: z(4.1), back: 0.02, sash: { cols: 3, rows: 1, shop: true } }));
    f.wall(-1.2, z(4.85), W, wall, shops);
    for (const h of shops) {
      f.block(h.u, h.u + h.w, z(3), z(3.12), 0.02, 0.12, dark);
      f.block(h.u - 0.08, h.u + h.w + 0.08, h.lo - 0.14, h.lo, W, W + 0.1, shade);
    }
    f.band(z(4.85), z(5.25), W, P + 0.12, pale);
    f.wall(z(5.25), z(MARKS[2] - 0.35), W, wall, three(5.9, 8));
    for (const h of three(5.9, 8)) f.block(h.u - 0.08, h.u + h.w + 0.08, h.lo - 0.12, h.lo, W, W + 0.12, pale);
    f.band(z(MARKS[2] - 0.35), z(MARKS[2]), W, P + 0.2, pale);

    // Iron bay windows from the third floor to the ninth, between stucco piers.
    const foot = MARKS[2] + 0.35, head = MARKS[9] - 0.2;
    f.wall(z(MARKS[2]), z(MARKS[9]), W, wall);
    for (let k = 0; k < n; k++) {
      const a = mid(k) - half, b = mid(k) + half, l = a + slant, r = b - slant, w = (r - l - 0.42) / 3;
      const cheeks = [f.facet([a, W], [l, OUT]), f.facet([r, OUT], [b, W])];
      for (let i = 2; i < 9; i++) {
        const lo = i === 2 ? foot : MARKS[i], hi = i === 8 ? head : MARKS[i + 1], sill = z(MARKS[i] + 1.15), top = z(MARKS[i] + 3.2);
        const pane = { lo: sill, hi: top, sash: { cols: 1, rows: 2 } };
        f.wall(z(lo), z(hi), OUT, tin, [0, 1, 2].map((j) => ({ ...pane, u: l + 0.07 + j * (w + 0.14), w, back: OUT - 0.07 })), l, r);
        for (const c of cheeks) c.wall(z(lo), z(hi), 0.1, tin, [{ ...pane, u: c.span / 2 - 0.25, w: 0.5, back: 0.05 }], 0, c.span);
        f.rect(l + 0.12, r - 0.12, z(MARKS[i] + 0.42), sill - 0.18, OUT + 0.015, panel);
        f.block(l - 0.02, r + 0.02, sill - 0.09, sill, OUT, OUT + 0.08, tin);
        f.block(l - 0.02, r + 0.02, top + 0.03, top + 0.12, OUT, OUT + 0.08, tin);
        f.block(l + 0.07, r - 0.07, (sill + top) / 2 - 0.035, (sill + top) / 2 + 0.035, OUT - 0.07, OUT - 0.01, sash);
      }
      for (const [at, up] of [[z(foot), false], [z(head), true]] as const)
        f.quad([[a, W, at], [b, W, at], [r, OUT + 0.02, at], [l, OUT + 0.02, at]], tin, up ? 7 : 8, [[0, 0], [1, 0], [1, 1], [0, 1]]);
    }
    // Piers the height of the shaft, a groove either side of the middle.
    for (let k = 0; k <= n; k++) {
      const a = k ? mid(k - 1) + half + 0.12 : 0, b = k < n ? mid(k) - half - 0.12 : s;
      f.block(a, b, -1.2, z(4.85), W, P, wall);
      f.block(a, b, z(MARKS[2]), z(MARKS[9] + 2.85), W, P, wall);
      for (const x of [a + (b - a) * 0.3, a + (b - a) * 0.7]) f.rect(x - 0.03, x + 0.03, z(MARKS[2] + 0.6), z(MARKS[9] + 2.4), P + 0.012, shade);
    }

    // The top floor: arches in threes, under the cornice and its pendants.
    const arches = three(MARKS[9] + 0.65, MARKS[9] + 2.65, 0.55);
    f.band(z(MARKS[9] - 0.12), z(MARKS[9] + 0.1), W, W + 0.14, pale);
    f.wall(z(MARKS[9]), rim, W, wall, arches);
    for (const h of arches) f.block(h.u - 0.06, h.u + h.w + 0.06, h.lo - 0.12, h.lo, W, W + 0.12, pale);
    const eave = MARKS[10] - 0.2, reach = 1.25;
    f.band(z(MARKS[9] + 2.85), z(MARKS[9] + 3.05), W, P + 0.1, pale);
    teeth(f, 0.1, s - 0.1, 0.77, 0.2, z(eave - 0.62), z(eave), W, reach - 0.28, shade);
    teeth(f, 0.1, s - 0.1, 0.77, 0.26, z(eave - 0.5), z(eave), reach - 0.28, reach - 0.02, pale);
    teeth(f, 0.18, s - 0.18, 0.77, 0.12, z(eave - 0.85), z(eave - 0.5), reach - 0.22, reach - 0.08, pale);
    f.band(z(eave), z(eave + 0.3), W, reach, pale);
    f.band(z(eave + 0.3), z(eave + 0.55), W, reach + 0.16, wall);
    f.parapet(W, kit.top, rim, 0.35, wall, coping);
  };

  const find = (bearing: number, long: number) => kit.fronts.find((f) => f.faces(bearing, 20) && f.span > long);
  const market = find(134, 20), tip = find(83, 6), sutter = find(351, 20);
  const known = kit.fronts.filter((f) => f === market || f === tip || f === sutter);
  kit.square(known, 0.3);
  for (const f of kit.fronts) {
    if (f === market) street(f, 5);
    else if (f === tip) street(f, 1);
    else if (f === sutter) street(f, 4);
    else plainBack(f, kit, rim, side);
  }
}

export const flatironDesign: Record<string, Design> = { "b-1-sutter-st": { floors: 10, build: flatiron } };
