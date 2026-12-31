import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit } from "./oldFronts";
import { levels, metal, stone } from "./oldPaint";
import { plainBack } from "./plainBack";
import { shutter, steel } from "./workshop";

/**
 * The Yosemite Chemical works, 1040 Mariposa Street, 1946, on a three-cornered
 * lot. The survey record in the city's case file 2010.0485U describes and shows
 * it: at the west end two storeys of concrete one bay wide, blue, with a wide
 * vehicle door, a recessed door behind a grille and a band of aluminum windows
 * above; then one storey of concrete block, yellow, with three barred windows
 * and a door set unevenly. Both end in flush parapets. Guesses: the shades, the
 * measures, where the three windows and the door come, and the other two
 * sides. The map gives both parts one height, so bare block fills the space
 * over the low one.
 * https://sfplanning.s3.amazonaws.com/commissions/hpcpackets/2010.0485U.pdf
 */
const W = 0.18;

function works(kit: Kit) {
  const blue = stone(0x5b7a80), yellow = stone(0xab8d49), plain = stone(0x9b9482), side = stone(0x8f8c84), light = metal(0xc9ccca), white = metal(0xb9bcba), dark = metal(0x2b2d2e), groove = metal(0x8b8e8d), coping = metal(0x7f7d76);
  const z = levels(kit, [0, 4, 8]), rim = kit.deck + 0.05, end = 7.6;

  /** Upright bars, and the rails that hold them. */
  const grille = (f: Front, { u, w, lo, hi }: Hole) => {
    const bars = Math.round(w / 0.24);
    for (let k = 0; k <= bars; k++) f.block(u + (k / bars) * (w - 0.035), u + (k / bars) * (w - 0.035) + 0.035, lo, hi, W + 0.05, W + 0.085, dark);
    for (const h of [lo, (lo + hi) / 2, hi - 0.05]) f.block(u, u + w, h, h + 0.05, W, W + 0.08, dark);
  };
  const street = (f: Front) => {
    const s = f.span;
    const gate: Hole = { u: 0.75, w: 4.1, lo: 0.02, hi: z(2.75), back: 0.02 }, door: Hole = { u: 5.55, w: 1.15, lo: 0.02, hi: z(2.85), back: 0.02, fill: dark };
    f.wall(-1.2, z(4.1), W, blue, [gate, door], undefined, end);
    shutter(f, gate, white, groove);
    grille(f, door);
    const band: Hole = { u: 1.9, w: 3.9, lo: z(4.85), hi: z(6.55), back: 0.02 };
    f.wall(z(4.1), rim, W, blue, [band], undefined, end);
    steel(f, band, light, { cols: 4, rows: 2, bars: [0.25, 0.5, 0.75], rails: [0.5] });
    f.block(band.u - 0.12, band.u + band.w + 0.12, band.lo - 0.12, band.lo, W, W + 0.1, blue);

    const windows = [9.1, 15.4, 27.3].map((u): Hole => ({ u, w: 3.2, lo: z(1.15), hi: z(2.75), back: 0.02 }));
    const way: Hole = { u: 21.9, w: 1.2, lo: 0.02, hi: z(2.45), back: 0.02, fill: dark };
    f.wall(-1.2, z(3.75), W, yellow, [...windows, way], end);
    for (const h of windows) { steel(f, h, light, { cols: 3, rows: 1, bars: [1 / 3, 2 / 3] }); grille(f, h); }
    grille(f, way);
    f.block(end, s, z(3.75), z(3.87), W, W + 0.09, yellow);
    f.wall(z(3.75), rim, W, plain, [], end);
    // The two-storey part stands a little forward of the block beside it.
    f.block(end - 0.12, end, -1.2, rim, W, W + 0.1, blue);
    f.parapet(W, kit.top, rim, 0.3, plain, coping);
  };

  const front = kit.fronts.find((f) => f.faces(177, 20));
  if (front) kit.square([front], 0.3);
  for (const f of kit.fronts) {
    if (f === front) street(f);
    else plainBack(f, kit, rim, side);
  }
}

export const mariposa1040: Record<string, Design> = { "b-1040-mariposa-st": { floors: 2, build: works } };
