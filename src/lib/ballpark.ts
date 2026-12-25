import { lettering } from "./lettering";
import type { Point } from "./catalog";
import type { GeoBuilder, LocalFrame, RGB, Vec3 } from "./landmarks3d";
import {
  MAT_BRICK,
  MAT_CLOCK,
  MAT_PICKETS,
  MAT_PORTWALK,
  MAT_DIAMOND,
  MAT_EMISSIVE,
  MAT_FOLIAGE,
  MAT_GLASS_MOD,
  MAT_SCREEN,
  MAT_SEATS,
  MAT_STEEL,
  MAT_STONE,
  MAT_TERRACOTTA,
} from "./materials";

const brick: RGB = [0.65, 0.28, 0.19];
const red: RGB = [0.46, 0.18, 0.13];
const stone: RGB = [0.81, 0.78, 0.69];
const seats: RGB = [0.075, 0.29, 0.245];
const iron: RGB = [0.12, 0.21, 0.22];
const zinc: RGB = [0.32, 0.38, 0.41];
const glass: RGB = [0.18, 0.28, 0.36];
const amber: RGB = [1, 0.69, 0.32];
const white: RGB = [1, 0.97, 0.87];
const radians = Math.PI / 180;
const axis = 5;
const left = (339 * 0.3048) / Math.SQRT2;
const right = (309 * 0.3048) / Math.SQRT2;

// The SF building survey gives both the facade line and the open space
// inside the park. Pair the front of each section with its outside edge.
// Behind the plate the first row follows a 48 ft radius.
type Section = [number, number, number, number];
const bowl: Section[] = [
  [62, 64, 26, 111],
  [53.5, 59.2, 11, 98],
  [29.5, 45.4, -15, 76],
  [10, 29, -38, 57],
  [-9.4, 11.2, -56, 41],
  [-12.7, 7.3, -66, 30],
  [-14.2, 3.8, -71, 18],
  [-14.63, 0, -73, 6],
  [-14.2, -3.8, -73, -8],
  [-12.7, -7.3, -70, -22],
  [-9.4, -11.2, -64, -37],
  [-2.5, -17.8, -52, -52],
  [14, -32, -35, -69],
  [28, -44, -18, -84],
  [39, -53.1, 1, -99],
  [53.8, -55.6, 29, -88.5],
];
const outfield: Point[] = [
  [60.1, -62],
  [62.2, -68.8],
  [right, -right],
  [98.5, -56.2],
  [100.9, -49.8],
  [122, -41],
  [123.14, 0],
  [123.14, 21.4],
  [82.6, 70.6],
  [left, left],
  [62, 64],
];

function field(g: GeoBuilder, f: LocalFrame) {
  const perimeter: Point[] = [
    ...bowl.slice(1).map(([x, y]): Point => [x, y]),
    ...outfield,
  ];
  g.flatPoly(f, perimeter, 1.52, [0.56, 0.335, 0.206]);
  g.flatPoly(
    f,
    perimeter.map(([x, y]) => [40 + (x - 40) * 0.944, y * 0.945]),
    1.73,
    [0.21, 0.53, 0.26],
    MAT_DIAMOND,
  );
  for (const [x, y] of [
    [right, -right],
    [left, left],
  ]) {
    g.cylinder(
      f,
      x,
      y,
      0.23,
      0.23,
      1.5,
      0.16,
      0.16,
      25,
      8,
      [1, 0.82, 0.13],
      MAT_EMISSIVE,
    );
  }
  for (let i = 1; i < outfield.length; i++) {
    const a = outfield[i - 1],
      b = outfield[i];
    const top = i <= 4 ? 9.04 : i <= 7 ? 4.38 : 4.83;
    g.panel(
      f,
      [...a, 1.5],
      [...a, top],
      [...b, top],
      [...b, 1.5],
      iron,
      MAT_STONE,
    );
    g.panel(
      f,
      [...a, top],
      [...a, top + 0.18],
      [...b, top + 0.18],
      [...b, top],
      amber,
      MAT_EMISSIVE,
    );
  }
  // The two sunken dugouts face each other across the infield.
  for (const side of [-1, 1]) {
    const dugout = g.frame(
      ...g.lngLatAt(f, 13.8, side * 30.5),
      axis + side * 40,
    );
    g.box(dugout, 0, side * 1.2, 20, 2.8, 1.48, 3.9, iron);
    g.box(dugout, 0, -side * 0.5, 21, 4.7, 3.97, 4.28, iron, MAT_STEEL, zinc);
    g.box(dugout, 0, -side * 2.64, 20, 0.19, 1.5, 2.6, seats);
    for (let x = -10; x <= 10; x += 5)
      g.box(dugout, x, -side * 2.58, 0.095, 0.095, 2.56, 4.03, stone);
  }
}

