import { fortPoint } from "./fortPoint";
import {
  bridgeAxis,
  GG_NORTH_TOWER,
  GG_SOUTH_TOWER,
  type GeoBuilder,
  type RGB,
} from "./landmarks3d";
import { MAT_EMISSIVE, MAT_GOLDEN_DECK, MAT_NET, MAT_PICKETS, MAT_STEEL, MAT_STONE } from "./materials";
import { viaduct } from "./viaduct";

const vermilion: RGB = [0.84, 0.255, 0.13];
const flange: RGB = [0.96, 0.36, 0.19];
const web: RGB = [0.64, 0.164, 0.085];
const basalt: RGB = [0.39, 0.42, 0.46];
const concrete: RGB = [0.68, 0.66, 0.61];
const beacon: RGB = [1, 0.1, 0.03];
type Axis = ReturnType<typeof bridgeAxis>;

// Bridge District dimensions, converted to metres. Tower legs are 33 x 54 ft
// at the base. The roadway passes 500 ft below the top of each tower.
// https://www.goldengate.org/bridge/history-research/statistics-data/design-construction-stats/
const road = 75;
const leg = 14.55;
const side = 343;
const signs = [-1, 1];

// HAER CA-31, views 11, 12, 44: deep, vertically ribbed portal struts.
// The haunches carry the load into the legs at each change in section.
function portal(
  g: GeoBuilder,
  ax: Axis,
  x: number,
  z: number,
  height: number,
  depth: number,
) {
  const { f } = ax;
  g.box(f, x, 0, depth, 25, z, z + height, web, MAT_STEEL);
  for (const h of [z - 0.48, z + height]) {
    g.box(f, x, 0, depth + 1.1, 24.7, h, h + 0.48, flange, MAT_STEEL);
  }
  for (let i = -6; i <= 6; i++) {
    g.box(
      f,
      x,
      i * 1.52,
      depth + 1,
      0.34,
      z + 0.18,
      z + height - 0.18,
      vermilion,
      MAT_STEEL,
      flange,
    );
  }
  for (const s of signs) {
    // The steps below the lintel are full-depth plates (HAER CA-31-3).
    for (let i = 0; i < 4; i++) {
      const half = 7.62 + i * 0.57;
      const bottom = z - 0.48 - (i + 1) * 0.61;
      g.box(
        f,
        x,
        (s * (half + 13)) / 2,
        depth + 0.5 - i * 0.36,
        13 - half,
        bottom,
        bottom + 0.61,
        vermilion,
        MAT_STEEL,
      );
      if (z < 200)
        g.box(
          f,
          x,
          (s * (half + 13)) / 2,
          depth + 0.5 - i * 0.36,
          13 - half,
          z + height + 0.48 + i * 0.61,
          z + height + 0.48 + (i + 1) * 0.61,
          vermilion,
          MAT_STEEL,
        );
    }
  }
}

