import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit } from "./oldFronts";
import { levels, metal, stone, tarred } from "./oldPaint";

/**
 * 981 Mission Street, the right half of a pair with 973. The city's case file
 * 2015-013731CUA has both elevations to scale and a photograph of the front in
 * 2015: black stucco over a band of pale metal, tall glass between columns of
 * green-black marble; on Minna Street painted wall in two shallow panels, with
 * a mezzanine row of small-paned steel sash. The surveyed roof is higher than
 * the drawn one, so the parts stand in proportion. Guesses: the shades of the
 * back, the veins, the walls to the neighbours, and any repaint since.
 * https://sfplanning.s3.amazonaws.com/commissions/cpcpackets/2015-013731CUA.pdf
 */
const W = 0.3;

function mission(kit: Kit) {
  const black = stone(0x2b2b2d), band = metal(0xcdbfa6), marble = metal(0x1c2722), vein = metal(0x46534c), frame = metal(0xa8a69c), frost = metal(0x8fa39e), dark = metal(0x26282a);
  const rear = stone(0xb3aea2), panel = stone(0xa39e92), plain = stone(0x8c877d), door = metal(0x5a605f);
  const rim = kit.deck + 0.5, z = levels(kit, [0, 4.1, 8]);
  // Faint threads that wander up the stone, now and then one across.
  const veins = (f: Front, a: number, b: number, lo: number, hi: number, v: number) => {
    const at = (t: number) => a + 0.04 + Math.max(0, Math.min(1, t)) * (b - a - 0.12);
    for (const start of [0.25, 0.7]) {
      let h = lo, t = start;
      while (h < hi - 0.05) {
        const next = Math.min(hi, h + 0.18 + kit.random() * 0.4), to = t + (kit.random() - 0.5) * 0.5 + (start - t) * 0.3, thin = 0.012 + kit.random() * 0.02;
        f.face([[at(t), h], [at(t) + thin, h], [at(to) + thin, next], [at(to), next]], v, vein);
        [h, t] = [next, to];
      }
    }
  };
  for (const f of kit.fronts) {
    if (f.span > 30) {
      f.wall(-1.2, rim, 0.1, plain);
      f.parapet(0.1, kit.top, rim, 0.3, plain, tarred);
      continue;
    }
    const s = f.span;
    if (f.faces(315, 20)) {
      // Mission Street, from the shared column on the left.
      const head = z(3.55), at = (t: number) => t * s;
      f.wall(head, rim, W, black);
      f.wall(-1.2, head, W, black, [
        { u: at(0.05), w: at(0.435), lo: 0.2, hi: head - 0.1, back: 0.06 },
        { u: at(0.54), w: at(0.44), lo: 0, hi: head - 0.1, back: 0.06 },
      ]);
      const mid = 1.65, light = at(0.435) / 3;
      f.glaze({ u: at(0.05), w: at(0.435), lo: mid, hi: head - 0.1, back: 0.07, sash: { cols: 3, rows: 1, shop: true } });
      f.rect(at(0.05), at(0.485), 0.2, mid, 0.09, frost);
      f.block(at(0.05), at(0.485), mid - 0.04, mid + 0.04, 0.07, 0.16, frame);
      for (let k = 0; k <= 3; k++) f.block(at(0.05) + Math.max(0, k * light - 0.035), at(0.05) + Math.min(3 * light, k * light + 0.035), 0.2, head - 0.1, 0.07, 0.16, frame);
      f.block(at(0.05), at(0.485), 0.1, 0.2, 0.06, W + 0.06, band);
      f.glaze({ u: at(0.54), w: at(0.44), lo: 0, hi: head - 0.1, back: 0.07, sash: { cols: 6, rows: 1, shop: true } });
      for (const t of [0.54, 0.613, 0.675, 0.843, 0.91, 0.975]) f.block(at(t), at(t) + 0.07, 0, head - 0.1, 0.07, 0.16, frame);
      f.block(at(0.675), at(0.843), 2.55, 2.65, 0.07, 0.17, frame);
      // The door stood behind a folding gate.
      if (!kit.bare) for (let k = 0; k <= 14; k++) f.block(at(0.683) + k * at(0.0112), at(0.683) + k * at(0.0112) + 0.03, 0.05, 2.5, 0.09, 0.13, dark);
      for (const [a, b] of [[f.ends(W + 0.1)[0], at(0.045)], [at(0.49), at(0.535)]]) {
        f.block(a, b, -1.2, head, W, W + 0.1, marble);
        veins(f, a, b, 0.1, head - 0.4, W + 0.12);
      }
      f.band(head, head + 0.4, W, W + 0.16, band);
      for (const t of [0.3, 0.72]) f.block(at(t), at(t) + 0.14, head + 0.55, head + 0.72, W, W + 0.3, dark);
    } else {
      // Minna Street.
      const up = (feet: number) => (feet * (rim - 0.1)) / 27, at = (x: number) => ((x - 1156) / 389) * s;
      const high: Hole[] = [[1193, 1345], [1365, 1441]].map(([a, b]) => ({ u: at(a), w: at(b) - at(a), lo: up(15.4), hi: up(19.9), back: 0.05, sash: { cols: a < 1300 ? 16 : 8, rows: 4, group: 4 } }));
      f.wall(up(13.5), up(20), 0.14, panel, high);
      f.wall(-1.2, up(13.5), 0.14, panel, [
        { u: at(1167), w: at(1194) - at(1167), lo: 0, hi: up(7.5), back: 0.04, fill: door },
        { u: at(1257), w: at(1306) - at(1257), lo: up(4.1), hi: up(10.1), back: 0.05, sash: { cols: 2, rows: 2 } },
        { u: at(1318), w: at(1335) - at(1318), lo: up(7.2), hi: up(12), back: 0.05, sash: { cols: 2, rows: 3 } },
        { u: at(1416), w: at(1434) - at(1416), lo: up(7.2), hi: up(12), back: 0.05, sash: { cols: 2, rows: 3 } },
      ]);
      for (const h of high) f.block(h.u, h.u + h.w, h.lo - 0.14, h.lo, 0.05, 0.3, rear);
      f.block(at(1254), at(1309), up(4.1) - 0.2, up(4.1), 0.05, 0.3, rear);
      f.wall(up(20), rim, W, rear);
      f.flat(0, s, 0.14, W, up(20), rear, false);
      const [a, b] = f.ends(W);
      for (const [p, q] of [[a, at(1166)], [at(1345), at(1365)], [at(1534), b]]) f.block(p, q, -1.2, up(20), 0.1, W, rear);
      f.band(rim - 0.22, rim, W, W + 0.08, panel);
    }
    f.parapet(W, kit.top, rim, 0.35, f.faces(315, 20) ? black : rear, tarred);
  }
}

export const missionDesign: Record<string, Design> = { "b-981-mission-st": { floors: 2, build: mission } };
