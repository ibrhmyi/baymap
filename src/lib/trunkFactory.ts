import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit } from "./oldFronts";
import { levels, letters, metal, stone, tarred, teeth } from "./oldPaint";

/**
 * 3180 18th Street, the Pioneer Building: C. A. Malm & Co.'s trunk factory,
 * Thomas J. Welsh, 1902, on the National Register (86003727). Documented: two
 * wooden buildings side by side along 18th Street, alike, three storeys, with
 * the Italianate trim of the houses round them in wood, a shop at the corner,
 * and joined into one in 1986; as OpenAI's first office a reporter found it
 * clad in drab gray boards, with tinted windows and the name in faded red
 * paint round the corner. Guesses: how many windows there are and their sizes,
 * the brackets, the shades, the door, set where the
 * survey shows a recess, and where the letters stand on the wall.
 * https://en.wikipedia.org/wiki/Pioneer_Building_(San_Francisco)
 * https://theclio.com/entry/188665
 * https://www.technologyreview.com/2020/02/17/844721/ai-openai-moonshot-elon-musk-sam-altman-greg-brockman-messy-secretive-reality/
 */
const W = 0.24;

function factory(kit: Kit) {
  const boards = stone(0x8f908c), seam = stone(0x777874), trim = stone(0xa7a7a1), shadow = stone(0x696a67), red = stone(0x8f4538), dark = metal(0x24282a), door = metal(0x2e3233);
  const z = levels(kit, [0, 4.55, 8.75, 13]), rim = kit.deck + 0.35, top = rim - 1.25;

  /** A sash window in its frame, with a hood on two small brackets. */
  const dress = (f: Front, { u, w, lo, hi, sash }: Hole, hood: boolean) => {
    f.block(u - 0.16, u, lo, hi, W, W + 0.07, trim);
    f.block(u + w, u + w + 0.16, lo, hi, W, W + 0.07, trim);
    f.block(u - 0.22, u + w + 0.22, lo - 0.14, lo, W, W + 0.16, trim);
    f.block(u - 0.16, u + w + 0.16, hi, hi + 0.2, W, W + 0.08, trim);
    if (hood) {
      f.block(u - 0.28, u + w + 0.28, hi + 0.2, hi + 0.33, W, W + 0.28, trim);
      for (const x of [u - 0.16, u + w + 0.03]) f.block(x, x + 0.13, hi - 0.06, hi + 0.2, W + 0.08, W + 0.2, trim);
    }
    if (!kit.bare) {
      if (!sash?.shop) f.block(u, u + w, (lo + hi) / 2 - 0.035, (lo + hi) / 2 + 0.035, 0.05, 0.12, dark);
      for (const x of [u, u + w - 0.06]) f.block(x, x + 0.06, lo, hi, 0.05, 0.1, dark);
    }
  };
  const boarded = (f: Front, from: number, to: number, holes: Hole[]) => {
    const [a, b] = f.ends(W + 0.012);
    for (let h = from + 0.26; h < to - 0.05; h += 0.26) {
      // Each seam stops at the windows it meets.
      let x = a;
      for (const o of [...holes].sort((p, q) => p.u - q.u)) {
        if (h < o.lo - 0.16 || h > o.hi + 0.34) continue;
        f.rect(x, o.u - 0.18, h, h + 0.03, W + 0.012, seam);
        x = o.u + o.w + 0.18;
      }
      f.rect(x, b, h, h + 0.03, W + 0.012, seam);
    }
  };

  const street = (f: Front, bays: number, ground: (k: number, mid: number) => Hole | null) => {
    const step = f.span / bays, mids = Array.from({ length: bays }, (_, k) => (k + 0.5) * step);
    const low = mids.map((m, k) => ground(k, m)).filter((h): h is Hole => !!h);
    f.wall(-1.2, z(4.55), W, boards, low);
    boarded(f, 0.7, z(4.1), low.map((o) => ({ ...o, hi: o.hi + 0.1 })));
    f.band(-1.2, 0.7, 0, W + 0.08, shadow);
    for (const o of low) if (!o.fill) dress(f, o, false);
    [z(4.55), z(8.75)].forEach((floor, i) => {
      const holes = mids.map((m): Hole => ({ u: m - 0.56, w: 1.12, lo: z(i ? 9.55 : 5.3), hi: z(i ? 11.75 : 7.35), back: 0.05, sash: { cols: 1, rows: 2 } }));
      f.wall(floor, i ? rim : z(8.75), W, boards, holes);
      boarded(f, floor + 0.2, i ? top - 0.1 : z(8.75) - 0.25, holes);
      for (const o of holes) dress(f, o, true);
    });
    f.band(z(4.55) - 0.36, z(4.55) - 0.1, W, W + 0.12, trim);
    f.band(z(4.55) - 0.1, z(4.55) + 0.06, W, W + 0.34, trim);
    f.band(z(8.75) - 0.12, z(8.75) + 0.1, W, W + 0.16, trim);
    // The cornice: a plain frieze, paired brackets, a deep crown.
    f.band(top, top + 0.12, W, W + 0.12, trim);
    f.band(top + 0.12, top + 0.72, W, W + 0.05, boards);
    for (let k = 0; k <= bays; k++) for (const d of [-0.24, 0.1]) {
      const u = Math.min(f.span - 0.16, Math.max(0.02, k * step + d));
      f.block(u, u + 0.14, top + 0.12, top + 0.72, W + 0.05, W + 0.42, trim);
      f.block(u, u + 0.14, top - 0.1, top + 0.12, W + 0.05, W + 0.22, trim);
    }
    teeth(f, 0.1, f.span - 0.1, 0.32, 0.14, top + 0.56, top + 0.72, W + 0.05, W + 0.18, trim);
    f.band(top + 0.72, top + 0.9, W, W + 0.62, trim);
    f.band(top + 0.9, rim, W, W + 0.76, trim);
  };
  const plain = (f: Front) => {
    const bays = Math.max(1, Math.round(f.span / 3.4)), step = f.span / bays;
    const rows = f.span < 5 ? [] : [[1.3, 3.3], [5.3, 7.35], [9.55, 11.75]];
    [0, 4.55, 8.75].forEach((floor, i) => {
      const lo = i ? z(floor) : -1.2, hi = i === 2 ? rim : z([4.55, 8.75][i]);
      const holes = rows.length ? Array.from({ length: bays }, (_, k): Hole => ({ u: (k + 0.5) * step - 0.56, w: 1.12, lo: z(rows[i][0]), hi: z(rows[i][1]), back: 0.05, sash: { cols: 1, rows: 2 } })) : [];
      f.wall(lo, hi, W, boards, holes);
      boarded(f, lo, hi - 0.2, holes);
      for (const o of holes) dress(f, o, false);
    });
    f.band(rim - 0.2, rim, W, W + 0.16, trim);
  };

  const size = 0.72, word = (f: Front, text: string, at: number) => letters(f, text, at, z(8.75) - 0.94, size, W + 0.045, red, !kit.bare);
  for (const f of kit.fronts) {
    if (f.faces(266, 15) && f.span > 30) {
      // Folsom Street, the shop at its southern end.
      street(f, 15, (k, m) => (k > 12 ? { u: m - 1, w: 2, lo: 0.75, hi: 3.55, back: 0.05, sash: { cols: 1, rows: 1, shop: true } } : { u: m - 0.62, w: 1.24, lo: 1.15, hi: 3.55, back: 0.05, sash: { cols: 1, rows: 2 } }));
      const long = letters(f, "PIONEER", 0, 0, size, 0, red, false);
      word(f, "PIONEER", f.span - long - 0.5);
    } else if (f.faces(176, 15) && f.span > 15) {
      const corner = f.span > 21, bays = corner ? 9 : 7;
      street(f, bays, (k, m) => {
        if (corner && k < 2) return { u: m - 1, w: 2, lo: 0.75, hi: 3.55, back: 0.05, sash: { cols: 1, rows: 1, shop: true } };
        if (!corner && k === 0) return { u: m - 0.95, w: 1.9, lo: 0.02, hi: 3.55, back: 0.05, fill: door };
        return { u: m - 0.62, w: 1.24, lo: 1.15, hi: 3.55, back: 0.05, sash: { cols: 1, rows: 2 } };
      });
      if (corner) word(f, "BUILDING", 0.5);
      else {
        // The door of the offices, under a flat hood.
        const m = f.span / bays / 2;
        for (const [a, b] of [[m - 0.8, m - 0.08], [m + 0.08, m + 0.8]]) f.glaze({ u: a, w: b - a, lo: 0.3, hi: 2.5, back: 0.07, sash: { cols: 1, rows: 1, shop: true } });
        f.glaze({ u: m - 0.8, w: 1.6, lo: 2.7, hi: 3.45, back: 0.07, sash: { cols: 2, rows: 1, shop: true } });
        for (const u of [m - 1.2, m + 0.95]) f.block(u, u + 0.25, 0, 3.6, W, W + 0.14, trim);
        f.block(m - 1.3, m + 1.3, 3.6, 3.82, W, W + 0.8, trim);
      }
      // The survey notches the wall where the two buildings meet; close it.
      if (!corner) f.flat(-0.8, 4.4, -5.5, W, kit.deck + 0.02, tarred);
    } else plain(f);
    f.parapet(W, kit.top, rim, 0.3, boards, tarred);
  }
}

export const trunkDesign: Record<string, Design> = { "b-3180-18th-st": { floors: 3, build: factory } };
