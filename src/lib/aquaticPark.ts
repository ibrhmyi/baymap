import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB, Vec3 } from "./landmarks3d";
import { along, band, bar, noise, shade } from "./masonry";
import { MAT_EMISSIVE, MAT_STEEL, MAT_STONE } from "./materials";

/**
 * The Aquatic Park bathhouse, now the Maritime Museum, by William Mooser and
 * his son, finished in 1939 and shaped like a ship. Known: the oval outline,
 * four storeys of white concrete that step back, tubular rails round the
 * decks, round windows like portholes beside large plain ones, a small wing
 * of glass block at the east end of the third floor, and the stands on both
 * sides (OpenStreetMap). Two round towers beyond them once held loudspeakers;
 * their places and heights are surveyed. Guessed: each storey's height and
 * length, the number of windows, the rows of the stands and the slots and
 * hoods of the towers.
 */
export const aquaticPark: typeof LANDMARK_BUILDERS = [
  ["Aquatic Park Bathhouse", bathhouse], ["Aquatic Park stands", stands],
  ["Aquatic Park speaker tower, east", (g) => speakerTower(g, [-122.42257, 37.80673], 10.6, 1)],
  ["Aquatic Park speaker tower, west", (g) => speakerTower(g, [-122.42527, 37.80662], 11.5, -1)],
];

const white: RGB = [0.56, 0.565, 0.55];
const deck: RGB = [0.37, 0.36, 0.33];
const chrome: RGB = [0.62, 0.64, 0.65];
const lamp: RGB = [0.88, 0.67, 0.42];
const glass: RGB = [0.1, 0.135, 0.155];
const concrete: RGB = [0.42, 0.405, 0.37];
const cx = -1.7;
/** The stands' first and last seat. */
const [TOP, LOW] = [4.7, 0.2];

/** A long shape with round ends: half its length, half its width. */
const oval = (long: number, r: number, cy: number, x = cx): Point[] => {
  const ring: Point[] = [], n = 14;
  for (const s of [1, -1]) for (let i = 0; i <= n; i++) {
    const t = -Math.PI / 2 + (Math.PI * i) / n;
    ring.push([x + s * (long - r + r * Math.cos(t)), cy + s * r * Math.sin(t)]);
  }
  return ring;
};

function bathhouse(g: GeoBuilder) {
  const f = g.frame(-122.42388, 37.80641, 9.2);
  // The beach is a storey below the street, so the lowest floor shows only there.
  storey(g, f, 40.2, 10.3, 1.7, [-6, 2.4], [-1.6, 1], { portholes: true, sides: 1 });
  storey(g, f, 38.6, 8.4, 0.1, [2.3, 5.8], [3.1, 5.1], { portholes: true, sides: 2 });
  storey(g, f, 25.5, 6, 0.3, [5.7, 8.5], [6.5, 7.9], { portholes: false, sides: 2 });
  storey(g, f, 8.6, 3.5, 0.3, [8.4, 10.7], [9, 10.1], { portholes: true, sides: 2 });
  // Glass blocks close the third floor's east end.
  const wing = oval(4.6, 3.2, 0.3, 24.6);
  g.prism(f, wing, 5.9, 8.1, [0.36, 0.44, 0.42], MAT_EMISSIVE, deck, MAT_STONE);
  band(g, f, wing, 0.25, 8.1, 8.32, white);
  for (const z of [6.45, 7, 7.55]) band(g, f, wing, 0.16, z, z + 0.06, shade(white, 0.75));

  // The street door stands in a round-shouldered porch.
  g.box(f, -1.9, -9.2, 12.6, 2.6, -1, 6.6, shade(white, 1.04), MAT_STONE);
  const { wall } = along(g, f, [-8.2, -10.5], [4.4, -10.5]);
  for (let i = 0; i < 4; i++) g.panel(wall, [1.5 + i * 2.45, -0.17, 2.5], [3.75 + i * 2.45, -0.17, 2.5], [3.75 + i * 2.45, -0.17, 5.2], [1.5 + i * 2.45, -0.17, 5.2], shade(lamp, 0.6 + 0.2 * noise(i, 5)), MAT_EMISSIVE);
  bar(g, wall, [0.9, 11.7], [5.4, 5.62], 1.9, chrome, MAT_STEEL);
  g.box(f, -1.9, -11.9, 13.6, 3.4, -1.5, 2.42, concrete, MAT_STONE);

  // A mast with a yard and a lamp stands where a ship would carry it.
  g.cylinder(f, cx, 0.3, 0.12, 0.12, 10.6, 0.05, 0.05, 18, 8, chrome, MAT_STEEL);
  g.box(f, cx, 0.3, 3.2, 0.2, 15, 15.2, chrome, MAT_STEEL);
}

