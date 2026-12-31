import type { Point } from "./catalog";
import { drape } from "./drape";
import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB, Vec3 } from "./landmarks3d";
import { along, facade, grow, noise, shade } from "./masonry";
import { MAT_DECK, MAT_EMISSIVE, MAT_FOLIAGE, MAT_PICKETS, MAT_STEEL, MAT_STONE } from "./materials";
import { row } from "./planting";

/**
 * Pier 39, opened in 1978: two floors of shops in old pier timber, a carousel
 * of two storeys near the far end, a marina on the east side and, since 1989,
 * sea lions on the floats to the west. The timber came from Piers 3 and 34 of
 * about 1910 (pier39.com). Buildings, carousel, the edge of the deck, docks,
 * breakwaters, the crab by the entrance, the benches and the place of the sea
 * lions from OpenStreetMap; heights from the city's survey. Guessed: the roofs
 * and their gables, windows, awnings, lamps, planters, the flags' number and
 * colours, the floats, and every boat and animal.
 */
export const pier39: typeof LANDMARK_BUILDERS = [["Pier 39", shops], ["San Francisco Carousel", carousel], ["Pier 39 Marina", marina], ["Pier 39 Sea Lions", seaLions]];

const timber: RGB = [0.36, 0.32, 0.27];
const shingle: RGB = [0.25, 0.235, 0.22];
const lamp: RGB = [0.86, 0.64, 0.38];
// Weathered shingle: browns and greys, some mossy, some still red.
const ROOFS: RGB[] = [[0.33, 0.27, 0.22], [0.34, 0.33, 0.31], [0.3, 0.2, 0.165], [0.25, 0.29, 0.25], [0.38, 0.33, 0.27]];
const PLACE = [-122.41, 37.8092, -10] as const;

/** The survey's outline, shared out among the buildings of the map, and how
 *  far each roof leans in. */
