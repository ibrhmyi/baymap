import type { GeoBuilder, RGB, Vec3 } from "./landmarks3d";
import {
  MAT_FOLIAGE,
  MAT_STONE,
  MAT_CUPOLA,
  MAT_WASH,
  MAT_WATER,
  MAT_EMISSIVE,
} from "./materials";
import type { Point } from "./catalog";

// National Register 04000659, section 7. The eight piers form the
// corners of an open octagon. Each carries a pair of rose columns
// outside and a single column from the floor inside the rotunda.
const sandstone: RGB = [0.73, 0.52, 0.36];
const ivory: RGB = [0.98, 0.81, 0.6];
const umber: RGB = [0.43, 0.27, 0.17];
const rose: RGB = [0.74, 0.34, 0.27];
const gilt: RGB = [1, 0.68, 0.32];
const grid = 9.1;
type Frame = ReturnType<GeoBuilder["frame"]>;

function column(
  g: GeoBuilder,
  f: Frame,
  x: number,
  y: number,
  z: number,
  top: number,
  r: number,
  stone: RGB,
) {
  function ring(
    base: number,
    height: number,
    bottom: number,
    upper: number,
    color: RGB,
  ) {
    g.cylinder(
      f,
      x,
      y,
      r * bottom,
      r * bottom,
      base,
      r * upper,
      r * upper,
      base + height,
      10,
      color,
      MAT_WASH,
    );
  }
  ring(z, 0.6 * r, 1.3, 1.28, ivory);
  ring(z + 0.6 * r, top - z - 2.5 * r, 1, 0.82, stone);
  ring(top - 1.9 * r, 0.32 * r, 1, 1.03, umber);
  ring(top - 1.58 * r, 1.14 * r, 0.92, 1.4, ivory);
  // Acanthus leaves flare out into the four volutes of the capital.
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    const petal = (a: number, d: number, h: number): Vec3 => [
      x + Math.cos(a) * d * r,
      y + Math.sin(a) * d * r,
      top - h * r,
    ];
    g.panel(
      f,
      petal(angle, 1.12, 1.62),
      petal(angle + 0.31, 1.37, 1.07),
      petal(angle, 1.61, 0.66),
      petal(angle - 0.31, 1.37, 1.07),
      i % 2 ? ivory : sandstone,
      MAT_WASH,
    );
  }
  g.box(f, x, y, 2.85 * r, 2.85 * r, top - 0.44 * r, top, ivory);
}

function urn(g: GeoBuilder, f: Frame, x: number, y: number, z: number) {
  g.cylinder(f, x, y, 0.6, 0.6, z, 0.36, 0.36, z + 0.64, 8, sandstone);
  g.cylinder(f, x, y, 0.36, 0.36, z + 0.64, 0.89, 0.89, z + 1.6, 10, ivory);
  g.cylinder(f, x, y, 0.89, 0.89, z + 1.6, 0.66, 0.66, z + 2.44, 10, ivory);
  g.cylinder(f, x, y, 0.72, 0.72, z + 2.44, 0.2, 0.2, z + 2.97, 10, sandstone);
}

