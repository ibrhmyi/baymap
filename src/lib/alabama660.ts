import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit } from "./oldFronts";
import { archivolt, levels, metal, stone, tarred } from "./oldPaint";
import { plainBack } from "./plainBack";
import { doors, folds, shutter, spaced, steel } from "./workshop";

/**
 * 612 to 680 Alabama Street, the Pelton Water Wheel Company's shop of 1914 and
 * its later additions. The city's Showplace Square survey (case 2010.0485U)
 * describes the whole block front and shows it from five sides: green corrugated
 * iron under a gable on Harrison and 19th streets, with a band of ribbed plastic
 * panels under the eaves; at the corner of 19th and Alabama a newer part with
 * steel windows, beige with a gable of its own, then olive blocks standing
 * higher and beige links between them; next the older green works again, with
 * bands of windows upstairs, and at the north end a plain wall with a round
 * window and a green awning over the door. The map gives all of it one height,
 * so the lower green parts are drawn in proportion to that. Guesses: the
 * shades, the measures, what stands behind the street trees, where the west
 * doors are, and the north side.
 * https://sfplanning.s3.amazonaws.com/commissions/hpcpackets/2010.0485U.pdf
 */
const W = 0.34;

function pelton(kit: Kit) {
  const green = metal(0x7f9f8f), fold = metal(0x6c8a7c), eave = metal(0x3f564d), beige = stone(0xb0a997), crease = stone(0xa39c8a), olive = stone(0x7a7866), kerb = stone(0xb9b8b1), plastic = metal(0xa7a9a2), rib = metal(0x85877f), sash = metal(0xc9ccc8), dark = metal(0x2f3a36), door = metal(0x3d5a50), awning = metal(0x24483b);
  const z = levels(kit, [0, 4, 7.6, 11.2, 14.79]), rim = kit.deck + 0.05;

  const iron = (f: Front, a: number, b: number, holes: Hole[], low = holes) => {
    f.wall(-1.2, z(6), W, green, [...new Set([...holes, ...low])].filter((h) => h.lo < z(6)), a, b);
    f.wall(z(6), rim, W, green, holes.filter((h) => h.lo >= z(6)), a, b);
    folds(f, a, b, 0.55, rim, W + 0.012, 0.6, fold, [...holes, ...low]);
    f.block(a, b, -1.2, 0.55, W, W + 0.06, kerb);
    f.block(a, b, z(6) - 0.05, z(6) + 0.05, W, W + 0.04, fold);
  };
  /** Ribbed plastic in place of glass, in a thin frame. */
  const panel = (f: Front, h: Hole) => {
    f.rect(h.u, h.u + h.w, h.lo, h.hi, 0.12, plastic);
    for (let q = h.u + 0.18; q < h.u + h.w - 0.05; q += 0.36) f.rect(q, q + 0.12, h.lo, h.hi, 0.135, rib);
  };
  const plate = (f: Front, h: Hole, paint = dark) => f.rect(h.u, h.u + h.w, h.lo, h.hi, 0.1, paint);
  const lights = (f: Front, h: Hole) => steel(f, { ...h, back: 0.12 }, sash, { cols: Math.max(2, Math.round(h.w / 0.85)), rows: h.hi - h.lo > 3 ? 6 : 4, bars: h.w > 3 ? [1 / 3, 2 / 3] : h.w > 1.9 ? [0.5] : [], rails: [0.5] });
  const rows = [[4.7, 6.9], [8.3, 10.5], [11.6, 13.8]].map(([lo, hi]) => [z(lo), z(hi)]);

  /** The newer part: smooth walls, one row of windows to a floor. */
  const newer = (f: Front, a: number, b: number, paint: typeof beige, columns: [number, number][], floors: number[], foot: Hole[] = []) => {
    const holes = columns.flatMap(([u, w]) => floors.map((k): Hole => ({ u, w, lo: rows[k][0], hi: rows[k][1] + (k === 2 && paint === olive ? 0.9 : 0), back: 0.12 })));
    f.wall(-1.2, z(4), W, paint, foot, a, b);
    [z(4), z(7.6), z(11.05)].forEach((lo, k, all) => f.wall(lo, all[k + 1] ?? rim, W, paint, holes.filter((h) => h.lo === rows[k][0]), a, b));
    for (const h of holes) lights(f, h);
    if (paint === beige) for (const q of [z(4), z(7.6)]) f.rect(a, b, q, q + 0.05, W + 0.012, crease);
    f.block(a, b, -1.2, 0.5, W, W + 0.05, kerb);
  };

  const end = (f: Front) => {
    // 19th Street: the green gable of the old shop, and the beige one beside it.
    const cut = f.span * 0.46, m = cut / 2, n = f.span - cut;
    const band = spaced(0.5, cut - 0.5, 6, 2.3, z(9), z(11.6), 0.12), low: Hole[] = [[1, 2], [3.4, 2.4], [9.6, 2.6]].map(([u, w]) => ({ u, w, lo: 2.6, hi: 3.7, back: 0.12 })), way: Hole = { u: cut - 4, w: 3.2, lo: 0.02, hi: 2.9, back: 0.05 };
    iron(f, f.ends(W)[0], cut, band, [...low, way]);
    for (const h of band) panel(f, h);
    for (const h of low) steel(f, { ...h, back: 0.12 }, eave, { cols: 2, rows: 1, bars: [0.5] });
    plate(f, way, door);
    f.gable([[0, rim + 0.1], [m, rim + 3], [cut, rim + 0.1]], rim, W, 0.3, green, eave);
    f.rect(m - 0.75, m + 0.75, rim + 0.5, rim + 1.7, W + 0.03, eave);
    f.rect(m - 0.65, m + 0.65, rim + 0.6, rim + 1.6, W + 0.045, plastic);
    const foot: Hole[] = [{ u: cut + n * 0.17, w: 1.9, lo: 0.02, hi: 2.6, back: 0.06 }, { u: cut + n * 0.33, w: 1.3, lo: 1.2, hi: 2.6, back: 0.12 }, { u: cut + n * 0.52, w: 1.4, lo: 1.2, hi: 2.6, back: 0.12 }, { u: f.span - 5.2, w: 3.4, lo: 0.02, hi: 3.3, back: 0.06 }];
    newer(f, cut, f.ends(W)[1], beige, [[cut + n * 0.13, 2.1], [cut + n * 0.31, 4.6], [cut + n * 0.6, 2.1]], [0, 1, 2], foot);
    plate(f, foot[0]);
    for (const h of foot.slice(1, 3)) { plate(f, h, crease); for (let q = h.lo + 0.15; q < h.hi; q += 0.2) f.rect(h.u, h.u + h.w, q, q + 0.05, 0.12, olive); }
    plate(f, foot[3], door);
    f.block(foot[3].u + 1.66, foot[3].u + 1.74, 0.02, 3.3, 0.06, 0.16, awning);
    const p = cut + n * 0.47;
    f.gable([[cut, rim + 0.1], [p, rim + 2.6], [f.span - n * 0.2, rim + 1.9], [f.span, rim + 1.4]], rim, W, 0.3, beige, tarred);
    f.block(cut - 0.12, cut + 0.12, -1.2, rim + 0.1, W, W + 0.16, crease);
  };
  /** The corner return of the beige part, ahead of the rest of the street front. */
  const corner = (f: Front) => {
    const [a, b] = f.ends(W);
    newer(f, a, b, beige, [[f.span * 0.3, 4.4]], [0, 1]);
    f.gable([[0, rim + 1.4], [f.span, rim + 0.3]], rim, W, 0.3, beige, tarred);
  };
  const alabama = (f: Front) => {
    const olives = [0, 23], block = 15.5, link = 7.5, old = 46, north = 74.6;
    for (const u of olives) {
      const gate: Hole = { u: u + 1.2, w: 3.4, lo: 0.02, hi: 3.2, back: 0.05 }, side: Hole[] = [[6.2, 1.1], [8.4, 1.6], [11.6, 2.2]].map(([q, w], i) => ({ u: u + q, w, lo: i ? 1.1 : 0.02, hi: 2.7, back: 0.06 }));
      newer(f, u, u + block, olive, [0, 1, 2].map((k) => [u + 1.3 + k * 4.75, 3.4]), [0, 1, 2], [gate, ...side]);
      shutter(f, gate, dark, eave);
      side.forEach((h, i) => (i ? steel(f, { ...h, back: 0.12 }, sash, { cols: 2, rows: 2 }) : plate(f, h)));
      f.gable([[u, rim + 1.5], [u + block, rim + 1.5]], rim, W, 0.35, olive, tarred);
      newer(f, u + block, u + block + link, beige, [[u + block + 1.5, 4.5]], [0, 1, 2]);
      f.gable([[u + block, rim + 0.2], [u + block + link, rim + 0.2]], rim, W, 0.3, beige, tarred);
    }
    // The old works: two long bands upstairs, and one between the two doors.
    const high: Hole[] = [[1.2, 2.4], [4.8, 9.6], [16.2, 11]].map(([u, w]) => ({ u: old + u, w, lo: z(10.2), hi: z(13), back: 0.12 }));
    const second: Hole[] = [[1.2, 2.4], [4.8, 9.6], [16.2, 11]].map(([u, w]) => ({ u: old + u, w, lo: z(6.4), hi: z(8.3), back: 0.12 }));
    const ground: Hole[] = [{ u: old + 5.2, w: 7.6, lo: 1.1, hi: 3, back: 0.12 }], ways: Hole[] = [1.6, 14].map((u) => ({ u: old + u, w: 2, lo: 0.02, hi: 2.9, back: 0.05 }));
    const slit: Hole = { u: north + 15.6, w: 1.6, lo: z(7), hi: z(9), back: 0.12 }, pair: Hole = { u: north + 18.6, w: 3.3, lo: z(7), hi: z(9.8), back: 0.12 }, home: Hole = { u: north + 18, w: 2.2, lo: 0.02, hi: 2.9, back: 0.05 };
    f.wall(-1.2, z(6), W, green, [...ground, ...ways, home], old);
    f.wall(z(6), z(9.9), W, green, [...second, slit, pair].map((h) => ({ ...h })), old);
    f.wall(z(9.9), rim, W, green, high, old);
    folds(f, old, f.span, 0.55, rim, W + 0.012, 0.6, fold, [...high, ...second, ...ground, ...ways, slit, pair, home]);
    f.block(old, f.span, -1.2, 0.55, W, W + 0.06, kerb);
    for (const h of [...high, ...second, ...ground]) steel(f, h, sash, { cols: Math.round(h.w / 0.95), rows: 2, bars: h.w > 5 ? [0.25, 0.5, 0.75] : [0.5], rails: [0.5] });
    for (const h of [slit, pair]) steel(f, h, eave, { cols: 2, rows: 2, bars: [0.5], rails: [0.5] });
    for (const h of [...ways, home]) { doors(f, h.u, h.w, 2.4, 0.05, eave); plate(f, { ...h, lo: 2.52 }); }
    // The door numbered 612, its awning, and the round window.
    f.awning(home.u - 1.6, home.u + 3.8, 4.7, 3.3, W, 1.5, awning);
    const u = north + 12.4, h = z(11.4), ring = (r: number) => Array.from({ length: 16 }, (_, i): [number, number] => [u + r * Math.cos((i * Math.PI) / 8), h + r * Math.sin((i * Math.PI) / 8)]);
    f.face(ring(0.95), W + 0.03, sash);
    archivolt(f, u, h, 0.85, 1.12, W, 0.1, eave, Math.PI, 16);
    f.gable([[old, rim + 0.1], [north, rim + 0.1]], rim, W, 0.3, green, eave);
    f.gable([[north, rim - 0.02], [f.span, rim - 0.02]], rim - 0.1, W + 0.02, 0.3, green, eave);
    f.block(north - 0.1, north + 0.1, 0, rim, W, W + 0.12, fold);
  };
  const harrison = (f: Front) => {
    const n = 16, [a, b] = f.ends(W), pitch = f.span / n;
    const band = Array.from({ length: n }, (_, k) => k).filter((k) => k > 1).map((k): Hole => ({ u: (k + 0.5) * pitch - 2.7, w: 5.4, lo: z(9), hi: z(11.6), back: 0.12 }));
    const dock: Hole = { u: 4, w: 4.6, lo: 0.02, hi: 4, back: 0.05 }, bay: Hole = { u: f.span * 0.46, w: 7.5, lo: 0.02, hi: 4.3, back: 0.05 }, ways = [9.6, f.span * 0.74, f.span * 0.9].map((u): Hole => ({ u, w: 1.3, lo: 0.02, hi: 2.5, back: 0.05 }));
    iron(f, a, b, band, [dock, bay, ...ways]);
    for (const h of band) panel(f, h);
    shutter(f, dock, plastic, rib);
    for (const h of ways) plate(f, h, door);
    plate(f, bay);
    f.parapet(W, kit.top, rim, 0.3, green, eave);
  };

  const south = kit.fronts.find((f) => f.faces(176, 20) && f.span > 20), west = kit.fronts.find((f) => f.faces(266, 20) && f.span > 60);
  const long = kit.fronts.find((f) => f.faces(86, 20) && f.span > 60), short = kit.fronts.find((f) => f.faces(85, 20) && f.span > 5 && f.span < 20);
  kit.square([south, west, long, short].filter((f) => !!f), 0.35);
  for (const f of kit.fronts) {
    if (f === south) end(f);
    else if (f === west) harrison(f);
    else if (f === long) alabama(f);
    else if (f === short) corner(f);
    else if (f.span < 1) f.wall(-1.2, rim, W, beige);
    else plainBack(f, kit, rim, green);
  }
}

export const alabama660: Record<string, Design> = { "b-660-alabama-st": { floors: 4, build: pelton } };
