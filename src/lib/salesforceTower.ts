import type { GeoBuilder, LANDMARK_BUILDERS, RGB, Vec3 } from "./landmarks3d";
import { MAT_STEEL } from "./materials";

/**
 * The white aluminium grid on Salesforce Tower: upright fins from the lobby to
 * the roof, a sunshade at each floor, both as much as 0.6 m deep on the flat
 * of each face (San Francisco Chronicle) and shallower towards the corners,
 * which are left as plain curved glass (Permasteelisa, its facade maker).
 * The fins' spacing, 3.05 m, is a guess: one source gives each floor three
 * metres of glass.
 */
export const salesforceTower: typeof LANDMARK_BUILDERS = [["Salesforce Tower fins", build]];

const TOP = 270, RIM = 326, STEP = 3.05, DEEP = 0.6, WIDE = 0.2;
const white: RGB = [0.95, 0.94, 0.92];

/** Half the width of the tower at a height, and the radius of its corners. */
function section(z: number) {
  if (z <= TOP) {
    const t = Math.max(0, (z - 0.3) / (TOP - 0.3));
    return { half: 26 - 4.2 * t ** 1.7, r: 5 + 9 * t ** 1.8 };
  }
  const t = (z - TOP) / (RIM - TOP);
  return { half: 21.8 - 3.6 * t ** 1.4, r: 14 + 3.5 * t };
}

function build(g: GeoBuilder) {
  const f = g.frame(-122.39691, 37.78978, 40);
  /** A point on one face, `along` it from its middle and `out` from the glass. */
  const at = (face: number, along: number, z: number, out: number): Vec3 => {
    const { half, r } = section(z), into = Math.max(0, Math.abs(along) - (half - r));
    const c = Math.sqrt(Math.max(0, r * r - into * into)), n = into / r;
    const x = half - r + c + (out * c) / r, y = along + Math.sign(along) * n * out;
    const [u, v] = [[x, y], [-y, x], [-x, -y], [y, -x]][face];
    return [u - 1.1, v + 1, z];
  };
  /** One on the flat, nothing by the time the corner has turned a third. */
  const depth = (along: number, z: number) => {
    const { half, r } = section(z);
    const turned = Math.max(0, Math.abs(along) - (half - r)) / (r * 0.52);
    return DEEP * Math.max(0, 1 - turned);
  };

  const heights = [9, ...Array.from({ length: 24 }, (_, i) => 9 + (i + 1) * ((TOP - 9) / 24))];
  for (let i = 1; i <= 8; i++) heights.push(TOP + (i * (RIM - TOP)) / 8);
  for (let face = 0; face < 4; face++) {
    for (let k = -8; k <= 8; k++) {
      const y = k * STEP;
      for (let i = 1; i < heights.length; i++) {
        const [z0, z1] = [heights[i - 1], heights[i]], [d0, d1] = [depth(y, z0), depth(y, z1)];
        if (d0 < 0.02) break;
        const [a, b] = [WIDE / 2, -WIDE / 2];
        g.panel(f, at(face, y + a, z0, -0.1), at(face, y + a, z1, -0.1), at(face, y + a, z1, d1), at(face, y + a, z0, d0), white, MAT_STEEL);
        g.panel(f, at(face, y + b, z1, -0.1), at(face, y + b, z0, -0.1), at(face, y + b, z0, d0), at(face, y + b, z1, d1), white, MAT_STEEL);
        g.panel(f, at(face, y + b, z0, d0), at(face, y + a, z0, d0), at(face, y + a, z1, d1), at(face, y + b, z1, d1), white, MAT_STEEL);
      }
    }
    // A shade over every floor, a little proud of the fins.
    for (let floor = 3; floor < 61; floor++) {
      const z = (TOP * floor) / 61, { half, r } = section(z), reach = half - r + r * 0.52, parts = 12;
      for (let i = 0; i < parts; i++) {
        const [y0, y1] = [i, i + 1].map((n) => -reach + (2 * reach * n) / parts);
        const [d0, d1] = [y0, y1].map((y) => { const d = depth(y, z); return d ? d + 0.06 : 0; });
        const p = (y: number, d: number, up: number): Vec3 => { const [u, v] = at(face, y, z, d); return [u, v, z + up]; };
        g.panel(f, p(y0, d0, -0.14), p(y1, d1, -0.14), p(y1, d1, 0.08), p(y0, d0, 0.08), white, MAT_STEEL);
        g.panel(f, p(y0, d0, 0.08), p(y1, d1, 0.08), p(y1, -0.1, 0.08), p(y0, -0.1, 0.08), white, MAT_STEEL);
        g.panel(f, p(y1, d1, -0.14), p(y0, d0, -0.14), p(y0, -0.1, -0.14), p(y1, -0.1, -0.14), white, MAT_STEEL);
      }
    }
  }
}