const BLOCKS: [number, Point[]][] = [
  [2, [[-66.8, 54.4], [-65.2, 53.5], [-58, 57.7], [-49.1, 63.1], [-51.5, 66.5], [-50.2, 67.5], [-54.5, 74.5], [-53.8, 75.8], [-56.4, 79.6], [-59.5, 80.4], [-58.5, 81.8], [-59.1, 82.9], [-57.7, 84.1], [-58.4, 86.9], [-60.9, 88.9], [-63.7, 89.7], [-66.2, 89], [-70.3, 86.2], [-71.6, 80.3], [-73.6, 77.5], [-68.3, 69.7], [-73.3, 65.1]]],
  [2.4, [[-25.3, 14], [-24.3, 10.5], [-28.7, 7.8], [-30, 6], [-29.8, -6.6], [-26.5, -7.8], [-23.9, -9.5], [-17.1, -8.6], [-16.4, -9.6], [-12.6, -9.6], [-7.5, -8.6], [-7.6, -5.5], [-8.6, -4.2], [-6, 0.8], [-10, 6.3], [-5.6, 9.5], [-9.6, 15.6], [-10.6, 14.9], [-15.7, 21.7], [-23.4, 19.5], [-25.5, 18]]],
  [2.2, [[-91.1, 117.5], [-92.5, 120.2], [-94.5, 120.6], [-102.8, 115.4], [-102.2, 114.6], [-105.1, 112.2], [-89.4, 89.5], [-91.4, 87.9], [-93.2, 86.5], [-78.8, 65.3], [-71.6, 70], [-74.9, 75.5], [-73.4, 76.5], [-74.1, 77.5], [-72, 80.4], [-70.7, 86.4], [-66.3, 89.4], [-63.7, 90.1], [-61.1, 89.4], [-59.8, 94.8], [-62.5, 101.2], [-62.7, 106.7], [-69.3, 111.5], [-70.5, 111.6], [-75.2, 110.2], [-81.4, 106.6], [-89.4, 117.1]]],
  [2.2, [[-99.5, 202.8], [-100.7, 196.6], [-107, 197.8], [-99.7, 186.7], [-98.1, 188.1], [-91.3, 189.7], [-82.1, 195.9], [-80.8, 196.3], [-67.6, 182.4], [-69.9, 178.9], [-76.6, 173], [-77.4, 167.5], [-74.1, 160.6], [-70.2, 156.2], [-67.8, 156.7], [-62.9, 156.5], [-62.2, 160.3], [-56.2, 159.5], [-45.4, 167], [-50.5, 175.3], [-44.5, 179.2], [-43.2, 186.2], [-45.6, 191.7], [-43.4, 193.3], [-59.7, 218.4], [-65, 224.7], [-78.9, 227.1], [-85, 223.1], [-83.6, 220.3], [-90.3, 215.7], [-93, 219.1], [-97.5, 219.8], [-102.1, 216.8], [-102.7, 211.9], [-100.1, 207.8], [-101.1, 203.1]]],
  [2, [[-113.2, 125.1], [-106.4, 115.1], [-103.7, 116.6], [-103.1, 115.7], [-94.6, 121], [-92.5, 120.6], [-92, 125.1], [-93.7, 128], [-91.5, 129.6], [-96.1, 136.4], [-101.2, 134.8], [-114.4, 129.3], [-113.3, 127.6]]],
  [2.2, [[-43.8, 37.4], [-47.6, 35.8], [-50, 32], [-45.6, 25.7], [-47.9, 19.3], [-38.3, 4.7], [-33.6, 7.4], [-29.7, 6.9], [-28.9, 8], [-24.8, 10.6], [-25.7, 13.9], [-25.9, 17.8], [-27.7, 16.7], [-33.6, 22.8], [-43.1, 34.7]]],
  [1.4, [[-100.6, 185.3], [-98.4, 181.9], [-94.7, 184.5], [-86.4, 170.6], [-83, 169.9], [-80.5, 174.1], [-76.7, 173.4], [-70.1, 179.1], [-68.1, 182.4], [-80.9, 195.8], [-82, 195.5], [-91.2, 189.3], [-97.9, 187.7]]],
  [2.2, [[-39.4, 41.3], [-43.4, 37.4], [-42.7, 34.8], [-33.4, 23], [-27.6, 17.2], [-23.6, 19.9], [-19, 24.5], [-30.6, 42.6], [-31.9, 43.4]]],
  [1.4, [[-145.2, 163.4], [-128.5, 138.8], [-122.8, 143], [-122.6, 144.7], [-114.5, 151.4], [-113.1, 154.4], [-107.4, 159.4], [-106, 160.9], [-110, 166.8], [-111.2, 168.2], [-99.2, 176.5], [-97.9, 182], [-101, 185.3], [-99.9, 186.3], [-107.5, 198], [-108.8, 198.4], [-116.6, 192.7], [-120.6, 198.5], [-134.5, 189.1], [-132.8, 185.7], [-140.8, 180.6], [-142.4, 176.5], [-143.8, 168.6]]],
  [2, [[-75.4, 144.4], [-76.2, 143.7], [-65.1, 126.8], [-66.1, 121.5], [-67.7, 120.5], [-65.6, 113.4], [-69.1, 111.8], [-62.3, 106.9], [-62.5, 101.7], [-59.1, 105.5], [-57.8, 105.3], [-56.9, 106], [-51.9, 106.4], [-49.4, 107.2], [-44.9, 114.6], [-40.8, 122.2], [-39.9, 125.7], [-40, 129], [-40.3, 134.7], [-41.9, 138.9], [-45, 143.4], [-41.7, 145.8], [-42.8, 148.3], [-45.6, 152.3], [-47, 151.2], [-50, 155.1], [-58.3, 149.6], [-62.7, 156.1], [-67.8, 156.3], [-70, 155.8], [-78.3, 150.6], [-76.8, 148], [-72.5, 147.3], [-75.8, 144.9]]],
  [2.4, [[-49.2, 106.2], [-51.8, 106], [-56.8, 105.6], [-57.7, 104.9], [-59, 105.1], [-62.2, 101.5], [-60.3, 97], [-56.9, 99.4], [-45.7, 84.8], [-48.7, 82.6], [-45.6, 78.2], [-43.8, 79.2], [-42.4, 77.2], [-34.7, 82.5], [-35.9, 84.1], [-31.8, 87], [-46.2, 108.2], [-48.5, 106.3]]],
  [1.8, [[-66.1, 52.4], [-68.5, 50.7], [-66.5, 44.6], [-58.5, 35.2], [-52.7, 39.1], [-49.9, 35], [-43.7, 37.7], [-39.9, 41.4], [-46.4, 50.6], [-43.2, 52.6], [-40, 56], [-41.9, 58.9], [-46, 56.2], [-48.7, 59.6], [-50.2, 62.1], [-65.2, 53.3]]],
  [2.4, [[-88, 131.9], [-93.2, 127.9], [-91.6, 125.2], [-92.1, 120.3], [-90.9, 117.9], [-89.2, 117.5], [-81.3, 107.1], [-75.3, 110.6], [-70.5, 112], [-69.7, 111.9], [-66.1, 113.6], [-68.1, 120.2], [-72.3, 117.5], [-81.4, 130.6], [-80.4, 131.5], [-83.8, 137], [-88.9, 133.4]]],
  [1.8, [[-42.2, 69], [-37.9, 63], [-41.6, 59], [-39.8, 56.2], [-35.5, 59.1], [-22.8, 39.9], [-9.7, 23.9], [-0.4, 30.5], [0.2, 35.7], [-0.4, 37.2], [-12.2, 54.8], [-10.8, 56.2], [-29.8, 82.7], [-31.5, 83.2], [-34.7, 82.1], [-42.2, 76.9], [-41.3, 75.7]]],
  [2.2, [[-118.6, 133.8], [-117.7, 134.4], [-114.5, 129.5], [-112.6, 129.5], [-101.2, 135.1], [-96.4, 136.6], [-97.2, 137.7], [-92.6, 140.8], [-95.8, 145.7], [-96, 146.6], [-96.5, 146.9], [-100.3, 152.7], [-101.3, 152], [-103.8, 155.2], [-102, 156.7], [-104.9, 161], [-107.1, 160.2], [-112.9, 154.3], [-114.4, 151.3], [-122.3, 144.6], [-122.5, 142.9], [-124, 141.8]]],
  [2, [[-26.6, -8.2], [-29.8, -7], [-29.7, -10.4], [-33.1, -10.7], [-32.5, -41.1], [-29.8, -45.7], [-29.9, -48.1], [-12.9, -46.6], [-9.3, -47.1], [-9.4, -38.6], [-6.5, -38.6], [-7, -23.6], [1.1, -23.6], [-0.2, -17.7], [-7.2, -18], [-7.5, -8.9], [-12.6, -10], [-16.6, -10], [-17.3, -9], [-24, -9.9]]],
  [1.8, [[47.6, -44.4], [52.3, -51.3], [55, -49.5], [65.3, -64.8], [66, -69], [84.8, -69.1], [85.5, -64.7], [88.4, -64.7], [88.1, -50.4], [92.2, -50], [92.1, -43.9], [87, -38.4], [91.2, -35.5], [86.6, -29.3], [84.3, -30.7], [67.5, -6.5], [67.1, 2.2], [54.4, 0], [53.5, 1.5], [46.6, -3.1], [47.6, -29.5], [41.4, -29.7], [41.2, -33.6], [47.6, -33.4]]],
  [2, [[17.9, 13.3], [15.2, 13.7], [5.8, 27.7], [3, 26.1], [2.7, 23.4], [1.5, 22.5], [0.3, 19.2], [5.3, 11.7], [4.3, 11.1], [7.5, 6.9], [5.6, 6.5], [5.4, 1.9], [6.5, 1.9], [6.3, -0.5], [11.2, -6.4], [9.1, -7.7], [11.9, -11.5], [10.3, -12.7], [9.5, -16.1], [7.1, -17.8], [0.2, -17.9], [1.4, -23.5], [7, -23.4], [7.1, -35.1], [4.1, -38], [4, -49.9], [1.7, -49.7], [1.8, -55.6], [8.3, -54.7], [8.6, -64.2], [7, -66.2], [11.7, -69.8], [38.3, -68.8], [38.8, -52.5], [39.3, -52], [39.3, -47.8], [39.1, -42.3], [40.7, -41.9], [40.6, -34.6], [41.6, -26.6], [37.7, -23], [37.4, -20.9], [38.9, -19.8], [40.2, -14], [36.9, -9.6], [35.4, -9.2], [35.3, -8.5], [31.7, -7.8], [31, -8.2], [28.6, -4.4], [29, -3.1], [28, -1.5], [26.4, -1.1], [23.7, 3.5], [24, 4.4], [22.6, 6.2]]],
  [1.8, [[-31.3, -68.2], [-12.6, -68.2], [-13.4, -49.3], [-13.3, -47.1], [-16.1, -47.5], [-31.6, -48.7]]],
];