// Construct the arch in the vertical plane of a side of the octagon,
// with a recessed vault and a projecting band around the opening.
function arch(g: GeoBuilder, f: Frame) {
  const spring = 21.5;
  const width = 5.45;
  const front = 18.4,
    back = 13.75;
  function curve(x: number, i: number, r = width): Vec3 {
    const a = (i * Math.PI) / 18;
    return [x, r * Math.cos(a), spring + r * Math.sin(a)];
  }
  for (let i = 0; i < 18; i++) {
    const a = curve(front, i),
      b = curve(front, i + 1);
    const c = curve(back, i + 1),
      d = curve(back, i);
    g.panel(f, b, a, [front, a[1], 29], [front, b[1], 29], sandstone, MAT_WASH);
    g.panel(f, d, c, [back, c[1], 29], [back, d[1], 29], umber, MAT_STONE);
    g.panel(f, a, b, c, d, [0.76, 0.44, 0.16], MAT_WASH);
    const x = front + 0.32;
    g.panel(
      f,
      curve(x, i),
      curve(x, i, width + 0.61),
      curve(x, i + 1, width + 0.61),
      curve(x, i + 1),
      i % 2 ? ivory : [0.9, 0.71, 0.49],
      MAT_STONE,
    );
    g.panel(f, a, curve(x, i), curve(x, i + 1), b, umber, MAT_STONE);
  }
  for (const side of [-1, 1]) {
    // Clip the two ledges at the bisector shared with the next bay.
    function ledge(
      r: number,
      y: number,
      depth: number,
      z: number,
      top: number,
      color: RGB,
    ) {
      const polygon: Point[] = [
        [14.3, side * y],
        [r, side * y],
        [r, side * depth],
        [depth / Math.tan(Math.PI / 8) + 0.36, side * depth],
        [14.3, side * 5.79],
      ];
      g.prism(f, polygon, z, top, color, MAT_STONE, ivory, MAT_STONE);
    }
    ledge(18.78, 5.12, 7.12, 20.5, spring, ivory);
    ledge(18.66, 5.64, 6.98, 19.8, 20.5, sandstone);
  }
  g.frustum(f, 18.92, 0, 0.83, 0.76, 26.66, 1.1, 1.44, 28.84, ivory);
}

// Recessed frieze framed by the projecting piers. The pairs of
// garlands sit on the eight flat faces, following the same arch axes.
function frieze(g: GeoBuilder, f: Frame) {
  const relief: RGB = [0.83, 0.63, 0.45];
  g.box(f, 18.54, 0, 0.59, 8.43, 31.83, 36.37, umber, MAT_WASH);
  g.box(f, 18.53, 0, 1.06, 7.97, 32.12, 36.06, sandstone, MAT_WASH);
  for (const s of [-1, 1]) {
    const edge = (i: number, h: number): Vec3 => {
      const t = i / 10;
      return [
        19.24,
        s * (0.21 + 3.53 * t),
        35.68 - 2.13 * Math.sin(Math.PI * t) + h,
      ];
    };
    for (let j = 0; j < 10; j++)
      g.panel(
        f,
        edge(j, 0),
        edge(j + 1, 0),
        edge(j + 1, -0.64),
        edge(j, -0.64),
        j % 2 ? relief : ivory,
        MAT_WASH,
      );
    for (const y of [1.98, 3.64]) {
      g.frustum(f, 19.23, s * y, 0.68, 0.82, 34.13, 0.77, 0.42, 35.54, relief);
      g.dome(f, 19.23, s * y, 0.44, 0.36, 35.54, 0.44, 2, 6, ivory, MAT_WASH);
    }
    g.box(f, 19.44, s * 3.78, 0.42, 0.28, 28.87, 30.12, ivory, MAT_WASH);
  }
  for (let i = -6; i <= 6; i++)
    g.box(f, 19.42, i * 0.62, 0.46, 0.31, 30.29, 30.73, ivory, MAT_WASH);
}

