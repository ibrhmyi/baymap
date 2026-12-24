import type { Point } from "./catalog";
import type { GeoBuilder, LocalFrame, RGB } from "./landmarks3d";
import { noise, shade } from "./masonry";
import { MAT_STONE, MAT_WATER } from "./materials";

/** The granite of the Sierra, as Lawrence Halprin brought it to his parks. */
export const rock: RGB = [0.36, 0.35, 0.33];

/** A rough stone, wider than high, sunk into the ground by its own radius. */
export function boulder(g: GeoBuilder, f: LocalFrame, [x, y]: Point, z: number, r: number, i: number, color = rock) {
  const tone = shade(color, 0.85 + 0.45 * noise(i, 2)), sides = 6;
  const at = (k: number, wide: number, h: number): [number, number, number] => {
    const t = (k / sides) * Math.PI * 2 + i, n = 0.75 + 0.4 * noise(i, k % sides);
    return [x + Math.cos(t) * r * wide * n, y + Math.sin(t) * r * wide * n, z + h * r];
  };
  for (let k = 0; k < sides; k++) {
    g.panel(f, at(k, 1.05, -1), at(k + 1, 1.05, -1), at(k + 1, 0.85, 0.42), at(k, 0.85, 0.42), shade(tone, 0.85), MAT_STONE);
    g.tri(f, at(k, 0.85, 0.42), at(k + 1, 0.85, 0.42), [x, y, z + r * 0.72], tone, MAT_STONE);
  }
}

/** A stream along a line, never running uphill, with stones on both banks. */
export function creek(g: GeoBuilder, f: LocalFrame, course: Point[], height: (x: number, y: number) => number, half: number, water: RGB) {
  const line = course.slice(1).reduce<Point[]>((all, b) => {
    const a = all.at(-1)!, n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3.5);
    for (let i = 1; i <= n; i++) all.push([a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]);
    return all;
  }, [course[0]]);
  let z = Infinity;
  const beds = line.map(([x, y]) => (z = Math.min(z, height(x, y))));
  const side = (i: number, by: number): Point => {
    const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]], long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [line[i][0] - ((b[1] - a[1]) / long) * by, line[i][1] + ((b[0] - a[0]) / long) * by];
  };
  for (let i = 1; i < line.length; i++)
    g.panel(f, [...side(i - 1, half), beds[i - 1]], [...side(i - 1, -half), beds[i - 1]], [...side(i, -half), beds[i]], [...side(i, half), beds[i]], water, MAT_WATER);
  for (const by of [-half - 0.3, half + 0.3]) line.forEach((_, i) => { if (noise(i, by) > 0.35) boulder(g, f, side(i, by), beds[i], 0.5 + 0.5 * noise(i, 3), i); });
}
