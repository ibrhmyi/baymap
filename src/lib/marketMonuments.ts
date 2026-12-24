import type { GeoBuilder, LANDMARK_BUILDERS, RGB, Vec3 } from "./landmarks3d";
import { shade } from "./masonry";
import { MAT_EMISSIVE, MAT_STEEL, MAT_STONE } from "./materials";

/**
 * Three monuments that stand along Market Street. Places from OpenStreetMap.
 * Known: Lotta's Fountain (1875) is cast iron in gold-brown, 24 feet tall on a
 * granite block, with lions' heads at the corners and a lamp on top. Admission
 * Day (Tilden, 1897) is 33.5 feet: a miner with flag and pickaxe before a Doric
 * column, and the Genius of California on a ball with an open book. Mechanics
 * (Tilden, 1901) is 21 feet: five men at a punch press on granite. Guessed:
 * every pose, the mouldings and which way each one faces.
 */
export const marketMonuments: typeof LANDMARK_BUILDERS = [["Lotta's Fountain", lotta], ["Admission Day Monument", admission], ["Mechanics Monument", mechanics]];

const granite: RGB = [0.45, 0.44, 0.42];
const bronze: RGB = [0.24, 0.27, 0.22];
const iron: RGB = [0.44, 0.33, 0.18];

type Frame = ReturnType<GeoBuilder["frame"]>;
const square = (g: GeoBuilder, f: Frame, w: number, z0: number, z1: number, color: RGB, top = w, mat = MAT_STONE) => g.frustum(f, 0, 0, w, w, z0, top, top, z1, color, mat);

function lotta(g: GeoBuilder) {
  const f = g.frame(-122.403304, 37.7879355, 45), dark = shade(iron, 0.75);
  square(g, f, 2.44, -0.6, 0.91, granite);
  square(g, f, 2, 0.91, 1.2, dark, 1.9);
  square(g, f, 1.55, 1.2, 2.75, iron, 1.45);
  square(g, f, 1.95, 2.75, 3.1, shade(iron, 1.15), 2.1);
  for (let i = 0; i < 4; i++) {
    const t = (i * Math.PI) / 2, side = g.frame(...g.lngLatAt(f, 0, 0), 45 + i * 90), corner = t + Math.PI / 4;
    // A panel and a basin on each side, a lion's head at each corner.
    g.box(side, 0.75, 0, 0.3, 0.8, 1.5, 2.45, dark, MAT_STEEL);
    g.cylinder(side, 0.98, 0, 0.16, 0.2, 1.25, 0.36, 0.46, 1.55, 10, dark, MAT_STEEL, [0.2, 0.27, 0.3], MAT_STONE);
    const [x, y] = [1.12 * Math.cos(corner), 1.12 * Math.sin(corner)];
    g.dome(f, x, y, 0.25, 0.25, 2.12, 0.3, 3, 8, iron, MAT_STEEL);
    g.cylinder(f, x, y, 0.12, 0.12, 1.8, 0.25, 0.25, 2.12, 8, iron, MAT_STEEL);
    // Four columns carry the crown.
    const [u, v] = [0.44 * Math.cos(corner), 0.44 * Math.sin(corner)];
    g.cylinder(f, u, v, 0.11, 0.11, 4.15, 0.09, 0.09, 5.4, 8, iron, MAT_STEEL);
  }
  square(g, f, 1.25, 3.1, 3.9, iron, 1.1);
  square(g, f, 1.4, 3.9, 4.15, shade(iron, 1.15), 1.5);
  g.cylinder(f, 0, 0, 0.2, 0.2, 4.15, 0.2, 0.2, 5.4, 10, dark, MAT_STEEL);
  square(g, f, 1.25, 5.4, 5.6, shade(iron, 1.15), 1.35);
  square(g, f, 0.95, 5.6, 6, iron, 0.45);
  g.cylinder(f, 0, 0, 0.2, 0.2, 6, 0.3, 0.3, 6.75, 8, [0.95, 0.78, 0.5], MAT_EMISSIVE);
  g.cylinder(f, 0, 0, 0.38, 0.38, 6.75, 0.04, 0.04, 7.3, 8, iron, MAT_STEEL);
}

