import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, RGB } from "./landmarks3d";
import { along, band, bar, facade, openings, shade, stairs } from "./masonry";
import { MAT_EMISSIVE, MAT_STEEL, MAT_STONE, MAT_TERRACOTTA } from "./materials";

/**
 * Old Saint Mary's Cathedral of 1854 at California Street and Grant Avenue, by
 * William Craine and Thomas England: Gothic Revival in brick over granite, with
 * a tower of 27 m and a clock above "Son, observe the time and fly from evil".
 * Known: those and the outline. Guessed: windows, buttresses, doors, pinnacles
 * and the pitch of the roof. The parish house behind stays grey.
 */
export const oldSaintMarys: typeof LANDMARK_BUILDERS = [["Old Saint Mary's Cathedral", church]];

const brick: RGB = [0.37, 0.215, 0.165];
const granite: RGB = [0.45, 0.43, 0.39];
const slate: RGB = [0.2, 0.205, 0.22];

function church(g: GeoBuilder) {
  const f = g.frame(-122.4058, 37.7927, 9);
  const nave: Point[] = [[-9.95, -5], [18.25, -5], [18.25, 0.65], [14.3, 0.65], [14.3, 24.2], [-7.55, 24.2], [-7.55, 0.35], [-9.95, 0.35]];
  const lights = { color: brick, mat: MAT_TERRACOTTA, arch: true, deep: 0.4, lamp: [0.8, 0.52, 0.3] as RGB, glass: [0.1, 0.1, 0.14] as RGB };
  g.prism(f, nave.map(([x, y]) => [x + Math.sign(x - 3.4) * 0.3, y < 1 ? y - 0.3 * Math.sign(1 - y) * (y < 0 ? 1 : -1) : y]), -5, 1.2, granite, MAT_STONE, granite, MAT_STONE);
  facade(g, f, nave, [1.2, 6.6], 3.6, 1, { ...lights, wide: 0.3, tall: 0.6, lit: 0.3 });
  facade(g, f, nave, [6.6, 17.9], 3.6, 1, { ...lights, wide: 0.4, tall: 0.8, lit: 0.55 });
  band(g, f, nave, 0.3, 17.9, 18.4, granite);
  g.prism(f, nave, 18.4, 19.3, brick, MAT_TERRACOTTA, slate, MAT_STONE);

  // Buttresses in steps between the windows of the two long sides.
  for (const [a, b, from] of [[nave[3], nave[4], -0.4], [nave[5], nave[6], 0.4]] as [Point, Point, number][]) {
    const { wall, span } = along(g, f, a, b), n = Math.round(span / 3.6);
    for (let i = 1; i < n; i++) {
      const x = from + (i / n) * span;
      bar(g, wall, [x - 0.5, x + 0.5], [-6, 9.3], 1.1, shade(brick, 1.05), MAT_TERRACOTTA);
      bar(g, wall, [x - 0.3, x + 0.3], [9.5, 17.95], 0.65, shade(brick, 1.05), MAT_TERRACOTTA);
      bar(g, wall, [x - 0.7, x + 0.7], [9.1, 9.7], 1.3, granite);
    }
  }
  // The slate roof between two gables.
  const [mid, half, eave, ridge] = [3.38, 10.5, 19.25, 24.2];
  for (const s of [-1, 1]) g.panel(f, [mid + s * half, 0.25, eave], [mid + s * half, 24, eave], [mid, 24, ridge], [mid, 0.25, ridge], shade(slate, s > 0 ? 1.12 : 0.95), MAT_STONE);
  for (const y of [0.25, 24]) g.tri(f, [mid - half, y, eave], [mid + half, y, eave], [mid, y, ridge], brick, MAT_TERRACOTTA);

  // The tower stands in front, square to the street.
  const [x0, x1, y0, y1] = [-0.72, 7.11, -8.2, -0.6], tower: Point[] = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  g.prism(f, [[x0 - 0.3, y0 - 0.3], [x1 + 0.3, y0 - 0.3], [x1 + 0.3, y1], [x0 - 0.3, y1]], -5, 1.6, granite, MAT_STONE, granite, MAT_STONE);
  const front = g.frame(...g.lngLatAt(f, x0, y0 + 0.4), 9), wide = x1 - x0;
  openings(g, front, [0, wide], [1.6, 8.4], { ...lights, columns: 1, rows: 1, wide: 0.42, tall: 0.86, lit: 1 });
  openings(g, front, [0, wide], [8.4, 17.6], { ...lights, columns: 1, rows: 1, wide: 0.34, tall: 0.8, lit: 0.9 });
  for (const [a, b] of [[tower[1], tower[2]], [tower[3], tower[0]]]) {
    const { wall, span } = along(g, f, a, b);
    g.panel(wall, [0, 0, 1.6], [span, 0, 1.6], [span, 0, 17.6], [0, 0, 17.6], brick, MAT_TERRACOTTA);
  }
  band(g, f, tower, 0.3, 17.6, 18.2, granite);
  g.prism(f, tower, 18.2, 21.9, brick, MAT_TERRACOTTA, brick, MAT_TERRACOTTA);
  band(g, f, tower, 0.25, 21.9, 22.3, granite);
  facade(g, f, tower, [22.3, 27.2], 3.6, 1, { ...lights, wide: 0.42, tall: 0.84, lit: 0, glass: [0.06, 0.06, 0.07] });
  band(g, f, tower, 0.4, 27.2, 27.9, granite);
  tower.forEach((a, i) => {
    const b = tower[(i + 1) % 4], { wall, span } = along(g, f, a, b);
    // A clock on each side but the back, with the line of scripture in stone below the front one.
    const clock = Array.from({ length: 24 }, (_, k) => [span / 2 + 1.25 * Math.cos((k * Math.PI) / 12), 20.25 + 1.25 * Math.sin((k * Math.PI) / 12)]);
    if (i !== 2) clock.forEach(([x, z], k) => {
      const [u, v] = clock[(k + 1) % 24], out = (n: number, at: number) => at + (n - at) * 1.16;
      g.tri(wall, [span / 2, -0.22, 20.25], [x, -0.22, z], [u, -0.22, v], [0.78, 0.7, 0.52], MAT_EMISSIVE);
      g.panel(wall, [x, -0.3, z], [u, -0.3, v], [out(u, span / 2), -0.3, out(v, 20.25)], [out(x, span / 2), -0.3, out(z, 20.25)], granite, MAT_STONE);
    });
    if (i !== 2) for (const [x, z] of [[0.62, 0.42], [-0.12, 0.98]]) {
      const long = Math.hypot(x, z), [px, pz] = [(-z / long) * 0.07, (x / long) * 0.07];
      g.panel(wall, [span / 2 - px, -0.4, 20.25 - pz], [span / 2 + px, -0.4, 20.25 + pz], [span / 2 + x + px, -0.4, 20.25 + z + pz], [span / 2 + x - px, -0.4, 20.25 + z - pz], [0.07, 0.07, 0.07], MAT_STONE);
    }
    if (!i) bar(g, wall, [1.2, span - 1.2], [18.42, 18.9], 0.15, shade(granite, 1.2));
    for (let k = 0; k < 4; k++) g.box(wall, 1.6 + (k * (span - 3.2)) / 3, 0.35, 0.9, 0.5, 27.9, 28.7, brick, MAT_TERRACOTTA, granite, MAT_STONE);
    g.box(f, a[0], a[1], 1.2, 1.2, -5, 27.2, shade(brick, 1.06), MAT_TERRACOTTA);
    g.box(f, a[0], a[1], 0.95, 0.95, 27.9, 29, granite, MAT_STONE);
    g.frustum(f, a[0], a[1], 1.1, 1.1, 29, 0.1, 0.1, 31.4, shade(granite, 1.1), MAT_STONE);
    g.box(f, a[0], a[1], 0.1, 0.1, 31.3, 32.3, [0.55, 0.45, 0.25], MAT_STEEL);
  });
  // Steps from California Street to the doors.
  const up = g.frame(...g.lngLatAt(f, (x0 + x1) / 2, y0 - 2.4), 9);
  stairs(g, up, [-2.6, 2.6], [0, 2], [0.4, 1.7], 6, shade(granite, 0.9), -4);
}