function rotunda(g: GeoBuilder, center: Frame) {
  function drum(r: number, z: number, top: number, color: RGB, segments = 48) {
    g.cylinder(center, 0, 0, r, r, z, r, r, top, segments, color);
  }
  drum(26.5, 0.81, 1.55, sandstone);
  drum(25.9, 1.55, 1.85, ivory);
  // A pale apron surrounds the lit stone paving inside the rotunda.
  g.cylinder(
    center,
    0,
    0,
    25.25,
    25.25,
    1.85,
    25.25,
    25.25,
    2.15,
    64,
    sandstone,
    MAT_STONE,
    [0.57, 0.43, 0.32],
    MAT_WASH,
  );
  for (let i = 0; i < 8; i++) {
    const angle = grid + 45 * i;
    const face = g.frame(center.lng, center.lat, angle);
    arch(g, face);
    frieze(g, face);
    const pier = g.frame(center.lng, center.lat, angle + 22.5);
    // The pier widens where the two adjacent spandrels meet.
    g.box(pier, 17.68, 0, 3.28, 4.23, 21.5, 28.01, sandstone, MAT_WASH);
    // Intersect a strip of constant clear width with each diagonal.
    const side = (depth: number) =>
      depth * Math.tan(Math.PI / 8) - 5.45 / Math.cos(Math.PI / 8);
    const outside = 18.4 / Math.cos(Math.PI / 8);
    const corner: Point[] = [[outside, 0]];
    for (const s of [1, -1]) {
      const points: Point[] = [
        [19.23, s * side(19.23)],
        [14.4, s * side(14.4)],
      ];
      corner.push(...(s === 1 ? points : points.reverse()));
    }
    g.prism(
      pier,
      corner,
      2.15,
      29.4,
      sandstone,
      MAT_WASH,
      sandstone,
      MAT_STONE,
    );
    g.box(pier, 20, 0, 8.2, 7.44, 2.15, 7.27, sandstone, MAT_WASH);
    g.box(pier, 20, 0, 8.68, 7.89, 2.15, 2.72, ivory);
    g.box(pier, 24.12, 0, 0.86, 5.8, 3.07, 6.62, umber, MAT_WASH);
    g.box(pier, 24.58, 0, 0.39, 5.18, 3.31, 6.37, sandstone, MAT_WASH);
    g.box(pier, 20, 0, 8.85, 7.96, 7.27, 7.93, ivory);
    g.box(pier, 20, 0, 5.6, 6.75, 7.93, 9.1, sandstone);
    column(g, pier, 13.51, 0, 2.15, 21.3, 1.08, ivory);
    for (const s of [-1, 1]) {
      column(g, pier, 20.45, s * 1.73, 9.1, 28.22, 1.08, rose);
      urn(g, pier, 23.04, s * 2.63, 7.93);
    }
    g.box(pier, 19.7, 0, 4.52, 7.14, 28.22, 30.33, sandstone, MAT_WASH);
    g.box(pier, 19.7, 0, 5.08, 7.54, 28.53, 28.81, ivory, MAT_WASH);
    g.box(pier, 19.66, 0, 5.4, 8.04, 30.33, 30.92, ivory);
    g.box(pier, 19.61, 0, 4.47, 7.36, 30.92, 37.19, sandstone, MAT_WASH);
    g.box(pier, 21.88, 0, 0.69, 4.28, 31.82, 36.51, umber, MAT_WASH);
    g.box(pier, 22.22, 0, 0.39, 3.73, 32.21, 36.13, sandstone, MAT_WASH);
    g.box(pier, 19.61, 0, 5, 7.87, 37.19, 37.79, ivory);
    for (const s of [-1, 1]) {
      g.frustum(
        pier,
        22.06,
        s * 2.68,
        1.2,
        1.33,
        31.1,
        0.89,
        1.12,
        36.16,
        ivory,
      );
      g.dome(pier, 22.06, s * 2.68, 0.55, 0.51, 36.16, 0.74, 3, 7, ivory);
    }
    urn(g, pier, 20.9, 0, 37.79);
  }
  // A hollow drum leaves the warm underside of the cupola visible.
  const drumFrame = g.frame(center.lng, center.lat, grid + 22.5);
  function course(r: number, z: number, top: number, color: RGB) {
    g.arcBand(
      drumFrame,
      0,
      0,
      14.68,
      r,
      0,
      Math.PI * 2,
      z,
      top,
      8,
      color,
      MAT_WASH,
      ivory,
    );
  }
  course(20.62, 28.32, 29.04, ivory);
  course(20, 29.04, 30.64, umber);
  course(21, 30.64, 31.36, ivory);
  course(19.98, 31.36, 36.85, sandstone);
  course(20.61, 36.85, 37.53, ivory);
  drum(19.1, 37.53, 38.61, sandstone);
  drum(18.77, 38.61, 39.15, ivory);
  g.dome(
    center,
    0,
    0,
    18.5,
    18.5,
    39.15,
    8.58,
    12,
    64,
    [0.94, 0.88, 0.78],
    MAT_CUPOLA,
  );
  // Inset panels on the soffit of the eight vaults.
  for (let j = 0; j < 5; j++) {
    const z = (r: number) => 38.1 - 0.042 * r * r;
    const point = (r: number, i: number): Vec3 => [
      r * Math.cos((i * Math.PI) / 16),
      r * Math.sin((i * Math.PI) / 16),
      z(r),
    ];
    const r = 3 * j;
    for (let i = 0; i < 32; i++) {
      const a = point(r, i),
        b = point(r, i + 1),
        c = point(r + 3, i + 1),
        d = point(r + 3, i);
      g.panel(center, a, b, c, d, umber, MAT_STONE);
      const inset = (u: Vec3, v: Vec3): Vec3 => [
        0.89 * u[0] + 0.11 * v[0],
        0.89 * u[1] + 0.11 * v[1],
        0.89 * u[2] + 0.11 * v[2] - 0.35,
      ];
      g.panel(
        center,
        inset(a, d),
        inset(b, c),
        inset(c, b),
        inset(d, a),
        gilt,
        MAT_EMISSIVE,
      );
    }
  }
}