/** The deck's edge, anticlockwise from the west corner of the entrance. */
const DECK: Point[] = [
  [-35.9, -75.5], [95.7, -70.3], [100.4, -55.1], [96.7, -48.9], [98.3, -39.7], [91.7, -38.6], [80, -21.6], [69.5, -5.7], [69, 3.5], [56.6, 4.5], [34.8, 5.8],
  [21.5, 12.7], [12.1, 26.3], [-22, 76], [-35.5, 96.6], [-35.6, 108.1], [-37.6, 121.4], [-35.9, 130.4], [-38.1, 143.1], [-36.3, 152.5], [-38.4, 166], [-36.6, 174.2],
  [-38.6, 187.3], [-37, 196.2], [-60, 230.3], [-78.2, 233.8], [-80.9, 237.3], [-96.6, 226.5], [-103.1, 227.6], [-122.5, 214.4], [-123.7, 208.2], [-146.9, 192.5],
  [-153.2, 167.1], [-128.6, 130.8], [-123.2, 131.3], [-92.8, 86.4], [-66.9, 48.4], [-37.6, 5.2],
];
const FLOOR = 0.3;
// It comes down to the pavement at the entrance.
const floor = (_: number, y: number) => FLOOR - 0.6 * Math.max(0, Math.min(1, (-60 - y) / 14));

