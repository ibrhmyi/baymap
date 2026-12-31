import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit, Paint } from "./oldFronts";
import { column, levels, metal, stone, tarred } from "./oldPaint";

/**
 * 999 Brannan Street, 1986, California Data Mart and later Dolby Laboratories:
 * three storeys on a steel frame, wrapped in glass block and rounded at the
 * corners. The city's Showplace Square survey (case 2010.0485U) says as much and
 * shows the corner of Brannan and 9th streets: two floors of glass block in a
 * fine pale grid, sailing over a dark recessed entrance on round black columns;
 * a few tall clear windows cut into the top floor on either street; more block
 * at the pavement; a thin dark rim. Guesses: the shades, the size of the grid,
 * how many clear windows there are, and the sides away from the corner.
 * https://sfplanning.s3.amazonaws.com/commissions/hpcpackets/2010.0485U.pdf
 */
const W = 0.3;

function block(kit: Kit) {
  const tones = [0x8fa39c, 0x99aca5, 0x879b95, 0x93a8a3].map(metal), deep = [0x6f827c, 0x788b85].map(metal), joint = metal(0xb9c5bf), dim = metal(0x95a49d), dark = metal(0x25292b), black = metal(0x17191a), frame = metal(0x4b5557), kerb = stone(0x8d8c86), soffit = metal(0x55605f);
  const z = levels(kit, [0, 4.3, 8.6, 12.95]), rim = kit.deck + 0.05, belt = z(4.3);

  /** Panels of glass block, each a shade off its neighbours, and the joints between. */
  const glazing = (f: Front, a: number, b: number, lo: number, hi: number, paints: Paint[], line: Paint, gaps: Hole[] = []) => {
    const n = Math.max(1, Math.round((b - a) / 1.25)), m = Math.max(1, Math.round((hi - lo) / 1.25)), w = (b - a) / n, h = (hi - lo) / m;
    const free = (u: number, q: number) => !gaps.some((g) => u > g.u && u < g.u + g.w && q > g.lo && q < g.hi);
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) if (free(a + (i + 0.5) * w, lo + (j + 0.5) * h)) f.rect(a + i * w, a + (i + 1) * w, lo + j * h, lo + (j + 1) * h, W, paints[Math.floor(kit.random() * paints.length)]);
    for (let i = 0; i <= 2 * n; i++) {
      const u = a + (i * w) / 2, thick = i % 2 ? 0.035 : 0.07;
      const cut = gaps.find((g) => u > g.u + 0.01 && u < g.u + g.w - 0.01), p = Math.max(a, u - thick / 2), q = Math.min(b, u + thick / 2);
      if (cut) { f.rect(p, q, lo, cut.lo, W + 0.014, line); f.rect(p, q, cut.hi, hi, W + 0.014, line); } else f.rect(p, q, lo, hi, W + 0.014, line);
    }
    for (let j = 0; j <= 2 * m; j++) {
      const q = lo + (j * h) / 2, thick = j % 2 ? 0.035 : 0.07;
      let from = a;
      for (const g of gaps) if (q > g.lo + 0.01 && q < g.hi - 0.01) { f.rect(from, g.u, q - thick / 2, q + thick / 2, W + 0.02, line); from = g.u + g.w; }
      f.rect(from, b, q - thick / 2, q + thick / 2, W + 0.02, line);
    }
  };

  // The rounded corner at 9th Street carries the entrance.
  const curve = kit.fronts.filter((f) => f.faces(266, 34) && f.span < 8);
  for (const f of kit.fronts) {
    const [a, b] = f.ends(W), entry = curve.includes(f), next = kit.fronts[(kit.fronts.indexOf(f) + 1) % kit.fronts.length], before = kit.fronts[(kit.fronts.indexOf(f) + kit.fronts.length - 1) % kit.fronts.length];
    const street = f.span > 40 && (f.faces(315, 15) || f.faces(225, 15));
    // The entrance runs a bay or two on into either street.
    const from = entry ? a : curve.includes(before) ? 7 : a, to = entry ? b : curve.includes(next) ? f.span - 7 : b;
    const n = Math.round((b - a) / 1.25), w = (b - a) / n, m = Math.max(1, Math.round((rim - belt) / 1.25)), h = (rim - belt) / m;
    const clear: Hole[] = street ? (f.span > 50 ? [0.12, 0.47, 0.76] : [0.3, 0.72]).map((t) => ({ u: a + Math.round(n * t) * w, w: 2 * w, lo: rim - 4 * h, hi: rim - h, back: 0.05 })) : [];
    glazing(f, a, b, belt, rim, tones, joint, clear);
    for (const c of clear) {
      f.side(c.u, 0.05, W, c.lo, c.hi, frame, 1);
      f.side(c.u + c.w, 0.05, W, c.lo, c.hi, frame, -1);
      f.flat(c.u, c.u + c.w, 0.05, W, c.lo, frame);
      f.glaze({ ...c, sash: { cols: 2, rows: 3 } });
    }
    if (to > from + 0.5 && !entry) {
      f.rect(from, to, -1.2, 0.7, W, kerb);
      glazing(f, from, to, 0.7, belt - 0.35, deep, dim);
      f.rect(from, to, belt - 0.35, belt, W, frame);
      if (from > a) f.side(from, 0, W, -1.2, belt, kerb, -1);
      if (to < b) f.side(to, 0, W, -1.2, belt, kerb, 1);
    }
    for (const [p, q] of entry ? [[a, b]] : [[a, from], [to, b]]) {
      if (q - p < 0.5) continue;
      f.rect(p, q, -1.2, 0.12, -0.2, kerb);
      f.glaze({ u: p, w: q - p, lo: 0.12, hi: belt - 0.35, back: -0.2, sash: { cols: Math.max(2, Math.round((q - p) / 1.5)), rows: 2, shop: true } });
      f.rect(p, q, belt - 0.35, belt, W, dark);
      f.flat(p, q, -0.2, W, belt - 0.35, soffit, false);
      const posts = Math.max(1, Math.round((q - p) / 3.4));
      for (let i = 0; i < posts; i++) column(f, p + ((i + 0.5) * (q - p)) / posts, 0.42, -1.2, belt - 0.35, W - 0.1, black, 0.42, 8);
    }
    f.band(belt - 0.06, belt + 0.06, W, W + 0.08, frame);
    f.band(rim - 0.1, rim + 0.05, W, W + 0.12, frame);
    f.parapet(W, kit.top, rim, 0.3, frame, tarred);
  }
}

export const brannan999: Record<string, Design> = { "b-999-brannan-st": { floors: 3, build: block } };
