import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB, Vec3 } from "./landmarks3d";
import { along, band, bar, grow, noise, openings, shade, stairs } from "./masonry";
import { MAT_EMISSIVE, MAT_FOLIAGE, MAT_STEEL, MAT_STONE } from "./materials";
import { tree } from "./planting";

/**
 * Louise M. Davies Symphony Hall, by Skidmore, Owings & Merrill with Pietro
 * Belluschi, 1980. Known: the outline, the measured height, the curved front
 * that looks across the corner at City Hall, its green glass between pale
 * uprights "like a piano keyboard", and Henry Moore's bronze of four pieces
 * on the corner. Guessed: the storeys, the setbacks, the west wing's height,
 * the drums at both ends of the curve above the ground, and the planting.
 */
export const symphonyHall: typeof LANDMARK_BUILDERS = [
  ["Davies Symphony Hall", hall],
  ["Davies Symphony Hall corner", corner],
];

const frame = (g: GeoBuilder) => g.frame(-122.4206, 37.7776, 9.2);
const pale: RGB = [0.5, 0.485, 0.45];
const roof: RGB = [0.25, 0.245, 0.235];
const bronze: RGB = [0.19, 0.14, 0.09];
const lamp: RGB = [0.82, 0.62, 0.38];

// The long curve from Van Ness Avenue round to Grove Street.
const curve: Point[] = [[48.6, -11.4], [48.8, -3], [48.7, 5], [47.8, 14.4], [45.6, 21.4], [40.9, 29.1], [36.5, 33.9], [31.7, 37.4], [26.2, 40], [20.6, 41.9], [14.6, 42.9], [5, 43.2], [-4.4, 43.2]];
const body: Point[] = [[-27.6, -33.8], [48.6, -33.8], ...curve, [-27.6, 43]];

