import type { Point } from "./catalog";
import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit } from "./oldFronts";
import { levels, metal, stone, tarred } from "./oldPaint";

/**
 * 300 California Street at Battery. The city's case file 2012.0605 has the
 * three street elevations to scale, with every storey's height, and
 * photographs: eight storeys, plain painted plaster between tall strips of
 * bronze sash and panels, two or three lights to a strip with thin plaster
 * fins between them, a ground floor of pinkish granite, stainless steel at
 * the door under two canopies, a fire escape on Battery, a stair and lift
 * house on the west side. The four storeys that file plans on top were never
 * built. Guesses: the shades, what the shops look like now, and the west
 * wall, drawn blank as the photograph shows most of it.
 * https://sfplanning.s3.amazonaws.com/commissions/cpcpackets/2012.0605BEKUX.pdf
 */
const FOOT = 0.3048, W = 0.42;
const FLOORS = [0, 19.13, 31.79, 44.46, 57.13, 69.79, 82.46, 95.13, 107.79].map((z) => z * FOOT);
/** Strips of windows, by share of the front: where each starts, and its lights. */
const CALIFORNIA: Point[] = [[0.04, 2], [0.192, 3], [0.357, 3], [0.519, 3], [0.683, 3], [0.883, 2]];
const BATTERY: Point[] = [[0.0415, 2], [0.197, 3], [0.36, 3], [0.523, 3], [0.688, 3], [0.887, 2]];
const LIGHT = 1.16, STEP = 1.74;

