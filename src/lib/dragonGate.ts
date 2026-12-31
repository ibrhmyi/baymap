import type { Point } from "./catalog";
import { grantAvenue } from "./grantAvenue";
import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB, Vec3 } from "./landmarks3d";
import { noise, shade, stairs } from "./masonry";
import { MAT_EMISSIVE, MAT_STONE } from "./materials";

/**
 * The Dragon Gate over Grant Avenue at Bush Street (Clayton Lee, Melvin Lee and
 * Joseph Yee, opened on October 18, 1970). Known: stone columns on the pavements
 * carry three portals, the larger over the street and two for people, each under
 * its own roof of green tiles; two dragons on the ridge face a ball, fish stand
 * with them; stone lions guard the outer sides; four gold characters above every
 * portal; three shallow steps to each side portal. No source gives sizes: the
 * width is what the buildings leave, the heights are a guess of about 9 m.
 */
export const dragonGate: typeof LANDMARK_BUILDERS = [["Dragon Gate", gate], ...grantAvenue];

const stone: RGB = [0.56, 0.54, 0.5];
const tile: RGB = [0.1, 0.27, 0.19];
const red: RGB = [0.4, 0.1, 0.07];
const gold: RGB = [0.72, 0.52, 0.2];

function gate(g: GeoBuilder) {
  const f = g.frame(...g.lngLatAt(g.frame(-122.40559, 37.79066, -10), -0.2, 3.2), 9.5);
  const back = g.frame(...g.lngLatAt(f, 0, 0), 189.5);
  const box = (x: number, y: number, w: number, d: number, z0: number, z1: number, color: RGB, mat = MAT_STONE) => g.box(f, x, y, w, d, z0, z1, color, mat);
  for (const x of [-5.15, -2.75, 2.75, 5.15]) {
    const tall = Math.abs(x) < 3 ? 6.4 : 4.35;
    box(x, 0, 1.05, 2, -1.2, 0.75, shade(stone, 0.9));
    box(x, 0, 0.72, 0.8, 0.75, tall, stone);
    // Drum stones brace every column to the front and back.
    for (const y of [-0.72, 0.72]) {
      const drum = g.frame(...g.lngLatAt(f, x, y), 9.5);
      g.frustum(drum, 0, 0, 0.5, 0.62, 0.75, 0.4, 0.2, 1.9, shade(stone, 1.05), MAT_STONE);
    }
  }
  portal(g, f, 0, 5.1, 5.1, 6.6, 7.1, 2.3);
  for (const x of [-3.95, 3.95]) {
    portal(g, f, x, 2, 3.2, 4.5, 3.1, 1.9);
    for (const [sign, face] of [[1, f], [-1, back]] as const) stairs(g, face, [x * sign - 0.46, x * sign + 0.46], [-1.6, -0.55], [0, 0.48], 3, stone, -1);
    g.panel(f, [x - 0.46, -0.55, 0.48], [x + 0.46, -0.55, 0.48], [x + 0.46, 0.55, 0.48], [x - 0.46, 0.55, 0.48], stone, MAT_STONE);
  }
  // The ridge: two dragons nose to nose with the ball, fish at the ends.
  const top = 8.78;
  g.dome(f, 0, 0, 0.26, 0.26, top + 0.06, 0.52, 4, 10, [0.95, 0.62, 0.25], MAT_EMISSIVE);
  for (const s of [-1, 1]) {
    const spine = Array.from({ length: 9 }, (_, i): Vec3 => {
      const t = i / 8;
      return [...g.lngLatAt(f, s * (0.55 + 1.75 * t), 0.1 * Math.sin(t * 9)), top + 0.34 + 0.2 * Math.sin(t * 10) - 0.12 * t] as Vec3;
    });
    spine.slice(1).forEach((p, i) => g.strutLngLat(spine[i] as [number, number, number], p as [number, number, number], 0.13 - i * 0.011, shade(gold, 0.75 + 0.25 * noise(i)), MAT_STONE));
    box(s * 0.5, 0, 0.3, 0.24, top + 0.2, top + 0.52, gold);
    g.frustum(f, s * 2.62, 0, 0.42, 0.2, top - 0.12, 0.12, 0.08, top + 0.72, tile, MAT_STONE);
    lion(g, f, s * 5.3, -2.2, s);
  }
}