// HAER CA-31, photograph 45. The walkway crosses the top portal and
// steps up to the cable seats. Each curved hood has its own beacon mast.
function saddle(g: GeoBuilder, ax: Axis, x: number, y: number) {
  const { f, at } = ax;
  const inner = Math.sign(y);
  const rim = (u: number) => 225.28 - 0.078 * u * u;
  const beam = (
    u: number,
    v: number,
    z: number,
    end: number,
    height: number,
    r: number,
  ) => g.strutLngLat(at(x + u, y + v, z), at(x + end, y + v, height), r, web);
  for (let i = -9; i < 9; i++) {
    const a = 0.51 * i,
      b = 0.51 * (i + 1);
    const edge = (u: number, side: number): [number, number, number] => [
      x + u,
      y + 1.16 * side,
      rim(u),
    ];
    g.panel(
      f,
      edge(a, -1),
      edge(b, -1),
      edge(b, 1),
      edge(a, 1),
      flange,
      MAT_STEEL,
    );
    for (const s of signs) {
      const v = y + 1.16 * s;
      g.panel(
        f,
        [x + a, v, 222.94],
        [x + b, v, 222.94],
        edge(b, s),
        edge(a, s),
        web,
        MAT_STEEL,
      );
    }
  }
  for (let i = -8; i <= 8; i++) {
    const u = i * 0.51;
    for (const s of signs) {
      const outside = y + s * 1.37;
      g.panel(
        f,
        [x + u, y + s * 1.1, 223.04],
        [x + u, outside, 223.04],
        [x + u, outside, rim(u) - 0.07],
        [x + u, y + s * 1.1, rim(u)],
        flange,
        MAT_STEEL,
      );
    }
  }
  for (const s of signs) {
    const v = s * 2.97;
    g.box(
      f,
      x,
      y + v,
      10.22,
      1.36,
      223.04,
      223.44,
      web,
      MAT_STEEL,
      vermilion,
      MAT_STEEL,
    );
    for (const side of signs) {
      for (let i = 1; i <= 4; i++) {
        const a = side * (1.04 + i * 1.02);
        beam(a, v, 223.44, a, 224.53, 0.048);
      }
      for (const h of [223.94, 224.51])
        beam(side * 1.07, v, h, side * 5.06, h, 0.053);
      beam(side * 5.02, v, 223.24, side * 4.25, 222.51, 0.13);
    }
  }
  // Tapered mast, lantern gallery, service ladder and hand ropes.
  g.frustum(
    f,
    x,
    y,
    2.14,
    2.64,
    224.37,
    1.32,
    1.68,
    226.04,
    vermilion,
    MAT_STEEL,
  );
  g.box(f, x, y, 2.05, 2.14, 226.07, 226.23, web, MAT_STEEL);
  for (const s of signs) {
    beam(s * 0.24, -inner * 1.49, 223.46, s * 0.24, 226.51, 0.041);
    for (const v of [-0.78, 0.78]) {
      beam(s * 0.89, v, 226.23, s * 0.89, 227.14, 0.042);
      beam(s * 0.82, v, 226.84, s * 0.43, 226.84, 0.034);
    }
    for (const h of [226.65, 227.12])
      g.strutLngLat(
        at(x + s * 0.89, y - 0.78, h),
        at(x + s * 0.89, y + 0.78, h),
        0.049,
        flange,
      );
    g.cylinder(
      f,
      x + s * 0.67,
      y,
      0.19,
      0.19,
      226.23,
      0.19,
      0.19,
      226.61,
      8,
      beacon,
      MAT_EMISSIVE,
      beacon,
      MAT_EMISSIVE,
    );
  }
  for (let i = 0; i <= 9; i++)
    beam(-0.26, -inner * 1.49, 223.6 + i * 0.29, 0.26, 223.6 + i * 0.29, 0.035);
  g.cylinder(
    f,
    x,
    y,
    0.14,
    0.14,
    226.23,
    0.12,
    0.12,
    227.26,
    8,
    web,
    MAT_STEEL,
  );
  g.cylinder(
    f,
    x,
    y,
    0.23,
    0.23,
    227.26,
    0.17,
    0.17,
    227.71,
    10,
    beacon,
    MAT_EMISSIVE,
    beacon,
    MAT_EMISSIVE,
  );
}

function catwalk(g: GeoBuilder, ax: Axis, x: number) {
  const { f, at } = ax;
  g.box(
    f,
    x,
    0,
    1.98,
    17.6,
    221.71,
    221.94,
    web,
    MAT_STEEL,
    vermilion,
    MAT_STEEL,
  );
  for (const s of signs) {
    for (let i = 0; i < 8; i++) {
      const y = s * (8.8 + i * 0.23);
      const far = y + s * 0.23;
      const z = 221.94 + i * 0.18;
      const high = z + 0.18;
      g.panel(
        f,
        [x - 0.96, y, z],
        [x + 0.96, y, z],
        [x + 0.96, y, high],
        [x - 0.96, y, high],
        web,
        MAT_STEEL,
      );
      g.panel(
        f,
        [x - 0.96, y, high],
        [x + 0.96, y, high],
        [x + 0.96, far, high],
        [x - 0.96, far, high],
        vermilion,
        MAT_STEEL,
      );
    }
    const side = x + s * 0.93;
    for (let j = -5; j <= 5; j++)
      g.strutLngLat(
        at(side, j * 1.75, 221.92),
        at(side, j * 1.75, 222.96),
        0.045,
        web,
      );
    for (const h of [222.48, 222.95]) {
      g.strutLngLat(at(side, -8.78, h), at(side, 8.78, h), 0.046, flange);
      for (const end of signs)
        g.strutLngLat(
          at(side, end * 8.78, h),
          at(side, end * 10.81, h + 1.52),
          0.047,
          flange,
        );
    }
  }
}