function california(kit: Kit) {
  const plaster = stone(0xc5bba5), taupe = stone(0xaea48f), granite = stone(0xb9a69c), seam = stone(0x8c7c74);
  const bronze = metal(0x54402f), post = metal(0x3b2e24), steel = metal(0xa9adaf), dark = metal(0x33302d), cream = metal(0xcfc6b0), vent = metal(0x6f6a60);
  const stretch = kit.top / FOOT / 107.79, z = levels(kit, FLOORS.map((h) => h * stretch)), at = (feet: number) => z(feet * FOOT * stretch);
  const rim = kit.deck + 0.95, base = at(19.4);
  const street = (bearing: number) => kit.fronts.find((f) => f.faces(bearing, 20) && f.span > 25);
  const south = street(171), east = street(81), north = street(351);

  const strips = (f: Front, plan: Point[]) => {
    const holes: Hole[] = [], top = at(106.8);
    plan.forEach(([share, n], s) => {
      const stairs = f === east && s === 2, corner = f === east && s === 5;
      for (let k = 0; k < n; k++) {
        const u = share * f.span + k * STEP;
        // Behind the fire escape the windows are set singly in the plaster.
        const single = stairs && k < 2, head = corner ? at(94) : top;
        if (single) for (let i = 1; i < 8; i++) holes.push({ u, w: LIGHT, lo: z(FLOORS[i] * stretch) + 0.75, hi: z(FLOORS[i] * stretch) + 2.75, back: 0.16, sash: { cols: 2, rows: 1 } });
        else {
          holes.push({ u, w: LIGHT, lo: base, hi: head, back: 0.16 });
          let from = base;
          for (let i = 1; i < (corner ? 7 : 8); i++) {
            const floor = z(FLOORS[i] * stretch), lo = floor + (i > 1 ? 0.9 : 0.75), hi = floor + 2.85;
            f.rect(u, u + LIGHT, from, lo, 0.2, bronze);
            f.glaze({ u, w: LIGHT, lo, hi, back: 0.18, sash: { cols: 2, rows: 1 } });
            for (const h of [lo, hi]) f.block(u, u + LIGHT, h - 0.05, h + 0.05, 0.18, 0.27, post);
            from = hi;
          }
          f.rect(u, u + LIGHT, from, head, 0.2, bronze);
          f.block(u + LIGHT / 2 - 0.035, u + LIGHT / 2 + 0.035, base, head, 0.18, 0.28, post);
        }
      }
      if (corner) holes.push({ u: share * f.span - 1.25, w: 4.1, lo: at(97.9), hi: at(105), back: 0.16, sash: { cols: 3, rows: 1 } });
    });
    // Holes one above another need a wall of their own.
    const stacked = holes.filter((h) => h.lo > base + 0.1 || h.hi < top - 0.1), tall = holes.filter((h) => !stacked.includes(h));
    const cut = (from: number, to: number, some: Hole[]) => {
      const rows = [...new Set(some.map((h) => h.lo))].sort((a, b) => a - b);
      if (!rows.length) return f.wall(base, rim, W, plaster, tall.filter((h) => h.u >= from && h.u < to), from, to);
      rows.forEach((lo, i) => f.wall(i ? rows[i] - 0.02 : base, i < rows.length - 1 ? rows[i + 1] - 0.02 : rim, W, plaster, some.filter((h) => h.lo === lo), from, to));
    };
    const [a, b] = f.ends(W);
    if (!stacked.length) return cut(a, b, []);
    const p = plan[2][0] * f.span, q = p + 2 * STEP - 0.29, r = plan[5][0] * f.span - 1.5;
    const row = (some: Hole[]) => some.sort((h, k) => h.lo - k.lo);
    cut(a, p - 0.29, []); cut(p - 0.29, q, row(stacked.filter((h) => h.u < q))); cut(q, r, []); cut(r, b, row(stacked.filter((h) => h.u > r)));
  };

  /** The granite base and what is let into it. */
  const ground = (f: Front, holes: Hole[]) => {
    f.wall(-1.2, base, W + 0.05, granite, holes);
    f.band(base, base + 0.1, W, W + 0.12, dark);
    if (kit.bare) return;
    f.block(0, f.span, at(14.75), at(14.75) + 0.05, W + 0.05, W + 0.09, seam);
    const count = Math.round(f.span / 1.25);
    for (let k = 1; k < count; k++) f.block((k * f.span) / count - 0.02, (k * f.span) / count + 0.02, at(14.75) + 0.05, base, W + 0.05, W + 0.08, seam);
  };
  const glass = (f: Front, from: number, to: number, cols: number, lo = 0.45, hi = at(12.6), back = 0.14): Hole => (
    { u: from * f.span, w: (to - from) * f.span, lo, hi, back, sash: { cols, rows: 1, shop: true } });

  for (const f of kit.fronts) {
    if (f === south) {
      strips(f, CALIFORNIA);
      const s = f.span;
      ground(f, [
        glass(f, 0.04, 0.114, 3, 0.1, at(14.6)), glass(f, 0.201, 0.304, 5, 0, at(14.6), 0.03), glass(f, 0.361, 0.475, 3),
        glass(f, 0.519, 0.644, 4, 0), glass(f, 0.683, 0.806, 4, 0), glass(f, 0.88, 0.96, 3),
      ]);
      // Stainless steel about the door, and its two canopies.
      for (const [a, b] of [[0.117, 0.199], [0.306, 0.358], [0.481, 0.517], [0.646, 0.68]]) f.block(a * s, b * s, -1.2, at(14.6), W + 0.05, W + 0.16, steel);
      for (const [a, b] of [[0.683, 0.806], [0.88, 0.96]]) f.block(a * s, b * s, at(12.6), at(14.6), W + 0.05, W + 0.14, dark);
      f.block(0.361 * s, 0.644 * s, at(12.6), at(14.6), W + 0.05, W + 0.13, steel);
      f.block(0.033 * s, 0.19 * s, at(11.8), at(11.8) + 0.16, W + 0.17, W + 1.5, steel);
      f.block(0.117 * s, 0.355 * s, at(14.65), at(14.65) + 0.2, W + 0.1, W + 2.1, steel);
    } else if (f === east) {
      strips(f, BATTERY);
      const s = f.span, shops = [[0.0415, 0.118], [0.197, 0.322], [0.36, 0.484], [0.523, 0.649]];
      ground(f, shops.map(([a, b], i) => glass(f, a, b, i ? 4 : 3, i === 3 ? 0 : 0.42)));
      for (const [a, b] of shops) f.block(a * s, b * s, at(12.6), at(14.6), W + 0.05, W + 0.14, dark);
      f.fireEscape(0.355 * s, 3.3, FLOORS.slice(1).map((h) => z(h * stretch) + 0.55), W, cream);
    } else if (f === north) {
      const s = f.span, plan = [[0.194, 0.318], [0.36, 0.442], [0.487, 0.517], [0.567, 0.648], [0.686, 0.767], [0.811, 0.832], [0.885, 0.965]];
      for (let i = 1; i < 8; i++) {
        const lo = z(FLOORS[i] * stretch), next = z(FLOORS[i + 1] * stretch), wide = i === 7;
        const holes: Hole[] = plan.map(([a, b]) => ({ u: a * s, w: (b - a) * s, lo: lo + 0.8, hi: lo + 2.8, back: 0.16, sash: { cols: b - a > 0.1 ? 4 : b - a > 0.05 ? 2 : 1, rows: wide ? 1 : 2 } }));
        if (wide) holes.push({ u: 0.042 * s, w: 0.112 * s, lo: lo + 0.8, hi: lo + 2.8, back: 0.16, sash: { cols: 3, rows: 1 } });
        else for (const a of [0.042, 0.089]) holes.push({ u: a * s, w: LIGHT, lo: lo + 0.8, hi: lo + 2.8, back: 0.16, sash: { cols: 2, rows: 1 } });
        f.wall(i > 1 ? lo : base, i < 7 ? next : rim, W, plaster, holes);
      }
      // The granite only turns the corner; the rest is plaster, with vents and a truck door.
      const turn = 0.154 * s, b = f.ends(W)[1];
      f.wall(-1.2, base, W, taupe, [{ u: 0.85 * s, w: 0.112 * s, lo: 0, hi: 3.3, back: 0.05, fill: dark }], turn, b);
      f.block(f.ends(W + 0.05)[0], turn, -1.2, base, 0, W + 0.05, granite);
      f.band(base, base + 0.1, W, W + 0.12, dark);
      for (const u of [0.35, 0.68]) f.block(u * s, (u + 0.088) * s, 3.4, 4.2, W, W + 0.1, vent);
    } else {
      f.wall(-1.2, rim, W, taupe);
      if (f.span < 2) f.block(-0.5, f.span + 0.5, kit.top, rim + 0.13, 0, W, taupe, tarred);
    }
    f.parapet(W, kit.top, rim, 0.4, f === south || f === east ? plaster : taupe, f === south || f === east ? stone(0xb7ad98) : tarred);
  }

  // The stair and lift house by the west wall, its north part lower. It really
  // stands about 13 m nearer California Street, where the roof carries a logo.
  if (south && !kit.bare) {
    const w = 0.18 * south.span, front = -20.2, up = (feet: number) => kit.top + (feet - 107.79) * FOOT;
    kit.solid(south, [0.35, w], [front - 9.4, front], kit.top, up(128.4), taupe, tarred);
    kit.solid(south, [0.35, w - 0.3], [front - 12.9, front - 9.4], kit.top, up(120.3), taupe, tarred);
    for (const u of [1.4, 3.9]) south.glaze({ u, w: 1.5, lo: up(110.6), hi: up(110.6) + 0.95, back: front + 0.03, sash: { cols: 3, rows: 2 } });
  }
}

export const californiaDesign: Record<string, Design> = { "b-300-california-st": { floors: 8, build: california } };
