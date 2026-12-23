import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB, Vec3 } from "./landmarks3d";
import { MAT_CONCRETE, MAT_EMISSIVE, MAT_STEEL, MAT_STONE } from "./materials";

/**
 * The Lefty O'Doul Bridge, which carries Third Street over Mission Creek
 * beside the ballpark. Joseph Strauss's firm built it in 1933, as it then built
 * the Golden Gate Bridge. Known: a single riveted leaf of about 44 m that
 * lifts, a heel trunnion bascule with its concrete counterweight, machinery and
 * the two small houses of its operator and its watchman, both still there (San
 * Francisco landmark 194), five lanes, and an outline, walkways and houses that
 * OpenStreetMap maps, one with a pyramid roof. Guessed: the truss's heights and
 * panels, the counterweight's size and the houses' finish.
 */
export const bascule: typeof LANDMARK_BUILDERS = [["Lefty O'Doul Bridge", build]];

const steel: RGB = [0.4, 0.44, 0.45];
const pale: RGB = [0.52, 0.56, 0.57];
const concrete: RGB = [0.56, 0.55, 0.53];
const plaster: RGB = [0.6, 0.58, 0.52];
const tiles: RGB = [0.3, 0.19, 0.15];
const pane: RGB = [0.1, 0.14, 0.18];
const asphalt: RGB = [0.15, 0.155, 0.165];
const lamp: RGB = [1, 0.8, 0.54];
const ROAD = 4.1, LEAF = 44.4, SIDE = 9.7;