/** A bar between two points of a frame. */
function rod(g: GeoBuilder, f: Frame, a: Vec3, b: Vec3, r: number, color: RGB) {
  g.strutLngLat([...g.lngLatAt(f, a[0], a[1]), a[2]], [...g.lngLatAt(f, b[0], b[1]), b[2]], r, color, MAT_STEEL);
}

/** A bronze figure whose feet stand at z: x is ahead. Hands and hips in metres of a two-metre body. */
function person(g: GeoBuilder, f: Frame, [px, py, z]: Vec3, tall: number, hands: [Vec3, Vec3], lean = 0, color = bronze, robe = false) {
  const k = tall / 2, at = ([x, y, h]: Vec3): Vec3 => [px + (x + (lean * h) / 2) * k, py + y * k, z + h * k];
  const limb = (a: Vec3, b: Vec3, r: number) => rod(g, f, at(a), at(b), r * k, color);
  const body = (h: number, r: number, h1: number, r1: number) => {
    const [a, b] = [(lean * h * k) / 2, ((lean * (h + h1)) / 4) * k];
    g.cylinder(f, px + (a + b) / 2, py, r * 0.75 * k, r * k, z + h * k, r1 * 0.75 * k, r1 * k, z + h1 * k, 8, color, MAT_STEEL, color, MAT_STEEL);
  };
  if (robe) body(0, 0.4, 1, 0.22);
  else for (const s of [-1, 1]) {
    limb([s * 0.18 - lean, s * 0.13, 0], [s * 0.1 - lean * 0.2, s * 0.12, 0.52], 0.09);
    limb([s * 0.1 - lean * 0.2, s * 0.12, 0.52], [0, s * 0.1, 1.02], 0.12);
  }
  body(0.95, 0.2, 1.6, 0.27);
  g.dome(f, px + lean * 0.93 * k, py, 0.13 * k, 0.12 * k, z + 1.78 * k, 0.2 * k, 3, 8, color, MAT_STEEL);
  g.cylinder(f, px + lean * 0.88 * k, py, 0.07 * k, 0.07 * k, z + 1.58 * k, 0.12 * k, 0.11 * k, z + 1.78 * k, 8, color, MAT_STEEL);
  hands.forEach((hand, i) => {
    const s = i ? -1 : 1, shoulder: Vec3 = [0, s * 0.24, 1.52], elbow: Vec3 = [(hand[0] + 0) / 2 - 0.05, (hand[1] + s * 0.38) / 2, (hand[2] + 1.45) / 2 - 0.08];
    limb(shoulder, elbow, 0.075);
    limb(elbow, hand, 0.06);
  });
  return at;
}