// A small set of poses makes the size of the infield and the distance
// between bases legible. Face the fielders toward the batter.
function lineup(g: GeoBuilder, field: LocalFrame) {
  const cap: RGB = [0.064, 0.07, 0.09];
  const clay: RGB = [0.71, 0.44, 0.27];
  const orange: RGB = [1, 0.27, 0.05];
  const uniform: RGB = [1, 0.95, 0.82];
  g.cylinder(
    field,
    18.44,
    0,
    2.8,
    2.8,
    1.67,
    1.02,
    1.3,
    2.035,
    24,
    clay,
    MAT_STONE,
    clay,
  );
  g.box(
    field,
    18.44,
    0,
    0.15,
    0.61,
    2,
    2.085,
    white,
    MAT_EMISSIVE,
    white,
    MAT_EMISSIVE,
  );
  function player(
    x: number,
    y: number,
    role: "pitcher" | "catcher" | "batter" | "fielder",
  ) {
    const facing =
      role === "batter"
        ? -78
        : role === "catcher"
          ? 0
          : Math.atan2(-y, -x) / radians;
    const f = g.frame(...g.lngLatAt(field, x, y), axis + facing);
    const z = role === "pitcher" ? 2.035 : 1.73;
    const low = role === "catcher";
    const waist = low ? 0.43 : role === "fielder" ? 0.86 : 0.97;
    const lean = role === "fielder" ? 0.25 : 0.07;
    const shirt =
      role === "batter" ? ([0.26, 0.48, 0.8] as RGB) : low ? cap : uniform;
    const limb = (a: Vec3, b: Vec3, r: number, col: RGB) => {
      g.strutLngLat(
        [...g.lngLatAt(f, a[0], a[1]), z + a[2]],
        [...g.lngLatAt(f, b[0], b[1]), z + b[2]],
        r,
        col,
        MAT_EMISSIVE,
      );
    };
    for (const side of [-1, 1]) {
      const stride = side === 1 && role === "pitcher" ? 0.46 : 0;
      const knee: Vec3 = [
        low ? 0.31 : 0.11 + stride,
        side * 0.23,
        waist * 0.56 + stride,
      ];
      const boot: Vec3 = [-0.13 + stride, side * 0.29, 0.06 + stride];
      limb([0, side * 0.1, waist], knee, 0.146, uniform);
      limb(knee, boot, 0.11, uniform);
      limb(boot, [boot[0] + 0.22, boot[1], boot[2]], 0.093, cap);
      const shoulder: Vec3 = [lean, side * 0.208, waist + 0.5];
      const elbow: Vec3 = [lean + 0.16, side * 0.29, waist + 0.19];
      const hand: Vec3 =
        role === "batter"
          ? [0.31, 0.31, 1.44]
          : [
              lean + 0.43,
              side * 0.08,
              waist + (role === "pitcher" ? 0.57 : 0.17),
            ];
      limb(shoulder, elbow, 0.115, shirt);
      limb(elbow, hand, 0.09, clay);
    }
    limb([0, 0, waist - 0.08], [lean, 0, waist + 0.54], 0.285, shirt);
    limb([lean, 0, waist + 0.52], [lean + 0.05, 0, waist + 0.83], 0.171, clay);
    g.cylinder(
      f,
      lean + 0.04,
      0,
      0.179,
      0.175,
      z + waist + 0.783,
      0.132,
      0.128,
      z + waist + 0.92,
      8,
      cap,
      MAT_STONE,
    );
    limb(
      [lean + 0.09, 0, waist + 0.79],
      [lean + 0.31, 0, waist + 0.79],
      0.056,
      orange,
    );
    if (role === "batter")
      limb([0.32, 0.32, 1.4], [-0.13, 0.73, 2.16], 0.052, stone);
  }
  player(18.27, -0.18, "pitcher");
  player(-1.49, 0, "catcher");
  player(0.14, 1.14, "batter");
  for (const [x, y] of [
    [24, 22],
    [41, 10],
    [39, -12],
    [26, -22],
    [72, 42],
    [96, 0],
    [72, -39],
  ])
    player(x, y, "fielder");
}

// Loft the tiers along the changing width of the block. A profile point
// is a fraction from the first row to the street, and a height in metres.
function stands(g: GeoBuilder, f: LocalFrame) {
  const profile: [number, number, RGB, number][] = [
    [0, 1.35, iron, MAT_STONE],
    [0, 3.25, seats, MAT_SEATS],
    [0.46, 14.6, zinc, MAT_STONE],
    [0.54, 14.6, glass, MAT_GLASS_MOD],
    [0.54, 19.4, stone, MAT_STONE],
    [0.46, 19.4, iron, MAT_STEEL],
    [0.46, 20.45, seats, MAT_SEATS],
    [0.64, 25.4, zinc, MAT_STONE],
    [0.685, 25.4, iron, MAT_STEEL],
    [0.685, 26.7, seats, MAT_SEATS],
    [0.966, 36.5, zinc, MAT_STEEL],
    [1, 36.5, brick, MAT_BRICK],
    [1, 27, stone, MAT_STONE],
    [1, 26.05, brick, MAT_BRICK],
    [1, 14.6, stone, MAT_STONE],
    [1, 13.45, brick, MAT_BRICK],
    [1, 0, brick, MAT_BRICK],
  ];
  function at([x, y, u, v]: Section, t: number, z: number): Vec3 {
    return [x + (u - x) * t, y + (v - y) * t, z];
  }
  for (let i = 1; i < bowl.length; i++) {
    const a = bowl[i - 1],
      b = bowl[i];
    for (let j = 1; j < profile.length; j++) {
      const [t, z, color, mat] = profile[j - 1],
        [u, h] = profile[j];
      g.panel(
        f,
        at(a, t, z),
        at(b, t, z),
        at(b, u, h),
        at(a, u, h),
        color,
        mat,
      );
    }
    // A continuous ribbon screen follows the lip of the club deck.
    g.panel(
      f,
      at(a, 0.455, 19.53),
      at(b, 0.455, 19.53),
      at(b, 0.455, 20.36),
      at(a, 0.455, 20.36),
      i % 3 === 0 ? white : [1, 0.28, 0.036],
      MAT_EMISSIVE,
    );
    g.panel(
      f,
      at(a, 0.536, 18.4),
      at(b, 0.536, 18.4),
      at(b, 0.536, 18.58),
      at(a, 0.536, 18.58),
      amber,
      MAT_EMISSIVE,
    );
    // Close the two ends where the concourse turns toward the bleachers.
    if (i === 1 || i === bowl.length - 1) {
      const end = i === 1 ? a : b;
      for (const [t, z, u, h] of [
        [0, 3.25, 0.46, 14.6],
        [0.46, 14.6, 0.54, 14.6],
        [0.54, 19.4, 0.64, 24],
        [0.64, 24, 0.685, 25.4],
        [0.685, 26.7, 0.966, 36.5],
        [0.966, 36.5, 1, 36.5],
      ]) {
        g.panel(
          f,
          at(end, t, 0),
          at(end, u, 0),
          at(end, u, h),
          at(end, t, z),
          brick,
          MAT_BRICK,
        );
      }
    }
    const n = Math.ceil(Math.hypot(b[2] - a[2], b[3] - a[3]) / 8);
    for (let j = 0; j < n; j++) {
      const section = a.map((v, k) => v + ((b[k] - v) * j) / n) as Section;
      const [x, y] = at(section, 1, 0);
      g.box(f, x, y, 1.44, 1.44, 0, 37.1, red, MAT_TERRACOTTA, stone);
      // A lantern on every second pier lights the pavement below.
      if (i < bowl.length - 5 && j % 2 === 0) {
        const long = Math.hypot(section[2] - section[0], section[3] - section[1]);
        const [lx, ly] = at(section, 1 + 1.12 / long, 0);
        g.cylinder(f, lx, ly, 0.2, 0.2, 4.1, 0.28, 0.28, 4.85, 6, amber, MAT_EMISSIVE, iron, MAT_STEEL);
      }
      if (i === 1 || i === bowl.length - 1) continue;
      const beam = (t: number, z: number, u: number, h: number, r: number) => {
        const [x0, y0] = at(section, t, z),
          [x1, y1] = at(section, u, h);
        g.strutLngLat(
          [...g.lngLatAt(f, x0, y0), z],
          [...g.lngLatAt(f, x1, y1), h],
          r,
          zinc,
        );
      };
      beam(0.985, 34, 0.985, 41.7, 0.23);
      beam(0.985, 37, 0.786, 42.9, 0.16);
      beam(0.985, 41.5, 0.766, 43.1, 0.19);
    }
    if (i > 1 && i < bowl.length - 1) {
      g.panel(
        f,
        at(a, 0.76, 43),
        at(b, 0.76, 43),
        at(b, 1.01, 41.2),
        at(a, 1.01, 41.2),
        zinc,
        MAT_STEEL,
      );
      g.panel(
        f,
        at(a, 0.76, 43),
        at(a, 0.76, 42.45),
        at(b, 0.76, 42.45),
        at(b, 0.76, 43),
        stone,
        MAT_STEEL,
      );
    }
  }
  g.cylinder(f, -72, 2, 11, 11, 0, 11, 11, 30.2, 24, brick, MAT_BRICK, stone);
  g.cylinder(
    f,
    -72,
    2,
    9.3,
    9.3,
    30.2,
    9.3,
    9.3,
    35.1,
    24,
    glass,
    MAT_GLASS_MOD,
    zinc,
  );
}

