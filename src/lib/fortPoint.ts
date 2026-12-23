import type { Point } from "./catalog";
import type {
  bridgeAxis,
  GeoBuilder,
  LocalFrame,
  RGB,
  Vec3,
} from "./landmarks3d";
import {
  MAT_STEEL,
  MAT_STONE,
  MAT_TERRACOTTA,
  MAT_CONCRETE,
  MAT_SANDSTONE,
  MAT_SURF,
} from "./materials";

type Axis = ReturnType<typeof bridgeAxis>;
const brick: RGB = [0.735, 0.344, 0.235];
const coping: RGB = [0.72, 0.663, 0.571];
const iron: RGB = [0.109, 0.127, 0.15];
const ivory: RGB = [0.975, 0.928, 0.85];
const vault: RGB = [0.183, 0.099, 0.087];
const black: RGB = [0.045, 0.041, 0.037];
const masonry = MAT_TERRACOTTA;

// City footprint in bridge-axis metres. The two flanking bastions interrupt
// the seawards faces. The shorter angles are intentional. NPS Fort Point
// Historic Structure Report, exterior and courtyard elevations, figs 26–33.
const exterior: Point[] = [
  [-431, -5.5],
  [-397.5, -67.3],
  [-376, -67.6],
  [-370.7, -76.9],
  [-367.1, -78.1],
  [-359.6, -74.1],
  [-358.5, -70.2],
  [-363.8, -60.7],
  [-356.9, -49.7],
  [-356.7, -45.5],
  [-377.6, -7.8],
  [-371.6, 0.4],
  [-372.4, 4.5],
  [-379.4, 8.4],
  [-383.5, 7.6],
  [-388.8, -1.4],
  [-428.3, -0.3],
];
const parade: Point[] = [
  [-410, -15.8],
  [-386.2, -57.7],
  [-366.6, -47.2],
  [-379.9, -22.3],
  [-401, -8.8],
];

function wall(g: GeoBuilder, ax: Axis, a: Point, b: Point) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1];
  const angle = ax.geoDeg + (Math.atan2(dy, dx) * 180) / Math.PI;
  const origin = g.lngLatAt(ax.f, ...a);
  return { f: g.frame(...origin, angle), length: Math.hypot(dx, dy) };
}

function sallyport(g: GeoBuilder, f: LocalFrame, x: number) {
  g.panel(
    f,
    [x - 2, -0.24, 5.65],
    [x + 2, -0.24, 5.65],
    [x + 2, -0.24, 10.14],
    [x - 2, -0.24, 10.14],
    black,
    MAT_STONE,
  );
  for (const sign of [-1, 1]) {
    g.box(f, x + sign * 2.23, -0.23, 0.75, 1.02, 5.53, 9.87, brick, masonry);
    g.box(f, x + sign * 2.23, -0.29, 1.19, 1.39, 9.87, 10.26, coping);
  }
  g.box(f, x, -0.22, 5.78, 1.48, 10.26, 10.82, coping);
  g.box(f, x, -0.28, 6.08, 1.92, 10.85, 11.18, coping);
}

// Offset both ends along their corner bisectors so the parapet turns
// continuously around the bastions, including the two re-entrant corners.
function parapet(g: GeoBuilder, f: LocalFrame) {
  const normals = exterior.map(([x, y], i): Point => {
    const [u, v] = exterior[(i + 1) % exterior.length];
    const length = Math.hypot(u - x, v - y);
    return [(y - v) / length, (u - x) / length];
  });
  const inner = exterior.map(([x, y], i): Point => {
    const [ax, ay] = normals[(i + normals.length - 1) % normals.length];
    const [bx, by] = normals[i];
    const scale = 1.81 / (1 + ax * bx + ay * by);
    return [x + (ax + bx) * scale, y + (ay + by) * scale];
  });
  inner.forEach((a, i) => {
    const next = (i + 1) % inner.length;
    const b = inner[next];
    g.panel(
      f,
      [...b, 18.24],
      [...a, 18.24],
      [...a, 20.56],
      [...b, 20.56],
      brick,
      masonry,
    );
    g.panel(
      f,
      [...exterior[i], 20.56],
      [...exterior[next], 20.56],
      [...b, 20.56],
      [...a, 20.56],
      coping,
      MAT_STONE,
    );
  });
}

