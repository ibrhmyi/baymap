import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, RGB } from "./landmarks3d";
import { MAT_FOLIAGE, MAT_PAVING, MAT_STONE } from "./materials";
import { row, tree } from "./planting";
import { type Side, sides, turned, wider } from "./walls";

/**
 * The Canyon at Mission Rock: MVRDV, 2023. Known: twenty-three storeys over a
 * base cut through by a narrow planted valley that people can climb; plain
 * fronts to the streets and, along the valley, craggy red-brown walls whose
 * windows and balconies step in and out like Californian rock; gardens on the
 * roofs of the base. OpenStreetMap maps each stepped edge and the storeys of
 * every part. Guesses: how far each piece of rock stands out, the shades of
 * brown, the windows to the streets, and the planting.
 */
export const canyon: typeof LANDMARK_BUILDERS = [["The Canyon", build]];

const TOWER: Point[] = [[-101.1, 3], [-82.4, 4.4], [-82.1, 0.4], [-78.8, 0.7], [-78.7, -2], [-76.9, -1.9], [-76.4, -9.4], [-73.6, -9.2], [-73.1, -16.3], [-70.4, -16.2], [-69.9, -22.8], [-68.3, -22.7], [-67.6, -33.1], [-98.2, -35]];
const WEST: Point[] = [[-103.8, 41.8], [-91.8, 40], [-91.5, 35.3], [-88.1, 35.4], [-87.5, 28.7], [-84.1, 29], [-83.6, 21.8], [-80.6, 22.1], [-80.1, 14.8], [-78.2, 14.9], [-76.9, -1.9], [-78.7, -2], [-78.8, 0.7], [-82.1, 0.4], [-82.4, 4.4], [-101.1, 3], [-102.2, 19.5]];
const EAST: Point[] = [[-77.2, 37.8], [-76.5, 25.4], [-74.1, 25.6], [-73.9, 22.7], [-71.9, 22.8], [-71.3, 14.1], [-65.8, 14.5], [-65, 3.7], [-61.6, 4], [-61.1, -2.2], [-45.7, -1.1], [-48.6, 33.5]];
const SOUTH: Point[] = [[-44.5, -15.9], [-70.4, -16.2], [-69.9, -22.8], [-68.3, -22.7], [-67.6, -33.1], [-43.2, -31.3]];
const VALLEY: Point[] = [[-45.7, -1.1], [-44.5, -15.9], [-70.4, -16.2], [-73.1, -16.3], [-73.6, -9.2], [-76.4, -9.4], [-76.9, -1.9], [-78.2, 14.9], [-80.1, 14.8], [-80.6, 22.1], [-83.6, 21.8], [-84.1, 29], [-87.5, 28.7], [-88.1, 35.4], [-91.5, 35.3], [-91.8, 40], [-77.2, 37.8], [-76.5, 25.4], [-74.1, 25.6], [-73.9, 22.7], [-71.9, 22.8], [-71.3, 14.1], [-65.8, 14.5], [-65, 3.7], [-61.6, 4], [-61.1, -2.2]];
const rock: RGB[] = [[0.47, 0.31, 0.25], [0.55, 0.37, 0.29], [0.41, 0.28, 0.23], [0.6, 0.45, 0.36], [0.5, 0.36, 0.3], [0.44, 0.33, 0.29]];
const plain: RGB = [0.53, 0.41, 0.34], sill: RGB = [0.46, 0.35, 0.29], soil: RGB = [0.24, 0.2, 0.16], path: RGB = [0.56, 0.47, 0.4], lawn: RGB = [0.2, 0.3, 0.14];
const OUT = 0.35, BASE = 16.3, HIGH = 73.3, GAP = 6.75;

/** The flat top of the terrace on the tower, where the signs lie. */
export function canyonDeck(g: GeoBuilder) {
  return { f: g.frame(-122.388674, 37.775769), ring: wider(TOWER, -4.2), height: HIGH + 3.4 };
}