function floodlights(g: GeoBuilder, f: LocalFrame) {
  for (const [x, y, base] of [
    [1, 82, 28],
    [-54, 32, 33],
    [-55, -34, 33],
    [7, -86, 30],
    [135, 60, 11],
  ]) {
    const angle = Math.atan2(y, x - 40) / radians;
    const tower = g.frame(...g.lngLatAt(f, x, y), axis + angle - 90);
    for (const dx of [-2.3, 2.3]) {
      g.box(tower, dx, 0, 0.62, 0.72, base, 52, zinc, MAT_STEEL);
      for (let z = base; z < 46; z += 5)
        g.strutLngLat(
          [...g.lngLatAt(tower, dx, 0), z],
          [...g.lngLatAt(tower, -dx, 0), z + 5],
          0.13,
          iron,
        );
    }
    g.box(tower, 0, 0, 16.7, 1.44, 48, 54.25, iron, MAT_STEEL);
    for (let i = -8; i <= 8; i++) {
      for (let j = 0; j < 7; j++) {
        if (j === 6 && (Math.abs(i) > 4 || (base === 11 && i === 4))) continue;
        const u = i * 0.948,
          z = 48.34 + j * 0.814;
        g.panel(
          tower,
          [u - 0.336, -0.96, z],
          [u + 0.336, -0.96, z],
          [u + 0.336, -0.89, z + 0.59],
          [u - 0.336, -0.89, z + 0.59],
          white,
          MAT_EMISSIVE,
        );
      }
    }
  }
}

// The two 122-foot towers face King Street. The smaller pair mark
// the gates at opposite ends of the Portwalk.
function clockTower(
  g: GeoBuilder,
  f: LocalFrame,
  x: number,
  y: number,
  angle: number,
  tall: boolean,
) {
  const tower = g.frame(...g.lngLatAt(f, x, y), axis + angle);
  const w = tall ? 8.6 : 4.15;
  const h = tall ? 32.1 : 11.8;
  const peak = tall ? 37.19 : 14.33;
  const r = tall ? 1.22 : 0.457;
  const dial = tall ? 29.6 : 10.7;
  g.box(tower, 0, 0, w, w, 0, h - 0.25, brick, MAT_TERRACOTTA);
  for (const z of [h * 0.17, h * 0.54, h - 4.24 * r, h - 0.09])
    g.box(tower, 0, 0, w + 0.39, w + 0.39, z, z + 0.29, stone);
  for (const dx of [-1, 1]) {
    for (const dy of [-1, 1]) {
      g.box(
        tower,
        (dx * w) / 2,
        (dy * w) / 2,
        0.71,
        0.71,
        0.07,
        h - 0.024,
        red,
        MAT_TERRACOTTA,
        stone,
      );
    }
  }
  for (const side of [0, 90, 180, 270]) {
    const face = g.frame(tower.lng, tower.lat, axis + angle + side);
    g.box(
      face,
      0,
      -w / 2,
      w * 0.54,
      0.32,
      h * 0.21,
      h * 0.5,
      glass,
      MAT_GLASS_MOD,
    );
    g.box(
      face,
      0,
      -w / 2,
      w * 0.54,
      0.32,
      h * 0.59,
      h - 4.48 * r,
      glass,
      MAT_GLASS_MOD,
    );
    if (side === 90 || side === 180) continue;
    const d = -w / 2 - 0.412;
    g.panel(
      face,
      [-r, d, dial - r],
      [r, d, dial - r],
      [r, d, dial + r],
      [-r, d, dial + r],
      white,
      MAT_CLOCK,
    );
  }
  g.frustum(
    tower,
    0,
    0,
    w + 0.81,
    w + 0.81,
    h + 0.22,
    0.22,
    0.22,
    peak,
    iron,
    MAT_STEEL,
  );
  const tip = peak + (tall ? 13.72 : 5.2);
  g.box(tower, 0, 0, 0.174, 0.174, peak - 0.2, tip, stone, MAT_STEEL);
  g.panel(
    tower,
    [0, 0, tip - 0.22],
    [w * 0.45, 0.44, tip - 0.4],
    [w * 0.39, 0.54, tip - w * 0.27],
    [0, 0, tip - w * 0.24],
    tall ? [1, 0.31, 0.05] : white,
    MAT_EMISSIVE,
  );
}

