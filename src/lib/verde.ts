import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, RGB } from "./landmarks3d";
import { MAT_FOLIAGE, MAT_PAVING, MAT_STEEL, MAT_STONE } from "./materials";
import { row, tree } from "./planting";
import { sides, wider } from "./walls";

/**
 * Verde at Mission Rock: Studio Gang, 2024. Known: twenty-three storeys in
 * stacked volumes over a stepped base, set to one side of it; more than two
 * hundred thousand glazed tiles in shades of green; spandrels that change
 * profile from floor to floor; corners carved back into terraces, different on
 * every floor; a deck on the roof. OpenStreetMap maps the tower and its base.
 * Guesses: where one volume ends and the next begins, the pattern of the
 * greens, the windows, and the planting. The map's outline goes straight up, so
 * the volumes stand out from it and leave its corners bare.
 */
export const verde: typeof LANDMARK_BUILDERS = [["Verde", build]];

const TOWER: Point[] = [[2.6, -45.7], [5.2, -83], [35.4, -80.9], [32.9, -43.6]];
const FOOT: Point[] = [[-23.5, -47.5], [-20.7, -89.3], [35.7, -85.5], [32.9, -43.6]];
const tiles: RGB[] = [[0.16, 0.33, 0.26], [0.2, 0.4, 0.31], [0.13, 0.28, 0.23], [0.27, 0.46, 0.35], [0.22, 0.37, 0.33]];
const core: RGB = [0.13, 0.22, 0.19], pale: RGB = [0.6, 0.63, 0.56], deck: RGB = [0.5, 0.45, 0.38], rail: RGB = [0.45, 0.52, 0.49];
const BASE = 6.75, HIGH = 73.45, FLOORS = 21;