function exteriorWall(
  g: GeoBuilder,
  ax: Axis,
  a: Point,
  b: Point,
  gorge: boolean,
) {
  const { f, length } = wall(g, ax, a, b);
  g.panel(
    f,
    [0, 0, 1.5],
    [length, 0, 1.5],
    [length, 0, 20.63],
    [0, 0, 20.63],
    brick,
    masonry,
  );
  for (const z of [18.2, 20.52]) {
    g.box(f, length / 2, 0, length - 0.28, 0.74, z, z + 0.29, coping);
  }
  // Alternating courses of Folsom granite at the corners.
  for (let i = 0; i < 32; i++) {
    const z = 5.55 + i * 0.39;
    for (const end of [0, 1]) {
      const w = (i + end) % 2 ? 0.87 : 1.25;
      const x = end ? length - w / 2 : w / 2;
      g.panel(
        f,
        [x - w / 2, -0.17, z],
        [x + w / 2, -0.17, z],
        [x + w / 2, -0.17, z + 0.356],
        [x - w / 2, -0.17, z + 0.356],
        coping,
        MAT_STONE,
      );
    }
  }
  const count = gorge ? 23 : Math.floor(length / 5.25);
  const gate = length * 0.54;
  if (gorge) sallyport(g, f, gate);
  for (let i = 0; i < count; i++) {
    const x = 1.05 + ((i + 0.5) * (length - 2.1)) / count;
    for (let tier = 0; tier < 3; tier++) {
      if (gorge && tier < 2 && Math.abs(x - gate) < 3.2) continue;
      const z = 7.15 + tier * 4.18;
      const w = gorge ? (tier ? 0.63 : 0.23) : 1.51;
      const h = gorge && tier ? 2.3 : 1.08;
      g.box(f, x, -0.06, w, 0.52, z - h / 2, z + h / 2, black);
      if (!gorge || tier)
        g.box(f, x, -0.09, w + 0.28, 0.78, z - h / 2 - 0.22, z - h / 2, coping);
    }
  }
}

// The casemates have segmental vaults on the lower tiers and round heads
// above. Build the reveal back to a shaded inner wall, leaving the arches open.
function gallery(g: GeoBuilder, ax: Axis, a: Point, b: Point) {
  const { f, length } = wall(g, ax, a, b);
  const bays = Math.round(length / 4.92);
  const step = length / bays;
  g.panel(
    f,
    [length, -1.95, 5.3],
    [0, -1.95, 5.3],
    [0, -1.95, 18.19],
    [length, -1.95, 18.19],
    vault,
    masonry,
  );
  for (let tier = 0; tier < 3; tier++) {
    const z = 5.76 + tier * 4.16;
    const col = tier ? brick : coping;
    const r = step * 0.406;
    const rise = tier === 2 ? 1.68 : 0.87;
    for (let i = 0; i < bays; i++) {
      const center = step * (i + 0.5);
      // Set the wooden casemate doors behind the gallery arches.
      const door: RGB = [0.073, 0.048, 0.043];
      const lintel = z + 2.64;
      g.panel(
        f,
        [center + 0.81, -1.74, z],
        [center - 0.81, -1.74, z],
        [center - 0.81, -1.74, lintel],
        [center + 0.81, -1.74, lintel],
        door,
        MAT_STONE,
      );
      g.box(f, center, -1.83, 1.97, 0.56, lintel, lintel + 0.23, coping);
      const foot = z + 3.78 - rise;
      const arc = (j: number, y: number): Vec3 => [
        center + r * Math.cos((j * Math.PI) / 10),
        y,
        foot + rise * Math.sin((j * Math.PI) / 10),
      ];
      for (let j = 0; j < 10; j++) {
        const start = arc(j, 0),
          end = arc(j + 1, 0);
        g.panel(
          f,
          start,
          end,
          [end[0], 0, z + 4.16],
          [start[0], 0, z + 4.16],
          col,
          masonry,
        );
        g.panel(f, end, start, arc(j, -2), arc(j + 1, -2), vault, masonry);
      }
      const width = step - 2 * r;
      const x = i * step;
      g.box(f, x, -1.1, width, 2.2, z, z + 3.95, col, masonry);
      if (tier) {
        for (const h of [0.57, 1.05]) {
          g.lineLngLat(
            [...g.lngLatAt(f, x, 0.11), z + h],
            [...g.lngLatAt(f, x + step, 0.11), z + h],
            iron,
          );
        }
      }
    }
    if (tier < 2)
      g.box(
        f,
        length / 2,
        -1.22,
        length - 0.47,
        2.96,
        z + 3.97,
        z + 4.21,
        coping,
      );
  }
}