// The Portwalk follows the channel from Lefty O'Doul Plaza to the
// marina. The lanterns line up with the arcade piers every eight metres.
function portwalk(g: GeoBuilder, cove: LocalFrame) {
  const granite: RGB = [0.44, 0.39, 0.34];
  g.box(
    cove,
    44,
    -96.5,
    184,
    6.8,
    -4,
    1.03,
    red,
    MAT_TERRACOTTA,
    granite,
    MAT_PORTWALK,
  );
  g.box(cove, 44, -99.88, 184.65, 0.39, 0.55, 1.23, stone);
  for (const z of [1.59, 2.28])
    g.box(cove, 44, -99.54, 184, 0.16, z, z + 0.16, iron, MAT_STEEL);
  for (let x = -47; x <= 135; x += 2) {
    g.box(cove, x, -99.54, 0.087, 0.087, 1, 2.32, iron, MAT_STEEL);
  }
  for (let x = -44; x <= 132; x += 8) {
    g.box(cove, x, -100.12, 0.83, 0.89, -4.12, 0.52, zinc, MAT_STEEL);
    if (x < 35 || x > 101) {
      g.box(cove, x, -94.39, 2.8, 1.92, 1, 1.74, red, MAT_TERRACOTTA, iron);
    }
  }
}

// The cove promenade runs parallel to the brick wall. Model the openings
// on both sides so the field is visible from the free viewing portals.
function arcade(g: GeoBuilder, f: LocalFrame) {
  const cove = g.frame(f.lng, f.lat, axis + 20.6);
  g.box(
    cove,
    40,
    -90.04,
    123.2,
    6.79,
    -1,
    0.87,
    [0.46, 0.37, 0.3],
    MAT_TERRACOTTA,
    [0.48, 0.42, 0.34],
    MAT_PORTWALK,
  );
  const pier = (x: number, y: number) => {
    g.box(cove, x, y, 1.66, 1.56, 0.2, 8.77, brick, MAT_TERRACOTTA);
    g.box(cove, x, y, 2.09, 1.94, 3.73, 4.11, stone);
    g.box(cove, x, y, 2.17, 1.97, 0.2, 1.25, red);
  };
  for (const y of [-93.1, -87.8]) {
    // The outer arcade continues west past the right-field corner.
    for (let i = y < -91 ? -7 : 0; i <= 8; i++) {
      const x = 36 + 8 * i;
      pier(x, y);
      if (i === 8) continue;
      const point = (j: number, d: number): Vec3 => {
        const a = Math.PI * (1 - j / 12);
        return [x + 4 + 3.17 * Math.cos(a), y + d, 4.07 + 3.17 * Math.sin(a)];
      };
      for (let j = 0; j < 12; j++) {
        const a = point(j, -0.55),
          b = point(j + 1, -0.55);
        const c = point(j + 1, 0.55),
          d = point(j, 0.55);
        g.panel(cove, a, b, c, d, red, MAT_TERRACOTTA);
        for (const [u, v] of [
          [a, b],
          [c, d],
        ]) {
          g.panel(
            cove,
            u,
            v,
            [v[0], v[1], 8.85],
            [u[0], u[1], 8.85],
            brick,
            MAT_TERRACOTTA,
          );
        }
      }
      g.box(cove, x + 4, y, 7.78, 1.94, 8.89, 9.23, stone);
      g.box(cove, x + 4, y - 0.85, 0.38, 0.17, 7, 7.72, stone);
    }
  }
  g.box(cove, 7.11, -90.49, 55.23, 6.54, 9.31, 9.57, iron, MAT_STEEL);
  for (let x = -16; x <= 96; x += 8) {
    g.box(cove, x, -92.03, 2.56, 0.27, 8.11, 8.32, amber, MAT_EMISSIVE);
    for (const side of [-1, 1])
      g.box(
        cove,
        x + side * 2.75,
        -93.74,
        0.26,
        0.21,
        3.61,
        4.32,
        amber,
        MAT_EMISSIVE,
      );
  }
  g.box(cove, 68, -90.4, 65.7, 6.5, 9.3, 9.64, iron, MAT_STEEL);
  g.panel(
    cove,
    [35, -87, 9.68],
    [101, -87, 9.68],
    [101, -93.7, 12.32],
    [35, -93.7, 12.32],
    seats,
    MAT_SEATS,
  );
  g.box(cove, 68, -93.85, 66.3, 0.37, 9.69, 12.46, iron, MAT_STEEL);
  for (let i = 0; i <= 22; i++) {
    g.box(cove, 35 + i * 3, -93.9, 0.086, 0.106, 12.3, 13.51, iron);
  }
  g.box(cove, 68, -93.91, 66.3, 0.18, 13.49, 13.6, stone);
  // An outward-facing illuminated sign sits above the arcade.
  for (const [text, x, width] of [
    ["ORACLE", 53.4, 15.54],
    ["PARK", 71.26, 10.26],
  ] as const) {
    lettering(
      (points) => {
        const [a, b, c, d] = points.map(([u, v]): Vec3 => [u, -94.32, v]);
        g.panel(cove, a, b, c, d, [1, 0.235, 0.083], MAT_EMISSIVE);
      },
      text,
      x,
      9.95,
      width,
      2.15,
    );
  }
  portwalk(g, cove);
  corner(g, cove);
  gates(g, cove);
  clockTower(g, cove, -44, -87, 20.6, false);
  clockTower(g, cove, 127, -87, 20.6, false);
  g.prism(
    f,
    [
      [53.4, -55.9],
      [59.7, -62.3],
      [61.8, -69.1],
      [64, -69.6],
      [65.5, -75.3],
      [28.7, -89],
    ],
    0,
    10.3,
    brick,
    MAT_TERRACOTTA,
    zinc,
    MAT_STONE,
  );
}