const inside = ([x, y]: Point, ring: Point[]) =>
  ring.reduce((odd, [ax, ay], i) => {
    const [bx, by] = ring[(i + 1) % ring.length];
    return ay > y !== by > y && x < ax + ((y - ay) * (bx - ax)) / (by - ay) ? !odd : odd;
  }, false);

function boards(g: GeoBuilder, f: LocalFrame) {
  const plank: RGB = [0.33, 0.285, 0.235], rail: RGB = [0.4, 0.36, 0.3];
  drape(g, f, DECK, floor, plank, 12, MAT_DECK);
  DECK.forEach((a, i) => {
    const b = DECK[(i + 1) % DECK.length], { wall, span } = along(g, f, a, b);
    const [za, zb] = [floor(...a), floor(...b)];
    g.panel(wall, [0, 0, -2.6], [span, 0, -2.6], [span, 0, zb], [0, 0, za], shade(plank, 0.6), MAT_STONE);
    for (let x = 2; x < span; x += 6.5) g.cylinder(wall, x, 0.7, 0.3, 0.3, -9, 0.3, 0.3, -0.2, 6, shade(plank, 0.7), MAT_STONE);
    if (!i) return;
    g.panel(wall, [0, 0.2, za], [span, 0.2, zb], [span, 0.2, zb + 1.05], [0, 0.2, za + 1.05], rail, MAT_PICKETS);
    g.strutLngLat([...g.lngLatAt(f, ...a), za + 1.1], [...g.lngLatAt(f, ...b), zb + 1.1], 0.08, rail, MAT_STONE);
  });
}

/** Gables, skylights and fans, wherever a roof has the room for them. */
function gables(g: GeoBuilder, f: LocalFrame, ring: Point[], z: number, seed: number, color: RGB) {
  const edge = ring.reduce((most, a, i) => {
    const b = ring[(i + 1) % ring.length], e: Point = [b[0] - a[0], b[1] - a[1]];
    return Math.hypot(...e) > Math.hypot(...most) ? e : most;
  }, [0, 0] as Point);
  const way = Math.atan2(edge[1], edge[0]), [c, s] = [Math.cos(way), Math.sin(way)];
  const xs = ring.map(([x, y]) => x * c + y * s), ys = ring.map(([x, y]) => y * c - x * s);
  const taken: [number, number, number, number][] = [];
  const base = g.frame(...g.lngLatAt(f, 0, 0), PLACE[2] + (way * 180) / Math.PI);
  for (const [w, d] of [[17, 10], [12, 8.4], [9, 6.6], [6.4, 5], [3, 2]] as Point[])
    for (let y = Math.min(...ys) + d / 2; y < Math.max(...ys) - d / 2; y += 1.7)
      for (let x = Math.min(...xs) + w / 2; x < Math.max(...xs) - w / 2; x += 1.9) {
        if (taken.some(([u, v, a, b]) => Math.abs(u - x) < (a + w) / 2 + 0.7 && Math.abs(v - y) < (b + d) / 2 + 0.7)) continue;
        const spots = [-1, -0.5, 0, 0.5, 1].flatMap((i) => [-1, 0, 1].map((k): Point => [x + (i * w) / 2, y + (k * d) / 2]));
        if (!spots.every(([u, v]) => inside([u * c - v * s, u * s + v * c], ring))) continue;
        taken.push([x, y, w, d]);
        const n = noise(x * 0.7 + seed, y);
        if (w < 4) {
          if (n < 0.45) g.box(base, x, y, 1.9, 1.3, z - 0.3, z + 0.9, [0.4, 0.41, 0.41], MAT_STEEL);
          else if (n < 0.7) g.box(base, x, y, 2.6, 1.4, z - 0.3, z + 0.4, shade(lamp, 0.7), MAT_STEEL, shade(lamp, 0.85), MAT_EMISSIVE);
          continue;
        }
        // The ridge runs along the longer side; the ends are boarded, with a window.
        const [l, r, near, far, up, rise] = [x - w / 2, x + w / 2, y - d / 2, y + d / 2, z + 0.9, d * (0.3 + 0.08 * n)];
        const tone = shade(color, 0.86 + 0.3 * noise(y + seed, x)), wood = shade(timber, 1.05 + 0.2 * n), over = 0.45, low = up - (over * rise * 2) / d;
        for (const [a, b] of [[near, near - over], [far, far + over]]) {
          g.panel(base, [l, a, z - 0.3], [r, a, z - 0.3], [r, a, up], [l, a, up], wood, MAT_STONE);
          g.panel(base, [l - over, b, low], [r + over, b, low], [r + over, y, up + rise], [l - over, y, up + rise], a === near ? tone : shade(tone, 0.84), MAT_STONE);
        }
        for (const a of [l, r]) {
          g.panel(base, [a, near, z - 0.3], [a, far, z - 0.3], [a, far, up], [a, near, up], wood, MAT_STONE);
          g.tri(base, [a, near, up], [a, far, up], [a, y, up + rise], wood, MAT_STONE);
          if (n > 0.35) g.box(base, a, y, 0.4, d * 0.24, up - 0.5, up + rise * 0.45, shade(lamp, 0.8), MAT_STONE, wood, MAT_STONE);
          else g.box(base, a, y, 0.4, d * 0.2, up - 0.4, up + rise * 0.4, [0.13, 0.15, 0.18], MAT_STONE);
        }
      }
}

