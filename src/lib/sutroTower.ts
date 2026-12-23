import type { GeoBuilder, RGB, Vec3 } from "./landmarks3d";
import { MAT_CONCRETE, MAT_EMISSIVE, MAT_STEEL, MAT_STONE } from "./materials";

/**
 * Sutro Tower. Known: legs 150 feet apart on the ground, 60 at the waist and
 * 100 under the antennas, the top platform at 762 feet and the spires at 977
 * (Wikipedia); levels at 187, 380, 560 and 657 feet; one leg due west with the
 * lift in it, by the antennas that OpenStreetMap maps; legs that have been open
 * trusses since their cladding came off in 2019, while the beams between them
 * kept theirs; white and aviation orange; nine beacons and eighteen steady
 * lights. Guessed: that the waist is the level at 560 feet, eleven equal bands
 * of paint with orange at both ends, as is usual on masts of this height, the
 * legs' lacing, the stays, and the make-up of each antenna stack.
 */
const orange: RGB = [0.82, 0.29, 0.13];
const white: RGB = [0.82, 0.83, 0.83];
const gray: RGB = [0.46, 0.48, 0.5];
const beacon: RGB = [1, 0.18, 0.14];
const concrete: RGB = [0.5, 0.49, 0.47];

const TOP = 297.8, BAND = TOP / 11;
const paint = (z: number) => (Math.floor(z / BAND) % 2 ? white : orange);
/** Heights of the levels and how far the legs stand from the middle there. */
const levels = [[0, 26.4], [57, 21.1], [115.8, 15.7], [170.7, 10.56], [200.3, 13.9], [232.3, 17.6]];
const reach = (z: number) => {
  const i = Math.max(1, levels.findIndex(([h]) => h >= z));
  const [[z0, r0], [z1, r1]] = [levels[i - 1], levels[i]];
  return r0 + ((r1 - r0) * (z - z0)) / (z1 - z0);
};
/** Where the paint changes between two heights, both ends included. */
const cuts = (z0: number, z1: number) =>
  [z0, ...Array.from({ length: 10 }, (_, i) => (i + 1) * BAND).filter((z) => z > z0 + 0.5 && z < z1 - 0.5), z1];