function hall(g: GeoBuilder) {
  const f = frame(g), top = 18.6;
  // The foyers: four storeys of glass, each floor a pale ledge running round.
  g.prism(f, grow(body, -1.3), -4, top - 0.3, shade(pale, 0.7), MAT_STONE, roof, MAT_STONE);
  const floors = [0.7, 5.9, 10.1, 14.3, 17.4];
  floors.slice(1).forEach((z, i) => band(g, f, body, i === 3 ? 0.55 : 0.35, z, i === 3 ? 19.4 : z + 0.75, shade(pale, i === 3 ? 1.08 : 1)));
  g.prism(f, grow(body, 0.6), -4, floors[0], shade(pale, 0.8), MAT_STONE, shade(pale, 0.9), MAT_STONE);
  g.deck(f, grow(body, -0.3), 19.6, roof, MAT_STONE);
  for (let i = 0; i < curve.length - 1; i++) {
    const { wall, span } = along(g, f, curve[i], curve[i + 1]), bays = Math.max(2, Math.round(span / 1.55)), wide = span / bays;
    for (let k = 0; k < 4; k++) {
      const [low, high] = [floors[k] + (k ? 0.75 : 0), floors[k + 1]], y = k ? 0.35 : 0.85;
      for (let b = 0; b < bays; b++) {
        // Evening behind the green glass: some bays glow, the lower ones most.
        const n = noise(i * 13 + b, k), lit = n < (k ? 0.34 : 0.6);
        const panel = (z0: number, z1: number, color: RGB, mat: number) => g.panel(wall, [b * wide, y, z0], [(b + 1) * wide, y, z0], [(b + 1) * wide, y, z1], [b * wide, y, z1], color, mat);
        panel(low, high, lit ? shade(lamp, 0.42 + 0.7 * n) : shade([0.1, 0.17, 0.15], 0.8 + 0.4 * n), lit ? MAT_EMISSIVE : MAT_STONE);
      }
      // Uprights as close as piano keys; heavier columns below.
      if (k) for (let b = 0; b < bays; b++) rib(g, wall, (b + 0.5) * wide, low, high, 0.2, y, -0.3, pale);
      else if (i) g.cylinder(wall, 0, -0.1, 0.42, 0.42, floors[0] - 0.05, 0.42, 0.42, high + 0.05, 10, pale, MAT_STONE);
    }
  }
  // The two sides away from the corner are concrete, with a few narrow windows.
  for (const [a, b] of [[body[body.length - 1], body[0]], [body[0], body[1]], [body[1], body[2]], [body[body.length - 2], body[body.length - 1]]]) {
    const { wall, span } = along(g, f, a, b);
    floors.slice(0, 4).forEach((z, k) => openings(g, { ...wall, ...back(g, wall, 0.4) }, [0, span], [z + (k ? 0.75 : 0), floors[k + 1]],
      { color: shade(pale, 0.94), columns: Math.max(2, Math.round(span / 6)), rows: 1, wide: 0.16, tall: 0.72, deep: 0.4, lit: 0.3, lamp, glass: [0.1, 0.13, 0.13] }));
  }
  // Drums of stairs close the curve at both ends.
  for (const [x, y, r] of [[49.4, -15.8, 4.5], [-8.4, 44, 4.5]]) {
    g.cylinder(f, x, y, r, r, -4, r, r, 22, 28, shade(pale, 1.02), MAT_STONE, roof, MAT_STONE);
    g.cylinder(f, x, y, r + 0.3, r + 0.3, 22, r + 0.3, r + 0.3, 22.9, 28, shade(pale, 1.1), MAT_STONE, roof, MAT_STONE);
  }
  // The auditorium rises out of the middle, ribbed all round, its roof stepping up.
  const inner = curve.map(([x, y]): Point => [x - 9.5 * Math.min(1, x / 40), y - 9.5 * Math.min(1, Math.max(0.35, y / 40))]);
  const drum: Point[] = [[-19, -24.5], [38.9, -24.5], ...inner.slice(1, -1), [-4.4, 33.4], [-19, 33.4]];
  g.prism(f, drum, 19.3, 25.2, shade(pale, 0.9), MAT_STONE, roof, MAT_STONE);
  drum.forEach((a, i) => {
    const { wall, span } = along(g, f, a, drum[(i + 1) % drum.length]), n = Math.max(1, Math.round(span / 2.6));
    for (let k = 0; k < n; k++) rib(g, wall, ((k + 0.5) * span) / n, 19.4, 25.1, 0.42, 0, -0.45, pale);
  });
  band(g, f, drum, 0.6, 25.2, 26.1, shade(pale, 1.08));
  g.deck(f, grow(drum, -0.2), 26.3, roof, MAT_STONE);
  const crown = grow(drum, -7);
  g.prism(f, crown, 26, 28.4, shade(pale, 0.82), MAT_STONE, shade(roof, 1.1), MAT_STONE);
  for (const [x, y, w, d, h] of [[-9, -14, 9, 5, 29.8], [4, -13, 6, 4, 29.4], [18, -14, 10, 5, 29.6]]) {
    g.box(f, x, y, w, d, 28.3, h, [0.3, 0.3, 0.295], MAT_STEEL);
    for (let k = -1; k <= 1; k++) g.cylinder(f, x + k * w * 0.3, y, 0.85, 0.85, h, 0.8, 0.8, h + 0.45, 12, [0.2, 0.2, 0.2], MAT_STEEL);
  }

  // The rehearsal wing on Franklin Street.
  const wing: Point[] = [[-62.4, -33.2], [-26.8, -33.2], [-26.8, -0.4], [-62.4, -0.4]];
  g.prism(f, grow(wing, 0.3), -4, 0.9, shade(pale, 0.8), MAT_STONE, pale, MAT_STONE);
  g.prism(f, grow(wing, -0.6), -0.1, 13, shade(pale, 0.8), MAT_STONE, roof, MAT_STONE);
  wing.forEach((a, i) => {
    if (i === 1) return;
    const { wall, span } = along(g, f, a, wing[(i + 1) % 4]);
    openings(g, { ...wall, ...back(g, wall, 0.4) }, [0, span], [0.9, 13], { color: shade(pale, 0.95), columns: Math.round(span / 4.2), rows: 3, wide: 0.34, tall: 0.62, deep: 0.4, lit: 0.3, lamp, glass: [0.1, 0.14, 0.13] });
  });
  band(g, f, wing, 0.3, 13, 14, shade(pale, 1.06));
  g.deck(f, grow(wing, -0.3), 14.2, roof, MAT_STONE);

  // Doors where the curve faces City Hall, under a thin canopy of steel.
  const { wall, span } = along(g, f, [40.9, 29.1], [31.7, 37.4]);
  bar(g, wall, [-0.5, span + 0.5], [4.15, 4.4], 3.1, bronze, MAT_STEEL, 0.4);
  stairs(g, { ...wall, ...back(g, wall, -3) }, [-1, span + 1], [0, 2], [-1, 0.5], 5, [0.4, 0.39, 0.37], -3);
}