// The upper deck still carries the gun platforms (NPS HSR pp. 97–98).
// Eleven square pads on the raised gorge, 25 octagonal bases on the bays.
function barbette(g: GeoBuilder, ax: Axis) {
  const { f, length } = wall(g, ax, exterior[0], exterior[1]);
  const end = length - 5;
  const deck: RGB = [0.54, 0.486, 0.407];
  g.box(f, length / 2, 5.03, end - 5, 8.3, 18.26, 19.45, brick, masonry, deck);
  for (let i = 0; i < 11; i++) {
    const x = 7.93 + i * 5.45;
    g.box(f, x, 3.03, 2.14, 1.67, 19.46, 19.96, brick, masonry);
    g.box(f, x, 3.03, 0.63, 0.63, 19.96, 20.18, coping);
    for (let j = 0; j <= 6; j++) {
      const a = (Math.PI * j) / 6;
      g.box(
        f,
        x + 2.26 * Math.cos(a),
        3.03 + 2.26 * Math.sin(a),
        0.48,
        0.48,
        19.46,
        19.81,
        coping,
      );
    }
    for (const dx of [-1.53, 1.53])
      g.cylinder(
        f,
        x + dx,
        0.87,
        0.17,
        0.17,
        19.47,
        0.18,
        0.18,
        21.37,
        8,
        brick,
        masonry,
        black,
      );
  }
  for (let i = 0; i < 5; i++) {
    const x = 12 + i * 11;
    for (let j = 0; j < 5; j++) {
      const y = 9.18 + j * 0.29,
        z = 19.25 - j * 0.2;
      g.panel(
        f,
        [x - 0.62, y, z],
        [x + 0.62, y, z],
        [x + 0.62, y + 0.29, z],
        [x - 0.62, y + 0.29, z],
        deck,
        MAT_STONE,
      );
      if (j)
        g.panel(
          f,
          [x - 0.62, y, z],
          [x - 0.62, y, z + 0.2],
          [x + 0.62, y, z + 0.2],
          [x + 0.62, y, z],
          coping,
          MAT_STONE,
        );
    }
  }
  const mounts: Point[] = [
    [-392, -62],
    [-386, -62],
    [-380, -62],
    [-372, -64],
    [-369, -70],
    [-366.5, -65],
    [-367.1, -57.5],
    [-363, -51],
    [-362, -45],
    [-365, -39.8],
    [-368, -34.6],
    [-371, -29.4],
    [-374, -24.2],
    [-377, -19],
    [-380, -13.8],
    [-383, -8.3],
    [-379, -3.1],
    [-381.7, 1.2],
    [-390, -6],
    [-396, -5.8],
    [-402, -5.6],
    [-408, -5.4],
    [-414, -5.2],
    [-420, -5],
    [-424.6, -8.3],
  ];
  for (const [x, y] of mounts) {
    g.cylinder(
      ax.f,
      x,
      y,
      2.24,
      2.24,
      18.25,
      2.24,
      2.24,
      18.61,
      14,
      brick,
      masonry,
      brick,
      masonry,
    );
    g.cylinder(
      ax.f,
      x,
      y,
      1.75,
      1.75,
      18.62,
      1.75,
      1.75,
      18.88,
      8,
      coping,
      MAT_STONE,
      deck,
    );
    g.box(ax.f, x, y, 0.71, 0.71, 18.9, 19.1, coping, MAT_STONE, vault);
  }
  for (let i = 0; i < parade.length; i++) {
    const a = parade[i],
      b = parade[(i + 1) % parade.length];
    const { f, length } = wall(g, ax, a, b);
    const posts = Math.ceil(length / 2.8);
    for (const z of [18.78, 19.33]) {
      g.lineLngLat(
        [...g.lngLatAt(f, 0, -0.3), z],
        [...g.lngLatAt(f, length, -0.3), z],
        iron,
      );
    }
    for (let j = 0; j <= posts; j++) {
      const xy = g.lngLatAt(f, (length * j) / posts, -0.3);
      g.lineLngLat([...xy, 18.25], [...xy, 19.33], iron);
    }
  }
}