/** Cloth over the shop doors, wherever a wall looks out on the open deck. */
function awnings(g: GeoBuilder, f: LocalFrame, ring: Point[], seed: number, z: number) {
  const cloth: RGB[] = [[0.4, 0.14, 0.12], [0.15, 0.26, 0.36], [0.17, 0.3, 0.22], [0.52, 0.42, 0.22], [0.5, 0.48, 0.43]];
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length], { wall, span } = along(g, f, a, b);
    if (span < 5 || noise(seed, i) < 0.3) return;
    const out: Point = [(a[0] + b[0]) / 2 + ((b[1] - a[1]) / span) * 2.6, (a[1] + b[1]) / 2 - ((b[0] - a[0]) / span) * 2.6];
    if (!inside(out, DECK) || BLOCKS.some(([, other]) => inside(out, other))) return;
    const bays = Math.max(1, Math.round(span / 5.4)), bay = span / bays;
    for (let k = 0; k < bays; k++) {
      const [l, r, color] = [k * bay + 0.7, (k + 1) * bay - 0.7, cloth[Math.floor(noise(seed + k, i + 3) * cloth.length)]];
      g.panel(wall, [l, -1.75, z - 0.75], [r, -1.75, z - 0.75], [r, -0.35, z], [l, -0.35, z], color, MAT_STONE);
      g.panel(wall, [l, -1.75, z - 1.05], [r, -1.75, z - 1.05], [r, -1.75, z - 0.75], [l, -1.75, z - 0.75], shade(color, 1.25), MAT_STONE);
    }
  });
}