function tower(g: GeoBuilder, ax: Axis, x: number) {
  const { f } = ax;
  // The south pier stands inside an oval concrete fender in the strait.
  if (x === 0) {
    g.loft(
      f,
      x,
      0,
      [
        { z: -2, hw: 24, hd: 44, r: 22 },
        { z: 2.4, hw: 23.5, hd: 43.6, r: 22 },
      ],
      basalt,
      MAT_STONE,
      1,
      concrete,
    );
    g.loft(
      f,
      x,
      0,
      [
        { z: 2.45, hw: 21.3, hd: 41.4, r: 20 },
        { z: 2.8, hw: 21.3, hd: 41.4, r: 20 },
      ],
      basalt,
      MAT_STONE,
    );
  }
  g.loft(
    f,
    x,
    0,
    [
      { z: x === 0 ? 2.8 : -1, hw: 11, hd: 22.4, r: 5 },
      { z: 12.6, hw: 10.6, hd: 22, r: 5 },
    ],
    concrete,
    MAT_STONE,
    1,
    basalt,
  );
  const tiers = [
    [12.6, 67, 16, 10],
    [67, 119, 14, 8.7],
    [119, 155, 12.5, 7.75],
    [155, 190, 11, 7.1],
    [190, 223, 9.3, 6.55],
  ];
  for (const s of signs) {
    const y = s * leg;
    for (const [base, top, w, d] of tiers) {
      g.box(f, x, y, w, d, base, top, vermilion, MAT_STEEL, flange);
      // Fluted corners and the outer vertical reveals catch the sunset.
      for (const end of signs) {
        g.box(
          f,
          x + end * (w / 2 + 0.12),
          y,
          0.75,
          d * 0.52,
          base + 0.08,
          top - 0.28,
          flange,
          MAT_STEEL,
        );
        g.box(
          f,
          x + end * w * 0.34,
          y + s * (d / 2 + 0.12),
          0.47,
          0.71,
          base + 0.15,
          top - 0.42,
          flange,
          MAT_STEEL,
        );
      }
      g.box(
        f,
        x,
        y + s * (d / 2 + 0.13),
        w * 0.49,
        0.76,
        base + 0.22,
        top - 0.67,
        web,
        MAT_STEEL,
      );
      g.box(
        f,
        x,
        y,
        w + 1.5,
        d + 1.2,
        top - 0.34,
        top + 0.23,
        vermilion,
        MAT_STEEL,
        flange,
      );
    }
    saddle(g, ax, x, y);
  }
  catwalk(g, ax, x);
  for (const [z, h, d] of [
    [37, 8.5, 8.4],
    [103, 11.3, 7.8],
    [141, 10.8, 6.8],
    [177.47, 10, 6.1],
    [213, 8.2, 5.5],
  ])
    portal(g, ax, x, z, h, d);
}

// Ease the roadway from the approaches to its crown. Keep a 67 m
// navigation channel clear beneath the stiffening truss at midspan.
function height(x: number, length: number) {
  const fromEnd = Math.min(x, length - x);
  if (fromEnd < 0) return road + Math.max(-8, fromEnd * 0.013);
  return road + 1.7 * (1 - (1 - (2 * x) / length) ** 2);
}

