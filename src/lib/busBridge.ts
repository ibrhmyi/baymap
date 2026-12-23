import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB, Vec3 } from "./landmarks3d";
import { MAT_CONCRETE, MAT_EMISSIVE, MAT_GLASS_MOD, MAT_STEEL, MAT_STONE } from "./materials";

/**
 * The bridge that carries the Transbay buses over Howard Street and into the
 * third floor of the Salesforce Transit Center. Known: both lanes and the
 * tower stand where OpenStreetMap maps them; one narrow tower and one plane of
 * cables on the centre line (OPAC, its engineers); 101 m on cables, a tower 27 m above
 * the deck and 39 m above the street (TJPA); a box girder viaduct south of it
 * (Shimmick, the builder). Guessed: the number of cables, the tower's taper,
 * the piers and the lamps. Heights are above the sea, on the map's terrain.
 */
export const busBridge: typeof LANDMARK_BUILDERS = [["Transbay bus bridge", build]];

const concrete: RGB = [0.62, 0.62, 0.61];
const pale: RGB = [0.8, 0.8, 0.79];
const asphalt: RGB = [0.17, 0.175, 0.185];
const steel: RGB = [0.72, 0.73, 0.74];
const lamp: RGB = [1, 0.8, 0.55];

/** Along the ramp, from the terminal south: centre line, deck, half width, ground. */
const stations = [
  { x: -200.8, y: 4, z: 18.6, half: 8, ground: 7 },
  { x: -200.8, y: -24, z: 18.6, half: 8, ground: 7 },
  { x: -197, y: -45, z: 18.6, half: 8.3, ground: 7.2 },
  { x: -190.6, y: -62, z: 18.6, half: 8.6, ground: 7.3 },
  { x: -182.6, y: -78.2, z: 18.6, half: 8.6, ground: 7.4 },
  { x: -175.4, y: -95, z: 18.6, half: 8.2, ground: 7.4 },
  { x: -168.3, y: -116, z: 18.7, half: 7.5, ground: 7.3 },
  { x: -166.3, y: -139, z: 18.8, half: 6.5, ground: 7.8 },
  { x: -166, y: -174, z: 18.9, half: 6.1, ground: 9.2 },
  { x: -164.9, y: -202, z: 19.2, half: 5, ground: 10.5 },
  { x: -164.4, y: -222, z: 19.5, half: 4.4, ground: 11.6 },
  { x: -166, y: -253, z: 20, half: 4.4, ground: 13.6 },
  { x: -167, y: -300, z: 21, half: 4.4, ground: 15.8 },
  { x: -168.2, y: -344, z: 22.8, half: 4.4, ground: 17.6 },
  { x: -168.7, y: -378, z: 25, half: 4.4, ground: 22.5 },
  { x: -169.3, y: -401, z: 26.6, half: 4.4, ground: 26 },
];
const TOWER = 4;