// Both wings terminate short of the rotunda. Redwood groves line
// the promenade between the colonnades and the exhibition hall.
function wings(g: GeoBuilder, f: Frame) {
  const cx = 55;
  const hall = 2.02;
  g.arcBand(
    f,
    cx,
    0,
    114,
    155,
    hall,
    2 * Math.PI - hall,
    -2,
    15.2,
    42,
    [0.46, 0.42, 0.36],
    MAT_STONE,
    [0.3, 0.28, 0.25],
  );
  g.arcBand(
    f,
    cx,
    0,
    113.38,
    114.47,
    hall + 0.005,
    2 * Math.PI - hall - 0.005,
    13.4,
    14.6,
    42,
    sandstone,
    MAT_WASH,
  );
  for (const radius of [114.5, 154.4])
    g.arcBand(
      f,
      cx,
      0,
      radius - 0.42,
      radius + 0.42,
      hall,
      2 * Math.PI - hall,
      15.2,
      15.87,
      42,
      umber,
      MAT_STONE,
      sandstone,
    );
  for (let i = -12; i <= 12; i++) {
    const a = i * 0.087;
    const at = g.lngLatAt(f, cx - 114 * Math.cos(a), 114 * Math.sin(a));
    const bay = g.frame(...at, grid - (a * 180) / Math.PI);
    g.box(bay, 0.47, 0, 1.16, 0.72, 0.1, 13.4, sandstone);
    // The service side follows a larger radius than the promenade.
    // Vertical piers separate recessed panels and high clerestory lights.
    g.box(bay, -41.24, 0, 0.93, 1.09, -0.6, 14.86, sandstone);
    g.box(bay, -41.58, 0, 1.12, 1.43, 12.46, 13.29, ivory);
    for (const side of [-1, 1]) {
      const center = side * 3.52;
      g.box(bay, -41.04, center, 0.55, 5.12, 8.75, 12.32, umber);
      for (let pane = -2; pane <= 2; pane++) {
        const y = center + pane * 0.97;
        const glass: RGB =
          (i + side) % 4 ? [0.19, 0.26, 0.31] : [0.57, 0.39, 0.23];
        g.panel(
          bay,
          [-41.52, y + 0.39, 9.12],
          [-41.52, y - 0.39, 9.12],
          [-41.52, y - 0.39, 11.93],
          [-41.52, y + 0.39, 11.93],
          glass,
          MAT_EMISSIVE,
        );
      }
    }
    g.box(bay, -20, 0, 36, 0.25, 15.2, 15.5, [0.39, 0.36, 0.33]);
    if (Math.abs(i) % 3 === 2)
      g.box(bay, -12, -3, 7, 4, 15.2, 16.28, [0.44, 0.45, 0.42]);
    // Glazed bays and projecting door hoods on the garden elevation.
    for (const offset of [-2.5, 2.5]) {
      const entry = Math.abs(i) % 6 === 0;
      g.box(
        bay,
        0.18,
        offset,
        0.43,
        3.85,
        entry ? 0.68 : 4.65,
        11.87,
        [0.15, 0.2, 0.22],
      );
      for (let row = 0; row < (entry ? 3 : 2); row++) {
        const z = 8.46 - 3.62 * row;
        for (const sash of [-1, 0, 1]) {
          const warm = entry || (i + row) % 5 === 1;
          const y = offset + 1.19 * sash;
          g.panel(
            bay,
            [0.62, y - 0.51, z],
            [0.62, y + 0.51, z],
            [0.62, y + 0.51, z + 3.12],
            [0.62, y - 0.51, z + 3.12],
            warm ? [0.68, 0.47, 0.26] : [0.18, 0.27, 0.35],
            MAT_EMISSIVE,
          );
        }
      }
      if (entry) g.box(bay, 1.76, offset, 3.19, 3.44, 4.39, 4.72, umber);
    }
  }
  for (const side of [-1, 1]) {
    const start = 0.34,
      end = 1.13;
    const a = Math.PI + side * start,
      b = Math.PI + side * end;
    const lo = Math.min(a, b),
      hi = Math.max(a, b);
    function band(width: number, z: number, top: number, color: RGB) {
      g.arcBand(
        f,
        cx,
        0,
        95 - width,
        95 + width,
        lo,
        hi,
        z,
        top,
        18,
        color,
        MAT_WASH,
      );
    }
    g.arcBand(
      f,
      cx,
      0,
      90,
      100,
      lo,
      hi,
      0.64,
      1.7,
      18,
      sandstone,
      MAT_STONE,
      [0.6, 0.46, 0.34],
      MAT_WASH,
    );
    band(2.8, 14.78, 15.3, ivory);
    band(2.48, 15.3, 16.94, sandstone);
    band(3.14, 16.94, 17.25, ivory);

    for (let j = 0; j <= 12; j++) {
      const t = a + ((b - a) * j) / 12;
      const at = g.lngLatAt(f, cx + 95 * Math.cos(t), 95 * Math.sin(t));
      const pier = g.frame(...at, grid + (t * 180) / Math.PI);
      if (j % 4 !== 0) {
        column(g, pier, 0, 0, 1.7, 14.78, 0.81, ivory);
        continue;
      }
      g.box(pier, 0, 0, 3.43, 3.43, 1.7, 17.72, sandstone);
      for (const x of [-2.14, 2.14]) {
        for (const y of [-2.14, 2.14]) {
          column(g, pier, x, y, 1.7, 17.93, 0.91, ivory);
          g.frustum(
            pier,
            x * 1.36,
            y * 1.36,
            1.21,
            1.21,
            18.51,
            0.7,
            0.7,
            21.76,
            ivory,
          );
          g.dome(
            pier,
            x * 1.36,
            y * 1.36,
            0.46,
            0.46,
            21.73,
            0.75,
            3,
            6,
            sandstone,
          );
        }
      }
      g.box(pier, 0, 0, 7.2, 7.2, 17.93, 18.51, ivory);
      g.box(pier, 0, 0, 6.4, 6.4, 18.51, 21.15, sandstone);
      g.box(pier, 0, 0, 6.87, 6.87, 21.15, 21.57, ivory);
    }
  }
}

