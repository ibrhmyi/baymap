import type { Point } from "./catalog";
import type { GeoBuilder, LocalFrame, RGB, Vec3 } from "./landmarks3d";
import {
  MAT_ARCADE,
  MAT_CLOCK,
  MAT_EMISSIVE,
  MAT_GLASS_MOD,
  MAT_STEEL,
  MAT_STONE,
  MAT_WASH,
  MAT_ZINC,
} from "./materials";
import { palm, tree } from "./planting";

export const ferryBuilding: [string, (g: GeoBuilder) => void][] = [
  ["Ferry Building", buildFerryBuilding],
  ["Ferry Building forecourt", forecourt],
];

/** A wall seen from outside: `u` runs to the right, `out` towards the viewer. */
type Wall = (u: number, out: number, z: number) => Vec3;

// A. Page Brown, 1898. Outline and the height of every stage of the tower
// from OpenStreetMap; frontage and the two arcades from the National Register
// (c61103ba). Its sandstone wears the grey of the 2003 restoration.
function buildFerryBuilding(g: GeoBuilder) {
  const f = g.frame(-122.39342, 37.79555, -53.9);
  const stone: RGB = [0.71, 0.68, 0.61];
  const trim: RGB = [0.86, 0.82, 0.73];
  const slate: RGB = [0.38, 0.39, 0.4];
  const steel: RGB = [0.3, 0.34, 0.36];
  const amber: RGB = [1, 0.79, 0.49];

  const city = -24.6;
  const bay = 22;
  const middle = (city + bay) / 2;

  const face = (wall: Wall, u0: number, u1: number, z0: number, z1: number, out: number, color: RGB, mat = MAT_STONE) =>
    g.panel(f, wall(u0, out, z0), wall(u1, out, z0), wall(u1, out, z1), wall(u0, out, z1), color, mat);

  /** One bay of masonry with a round-headed opening cut through it. */
  function archway(wall: Wall, u: number, half: number, r: number, sill: number, spring: number, z0: number, z1: number, deep: number, mat = MAT_STONE) {
    const steps = 10;
    const at = (k: number, size = r): Point => {
      const a = Math.PI * (1 - k / steps);
      return [u + Math.cos(a) * size, spring + Math.sin(a) * size];
    };
    face(wall, u - half, u - r, z0, z1, 0, stone, mat);
    face(wall, u + r, u + half, z0, z1, 0, stone, mat);
    if (sill > z0) face(wall, u - r, u + r, z0, sill, 0, stone, mat);
    // The reveal: two jambs, a sill and the underside of the arch.
    g.panel(f, wall(u - r, 0, sill), wall(u - r, -deep, sill), wall(u - r, -deep, spring), wall(u - r, 0, spring), trim, MAT_STONE);
    g.panel(f, wall(u + r, -deep, sill), wall(u + r, 0, sill), wall(u + r, 0, spring), wall(u + r, -deep, spring), trim, MAT_STONE);
    if (sill > z0) g.panel(f, wall(u - r, 0, sill), wall(u + r, 0, sill), wall(u + r, -deep, sill), wall(u - r, -deep, sill), trim, MAT_STONE);
    for (let k = 0; k < steps; k++) {
      const [a, b] = [at(k), at(k + 1)];
      const [c, d] = [at(k, r * 1.2), at(k + 1, r * 1.2)];
      g.panel(f, wall(a[0], 0, a[1]), wall(b[0], 0, b[1]), wall(b[0], 0, z1), wall(a[0], 0, z1), stone, mat);
      g.panel(f, wall(a[0], -deep, a[1]), wall(b[0], -deep, b[1]), wall(b[0], 0.2, b[1]), wall(a[0], 0.2, a[1]), trim, MAT_STONE);
      // A moulding stands proud of the wall around the head.
      g.panel(f, wall(a[0], 0.2, a[1]), wall(b[0], 0.2, b[1]), wall(d[0], 0.2, d[1]), wall(c[0], 0.2, c[1]), trim, MAT_STONE);
    }
  }

  g.box(f, 0, middle, 212, 56, -1.5, 1.1, [0.3, 0.32, 0.34]);
  const walls: [Wall, number, number][] = [
    [(u, out, z) => [u, city - out, z], -100, 100],
    [(u, out, z) => [-u, bay + out, z], -100, 100],
    [(u, out, z) => [100 + out, u, z], city, bay],
    [(u, out, z) => [-100 - out, -u, z], -bay, -city],
  ];
  for (const [wall, start, end] of walls) {

    // Windows sit deep behind two storeys of arches, one bay every 8 m.
    face(wall, start, end, 1.9, 17, -1.1, stone, MAT_ARCADE);
    const first = Math.ceil((start + 4) / 8) * 8;
    let edge = start;
    for (let u = first; u <= end - 4; u += 8) {
      if (edge < u - 4) face(wall, edge, u - 4, 1.1, 17, 0, stone);
      edge = u + 4;
      archway(wall, u, 4, 2.5, 1.1, 4.4, 1.1, 7.2, 1.1);
      archway(wall, u, 4, 2.5, 8.1, 12.3, 7.2, 17, 1.1);
    }
    if (edge < end) face(wall, edge, end, 1.1, 17, 0, stone);
    const box = (u: number, w: number, deep: number, z0: number, z1: number, color: RGB, mat = MAT_STONE) => {
      const [x, y] = wall(u, 0, 0);
      const facing = end === 100;
      g.box(f, x, y, facing ? w : deep * 2, facing ? deep * 2 : w, z0, z1, color, mat);
    };
    for (let u = first - 4; u <= edge; u += 8) {
      box(u, 1.15, 0.5, 1.1, 6.4, trim);
      box(u, 0.95, 0.42, 7.5, 16.3, trim);
      box(u, 1.3, 0.62, 16.3, 16.75, trim);
      // A lamp on every pier washes the lower arcade.
      box(u, 0.34, 0.86, 4.5, 5.2, amber, MAT_EMISSIVE);
    }
    // The long fronts carry their mouldings around the corners, and those of
    // the short ends tuck in behind them.
    const long = end === 100;
    const moulding = (deep: number, z0: number, z1: number) => {
      const drop = long ? 0 : 0.16;
      box((start + end) / 2, end - start + (long ? 2 * deep + 0.4 : -0.35), deep, z0 - drop, z1 - drop, trim);
    };
    moulding(0.75, 6.7, 7.5);
    moulding(0.85, 17, 17.6);
    moulding(1.35, 17.6, 18.2);
    moulding(0.4, 19.1, 19.45);
    for (let u = start + 1.3; u < end - 1; u += 2)
      if (wall !== walls[0][0] || Math.abs(u) > 16) box(u, 0.42, 0.22, 18, 18.9, trim);
  }

  // Low slate roofs lean on the nave, whose glass ridge runs end to end.
  for (const side of [-1, 1]) {
    const [low, high] = [middle + side * 22.6, middle + side * 8];
    const run = (y0: number, z0: number, y1: number, z1: number, x0: number, x1: number, color: RGB, mat: number) =>
      side < 0
        ? g.panel(f, [x0, y0, z0], [x1, y0, z0], [x1, y1, z1], [x0, y1, z1], color, mat)
        : g.panel(f, [x1, y0, z0], [x0, y0, z0], [x0, y1, z1], [x1, y1, z1], color, mat);
    run(low, 18.2, high, 20, -98.2, 98.2, slate, MAT_ZINC);
    run(high, 20, high, 21.7, -98.2, 98.2, stone, MAT_STONE);
    run(high, 21.7, middle + side * 3.6, 23.3, -98.2, 98.2, slate, MAT_ZINC);
    run(middle + side * 3.6, 23.3, middle, 24.8, -98.2, 98.2, [0.72, 0.68, 0.55], MAT_EMISSIVE);
    for (let x = -96; x <= 96; x += 4) {
      g.box(f, x, high, 2.4, 0.5, 20.5, 21.3, amber, MAT_EMISSIVE);
      const rib = (x0: number) => run(middle + side * 3.7, 23.5, middle, 25.05, x0, x0 + 0.3, steel, MAT_STEEL);
      rib(x);
      rib(x + 2);
    }
    // Gable ends close the nave above the side arcades.
    const end = 98.2 * side;
    const point = (dy: number, z: number): Vec3 => [end, middle + dy * side, z];
    g.panel(f, point(-8, 18.2), point(8, 18.2), point(8, 21.7), point(-8, 21.7), stone, MAT_STONE);
    g.panel(f, point(-8, 21.7), point(8, 21.7), point(0, 24.8), point(0, 24.8), stone, MAT_STONE);
  }
  g.box(f, 0, middle, 196, 0.5, 25, 25.3, steel, MAT_STEEL);

  // The entrance: three tall arches between paired columns on Market Street.
  const porch = city - 2.6;
  const front: Wall = (u, out, z) => [u, porch - out, z];
  g.box(f, 0, porch + 1.3, 28, 0.3, 1.1, 14.4, [0.5, 0.36, 0.2], MAT_EMISSIVE);
  for (const u of [-8, 0, 8]) {
    archway(front, u, 4, 2.75, 1.1, 10.4, 1.1, 16.2, 1.1);
    for (const x of [-1.4, 0, 1.4]) g.box(f, u + x, porch + 0.85, 0.18, 0.2, 1.1, 13, steel, MAT_STEEL);
    for (const z of [4.6, 7.6, 10.4]) g.box(f, u, porch + 0.925, 5.1, 0.75, z, z + 0.24, steel, MAT_STEEL);
  }
  for (const side of [-1, 1]) {
    face(front, side < 0 ? -14.3 : 12, side < 0 ? -12 : 14.3, 1.1, 16.2, 0, stone);
    g.panel(f, [side * 14.3, porch, 1.1], [side * 14.3, city, 1.1], [side * 14.3, city, 16.2], [side * 14.3, porch, 16.2], stone, MAT_STONE);
  }
  for (const x of [-12, -4, 4, 12])
    for (const dx of [-0.8, 0.8]) {
      g.box(f, x + dx, porch - 1, 1.4, 1.5, 1.1, 2.3, trim);
      g.cylinder(f, x + dx, porch - 1, 0.56, 0.56, 2.3, 0.47, 0.47, 14.6, 12, trim, MAT_WASH);
      g.frustum(f, x + dx, porch - 1, 0.95, 0.95, 14.6, 1.45, 1.45, 15.8, trim);
    }
  g.box(f, 0, city - 0.85, 29.6, 6.5, 16.2, 17.85, trim);
  g.box(f, 0, city - 1.25, 31, 7.3, 17.85, 18.7, trim);
  g.box(f, 0, city - 0.6, 28.4, 4, 18.7, 21.6, stone);
  g.box(f, 0, city - 0.6, 29.4, 4.8, 21.6, 22.3, trim);

  // The tower stands on the entrance and steps back five times.
  const cy = -20.1;
  const around = (half: number): Wall[] => [
    (u, out, z) => [u, cy - half - out, z],
    (u, out, z) => [half + out, cy + u, z],
    (u, out, z) => [-u, cy + half + out, z],
    (u, out, z) => [-half - out, cy - u, z],
  ];
  const tier = (width: number, z0: number, z1: number, color: RGB, mat = MAT_WASH) =>
    g.box(f, 0, cy, width, width, z0, z1, color, mat, color, MAT_STONE);
  const corners = (at: number, width: number, z0: number, z1: number) => {
    for (const x of [-at, at]) for (const y of [-at, at]) g.box(f, x, cy + y, width, width, z0, z1, trim, MAT_WASH);
  };
  const balustrade = (half: number, z: number) => {
    const count = Math.round(half / 0.45);
    for (const wall of around(half))
      for (let k = 0; k < count; k++) {
        const [x, y] = wall(half * ((2 * k) / count - 1), 0, 0);
        g.box(f, x, y, 0.3, 0.3, z, z + 0.9, trim);
      }
    for (const side of [-1, 1]) {
      g.box(f, 0, cy + side * half, 2 * half + 0.64, 0.64, z + 0.9, z + 1.2, trim);
      g.box(f, side * half, cy, 0.64, 2 * half - 0.3, z + 0.72, z + 1.03, trim);
    }
  };

  tier(11.2, 17, 33.2, stone);
  corners(5.1, 1.6, 21, 33.5);
  tier(12.5, 33.2, 34, trim);
  tier(11, 34, 42.4, stone);
  corners(5, 1.6, 34, 42.7);
  tier(12.4, 42.4, 43, trim);
  tier(13.4, 43, 43.7, trim);
  for (const wall of around(5.6))
    for (const z of [23.6, 26.9, 30.2]) {
      const [x, y] = wall(0, 0, 0);
      g.box(f, x, y, 1.5, 1.5, z, z + 2, z > 30 ? amber : z > 25 ? [0.62, 0.42, 0.2] : [0.4, 0.28, 0.15], MAT_EMISSIVE);
      g.box(f, x, y, 2.1, 2.1, z - 0.4, z - 0.1, trim);
    }
  for (const wall of around(5.5)) {
    const point = (u: number): Point => [wall(u, 0.35, 0)[0], wall(u, 0.35, 0)[1]];
    g.facet(f, point(-3.5), point(3.5), 34.5, 41.5, [1, 0.95, 0.77], MAT_CLOCK);
    // A stone ring holds each 22-foot dial.
    for (let k = 0; k < 28; k++) {
      const on = (i: number, r: number, out: number) => {
        const a = (i / 28) * Math.PI * 2;
        return wall(Math.cos(a) * r, out, 38 + Math.sin(a) * r);
      };
      g.panel(f, on(k, 3.42, 0.55), on(k, 3.95, 0.55), on(k + 1, 3.95, 0.55), on(k + 1, 3.42, 0.55), trim, MAT_WASH);
      g.panel(f, on(k, 3.95, 0.55), on(k, 3.95, 0), on(k + 1, 3.95, 0), on(k + 1, 3.95, 0.55), trim, MAT_WASH);
    }
  }

  // An open belfry, three arches to a side, glows around its core.
  balustrade(6.2, 43.7);
  tier(6, 43.7, 50.6, [0.62, 0.45, 0.26], MAT_EMISSIVE);
  for (const wall of around(5.3)) {
    for (const u of [-3, 0, 3]) archway(wall, u, 1.5, 0.98, 43.7, 47.7, 43.7, 50.6, 1, MAT_WASH);
    for (const u of [-4.9, 4.9]) face(wall, u - 0.4, u + 0.4, 43.7, 50.6, 0, stone, MAT_WASH);
  }
  tier(11.6, 50.6, 51.2, trim);
  tier(12.4, 51.2, 51.8, trim);
  balustrade(5.6, 51.8);

  tier(8.2, 51.8, 54.2, stone);
  tier(8.9, 54.2, 54.8, trim);
  tier(3.4, 54.8, 60, [0.62, 0.45, 0.26], MAT_EMISSIVE);
  for (const a of [-3.1, -1.05, 1.05, 3.1])
    for (const side of [-3.1, 3.1]) {
      g.cylinder(f, a, cy + side, 0.42, 0.42, 54.8, 0.36, 0.36, 59.6, 8, trim, MAT_WASH);
      if (Math.abs(a) < 3) g.cylinder(f, side, cy + a, 0.42, 0.42, 54.8, 0.36, 0.36, 59.6, 8, trim, MAT_WASH);
    }
  tier(7.2, 59.6, 60.2, trim);
  tier(7.8, 60.2, 60.7, trim);
  tier(4.8, 60.7, 64, stone);
  for (const wall of around(2.4)) {
    const [x, y] = wall(0, 0, 0);
    g.box(f, x, y, 1.3, 1.3, 61.2, 63.2, amber, MAT_EMISSIVE);
  }
  tier(5.5, 64, 64.5, trim);
  g.cylinder(f, 0, cy, 1.1, 1.1, 64.5, 1.1, 1.1, 67.6, 12, amber, MAT_EMISSIVE);
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    g.cylinder(f, Math.cos(a) * 1.75, cy + Math.sin(a) * 1.75, 0.22, 0.22, 64.5, 0.2, 0.2, 67.6, 6, trim, MAT_WASH);
  }
  g.cylinder(f, 0, cy, 2.25, 2.25, 67.6, 2.25, 2.25, 68.2, 16, trim, MAT_WASH);
  g.dome(f, 0, cy, 1.9, 1.9, 68.2, 1.9, 5, 16, slate, MAT_STEEL);
  g.cylinder(f, 0, cy, 0.3, 0.3, 69.8, 0.1, 0.1, 83.1, 6, trim, MAT_STEEL);

  // A steel canopy shelters the ferry side, open between its ribs, so that
  // the lower arches show through it from above.
  for (const [y, h] of [[bay + 0.95, 0.2], [bay + 2.05, 0.2], [bay + 3.1, 0.34]])
    g.box(f, 0, y, 200, 0.18, 7.62, 7.62 + h, steel, MAT_STEEL);
  for (let x = -100; x <= 100; x += 2) g.box(f, x, bay + 1.95, x % 8 ? 0.16 : 0.24, 2.5, 7.46, x % 8 ? 7.58 : 7.74, steel, MAT_STEEL);
  apron(g, f, bay);
  // The Embarcadero's palms, and the trees by the ferry gates.
  for (const [x, i] of [-91, -84, -72, -66, -55, -47, -37, 49, 59, 67, 74, 85, 91].map((x, i) => [x, i]))
    palm(g, f, [x, -43], i);
  [[46, 37], [46, 41], [46, 46], [47, 50]].forEach(([x, y], i) => tree(g, f, [x, y], i, 0.75));
}