function build(g: GeoBuilder) {
  // From the south bank to the north, x along Third Street.
  const base = g.frame(-122.389915, 37.778358, 5);
  const f = g.frame(...g.lngLatAt(base, -33.3, -196.7), 122.5);
  const beam = (a: Vec3, b: Vec3, r: number, color = steel) =>
    g.strutLngLat([...g.lngLatAt(f, a[0], a[1]), ROAD + a[2]], [...g.lngLatAt(f, b[0], b[1]), ROAD + b[2]], r, color, MAT_STEEL);

  // Roadway: open steel grid on the leaf, asphalt over the machinery.
  g.box(f, LEAF / 2, 0, LEAF, 18.4, ROAD - 0.5, ROAD, steel, MAT_STEEL, [0.2, 0.21, 0.22], MAT_STONE);
  g.box(f, 59.3, 0, 29.2, 18.4, ROAD - 1, ROAD, concrete, MAT_CONCRETE, asphalt, MAT_STONE);
  for (const x of [-4, 78]) g.box(f, x, 0, 7.6, 24, -1, ROAD - 0.08, concrete, MAT_CONCRETE, asphalt, MAT_STONE);
  // Both ends run out to the street.
  g.ramp(f, -24, -8, 0, 24, [1, 1], [3.1, ROAD - 0.08], asphalt, MAT_STONE);
  g.ramp(f, 82, 94, 0, 24, [1, 1], [ROAD - 0.08, 3.6], asphalt, MAT_STONE);
  g.box(f, 59, 0, 26, 21, -2, ROAD - 1.3, concrete, MAT_CONCRETE);
  for (const y of [-5.4, -1.8, 1.8, 5.4])
    for (let x = 2; x < 72; x += 6) g.box(f, x, y, 2.6, 0.22, ROAD, ROAD + 0.2, [0.62, 0.61, 0.56]);

  const panels = 8, step = LEAF / panels;
  const top = (i: number) => (i === 0 ? 0.8 : 6 + 0.9 * i);
  for (const s of [-1, 1]) {
    const y = s * SIDE;
    beam([0, y, 0.2], [LEAF, y, 0.2], 0.42);
    for (let i = 0; i < panels; i++) {
      const [x0, x1] = [i * step, (i + 1) * step];
      beam([x0, y, top(i)], [x1, y, top(i + 1)], 0.42);
      beam([x1, y, 0.5], [x1, y, top(i + 1)], 0.24, pale);
      if (i) beam(i % 2 ? [x0, y, top(i)] : [x0, y, 0.4], i % 2 ? [x1, y, 0.4] : [x1, y, top(i + 1)], 0.27, pale);
    }
    // Walkways hang outside the trusses on brackets, behind railings.
    g.box(f, 34, s * 11.5, 80, 2.4, ROAD - 0.1, ROAD + 0.16, steel, MAT_STEEL, [0.33, 0.26, 0.2], MAT_STONE);
    for (const z of [0.7, 1.35]) g.panel(f, [-6, s * 12.6, ROAD + z], [74, s * 12.6, ROAD + z], [74, s * 12.6, ROAD + z + 0.1], [-6, s * 12.6, ROAD + z + 0.1], pale, MAT_STEEL);
    for (let x = -6; x <= 74; x += 2) g.cylinder(f, x, s * 12.6, 0.05, 0.05, ROAD + 0.1, 0.05, 0.05, ROAD + 1.45, 3, pale, MAT_STEEL);

    // The trunnion tower: an upright frame, braced back towards the bank.
    const pin: Vec3 = [54, y, 15.4];
    beam([LEAF + 1.4, y, 0], pin, 0.55);
    beam([56, y, 0], pin, 0.55);
    beam([70, y, 0], pin, 0.5);
    beam([LEAF + 5.2, y, 6], [56, y, 6], 0.28, pale);
    beam([56, y, 6], [64, y, 6], 0.28, pale);
    beam([56, y, 0.4], [63.6, y, 6.2], 0.24, pale);
    // The counterweight's arms turn on the tower and are linked to the leaf.
    const tail: Vec3 = [66.5, y, 13.6];
    const nose: Vec3 = [46.6, y, 18.6];
    beam(nose, tail, 0.5);
    beam([56.6, y, 20.6], nose, 0.36);
    beam([56.6, y, 20.6], tail, 0.36);
    beam(pin, [56.6, y, 20.6], 0.36);
    beam(nose, [LEAF - 0.2, y, top(8)], 0.34, pale);
    for (const [x, z, r] of [[pin[0], pin[2], 1.15], [LEAF, 0.4, 0.95]]) wheel(y, s, x, z, r);
  }
  // The concrete counterweight fills the width of the street.
  const block: Point[] = [[61.4, 8.6], [70.6, 7.4], [72.4, 11.6], [70.2, 17], [62.6, 18.2]];
  const w = SIDE - 0.42;
  block.forEach(([x, z], i) => {
    const [u, v] = block[(i + 1) % block.length];
    g.panel(f, [x, -w, ROAD + z], [x, w, ROAD + z], [u, w, ROAD + v], [u, -w, ROAD + v], concrete, MAT_CONCRETE);
    if (i > 1) for (const s of [-1, 1]) {
      const p = [block[0], block[i - 1], block[i]].map(([a, b]): Vec3 => [a, s * w, ROAD + b]);
      g.tri(f, p[0], p[1], p[2], concrete, MAT_CONCRETE);
    }
  });
  // Portal and sway frames across the road, clear of tall trucks.
  for (let i = 1; i <= panels; i++) {
    beam([i * step, -SIDE, top(i)], [i * step, SIDE, top(i)], 0.26, pale);
    if (i === 1 || i % 2 === 0) beam([i * step, -SIDE, top(i) - 1.4], [i * step, SIDE, top(i) - 1.4], 0.2, pale);
    if (i < panels) {
      beam([i * step, -SIDE, top(i)], [(i + 1) * step, 0, top(i + 1)], 0.16, pale);
      beam([i * step, SIDE, top(i)], [(i + 1) * step, 0, top(i + 1)], 0.16, pale);
    }
  }
  beam([54, -SIDE, 15.4], [54, SIDE, 15.4], 0.6);
  beam([56.6, -SIDE, 20.6], [56.6, SIDE, 20.6], 0.3);
  beam([46.6, -SIDE, 18.6], [46.6, SIDE, 18.6], 0.3);

  // The watchman's house at the north end, the operator's at the south, which
  // stands round the plain block that the city's own data gives it.
  house(g.frame(...g.lngLatAt(f, 60, -16), 122.5), 6, 5.2, -1, ROAD + 5);
  house(g.frame(...g.lngLatAt(base, -14.4, -198.1), 33.4), 9.1, 9.1, 1, 11.7);
  for (const [x, y] of [[6, 1], [6, -1], [28, 1], [28, -1], [50, 1], [50, -1], [74, 1], [74, -1]]) {
    g.cylinder(f, x, y * 10.75, 0.09, 0.09, ROAD + 0.1, 0.06, 0.06, ROAD + 5.4, 3, pale, MAT_STEEL);
    g.box(f, x, y * 10.75, 0.42, 0.42, ROAD + 5.4, ROAD + 5.95, lamp, MAT_EMISSIVE, steel);
  }
  // Red over the channel for boats while the leaf is down.
  for (const s of [-1, 1]) g.box(f, LEAF / 2, s * 13, 0.35, 0.35, ROAD - 0.9, ROAD - 0.4, [0.9, 0.12, 0.08], MAT_EMISSIVE);

  function house(h: LocalFrame, w: number, d: number, z0: number, z1: number) {
    g.box(h, 0, 0, w, d, z0, z1, plaster, MAT_STONE);
    g.box(h, 0, 0, w + 0.5, d + 0.5, ROAD - 0.3, ROAD + 0.5, concrete, MAT_STONE);
    const sill = z1 - 2.2, gap = 0.17;
    for (const s of [-1, 1]) {
      for (let i = -1; i <= 1; i++) {
        const u = (i * w) / 3.3, v = (i * d) / 3.3, q = Math.min(w, d) * 0.115;
        const [y, x] = [s * (d / 2 + gap), s * (w / 2 + gap)];
        g.panel(h, [u + s * q, y, sill], [u - s * q, y, sill], [u - s * q, y, z1 - 0.6], [u + s * q, y, z1 - 0.6], i ? pane : lamp, i ? MAT_STONE : MAT_EMISSIVE);
        g.panel(h, [x, v - s * q, sill], [x, v + s * q, sill], [x, v + s * q, z1 - 0.6], [x, v - s * q, z1 - 0.6], i ? pane : lamp, i ? MAT_STONE : MAT_EMISSIVE);
      }
    }
    g.box(h, 0, 0, w + 1.1, d + 1.1, z1, z1 + 0.25, plaster, MAT_STONE);
    g.frustum(h, 0, 0, w + 0.8, d + 0.8, z1 + 0.25, 0.3, 0.3, z1 + 0.25 + w * 0.3, tiles, MAT_STONE);
  }

  function wheel(y: number, s: number, x: number, z: number, r: number) {
    const at = (a: number, out: number): Vec3 => [x + Math.cos(a) * r, y + s * out, ROAD + z + Math.sin(a) * r];
    for (let k = 0; k < 14; k++) {
      const [a, b] = [k, k + 1].map((n) => (n / 14) * Math.PI * 2);
      g.panel(f, at(a, 0.4), at(b, 0.4), at(b, 0.8), at(a, 0.8), steel, MAT_STEEL);
      g.tri(f, at(a, 0.8), at(b, 0.8), [x, y + s * 0.8, ROAD + z], pale, MAT_STEEL);
    }
  }
}
