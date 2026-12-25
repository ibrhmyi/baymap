import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB, Vec3 } from "./landmarks3d";
import { along, band, facade, openings, shade, stairs } from "./masonry";
import { MAT_EMISSIVE, MAT_STEEL, MAT_STONE } from "./materials";
import { tree } from "./planting";

/**
 * The San Francisco Columbarium at the end of Loraine Court, by Bernard J. S.
 * Cahill, 1898. Known: a round neoclassical building of cement plaster, 64
 * feet across, with a ribbed copper dome over a 45-foot rotunda and stained
 * glass windows; the outline with its four porches (OpenStreetMap); 11.2 m
 * surveyed. Guessed: the columns, the drum, the dome's outer height, the
 * lantern and the planting.
 */
export const columbarium: typeof LANDMARK_BUILDERS = [["San Francisco Columbarium", rotunda]];

const plaster: RGB = [0.51, 0.48, 0.42];
const pale = shade(plaster, 1.14);
const copper: RGB = [0.2, 0.285, 0.25];
const pane = { glass: [0.1, 0.11, 0.15] as RGB, lamp: [0.85, 0.58, 0.34] as RGB };
const wheel = (r: number, n: number, turn = 0): Point[] => Array.from({ length: n }, (_, i) => [r * Math.cos(((i + turn) * 2 * Math.PI) / n), r * Math.sin(((i + turn) * 2 * Math.PI) / n)]);
const [eaves, drum, spring, crown] = [8.6, 10.2, 13.2, 18.4];

function rotunda(g: GeoBuilder) {
  const f = g.frame(...g.lngLatAt(g.frame(-122.4571, 37.7806, 0), 2, 6.8), 0), r = 9.9, body = wheel(r, 16, 0.5);
  band(g, f, body, 0.35, -1.5, 0.9, shade(plaster, 0.82));
  facade(g, f, body, [0.8, 5.2], 3.8, 1, { ...pane, color: plaster, wide: 0.42, tall: 0.6, deep: 0.4, arch: true, lit: 0.7 });
  facade(g, f, body, [5.2, eaves - 0.9], 3.8, 1, { ...pane, color: plaster, wide: 0.34, tall: 0.5, deep: 0.4, lit: 0.5 });
  band(g, f, body, 0.2, 5, 5.35, pale);
  band(g, f, body, 0.25, eaves - 0.9, eaves - 0.35, pale);
  band(g, f, body, 0.65, eaves - 0.35, eaves, shade(pale, 1.04));
  body.forEach((_, i) => { const [x, y] = wheel(r + 0.08, 16, 0.5)[i]; g.cylinder(f, x, y, 0.32, 0.32, 0.8, 0.3, 0.3, eaves - 0.9, 8, pale, MAT_STONE); });
  // The lower roof climbs to the drum.
  g.cylinder(f, 0, 0, r + 0.3, r + 0.3, eaves + 0.05, 6.4, 6.4, drum, 32, shade(copper, 0.8), MAT_STEEL);
  facade(g, f, wheel(6, 16, 0.5), [drum - 0.2, spring - 0.6], 2.3, 1, { ...pane, color: plaster, wide: 0.46, tall: 0.66, deep: 0.35, arch: true, lit: 0.9 });
  band(g, f, wheel(6, 32), 0.22, spring - 0.6, spring - 0.25, pale);
  band(g, f, wheel(6, 32), 0.55, spring - 0.25, spring, shade(pale, 1.05));
  g.dome(f, 0, 0, 6.1, 6.1, spring, crown - spring, 10, 32, copper, MAT_STEEL);
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8, p = (k: number, side: number): Vec3 => {
      const t = (k * Math.PI) / 2 / 8, out = 6.27 * Math.cos(t);
      return [out * Math.cos(a) - side * Math.sin(a), out * Math.sin(a) + side * Math.cos(a), spring + (crown - spring + 0.17) * Math.sin(t)];
    };
    for (let k = 0; k < 7; k++) g.panel(f, p(k, -0.11), p(k, 0.11), p(k + 1, 0.11), p(k + 1, -0.11), shade(copper, 1.4), MAT_STEEL);
  }
  facade(g, f, wheel(1.15, 8, 0.5), [crown - 0.3, crown + 1.7], 0.85, 1, { ...pane, color: pale, wide: 0.5, tall: 0.7, deep: 0.17, lit: 1 });
  g.dome(f, 0, 0, 1.45, 1.45, crown + 1.7, 1.1, 5, 16, copper, MAT_STEEL);
  g.cylinder(f, 0, 0, 0.12, 0.12, crown + 2.7, 0.03, 0.03, crown + 4.2, 6, [0.5, 0.39, 0.18], MAT_STEEL);
  for (let k = 0; k < 4; k++) porch(g, g.frame(...g.lngLatAt(f, 0, 0), k * 90), k === 0);

  // A round drive and clipped trees before the door.
  const spots: Point[] = [[-9, -14], [9, -14.5], [-15, -6], [15.5, -5], [-14.5, 8], [15, 9], [-7, 16.5], [8, 17]];
  spots.forEach((p, i) => tree(g, f, p, i, 0.55, 0, 1));
}