const lamplight: RGB = [1, 0.8, 0.52];
const iron: RGB = [0.13, 0.15, 0.16];

/** The walk along the water behind the building, on its pier. The gap in the rail is a landing stage. */
function apron(g: GeoBuilder, f: LocalFrame, bay: number) {
  const concrete: RGB = [0.43, 0.43, 0.42];
  // Clear of the filled ground, which rises towards both ends of the pier.
  const top = 2.1;
  g.box(f, 1.5, 29.9, 205, 4.2, -1.5, top - 0.17, [0.3, 0.32, 0.34]);
  for (let x = -100; x < 103; x += 4)
    for (const [y0, y1] of [[bay + 1.1, 26.6], [26.68, 31.7]]) {
      const tone = 0.86 + 0.2 * (Math.abs(Math.sin(x * 12.9 + y0 * 7.7) * 437.5) % 1);
      g.flatPoly(f, [[x + 0.05, y0], [x + 3.95, y0], [x + 3.95, y1], [x + 0.05, y1]], top, concrete.map((c) => c * tone) as RGB);
    }
  for (const [from, to] of [[-101, -58], [-48, 17]]) {
    for (const z of [top + 0.48, top + 1.03]) g.strutLngLat([...g.lngLatAt(f, from, 31.8), z], [...g.lngLatAt(f, to, 31.8), z], 0.04, iron, MAT_STEEL);
    const posts = Math.round((to - from) / 2.4);
    for (let i = 0; i <= posts; i++) g.box(f, from + ((to - from) * i) / posts, 31.8, 0.1, 0.1, top - 0.17, top + 0.93, iron, MAT_STEEL);
  }
  for (let x = -92; x <= 100; x += 16) {
    if (Math.abs(x + 53) > 6) post(g, f, x, 30.6, top, 4.2);
    g.box(f, x + 8, 29.6, 2.4, 0.6, top + 0.38, top + 0.51, [0.42, 0.3, 0.2]);
    for (const s of [-0.9, 0.9]) g.box(f, x + 8 + s, 29.6, 0.16, 0.5, top, top + 0.38, iron, MAT_STEEL);
  }
}