function build(g: GeoBuilder) {
  const f = g.frame(-122.388674, 37.775769);
  const noise = (k: number) => Math.abs(Math.sin(k * 78.233 + 1.7) * 43758.5453) % 1;
  const h = (HIGH - BASE) / FLOORS;
  g.prism(f, wider(TOWER, 0.3), BASE, HIGH, core, MAT_STONE, deck, MAT_PAVING);

  // Five volumes, each four or five floors, each shifted against the next.
  const volumes: [from: number, to: number, out: number][] = [[0, 4, 1.7], [4, 9, 1.1], [9, 13, 1.9], [13, 18, 1.2], [18, 21, 1.8]];
  sides(g, f, TOWER).forEach((s, side) => {
    for (const [from, to, out] of volumes) for (let i = from; i < to; i++) {
      const z = BASE + i * h, k = side * 31 + i;
      // How far each end is carved back changes on every floor.
      const cut = (end: number) => 1.6 + 4.6 * noise(Math.floor((side + (end ? 1 : 0)) % 4) * 13 + i * 3.1);
      const a = cut(0), b = s.long - cut(1), lip = out + [0.28, 0.5, 0.38][i % 3];
      const tone = tiles[(i * 2 + side + from) % tiles.length], other = tiles[(i * 3 + side + 1) % tiles.length];
      // The spandrel: a band of tile that leans out to its lower or its upper edge.
      const lean = i % 2 ? [lip, out + 0.1] : [out + 0.1, lip];
      const p = (u: number, v: number, y: number) => s.at(u, v, y);
      const lo = z - 0.35, hi = z + 0.78;
      const bays = Math.round((b - a) / 3.1), w = (b - a) / bays;
      for (let n = 0; n < bays; n++) {
        const [u, t] = [a + n * w, a + (n + 1) * w], col = noise(k * 7 + n) > 0.5 ? tone : other;
        g.panel(f, p(u, lean[0], lo), p(t, lean[0], lo), p(t, lean[1], hi), p(u, lean[1], hi), col, MAT_STEEL);
        s.pane(u + 0.42, t - 0.02, out - 0.15, hi, z + h - 0.32, k * 17 + n);
        s.fin(u, u + 0.42, out - 0.15, out + 0.1, hi, z + h - 0.32, tiles[(n + i) % tiles.length], MAT_STEEL);
      }
      s.flat(a, b, 0.3, lean[1], hi, pale);
      g.panel(f, p(a, 0.3, lo), p(b, 0.3, lo), p(b, lean[0], lo), p(a, lean[0], lo), core, MAT_STONE);
      for (const [u, d] of [[a, 1], [b, -1]] as const) {
        g.panel(f, p(u, 0.3, lo), p(u, lean[0], lo), p(u, lean[1], hi), p(u, 0.3, hi), tone, MAT_STEEL);
        g.panel(f, p(u, 0.3, hi), p(u, out - 0.15, hi), p(u, out - 0.15, z + h - 0.32), p(u, 0.3, z + h - 0.32), other, MAT_STEEL);
        // The terrace round the corner: a slab, and a rail of steel.
        const [q, r] = d > 0 ? [-out, a] : [b, s.long];
        if (i) s.block(d > 0 ? q : q - 0.3, d > 0 ? r + 0.3 : r, 0.3, out, z - 0.17, z, pale);
        const [x0, x1] = d > 0 ? [q + 0.18, r] : [q, r + out - 0.18];
        s.fin(x0, x1, out - 0.24, out - 0.18, z + 0.94, z + 1.02, rail, MAT_STEEL);
        for (let x = x0; x < x1; x += 0.75) s.rect(x, x + 0.06, out - 0.2, z, z + 0.94, rail, MAT_STEEL);
        s.pane(Math.max(q, 0.3) + 0.4, Math.min(r, s.long - 0.3) - 0.3, 0.52, z + 0.1, z + h - 0.6, k * 5 + d);
      }
    }
    // The parapet of the roof deck.
    s.fin(-0.32, s.long + 0.02, 0.02, 0.32, HIGH, HIGH + 1.1, tiles[1], MAT_STEEL);
    s.rect(0, s.long, 0.02, HIGH, HIGH + 1.1, tiles[0], MAT_STEEL);
    s.flat(-0.32, s.long + 0.02, 0.02, 0.32, HIGH + 1.1, pale);
  });
  const roof = g.frame(...g.lngLatAt(f, 19, -63.3), 4);
  g.box(roof, 3, 2, 14, 16, HIGH - 0.2, HIGH + 4.2, tiles[2], MAT_STEEL, [0.36, 0.38, 0.36], MAT_STONE);
  row(g, roof, -13, 13, -16.6, HIGH + 0.05, 500, 0.8);
  row(g, roof, -13, -13.1, 5, HIGH + 0.05, 501, 0.8);
  for (let i = 0; i < 5; i++) tree(g, roof, [-11, -12 + i * 6], i + 510, 0.4, HIGH);

  // The base: shops behind a grid of pale green piers, a garden on top.
  g.prism(f, wider(FOOT, 0.3), -0.5, BASE, core, MAT_STONE, [0.2, 0.3, 0.14], MAT_FOLIAGE);
  sides(g, f, FOOT).forEach((s, side) => {
    if (s.long < 6) return;
    const bays = Math.round(s.long / 4.6), w = s.long / bays;
    s.block(-0.3 * s.left, s.long + 0.95 * s.right, 0.3, 0.95, BASE - 1.25, BASE + 0.55, tiles[side % 2 ? 1 : 3], MAT_STEEL);
    for (let k = 0; k < bays; k++) {
      s.pane(k * w + 0.4, (k + 1) * w - 0.4, 0.52, 0.15, BASE - 1.25, side * 40 + k + 3);
      s.fin(k * w - 0.4, k * w + 0.4, 0.3, 0.85, -0.5, BASE - 1.25, tiles[(k + side) % tiles.length], MAT_STEEL);
    }
  });
  const garden = g.frame(...g.lngLatAt(f, -9.5, -66.5), 4);
  g.box(garden, 1, 0, 3.2, 33, BASE - 0.2, BASE + 0.25, deck, MAT_PAVING);
  for (const [i, x] of [-1.9, 4].entries()) row(g, turnedFrame(g, f, x), -16, 16, 0, BASE + 0.05, 520 + i, 0.8);
  for (let i = 0; i < 6; i++) tree(g, garden, [-7 + (i % 2) * 1.6, -15 + i * 6], i + 530, 0.55, BASE);
}

/** Along the garden rather than across it. */
const turnedFrame = (g: GeoBuilder, f: ReturnType<GeoBuilder["frame"]>, x: number) =>
  g.frame(...g.lngLatAt(g.frame(...g.lngLatAt(f, -9.5, -66.5), 4), x, 0), 94);
