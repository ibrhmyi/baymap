import type { Front, Kit, Paint } from "./oldFronts";
import { levels, tarred } from "./oldPaint";
import { VISA_BLOCKS } from "./visaPlan";

/**
 * 300 Toni Stone Crossing, Visa's building at Mission Rock: Henning Larsen,
 * 2023. Known: thirteen floors; white, faceted precast after the basalt
 * columns of Devils Postpile, a sawtooth cutting into each window; glass from
 * floor to ceiling; stacked blocks with sheer faces, the tower rising out of
 * the fifth floor; planted terraces from the second floor to the fifth and
 * round the top; teak at the doors, the shopfronts and the terraces. Guesses:
 * the width and depth of the facets, and which block stops where. The map's
 * outline goes straight up, so the terraces step out from it, by three metres
 * at most, instead of cutting in.
 */
const cast: Paint = { hex: 0xe9e4d8, skin: "cast" };
const slab: Paint = { hex: 0xcfc8ba, skin: "cast" };
const teak: Paint = { hex: 0x9c6b43, skin: "metal" };
const BAY = 2.9, DEEP = 0.95, FLAT = 0.6;

export function visa(kit: Kit) {
  const street = 6.4, each = (kit.top - street) / 12;
  const h = levels(kit, [0, ...Array.from({ length: 13 }, (_, i) => street + i * each)]);
  const at = (floor: number) => h(floor ? street + (floor - 1) * each : 0);
  const rim = kit.deck + 0.95;
  // The four fronts, clockwise from the park.
  const fronts = kit.fronts.map((f) => ({ f, plan: VISA_BLOCKS[Math.round(((f.bearing + 4) % 360) / 90) % 4] }));
  const out = (i: number, share: number, floor: number) => {
    const { plan } = fronts[(i + 4) % 4];
    const block = plan.find(({ to }) => share <= to)!;
    return (block.steps.find(([top]) => floor < top) ?? block.steps[block.steps.length - 1])[1];
  };
  fronts.forEach(({ f, plan }, i) => {
    let from = 0;
    plan.forEach(({ to }, k) => {
      const mid = (from + to) / 2, first = !k, last = k === plan.length - 1;
      for (let floor = 0; floor < 13; floor++) {
        const lo = floor ? at(floor) : -1.2, hi = at(floor + 1);
        const v = out(i, mid, floor), above = floor < 12 ? out(i, mid, floor + 1) : v;
        // A corner block runs on to the face of the one round the corner.
        const before = (n: number) => out(i - 1, 1, n), after = (n: number) => out(i + 1, 0, n);
        const a = first ? -before(floor) : from * f.span, b = last ? f.span + after(floor) : to * f.span;
        const left = first ? null : out(i, from - 0.01, floor), right = last ? null : out(i, to + 0.01, floor);
        storey(f, a, b, lo, hi, v, floor, first, last, k, floor === 12 ? rim - 0.4 : hi);
        for (const [beside, u, facing] of [[left, a, -1], [right, b, 1]] as const)
          if (beside !== null && beside < v) f.side(u, beside, v + FLAT, lo, hi, cast, facing);
        if (above < v) {
          // A terrace: its floor, and the upstand that holds the planting.
          const u0 = first ? -before(floor) - FLAT : a, u1 = last ? f.span + after(Math.min(12, floor + 1)) : b;
          f.flat(u0, u1, above, v + FLAT, hi, teak);
          const [p, q] = [first ? u0 : a, last ? f.span + after(floor) + FLAT : b];
          f.block(p, q, hi, hi + 0.85, v + FLAT - 0.3, v + FLAT, cast);
          for (const [beside, u] of [[left, a], [right, b - 0.3]] as const)
            if (beside !== null && beside < v) f.block(u, u + 0.3, hi, hi + 0.85, above, v + FLAT - 0.3, cast);
        } else if (above > v) f.flat(a - (first ? FLAT : 0), b + (last ? FLAT : 0), v, above + FLAT, hi, slab, false);
      }
      const v = out(i, mid, 12), a = first ? -out(i - 1, 1, 12) - FLAT : from * f.span, b = last ? f.span + out(i + 1, 0, 12) + FLAT : to * f.span;
      f.block(a, b, rim - 0.4, rim, v - 0.3, v + FLAT + 0.1, cast);
      for (const [end, u, facing] of [[first, a, -1], [last, b, 1]] as const) {
        const beside = end ? v : out(i, facing < 0 ? from - 0.01 : to + 0.01, 12);
        if (beside < v) f.side(u, beside, v + FLAT, kit.top, rim - 0.4, cast, facing);
      }
      const [c, d] = [first ? 0.35 : a, last ? f.span - 0.35 : b];
      f.quad([[a, v - 0.3, rim], [b, v - 0.3, rim], [d, -0.35, rim], [c, -0.35, rim]], cast, 7, [[a, 0], [b, 0], [d, 1], [c, 1]]);
      f.quad([[c, -0.35, kit.top], [d, -0.35, kit.top], [d, -0.35, rim], [c, -0.35, rim]], tarred, kit.heading([-f.n[0], -f.n[1]]), [[c, 2], [d, 2], [d, 3], [c, 3]]);
      from = to;
    });
  });
}