// Stairs 1 and 3 terminate in timber shelters above the gun deck.
// NPS Historic Structure Report, pp. 97–99. The light caps stair 2.
function stairTower(
  g: GeoBuilder,
  ax: Axis,
  x: number,
  y: number,
  sides: number,
) {
  const { f, at } = ax;
  const slate: RGB = [0.205, 0.222, 0.224];
  const point = (i: number, r: number): Point => {
    const a = (2 * Math.PI * i) / sides;
    return [x + r * Math.cos(a), y + r * Math.sin(a)];
  };
  g.cylinder(
    f,
    x,
    y,
    2.86,
    2.86,
    5.73,
    2.86,
    2.86,
    18.55,
    sides,
    brick,
    masonry,
    coping,
  );
  g.cylinder(f, x, y, 2.53, 2.53, 18.55, 2.53, 2.53, 21.31, sides, ivory);
  g.cylinder(f, x, y, 2.91, 2.91, 21.31, 2.91, 2.91, 21.57, sides, ivory);
  g.cylinder(
    f,
    x,
    y,
    2.92,
    2.92,
    21.57,
    0.12,
    0.12,
    22.73,
    sides,
    slate,
    MAT_STEEL,
  );
  for (let i = 0; i < sides; i++) {
    g.lineLngLat(at(...point(i, 2.94), 21.58), at(x, y, 22.8), iron);
    const edge = wall(g, ax, point(i, 2.53), point(i + 1, 2.53));
    const mid = edge.length / 2;
    const base = i === 0 ? 18.54 : 19.42;
    const glass: RGB = [0.17, 0.236, 0.274];
    g.panel(
      edge.f,
      [mid - 0.43, -0.18, base],
      [mid + 0.43, -0.18, base],
      [mid + 0.43, -0.18, 20.83],
      [mid - 0.43, -0.18, 20.83],
      i === 0 ? iron : glass,
      MAT_STEEL,
    );
    if (i === 0) continue;
    for (const dx of [-0.15, 0.15])
      g.lineLngLat(
        [...g.lngLatAt(edge.f, mid + dx, -0.19), base],
        [...g.lngLatAt(edge.f, mid + dx, -0.19), 20.83],
        ivory,
      );
    for (const z of [19.8, 20.13, 20.47])
      g.lineLngLat(
        [...g.lngLatAt(edge.f, mid - 0.43, -0.19), z],
        [...g.lngLatAt(edge.f, mid + 0.43, -0.19), z],
        ivory,
      );
  }
}