/** A temple front: four columns, a pediment, and a door or a tall window. */
function porch(g: GeoBuilder, f: LocalFrame, door: boolean) {
  const [w, out, base, beam] = [3.6, -12.4, 1.1, 6.9], roof = beam + 1.1;
  g.box(f, 0, (out - 9) / 2, w * 2, -out - 9, -1.5, base, shade(plaster, 0.88), MAT_STONE);
  for (const x of [-3, -1.15, 1.15, 3]) {
    g.box(f, x, out + 0.55, 0.85, 0.85, base, base + 0.28, pale, MAT_STONE);
    g.cylinder(f, x, out + 0.55, 0.32, 0.32, base + 0.28, 0.27, 0.27, beam - 0.3, 12, pale, MAT_STONE);
    g.box(f, x, out + 0.55, 0.8, 0.8, beam - 0.3, beam + 0.02, pale, MAT_STONE);
  }
  // The wall behind the columns.
  const { wall, span } = along(g, f, [-w + 0.25, out + 1.75], [w - 0.25, out + 1.75]);
  openings(g, wall, [0, span], [base, beam], { ...pane, columns: 1, rows: 1, wide: door ? 0.34 : 0.28, tall: 0.72, deep: 0.3, arch: true, color: plaster, lit: 1, lamp: door ? [0.8, 0.5, 0.25] : [0.55, 0.42, 0.5] });
  for (const s of [-1, 1]) g.panel(f, [s * (w - 0.25), out + 1.45, base], [s * (w - 0.25), -9, base], [s * (w - 0.25), -9, beam], [s * (w - 0.25), out + 1.45, beam], plaster, MAT_STONE);
  const slab = (by: number, z0: number, z1: number, c: RGB) => g.prism(f, [[-w - by, out - by], [w + by, out - by], [w + by, -8.6], [-w - by, -8.6]], z0, z1, c, MAT_STONE, c, MAT_STONE);
  slab(0, beam, beam + 0.7, pale);
  slab(0.35, beam + 0.7, roof, shade(pale, 1.05));
  const [e, top] = [w + 0.35, roof + 1.5];
  g.tri(f, [-e, out + 0.05, roof], [e, out + 0.05, roof], [0, out + 0.05, top], plaster, MAT_STONE);
  for (const s of [-1, 1]) {
    g.panel(f, [s * e, out - 0.35, roof], [0, out - 0.35, top], [0, out - 0.35, top + 0.3], [s * e, out - 0.35, roof + 0.3], pale, MAT_STONE);
    g.panel(f, [s * e, out - 0.35, roof + 0.3], [0, out - 0.35, top + 0.3], [0, -7, top + 0.3], [s * e, -7, roof + 0.3], shade(copper, 0.85), MAT_STEEL);
  }
  if (!door) return;
  stairs(g, f, [-2.6, 2.6], [out - 2.2, out], [-0.1, base], 6, shade(pale, 0.92), -1.5);
  for (const x of [-3.05, 3.05]) {
    g.box(f, x, out - 0.95, 0.4, 2.5, -1.5, base + 0.5, plaster, MAT_STONE);
    g.cylinder(f, x, out - 1.6, 0.06, 0.06, base + 0.5, 0.05, 0.05, base + 1.9, 6, [0.12, 0.13, 0.12], MAT_STEEL);
    g.dome(f, x, out - 1.6, 0.24, 0.24, base + 1.9, 0.35, 3, 8, [0.95, 0.74, 0.45], MAT_EMISSIVE);
  }
}