/** Beams, a sign and a tiled roof over an opening between two columns. */
function portal(g: GeoBuilder, f: LocalFrame, cx: number, open: number, low: number, high: number, wide: number, deep: number) {
  const bar = (z0: number, z1: number, d: number, color: RGB, w = open - 0.8) => g.box(f, cx, 0, w, d, z0, z1, color, MAT_STONE);
  bar(low - 0.5, low, 0.46, shade(stone, 1.05));
  bar(low, high - 0.55, 0.3, red);
  bar(high - 0.55, high, 1.14, [0.12, 0.24, 0.22], wide * 0.8);
  // Brackets stand out under the eaves; the sign hangs between the beams.
  const n = Math.round(wide * 1.6);
  for (let i = 0; i <= n; i++)
    for (const y of [-0.74, 0.74])
      g.frustum(f, cx - wide * 0.4 + (i / n) * wide * 0.8, y, 0.12, 0.02, high - 0.5, 0.22, 0.5, high - 0.02, i % 2 ? red : gold, MAT_STONE);
  const s = Math.min(0.42, (open - 0.7) / 5);
  for (const face of [-1, 1]) {
    const [w, z0, z1] = [s * 2.5, low + 0.1, low + 0.3 + s * 1.3];
    g.panel(f, [cx - w, face * 0.4, z0], [cx + w, face * 0.4, z0], [cx + w, face * 0.4, z1], [cx - w, face * 0.4, z1], [0.05, 0.13, 0.11], MAT_STONE);
    for (let i = 0; i < 4; i++) {
      // Strokes, not letters: a stem and three bars read as a character here.
      const x = cx + (i - 1.5) * s * 1.15, z = low + 0.2, y = face * 0.58;
      const stroke = (l: number, r: number, b: number, t: number) => g.panel(f, [x + l * s, y, z + b * s * 1.2], [x + r * s, y, z + b * s * 1.2], [x + r * s, y, z + t * s * 1.2], [x + l * s, y, z + t * s * 1.2], gold, MAT_EMISSIVE);
      stroke(-0.07, 0.07, 0, 0.95);
      for (const b of [0.08, 0.42, 0.76]) {
        const half = 0.24 + 0.16 * noise(i, b * 10);
        stroke(-half, -0.07, b, b + 0.14);
        stroke(0.07, half, b, b + 0.14);
      }
    }
  }
  roof(g, f, cx, wide, deep, high, high === 6.6 ? 1.9 : 1.25);
}

/** A hipped roof that sweeps up at the corners, a rib to every other tile. */
function roof(g: GeoBuilder, f: LocalFrame, cx: number, wide: number, deep: number, z: number, rise: number) {
  const across = Math.round(wide * 5), up = 5;
  const point = (u: number, t: number, s: number): Vec3 => {
    const x = cx + u * (wide / 2) * (1 - 0.3 * t);
    return [x, s * (deep / 2) * (1 - t), z + rise * t ** 1.45 + 0.42 * Math.abs(u) ** 5 * (1 - t) ** 2];
  };
  const side = (v: number, t: number, s: number): Vec3 => {
    const x = cx + s * (wide / 2) * (1 - 0.3 * t);
    return [x, v * (deep / 2) * (1 - t), z + rise * t ** 1.45 + 0.42 * (1 - t) ** 2 * Math.abs(v) ** 0.001];
  };
  for (const s of [-1, 1]) {
    for (let i = 0; i < across; i++)
      for (let k = 0; k < up; k++) {
        const [a, b] = [-1 + (2 * i) / across, -1 + (2 * (i + 1)) / across], [t, w] = [k / up, (k + 1) / up];
        g.panel(f, point(a, t, s), point(b, t, s), point(b, w, s), point(a, w, s), shade(tile, i % 2 ? 1.25 : 0.72), MAT_STONE);
      }
    for (let i = 0; i < 8; i++)
      for (let k = 0; k < up; k++) {
        const [a, b] = [-1 + i / 4, -1 + (i + 1) / 4], [t, w] = [k / up, (k + 1) / up];
        g.panel(f, side(a, t, s), side(b, t, s), side(b, w, s), side(a, w, s), shade(tile, i % 2 ? 1.2 : 0.75), MAT_STONE);
      }
    const ridge = Array.from({ length: up + 1 }, (_, k) => [-1, 1].map((v) => point(s, k / up, v)));
    for (let k = 0; k < up; k++) for (const v of [0, 1]) {
      const at = (p: Vec3): [number, number, number] => [...g.lngLatAt(f, p[0], p[1]), p[2] + 0.05];
      g.strutLngLat(at(ridge[k][v]), at(ridge[k + 1][v]), 0.075, shade(tile, 1.4), MAT_STONE);
    }
  }
  const eave: Point[] = [[cx - wide / 2, -deep / 2], [cx + wide / 2, -deep / 2], [cx + wide / 2, deep / 2], [cx - wide / 2, deep / 2]];
  g.flatPoly(f, eave.map(([x, y]) => [cx + (x - cx) * 0.94, y * 0.94]), z + 0.22, shade(red, 0.8), MAT_STONE);
  g.box(f, cx, 0, wide * 0.7, 0.3, z + rise - 0.12, z + rise + 0.3, shade(tile, 1.3), MAT_STONE);
}

/** A sitting lion on its plinth, one paw up, facing Bush Street. */
function lion(g: GeoBuilder, f: LocalFrame, x: number, y: number, side: number) {
  const pale = shade(stone, 1.12);
  g.box(f, x, y, 0.85, 1.35, -1.2, 1.05, shade(stone, 0.85), MAT_STONE);
  g.frustum(f, x, y + 0.22, 0.6, 0.72, 1.05, 0.46, 0.4, 1.85, pale, MAT_STONE);
  g.frustum(f, x, y - 0.1, 0.5, 0.5, 1.2, 0.44, 0.4, 2, pale, MAT_STONE);
  g.dome(f, x, y - 0.2, 0.34, 0.34, 1.85, 0.58, 4, 9, shade(pale, 0.92), MAT_STONE);
  g.box(f, x, y - 0.52, 0.3, 0.28, 1.95, 2.18, pale, MAT_STONE);
  for (const s of [-1, 1]) g.box(f, x + s * 0.18, y - 0.45, 0.15, 0.18, 1.05, s === side ? 1.5 : 1.75, pale, MAT_STONE);
  g.dome(f, x + side * 0.18, y - 0.56, 0.13, 0.13, 1.05, 0.26, 3, 7, pale, MAT_STONE);
}