function build(g: GeoBuilder) {
  const f = g.frame(-122.39687, 37.78912, 45);
  const turn = (i: number) => {
    const a = stations[Math.max(0, i - 1)], b = stations[Math.min(stations.length - 1, i + 1)];
    return Math.atan2(b.y - a.y, b.x - a.x);
  };
  const along = stations.map((s, i) => stations.slice(1, i + 1).reduce((n, q, k) => n + Math.hypot(q.x - stations[k].x, q.y - stations[k].y), 0));
  /** A point `d` metres along the ramp, `across` from its middle, `up` from the road. */
  const at = (d: number, across: number, up: number): Vec3 => {
    const i = Math.max(1, along.findIndex((n) => n >= d)), t = (d - along[i - 1]) / (along[i] - along[i - 1]);
    const [p, q] = [stations[i - 1], stations[i]], [u, v] = [turn(i - 1), turn(i)];
    const a = u + t * (v - u), mix = (k: "x" | "y" | "z") => p[k] + t * (q[k] - p[k]);
    return [mix("x") - across * Math.sin(a), mix("y") + across * Math.cos(a), mix("z") + up];
  };
  const spot = (d: number, across: number) => {
    const [x, y, z] = at(d, across, 0), [nx, ny] = at(d + 0.5, across, 0);
    return { frame: g.frame(...g.lngLatAt(f, x, y), 45 + (Math.atan2(ny - y, nx - x) * 180) / Math.PI), z };
  };
  const north = along[2] - 6, south = along[7], tower = along[TOWER];

  for (let i = 1; i < stations.length; i++) {
    const [a, b] = [stations[i - 1], stations[i]], [u, v] = [turn(i - 1), turn(i)];
    const p = (s: typeof a, angle: number, across: number, up: number): Vec3 =>
      [s.x - across * Math.sin(angle), s.y + across * Math.cos(angle), s.z + up];
    const strip = (o0: number, o1: number, z0: number, z1: number, color: RGB, material = MAT_STONE) => {
      // Offsets are from the nearer edge when they are negative.
      const on = (s: typeof a, o: number) => Math.sign(o) * (s.half - (Math.abs(o) % 100));
      g.panel(f, p(a, u, on(a, o0), z0), p(b, v, on(b, o0), z0), p(b, v, on(b, o1), z1), p(a, u, on(a, o1), z1), color, material);
    };
    g.panel(f, p(a, u, -a.half, 0), p(b, v, -b.half, 0), p(b, v, b.half, 0), p(a, u, a.half, 0), asphalt, MAT_STONE);
    // 100 is the edge itself on either side, so 103 lies 3 m in from it.
    for (const s of [-1, 1]) {
      strip(s * 100, s * 100, -0.4, 1.05, concrete);
      strip(s * 100, s * 100.4, 1.05, 1.05, pale);
      strip(s * 100.4, s * 100.4, 1.05, 0, concrete);
      strip(s * 100, s * 102.2, -0.4, -0.7, concrete);
      strip(s * 102.2, s * 102.8, -0.7, -2.1, concrete);
    }
    g.panel(f, p(a, u, -a.half + 2.8, -2.1), p(b, v, -b.half + 2.8, -2.1), p(b, v, b.half - 2.8, -2.1), p(a, u, a.half - 2.8, -2.1), concrete, MAT_STONE);
  }

  // The kerb between the two lanes, where the cables come down.
  const span = 26;
  for (let i = 0; i < span; i++) {
    const [d0, d1] = [i, i + 1].map((k) => north + ((south - north) * k) / span);
    if (Math.abs((d0 + d1) / 2 - tower) < 3) continue;
    for (const s of [-1, 1]) g.panel(f, at(d0, s * 0.8, 0), at(d1, s * 0.8, 0), at(d1, s * 0.8, 0.45), at(d0, s * 0.8, 0.45), pale, MAT_STONE);
    g.panel(f, at(d0, -0.8, 0.45), at(d1, -0.8, 0.45), at(d1, 0.8, 0.45), at(d0, 0.8, 0.45), pale, MAT_STONE);
  }

  // One tower, narrow across the road and tapering in both directions.
  const t = spot(tower, 0), top = 46;
  g.frustum(t.frame, 0, 0, 4.4, 3, 5, 3.7, 2.1, t.z - 0.4, pale, MAT_CONCRETE);
  g.frustum(t.frame, 0, 0, 3.5, 1.8, t.z - 0.4, 1.9, 1.1, top, pale, MAT_CONCRETE, 0, pale);
  const rope = (d: number, up: number) => {
    const foot = at(d, 0, 0.45), side = Math.sign(d - tower);
    const [lng, lat] = g.lngLatAt(f, foot[0], foot[1]);
    const head = g.lngLatAt(t.frame, side * 0.9, 0);
    g.strutLngLat([lng, lat, foot[2]], [...head, up], 0.11, steel, MAT_STEEL);
    const s = spot(d, 0);
    g.box(s.frame, 0, 0, 1.1, 0.5, s.z + 0.3, s.z + 1.1, steel, MAT_STEEL);
  };
  for (let i = 0; i < 6; i++) rope(tower - 8.5 - i * 5.2, top - 9.6 + i * 1.5);
  for (let i = 0; i < 8; i++) rope(tower + 9 + i * 6.6, top - 11.6 + i * 1.4);

  // Piers: a pair of columns under the bridge's south end, then one each.
  for (const d of [north - 2, south + 1, south + 34, south + 66, south + 98, south + 132, south + 166, south + 200, south + 230]) {
    const i = along.findIndex((n) => n >= d), s = spot(d, 0), ground = stations[i].ground;
    if (s.z - 2.2 - ground < 1.5) continue;
    const wide = stations[i].half > 6;
    g.box(s.frame, 0, 0, 1.9, wide ? 8.8 : 4, s.z - 3.3, s.z - 1.9, concrete, MAT_CONCRETE);
    for (const y of wide ? [-3.2, 3.2] : [0])
      g.cylinder(s.frame, 0, y, 0.85, wide ? 0.85 : 1.2, ground - 3, 0.85, wide ? 0.85 : 1.2, s.z - 3.2, 14, concrete, MAT_CONCRETE);
  }

  // The way in: a dark opening in the terminal's long south wall.
  const mouth: Point[] = [[-192.6, -25.75], [-209, -25.75]];
  const wall = (z0: number, z1: number, inset: number, color: RGB, material: number) => {
    const [a, b] = mouth.map(([x, y], i) => [x + (i ? inset : -inset), y] as Point);
    g.panel(f, [...a, z0], [...b, z0], [...b, z1], [...a, z1], color, material);
  };
  wall(18.7, 23.6, 0, [0.1, 0.1, 0.11], MAT_STONE);
  mouth.forEach(([x, y], i) => { mouth[i] = [x, y - 0.25]; });
  wall(22.6, 22.9, 0.9, lamp, MAT_EMISSIVE);

  for (let d = 34; d < along.at(-1)! - 8; d += 26) {
    if (Math.abs(d - tower) < 5) continue;
    const half = Math.hypot(...([0, 1] as const).map((k) => at(d, 1, 0)[k] - at(d, 0, 0)[k]) as [number, number]);
    const i = along.findIndex((n) => n >= d), edge = (stations[i - 1].half + (stations[i].half - stations[i - 1].half) * ((d - along[i - 1]) / (along[i] - along[i - 1])) - 0.2) * half;
    const s = spot(d, edge);
    g.cylinder(s.frame, 0, 0, 0.1, 0.1, s.z + 1, 0.06, 0.06, s.z + 6.4, 3, steel, MAT_STEEL);
    g.box(s.frame, 0, -0.7, 0.3, 1.3, s.z + 6.3, s.z + 6.5, lamp, MAT_EMISSIVE);
  }
  bus(g, spot(tower + 40, 3.6));
  bus(g, spot(tower - 20, -4.4));
  bus(g, spot(tower + 150, -2.1));
}

/** A Transbay coach, about 13.7 m long. */
function bus(g: GeoBuilder, { frame, z }: { frame: LocalFrame; z: number }) {
  const body: RGB = [0.78, 0.8, 0.79];
  g.box(frame, 0, 0, 13.7, 2.6, z + 0.4, z + 1.45, body, MAT_STEEL);
  g.box(frame, 0, 0, 13.5, 2.45, z + 1.45, z + 2.9, [0.42, 0.46, 0.5], MAT_GLASS_MOD);
  g.box(frame, 0, 0, 13.7, 2.6, z + 2.9, z + 3.4, body, MAT_STEEL);
  for (const x of [-4.6, 4.9])
    for (const y of [-1.2, 1.2]) g.box(frame, x, y, 1, 0.62, z + 0.05, z + 0.75, [0.05, 0.05, 0.055]);
}