interface Look { portholes: boolean; sides: 1 | 2 }

/** One storey: white walls, windows, a thin slab for a roof and rails round it. */
function storey(g: GeoBuilder, f: LocalFrame, long: number, r: number, cy: number, [z0, z1]: Point, [sill, head]: Point, look: Look) {
  const ring = oval(long, r, cy);
  g.prism(f, ring, z0, z1, white, MAT_STONE, deck, MAT_STONE);
  band(g, f, ring, 0.42, z1 - 0.06, z1 + 0.2, shade(white, 1.08));
  g.deck(f, oval(long - 0.5, r - 0.5, cy), z1 + 0.4, deck, MAT_STONE);
  rails(g, f, oval(long + 0.15, r + 0.15, cy), z1 + 0.2);
  // Big plain panes along the sides, on the beach side first.
  const half = long - r;
  for (const s of look.sides === 1 ? [1] : [1, -1]) {
    const { wall, span } = along(g, f, [cx + s * half, cy + s * r], [cx - s * half, cy + s * r]);
    const bays = Math.round(span / 3.3), wide = span / bays;
    bar(g, wall, [0.2, span - 0.2], [head, head + 0.18], 0.34, shade(white, 1.1));
    for (let i = 0; i < bays; i++) {
      const n = noise(i + long, s * 3 + z1), lit = noise(Math.floor(i / 3) + long, s + z1) < 0.45, a = i * wide + 0.22, b = (i + 1) * wide - 0.22;
      const mid = (a + b) / 2;
      for (const [l, q] of [[a, mid - 0.05], [mid + 0.05, b]]) g.panel(wall, [l, -0.18, sill], [q, -0.18, sill], [q, -0.18, head], [l, -0.18, head],
        lit ? shade(lamp, 0.45 + 0.4 * n) : shade(glass, 0.8 + 0.6 * n), lit ? MAT_EMISSIVE : MAT_STONE);
    }
  }
  if (!look.portholes) return;
  // Round windows follow the curve of the ends.
  const count = r > 5 ? 5 : 3, size = r > 5 ? 0.62 : 0.4;
  for (const s of [1, -1]) for (let i = 0; i < count; i++) {
    const t = ((i + 0.5) / count - 0.5) * Math.PI * 0.92, at = g.lngLatAt(f, cx + s * (half + (r - 0.03) * Math.cos(t)), cy + s * r * Math.sin(t));
    porthole(g, g.frame(...at, 9.2 + (t * 180) / Math.PI + (s > 0 ? 90 : -90)), 0, (sill + head) / 2, size, i + long);
  }
}

/** A round pane in a metal ring, on a wall whose street is at -y. */
function porthole(g: GeoBuilder, wall: LocalFrame, x: number, z: number, r: number, i: number) {
  const at = (rad: number, k: number, y: number): Vec3 => [x + rad * Math.cos((k * Math.PI) / 8), y, z + rad * Math.sin((k * Math.PI) / 8)];
  const lit = noise(i, z) < 0.55, color = lit ? shade(lamp, 0.55 + 0.4 * noise(z, i)) : glass;
  for (let k = 0; k < 16; k++) {
    g.tri(wall, [x, -0.2, z], at(r, k, -0.2), at(r, k + 1, -0.2), color, lit ? MAT_EMISSIVE : MAT_STONE);
    g.panel(wall, at(r, k, -0.2), at(r + 0.14, k, -0.24), at(r + 0.14, k + 1, -0.24), at(r, k + 1, -0.2), chrome, MAT_STEEL);
    g.panel(wall, at(r + 0.14, k, -0.24), at(r + 0.14, k, 0), at(r + 0.14, k + 1, 0), at(r + 0.14, k + 1, -0.24), shade(chrome, 0.7), MAT_STEEL);
  }
}

/** Three tubes on thin posts, as on a liner. */
function rails(g: GeoBuilder, f: LocalFrame, ring: Point[], z: number) {
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length], long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const parts = Math.max(1, Math.round(long / 2.2));
    for (const up of [0.4, 0.72, 1.05]) g.lineLngLat([...g.lngLatAt(f, ...a), z + up], [...g.lngLatAt(f, ...b), z + up], chrome);
    if (long < 2.2 && i % 2) return;
    for (let k = 0; k < parts; k++) {
      const [x, y] = [a[0] + ((b[0] - a[0]) * k) / parts, a[1] + ((b[1] - a[1]) * k) / parts];
      g.cylinder(f, x, y, 0.035, 0.035, z - 0.1, 0.035, 0.035, z + 1.05, 4, chrome, MAT_STEEL);
    }
  });
}

