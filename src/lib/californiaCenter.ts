import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, RGB } from "./landmarks3d";
import { MAT_ALUMINUM, MAT_EMISSIVE, MAT_STEEL, MAT_STONE, MAT_TERRACE_GLASS } from "./materials";

/**
 * The top of 345 California (SOM, 1986): two hotel towers turned 45 degrees to
 * the block below, joined by glass bridges and ending in a pair of spires.
 * OpenStreetMap gives the plan and the spires' 212 m; the tip at 220 m is
 * Wikipedia's. That every hotel floor has a bridge, and how the spires taper,
 * are guesses.
 */
export const californiaCenter: typeof LANDMARK_BUILDERS = [["345 California crown", build]];

const LOW = 150.3, ROOF = 189;
const steel: RGB = [0.72, 0.74, 0.77];
const frame: RGB = [0.3, 0.33, 0.36];
const glass: RGB = [0.3, 0.42, 0.48];
const lamp: RGB = [1, 0.8, 0.54];

function build(g: GeoBuilder) {
  const f = g.frame(-122.40043695, 37.79258995, 0);
  // The gap between the towers' corners, a little inside their walls.
  const south: [Point, Point] = [[-8, -1.35], [1.1, -0.4]];
  const north: [Point, Point] = [[-8.5, 2.75], [0.6, 3.65]];
  const ring: Point[] = [south[0], south[1], [-1.65, 1.2], north[1], north[0], [-5.7, 0.75]];
  const storeys = 11, storey = (ROOF - LOW) / storeys;
  for (let k = 0; k <= storeys; k++) {
    const z = LOW + k * storey;
    g.prism(f, ring, k ? z - 0.32 : z + 0.02, k ? z : z + 0.3, steel, MAT_ALUMINUM, frame, MAT_STONE);
    if (k === storeys) break;
    for (const [a, b] of [south, north]) {
      const at = (t: number): Point => [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])];
      const [lo, hi] = [z + (k ? 0.02 : 0.32), z + storey - 0.34];
      const panes = 6;
      for (let i = 0; i < panes; i++) {
        const [p, q] = [at((i + 0.03) / panes), at((i + 0.97) / panes)];
        g.panel(f, [...p, lo], [...q, lo], [...q, hi], [...p, hi], glass, MAT_TERRACE_GLASS);
      }
      for (let i = 0; i <= panes; i++) {
        const [x, y] = at(i / panes);
        g.box(f, x, y, 0.17, 0.42, lo, hi, frame, MAT_STEEL);
      }
    }
    // The walkway's ceiling light, seen through the glass.
    g.panel(f, [-7.4, 0.15, z + storey - 0.55], [0, 0.95, z + storey - 0.55],
      [0, 1.35, z + storey - 0.55], [-7.4, 0.55, z + storey - 0.55], lamp, MAT_EMISSIVE);
  }

  for (const [x, y] of [[-0.05, 1.65], [-7.2, 1.15]]) {
    const post = g.frame(-122.40043695 + x / f.mLng, 37.79258995 + y / f.mLat, 45);
    g.box(post, 0, 0, 2.5, 2.5, ROOF - 0.8, ROOF + 2.6, steel, MAT_ALUMINUM, frame);
    // Each spire narrows in stages, then ends in a needle.
    const taper = (w0: number, w1: number, z0: number, z1: number) => {
      const [a, b] = [w0 / 2, w1 / 2];
      const low: Point[] = [[-a, -a], [a, -a], [a, a], [-a, a]];
      const high: Point[] = [[-b, -b], [b, -b], [b, b], [-b, b]];
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        g.panel(post, [...low[i], z0], [...low[j], z0], [...high[j], z1], [...high[i], z1], steel, MAT_ALUMINUM);
      }
    };
    taper(1.9, 1.5, ROOF + 2.6, ROOF + 9);
    taper(1.5, 0.95, ROOF + 9.3, ROOF + 17);
    taper(0.95, 0.4, ROOF + 17.3, 212);
    taper(0.3, 0.06, 212, 220);
    for (const [z, w] of [[ROOF + 9, 1.8], [ROOF + 17, 1.25]])
      g.box(post, 0, 0, w, w, z, z + 0.3, frame, MAT_STEEL);
    g.cylinder(post, 0, 0, 0.32, 0.32, 211.9, 0.32, 0.32, 212.4, 8, frame, MAT_STEEL);
  }
}
