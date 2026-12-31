import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit, Paint } from "./oldFronts";
import { levels, metal, stone, tarred } from "./oldPaint";
import { plainBack } from "./plainBack";
import { steel } from "./workshop";

/**
 * 680 8th Street, 1956, the Sobel Design Building: two storeys of concrete under
 * rosy grey stucco. The city's Showplace Square survey (case 2010.0485U)
 * describes and shows it: an upper floor that hangs out over the pavement, with
 * one long band of dark aluminium windows; under it, from the left, a wide
 * glazed arch in grey, a shop window under a round canopy, an arched way to a
 * stair, and a second shop window under a green canopy; and past the end of the
 * overhang a gated arch below a shorter band. The arches have scored stones
 * round them. Guesses: the shades, the measures, how far the floor hangs out,
 * the right end beyond the photograph, and the other sides. The planting and
 * the lettering are left off.
 * https://sfplanning.s3.amazonaws.com/commissions/hpcpackets/2010.0485U.pdf
 */
const W = 0.14, OUT = 0.85;

/** A round canopy: a quarter of a ball of canvas. */
function dome(f: Front, u: number, w: number, foot: number, rise: number, v: number, reach: number, paint: Paint) {
  const across = 10, over = 4;
  const at = (i: number, j: number): [number, number, number] => {
    const a = (Math.PI * i) / across, b = (Math.PI * j) / over / 2, s = Math.sin(a);
    return [u - (Math.cos(a) * w) / 2, v + s * Math.sin(b) * reach, foot + s * Math.cos(b) * rise];
  };
  for (let i = 0; i < across; i++) for (let j = 0; j < over; j++) {
    const a = (Math.PI * (i + 0.5)) / across, side = -Math.cos(a), out = Math.sin(a) * Math.sin((Math.PI * (j + 0.5)) / over / 2);
    const turn = j ? f.kit.heading([f.dir[0] * side + f.n[0] * out, f.dir[1] * side + f.n[1] * out]) : 7;
    f.quad([at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j)], paint, turn, [[i, 0], [i + 1, 0], [i + 1, 1], [i, 1]]);
  }
}

