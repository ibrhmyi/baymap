import type { Design } from "./oldDesigns";
import type { Hole, Kit, Paint } from "./oldFronts";
import { brick, levels, metal, stone, tarred } from "./oldPaint";

/**
 * 100 Hooper Street, Pfau Long Architecture with Forge, 2018: four storeys of
 * offices over workshops. Known from the architects' and developer's accounts:
 * post-tensioned concrete, a ground floor of double height with roll-up doors
 * onto the alley, wall panels set in a random order, narrow upright windows
 * between dark panels of slightly different tones, brick at the foot, some
 * weathering steel. Guesses: the widths of panels and doors, which panels are
 * the rusty ones, and the shades. The alley and its bridges: hooperAlley.ts.
 * https://perkinswill.com/project/100-hooper/
 * https://archello.com/project/100150-hooper
 * https://www.flickr.com/photos/dalecruse/54882482398/
 */
function hooper(kit: Kit) {
  const clay = brick(0x7d5444), frame = metal(0x2b2e31), slab = stone(0x8f8c86), door = metal(0x565d61);
  const tones: Paint[] = [0x3d4246, 0x474c50, 0x33383c, 0x52575a, 0x3d4246, 0x7a4a33].map(metal);
  const W = 0.45, z = levels(kit, [0, 5.2, 8.8, 12.4, 16]), rim = kit.deck + 0.5;
  for (const f of kit.fronts) {
    const [left, right] = f.ends(W), alley = f.faces(315), wide = right - left;
    // The workshops: broad openings between brick piers.
    const bays = Math.round(wide / 7.4), bay = wide / bays, holes: Hole[] = [];
    for (let i = 0; i < bays; i++) {
      const u = left + i * bay + 0.65, w = bay - 1.3, roll = alley && i % 3 !== 1;
      holes.push(roll
        ? { u, w, lo: 0, hi: z(4.35), back: 0.06, fill: door }
        : { u, w, lo: 0.12, hi: z(4.35), back: 0.06, sash: { cols: 4, rows: 3, shop: true } });
    }
    f.wall(-1.3, z(5), W, clay, holes);
    for (const { u, w, hi, fill } of holes) {
      f.block(u - 0.08, u + w + 0.08, hi, hi + 0.22, W, W + 0.12, frame);
      // The slats of a rolled steel door, and a strip of glass in it.
      if (fill) {
        for (let k = 1; k < 11; k++) f.rect(u, u + w, (hi * k) / 11 - 0.025, (hi * k) / 11 + 0.025, 0.09, frame);
        if (!kit.bare) f.glaze({ u: u + 0.2, w: w - 0.4, lo: hi * 0.56, hi: hi * 0.7, back: 0.11, sash: { cols: 6, rows: 1, shop: true } });
      }
    }
    f.band(z(5), z(5.35), 0, W + 0.1, slab);

    // Three storeys of panels and windows, no two in the same order.
    const count = Math.round(wide / 1.25), step = wide / count;
    for (let storey = 0; storey < 3; storey++) {
      const lo = storey ? z(5.2 + storey * 3.6) : z(5.35), hi = z(8.8 + storey * 3.6), openings: Hole[] = [], panels: [number, number, Paint][] = [];
      let run = 0;
      for (let i = 0; i < count; i++) {
        const u = left + i * step, end = i === 0 || i === count - 1;
        // Never more than two windows or three panels in a row.
        const glass = !end && (run <= -3 || (run < 2 && kit.random() > 0.46));
        run = glass ? Math.max(1, run + 1) : Math.min(-1, run - 1);
        if (glass) openings.push({ u: u + 0.09, w: step - 0.18, lo: lo + 0.42, hi: hi - 0.34, back: W - 0.32, sash: { cols: 1, rows: storey === 1 ? 2 : 3 } });
        else panels.push([u + 0.02, u + step - 0.02, tones[Math.floor(kit.random() * tones.length)]]);
      }
      f.wall(lo, hi, W, frame, openings);
      for (const [a, b, tone] of panels) f.block(a, b, lo + 0.05, hi - 0.05, W, W + 0.07, tone);
      f.block(left, right, hi - 0.05, hi + 0.05, W, W + 0.1, frame);
    }
    f.wall(z(16), rim, W, frame);
    f.band(rim - 0.3, rim, W, W + 0.12, tones[2]);
    f.parapet(W, kit.top, rim, 0.4, frame, tarred);
  }
}

export const studios: Record<string, Design> = { "b-100-hooper-st": { floors: 4, build: hooper } };