export function buildSutroTower(g: GeoBuilder) {
  const f = g.frame(-122.452852, 37.755241, 0);
  const place = ([x, y, z]: Vec3): Vec3 => [...g.lngLatAt(f, x, y), z];
  const bar = (a: Vec3, b: Vec3, r: number, color: RGB) => g.strutLngLat(place(a), place(b), r, color, MAT_STEEL);
  /** A point by leg k: `out` from the leg's own axis, `side` across it. */
  const at = (k: number, z: number, out = 0, side = 0, r = reach(Math.min(z, 232.3))): Vec3 => {
    const a = Math.PI + (k * Math.PI * 2) / 3;
    return [Math.cos(a) * (r + out) - Math.sin(a) * side, Math.sin(a) * (r + out) + Math.cos(a) * side, z];
  };
  const lattice = (k: number, z0: number, z1: number, half: number, r: number, panels: number) => {
    const corners = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([u, v]) => [u * half, v * half]);
    for (const [u, v] of corners) bar(at(k, z0, u, v), at(k, z1, u, v), r, paint((z0 + z1) / 2));
    for (let i = 0; i < panels; i++) {
      const [a, b] = [i, i + 1].map((n) => z0 + ((z1 - z0) * n) / panels);
      corners.forEach(([u, v], c) => {
        const [s, t] = corners[(c + 1) % 4];
        const up = (i + c) % 2;
        bar(at(k, up ? a : b, u, v), at(k, up ? b : a, s, t), r * 0.5, paint((z0 + z1) / 2));
      });
    }
  };
  const light = (p: Vec3, r: number) =>
    g.cylinder(f, p[0], p[1], r, r, p[2], r * 0.8, r * 0.8, p[2] + r * 2.2, 8, beacon, MAT_EMISSIVE);

  for (let k = 0; k < 3; k++) {
    const next = (k + 1) % 3;
    const turned = g.frame(...g.lngLatAt(f, at(k, 0)[0], at(k, 0)[1]), 180 + k * 120);
    g.box(turned, 0, 0, 7, 7, -5, 1, concrete, MAT_CONCRETE);
    for (let i = 1; i < levels.length; i++) {
      const [z0, z1] = [levels[i - 1][0], levels[i][0]];
      const parts = cuts(z0, z1);
      for (let p = 1; p < parts.length; p++) lattice(k, parts[p - 1], parts[p], 1.25, 0.3, Math.max(1, Math.round((parts[p] - parts[p - 1]) / 3.6)));
      // Beams still in their cladding tie the legs together at each level.
      const [color, half] = [paint(z1), i === 5 ? 1.5 : 1.15];
      const deep = i === 5 ? 3.4 : 2.7;
      const [a, b] = [at(k, z1), at(next, z1)];
      const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const beam = g.frame(...g.lngLatAt(f, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2), (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI);
      g.box(beam, 0, 0, length - half * 3.52, half * 2, z1 - deep, z1, color, MAT_STONE, gray);
      g.box(g.frame(...g.lngLatAt(f, a[0], a[1]), 180 + k * 120), 0, 0, half * 3, half * 3, z1 - deep - 0.2, z1 + 0.2, color, MAT_STONE, gray);
      for (const s of [-1, 1])
        g.panel(beam, [-length / 2, s * half * 0.9, z1 + 0.95], [length / 2, s * half * 0.9, z1 + 0.95], [length / 2, s * half * 0.9, z1 + 1.12], [-length / 2, s * half * 0.9, z1 + 1.12], gray, MAT_STEEL);
      // Slender stays cross each open side.
      g.lineLngLat(place(at(k, z0)), place(at(next, z1 - deep)), white, 0.5);
      g.lineLngLat(place(at(next, z0)), place(at(k, z1 - deep)), white, 0.5);
    }
    // The two-person lift climbs inside the western leg.
    if (k === 0)
      for (let i = 1; i < levels.length; i++) bar(at(0, levels[i - 1][0]), at(0, levels[i][0]), 0.62, gray);

    // Auxiliary antennas hang on the legs between 380 and 560 feet.
    for (const [z, s] of [[124, 1], [131, -1], [143, 1], [152, -1], [160, 1]] as const) {
      const p = at(k, z, 2.05, s * 0.7);
      g.cylinder(f, p[0], p[1], 0.36, 0.36, p[2], 0.36, 0.36, p[2] + 4.6, 6, white, MAT_STONE);
      bar(at(k, z + 2.3, 1.2, s * 0.7), at(k, z + 2.3, 1.9, s * 0.7), 0.13, gray);
    }

    stack(k);
    for (const z of [115.8, 200.3]) light(at(k, z + 1.3, 1.9), 0.62);
    for (const z of [57.4, 171.1, 232.8]) for (const s of [-1, 1]) light(at(k, z, 1.75, s * 1.2), 0.3);
  }

  /** An open mast steps down to slim antennas, each stack a little different. */
  function stack(k: number) {
    const [foot, mid] = [232.3, [256, 251, 254][k]];
    const parts = cuts(foot, mid);
    for (let p = 1; p < parts.length; p++) lattice(k, parts[p - 1], parts[p], 0.95, 0.24, Math.max(1, Math.round((parts[p] - parts[p - 1]) / 2.6)));
    const [x, y] = at(k, mid);
    g.cylinder(f, x, y, 1.75, 1.75, mid, 1.75, 1.75, mid + 0.35, 12, gray, MAT_STEEL);
    let z = mid + 0.35;
    for (const [end, r] of [[mid + 17, 0.95], [mid + 18, 0.45], [mid + 31, 0.72], [mid + 32, 0.35], [TOP - 1.2, 0.42]]) {
      const pieces = cuts(z, end);
      for (let p = 1; p < pieces.length; p++)
        g.cylinder(f, x, y, r, r, pieces[p - 1], r, r, pieces[p], 10, paint((pieces[p - 1] + pieces[p]) / 2), MAT_STONE);
      z = end;
    }
    // Rings of small aerials round the thicker lengths.
    for (let i = 0; i < 6; i++) {
      const h = mid + 2.2 + i * 2.4;
      for (let n = 0; n < 4; n++) {
        const a = (n * Math.PI) / 2 + k;
        bar([x + Math.cos(a) * 0.9, y + Math.sin(a) * 0.9, h], [x + Math.cos(a) * 1.75, y + Math.sin(a) * 1.75, h], 0.12, gray);
      }
    }
    light([x, y, TOP - 1.2], 0.62);
    // Too slim to see from across the city, so a hairline runs up inside.
    const bands = cuts(foot, TOP - 1.2);
    for (let p = 1; p < bands.length; p++) g.lineLngLat(place([x, y, bands[p - 1]]), place([x, y, bands[p]]), paint((bands[p - 1] + bands[p]) / 2), 0.75);
  }
}