function build(g: GeoBuilder) {
  const { f, ring: terrace, height } = canyonDeck(g);
  const noise = (k: number) => Math.abs(Math.sin(k * 78.233 + 4.1) * 43758.5453) % 1;
  let seed = 0;
  /** Boulders: every window its own block, in one of three depths. */
  const craggy = (s: Side, z0: number, z1: number, floors: number, odd: number) => {
    const cells = Math.max(1, Math.round(s.long / 2.9)), w = s.long / cells, h = (z1 - z0) / floors;
    z0 += 0.3 + 0.4 * odd;
    for (let i = 0; i < floors; i++) for (let k = 0; k < cells; k++) {
      seed++;
      const n = noise(seed), z = z0 + i * h, u = k * w, col = rock[Math.floor(noise(seed + 0.3) * rock.length)];
      const deep = OUT + [0.3, 0.75, 1.3][Math.floor(n * 3)], [p, q] = [u + 0.12 + 0.3 * noise(seed + 0.6), u + w - 0.12 - 0.3 * noise(seed + 0.8)];
      if (n > 0.8) {
        // A balcony: a shelf with a parapet, open above.
        s.block(u + 0.1, u + w - 0.1, OUT, deep, z + 0.1, z + 1.3, col);
        s.pane(p + 0.2, q - 0.2, OUT + 0.22, z + 1.32, z + h - 0.35, seed);
        continue;
      }
      s.block(p, q, OUT, deep, z + 0.08, z + h - 0.1, col);
      const mid = (p + q) / 2, half = Math.min(0.78, (q - p) / 2 - 0.28);
      s.pane(mid - half, mid + half, deep + 0.17, z + 0.75, z + h - 0.55, seed);
      // Reveals round the pane, standing out past it.
      s.fin(mid - half - 0.18, mid - half, deep, deep + 0.36, z + 0.6, z + h - 0.4, col);
      s.fin(mid + half, mid + half + 0.18, deep, deep + 0.36, z + 0.6, z + h - 0.4, col);
      s.flat(mid - half, mid + half, deep, deep + 0.36, z + 0.72, col);
    }
  };
  /** To the streets: an even grid over dark glass. */
  const street = (s: Side, z0: number, z1: number, floors: number, shop = z0 < 1) => {
    const cells = Math.max(1, Math.round(s.long / 3.3)), w = s.long / cells, h = (z1 - z0) / floors;
    // Courses of the base stop short of the tower's where the two meet.
    const meets = (u: number) => floors < 9 && TOWER.some(([x, y]) => Math.hypot(x - s.at(u, 0, 0)[0], y - s.at(u, 0, 0)[1]) < 0.1);
    const a = meets(0) ? 1.2 : -OUT * s.left, b = meets(s.long) ? s.long - 1.2 : s.long + (OUT + 0.62) * s.right;
    for (let i = 0; i < floors; i++) {
      const z = z0 + i * h, tall = shop && !i;
      s.block(a, b, OUT, OUT + 0.62, z + h - 0.62, z + h + 0.12, sill);
      for (let k = 0; k < cells; k++) s.pane(k * w + 0.4, (k + 1) * w - 0.4, OUT + 0.22, z + (tall ? 0.1 : 0.12), z + h - 0.62, ++seed);
    }
    for (let k = 0; k <= cells; k++) {
      // Uprights by turns broad and narrow, stepping sideways up the front.
      for (let i = 0; i < floors; i++) {
        const half = k === 0 || k === cells ? 0.42 : 0.3 + 0.32 * ((k + i) % 2);
        s.fin(k * w - half, k * w + half, OUT, OUT + 0.42, z0 + i * h + (i ? 0.12 : 0), z0 + (i + 1) * h - 0.62, plain);
      }
    }
  };
  const part = (ring: Point[], z0: number, z1: number, floors: number, isStreet: (i: number) => boolean, hidden: (i: number) => boolean) => {
    const wide = wider(ring, OUT);
    g.prism(f, wide, z0, z1, rock[2], MAT_STONE, z1 > BASE ? soil : lawn, z1 > BASE ? MAT_STONE : MAT_FOLIAGE);
    sides(g, f, ring).forEach((s, i) => {
      if (hidden(i) || s.long < 1) return;
      if (isStreet(i)) street(s, z0, z1, floors);
      else craggy(s, z0 < 1 ? GAP : z0, z1, z0 < 1 ? 3 : floors, i % 2);
    });
    return turned(ring);
  };
  // Which sides face a street, and which are shared, by where they lie.
  const mid = (ring: Point[], i: number): Point => {
    const all = turned(ring), a = all[i], b = all[(i + 1) % all.length];
    return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  };
  const onStreet = (ring: Point[]) => (i: number) => {
    const [x, y] = mid(ring, i);
    return y < -30 || y > 34.8 && x < -96 || y > 34 && x > -78 || x < -98 || x > -48;
  };
  // Tower: from the ground on the street, from the roofs of the base elsewhere.
  part(TOWER, -0.5, HIGH, 23, onStreet(TOWER), (i) => !onStreet(TOWER)(i));
  sides(g, f, TOWER).forEach((s, i) => {
    if (onStreet(TOWER)(i) || s.long < 1) return;
    // Where the valley runs along its foot, its rock goes down to the path.
    const y = mid(TOWER, i)[1], low = y < -2 && y > -16.25;
    craggy(s, low ? BASE - 3 * ((HIGH - BASE) / 18) : BASE, HIGH, low ? 21 : 18, i % 2);
  });
  part(WEST, -0.5, BASE, 5, onStreet(WEST), (i) => { const [x, y] = mid(WEST, i); return y < 5 && x > -101; });
  part(EAST, -0.5, BASE, 5, onStreet(EAST), () => false);
  part(SOUTH, -0.5, BASE, 5, onStreet(SOUTH), (i) => { const [x] = mid(SOUTH, i); return x < -66 && x > -71; });

  // The valley floor climbs between them, planted down both sides.
  g.prism(f, wider(VALLEY, 0.15), -0.5, GAP, rock[1], MAT_STONE, path, MAT_PAVING);
  // Ledges of rock, with planting between them, step up to it from the streets.
  for (const [k, [a, b]] of ([[[-77.2, 37.8], [-91.8, 40]], [[-44.5, -15.9], [-45.7, -1.1]]] as [Point, Point][]).entries()) {
    const [s] = sides(g, f, [a, b, k ? [-60, -8] : [-84, 30]]);
    const cells = Math.round(s.long / 1.9) - 1, w = (s.long - 3.4) / cells;
    for (let tier = 0; tier < 4; tier++) for (let i = 0; i < cells; i++) {
      seed++;
      const top = 1.1 + tier * 1.5 + 0.7 * noise(seed), deep = 3 - tier * 0.72 + 0.5 * noise(seed + 0.4);
      s.block(1.2 + i * w + tier * 0.4, 1 + (i + 1) * w + tier * 0.4, 0.2, deep, -0.5 - tier * 0.25, top, rock[Math.floor(noise(seed + 0.3) * rock.length)]);
    }
    const [p, q] = [s.at(0, 1.4, 0), s.at(s.long, 1.4, 0)];
    const at = g.frame(...g.lngLatAt(f, p[0], p[1]), (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI);
    row(g, at, 1.4, s.long - 1.4, 0, 4, k + 400, 0.75);
    row(g, at, 1.4, s.long - 1.4, -1.3, 1.6, k + 410, 0.7);
  }
  const spine: Point[] = [[-84, 38], [-81, 28], [-77.5, 19], [-73, 8], [-68.5, -4], [-60, -9], [-47, -8.6]];
  spine.slice(1).forEach((b, i) => {
    const a = spine[i], long = Math.hypot(b[0] - a[0], b[1] - a[1]), n: Point = [-(b[1] - a[1]) / long, (b[0] - a[0]) / long];
    for (const side of [-1, 1]) {
      const p: Point = [a[0] + n[0] * side * 2.1, a[1] + n[1] * side * 2.1];
      const at = g.frame(...g.lngLatAt(f, ...p), (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI);
      row(g, at, 0.4, long - 0.4, 0, GAP, i * 5 + side, 0.8);
      if (i % 2 === (side > 0 ? 0 : 1)) tree(g, at, [long / 2, 0], i + 60, 0.5, GAP);
    }
  });
  // Roof gardens on the base, clear of the walls, and a planted terrace on top.
  for (const [k, [x, y, size]] of ([[-97, 34, 0.6], [-96, 24, 0.5], [-90, 26, 0.45], [-94, 13, 0.6], [-86, 15, 0.45], [-89, 33, 0.35], [-68, 30, 0.6], [-58, 27, 0.55], [-54, 14, 0.6], [-62, 19, 0.45], [-52, 5, 0.5], [-50, -22, 0.5], [-58, -26, 0.55], [-64, -20.5, 0.4]] as const).entries())
    tree(g, f, [x, y], k + 80, size, BASE);
  for (const [k, [a, b, y]] of ([[-99, -88, 37], [-99, -85, 9], [-73, -53, 32.5], [-66, -50, 8], [-57, -49, 1.5], [-65, -46, -28.5], [-60, -46, -18.5]] as const).entries()) row(g, f, a, b, y, BASE, k + 300, 0.9);
  g.prism(f, terrace, HIGH - 0.3, height, sill, MAT_STONE, [0.42, 0.4, 0.37], MAT_STONE);
}
