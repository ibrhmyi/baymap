import type { Point } from "./catalog";
import { fortMasonGrounds } from "./fortMasonGrounds";
import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB } from "./landmarks3d";
import { bar, facade, along, noise, shade } from "./masonry";
import { MAT_EMISSIVE, MAT_STEEL, MAT_STONE } from "./materials";
import { clay, tiled } from "./tileRoofs";

/**
 * Fort Mason Center, the San Francisco Port of Embarkation, built from 1912
 * to 1915: four storehouses, three pier sheds and a long low shop, an arts
 * centre since 1976. Known: Mission Revival, broad plain walls of stucco with
 * deep openings, overhanging roofs of red clay tile, hipped with brackets on
 * Building C; a footbridge from D to E on the third floor. Outlines follow
 * OpenStreetMap, heights the city's survey. Guessed: the number of openings,
 * the gables towards the shore, the roofs of the sheds, the decks and piles.
 */
const cream: RGB = [0.74, 0.69, 0.59];
const roofing: RGB = [0.33, 0.33, 0.33];
const frame = (g: GeoBuilder) => g.frame(-122.431, 37.8062, 9.2);
const box = ([x0, y0, x1, y1]: number[]): Point[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

/** Brackets under the eaves, along every wall. */
function brackets(g: GeoBuilder, f: LocalFrame, ring: Point[], z: number) {
  ring.forEach((a, i) => {
    const { wall, span } = along(g, f, a, ring[(i + 1) % ring.length]), n = Math.round(span / 2.6);
    for (let k = 0; k < n; k++) {
      const x = ((k + 0.5) * span) / n;
      bar(g, wall, [x - 0.14, x + 0.14], [z - 0.75, z - 0.25], 0.95, shade(clay, 0.6));
    }
  });
}

/** `up` lifts a house at the water's edge, where the map's ground dips, to the level of the yard. */
function storehouse(plan: number[], height: number, rows: number, extra?: (g: GeoBuilder, f: LocalFrame) => void, up = 0) {
  return (g: GeoBuilder) => {
    const f = frame(g), ring = box(plan), high = height + up, storey = up + height / rows, wide = Math.min(plan[2] - plan[0], plan[3] - plan[1]);
    g.prism(f, ring, -4, up, cream, MAT_STONE, cream, MAT_STONE);
    facade(g, f, ring, [up, storey], 5.4, 1, { color: cream, deep: 0.5, wide: 0.5, tall: 0.74, lit: 0.35 });
    if (rows > 1) facade(g, f, ring, [storey, high], 5.4, rows - 1, { color: cream, deep: 0.45, wide: 0.42, tall: 0.5, lit: 0.16 });
    brackets(g, f, ring, high);
    tiled(g, f, plan, high, wide * 0.19, { eaves: 1.25, hip: wide * 0.55, wall: cream });
    extra?.(g, f);
  };
}

/** A shed on its pier: doors along the aprons, a lantern on the roof, a gabled front to the shore. */
function shed([x0, x1, y0, y1]: number[], high: number, monitor: number) {
  return (g: GeoBuilder) => {
    const f = frame(g), deck = 3.2, mid = (x0 + x1) / 2, half = (x1 - x0) / 2, ring = box([x0, y0, x1, y1]);
    g.box(f, mid, (y0 + y1) / 2 + 1, 2 * half + 8, y1 - y0 + 6, deck - 0.9, deck, [0.3, 0.29, 0.27], MAT_STONE, [0.27, 0.265, 0.25], MAT_STONE);
    for (let y = y0 + 6; y < y1 + 3; y += 7)
      for (const x of [x0 - 3.4, mid, x1 + 3.4]) g.cylinder(f, x, y, 0.42, 0.42, -4, 0.42, 0.42, deck - 0.9, 8, [0.24, 0.225, 0.2], MAT_STONE);
    for (let y = y0 + 9.5; y < y1 + 3; y += 7)
      for (const x of [x0 - 3.8, x1 + 3.8]) g.box(f, x, y, 0.35, 0.35, deck, deck + 0.8, [0.3, 0.27, 0.22], MAT_STONE);
    const split = deck + (high - deck) * 0.56;
    facade(g, f, ring, [deck, split], 6.4, 1, { color: cream, deep: 0.4, wide: 0.56, tall: 0.78, lit: 0.14, glass: [0.2, 0.22, 0.22] });
    facade(g, f, ring, [split, high], 6.4, 1, { color: cream, deep: 0.25, wide: 0.72, tall: 0.5, lit: 0.3 });
    // A low pitched roof either side of the lantern.
    const rise = 1.9, m = monitor / 2, inner = high + 0.1 + rise * (1 - m / (half + 0.6));
    for (const s of [-1, 1]) {
      g.panel(f, [mid + s * (half + 0.6), y0, high + 0.1], [mid + s * (half + 0.6), y1 + 0.6, high + 0.1], [mid + s * m, y1 + 0.6, inner], [mid + s * m, y0, inner], roofing, MAT_STONE);
      g.box(f, mid + s * (half + 0.5), (y0 + y1) / 2, 0.6, y1 - y0 - 1, high - 0.25, high + 0.05, shade(cream, 0.85), MAT_STONE);
      // The lantern's glass, a pane to every bay.
      const n = Math.round((y1 - y0 - 12) / 5);
      for (let i = 0; i < n; i++) {
        const y = y0 + 6 + (i + 0.5) * ((y1 - y0 - 12) / n), lit = noise(i, s + monitor) < 0.45, x = mid + s * (m + 0.2);
        g.panel(f, [x, y - 2, inner + 0.35], [x, y + 2, inner + 0.35], [x, y + 2, inner + 2], [x, y - 2, inner + 2], lit ? [0.62, 0.48, 0.31] : [0.16, 0.18, 0.2], lit ? MAT_EMISSIVE : MAT_STONE);
      }
    }
    g.box(f, mid, (y0 + y1) / 2, monitor, y1 - y0 - 11, inner - 0.6, inner + 2.4, shade(roofing, 0.8), MAT_STEEL, shade(roofing, 1.12), MAT_STONE);
    g.panel(f, [x1, y1 - 0.02, high], [x0, y1 - 0.02, high], [mid - m, y1 - 0.02, inner], [mid + m, y1 - 0.02, inner], cream, MAT_STONE);
    // The front: a curved gable over one great door, capped with tile.
    const front = y0 - 1.45, top = high + 3.4, shoulder = high + 1.1, k = half * 0.52;
    const crown: Point[] = Array.from({ length: 13 }, (_, i) => {
      const t = -1 + i / 6;
      return [mid + k * t, shoulder + (top - shoulder) * Math.sqrt(Math.max(0, 1 - t * t))];
    });
    const outline: Point[] = [[x0 - 0.5, shoulder], ...crown, [x1 + 0.5, shoulder]];
    for (let i = 1; i < outline.length; i++) {
      const [[a, za], [b, zb]] = [outline[i - 1], outline[i]];
      if (b - a < 0.01) continue;
      for (const y of [front, front + 1.1]) g.panel(f, [a, y, 0], [b, y, 0], [b, y, zb], [a, y, za], cream, MAT_STONE);
      g.panel(f, [a, front - 0.35, za + 0.12], [b, front - 0.35, zb + 0.12], [b, front + 1.4, zb + 0.12], [a, front + 1.4, za + 0.12], clay, MAT_STONE);
      g.panel(f, [a, front - 0.35, za - 0.2], [b, front - 0.35, zb - 0.2], [b, front - 0.35, zb + 0.12], [a, front - 0.35, za + 0.12], shade(clay, 0.85), MAT_STONE);
    }
    for (const x of [x0 - 0.5, x1 + 0.5]) g.panel(f, [x, front, 0], [x, front + 1.1, 0], [x, front + 1.1, shoulder], [x, front, shoulder], cream, MAT_STONE);
    const door = Math.min(4.4, half * 0.42), spring = deck + 5;
    const arch: Point[] = Array.from({ length: 11 }, (_, i) => [mid - door * Math.cos((i / 10) * Math.PI), spring + door * 0.8 * Math.sin((i / 10) * Math.PI)]);
    for (let i = 1; i < arch.length; i++) {
      const [[a, za], [b, zb]] = [arch[i - 1], arch[i]];
      g.panel(f, [a, front - 0.2, 0], [b, front - 0.2, 0], [b, front - 0.2, zb], [a, front - 0.2, za], [0.17, 0.2, 0.2], MAT_STONE);
      g.panel(f, [a, front - 0.4, za], [b, front - 0.4, zb], [mid + (b - mid) * 1.14, front - 0.4, zb + 0.55], [mid + (a - mid) * 1.14, front - 0.4, za + 0.55], shade(cream, 1.12), MAT_STONE);
    }
    for (const s of [-1, 1]) {
      const x = mid + s * half * 0.74, w = half * 0.15;
      g.panel(f, [x - w, front - 0.2, deck + 5], [x + w, front - 0.2, deck + 5], [x + w, front - 0.2, deck + 8.4], [x - w, front - 0.2, deck + 8.4], [0.16, 0.19, 0.2], MAT_STONE);
    }
  };
}

/** The footbridge from D to E on the third floor, over a dark way through. */
function bridge(g: GeoBuilder, f: LocalFrame) {
  const [x0, x1, y0, y1, z] = [47.6, 54.2, 65.4, 71.4, 15.15];
  for (const [y, s] of [[y0, 1], [y1, -1]] as const) {
    g.panel(f, [x0, y, 8.4], [x1, y, 8.4], [x1, y, z], [x0, y, z], cream, MAT_STONE);
    g.panel(f, [x0, y + s * 0.02, -3], [x1, y + s * 0.02, -3], [x1, y + s * 0.02, 8.4], [x0, y + s * 0.02, 8.4], [0.06, 0.06, 0.065], MAT_STONE);
    for (const x of [49, 50.9, 52.8]) g.panel(f, [x - 0.55, y - s * 0.2, 11], [x + 0.55, y - s * 0.2, 11], [x + 0.55, y - s * 0.2, 13], [x - 0.55, y - s * 0.2, 13], [0.55, 0.43, 0.28], MAT_EMISSIVE);
  }
  g.panel(f, [x0, y0 - 0.3, z], [x1, y0 - 0.3, z], [x1, y1 + 0.3, z], [x0, y1 + 0.3, z], clay, MAT_STONE);
}

/** The link the survey shows between B and C. */
function link(g: GeoBuilder, f: LocalFrame) {
  for (const y of [71.55, 75.4]) g.panel(f, [-50.2, y, -3], [-42.6, y, -3], [-42.6, y, 15.15], [-50.2, y, 15.15], shade(cream, 0.92), MAT_STONE);
  g.panel(f, [-50.2, 71.55, 15.15], [-42.6, 71.55, 15.15], [-42.6, 75.4, 15.15], [-50.2, 75.4, 15.15], clay, MAT_STONE);
}

export const fortMason: typeof LANDMARK_BUILDERS = [
  ["Fort Mason A", storehouse([-102.9, -15.8, -84.6, 101.9], 10.3, 2, undefined, 1.9)],
  ["Fort Mason B", storehouse([-75.1, 37.6, -49.8, 103.7], 14.9, 3, link)],
  ["Fort Mason C", storehouse([-42.9, 37.1, -18.3, 104], 14.9, 3)],
  ["Fort Mason D", storehouse([22.1, 37.4, 47.8, 103.8], 14.9, 3, bridge)],
  ["Fort Mason E", storehouse([54, 37.9, 78.7, 103.6], 14.9, 3)],
  ["Fort Mason Pier 1", shed([-102, -81.4, 138.4, 270.8], 17.8, 5.5)],
  ["Herbst Pavilion", shed([-12.9, 18.1, 137.4, 316], 16.4, 9)],
  ["Festival Pavilion", shed([86.4, 124.1, 137, 315.8], 13.8, 11)],
  ...fortMasonGrounds,
];
