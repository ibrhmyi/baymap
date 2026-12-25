import type { Point } from "./catalog";
import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit, Paint } from "./oldFronts";
import { archivolt, metal, stone, tarred } from "./oldPaint";

/**
 * 375 Alabama Street, about 1925. The city's case file 2012.0128B gives plans
 * and a photograph from Alabama and 17th: white concrete piers, steel sash,
 * a medallion over every bay, teal awnings on 17th and a tower over the
 * Alabama Street door, white at its corners and tan between them. Nine bays by
 * ten; the fourth storey covers the north half and two bays along Alabama, the
 * rest is roof. The map has one height for the whole building, so there the top
 * storey is drawn back behind the third one's parapet instead. Guesses: the
 * shades, sizes read off the photograph by eye, and the Florida Street and
 * north walls, which it doesn't show.
 * https://sfplanning.s3.amazonaws.com/commissions/cpcpackets/2012.0128B.pdf
 */
const W = 0.42, P = 0.66;

function disc(f: Front, u: number, z: number, r: number, v0: number, v1: number, paint: Paint, n = 14) {
  const at = (i: number): Point => [u + r * Math.sin((2 * Math.PI * i) / n), z + r * Math.cos((2 * Math.PI * i) / n)];
  f.face(Array.from({ length: n }, (_, i) => at(i)), v1, paint);
  for (let i = 0; i < n; i++) {
    const [a, b] = [at(i), at(i + 1)], t = (2 * Math.PI * (i + 0.5)) / n;
    const turn = Math.cos(t) > 0.7 ? 7 : Math.cos(t) < -0.7 ? 8 : f.kit.heading([f.dir[0] * Math.sign(Math.sin(t)), f.dir[1] * Math.sign(Math.sin(t))]);
    f.quad([[a[0], v0, a[1]], [b[0], v0, b[1]], [b[0], v1, b[1]], [a[0], v1, a[1]]], paint, turn, [[0, 0], [0.2, 0], [0.2, 0.2], [0, 0.2]]);
  }
}

