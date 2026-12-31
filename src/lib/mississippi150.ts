import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit } from "./oldFronts";
import { levels, metal, stone } from "./oldPaint";
import { plainBack } from "./plainBack";
import { shutter, spaced, steel } from "./workshop";

/**
 * 150 Mississippi Street, 1945, Late Moderne: two storeys of concrete under
 * cream stucco. The city's Showplace Square survey (case 2010.0485U) describes
 * and shows it: four bays, with wide windows of flat panes in the first and
 * third below and the first, third and fourth above; a recessed door between
 * glass-brick sidelights under a thin canopy; a roll-up door on the right;
 * grooved "speed lines" round the corners upstairs; a coping and canopy edged in
 * teal. On the south side a tall roll-up door at the street end, and five steel
 * windows on either floor. Guesses: the shades, the measures and the other
 * sides. Heights are in proportion to the map's building, which is a little
 * taller than the real one.
 * https://sfplanning.s3.amazonaws.com/commissions/hpcpackets/2010.0485U.pdf
 */
const W = 0.14;

function moderne(kit: Kit) {
  const cream = stone(0xcbb99a), groove = stone(0xb09e80), pink = stone(0xb39c92), teal = metal(0x3f8078), frame = metal(0x2b2d2e), door = metal(0x8c4a3a), glassBrick = stone(0xa9b5b2), joint = stone(0x8b9895), shut = metal(0x8f9593), slat = metal(0x737977), white = metal(0xc9c6bd);
  const z = levels(kit, [0, 4, 8]), rim = kit.deck + 0.05;
  /** Flat panes, two wide: a post up the middle and bars across. */
  const flat = (f: Front, h: Hole) => {
    steel(f, h, frame, { cols: 2, rows: 4, bars: [0.5], rails: [0.25, 0.5, 0.75] });
    f.block(h.u - 0.12, h.u + h.w + 0.12, h.lo - 0.16, h.lo, W, W + 0.12, cream);
  };
  const speed = (f: Front, a: number, b: number) => { for (const q of [5.25, 6.1, 6.95]) f.rect(a, b, z(q), z(q) + 0.07, W + 0.012, groove); };

  const street = (f: Front) => {
    const x = (n: number) => n * f.span, two = [z(5.25), z(6.95)], one = [z(1.05), z(2.9)];
    const high = [[0.06, 0.125], [0.405, 0.125], [0.735, 0.125]].map(([u, w]): Hole => ({ u: x(u), w: x(w), lo: two[0], hi: two[1], back: 0.03 }));
    const low = [[0.06, 0.125], [0.455, 0.125]].map(([u, w]): Hole => ({ u: x(u), w: x(w), lo: one[0], hi: one[1], back: 0.03 }));
    const entry: Hole = { u: x(0.235), w: x(0.165), lo: 0.02, hi: z(3), back: 0.03 }, dock: Hole = { u: x(0.7), w: x(0.215), lo: 0.02, hi: z(3.5), back: 0.03 };
    f.wall(-1.2, z(4), W, cream, [...low, entry, dock]);
    f.wall(z(4), rim, W, cream, high);
    f.block(0, entry.u - 0.3, -1.2, 0.35, W, W + 0.03, pink);
    for (const h of [...low, ...high]) flat(f, h);
    // The door between its sidelights, pink reveals, and the canopy over them.
    const { u, w, hi } = entry, a = u + w * 0.3, b = u + w * 0.7;
    f.rect(u, u + w, 0.02, hi, 0.03, pink);
    for (const [p, q] of [[a - 0.5, a], [b, b + 0.5]]) {
      f.rect(p, q, 0.35, hi - 0.3, 0.05, glassBrick);
      for (let k = 0.55; k < hi - 0.35; k += 0.2) f.rect(p, q, k, k + 0.025, 0.062, joint);
      f.rect((p + q) / 2 - 0.012, (p + q) / 2 + 0.012, 0.35, hi - 0.3, 0.064, joint);
    }
    f.rect(a, b, 0.05, hi - 0.3, 0.05, door);
    f.glaze({ u: a + 0.18, w: b - a - 0.36, lo: 0.9, hi: hi - 0.6, back: 0.065, sash: { cols: 1, rows: 1, shop: true } });
    for (const [p, q] of [[u - 0.55, u], [u + w, u + w + 0.4]]) f.block(p, q, -1.2, hi, W, W + 0.2, pink);
    f.block(u - 1.3, u + w + 0.75, hi, hi + 0.13, W, W + 0.75, cream);
    f.block(u - 1.33, u + w + 0.78, hi + 0.13, hi + 0.24, W, W + 0.8, teal);
    shutter(f, dock, shut, slat);
    speed(f, 0, high[0].u - 0.12);
    speed(f, high[0].u + high[0].w + 0.12, high[1].u - 0.12);
    speed(f, high[2].u + high[2].w + 0.12, f.span);
    f.parapet(W, kit.top, rim, 0.3, cream, teal);
  };
  const side = (f: Front) => {
    const end = f.span - 6.2, high = spaced(2, end, 5, 2.6, z(4.95), z(6.95)), low = spaced(2, end, 5, 2.6, z(1.05), z(2.9)), dock: Hole = { u: f.span - 5, w: 3.6, lo: 0.02, hi: z(4), back: 0.03 }, way: Hole = { u: end - 1, w: 1, lo: 0.02, hi: 2.4, back: 0.03 };
    f.wall(-1.2, z(4), W, cream, [...low, way, dock]);
    f.wall(z(4), rim, W, cream, high);
    for (const h of [...low, ...high]) { steel(f, h, frame, { cols: 4, rows: 4, bars: [0.5], rails: [0.5] }); f.block(h.u - 0.1, h.u + h.w + 0.1, h.lo - 0.14, h.lo, W, W + 0.1, cream); }
    shutter(f, dock, shut, slat);
    f.rect(way.u, way.u + way.w, 0.02, way.hi, 0.03, white);
    speed(f, high[4].u + high[4].w + 0.1, f.span);
    f.parapet(W, kit.top, rim, 0.3, cream, teal);
  };

  const east = kit.fronts.find((f) => f.faces(86, 25)), south = kit.fronts.find((f) => f.faces(176, 25));
  kit.square([east, south].filter((f) => !!f), 0.3);
  for (const f of kit.fronts) {
    if (f === east) street(f);
    else if (f === south) side(f);
    else plainBack(f, kit, rim, cream);
  }
}

export const mississippi150: Record<string, Design> = { "b-150-mississippi-st": { floors: 2, build: moderne } };