/** A lamp post with one lantern. */
function post(g: GeoBuilder, f: LocalFrame, x: number, y: number, z: number, h: number) {
  g.cylinder(f, x, y, 0.13, 0.13, z, 0.07, 0.07, z + h, 6, iron, MAT_STEEL);
  g.cylinder(f, x, y, 0.16, 0.16, z + h, 0.27, 0.27, z + h + 0.5, 8, lamplight, MAT_EMISSIVE, iron, MAT_STEEL);
}

/**
 * Between the building and the city: Herb Caen Way, the rails and the two
 * platforms of the F line, and the double row of palms that bends around the
 * plaza. All of them stand where OpenStreetMap maps them; the shelters, the
 * lamps, the benches and the streetcar at the stop are guesses.
 */
function forecourt(g: GeoBuilder) {
  const f = g.frame(-122.39342, 37.79555, -53.9);
  const brick: RGB = [0.4, 0.33, 0.29], stone: RGB = [0.5, 0.49, 0.46], bed: RGB = [0.27, 0.27, 0.27];
  g.box(f, 0, -38.45, 212, 17.3, -1.2, 0.05, stone);
  for (let x = -106; x < 105; x += 4)
    for (let y = -47; y < -30; y += 4.3) {
      const band = Math.abs(Math.round(x / 4)) % 4 === 0;
      g.flatPoly(f, [[x + 0.04, y + 0.04], [x + 3.96, y + 0.04], [x + 3.96, y + 4.26], [x + 0.04, y + 4.26]], 0.21, band ? stone : brick);
    }
  for (let x = -98; x <= 98; x += 14) {
    if (Math.abs(x) > 6) post(g, f, x, -46, 0.21, 5.6);
    if (Math.abs(x) < 20) continue;
    g.box(f, x + 5, -34.4, 2.6, 0.7, 0.55, 0.7, [0.42, 0.3, 0.2]);
    for (const s of [-1, 1]) g.box(f, x + 5 + s, -34.4, 0.2, 0.6, 0.21, 0.55, stone);
  }
  for (let x = -15; x <= 15; x += 2) g.cylinder(f, x, -46.4, 0.12, 0.12, 0.2, 0.12, 0.12, 1.15, 8, iron, MAT_STEEL);

  // Two tracks: rails let into a paved bed.
  for (const line of [
    [[-113.4, -65.4], [-99.5, -65], [-52.5, -64.8], [1.8, -64.8], [58.4, -64.8], [68.9, -64.5], [78.5, -63.9], [104.5, -60.3]],
    [[-113.5, -69.6], [-98, -69.1], [-59.2, -68.4], [1.8, -68.5], [55.7, -68.7], [81.5, -66.8], [102.2, -64.9]],
  ]) for (let i = 1; i < line.length; i++) {
    const [[ax, ay], [bx, by]] = [line[i - 1], line[i]];
    const strip = (o0: number, o1: number, color: RGB, mat: number) =>
      g.panel(f, [ax, ay + o0, 0.2], [bx, by + o0, 0.2], [bx, by + o1, 0.2], [ax, ay + o1, 0.2], color, mat);
    strip(-1.4, -0.8, bed, MAT_STONE);
    strip(-0.8, -0.66, [0.62, 0.62, 0.62], MAT_STEEL);
    strip(-0.66, 0.66, bed, MAT_STONE);
    strip(0.66, 0.8, [0.62, 0.62, 0.62], MAT_STEEL);
    strip(0.8, 1.4, bed, MAT_STONE);
  }

  for (const [x0, x1, y0, y1, ramp, back] of [[-39.2, -16.1, -62.9, -60, -51.3, 1], [19.1, 43, -74.1, -71.5, 54.7, -1]]) {
    const mid = (x0 + x1) / 2, y = (y0 + y1) / 2;
    g.box(f, mid, y, x1 - x0, y1 - y0, -0.8, 0.42, stone, MAT_STONE, [0.56, 0.55, 0.52]);
    g.box(f, ramp, y, 2.6, y1 - y0, -0.8, 1.06, stone, MAT_STONE, [0.56, 0.55, 0.52]);
    // A glass-backed shelter with a light under its roof.
    for (const x of [mid - 5, mid + 5]) {
      g.box(f, x, y + back * 0.35, 6.6, 1.9, 2.95, 3.1, iron, MAT_STEEL);
      g.box(f, x, y + back * 0.35, 5.8, 0.24, 2.74, 2.8, lamplight, MAT_EMISSIVE);
      for (const s of [-3, 0, 3]) g.cylinder(f, x + s, y + back * 1.1, 0.09, 0.09, 0.42, 0.09, 0.09, 2.95, 6, iron, MAT_STEEL);
      g.panel(f, [x - 2.9, y + back * 1.1, 0.9], [x + 2.9, y + back * 1.1, 0.9], [x + 2.9, y + back * 1.1, 2.5], [x - 2.9, y + back * 1.1, 2.5], [0.3, 0.38, 0.42], MAT_GLASS_MOD);
      g.box(f, x, y + back * 0.6, 4, 0.45, 0.85, 0.93, [0.42, 0.3, 0.2]);
    }
  }
  streetcar(g, f, -28, -64.8);

  const palms: Point[] = [
    [-99.6, -95.4], [-91, -97], [-82.2, -99.5], [-83.2, -106.6], [-74.1, -100.9], [-75.8, -109.1], [-65.3, -103], [-66.8, -110.8],
    [-55.9, -104.9], [-57.4, -112.6], [-47.3, -106], [-48.5, -114.4], [-38.4, -107], [-39.4, -115.6], [-29.6, -108.6], [-30.4, -116.6],
    [-21, -109.1], [-21.6, -117.4], [-12.1, -109.8], [-12.7, -118.7], [-3.3, -120], [-2.7, -130.8], [6.2, -129.1], [26.4, -126], [27.6, -133.3],
    [35.3, -125.7], [36.4, -132.4], [33.2, -117.3], [31.7, -108], [40.8, -106.8], [42.5, -115.3], [49.2, -105.8], [51.3, -113.8],
    [57.9, -104.3], [59.6, -112.2], [66.7, -102], [69, -110], [76.1, -99.2], [78.3, -107.9], [84.6, -96.8], [86.5, -105.3],
    [92.7, -93.9], [95.3, -102.1], [101.4, -91.1], [103.9, -99.6],
  ];
  palms.forEach((at, i) => palm(g, f, at, i + 3));
}