// Traced in metres from the rotunda on the USGS orthoimage.
const outline: Point[] = [
  [35, 106],
  [40, 118],
  [54, 124],
  [71, 117],
  [85, 99],
  [86, 83],
  [97, 74],
  [100, 53],
  [94, 40],
  [102, 23],
  [103, 2],
  [92, -12],
  [101, -36],
  [99, -56],
  [94, -73],
  [101, -92],
  [88, -110],
  [65, -114],
  [39, -106],
  [32, -85],
  [26, -68],
  [9, -68],
  [-8, -59],
  [-20, -47],
  [-23, -35],
  [-14, -28],
  [4, -30],
  [18, -31],
  [29, -24],
  [35, -8],
  [34, 6],
  [25, 29],
  [9, 37],
  [-17, 39],
  [-23, 45],
  [-18, 55],
  [-8, 63],
  [10, 72],
  [26, 75],
  [31, 91],
];

// Round each bend with a quadratic curve between consecutive edge
// midpoints. Share the same vertices across the water, coping and lawn.
function lagoon(g: GeoBuilder, f: Frame) {
  const bank: Point[] = [];
  const garden: Point[] = [];
  const coping: Point[] = [];
  for (let i = 0; i < outline.length; i++) {
    const a = outline[(i + outline.length - 1) % outline.length];
    const b = outline[i];
    const c = outline[(i + 1) % outline.length];
    for (let step = 0; step < 4; step++) {
      const t = step / 4;
      const coordinate = (axis: number) =>
        b[axis] +
        0.5 *
          ((1 - t) ** 2 * (a[axis] - b[axis]) + t ** 2 * (c[axis] - b[axis]));
      const tangent = (axis: number) =>
        (1 - t) * (b[axis] - a[axis]) + t * (c[axis] - b[axis]);
      const dx = tangent(0),
        dy = tangent(1);
      const length = Math.hypot(dx, dy);
      const x = coordinate(0),
        y = coordinate(1);
      const outside = (d: number): Point => [
        x - (d * dy) / length,
        y + (d * dx) / length,
      ];
      bank.push([x, y]);
      coping.push(outside(0.65));
      garden.push(outside(2.7));
    }
  }

  g.flatPoly(f, bank, 1.01, [0.045, 0.17, 0.19], MAT_WATER);
  for (let i = 0; i < bank.length; i++) {
    const j = (i + 1) % bank.length;
    g.panel(
      f,
      [...bank[i], 0.54],
      [...bank[j], 0.54],
      [...bank[j], 1.27],
      [...bank[i], 1.27],
      umber,
      MAT_STONE,
    );
    g.flatPoly(
      f,
      [bank[i], bank[j], coping[j], coping[i]],
      1.27,
      [0.64, 0.58, 0.46],
    );
    g.flatPoly(
      f,
      [coping[i], coping[j], garden[j], garden[i]],
      1.13,
      [0.51, 0.47, 0.38],
    );
  }
}

export function buildPalaceOfFineArts(g: GeoBuilder) {
  const f = g.frame(-122.448302, 37.802921, grid);
  const plot: Point[] = [
    [-100, -38],
    [-83, -89],
    [-28, -145],
    [116, -136],
    [119, 134],
    [-27, 145],
    [-76, 101],
    [-100, 44],
  ];
  g.prism(
    f,
    plot,
    -3,
    0.63,
    [0.16, 0.16, 0.14],
    MAT_STONE,
    [0.14, 0.29, 0.18],
    MAT_FOLIAGE,
  );
  lagoon(g, f);
  // Aggregate stone promenade from the steps to the exhibition hall.
  g.box(f, -38.9, 0, 44.3, 31.5, 0.64, 1.33, sandstone);
  g.box(f, -38.8, 0, 24.1, 28.6, 1.33, 1.59, [0.62, 0.49, 0.36]);
  wings(g, f);
  rotunda(g, f);
}
