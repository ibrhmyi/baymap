import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB } from "./landmarks3d";
import { along, band, bar, grow, noise, ribbons, shade } from "./masonry";
import { MAT_EMISSIVE, MAT_STONE } from "./materials";

/**
 * The Hyatt Regency at the foot of Market Street, John Portman, 1973. Known:
 * twenty floors of raw concrete round a great atrium; the side towards the bay
 * climbs back floor by floor, so every room there has a balcony of its own. The
 * outline and the seven upper steps are measured (OpenStreetMap and the city's
 * survey). The survey fills the lower steps in, so here the climb begins at
 * the twelfth floor; under it the front has the same balconies without the
 * steps. Guessed: bays of 4.2 m, the walls between balconies, the planting.
 */
export const hyattRegency: typeof LANDMARK_BUILDERS = [["Hyatt Regency", hotel]];

const concrete: RGB = [0.46, 0.44, 0.41];
const steps: [number, Point[]][] = [
  [41.6, [[-24.5, -60.2], [-28.3, -61.5], [-58.4, -103], [-84, -110.9]]],
  [44.8, [[-20.6, -59.2], [-24.5, -60.2], [-57.6, -105.5], [-83.1, -113.7]]],
  [48, [[-16.7, -57.9], [-20.6, -59.2], [-56.9, -108.5], [-82.3, -116.2]]],
  [51.2, [[-12.6, -56.6], [-16.7, -57.9], [-56.2, -110.3], [-81.8, -118.2]]],
  [54.4, [[-8.7, -55.6], [-12.6, -56.6], [-54.9, -113], [-80.8, -121.4]]],
  [57.6, [[-4.8, -54.3], [-8.7, -55.6], [-53.5, -116.2], [-79.9, -124.6]]],
  [60.2, [[-2.3, -60.4], [-8.4, -67.7], [-50.2, -122.4]]],
];

function hotel(g: GeoBuilder) {
  const f = g.frame(-122.3951, 37.7952, -8);
  // A wall drawn some way outside the measured one.
  const off = (a: Point, b: Point, out: number) => {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]), n: Point = [((b[1] - a[1]) / long) * out, ((a[0] - b[0]) / long) * out];
    return along(g, f, [a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]]);
  };
  steps.forEach(([top, line], k) => {
    const low = k ? steps[k - 1][0] : 40.05;
    for (let i = 0; i + 1 < line.length; i++) {
      const { wall, span } = off(line[i], line[i + 1], 0.2);
      if (span > 6) rooms(g, wall, span, [low, top], k);
      else g.panel(wall, [-0.1, 0, low], [span + 0.1, 0, low], [span + 0.1, 0, top + 0.9], [-0.1, 0, top + 0.9], concrete, MAT_STONE);
    }
  });
  // The front towards the plaza, ten floors of the same balconies.
  const front: [Point, Point][] = [[[-10.1, -49.3], [-60.7, -64.8]], [[-66.4, -66.6], [-92.2, -74.5]]];
  for (const [a, b] of front) {
    const { wall, span } = off(a, b, 0.25);
    ribbons(g, wall, [0, span], [0, 7.7], 1, 4.2, { tall: 0.72, color: shade(concrete, 0.9), lit: 0.45 });
    for (let k = 0; k < 10; k++) rooms(g, wall, span, [7.7 + k * 3.2, 10.9 + k * 3.2], k + 9);
  }
  const { wall: end, span: deep } = off([-8.5, -55.1], [-10.1, -49.3], 0.3);
  g.panel(end, [-0.2, 0, 0], [deep + 0.2, 0, 0], [deep + 0.2, 0, 41.3], [-0.2, 0, 41.3], concrete, MAT_STONE);
  // The lift shaft that stands clear of the front, and the roof behind it.
  const shaft: Point[] = [[-67.2, -67.5], [-60.1, -65.4], [-61.8, -58.7], [-68.6, -60.8]];
  g.prism(f, shaft, 0, 43.2, shade(concrete, 1.05), MAT_STONE, shade(concrete, 0.8), MAT_STONE);
  g.flatPoly(f, [[-8.6, -55.3], [-10.4, -49.6], [-60.7, -65], [-92, -74.6], [-90, -82.2], [-83.6, -110.8], [-58.2, -103.2], [-28.2, -61.6], [-24.4, -60.4]], 40.3, shade(concrete, 0.62), MAT_STONE);

  // Three wings of bare wall and ribbon windows stand behind the steps.
  const west: Point[] = [[-89.35, -81.9], [-92.8, -80.9], [-102.6, -83.9], [-99.6, -93.8], [-103.7, -95], [-100.8, -104.3], [-97, -103.2], [-79.3, -161.9], [-70, -159.2], [-74.5, -131.4]];
  const market: Point[] = [[-68.7, -159.7], [-38.9, -150.6], [-41.6, -142.2], [14, -68.5], [5.9, -61.7], [2.6, -66.2], [-0.8, -63.7], [-1.9, -60.1], [-9.6, -69.2], [-50.4, -122.6]];
  const tower = grow([[-79, -127.6], [-69.6, -158.9], [-42.7, -150.8], [-44.8, -144.2], [-52.1, -119.5]], 0.6);
  skin(g, f, west, [0, 60.4], [0, 1, 2, 3, 4, 5, 6, 7, 9]);
  skin(g, f, market, [0, 60.4], [0, 1, 2, 3]);
  skin(g, f, tower, [60.4, 83.2], [0, 1, 2, 3, 4]);
  band(g, f, west, 0.75, 60.4, 61.95, shade(concrete, 1.1));
  band(g, f, market, 0.75, 60.4, 61.65, shade(concrete, 1.1));
  band(g, f, tower, 0.7, 83.2, 84.2, shade(concrete, 1.1));
  g.prism(f, grow(tower, -5), 84.2, 86.4, shade(concrete, 0.7), MAT_STONE, shade(concrete, 0.55), MAT_STONE);
}