/** Flags and the crab at the entrance, lamps, benches and flower boxes along the deck. */
function boardwalk(g: GeoBuilder, f: LocalFrame) {
  const steel: RGB = [0.58, 0.59, 0.6], colors: RGB[] = [[0.42, 0.13, 0.12], [0.16, 0.24, 0.42], [0.55, 0.45, 0.2], [0.55, 0.54, 0.5], [0.17, 0.32, 0.23]];
  for (let i = 0; i < 14; i++) {
    const [x, y] = [-26 + i * 8.4, -73.4 + i * 0.32], z = floor(x, y), a = g.lngLatAt(f, x, y);
    g.strutLngLat([...a, z - 1], [...a, z + 11.4], 0.09, steel, MAT_STEEL);
    const wave = 0.3 * Math.sin(i * 2.3), color = colors[(i * 3) % 5];
    g.panel(f, [x + 0.1, y, z + 9.4], [x + 1.4, y + wave, z + 9.3], [x + 1.4, y + wave, z + 11.1], [x + 0.1, y, z + 11.2], color, MAT_STONE);
    g.panel(f, [x + 1.4, y + wave, z + 9.3], [x + 2.8, y - wave, z + 9.35], [x + 2.8, y - wave, z + 11.05], [x + 1.4, y + wave, z + 11.1], shade(color, 0.85), MAT_STONE);
  }
  const lamps: Point[] = [[-30, -72], [-2, -66], [-1, -50], [1.5, -34], [2.5, -11], [0.2, 8.3], [-16, 25.9], [-28, 43], [-39, 60], [-47, 75], [-56, 98], [-62, 111], [-72, 126], [-79, 141], [-86, 168], [-108, 172], [-108, 208], [-133, 196], [-60, 226], [-41, 196], [-41, 163], [-39.5, 118], [-33, 88], [-10, 53], [14, 15], [45, -10], [44, -40], [44.5, -62], [70, -71]];
  for (const [x, y] of lamps) {
    if (BLOCKS.some(([, ring]) => inside([x, y], ring))) continue;
    const z = floor(x, y);
    g.cylinder(f, x, y, 0.12, 0.12, z - 0.2, 0.09, 0.09, z + 4, 6, [0.2, 0.21, 0.22], MAT_STEEL);
    g.dome(f, x, y, 0.3, 0.3, z + 4, 0.5, 3, 8, [0.95, 0.76, 0.5], MAT_EMISSIVE);
  }
  const benches: [number, number, number][] = [[-52.8, 80.2, 125], [-50.3, 76.3, 125], [-47.7, 72.4, 125], [-38.7, 54, 125], [-36.5, 50.8, 125], [-26.4, 37.6, 125], [-38, 170.6, 90], [-37.1, 149.3, 90], [-37.3, 101.3, 90], [51.9, 4.5, 0], [96, -40.8, 10], [67.5, -2.2, 90], [-99.7, 218.3, 35]];
  for (const [x, y, turn] of benches) {
    const b = g.frame(...g.lngLatAt(f, x, y), PLACE[2] + turn), z = floor(x, y);
    g.box(b, 0, -0.14, 1.8, 0.4, z + 0.05, z + 0.48, shade(timber, 1.3), MAT_STONE);
    g.box(b, 0, 0.3, 1.8, 0.16, z + 0.05, z + 0.95, shade(timber, 1.15), MAT_STONE);
  }
  for (const [i, [x, y, w]] of ([[-16, -71, 8], [14, -71.6, 8], [32, -71.2, 8], [58, -70.6, 8], [80, -68.4, 6], [-41, 46.5, 4], [-59, 119, 4], [-107, 205, 5]] as Vec3[]).entries()) {
    if (BLOCKS.some(([, ring]) => inside([x, y], ring))) continue;
    const z = floor(x, y);
    g.box(f, x, y, w, 1.5, z - 0.4, z + 0.55, shade(timber, 0.85), MAT_STONE, [0.12, 0.1, 0.08], MAT_STONE);
    row(g, f, x - w / 2 + 0.3, x + w / 2 - 0.3, y, z + 0.5, i + 2, 0.5);
  }
  // The crab of steel and leaves that meets visitors on the pavement.
  const [cx, cy, red, z] = [-4.1, -78.8, [0.45, 0.14, 0.09] as RGB, -0.4];
  const at = (x: number, y: number, h: number): Vec3 => [...g.lngLatAt(f, cx + x, cy + y), z + h];
  g.cylinder(f, cx, cy, 2.2, 1.6, z - 0.6, 2, 1.4, z + 0.6, 14, [0.3, 0.3, 0.3], MAT_STONE, [0.14, 0.2, 0.1], MAT_FOLIAGE);
  g.dome(f, cx, cy, 1.7, 1, z + 1.5, 0.8, 4, 14, red, MAT_STONE);
  g.cylinder(f, cx, cy, 1, 0.6, z + 0.6, 1.7, 1, z + 1.5, 14, shade(red, 0.8), MAT_STONE);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      g.strutLngLat(at(side * 1.4, 0.5 - i * 0.3, 1.4), at(side * (2.5 + 0.1 * i), 0.8 - i * 0.6, 1.9), 0.13, red, MAT_STONE);
      g.strutLngLat(at(side * (2.5 + 0.1 * i), 0.8 - i * 0.6, 1.9), at(side * (2.8 + 0.2 * i), 1.1 - i * 0.85, 0.2), 0.12, red, MAT_STONE);
    }
    g.strutLngLat(at(side * 1.2, -0.7, 1.7), at(side * 1.9, -1.5, 2.4), 0.17, red, MAT_STONE);
    g.dome(f, cx + side * 1.75, cy - 1.6, 0.55, 0.32, z + 2.4, 0.95, 3, 8, red, MAT_STONE);
  }
}

function shops(g: GeoBuilder) {
  const f = g.frame(...PLACE);
  boards(g, f);
  boardwalk(g, f);
  BLOCKS.forEach(([lean, ring], i) => {
    const wood = shade(timber, 0.9 + 0.22 * noise(i, 3)), up = 0.16 * ((i * 3) % 7), top = 13.3 + up;
    ring.forEach((a, k) => {
      const b = ring[(k + 1) % ring.length];
      g.panel(f, [...a, -3], [...b, -3], [...b, -0.9], [...a, -0.9], shade(wood, 0.8), MAT_STONE);
    });
    facade(g, f, ring, [-0.9, 5.2 + up], 5.4, 1, { color: wood, wide: 0.62, tall: i % 4 === 2 ? 0.54 : 0.46, lit: 0.7, lamp, deep: 0.3 });
    facade(g, f, ring, [5.2 + up, top], 4.8, 1, { color: shade(wood, 1.08), wide: 0.42, tall: 0.42, lit: 0.3, lamp, deep: 0.3 });
    // A shingled roof leans in from the eaves round a flat middle.
    const [eave, inner] = [grow(ring, 0.7), grow(ring, -lean)], ridge = top + 2.1;
    eave.forEach((a, k) => {
      const n = (k + 1) % eave.length, b = eave[n], [c, d] = [inner[n], inner[k]];
      const way = Math.atan2(b[1] - a[1], b[0] - a[0]);
      g.panel(f, [...a, top - 0.35], [...b, top - 0.35], [...c, ridge], [...d, ridge], shade(shingle, 0.95 + 0.16 * Math.sin(way)), MAT_STONE);
    });
    g.flatPoly(f, inner, ridge, shade(shingle, 0.8), MAT_STONE);
    gables(g, f, inner, ridge, i, ROOFS[i % ROOFS.length]);
    awnings(g, f, ring, i, 3.6 + up);
  });
}