/** One floor of one block: glass between folded uprights. */
function storey(f: Front, a: number, b: number, lo: number, hi: number, v: number, floor: number, first: boolean, last: boolean, block: number, crest: number) {
  const bays = Math.max(1, Math.round((b - a) / BAY)), wide = (b - a) / bays, ground = floor === 0;
  const head = hi - (ground ? 0.75 : 0.5), sill = ground ? 0 : lo;
  for (let k = 0; k < bays; k++)
    f.glaze({ u: a + k * wide, w: wide, lo: sill, hi: head, back: v, sash: { cols: 2, rows: ground ? 2 : 1, shop: ground } });
  f.rect(a, b, head, crest, v + 0.06, ground ? teak : slab);
  if (ground) for (let k = 0; k < bays; k++) {
    // Teak round every shopfront.
    const u = a + (k + 0.5) * wide;
    f.block(u - 0.06, u + 0.06, 0, head, v, v + 0.16, teak);
    f.block(a + k * wide, a + (k + 1) * wide, head - 0.24, head, v, v + 0.3, teak);
  }
  hi = crest;
  for (let k = 0; k <= bays; k++) {
    const u = a + k * wide;
    // The sawtooth: each side of an upright leans in over its storey and jumps
    // back at the next, one block leaning one way and the next the other.
    const lean = (k + block + (block % 2 ? floor : 0)) % 2;
    const wides: [number, number] = ground ? [0.42, 0.42] : lean ? [0.86, 0.3] : [0.3, 0.86];
    const narrow: [number, number] = ground ? [0.42, 0.42] : lean ? [0.34, 0.62] : [0.62, 0.34];
    if (!k || k === bays) {
      // The end of a block is a sheer face, turned back to the glass.
      const side = k ? -1 : 1, edge = k ? b + (last ? FLAT : 0) : a - (first ? FLAT : 0);
      const [p, q] = [u + side * wides[0], u + side * wides[1]];
      f.face(k ? [[p, lo], [edge, lo], [edge, hi], [q, hi]] : [[edge, lo], [p, lo], [q, hi], [edge, hi]], v + FLAT, cast);
      facet(f, [[p, v + FLAT], [p + side * 0.3, v]], [[q, v + FLAT], [q + side * 0.3, v]], lo, hi, side);
      continue;
    }
    const nose = 0.14, shift = ((k * 7 + block * 3) % 5 - 2) * 0.05;
    const deep: [number, number] = ground ? [FLAT, FLAT] : lean ? [DEEP, 0.5] : [0.5, DEEP];
    const ring = (e: 0 | 1): [number, number][] =>
      [[u - wides[e], v], [u + shift - nose, v + deep[e]], [u + shift + nose, v + deep[e]], [u + narrow[e], v]];
    const [low, high] = [ring(0), ring(1)];
    facet(f, [low[1], low[0]], [high[1], high[0]], lo, hi, -1);
    facet(f, [low[2], low[3]], [high[2], high[3]], lo, hi, 1);
    f.quad([[...low[1], lo], [...low[2], lo], [...high[2], hi], [...high[1], hi]], cast, f.kit.heading(f.n), [[u, lo + 2], [u + 0.3, lo + 2], [u + 0.3, hi + 2], [u, hi + 2]]);
    if (ground) continue;
    // Where it is widest it overhangs the storey below, or makes a ledge.
    const [big, z, turn] = lean ? [low, lo, 8] as const : [high, hi, 7] as const;
    f.quad([[...big[0], z], [...big[1], z], [...big[2], z], [...big[3], z]], cast, turn, big);
  }
}

/** A side of an upright, from its nose back to the glass. */
function facet(f: Front, [p, q]: [number, number][], [r, s]: [number, number][], lo: number, hi: number, side: 1 | -1) {
  const across = Math.abs(p[0] - q[0]) + Math.abs(r[0] - s[0]), deep = p[1] - q[1] + r[1] - s[1];
  const turn = f.kit.heading([f.n[0] * across + f.dir[0] * side * deep, f.n[1] * across + f.dir[1] * side * deep]);
  f.quad([[...p, lo], [...q, lo], [...s, hi], [...r, hi]], cast, turn, [[p[0], lo + 2], [q[0] + side, lo + 2], [s[0] + side, hi + 2], [r[0], hi + 2]]);
}