function lighthouse(g: GeoBuilder, ax: Axis) {
  const { f, at } = ax;
  const x = -390,
    y = -15.1;
  const ring = (r: number, i: number, z: number) =>
    at(
      x + r * Math.cos((i * Math.PI) / 4.5),
      y + r * Math.sin((i * Math.PI) / 4.5),
      z,
    );
  g.cylinder(
    f,
    x,
    y,
    2.75,
    2.75,
    5.61,
    2.75,
    2.75,
    19.1,
    9,
    brick,
    masonry,
    coping,
  );
  for (const z of [10.19, 14.35, 18.84])
    g.cylinder(
      f,
      x,
      y,
      2.99,
      2.99,
      z - 0.16,
      2.99,
      2.99,
      z,
      9,
      coping,
      MAT_STONE,
      coping,
    );
  g.cylinder(f, x, y, 2.1, 2.1, 23.43, 1.79, 1.79, 26.91, 9, ivory, MAT_STEEL);
  g.cylinder(f, x, y, 2.68, 2.68, 26.88, 2.68, 2.68, 27.18, 9, iron, MAT_STEEL);
  g.cylinder(
    f,
    x,
    y,
    1.36,
    1.36,
    27.18,
    1.36,
    1.36,
    29.1,
    9,
    [0.245, 0.311, 0.367],
    MAT_STEEL,
  );
  g.cylinder(f, x, y, 1.79, 1.79, 29.13, 0.21, 0.21, 29.93, 9, iron, MAT_STEEL);
  for (let i = 0; i < 9; i++) {
    const foot = ring(2.58, i, 19.1),
      top = ring(2.06, i, 23.5);
    g.strutLngLat(foot, top, 0.115, ivory);
    g.lineLngLat(foot, ring(2.06, i + 1, 23.5), ivory);
    g.lineLngLat(top, ring(2.58, i + 1, 19.1), ivory);
    g.strutLngLat(ring(2.6, i, 27.18), ring(2.6, i, 28.13), 0.056, ivory);
    g.strutLngLat(ring(2.6, i, 28.13), ring(2.6, i + 1, 28.13), 0.067, ivory);
    g.strutLngLat(ring(1.35, i, 27.18), ring(1.35, i, 29.15), 0.076, iron);
  }
}

// Follow the ocean polygon in the city tiles. The plaza is backed by
// the bluff on the south and the granite seawall on the other three sides.
const waterfront: Point[] = [
  [-466, -107],
  [-364.6, -89.9],
  [-340.5, -35.9],
  [-334.9, 24.8],
  [-426.9, 18.2],
  [-461, 24.7],
];