function scoreboard(g: GeoBuilder, f: LocalFrame) {
  const board = g.frame(...g.lngLatAt(f, 152, 0.5), axis - 90);
  for (const x of [-21, -11, 0, 11, 21]) {
    g.box(board, x, 0, 1.24, 2.1, 0, 38, iron, MAT_STEEL);
    for (const y of [1, 7]) {
      g.strutLngLat(
        [...g.lngLatAt(board, x, 1), 32],
        [...g.lngLatAt(board, x + (y === 1 ? 3 : -3), y + 1.5), 4],
        0.25,
        zinc,
      );
    }
  }
  // Giants' 4K display, 153.28 by 70.87 feet.
  g.box(board, 0, 0, 49.4, 3.26, 14, 38.25, iron, MAT_STEEL);
  g.panel(
    board,
    [-23.36, -1.92, 15.3],
    [23.36, -1.92, 15.3],
    [23.36, -1.92, 36.9],
    [-23.36, -1.92, 36.9],
    white,
    MAT_SCREEN,
  );
  for (const z of [14.44, 37.77])
    g.box(board, 0, -1.99, 48.5, 0.25, z, z + 0.24, amber, MAT_EMISSIVE);
  const label = (
    text: string,
    x: number,
    z: number,
    w: number,
    h: number,
    y: number,
    color: RGB,
  ) => {
    lettering(
      (points) => {
        const [a, b, c, d] = points.map(([u, v]): Vec3 => [u, y, v]);
        g.panel(board, a, b, c, d, color, MAT_EMISSIVE);
      },
      text,
      x,
      z,
      w,
      h,
    );
  };
  label("GIANTS", -12, 23.4, 24, 5.4, -2.11, white);
  label("ORACLE", -15, 38.6, 12, 2.64, -1.3, [1, 0.23, 0.08]);
  label("PARK", 3, 38.6, 9, 2.64, -1.3, [1, 0.23, 0.08]);
  g.box(board, -9, 0, 12.5, 1.2, 38.2, 41.54, iron, MAT_STEEL);
  g.box(board, 7.5, 0, 9.54, 1.2, 38.2, 41.54, iron, MAT_STEEL);
  // Clock face at the crest of the videoboard.
  g.panel(
    board,
    [-2.4, -2.37, 37.6],
    [2.4, -2.37, 37.6],
    [2.4, -2.37, 42.4],
    [-2.4, -2.37, 42.4],
    white,
    MAT_CLOCK,
  );
  for (let i = 0; i < 32; i++) {
    const p = (k: number, r: number): Vec3 => [
      r * Math.cos((k * Math.PI) / 16),
      -1.46,
      40 + r * Math.sin((k * Math.PI) / 16),
    ];
    g.panel(
      board,
      p(i, 2.73),
      p(i + 1, 2.73),
      p(i + 1, 2.4),
      p(i, 2.4),
      amber,
      MAT_EMISSIVE,
    );
    g.panel(
      board,
      p(i, 2.4),
      p(i + 1, 2.4),
      p(i + 1, 0.01),
      p(i, 0.01),
      iron,
      MAT_STONE,
    );
  }
  for (const x of [-20, 20]) {
    g.box(board, x, 0, 0.16, 0.16, 38, 45.5, zinc, MAT_STEEL);
    g.panel(
      board,
      [x, 0, 45.3],
      [x + 2.3, 0.5, 45.2],
      [x + 2.3, 0.5, 43.85],
      [x, 0, 44],
      x < 0 ? amber : white,
      MAT_EMISSIVE,
    );
  }
}

