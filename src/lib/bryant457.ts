import type { Design } from "./oldDesigns";
import type { Front, Kit, Paint } from "./oldFronts";
import { column, levels, metal, stone, tarred, teeth } from "./oldPaint";
import type { Point } from "./catalog";

/**
 * 457 Bryant Street, 1909, by Daniel McIsaac: the union hall of the Pile
 * Drivers, Bridge and Structural Ironworkers, Local 77. The city's landmark
 * report (case 2017-002874DES) describes and photographs the front: wood siding
 * painted a dark teal, two angled bays with double-hung windows between small
 * columns, paneled above and below, a cornice with large dentils that follows
 * them, a shop front with a band of small panes over it, and at the left an
 * arched entry with pilasters, volutes and a pediment. Guesses: the shades, and
 * the sides and back, of which only the siding is described. The survey makes
 * the building a little wider than its lot of 25 feet, and the front is
 * stretched to match.
 * https://sfplanning.s3.amazonaws.com/commissions/hpcpackets/Central%20SoMa%20Landmark%20Designations.pdf
 */
const W = 0.3, OUT = 0.85;

/** A line across the front, moved outward by d with its corners mitred. */
function shift(line: Point[], d: number): Point[] {
  const normals = line.slice(1).map(([u, v], i) => {
    const [x, y] = [u - line[i][0], v - line[i][1]], long = Math.hypot(x, y);
    return [-y / long, x / long];
  });
  return line.map(([u, v], i) => {
    const a = normals[Math.max(0, i - 1)], b = normals[Math.min(normals.length - 1, i)], k = d / (1 + a[0] * b[0] + a[1] * b[1]);
    return [u + (a[0] + b[0]) * k, v + (a[1] + b[1]) * k];
  });
}

/** A moulding that follows the line: its face, and its top and underside back to the line. */
function run(f: Front, line: Point[], lo: number, hi: number, from: number, d: number, paint: Paint, slope = d) {
  const inner = shift(line, from), high = shift(line, d), low = shift(line, slope);
  for (let i = 1; i < line.length; i++) {
    const [a, b, c, e] = [low[i - 1], low[i], high[i], high[i - 1]], face = f.facet(a, b);
    f.quad([[...a, lo], [...b, lo], [...c, hi], [...e, hi]], paint, f.kit.heading(face.n), [[a[0], lo], [b[0], lo], [c[0], hi], [e[0], hi]]);
    for (const [z, line2, up] of [[hi, high, 7], [lo, low, 8]] as const)
      f.quad([[...inner[i - 1], z], [...inner[i], z], [...line2[i], z], [...line2[i - 1], z]], paint, up, [[inner[i - 1][0], 0], [inner[i][0], 0], [inner[i][0], 1], [inner[i - 1][0], 1]]);
  }
  for (const [i, s] of [[0, -1], [line.length - 1, 1]] as const) f.side(high[i][0], inner[i][1], high[i][1], lo, hi, paint, s);
}