/** Concrete steps to sit on, facing the lagoon on both sides of the building. */
function stands(g: GeoBuilder) {
  const f = g.frame(-122.42388, 37.80641, 9.2);
  // Top corners, then the bottom corners below them, and the heights of both.
  const parts: [Point, Point, Point, Point, number, number, number][] = [
    [[42.4, 8], [77.2, 23.2], [70.2, 38.4], [33.6, 22], TOP, LOW, 11],
    [[81.7, 25.3], [121.4, 44.2], [114.3, 59.3], [74.3, 40.6], TOP, LOW, 11],
    [[-70.7, 25.2], [-44.9, 12.1], [-38.8, 18.4], [-68.4, 28.6], LOW + 2.1, LOW, 5],
  ];
  for (const [a, b, c, d, high, low, rows] of parts) {
    const mix = (p: Point, q: Point, t: number): Point => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    const foot = low - 5, rise = (high - low) / rows;
    for (let i = 0; i < rows; i++) {
      const [p, q, r, s] = [mix(a, d, i / rows), mix(b, c, i / rows), mix(b, c, (i + 1) / rows), mix(a, d, (i + 1) / rows)], z = high - i * rise;
      const tone = shade(concrete, 0.95 + 0.08 * noise(i, high + a[0]));
      g.panel(f, [...p, z], [...q, z], [...r, z], [...s, z], tone, MAT_STONE);
      g.panel(f, [...s, z - rise], [...r, z - rise], [...r, z], [...s, z], shade(tone, 0.62), MAT_STONE);
      for (const [u, v] of [[p, s], [q, r]]) g.panel(f, [...u, foot], [...v, foot], [...v, z], [...u, z], shade(concrete, 0.8), MAT_STONE);
    }
    // A low wall runs along the back; two handrails lead down.
    const back = along(g, f, a, b);
    g.box(back.wall, back.span / 2, -0.2, back.span, 0.4, foot, high + 1, shade(concrete, 1.06), MAT_STONE);
    for (const t of [0.33, 0.67]) for (let i = 0; i < rows; i++) {
      const [p, s] = [mix(mix(a, d, i / rows), mix(b, c, i / rows), t), mix(mix(a, d, (i + 1) / rows), mix(b, c, (i + 1) / rows), t)];
      g.lineLngLat([...g.lngLatAt(f, ...p), high - i * rise + 0.95], [...g.lngLatAt(f, ...s), high - (i + 1) * rise + 0.95], shade(chrome, 0.4));
    }
  }
}

/** A round tower whose slotted top turned its loudspeakers to the lagoon. */
function speakerTower(g: GeoBuilder, [lng, lat]: Point, high: number, side: 1 | -1) {
  const f = g.frame(lng, lat, 9.2), r = 2.35, top = high - 3.2;
  g.cylinder(f, 0, 0, r + 0.25, r + 0.25, -2.5, r + 0.25, r + 0.25, 0.6, 28, shade(white, 0.85), MAT_STONE);
  g.cylinder(f, 0, 0, r, r, 0.4, r, r, top, 28, white, MAT_STONE);
  // Rings with dark gaps between them, held by a core.
  g.cylinder(f, 0, 0, r - 0.45, r - 0.45, top - 0.1, r - 0.45, r - 0.45, high - 0.4, 24, glass, MAT_STONE);
  for (let i = 0; i < 4; i++) {
    const z = top + 0.35 + i * 0.68;
    g.cylinder(f, 0, 0, r + 0.08, r + 0.08, z, r + 0.08, r + 0.08, z + 0.26, 28, shade(white, 1.06), MAT_STONE);
  }
  g.cylinder(f, 0, 0, r + 0.3, r + 0.3, high - 0.3, r + 0.3, r + 0.3, high, 28, shade(white, 1.08), MAT_STONE, deck, MAT_STONE);
  // A fin like a ship's bow stiffens the side away from the water.
  g.box(f, side * (r + 0.35), 0, 1.3, 0.5, -2.5, top - 0.6, shade(white, 0.95), MAT_STONE);
  g.box(f, 0, -r + 0.05, 0.95, 0.5, 0.3, 2.6, shade(glass, 0.8), MAT_STONE);
}
