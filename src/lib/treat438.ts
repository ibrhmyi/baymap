import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit } from "./oldFronts";
import { levels, metal, stone, tarred } from "./oldPaint";
import { plainBack } from "./plainBack";
import { shutter } from "./workshop";

/**
 * 438 Treat Avenue, built for G. W. Thomas Draying & Rigging in 1947: one tall
 * storey of concrete block under a gable. The city's Showplace Square survey
 * (case 2010.0485U) describes and shows it: a very tall roll-up door in the
 * middle under a dark beam, a plain metal door on either side, and a parapet
 * that climbs in steps to a low gable; the wall is a dusty grey, painted paler
 * at the foot on the right and black at the pavement. Guesses: the shades, the
 * measures, and the sides and back. The graffiti is left off.
 * https://sfplanning.s3.amazonaws.com/commissions/hpcpackets/2010.0485U.pdf
 */
const W = 0.16;

function rigging(kit: Kit) {
  const block = stone(0xaea39d), course = stone(0x9e938d), pale = stone(0xc4bfba), black = stone(0x29282a), beam = metal(0x3e4144), shut = metal(0x86725f), slat = metal(0x6c5b4b), door = metal(0x1f2022), side = stone(0x9b928c);
  const z = levels(kit, [0, 4, 8.18]), rim = kit.deck + 0.05;

  const street = (f: Front) => {
    const x = (n: number) => n * f.span, a = x(0.31), b = x(0.605), head = z(5.3), foot = 1.5;
    const gate: Hole = { u: a, w: b - a, lo: 0.02, hi: head, back: 0.03 }, ways = [0.235, 0.655].map((u): Hole => ({ u: x(u), w: 1.05, lo: 0.02, hi: 2.35, back: 0.03 }));
    f.wall(-1.2, foot, W, black, [gate, ...ways].map((h) => ({ ...h, hi: foot })));
    f.wall(foot, head, W, block, [gate, ...ways].map((h) => ({ ...h, lo: foot })));
    f.wall(head, rim, W, block);
    for (const [p, q, lo] of [[b + 0.1, ways[1].u, foot], [ways[1].u, ways[1].u + 1.05, 2.35], [ways[1].u + 1.05, f.span, foot]]) f.rect(p, q, lo, 3, W + 0.014, pale);
    shutter(f, gate, shut, slat);
    f.block(a - 0.1, b + 0.1, head - 0.02, head + 0.6, W, W + 0.16, beam);
    for (const u of [a - 0.1, b]) f.block(u, u + 0.1, 0.02, head, W, W + 0.07, beam);
    for (const h of ways) { f.rect(h.u, h.u + h.w, 0.02, h.hi, 0.03, door); f.block(h.u + 0.8, h.u + 0.88, 1, 1.12, 0.03, 0.12, beam); }
    // Courses of block, faint, and the smooth panel over the door.
    for (let q = foot + 0.4; q < rim; q += 0.4) for (const [p, r] of q < head + 0.6 ? [[0, a - 0.1], [b + 0.1, f.span]] : [[0, f.span]]) f.rect(p, r, q, q + 0.03, W + 0.02, course);
    f.block(a - 0.05, b + 0.05, head + 0.6, rim, W, W + 0.05, block);
    const step = (n: number) => rim + 0.12 + n * 0.62, s = [0, 0.085, 0.165, 0.245], m = (a + b) / 2;
    const left = s.flatMap((u, i): [number, number][] => [...(i ? [[x(u), step(i - 1)] as [number, number]] : []), [x(u), step(i)]]);
    const right = [1, 0.875, 0.775, 0.68].flatMap((u, i): [number, number][] => [...(i ? [[x(u), step(i - 1)] as [number, number]] : []), [x(u), step(i)]]).reverse();
    f.gable([...left, [a, step(3) + 0.1], [m, step(3) + 1.15], [b, step(3) + 0.1], ...right], rim, W, 0.35, block, tarred);
  };

  const front = kit.fronts.find((f) => f.faces(101, 25));
  if (front) kit.square([front], 0.3);
  for (const f of kit.fronts) {
    if (f === front) street(f);
    else plainBack(f, kit, rim, side);
  }
}

export const treat438: Record<string, Design> = { "b-438-treat-ave": { floors: 2, build: rigging } };