/** A thin upright with a sharp edge: two faces, so it never flickers. */
function rib(g: GeoBuilder, wall: LocalFrame, x: number, z0: number, z1: number, wide: number, y0: number, y1: number, color: RGB) {
  const [a, b, tip] = [x - wide / 2, x + wide / 2, y1];
  g.panel(wall, [a, y0, z0], [x, tip, z0], [x, tip, z1], [a, y0, z1], shade(color, 1.06), MAT_STONE);
  g.panel(wall, [x, tip, z0], [b, y0, z0], [b, y0, z1], [x, tip, z1], shade(color, 0.92), MAT_STONE);
}

const back = (g: GeoBuilder, wall: LocalFrame, y: number) => { const [lng, lat] = g.lngLatAt(wall, 0, y); return { lng, lat }; };

/** The corner plaza: Moore's reclining bronze on its plinth, and street trees. */
function corner(g: GeoBuilder) {
  const f = frame(g), [cx, cy, z] = [49.2, 38.6, 0.1];
  g.prism(f, [[50.6, 14.5], [55.6, 14.5], [55.6, 48.6], [16.5, 48.6], [16.5, 45.4], [27.5, 43.6], [38.5, 37.7], [46.6, 28.6]], -4, z, [0.26, 0.25, 0.235], MAT_STONE, [0.29, 0.28, 0.265], MAT_STONE);
  g.cylinder(f, cx, cy, 3.4, 2.3, z - 0.1, 3.4, 2.3, z + 0.7, 24, [0.34, 0.33, 0.31], MAT_STONE, [0.38, 0.37, 0.35], MAT_STONE);
  // Four smooth masses lean together: two arches, a slab and a knuckle.
  const blob = (x: number, y: number, rx: number, ry: number, base: number, high: number) => {
    const rings = 5, segs = 12;
    const at = (i: number, k: number): Vec3 => {
      const t = (i / rings) * Math.PI, u = (k / segs) * Math.PI * 2, r = Math.sin(t) ** 0.8;
      return [x + rx * r * Math.cos(u) + 0.25 * Math.sin(t * 2), y + ry * r * Math.sin(u), base + (high * (1 - Math.cos(t))) / 2];
    };
    for (let i = 0; i < rings; i++) for (let k = 0; k < segs; k++) {
      const [a, b, c, d] = [at(i, k), at(i, k + 1), at(i + 1, k + 1), at(i + 1, k)];
      const color = shade(bronze, 0.85 + (0.35 * i) / rings);
      if (i) g.tri(f, a, b, c, color, MAT_STEEL);
      if (i < rings - 1) g.tri(f, a, c, d, color, MAT_STEEL);
    }
  };
  blob(cx - 1.9, cy + 0.1, 0.75, 0.95, z + 0.6, 2.1);
  blob(cx - 0.75, cy - 0.25, 0.7, 0.6, z + 0.6, 1.5);
  blob(cx + 0.55, cy + 0.2, 0.8, 0.75, z + 0.6, 1.8);
  blob(cx + 1.9, cy - 0.05, 0.65, 0.9, z + 0.6, 1.35);
  blob(cx + 0.1, cy, 1.6, 0.5, z + 1.7, 0.75);
  for (const [i, p] of ([[53.6, 18], [53.6, 27], [21, 47.2], [31, 47.2]] as Point[]).entries()) tree(g, f, p, i + 4, 0.85, z);
  for (const [i, p] of ([[52.4, 4], [52.4, -4]] as Point[]).entries()) g.box(f, p[0], p[1], 1.4, 5.5, -4, 0.75 + i * 0.01, [0.075, 0.12, 0.06], MAT_FOLIAGE);
}