function alabama(kit: Kit) {
  const white = stone(0xeae7df), field = stone(0xdfd9cd), base = stone(0xc6c0b4), tan = stone(0xc7b59b), rose = stone(0xb99a86);
  const teal = metal(0x139c90), cream = metal(0xcfcabd), dark = metal(0x43413c), door = metal(0x4c3a2b);
  const S = kit.storey, rim = kit.deck + 0.75, low = 3 * S + 1.15;
  const south = kit.fronts.find((f) => f.faces(176, 20) && f.span > 20), west = kit.fronts.find((f) => f.faces(266, 20) && f.span > 20);

  for (const f of kit.fronts) {
    if (f.span < 5) {
      f.wall(-1.2, rim, P, white);
      f.parapet(P, kit.top, rim, 0.5, white, tarred);
      continue;
    }
    const east = f.faces(86, 20), bays = f === south ? 10 : f === west ? 9 : east ? (f.span < 28 ? 4 : 5) : 10, bay = f.span / bays;
    const pier = f === south ? 1.55 : 1.75, [first, last] = f.ends(P);
    // How many storeys the photograph and the plans give this bay.
    const tall = (k: number) => f === south ? k < 2 : !(east && f.span < 28);
    const tower = (k: number) => f === west && k === 4;

    for (let k = 0; k < bays; k++) {
      const a = k * bay, b = a + bay, u = a + pier / 2, w = bay - pier, mid = a + bay / 2;
      const [x0, x1] = [k ? a : f.ends(W)[0], k === bays - 1 ? f.ends(W)[1] : b];
      if (tower(k)) { stairTower(f, a - pier / 2, b + pier / 2, rim); continue; }
      for (let i = 0; i < 4; i++) {
        const lo = i * S, set = i === 3 && !tall(k), sash = { cols: 6, rows: 5, group: 2 };
        let hole: Hole | undefined = { u, w, lo: lo + 0.29 * S, hi: lo + 0.86 * S, back: 0.14, sash };
        if (!i) {
          hole = { u, w, lo: 0.3 * S, hi: 0.88 * S, back: 0.14, sash: { cols: 6, rows: 5, group: 3 } };
          if (f === west) {
            if (k === 5 || k === 8) hole = undefined;
            if (k === 6) hole = { u, w, lo: 0, hi: 0.84 * S, back: 0.1, fill: field };
            if (k === 7) hole = { u, w, lo: 0, hi: 0.86 * S, back: 0.1, sash: { cols: 4, rows: 3, shop: true } };
            if (k < 4) hole!.lo = 0.5 * S;
          }
        }
        if (set) {
          // Set back as far as the outline lets it.
          f.wall(low, rim, 0.14, field, [{ u, w, lo: lo + 0.42 * S, hi: lo + 0.86 * S, back: 0.02, sash: { cols: 6, rows: 4, group: 2 } }], x0, x1);
          continue;
        }
        f.wall(i ? lo : -1.2, i === 3 ? rim : lo + S, W, field, hole ? [hole] : [], x0, x1);
        if (hole?.sash) f.block(u, u + w, hole.lo - 0.16, hole.lo, W, W + 0.17, white);
        if (!i && (hole?.lo ?? 1)) f.block(u, u + w, -1.2, 0.26 * S, W, W + 0.17, base);
      }
      if (!tall(k)) {
        f.wall(3 * S, low, W, field, [], x0, x1);
        f.flat(x0, x1, 0.14, W, low, tarred);
      }
      const eye = tall(k) ? rim - 0.68 : low - 0.62;
      if (f === south || f === west || east) {
        disc(f, mid, eye, 0.56, W, W + 0.18, rose);
        disc(f, mid, eye, 0.33, W + 0.18, W + 0.36, tan, 8);
      }
      if (f === south) f.awning(a + 0.1, b - 0.1, 2.9 * S, 2.66 * S, P, 1.35, teal);
    }

    for (let k = 0; k <= bays; k++) {
      if (f === west && (k === 4 || k === 5)) continue;
      const here = k < bays && tall(k), before = k > 0 && tall(k - 1), hi = (here || before ? rim : low) + 0.24;
      const u = k * bay;
      if (k && k < bays) { f.block(u - pier / 2, u + pier / 2, -1.2, hi, W - 0.5, P, white); continue; }
      // At a corner the pier turns with the wall.
      const [p, q] = k ? [u - pier / 2, last] : [first, pier / 2], inner = f.ends(W - 0.5)[k ? 1 : 0];
      f.rect(p, q, -1.2, hi, P, white);
      if (k) f.side(p, W - 0.5, P, -1.2, hi, white, -1); else f.side(q, W - 0.5, P, -1.2, hi, white, 1);
      f.quad(k ? [[p, W - 0.5, hi], [inner, W - 0.5, hi], [q, P, hi], [p, P, hi]] : [[inner, W - 0.5, hi], [q, W - 0.5, hi], [q, P, hi], [p, P, hi]], white, 7, [[0, 0], [1, 0], [1, 1], [0, 1]]);
      f.rect(p, q, kit.top, hi, W - 0.5, white);
    }
    for (const part of f === west ? [f.part(0, 4 * bay - pier / 2), f.part(5 * bay + pier / 2, f.span)] : [f]) part.parapet(W, kit.top, rim, 0.4, field, tarred);
  }
  if (south) {
    const bay = south.span / 10;
    south.fireEscape(3.18 * bay, 0.62 * bay, [S + 0.5, 2 * S + 0.5], P, cream);
    for (const u of [3.62, 3.7]) south.block(u * bay, u * bay + 0.05, 2 * S + 0.5, low + 1, P + 1.5, P + 1.55, cream);
    for (let z = 2 * S + 0.9; z < low + 0.9; z += 0.42) south.block(3.62 * bay + 0.05, 3.7 * bay, z, z + 0.04, P + 1.505, P + 1.545, cream);
  }

  function stairTower(f: Front, a: number, b: number, rim: number) {
    const post = 1.95, deep = 5.3, shoulder = kit.top + 8.6, crown = shoulder + 1.9, c = a + post, d = b - post, mid = (a + b) / 2;
    // The tan channel up the middle, two slits to a storey, and the arched door.
    const slits = (lo: number, hi: number): Hole[] => [mid - 0.95, mid + 0.35].map((u) => ({ u, w: 0.6, lo, hi, back: 0.02, sash: { cols: 1, rows: 4 } }));
    const gate = 3.7;
    f.wall(-1.2, gate + 0.5, 0.36, white, [{ u: mid - 0.85, w: 1.7, lo: 0, hi: gate - 0.5, arch: 0.85, back: 0.06, fill: door }], c, d);
    archivolt(f, mid, gate - 1.35, 0.85, 1.15, 0.36, 0.2, rose);
    f.flat(c, d, 0, 0.36, gate + 0.5, white);
    for (let i = 1; i < 4; i++) f.wall(i === 1 ? gate + 0.5 : i * S, i === 3 ? rim : (i + 1) * S, 0.14, tan, slits((i + 0.18) * S, (i + 0.68) * S), c, d);
    for (const u of [a, d]) f.block(u, u + post, -1.2, rim, 0, P, white);

    const x = Math.max(0, a), roof = kit.top;
    // Above the roof the same thing goes round all four sides.
    kit.solid(f, [x + 0.35, b - 0.35], [-deep + 0.35, 0.14], roof, crown, tan);
    for (const [u0, u1] of [[a, a + post], [b - post, b]]) for (const [v0, v1] of [[-deep, -deep + post], [P - post, P]]) {
      kit.solid(f, [u0, u1], [v0, v1], roof, shoulder - 0.55, white);
      kit.solid(f, [u0, u1], [v0, v1], shoulder - 0.55, shoulder, white, white, 0.32);
    }
    // Finials along the top, and the dark lozenges below them.
    const [u0, u1, v0, v1] = [x + 0.35, b - 0.35, -deep + 0.35, 0.14];
    for (let i = 0; i <= 3; i++) for (let j = 0; j <= 3; j++) {
      if (i % 3 && j % 3) continue;
      const u = u0 + 0.12 + ((u1 - u0 - 0.24) * i) / 3, v = v0 + 0.12 + ((v1 - v0 - 0.24) * j) / 3, big = i % 3 === 0 && j % 3 === 0 ? 0.36 : 0.26;
      kit.solid(f, [u - big, u + big], [v - big, v + big], crown - 1.05, crown + (big > 0.3 ? 0.75 : 0.45), rose, tan, 0.12);
    }
    const mark = (u: number, z: number, out: number) => f.face([[u - 0.2, z], [u, z - 0.42], [u + 0.2, z], [u, z + 0.3]], out, dark);
    for (const u of [a + post / 2, b - post / 2]) mark(u, shoulder - 1.6, P + 0.12);
    for (const u of [mid - 0.55, mid + 0.55]) mark(u, shoulder - 0.6, 0.3);
    for (const u of [mid - 0.95, mid + 0.35]) f.glaze({ u, w: 0.6, lo: rim + 0.4, hi: rim + 2.3, back: 0.26, sash: { cols: 1, rows: 4 } });
    const side = f.kit.heading(f.dir), back = f.kit.heading([-f.dir[0], -f.dir[1]]);
    for (const [u, turn] of [[b + 0.12, side], [a - 0.12, back]]) for (const v of [P - post / 2, -deep + post / 2])
      f.quad([[u, v - 0.2, shoulder - 1.6], [u, v, shoulder - 2.02], [u, v + 0.2, shoulder - 1.6], [u, v, shoulder - 1.3]], dark, turn, [[0, 0], [1, 0], [1, 1], [0, 1]]);
  }
}

export const alabamaDesign: Record<string, Design> = { "b-375-alabama-st": { floors: 4, build: alabama } };