function sobel(kit: Kit) {
  const stucco = stone(0xb59d92), low = stone(0xae9687), side = stone(0xa49188), joint = metal(0x7f736d), dark = metal(0x2b2524), grey = stone(0x83827e), black = metal(0x2a2628), green = metal(0x24453a), gate = metal(0x4a4746), soffit = metal(0x5f5650), sill = stone(0xb3a79f), gloom = metal(0x3b3431);
  const z = levels(kit, [0, 4.71, 9.42]), rim = kit.deck + 0.05, belly = z(4.71);

  /** An arch in a square frame of scored stones, standing `v` out. */
  const arch = (f: Front, h: Hole, edge: number, top: number, v: number, paint: Paint) => {
    const a = h.u - edge, b = h.u + h.w + edge, mid = h.u + h.w / 2, spring = h.hi - (h.arch ?? 0), out = v + 0.012;
    f.wall(-1.2, top, v, paint, [h], a, b);
    f.side(a, 0, v, -1.2, top, paint, -1);
    f.side(b, 0, v, -1.2, top, paint, 1);
    f.flat(a, b, 0, v, top, paint);
    for (let q = 0.75; q < spring; q += 0.75) for (const [p, r] of [[a, h.u], [h.u + h.w, b]]) f.rect(p, r, q, q + 0.04, out, joint);
    for (let i = 1; i < 8; i++) {
      // From the curve of the arch out to the frame.
      const t = (Math.PI * i) / 8, c = -Math.cos(t), s = Math.sin(t), rx = h.w / 2, rz = h.arch ?? 0;
      const far = Math.min((rx + edge) / Math.max(0.001, Math.abs(c)), (top - spring) / s), near = 1 / Math.hypot(c / rx, s / rz);
      if (far < near + 0.1) continue;
      const [nx, nz] = [s * 0.02, -c * 0.02], p = (r: number, k: number): [number, number] => [mid + c * r + k * nx, spring + s * r + k * nz];
      f.face([p(near, 1), p(far, 1), p(far, -1), p(near, -1)], out, joint);
    }
  };
  const ribbon = (f: Front, h: Hole, lights: number) => {
    steel(f, h, dark, { cols: lights, rows: 1, rails: [0.72], bars: Array.from({ length: Math.round(lights / 2) - 1 }, (_, i) => (i + 1) / Math.round(lights / 2)) });
  };

  const main = (f: Front) => {
    const x = (n: number) => n * f.span, a = -0.36, b = f.span + 0.36;
    // The ground floor, in the shade of the one above.
    const glass: Hole = { u: x(0.25), w: x(0.14), lo: 0.02, hi: z(3.75), arch: 2.1, back: 0.03 };
    const stair: Hole = { u: x(0.665), w: 2.2, lo: 0.02, hi: z(4), arch: 1.1, back: 0.03, fill: gloom };
    const shops = [[0.51, 1.55], [0.86, 1.25]].map(([u, lo]): Hole => ({ u: x(u), w: x(0.095), lo, hi: z(3.2), back: 0.03, sash: { cols: 2, rows: 1, shop: true } }));
    const frames = [[glass, 0.75], [stair, 0.6]] as const;
    f.wall(-1.2, belly, W, low, [...shops, ...frames.map(([h, e]): Hole => ({ u: h.u - e, w: h.w + 2 * e, lo: -1.2, hi: z(4.5), back: W }))], 0, f.span);
    arch(f, glass, 0.75, z(4.5), W + 0.05, grey);
    arch(f, stair, 0.6, z(4.5), W + 0.05, low);
    f.glaze({ ...glass, sash: { cols: 5, rows: 2, shop: true } });
    for (let i = 1; i < 5; i++) {
      const u = glass.u + (glass.w * i) / 5, t = (2 * i) / 5 - 1;
      f.block(u - 0.05, u + 0.05, 0.02, glass.hi - 2.1 + 2.1 * Math.sqrt(1 - t * t), 0.03, 0.1, dark);
    }
    f.block(glass.u, glass.u + glass.w, 2.2, 2.3, 0.03, 0.1, dark);
    // Steps climbing into the building.
    for (let i = 0; i < 6; i++) f.rect(stair.u, stair.u + stair.w, 0.02 + i * 0.17, 0.15 + i * 0.17, 0.05, side);
    shops.forEach((h, i) => {
      f.block(h.u - 0.1, h.u + h.w + 0.1, h.lo - 0.14, h.lo, W, W + 0.14, sill);
      f.block(h.u + h.w / 2 - 0.04, h.u + h.w / 2 + 0.04, h.lo, h.hi, 0.03, 0.1, dark);
      dome(f, h.u + h.w / 2, h.w + 0.3, z(3.1), z(4.5) - z(3.1), W, 1.2, i ? green : black);
    });
    // The floor above, and the shadow line under it.
    const band: Hole = { u: x(0.075), w: x(0.835), lo: z(6.1), hi: z(7.85), back: OUT - 0.16 };
    f.wall(belly, rim, OUT, stucco, [band], a, b);
    ribbon(f, band, 26);
    for (const [p, q, lo, hi] of [[band.u - 0.09, band.u + band.w + 0.09, band.hi, band.hi + 0.09], [band.u - 0.09, band.u + band.w + 0.09, band.lo - 0.09, band.lo], [band.u - 0.09, band.u, band.lo, band.hi], [band.u + band.w, band.u + band.w + 0.09, band.lo, band.hi]]) f.block(p, q, lo, hi, OUT, OUT + 0.06, dark);
    f.side(a, 0, OUT, belly, rim, stucco, -1);
    f.side(b, 0, OUT, belly, rim, stucco, 1);
    f.flat(a, b, 0, OUT, belly, soffit, false);
    f.block(a, b, belly, belly + 0.14, OUT, OUT + 0.05, soffit);
    for (const n of [0.2, 0.4, 0.6, 0.8]) {
      f.rect(x(n), x(n) + 0.03, band.hi + 0.09, rim, OUT + 0.012, joint);
      f.rect(x(n), x(n) + 0.03, belly + 0.14, band.lo - 0.09, OUT + 0.012, joint);
    }
    f.gable([[a, rim + 0.05], [b, rim + 0.05]], rim, OUT, OUT + 0.2, stucco, tarred);
  };

  const end = (f: Front) => {
    const way: Hole = { u: 2.1, w: 3, lo: 0.02, hi: z(4), arch: 1.5, back: 0.03 }, high: Hole = { u: 1.7, w: f.span - 3.4, lo: z(6.1), hi: z(7.85), back: 0.03 };
    const [, to] = f.ends(W);
    f.wall(-1.2, belly, W, low, [{ u: way.u - 0.6, w: way.w + 1.2, lo: -1.2, hi: z(4.4), back: W }], 0, to);
    arch(f, way, 0.6, z(4.4), W + 0.05, low);
    f.glaze({ ...way, sash: { cols: 3, rows: 3, shop: true } });
    for (let u = way.u + 0.12; u < way.u + way.w; u += 0.16) f.rect(u, u + 0.035, 0.1, 1.95, 0.08, gate);
    for (const q of [0.1, 1.9]) f.rect(way.u, way.u + way.w, q, q + 0.07, 0.09, gate);
    f.wall(belly, rim, W, stucco, [high], 0, to);
    ribbon(f, high, 8);
    f.rect(0, to, belly - 0.02, belly + 0.02, W + 0.012, joint);
    for (const u of [1.4, f.span - 1.4]) f.rect(u, u + 0.03, z(4.6), rim, W + 0.012, joint);
    f.parapet(W, kit.top, rim, 0.35, stucco, tarred);
  };

  const row = kit.fronts.filter((f) => f.faces(45, 12) && f.span > 5), front = row.find((f) => f.span > 30), last = row.find((f) => f.span > 9 && f.span < 12);
  if (front) kit.square([front], 0.3);
  if (last) kit.square([last], 0.3);
  for (const f of kit.fronts) {
    if (f === front) main(f);
    else if (f === last) end(f);
    else plainBack(f, kit, rim, side);
  }
}

export const eighth680: Record<string, Design> = { "b-680-8th-st": { floors: 2, build: sobel } };
