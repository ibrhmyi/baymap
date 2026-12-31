import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit } from "./oldFronts";
import { levels, metal, stone } from "./oldPaint";
import { plainBack } from "./plainBack";
import { shutter, steel } from "./workshop";

/**
 * 2122 Bryant Street, 1950: one tall storey of concrete under a barrel roof. The
 * city's Showplace Square survey (case 2010.0485U) describes and shows it: plum
 * paint; from the left a steel window, a panelled door, a wide roll-up door with
 * a window of ribbed plastic above it, an arched entry behind a barred gate and
 * another steel window; and two copper bands along a plain parapet. Guesses: the
 * shades, the measures, the sides and the back. The map draws the building
 * taller than its records do, so heights are in proportion, and its roof flat.
 * https://sfplanning.s3.amazonaws.com/commissions/hpcpackets/2010.0485U.pdf
 */
const W = 0.16;

function plum(kit: Kit) {
  const wall = stone(0x5d454a), copper = metal(0xb98b72), groove = metal(0x6b4a42), sash = metal(0x55696a), shut = metal(0x5f4a4b), slat = metal(0x4c393b), plastic = metal(0xaeb2aa), rib = metal(0x868a83), wood = metal(0x5a3a31), black = metal(0x1a1b1c), side = stone(0xa3a5a3), lamp = metal(0xc58f76);
  const z = levels(kit, [0, 4, 8]), rim = kit.deck + 0.05;

  const street = (f: Front) => {
    const x = (n: number) => n * f.span;
    const windows = [[0.035, 0.12], [0.85, 0.105]].map(([u, w]): Hole => ({ u: x(u), w: x(w), lo: 1.35, hi: 3.35, back: 0.03 }));
    const door: Hole = { u: x(0.215), w: x(0.065), lo: 0.02, hi: 2.45, back: 0.03 }, dock: Hole = { u: x(0.335), w: x(0.335), lo: 0.02, hi: z(4.9), back: 0.03 };
    const arch: Hole = { u: x(0.712), w: x(0.085), lo: 0.02, hi: 2.95, arch: 0.42, back: 0.03 }, light: Hole = { u: x(0.325), w: x(0.36), lo: z(5.75), hi: z(7.05), back: 0.03 };
    const low = [...windows, door, arch];
    f.wall(-1.2, 3.5, W, wall, [...low, { ...dock, hi: 3.5 }]);
    f.wall(3.5, z(5.2), W, wall, [{ ...dock, lo: 3.5 }]);
    f.wall(z(5.2), rim, W, wall, [light]);
    for (const h of windows) { steel(f, h, sash, { cols: 3, rows: 4, bars: [1 / 3, 2 / 3] }); f.block(h.u - 0.1, h.u + h.w + 0.1, h.lo - 0.14, h.lo, W, W + 0.1, wall); }
    shutter(f, dock, shut, slat);
    for (const u of [dock.u, dock.u + dock.w - 0.12]) f.block(u, u + 0.12, 0.02, dock.hi, 0.03, 0.12, slat);
    f.rect(light.u, light.u + light.w, light.lo, light.hi, 0.03, plastic);
    for (let q = light.u + 0.1; q < light.u + light.w - 0.05; q += 0.22) f.rect(q, q + 0.08, light.lo, light.hi, 0.045, rib);
    // The door and its grille, the arch and its gate.
    f.rect(door.u, door.u + door.w, 0.02, door.hi, 0.03, wood);
    f.glaze({ u: door.u + 0.2, w: door.w - 0.4, lo: 1.1, hi: 2.2, back: 0.05, sash: { cols: 3, rows: 4 } });
    f.glaze({ ...arch, fill: black });
    for (let q = arch.u + 0.08; q < arch.u + arch.w - 0.03; q += 0.17) f.block(q, q + 0.035, 0.05, arch.hi - arch.arch!, 0.08, 0.12, metal(0x3b3c3e));
    for (const q of [0.1, 1.2, arch.hi - arch.arch!]) f.block(arch.u, arch.u + arch.w, q, q + 0.05, 0.08, 0.125, metal(0x3b3c3e));
    // A lamp on a bent arm by the door, and the bands of copper.
    f.bar(door.u - 0.1, 3.15, door.u + 0.35, 3.35, 0.05, W, W + 0.45, lamp);
    f.block(door.u - 0.3, door.u + 0.02, 2.9, 3.15, W + 0.22, W + 0.55, lamp);
    const top = rim + 0.25;
    f.block(0, f.span, top - 1.02, top - 0.62, W, W + 0.07, copper);
    f.block(0, f.span, top - 0.62, top - 0.52, W, W + 0.03, groove);
    f.block(0, f.span, top - 0.52, top - 0.02, W, W + 0.09, copper);
    f.gable([[0, top], [f.span, top]], rim, W, 0.3, wall, copper);
  };

  const front = kit.fronts.find((f) => f.faces(86, 25));
  if (front) kit.square([front], 0.3);
  for (const f of kit.fronts) {
    if (f === front) street(f);
    else plainBack(f, kit, rim, side);
  }
}

export const bryant2122: Record<string, Design> = { "b-2122-bryant-st": { floors: 2, build: plum } };