function deck(g: GeoBuilder, ax: Axis) {
  const { f, at, length } = ax;
  const stations = [-490, -452, -side, 0, length, length + side, length + 550];
  for (let section = 1; section < stations.length; section++) {
    const start = stations[section - 1],
      end = stations[section];
    const bays = Math.round((end - start) / 15.24);
    for (let i = 0; i < bays; i++) {
      const x = start + ((end - start) * i) / bays,
        next = start + ((end - start) * (i + 1)) / bays;
      const z = height(x, length),
        top = height(next, length);
      // Continuous faces with shared edges; no end caps between bays.
      function strip(
        y: number,
        width: number,
        base: number,
        depth: number,
        color: RGB,
        material = MAT_STEEL,
      ) {
        const a = y - width / 2,
          b = y + width / 2;
        const low = base - depth;
        g.panel(
          f,
          [x, a, z + base],
          [next, a, top + base],
          [next, b, top + base],
          [x, b, z + base],
          color,
          material,
        );
        g.panel(
          f,
          [x, b, z + low],
          [next, b, top + low],
          [next, a, top + low],
          [x, a, z + low],
          web,
          MAT_STEEL,
        );
        for (const edge of [a, b]) {
          const l = edge === a ? low : base,
            h = edge === a ? base : low;
          g.panel(
            f,
            [x, edge, z + l],
            [next, edge, top + l],
            [next, edge, top + h],
            [x, edge, z + h],
            vermilion,
            MAT_STEEL,
          );
        }
      }
      strip(0, 19, 0, 0.88, basalt, MAT_GOLDEN_DECK);
      // The barrier of 2015, which a machine shifts between the lanes.
      const pale: RGB = [0.62, 0.61, 0.57];
      for (const y of [-0.16, 0.16])
        g.panel(f, [x, y, z], [next, y, top], [next, y, top + 0.81], [x, y, z + 0.81], pale, MAT_STONE);
      g.panel(f, [x, -0.16, z + 0.81], [next, -0.16, top + 0.81], [next, 0.16, top + 0.81], [x, 0.16, z + 0.81], pale, MAT_STONE);
      for (const s of signs) {
        const y = s * 13.1;
        strip(11.22 * s, 4.01, -0.18, 1.03, basalt, MAT_STONE);
        strip(9.86 * s, 0.32, 0.79, 1.19, vermilion);
        strip(y, 0.78, -8.57, 1.04, vermilion);
        strip(y, 0.79, 0.12, 0.62, vermilion);
        // The railing is open, so that one sees the water through it.
        strip(y, 0.16, 1.3, 0.18, vermilion);
        g.panel(f, [x, y, z + 0.12], [next, y, top + 0.12], [next, y, top + 1.12], [x, y, z + 1.12], vermilion, MAT_PICKETS);
        g.strutLngLat(at(x, y, z - 8.81), at(x, y, z - 1.13), 0.39, web);
        const mid = (x + next) / 2;
        g.strutLngLat(
          at(x + 0.28, y, z - 1.1),
          at(mid - 0.15, y, z - 8.72),
          0.38,
          vermilion,
        );
        g.strutLngLat(
          at(mid + 0.15, y, z - 8.72),
          at(next - 0.28, y, top - 1.1),
          0.38,
          vermilion,
        );
      }
      g.strutLngLat(at(x, -12.9, z - 8.93), at(x, 12.9, z - 8.93), 0.58, web);
    }
  }
}

const amber: RGB = [1, 0.66, 0.3];
const lamps = 45.72;

/**
 * Irving Morrow's streetlights: a slim standard on either kerb, bent over the
 * road, with an amber lamp. The shape is documented only as streamlined and
 * angled; that they stand every 150 feet is a guess.
 */
function streetlights(g: GeoBuilder, ax: Axis) {
  const { f, at, length } = ax;
  for (let k = Math.ceil(-490 / lamps); (k + 0.5) * lamps < length + 550; k++) {
    const x = (k + 0.5) * lamps, z = height(x, length);
    for (const s of signs) {
      const y = s * 9.86;
      g.box(f, x, y, 0.62, 0.36, z + 0.79, z + 1.5, vermilion, MAT_STEEL);
      g.strutLngLat(at(x, y, z + 1.5), at(x, y, z + 7.9), 0.13, vermilion, MAT_STEEL);
      g.strutLngLat(at(x, y, z + 7.8), at(x, y - s * 0.5, z + 8.8), 0.11, vermilion, MAT_STEEL);
      g.strutLngLat(at(x, y - s * 0.5, z + 8.75), at(x, y - s * 2.6, z + 9.1), 0.1, vermilion, MAT_STEEL);
      g.box(f, x, y - s * 2.5, 0.42, 1, z + 8.72, z + 8.98, amber, MAT_EMISSIVE);
      // Keeps a spark of it on the bridge where the lamp is under a pixel.
      g.lineLngLat(at(x, y - s * 2.1, z + 8.7), at(x, y - s * 2.9, z + 8.7), amber, 0.75);
    }
  }
}

/**
 * The net finished in January 2024: wire rope 20 feet below the walkways and
 * reaching 20 feet out. That the brackets stand at every panel of the truss,
 * and how they rise, are guesses.
 */