function carousel(g: GeoBuilder) {
  const f = g.frame(...g.lngLatAt(g.frame(...PLACE), -86.2, 154.7), 0), gold: RGB = [0.58, 0.45, 0.24], cream: RGB = [0.56, 0.52, 0.45];
  const ring = (r: number, z0: number, z1: number, color: RGB, mat = MAT_STONE, r1 = r) => g.cylinder(f, 0, 0, r, r, z0, r1, r1, z1, 24, color, mat, color, mat);
  ring(6, -3, 0.5, shade(cream, 0.6));
  ring(1.9, 0.5, 9.1, gold);
  for (const [z, r] of [[0.5, 5.4], [5.2, 5.1]]) {
    for (let i = 0; i < 12; i++) {
      const t = (i / 12) * Math.PI * 2;
      g.cylinder(f, r * Math.cos(t), r * Math.sin(t), 0.13, 0.13, z, 0.13, 0.13, z + 4.1, 6, gold, MAT_STEEL);
      // A horse on every pole of the inner ring.
      const [u, h] = [t + 0.26, z + 1.2 + 0.4 * Math.sin(i * 2.1)], horse = g.frame(...g.lngLatAt(f, 3.7 * Math.cos(u), 3.7 * Math.sin(u)), (u * 180) / Math.PI + 90);
      const coat = shade([[0.6, 0.58, 0.54], [0.3, 0.22, 0.17], [0.46, 0.36, 0.26]][i % 3] as RGB, 1);
      g.box(horse, 0, 0, 1.25, 0.42, h, h + 0.5, coat, MAT_STONE);
      g.frustum(horse, 0.68, 0, 0.42, 0.3, h + 0.3, 0.5, 0.26, h + 1.15, coat, MAT_STONE);
      g.cylinder(horse, 0, 0, 0.05, 0.05, z, 0.05, 0.05, z + 4.1, 5, gold, MAT_STEEL);
    }
    ring(r + 0.5, z + 4.1, z + 4.7, cream);
    ring(r + 0.25, z + 3.85, z + 4.1, lamp, MAT_EMISSIVE);
  }
  for (let i = 0; i < 24; i++) {
    const [t, u] = [(i / 24) * Math.PI * 2, ((i + 1) / 24) * Math.PI * 2], stripe: RGB = i % 2 ? [0.52, 0.49, 0.44] : [0.36, 0.15, 0.14];
    g.tri(f, [5.9 * Math.cos(t), 5.9 * Math.sin(t), 9.9], [5.9 * Math.cos(u), 5.9 * Math.sin(u), 9.9], [0, 0, 13.4], stripe, MAT_STONE);
  }
  g.cylinder(f, 0, 0, 0.35, 0.35, 13.2, 0.03, 0.03, 15, 8, gold, MAT_STEEL);
}

/** Docks with fingers and berths on the east side, inside their breakwater. */
function marina(g: GeoBuilder) {
  const f = g.frame(...PLACE), dock: RGB = [0.4, 0.38, 0.35];
  const wall: Point[][] = [[[214.6, -6.2], [87.3, 250.2]], [[87.3, 250.2], [-42, 249.6]], [[-171, 199.3], [-260.5, 109.3]]];
  wall.forEach(([a, b], i) => {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]), w = g.frame(...g.lngLatAt(f, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2), PLACE[2] + (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI);
    g.box(w, 0, 0, long, 1.6, 0.1, 2.3 - 0.2 * i, shade(dock, 0.75), MAT_STONE);
  });
  // I and J docks, for small boats on the west side, and two of Pier 41's gates.
  for (const [k, [a, b]] of ([[[-151.6, 59.4], [-99, 95.9]], [[-103.9, 21.6], [-66.9, 48.4]]] as Point[][]).entries()) {
    const { wall: w, span } = along(g, f, a, b);
    g.box(w, span / 2, 0, span, 1.8, 0.1, 0.7, dock, MAT_STONE);
    for (let x = 4, i = 0; x < span - 5; x += 7.6, i++) for (const s of [-1, 1]) {
      g.box(w, x, s * 5.3, 0.8, 8.2, 0.1, 0.5, dock, MAT_STONE);
      if (noise(i + k, s + 4) < 0.7) boat(g, w, x + 3.6, s * 1.5, s, 0.35 * noise(i * 3, k + s));
    }
  }
  for (const [x, y] of [[-65.3, -34.3], [-104.5, -33.5]]) g.box(g.frame(...g.lngLatAt(f, x, y), PLACE[2] + 45), 0, 0, 6, 19, 0.1, 1.1, shade(dock, 0.85), MAT_STONE);
  const lines: [number, number, number][] = [[29, 163, 36], [-12, 138, 78], [-30, 114, 125.7], [-32, 91, 182.2], [-36, 80, 236]];
  lines.forEach(([from, to, y], k) => {
    g.box(f, (from + to) / 2, y, to - from, 2, 0.1, 0.7, dock, MAT_STONE);
    for (let x = from + 3, i = 0; x < to - 4; x += 9.4, i++) for (const s of [-1, 1]) {
      if (k === 4 && s > 0) continue;
      g.box(f, x, y + s * 7, 1, 11.6, 0.1, 0.5, dock, MAT_STONE);
      for (const d of [2.6, 6.8]) if (noise(i * 7 + d, k * 3 + s) < 0.72) boat(g, f, x + d, y + s * 1.8, s, noise(i + d, k + s * 5));
    }
  });
}