/** One of the F line's streamlined cars of the 1940s, in green and cream. */
function streetcar(g: GeoBuilder, f: LocalFrame, x: number, y: number) {
  const green: RGB = [0.12, 0.3, 0.2], cream: RGB = [0.8, 0.74, 0.6];
  const hull = (z0: number, z1: number, w0: number, w1: number, l0: number, l1: number, color: RGB, mat: number) =>
    g.loft(f, x, y, [{ z: z0, hw: l0, hd: w0, r: 0.9 }, { z: z1, hw: l1, hd: w1, r: 0.9 }], color, mat, 1, color);
  hull(0.5, 1.55, 1.28, 1.28, 7, 7, green, MAT_STEEL);
  hull(1.55, 2.6, 1.26, 1.2, 6.95, 6.7, [1, 0.84, 0.58], MAT_EMISSIVE);
  hull(2.6, 3.15, 1.22, 0.95, 6.75, 6.2, cream, MAT_STEEL);
  for (let i = -6; i <= 6; i++) g.box(f, x + i, y, 0.24, 2.6, 1.35, 2.42, cream, MAT_STEEL);
  g.box(f, x, y, 13.4, 1.9, 0.2, 0.5, [0.05, 0.05, 0.05]);
  g.lineLngLat([...g.lngLatAt(f, x + 1, y), 3.1], [...g.lngLatAt(f, x - 5.4, y), 5.6], iron, 1);
}