/** One floor of rooms: glass, the walls between them and a balcony each. */
function rooms(g: GeoBuilder, wall: LocalFrame, span: number, [low, top]: Point, key: number) {
  const n = Math.max(1, Math.round(span / 4.2)), bay = span / n, sill = low + 0.1, head = top - 0.45;
  for (let i = 0; i < n; i++) {
    const v = noise(i + span, key), on = v < 0.2;
    g.panel(wall, [i * bay, -0.02, sill], [(i + 1) * bay, -0.02, sill], [(i + 1) * bay, -0.02, head], [i * bay, -0.02, head],
      on ? shade([0.86, 0.66, 0.42], 0.5 + 2 * v) : shade([0.13, 0.15, 0.17], 0.7 + 0.5 * v), on ? MAT_EMISSIVE : MAT_STONE);
  }
  for (let i = 1; i < n; i++) bar(g, wall, [i * bay - 0.18, i * bay + 0.18], [low + 0.05, head + 0.2], 1.2, shade(concrete, 0.88), MAT_STONE, -0.02);
  // The parapet of the floor above, a little proud of the walls.
  const rail = top + 0.95 + (span > 40 ? 0.25 : 0);
  g.box(wall, span / 2, -0.83, span + 0.1, 1.28, head + (span > 40 ? 0.2 : 0), rail, shade(concrete, 1.12), MAT_STONE);
}

function skin(g: GeoBuilder, f: LocalFrame, ring: Point[], [z0, z1]: Point, sides: number[]) {
  const inner = grow(ring, -0.3), rows = Math.round((z1 - z0) / 3.2);
  for (const i of sides) {
    const { wall, span } = along(g, f, inner[i], inner[(i + 1) % ring.length]);
    if (span > 9) ribbons(g, wall, [1.2, span - 1.2], [z0, z1], rows, 4.2, { tall: 0.42, deep: 0.3, color: concrete });
    const plain = span > 9 ? [[-0.3, 1.2], [span - 1.2, span + 0.3]] : [[-0.3, span + 0.3]];
    for (const [a, b] of plain) g.panel(wall, [a, -0.3, z0], [b, -0.3, z0], [b, -0.3, z1], [a, -0.3, z1], shade(concrete, 1.04), MAT_STONE);
  }
}