function boat(g: GeoBuilder, f: LocalFrame, x: number, y: number, s: number, n: number) {
  const [long, half] = [8 + 3.4 * n, 1.25 + 0.3 * n], hull = shade(n > 0.86 ? [0.2, 0.26, 0.36] : [0.6, 0.6, 0.58], 0.8 + 0.3 * n);
  const at = (px: number, py: number, z: number): Vec3 => [x + px * half, y + s * py * long, z];
  const rail: Point[] = [[-0.8, 0], [0.8, 0], [1, 0.45], [0.62, 0.8], [0, 1], [-0.62, 0.8], [-1, 0.45]];
  rail.forEach((a, i) => {
    const b = rail[(i + 1) % rail.length];
    g.panel(f, at(a[0] * 0.8, a[1] * 0.94, 0.1), at(b[0] * 0.8, b[1] * 0.94, 0.1), at(b[0], b[1], 1.25), at(a[0], a[1], 1.25), hull, MAT_STONE);
    if (i > 0 && i < 6) g.tri(f, at(rail[0][0], 0, 1.1), at(a[0], a[1], 1.1), at(b[0], b[1], 1.1), shade(hull, 0.85), MAT_STONE);
  });
  g.box(f, x, y + s * long * 0.42, half * 1.1, long * 0.36, 1.1, n < 0.6 ? 1.8 : 2.6, shade(hull, n < 0.6 ? 1.06 : 0.75), MAT_STONE);
  if (n > 0.6) return;
  const mast = y + s * long * 0.56;
  g.strutLngLat([...g.lngLatAt(f, x, mast), 1.6], [...g.lngLatAt(f, x, mast), 11 + 5 * n], 0.055, [0.62, 0.62, 0.62], MAT_STEEL);
  g.strutLngLat([...g.lngLatAt(f, x, mast), 2.9], [...g.lngLatAt(f, x, y + s * long * 0.16), 2.8], 0.12, [[0.2, 0.26, 0.38], [0.5, 0.48, 0.44]][n < 0.3 ? 0 : 1] as RGB, MAT_STONE);
}

function seaLions(g: GeoBuilder) {
  const f = g.frame(...g.lngLatAt(g.frame(...PLACE), -164.4, 133.1), 35), deck: RGB = [0.42, 0.39, 0.34];
  for (let i = -3; i <= 3; i++) for (const row of [-1, 0, 1]) {
    const [x, y] = [i * 5.1, row * 6.4];
    g.box(f, x, y, 3.8, 4.8, 0.15, 0.85, shade(deck, 0.85 + 0.25 * noise(i, row)), MAT_STONE);
    const many = Math.floor(7 * noise(i + 9, row + 4)) + (row ? 1 : 3);
    for (let k = 0; k < many; k++) {
      const [px, py] = [x - 1.2 + (k % 3) * 1.2, y - 1.5 + Math.floor(k / 3) * 1.3], turn = 360 * noise(k + i * 5, row + 7), long = 1 + 0.5 * noise(k, i);
      if (py > y + 2) continue;
      const lion = g.frame(...g.lngLatAt(f, px, py), turn), coat = shade([0.3, 0.215, 0.15], 0.75 + 0.7 * noise(k + 3, i + row));
      g.dome(lion, 0, 0, long * 0.75, 0.34, 0.85, 0.5, 2, 7, coat, MAT_FOLIAGE);
      if (noise(k, row + i) < 0.45) {
        g.cylinder(lion, long * 0.45, 0, 0.24, 0.24, 1.05, 0.15, 0.15, 1.75, 6, coat, MAT_FOLIAGE);
        g.dome(lion, long * 0.45 + 0.1, 0, 0.27, 0.16, 1.7, 0.26, 2, 6, coat, MAT_FOLIAGE);
      }
    }
  }
}