function seawall(g: GeoBuilder, ax: Axis) {
  const { f } = ax;
  const apron: RGB = [0.395, 0.382, 0.37];
  g.prism(
    f,
    [...waterfront, [-438, 0], [-429, -51], [-445, -85]],
    -1,
    5.76,
    [0.36, 0.34, 0.32],
    MAT_SANDSTONE,
    apron,
    MAT_CONCRETE,
  );
  g.flatPoly(f, parade, 5.96, [0.61, 0.55, 0.49], MAT_CONCRETE);

  // Share the endpoints of the tidal wash around the point.
  const tide = waterfront.map(([x, y], i): Vec3 => {
    const a = waterfront[Math.max(0, i - 1)];
    const b = waterfront[Math.min(waterfront.length - 1, i + 1)];
    const dx = b[0] - a[0],
      dy = b[1] - a[1];
    const scale = 14 / Math.hypot(dx, dy);
    return [x + scale * dy, y - scale * dx, 0.24];
  });
  for (let i = 1; i < waterfront.length; i++) {
    const a = waterfront[i - 1],
      b = waterfront[i];
    const { f: edge, length } = wall(g, ax, a, b);
    let last: Vec3[] | undefined;
    const segments = Math.ceil(length / 1.62);
    for (let j = 0; j <= segments; j++) {
      const t = j / segments;
      const x = t * length;
      const grain = Math.sin(7.37 * x + 1.86 * i);
      const mix = (start: number, end: number) => start + t * (end - start);
      const along = mix(a[0], b[0]),
        across = mix(a[1], b[1]);
      const dx = mix(tide[i - 1][0], tide[i][0]) - along;
      const dy = mix(tide[i - 1][1], tide[i][1]) - across;
      const point = (width: number, z: number): Vec3 => [
        along + width * dx,
        across + width * dy,
        z,
      ];
      const section = [
        point(-0.02, 4.4 + 0.27 * grain),
        point(0.14 + 0.045 * grain, 2.95 - 0.58 * grain),
        point(0.29 - 0.04 * grain, 1.14 + 0.73 * grain),
        point(0.42 + 0.11 * grain, -0.42),
      ];
      if (last) {
        for (let k = 1; k < section.length; k++) {
          const tone = 0.51 + grain * 0.09 - 0.04 * k;
          g.panel(
            f,
            last[k],
            section[k],
            section[k - 1],
            last[k - 1],
            [tone, tone * 0.94, tone * 0.86],
            MAT_SANDSTONE,
          );
        }
      }
      last = section;
    }
    g.panel(
      f,
      [...a, 0.56],
      tide[i - 1],
      tide[i],
      [...b, 0.56],
      [0.18, 0.43, 0.49],
      MAT_SURF,
    );
    // Granite curb, stanchions and two tiers of horizontal rail.
    g.box(edge, length / 2, 0.15, length - 1.4, 0.86, 5.62, 6.11, coping);
    const posts = Math.ceil((length - 2) / 2.8);
    for (let j = 0; j <= posts; j++) {
      const x = 1 + ((length - 2) * j) / posts;
      g.strutLngLat(
        [...g.lngLatAt(edge, x, 0.17), 6.11],
        [...g.lngLatAt(edge, x, 0.17), 7.09],
        0.063,
        iron,
      );
    }
    for (const z of [6.57, 7.08]) {
      g.strutLngLat(
        [...g.lngLatAt(edge, 1, 0.17), z],
        [...g.lngLatAt(edge, length - 1, 0.17), z],
        0.055,
        iron,
      );
    }
  }
  const gate = wall(g, ax, exterior[0], exterior[1]);
  const paving: RGB = [0.57, 0.54, 0.48];
  g.flatPoly(
    gate.f,
    [
      [1, -2.3],
      [gate.length - 1, -2.3],
      [gate.length - 1, 0],
      [1, 0],
    ],
    5.92,
    paving,
  );
  for (const x of [26.2, 28.6, 31, 33.4, 35.8, 38.2, 40.6, 43, 45.4, 47.8]) {
    g.cylinder(
      gate.f,
      x,
      -2.1,
      0.135,
      0.135,
      5.92,
      0.11,
      0.11,
      6.9,
      8,
      iron,
      MAT_STEEL,
      coping,
    );
  }
}

export function fortPoint(g: GeoBuilder, ax: Axis) {
  const { f } = ax;
  seawall(g, ax);
  // Split the roof along two corner seams to keep the court open.
  g.flatPoly(
    f,
    [...exterior.slice(0, 10), ...parade.slice(0, 3).reverse()],
    18.24,
    coping,
    MAT_CONCRETE,
  );
  g.flatPoly(
    f,
    [
      ...exterior.slice(9),
      exterior[0],
      parade[0],
      parade[4],
      parade[3],
      parade[2],
    ],
    18.24,
    coping,
    MAT_CONCRETE,
  );
  exterior.forEach((a, i) =>
    exteriorWall(g, ax, a, exterior[(i + 1) % exterior.length], i === 0),
  );
  parade.forEach((a, i) => gallery(g, ax, a, parade[(i + 1) % parade.length]));
  parapet(g, f);
  barbette(g, ax);
  stairTower(g, ax, -389.2, -55.8, 10);
  stairTower(g, ax, -369.5, -46.2, 9);
  lighthouse(g, ax);
}