function net(g: GeoBuilder, ax: Axis) {
  const { f, at, length } = ax;
  const wire: RGB = [0.5, 0.52, 0.54], panel = 15.24;
  const clear = (x: number) => [0, length].every((t) => Math.abs(x - t) > 10) && [-side, length + side].every((t) => Math.abs(x - t) > 8);
  for (const s of signs) for (let x = -side + panel; x + panel < length + side; x += panel) {
    if (!clear(x) || !clear(x + panel)) continue;
    const [a, b] = [x, x + panel].map((u) => height(u, length) - 6.3);
    g.panel(f, [x, s * 13.6, a], [x + panel, s * 13.6, b], [x + panel, s * 19.6, b + 0.9], [x, s * 19.6, a + 0.9], wire, MAT_NET);
    for (const [u, z] of [[x, a], [x + panel, b]]) {
      if (u !== x && clear(u + panel)) continue;
      g.strutLngLat(at(u, s * 13.4, z - 0.1), at(u, s * 19.7, z + 0.85), 0.16, vermilion, MAT_STEEL);
      g.strutLngLat(at(u, s * 13.3, z - 2), at(u, s * 16.8, z + 0.35), 0.12, web, MAT_STEEL);
    }
    g.strutLngLat(at(x, s * 19.65, a + 0.9), at(x + panel, s * 19.65, b + 0.9), 0.05, wire, MAT_STEEL);
  }
}

function cables(g: GeoBuilder, ax: Axis) {
  const { at, f, length } = ax;
  // The bands are 50 feet apart. Each carries two suspender ropes and
  // a stanchion on each side of the walkway along the main cable.
  for (const s of signs) {
    const y = s * leg;
    for (const [start, end, a, b, sag, count] of [
      [-side, 0, 78, 225, 24, 22],
      [0, length, 225, 225, 143, 84],
      [length, length + side, 225, 78, 24, 22],
    ]) {
      const station = (i: number) => {
        const t = i / count;
        const x = start + t * (end - start);
        const z = a + (b - a) * t - 4 * sag * t * (1 - t);
        const slope = (b - a - 4 * sag * (1 - 2 * t)) / (end - start);
        return { x, z, angle: Math.atan(slope) };
      };
      // Orient each circular cross-section normal to the parabola.
      // Consecutive runs share the same ring, including at each band.
      const ring = (i: number, r: number) => {
        const { x, z, angle } = station(i);
        return Array.from({ length: 10 }, (_, k): [number, number, number] => {
          const theta = (k * Math.PI) / 5;
          const rise = r * Math.sin(theta);
          return [
            x - rise * Math.sin(angle),
            y + r * Math.cos(theta),
            z + rise * Math.cos(angle),
          ];
        });
      };
      let previous = ring(0, 0.47);
      function run(i: number, r: number, color: RGB) {
        const next = ring(i, r);
        for (let j = 0; j < 10; j++) {
          const k = (j + 1) % 10;
          g.panel(
            f,
            previous[j],
            previous[k],
            next[k],
            next[j],
            color,
            MAT_STEEL,
          );
        }
        previous = next;
      }
      for (let i = 1; i <= count; i++) {
        if (i === count) run(i, 0.47, vermilion);
        else {
          run(i - 0.028, 0.47, vermilion);
          run(i - 0.025, 0.63, web);
          run(i + 0.025, 0.63, web);
          run(i + 0.028, 0.47, vermilion);
        }
        const { x, z } = station(i);
        const prior = station(i - 1);
        for (const sign of signs) {
          const handrail = y + sign * 0.47;
          const towerStart = i === 1 && start >= 0;
          const towerEnd = i === count && end <= length;
          const left = at(
            prior.x + (towerStart ? 0.84 : 0),
            handrail,
            towerStart ? 225.88 : prior.z + 1.56,
          );
          const right = at(
            x - (towerEnd ? 0.84 : 0),
            handrail,
            towerEnd ? 225.88 : z + 1.56,
          );
          g.lineLngLat(left, right, web, 0.7);
          if (i === count) continue;
          g.lineLngLat(at(x, handrail, z), right, vermilion);
          const offset = sign * 0.27;
          g.strutLngLat(
            at(x, handrail, z - 0.32),
            at(x, y + offset, z - 1.16),
            0.075,
            web,
          );
          g.lineLngLat(
            at(x, y + offset, z - 1.09),
            at(x, 13.12 * s + offset, height(x, length) - 0.2),
            vermilion,
            0.87,
          );
        }
      }
    }
  }
}