function admission(g: GeoBuilder) {
  const f = g.frame(-122.4018426, 37.7890898, -45);
  g.box(f, 0.15, 0, 2.29, 1.75, -0.6, 0.45, shade(granite, 0.85), MAT_STONE);
  g.box(f, -0.1, 0, 1.6, 1.5, 0.45, 1.95, granite, MAT_STONE);
  g.box(f, -0.1, 0, 1.85, 1.75, 1.95, 2.2, shade(granite, 1.1), MAT_STONE);
  for (const s of [-1, 1]) g.dome(f, -0.1, s * 0.82, 0.2, 0.2, 1.2, 0.28, 3, 8, bronze, MAT_STEEL);
  // The column, with its ball and the Genius of California.
  g.cylinder(f, -0.45, 0, 0.42, 0.42, 2.2, 0.42, 0.42, 2.4, 14, shade(granite, 1.15), MAT_STONE);
  g.cylinder(f, -0.45, 0, 0.33, 0.33, 2.4, 0.27, 0.27, 7.2, 14, shade(granite, 1.2), MAT_STONE);
  g.cylinder(f, -0.45, 0, 0.3, 0.3, 7.2, 0.42, 0.42, 7.4, 14, shade(granite, 1.15), MAT_STONE);
  g.box(f, -0.45, 0, 0.95, 0.95, 7.4, 7.6, shade(granite, 1.15), MAT_STONE);
  g.dome(f, -0.45, 0, 0.36, 0.36, 7.6, 0.5, 4, 12, bronze, MAT_STEEL);
  person(g, f, [-0.45, 0, 8.07], 2.13, [[0.38, 0.3, 1.75], [0.38, -0.3, 1.75]], 0, bronze, true);
  g.panel(f, [0, -0.42, 9.8], [0, 0.42, 9.8], [-0.12, 0.42, 10.2], [-0.12, -0.42, 10.2], shade(bronze, 1.4), MAT_STEEL);
  // The miner strides out below with a flag and a pickaxe.
  const miner = person(g, f, [0.42, 0, 2.2], 2.13, [[0.28, 0.3, 1.25], [0.2, -0.32, 1.35]], 0.12);
  rod(g, f, miner([0.42, 0.26, 0.9]), miner([-0.25, 0.5, 2.9]), 0.03, bronze);
  rod(g, f, miner([0.4, -0.32, 1.2]), miner([-0.45, -0.34, 1.75]), 0.035, bronze);
  rod(g, f, miner([-0.42, -0.62, 1.6]), miner([-0.42, -0.08, 1.85]), 0.04, bronze);
  const [a, b, c, d] = [miner([-0.24, 0.5, 2.85]), miner([0.02, 0.42, 2.1]), miner([-0.7, 0.75, 1.55]), miner([-0.95, 0.85, 2.25])];
  g.panel(f, a, b, c, d, shade(bronze, 1.25), MAT_STEEL);
}

function mechanics(g: GeoBuilder) {
  const f = g.frame(-122.3992125, 37.7912841, 45), press = shade(bronze, 0.9);
  g.frustum(f, 0, 0, 6.4, 3.4, -0.6, 5.6, 2.8, 0.7, shade(granite, 0.85), MAT_STONE);
  g.frustum(f, 0.1, 0, 4.7, 2.2, 0.7, 4.3, 1.9, 1.6, granite, MAT_STONE);
  // The press: a frame with a jaw that holds the plate, and the long lever.
  g.box(f, -1.35, 0, 0.62, 0.5, 1.6, 3.7, press, MAT_STEEL);
  g.box(f, -0.75, 0, 1.4, 0.9, 1.6, 2.2, press, MAT_STEEL);
  g.box(f, -0.6, 0, 1.3, 0.82, 3.05, 3.55, press, MAT_STEEL);
  g.cylinder(f, -0.3, 0, 0.13, 0.13, 2.4, 0.13, 0.13, 3.05, 8, shade(bronze, 1.3), MAT_STEEL);
  g.box(f, -0.1, 0.12, 1.1, 1.5, 2.3, 2.42, shade(bronze, 1.15), MAT_STEEL);
  rod(g, f, [-1.2, 0, 3.5], [2.25, 0, 4.4], 0.13, press);
  g.cylinder(f, -1.2, 0, 0.34, 0.34, 3.7, 0.24, 0.24, 4, 10, press, MAT_STEEL, press, MAT_STEEL);
  // One man treads the lever down, one hangs from its end and one pulls below.
  person(g, f, [0.55, 0, 3.96], 2.15, [[0.62, 0.42, 1.75], [-0.45, -0.5, 1.3]], 0.28);
  person(g, f, [2, 0.02, 1.85], 1.95, [[0.02, 0.14, 2.6], [0.02, -0.14, 2.6]], -0.02);
  person(g, f, [1.05, -0.38, 1.6], 2, [[0.1, 0.36, 2.48], [-0.2, 0.36, 2.42]], 0.06);
  // Two hold the plate against the punch.
  const back = g.frame(...g.lngLatAt(f, 0, 0), 225);
  person(g, back, [-0.95, 0.5, 1.6], 1.8, [[0.45, -0.05, 0.95], [0.42, -0.4, 0.95]], 0.35);
  person(g, f, [-0.5, 1.05, 1.6], 1.75, [[0.35, -0.2, 0.95], [0.2, -0.42, 0.95]], 0.3);
}
