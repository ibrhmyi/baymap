import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB, Vec3 } from "./landmarks3d";
import { along, band, facade, noise, shade } from "./masonry";
import { MAT_EMISSIVE, MAT_STEEL, MAT_STONE, MAT_TERRACOTTA } from "./materials";

/**
 * The Contemporary Jewish Museum on Jessie Square: Willis Polk's brick power
 * substation of 1907 and the dark blue steel cube Daniel Libeskind drove into
 * it in 2008. Known: the cube is tilted, clad in stainless steel that shifts in
 * colour, and lit by 36 diamond windows; a second blue bar slants through the
 * old hall; the brick front with its skylights was kept. The museum closed in
 * December 2024 and has put the building up for sale; it still stands. Guessed:
 * the lean of the cube, its height of about 20 m, the front's five bays.
 */
export const jewishMuseum: typeof LANDMARK_BUILDERS = [["Contemporary Jewish Museum", museum]];

const brick: RGB = [0.4, 0.235, 0.18];
const cream: RGB = [0.6, 0.55, 0.47];
const blue: RGB = [0.1, 0.17, 0.36];

function museum(g: GeoBuilder) {
  const f = g.frame(-122.4023, 37.7848, 45);
  // The substation: brick over a stone foot, cream terracotta at the top.
  const hall: Point[] = [[-10, 168.5], [51.5, 168.5], [51.5, 194.6], [-10, 194.6]];
  facade(g, f, hall, [2.2, 11.6], 12.3, 1, { color: brick, mat: MAT_TERRACOTTA, wide: 0.46, tall: 0.88, deep: 0.35, arch: true, lit: 0.35, glass: [0.12, 0.13, 0.15] });
  band(g, f, hall, 0.2, -2, 2.2, shade(cream, 0.72));
  band(g, f, hall, 0.25, 11.6, 12.3, cream);
  band(g, f, hall, 0, 12.3, 14.2, brick, MAT_TERRACOTTA);
  band(g, f, hall, 0.7, 14.2, 14.7, cream);
  g.box(f, 20.75, 181.55, 61.7, 26.3, 14.2, 14.95, shade(cream, 0.8), MAT_STONE, [0.27, 0.27, 0.27], MAT_STONE);
  const { wall, span } = along(g, f, [-10, 168.5], [51.5, 168.5]);
  // Terracotta round each arch, and a small door with a pediment.
  for (let i = 0; i < 5; i++) {
    const mid = (i + 0.5) * (span / 5), [r0, r1] = [3.16, 3.78];
    for (let k = 0; k < 10; k++) {
      const p = (r: number, n: number): Vec3 => [mid + r * Math.cos((Math.PI * n) / 10), -0.22, 7.55 + r * Math.sin((Math.PI * n) / 10)];
      g.panel(wall, p(r0, k), p(r1, k), p(r1, k + 1), p(r0, k + 1), shade(cream, k % 2 ? 1 : 0.9), MAT_STONE);
    }
    for (const s of [3.16, -3.78]) g.panel(wall, [mid + s, -0.22, 2.4], [mid + s + 0.62, -0.22, 2.4], [mid + s + 0.62, -0.22, 7.55], [mid + s, -0.22, 7.55], cream, MAT_STONE);
  }
  // Skylights stand along the ridge of the old roof.
  g.box(f, 24, 179, 46, 7, 14.7, 16, [0.3, 0.3, 0.31], MAT_STONE, [0.34, 0.35, 0.36], MAT_STONE);
  for (let i = 0; i < 12; i++) g.box(f, 3 + i * 3.7, 179, 2.9, 5.4, 16, 16.35, [0.4, 0.42, 0.44], MAT_STEEL, shade([0.75, 0.62, 0.42], 0.5 + 0.3 * noise(i)), MAT_EMISSIVE);

  // "Yud", the cube: no edge upright, no two corners of its roof level.
  const foot: Vec3[] = [[-34.8, 162.9, -2], [-9.4, 166.4, -2], [-9.2, 195.4, -2], [-34.6, 194.4, -2]];
  const top: Vec3[] = [[-38.2, 160.2, 20.6], [-11.4, 161.6, 17.4], [-6.4, 192.6, 15.4], [-33.6, 194, 18.9]];
  skew(g, f, foot, top, 9, 0);
  // "Chet", the bar that slants through the hall and out of its roof.
  skew(g, f, [[-8, 184, 13], [40, 186.4, 13], [40, 193.2, 13], [-8, 191.6, 13]], [[-9.4, 183, 18.6], [43, 185.6, 15.4], [42, 194.8, 16.6], [-8.6, 192.8, 19.4]], 14, 40);
  // Diamonds of light, each a square turned on its corner.
  const face = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, out: Point, rows: number, columns: number, seed: number) => {
    for (let i = 0; i < columns; i++)
      for (let k = 0; k < rows; k++) {
        const [u, v] = [(i + 0.5 + 0.22 * (k % 2)) / (columns + 0.3), 0.44 + (0.46 * (k + 0.5)) / rows];
        const at = (du: number, dv: number) => [0, 1, 2].map((n) => {
          const [s, t] = [u + du, v + dv];
          return (a[n] * (1 - s) + b[n] * s) * (1 - t) + (d[n] * (1 - s) + c[n] * s) * t + (out[n] ?? 0);
        }) as unknown as Vec3;
        const [w, h] = [0.36 / columns, 0.17 / rows];
        g.panel(f, at(0, -h), at(w, 0), at(0, h), at(-w, 0), shade([0.95, 0.8, 0.56], 0.55 + 0.4 * noise(i + seed, k)), MAT_EMISSIVE);
      }
  };
  face(foot[0], foot[1], top[1], top[0], [0, -0.22], 3, 5, 0);
  face(foot[3], foot[0], top[0], top[3], [-0.22, 0], 3, 4, 20);
  face(foot[2], foot[3], top[3], top[2], [0, 0.22], 2, 3, 60);
}

/** A leaning box in steel sheets laid on the diagonal, each its own blue. */
function skew(g: GeoBuilder, f: LocalFrame, foot: Vec3[], top: Vec3[], across: number, seed: number) {
  const mix = (a: Vec3, b: Vec3, t: number) => a.map((v, i) => v + (b[i] - v) * t) as unknown as Vec3;
  const sheet = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, columns: number, rows: number, key: number) => {
    for (let i = 0; i < columns; i++)
      for (let k = 0; k < rows; k++) {
        const at = (u: number, v: number) => mix(mix(a, b, u / columns), mix(d, c, u / columns), v / rows);
        const [p, q, r, s] = [at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1)];
        const tone = (n: number) => {
          const v = noise(i + n * 31 + key, k + seed);
          return [blue[0] * (0.7 + 0.9 * v), blue[1] * (0.72 + 0.62 * v), blue[2] * (0.72 + 0.5 * v)] as RGB;
        };
        if ((i + k) % 2) { g.tri(f, p, q, r, tone(0), MAT_STEEL); g.tri(f, p, r, s, tone(1), MAT_STEEL); }
        else { g.tri(f, p, q, s, tone(0), MAT_STEEL); g.tri(f, q, r, s, tone(1), MAT_STEEL); }
      }
  };
  for (let i = 0; i < 4; i++) {
    const n = (i + 1) % 4, wide = Math.hypot(foot[n][0] - foot[i][0], foot[n][1] - foot[i][1]);
    sheet(foot[i], foot[n], top[n], top[i], Math.max(2, Math.round((across * wide) / 27)), Math.round((top[i][2] - foot[i][2]) / 2.6), i * 7);
  }
  sheet(top[0], top[1], top[2], top[3], across, 8, 50);
}