function hall(kit: Kit) {
  const teal = stone(0x35525a), trim = stone(0x3b5a62), inset = stone(0x2e4850), grey = stone(0x5c5a59), pale = stone(0x6a6867), dark = metal(0x17191b), iron = metal(0x2a2c2d), siding = stone(0x4c6067);
  const z = levels(kit, [0, 4.55, 6.75, 9.52]), rim = kit.deck + 0.12;

  const front = (f: Front) => {
    const s = f.span, x = (t: number) => t * s;
    // Ground floor: the hall's own door, the shop's double door, the window.
    const sill = z(4.55);
    f.wall(-1.2, sill, W, teal, [
      { u: x(0.052), w: x(0.142), lo: 0, hi: 3.15, arch: x(0.071), back: 0.05, fill: dark },
      { u: x(0.278), w: x(0.2), lo: 0.05, hi: 2.95, back: 0.16, sash: { cols: 2, rows: 1, shop: true } },
      { u: x(0.535), w: x(0.41), lo: 0.75, hi: 2.95, back: 0.16, sash: { cols: 2, rows: 1, shop: true } },
    ]);
    for (const [u, w, cols] of [[0.283, 0.19, 3], [0.535, 0.41, 6]] as const) {
      f.glaze({ u: x(u), w: x(w), lo: 3.22, hi: 3.8, back: W + 0.02, sash: { cols, rows: 1, shop: true } });
      f.block(x(u) - 0.1, x(u + w) + 0.1, 3.06, 3.2, W, W + 0.1, trim);
    }
    // The wood of the double door, a stile round each long light.
    for (const [a, b] of [[0.278, 0.296], [0.361, 0.395], [0.46, 0.478]]) f.block(x(a), x(b), 0.05, 2.95, 0.16, 0.22, trim);
    f.block(x(0.278), x(0.478), 0.05, 0.75, 0.16, 0.21, trim);
    f.block(x(0.278), x(0.478), 2.7, 2.95, 0.16, 0.21, trim);
    for (const u of [0.262, 0.505, 0.965]) f.block(x(u) - 0.13, x(u) + 0.13, 0, 4.0, W, W + 0.1, trim);
    f.block(x(0.245), x(0.985), 4.0, 4.14, W, W + 0.16, trim);
    f.block(x(0.545), x(0.935), 0.16, 0.6, W, W + 0.04, inset);
    // Pilasters with volutes, a round arch on dentils, the pediment.
    const [l, r] = [x(0.004), x(0.25)], mid = (l + r) / 2;
    f.wall(0, 3.4, W + 0.12, grey, [{ u: x(0.052), w: x(0.142), lo: 0, hi: 3.15, arch: x(0.071), back: W, fill: dark }], l + 0.06, r - 0.06);
    for (const [u, side] of [[l + 0.06, -1], [r - 0.06, 1]] as const) f.side(u, W, W + 0.12, 0, 3.4, grey, side);
    for (const u of [l + 0.2, r - 0.2]) {
      f.block(u - 0.15, u + 0.15, 0, 2.75, W + 0.12, W + 0.22, pale);
      f.block(u - 0.2, u + 0.2, 0, 0.35, W + 0.12, W + 0.28, grey);
      f.block(u - 0.21, u + 0.21, 2.75, 2.97, W + 0.12, W + 0.3, pale);
      for (const k of [-0.15, 0.15]) column(f, u + k, 0.07, 2.62, 2.8, W + 0.24, pale);
    }
    teeth(f, l + 0.12, r - 0.12, 0.34, 0.16, 3.22, 3.4, W + 0.12, W + 0.32, pale);
    f.block(l, r, 3.4, 3.52, W, W + 0.44, pale);
    f.face([[l + 0.05, 3.52], [r - 0.05, 3.52], [mid, 4.12]], W + 0.2, grey);
    for (const [a, b] of [[l, mid], [mid, r]]) f.bar(a, a === l ? 3.52 : 4.14, b, a === l ? 4.14 : 3.52, 0.13, W, W + 0.44, pale);
    // The gate: upright bars under a ring.
    for (let k = 1; k < 9; k++) f.block(x(0.052) + (k * x(0.142)) / 9, x(0.052) + (k * x(0.142)) / 9 + 0.025, 0.05, 2.25, W + 0.01, W + 0.04, iron);
    for (const h of [0.25, 2.2]) f.block(x(0.054), x(0.192), h, h + 0.05, W + 0.01, W + 0.05, iron);

    // Upstairs: the wall between the bays, then each bay's three sides.
    const top = rim - 0.95, plan: Point[] = [[f.ends(W)[0], W]], bays = [[0.055, 0.17, 0.35, 0.462], [0.543, 0.655, 0.83, 0.945]];
    for (const [a, b, c, d] of bays) plan.push([x(a), W], [x(b), W + OUT], [x(c), W + OUT], [x(d), W]);
    plan.push([f.ends(W)[1], W]);
    for (let i = 1; i < plan.length; i++) {
      const side = f.facet(plan[i - 1], plan[i]), w = side.span, flat = plan[i - 1][1] === W && plan[i][1] === W;
      if (flat) { side.rect(0, w, sill, rim, 0, teal); continue; }
      const wide = plan[i - 1][1] === plan[i][1], edge = wide ? 0.24 : 0.3, lo = z(5.55), hi = z(7.72);
      side.wall(sill, z(8.15), 0, teal, [{ u: edge, w: w - 2 * edge, lo, hi, back: -0.12, sash: { cols: 1, rows: 2 } }], 0, w);
      side.rect(0, w, z(8.15), rim, 0, teal);
      // Sash frames, the meeting rail, and slim columns at the angles.
      for (const u of [edge, w - edge - 0.07]) side.block(u, u + 0.07, lo, hi, -0.12, -0.05, trim);
      side.block(edge, w - edge, (lo + hi) / 2 - 0.05, (lo + hi) / 2 + 0.05, -0.12, -0.04, trim);
      side.block(edge - 0.08, w - edge + 0.08, lo - 0.1, lo, 0, 0.1, trim);
      for (const u of [0.09, w - 0.09]) column(side, u, 0.06, lo, hi + 0.1, 0, trim);
      // Panels, sunk within a raised edge, below and above the windows.
      for (const [p, q] of [[z(4.98), z(5.3)], [z(8.5), top - 0.2]]) {
        side.rect(0.2, w - 0.2, p, q, 0.012, inset);
        for (const [a, b, c, d] of [[0.16, w - 0.16, p - 0.04, p], [0.16, w - 0.16, q, q + 0.04], [0.16, 0.2, p, q], [w - 0.2, w - 0.16, p, q]]) side.block(a, b, c, d, 0, 0.045, trim);
      }
    }
    const underside = plan.slice(1, -1);
    for (let i = 0; i < 8; i += 4) f.quad(underside.slice(i, i + 4).map(([u, v]) => [u, v, sill]) as [number, number, number][], teal, 8, [[0, 0], [0, 1], [1, 1], [1, 0]]);
    run(f, plan, sill - 0.28, sill, -0.02, 0.16, trim, 0.04);
    run(f, plan, sill, sill + 0.12, 0, 0.24, trim);
    run(f, plan, z(5.32), z(5.4), 0, 0.12, trim);
    run(f, plan.slice(1, 5), z(7.85), z(8.22), 0, 0.26, trim, 0.05);
    run(f, plan.slice(5, 9), z(7.85), z(8.22), 0, 0.26, trim, 0.05);
    // The cornice: fine dentils, then blocks the size of a fist, then the crown.
    run(f, plan, top, top + 0.1, 0, 0.1, trim);
    for (let i = 1; i < plan.length; i++) {
      const side = f.facet(plan[i - 1], plan[i]);
      if (side.span < 0.6) continue;
      teeth(side, 0.02, side.span - 0.02, 0.13, 0.065, top + 0.1, top + 0.19, 0, 0.13, trim);
      const n = plan[i - 1][1] === plan[i][1] ? (side.span > 1.5 ? 2 : 1) : 2;
      for (let k = 0; k < n; k++) {
        const u = ((k + 0.5) / n) * side.span;
        side.block(u - 0.13, u + 0.13, top + 0.24, top + 0.5, 0, 0.42, trim);
      }
    }
    run(f, plan, top + 0.5, top + 0.62, 0, 0.5, trim);
    run(f, plan, top + 0.62, rim, 0, 0.68, teal, 0.52);
    // The roof of the bays, out to the crown.
    f.flat(0, s, -0.3, W, rim, tarred);
    // The survey cuts the corners by the bays; close the roof over them.
    f.flat(0, s, -2.6, W, kit.deck - 0.05, tarred);
    for (let i = 0; i < 8; i += 4) f.quad(underside.slice(i, i + 4).map(([u, v]) => [u, v, rim]) as [number, number, number][], tarred, 7, [[0, 0], [0, 1], [1, 1], [1, 0]]);
    f.quad([[s, -0.3, kit.top], [0, -0.3, kit.top], [0, -0.3, rim], [s, -0.3, rim]], teal, kit.heading([-f.n[0], -f.n[1]]), [[0, 0], [s, 0], [s, 1], [0, 1]]);
  };

  for (const f of kit.fronts) {
    if (f.faces(315, 20)) { front(f); continue; }
    const low = kit.deck + 0.05;
    f.wall(-1.2, low, W, siding);
    const [a, b] = f.ends(W);
    for (let h = 0.3; h < low; h += 0.3) f.rect(a, b, h, h + 0.025, W + 0.015, inset);
    f.parapet(W, kit.top, low, 0.25, siding, tarred);
  }
}

export const bryant457Design: Record<string, Design> = { "b-457-bryant-st": { floors: 2, build: hall } };