// Left-field slide: open green steel ribs around the chutes, with just
// the red waist wrapped. The deck's x axis runs toward the glove.
function slides(g: GeoBuilder, deck: LocalFrame) {
  const enamel: RGB = [0.85, 0.077, 0.052];
  const green: RGB = [0.08, 0.51, 0.39];
  const rim: RGB = [0.35, 0.77, 0.59];
  const contour: Point[] = [
    [0, 3.75],
    [0.5, 3.92],
    [2.6, 3.75],
    [4.8, 3.34],
    [6.8, 3.27],
    [8.5, 3.68],
    [8.75, 3.79],
    [14.65, 3.74],
    [14.9, 3.6],
    [16.7, 2.68],
    [18.65, 1.97],
    [20.55, 1.59],
    [22.65, 1.55],
    [23.9, 1.65],
    [24.38, 1.69],
  ];
  const point = (d: number, r: number, k: number): Vec3 => {
    const u = r * Math.sin((k * Math.PI) / 12);
    return [
      -17.7 + 0.866 * d - 0.5 * u,
      r * Math.cos((k * Math.PI) / 12),
      18.5 + 0.5 * d + 0.866 * u,
    ];
  };
  const rod = (a: Vec3, b: Vec3, w: number, col: RGB, mat = MAT_STEEL) =>
    g.strutLngLat(
      [...g.lngLatAt(deck, a[0], a[1]), a[2]],
      [...g.lngLatAt(deck, b[0], b[1]), b[2]],
      w,
      col,
      mat,
    );
  for (let j = 0; j < contour.length; j++) {
    const [d, r] = contour[j];
    const next = contour[j + 1];
    for (let k = 0; k < 24; k++) {
      const a = point(d, r, k),
        b = point(d, r, k + 1);
      // Web and flange of the hoop.
      g.panel(
        deck,
        a,
        b,
        point(d, r - 0.39, k + 1),
        point(d, r - 0.39, k),
        green,
        MAT_STEEL,
      );
      g.panel(
        deck,
        a,
        b,
        point(d + 0.14, r, k + 1),
        point(d + 0.14, r, k),
        rim,
        MAT_EMISSIVE,
      );
      if (!next) continue;
      const c = point(...next, k + 1),
        e = point(...next, k);
      if (j === 6 || j === 13) {
        g.panel(
          deck,
          point(d + 0.14, r, k),
          point(d + 0.14, r, k + 1),
          c,
          e,
          enamel,
          MAT_EMISSIVE,
        );
      } else if (k % 3 === 0) {
        rod(a, e, 0.174, green, MAT_EMISSIVE);
        g.panel(
          deck,
          a,
          e,
          point(next[0], next[1] - 0.41, k),
          point(d, r - 0.41, k),
          green,
          MAT_STEEL,
        );
      }
    }
  }
  for (const y of [-1.17, 1.17]) {
    rod([-18, y, 16.9], [2.6, y, 29.9], 0.62, [0.13, 0.26, 0.235]);
    for (const x of [-15, -6, 1]) {
      rod([x, y, 15.58], [x, y, 18.2 + (x + 17) * 0.46], 0.176, iron);
    }
  }
  // The fence, orange medallions and palms frame the viewing deck.
  for (let i = -24; i <= 21; i += 3) {
    g.box(deck, i, -5.84, 0.19, 0.17, 14.92, 17.38, iron, MAT_STEEL);
    const medallion = (k: number, r: number): Vec3 => [
      i + r * Math.cos((k * Math.PI) / 8),
      -6.21,
      16.39 + r * Math.sin((k * Math.PI) / 8),
    ];
    for (let k = 0; k < 16; k++) {
      g.panel(
        deck,
        medallion(k, 0.88),
        medallion(k + 1, 0.88),
        medallion(k + 1, 0.75),
        medallion(k, 0.75),
        white,
        MAT_EMISSIVE,
      );
      g.panel(
        deck,
        medallion(k, 0.75),
        medallion(k + 1, 0.75),
        medallion(k + 1, 0.02),
        medallion(k, 0.02),
        enamel,
        MAT_EMISSIVE,
      );
    }
  }
  g.box(deck, -1.5, -5.84, 46, 0.18, 17.31, 17.49, iron, MAT_STEEL);
  // The vintage glove has a curled thumb and three padded fingers.
  const leather: RGB = [0.86, 0.515, 0.265];
  const seam: RGB = [0.33, 0.13, 0.052];
  function pad(levels: [number, number, number, number, number][]) {
    function at(j: number, i: number): Vec3 {
      const [x, y, z, w, d] = levels[j];
      return [
        x + w * Math.cos((i * Math.PI) / 8),
        y + d * Math.sin((i * Math.PI) / 8),
        z,
      ];
    }
    for (let j = 1; j < levels.length; j++) {
      for (let i = 0; i < 16; i++) {
        g.panel(
          deck,
          at(j - 1, i),
          at(j - 1, i + 1),
          at(j, i + 1),
          at(j, i),
          i === 8 || i === 15 ? seam : leather,
          MAT_STONE,
        );
      }
    }
  }
  pad([
    [12, 0, 15, 0.8, 0.6],
    [12, 0, 17, 3.7, 2.25],
    [12, 0.3, 19, 5.3, 2.1],
    [12, 1.2, 22, 5.7, 1.75],
    [12, 1.6, 24, 4.4, 1.3],
    [12, 1.6, 25, 0.3, 0.3],
  ]);
  for (const dx of [-1, 2, 5]) {
    const x = 12 + dx,
      z = 29 - Math.abs(dx - 2) * 0.36;
    pad([
      [12 + dx * 0.75, 1.1, 20, 1.7, 1.55],
      [x, 1, 24, 1.72, 1.8],
      [x + 0.5, -0.8, z - 1.4, 1.5, 1.5],
      [x + 0.45, -1.48, z - 0.42, 1.18, 1.29],
      [x + 0.4, -1.65, z, 0.08, 0.07],
    ]);
  }
  pad([
    [9, 0, 17, 1.4, 1.5],
    [7, -0.8, 20, 2.1, 2.45],
    [5.9, -2.2, 22, 2.04, 1.91],
    [5.5, -3.3, 24, 1.48, 1.57],
    [5.7, -3.55, 25, 0.14, 0.13],
  ]);
  const lace: RGB = [0.34, 0.195, 0.114];
  const stitch: RGB = [0.99, 0.72, 0.41];
  for (const x of [11, 14, 17]) {
    rod([x - 1.37, -1.18, 22], [x - 1, -2.26, 26.2], 0.119, lace);
    rod([x + 1.36, -1.18, 22], [x + 1.82, -2.31, 26.2], 0.119, lace);
    for (let j = 0; j < 5; j++) {
      const d = 22 + j * 0.6;
      rod(
        [x - 1.15, -1.42 - j * 0.17, d],
        [x - 0.83, -1.63 - j * 0.19, d + 0.13],
        0.05,
        stitch,
      );
    }
  }
  for (let i = 0; i < 6; i++) {
    const z = 21.2 + i * 0.74;
    g.strutLngLat(
      [...g.lngLatAt(deck, 5.9, -2.7), z],
      [...g.lngLatAt(deck, 10.9, 0.3), z + 1.1],
      0.26,
      seam,
    );
  }
}

