import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit } from "./oldFronts";
import { levels, metal, stone } from "./oldPaint";
import { plainBack } from "./plainBack";
import { spaced, steel } from "./workshop";

/**
 * 450 Alabama Street, built for Minnesota Mining in 1942: two storeys of
 * concrete, pink with a dark red foot and rim. The city's Showplace Square
 * survey (case 2010.0485U) describes and shows it: on Alabama Street a door on
 * the left, a tall window rising from it into a ribbon along the whole second
 * floor under a thin hood, and two windows below over scored panels; on
 * Harrison Street five bays between piers, a loading dock with steps, a canopy
 * on square posts over the middle door, an awning on the right and a row of
 * steel windows above. Guesses: the shades, the measures and the two sides.
 * https://sfplanning.s3.amazonaws.com/commissions/hpcpackets/2010.0485U.pdf
 */
const W = 0.14, P = 0.34;

function mining(kit: Kit) {
  const pink = stone(0xbfa5a1), rose = stone(0xb39994), red = stone(0x6a3232), redMetal = metal(0x6b3130), alu = metal(0xa3aaab), hood = metal(0xb9b3a5), green = metal(0x54605a), dark = metal(0x25282a), side = stone(0xb0a29d), grey = stone(0x99958f);
  const z = levels(kit, [0, 4, 8]), rim = kit.deck + 0.05;

  const alabama = (f: Front) => {
    const x = (n: number) => n * f.span, ribbon: Hole = { u: x(0.195), w: x(0.735), lo: z(5.75), hi: z(7.1), back: 0.02 };
    const strip: Hole = { u: x(0.105), w: x(0.09), lo: z(2.75), hi: z(7.1), back: 0.02 };
    const low: Hole[] = [{ u: x(0.295), w: x(0.285), lo: z(0.95), hi: z(3.75), back: 0.04 }, { u: x(0.695), w: x(0.225), lo: z(0.95), hi: z(3.75), back: 0.04 }];
    const door: Hole = { u: strip.u, w: strip.w, lo: 0.02, hi: z(2.75), back: 0.02 };
    f.wall(-1.2, z(2.75), W, pink, [{ ...door }, ...low.map((h) => ({ ...h, hi: z(2.75) }))]);
    f.wall(z(2.75), z(5.75), W, pink, [{ ...strip, hi: z(5.75) }, ...low.map((h) => ({ ...h, lo: z(2.75) }))]);
    f.wall(z(5.75), rim, W, pink, [{ ...strip, lo: z(5.75), w: strip.w + ribbon.w }]);
    // The red foot, left open at the door.
    for (const [a, b] of [[0, door.u], [door.u + door.w, f.span]]) f.block(a, b, -1.2, z(0.95), W, W + 0.04, red);
    for (const h of low) {
      steel(f, { ...h, lo: z(2.4) }, redMetal, { cols: 6, rows: 2, bars: [0.17, 0.5, 0.84], rails: [0.5] });
      f.rect(h.u, h.u + h.w, z(0.95), z(2.4), 0.04, rose);
      for (let u = h.u + 0.3; u < h.u + h.w - 0.1; u += 0.3) f.rect(u, u + 0.035, z(0.95), z(2.35), 0.052, pink);
    }
    f.rect(door.u, door.u + door.w, 0.02, z(2.62), 0.02, red);
    f.block(door.u + 0.3, door.u + door.w - 0.3, 0.02, 2.15, 0.02, 0.08, redMetal);
    f.block(door.u - 0.06, door.u + door.w + 0.06, z(2.62), z(2.75), 0.02, W + 0.12, red);
    f.glaze({ ...strip, sash: { cols: 1, rows: 3 } });
    f.glaze({ ...ribbon, sash: { cols: 16, rows: 1 } });
    for (const u of [strip.u, strip.u + strip.w - 0.05]) f.block(u, u + 0.09, strip.lo, strip.hi, 0.02, W + 0.03, alu);
    for (const t of [1 / 3, 2 / 3]) f.block(strip.u + 0.09, strip.u + strip.w - 0.05, strip.lo + (strip.hi - strip.lo) * t - 0.04, strip.lo + (strip.hi - strip.lo) * t + 0.04, 0.02, 0.12, alu);
    for (const [a, b] of [[ribbon.lo, ribbon.lo + 0.08], [ribbon.hi - 0.08, ribbon.hi]]) f.block(ribbon.u + 0.05, ribbon.u + ribbon.w, a, b, 0.02, W + 0.03, alu);
    for (let i = 1; i <= 16; i++) { const u = ribbon.u + (ribbon.w * i) / 16, t = i % 2 ? 0.025 : 0.045; f.block(u - t * 2, u, ribbon.lo + 0.08, ribbon.hi - 0.08, 0.02, 0.13, alu); }
    f.block(strip.u - 0.15, ribbon.u + ribbon.w + 0.25, ribbon.hi + 0.1, ribbon.hi + 0.19, W, W + 0.7, hood);
    // The rim, and its short return down the left edge.
    f.band(rim - 0.42, rim, W, W + 0.05, red);
    f.block(0, 0.5, rim - 1.6, rim - 0.42, W, W + 0.05, red);
    f.parapet(W, kit.top, rim, 0.3, pink, redMetal);
  };
  const harrison = (f: Front) => {
    const n = 5, pitch = f.span / n, high = spaced(0, f.span, n, pitch - 1, z(5), z(7));
    const low = spaced(0, f.span, n, pitch - 1.1, z(1.9), z(3.5)).filter((_, k) => k !== 2 && k !== 4), m = 2.5 * pitch, end = 4.5 * pitch;
    const ways: Hole[] = [{ u: m - 1.35, w: 2.7, lo: 1.05, hi: 3.7, back: 0.03 }, { u: end - 0.55, w: 1.1, lo: 1.05, hi: 3.2, back: 0.03 }];
    f.wall(-1.2, z(4.3), W, pink, [...low, ...ways]);
    f.wall(z(4.3), rim, W, pink, high);
    for (const h of [...low, ...high]) { steel(f, h, green, { cols: 6, rows: 4, bars: [1 / 3, 2 / 3] }); f.block(h.u - 0.05, h.u + h.w + 0.05, h.lo - 0.12, h.lo, W, W + 0.1, red); }
    f.glaze({ ...ways[0], sash: { cols: 4, rows: 1, shop: true } });
    for (const t of [0, 0.25, 0.5, 0.75, 1]) f.block(ways[0].u + 2.6 * t, ways[0].u + 2.6 * t + 0.1, 1.05, 3.7, 0.03, 0.12, alu);
    f.block(ways[0].u, ways[0].u + 2.7, 3.15, 3.25, 0.03, 0.11, alu);
    f.rect(ways[1].u, ways[1].u + 1.1, 1.05, 3.2, 0.03, dark);
    f.awning(end - 1, end + 1, 3.75, 3.15, W, 0.95, redMetal);
    // The dock, the steps at its right, and the canopy on its posts.
    f.block(0.4, f.span - 1.7, -1.2, 1.05, W, W + 1.7, grey);
    for (let i = 0; i < 5; i++) f.block(f.span - 1.7 + i * 0.3, f.span - 1.4 + i * 0.3, -1.2, 0.85 - i * 0.2, W, W + 1.7, grey);
    f.block(m - 1.9, m + 1.9, 3.85, 4.05, W, W + 1.65, hood);
    for (const s of [-1, 1]) f.block(m + s * 1.7 - 0.09, m + s * 1.7 + 0.09, 1.05, 3.85, W + 1.4, W + 1.58, hood);
    for (let k = 0; k <= n; k++) f.block(Math.max(0, k * pitch - 0.3), Math.min(f.span, k * pitch + 0.3), z(1.55), z(7.25), W, P, pink);
    f.rect(0, f.span, -1.2, z(1.55), W + 0.02, red);
    f.band(z(7.25), z(7.5), W, P + 0.08, red);
    f.parapet(W, kit.top, rim, 0.3, pink, redMetal);
  };

  const east = kit.fronts.find((f) => f.faces(87, 25)), west = kit.fronts.find((f) => f.faces(266, 25));
  kit.square([east, west].filter((f) => !!f), 0.3);
  for (const f of kit.fronts) {
    if (f === east) alabama(f);
    else if (f === west) harrison(f);
    else plainBack(f, kit, rim, side);
  }
}

export const alabama450: Record<string, Design> = { "b-450-alabama-st": { floors: 2, build: mining } };