function approach(g: GeoBuilder, ax: Axis) {
  const { f, at, length } = ax;
  // US-101 curves east to the toll plaza and west into Marin. Offsets
  // from the tower axis are midpoints of the two z14 motorway ways.
  viaduct(g, f, [
    [-700, -80, 52], [-668, -59, 56], [-643, -43, 59],
    [-616, -30, 61], [-590, -19, 63], [-561, -9, 65],
    [-526, -2.5, 67], [-504, 0, 68], [-490, 0, height(-490, length)],
  ], 12.9, vermilion, 68, true);
  viaduct(g, f, [
    [length + 550, 0, height(length + 550, length)], [1867, 0, 68],
    [1896, 3, 68.5], [1912, 6, 69], [1940, 12, 70],
    [1964, 20, 70.5], [1994, 33, 71], [2026, 50, 71.5],
    [2050, 69, 72], [2076, 91, 71],
  ], 12.9, vermilion, 79, true);
  for (const x of [-452, -side, length + side]) {
    const z = height(x, length);
    g.box(f, x, 0, 13.4, 31, -1, z - 9.65, concrete, MAT_STONE);
    for (const s of signs) {
      g.box(f, x, s * 14.61, 11.8, 6.9, z - 10, z + 6, concrete, MAT_STONE);
      g.box(f, x, s * 15.5, 7.32, 4.2, z + 6, z + 8.5, basalt, MAT_STONE);
      for (const dx of [-3.64, 0, 3.64])
        g.box(
          f,
          x + dx,
          s * 18.26,
          1.06,
          0.87,
          2,
          z + 6.55,
          concrete,
          MAT_STONE,
        );
    }
  }
  for (const x of [
    length + 418,
    length + 500,
  ]) {
    const top = height(x, length) - 9.7;
    for (const s of signs) {
      const y = s * 9.4;
      g.box(f, x, y, 4.84, 4.63, -1, top, concrete, MAT_STONE);
      for (let z = 10; z < top - 11; z += 13)
        g.strutLngLat(
          at(x + s * 0.7, y, z),
          at(x + s * 0.7, -y, z + 12),
          0.56,
          web,
        );
    }
    g.box(f, x, 0, 4.01, 25.74, top - 2.43, top - 0.17, concrete, MAT_STONE);
  }
}

// Two open ribs spring from the piers on either side of the fort.
// HAER views of the underside show cross-bracing between the ribs as
// well as the smaller triangles carrying the roadway down to the arch.
function fortArch(g: GeoBuilder, ax: Axis) {
  const { at } = ax;
  const bays = 20;
  function chord(i: number, y: number, upper = false) {
    const t = (i * 2) / bays - 1;
    const x = -397.5 + 49 * t;
    const z = 10.4 + 39 * (1 - t * t);
    return at(x, y, z + (upper ? 6.1 + 2.4 * t * t : 0));
  }
  for (let i = 0; i < bays; i++) {
    for (const s of signs) {
      const y = s * 10.2;
      const foot = chord(i, y);
      const head = chord(i, y, true);
      const next = chord(i + 1, y);
      const cap = chord(i + 1, y, true);
      g.strutLngLat(foot, next, 0.68, vermilion);
      g.strutLngLat(head, cap, 0.57, vermilion);
      g.strutLngLat(foot, head, 0.29, web);
      g.strutLngLat(
        i < bays / 2 ? foot : head,
        i < bays / 2 ? cap : next,
        0.32,
        vermilion,
      );
      if (i % 2 === 0) {
        const x = -446.5 + i * 4.9;
        const support = at(x, y, height(x, ax.length) - 1.3);
        g.strutLngLat(head, support, 0.49, vermilion);
        if (i < 8 || i > 10)
          g.strutLngLat(support, chord(i + 2, y, true), 0.29, web);
        g.strutLngLat(foot, chord(i + 2, -y), 0.33, web);
      }
    }
    g.strutLngLat(chord(i, 10.2), chord(i, -10.2), 0.44, vermilion);
  }
}

function buildGoldenGateBridge(g: GeoBuilder) {
  const ax = bridgeAxis(g, GG_SOUTH_TOWER, GG_NORTH_TOWER);
  tower(g, ax, 0);
  tower(g, ax, ax.length);
  deck(g, ax);
  cables(g, ax);
  streetlights(g, ax);
  net(g, ax);
  approach(g, ax);
  fortArch(g, ax);
  fortPoint(g, ax);
}

export const goldenGate: [string, (g: GeoBuilder) => void][] = [
  ["Golden Gate Bridge", buildGoldenGateBridge],
];