/** Railings, tables and lights on the open decks behind left field. Their layout is a guess. */
function terraces(g: GeoBuilder, f: LocalFrame) {
  const rail = (a: Point, b: Point, z: number) => {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    g.panel(f, [...a, z + 0.1], [...b, z + 0.1], [...b, z + 1.1], [...a, z + 1.1], iron, MAT_PICKETS);
    g.strutLngLat([...g.lngLatAt(f, ...a), z + 1.12], [...g.lngLatAt(f, ...b), z + 1.12], 0.09, iron, MAT_STEEL);
    for (let d = 3; d < long; d += 9) {
      const [x, y] = [0, 1].map((k) => a[k] + ((b[k] - a[k]) * d) / long);
      g.cylinder(f, x, y, 0.09, 0.09, z, 0.09, 0.09, z + 3.4, 6, iron, MAT_STEEL);
      g.dome(f, x, y, 0.24, 0.24, z + 3.4, 0.36, 2, 8, amber, MAT_EMISSIVE);
    }
  };
  for (const [a, b] of [[[74, 74.6], [99.3, 97.9]], [[99.3, 98.2], [78.9, 125.5]], [[78.6, 125.6], [27.4, 111.4]]] as [Point, Point][]) rail(a, b, 12);
  rail([154.2, 46.2], [113, 97.3], 15.6);
  rail([112.6, 97.2], [102.6, 87.2], 15.6);
  const deck = g.frame(...g.lngLatAt(f, 66, 94), axis - 50);
  for (let x = -15; x <= 9; x += 6)
    for (const y of [9.5, 16, 22.5]) {
      g.cylinder(deck, x, y, 0.62, 0.62, 12.98, 0.62, 0.62, 13.14, 10, stone);
      g.cylinder(deck, x, y, 0.09, 0.09, 12, 0.09, 0.09, 14.6, 6, iron, MAT_STEEL);
      g.cylinder(deck, x, y, 1.7, 1.7, 14.45, 0.12, 0.12, 15.1, 8, (x + Math.floor(y / 8)) % 2 ? [0.86, 0.36, 0.1] : [0.1, 0.1, 0.11]);
      for (const a of [0.4, 2.5, 4.6]) g.cylinder(deck, x + 1.15 * Math.cos(a), y + 1.15 * Math.sin(a), 0.22, 0.22, 12, 0.22, 0.22, 12.48, 6, iron);
    }
  g.box(deck, 11.5, 16, 1.5, 12, 12, 12.7, red, MAT_TERRACOTTA, [0.18, 0.42, 0.16], MAT_FOLIAGE);
}

function bleachers(g: GeoBuilder, f: LocalFrame) {
  g.prism(
    f,
    [
      [74, 74],
      [82.8, 70.9],
      [123.44, 21.6],
      [134, 20],
      [168, 18],
      [112, 99],
      [99, 86],
    ],
    0,
    3.63,
    brick,
    MAT_BRICK,
    zinc,
    MAT_STONE,
  );
  const rake = (a: Point, b: Point, c: Point, d: Point) => {
    g.panel(
      f,
      [...a, 4.96],
      [...b, 4.96],
      [...c, 15.7],
      [...d, 15.7],
      seats,
      MAT_SEATS,
    );
    g.panel(
      f,
      [...b, 4.96],
      [...c, 15.7],
      [...c, 3.6],
      [...b, 3.6],
      iron,
      MAT_STEEL,
    );
    g.panel(
      f,
      [...d, 15.7],
      [...a, 4.96],
      [...a, 3.6],
      [...d, 3.6],
      iron,
      MAT_STEEL,
    );
  };
  rake([82.6, 70.6], [123.14, 21.4], [142, 38], [102, 87]);
  g.prism(
    f,
    [
      [102, 87],
      [142, 38],
      [155, 46],
      [113, 98],
    ],
    0,
    15.6,
    brick,
    MAT_BRICK,
    stone,
    MAT_STONE,
  );
  g.prism(
    f,
    [
      [62.1, 64.6],
      [left, left + 0.4],
      [100, 98],
      [79, 126],
      [26.4, 111.44],
    ],
    0,
    12,
    red,
    MAT_BRICK,
    zinc,
    MAT_STONE,
  );
  // Low western edge of the garden leaves the batter's eye clear.
  g.prism(
    f,
    [
      [123.54, 21.4],
      [123.54, 0],
      [122.4, -41.1],
      [170, -36],
      [171, -10],
      [165, 27],
      [142.5, 38],
    ],
    0,
    4.08,
    brick,
    MAT_BRICK,
    zinc,
    MAT_STONE,
  );
  // Covered garden bar and stepped terrace beneath the scoreboard.
  g.box(f, 148, 1.24, 9.24, 38.1, 4.02, 8.81, glass, MAT_GLASS_MOD);
  g.box(f, 147.4, 1.24, 10.95, 40, 8.9, 9.4, iron, MAT_STEEL, zinc);
  for (let y = -17; y <= 19; y += 4) {
    g.box(f, 142.17, y, 0.24, 0.24, 4.08, 8.93, iron, MAT_STEEL);
    g.box(f, 142.3, y, 0.31, 3.64, 8.37, 8.53, amber, MAT_EMISSIVE);
  }
  for (const y of [-10, 12]) {
    for (const x of [132, 137]) {
      g.cylinder(f, x, y, 0.105, 0.105, 4.08, 0.105, 0.105, 7.76, 7, iron);
      g.cylinder(
        f,
        x,
        y,
        1.94,
        1.94,
        7.37,
        0.14,
        0.14,
        7.99,
        8,
        [0.88, 0.57, 0.25],
        MAT_EMISSIVE,
      );
    }
  }
  g.box(f, 127.28, 0, 6.9, 21.8, 3.7, 10.2, [0.065, 0.142, 0.119]);
  for (const y of [-15, -8, 0, 8, 15]) {
    for (const x of [134, 139]) {
      g.box(
        f,
        x,
        y,
        3,
        5,
        4,
        4.91,
        red,
        MAT_TERRACOTTA,
        [0.18, 0.42, 0.16],
        MAT_FOLIAGE,
      );
    }
  }
  // Behind the left-field foul pole a pair of lit kiosks face the deck.
  const plaza = g.frame(...g.lngLatAt(f, 66, 94), axis - 50);
  for (const x of [-9.7, 3.7]) {
    g.box(plaza, x, 0, 12, 9, 11.96, 15.93, glass, MAT_GLASS_MOD);
    g.box(plaza, x, 0, 12.85, 10.42, 16, 16.61, iron, MAT_STEEL, zinc);
    g.box(plaza, x, -5.15, 12.5, 0.25, 15.36, 15.65, amber, MAT_EMISSIVE);
    for (const side of [-1, 1])
      g.box(
        plaza,
        x + side * 5.97,
        -4.5,
        0.56,
        0.56,
        12,
        16.15,
        brick,
        MAT_TERRACOTTA,
      );
  }
  rake([123.7, -15], [123.7, -36], [145, -30], [145, -14]);
  terraces(g, f);
  slides(g, g.frame(...g.lngLatAt(f, 128, 68), axis - 50));
  scoreboard(g, f);
}

// The end of the lower bowl fans out above the first-base concourse.
// Keep the outside edge parallel to the arcade, with a narrow access aisle.
function corner(g: GeoBuilder, cove: LocalFrame) {
  const top: Vec3 = [2, -91.9, 17.35];
  const edge: Vec3 = [32.5, -91.9, 17.35];
  const front: Vec3 = [30.4, -73.2, 10.51];
  g.panel(cove, [27.4, -73.2, 10.51], front, edge, top, seats, MAT_SEATS);
  g.panel(
    cove,
    front,
    [30.4, -73.2, 10.3],
    [32.5, -91.9, 10.3],
    edge,
    iron,
    MAT_STEEL,
  );
  g.panel(
    cove,
    top,
    edge,
    [32.5, -91.9, 10.3],
    [2, -91.9, 10.3],
    brick,
    MAT_TERRACOTTA,
  );
  for (let i = 0; i < 6; i++) {
    const x = 4.75 + i * 5;
    g.box(cove, x, -92.26, 3.89, 0.34, 11.27, 15.56, glass, MAT_GLASS_MOD);
    g.box(cove, x, -92.41, 3.91, 0.54, 15.61, 15.85, stone);
    g.box(cove, x, -92.77, 3.62, 0.16, 15.24, 15.43, amber, MAT_EMISSIVE);
    g.box(
      cove,
      x - 2.43,
      -92.36,
      0.55,
      1.31,
      10.24,
      17.52,
      red,
      MAT_TERRACOTTA,
    );
  }
  g.box(cove, 17.29, -91.97, 31.2, 0.97, 17.6, 18, iron, MAT_STEEL);
  g.box(cove, 17.3, -92.35, 31.6, 0.38, 18.8, 18.92, zinc);
  for (let x = 2.3; x <= 32.4; x += 2.5)
    g.box(cove, x, -92.34, 0.11, 0.13, 18, 18.8, iron);
}

// The two gated plazas bookend the channel walk. Keep their paths
// between the clock towers, ticket windows and the promenade clear.
function gates(g: GeoBuilder, cove: LocalFrame) {
  const clay: RGB = [0.55, 0.37, 0.29];
  for (const [x, direction] of [
    [-44, 1],
    [127, -1],
  ]) {
    const center = x + direction * 12.5;
    g.box(
      cove,
      center,
      -85.8,
      23.32,
      15.76,
      -1.4,
      1.49,
      brick,
      MAT_TERRACOTTA,
      clay,
      MAT_PORTWALK,
    );
    for (let i = 0; i < 5; i++) {
      const pier = x + direction * (3.6 + 4.8 * i);
      g.box(cove, pier, -89.7, 0.92, 0.91, 1.27, 6.72, red, MAT_TERRACOTTA);
      g.box(cove, pier, -89.7, 1.17, 1.17, 6.83, 7.18, stone);
      if (i === 4) continue;
      const mid = pier + direction * 2.4;
      g.box(cove, mid, -89.7, 3.44, 0.34, 5.72, 6.64, iron, MAT_STEEL);
      g.box(cove, mid, -90.13, 3.34, 0.22, 5.44, 5.64, amber, MAT_EMISSIVE);
      for (const side of [-1, 1])
        g.box(cove, mid + side * 1.36, -89.7, 0.18, 0.28, 1.29, 5.71, iron);
    }
    for (let i = 0; i < 3; i++) {
      const tx = x + direction * (5.5 + 6.3 * i);
      g.box(cove, tx, -82.8, 4.8, 2.2, 1.27, 1.85, red, MAT_TERRACOTTA, iron);
    }
  }
  // Climb from Lefty O'Doul Plaza along the Third Street frontage.
  const plaza: Point[] = [
    [-97, -48],
    [-65, -20],
    [-36, -76],
    [-44, -77.9],
    [-64, -94],
  ];
  g.prism(cove, plaza, -1.62, 1.06, red, MAT_TERRACOTTA, clay, MAT_PORTWALK);
  for (let i = 0; i < 7; i++) {
    const x = -91 + 4.5 * i,
      y = -49 - 6.1 * i;
    g.cylinder(
      cove,
      x,
      y,
      1.54,
      1.54,
      1.08,
      1.54,
      1.54,
      1.61,
      12,
      stone,
      MAT_STONE,
      iron,
    );
  }
  const shop = g.frame(...g.lngLatAt(cove, -70, -50), axis + 20.6 - 63);
  g.box(shop, 0, 0, 39.64, 10, 1.05, 6.38, glass, MAT_GLASS_MOD);
  g.box(shop, 0, 0, 40.4, 11.81, 6.45, 7.38, brick, MAT_TERRACOTTA, zinc);
  for (let x = -19; x <= 19; x += 4.75) {
    g.box(shop, x, -5.04, 0.84, 1.12, 1.07, 7.64, red, MAT_TERRACOTTA, stone);
    if (x < 19)
      g.box(
        shop,
        x + 2.375,
        -5.59,
        3.31,
        0.43,
        5.91,
        6.17,
        amber,
        MAT_EMISSIVE,
      );
  }
}

function build(g: GeoBuilder) {
  // Home plate and the direction to second base traced on USGS imagery.
  const f = g.frame(-122.389915, 37.778358, axis);
  field(g, f);
  lineup(g, f);
  stands(g, f);
  bleachers(g, f);
  arcade(g, f);
  floodlights(g, f);
  clockTower(g, f, -79, 12, 46.7, true);
  clockTower(g, f, 21, 116, 46.7, true);
}

export const ballpark: [string, (g: GeoBuilder) => void][] = [
  ["Oracle Park", build],
];
