import type { Point } from "./catalog";
import type { GeoBuilder, LocalFrame, RGB } from "./landmarks3d";
import {
  MAT_BAY_WINDOW,
  MAT_BRICK,
  MAT_EMISSIVE,
  MAT_FOLIAGE,
  MAT_STONE,
  MAT_VICTORIAN,
} from "./materials";

// DataSF building centres, uphill to downhill. Sample terrain separately
// at each house to follow the four-metre fall along Steiner Street.
type Cottage = {
  center: Point;
  paint: RGB;
  accent: RGB;
  roof: RGB;
  attic: "lattice" | "rosettes" | "brackets" | "tower";
};

const row: Cottage[] = [
  {
    center: [-122.432661, 37.776068],
    paint: [0.76, 0.77, 0.68],
    accent: [0.46, 0.18, 0.14],
    roof: [0.37, 0.3, 0.28],
    attic: "lattice",
  },
  {
    center: [-122.432684, 37.776128],
    paint: [0.96, 0.83, 0.56],
    accent: [0.57, 0.32, 0.18],
    roof: [0.39, 0.29, 0.25],
    attic: "brackets",
  },
  {
    center: [-122.432704, 37.776192],
    paint: [0.89, 0.58, 0.57],
    accent: [0.55, 0.24, 0.26],
    roof: [0.31, 0.27, 0.3],
    attic: "rosettes",
  },
  {
    center: [-122.432717, 37.776255],
    paint: [0.58, 0.75, 0.91],
    accent: [0.21, 0.37, 0.5],
    roof: [0.33, 0.33, 0.36],
    attic: "lattice",
  },
  {
    center: [-122.43273, 37.776318],
    paint: [0.92, 0.84, 0.64],
    accent: [0.43, 0.3, 0.21],
    roof: [0.45, 0.32, 0.27],
    attic: "rosettes",
  },
  {
    center: [-122.432752, 37.776382],
    paint: [0.57, 0.8, 0.74],
    accent: [0.18, 0.38, 0.33],
    roof: [0.25, 0.29, 0.32],
    attic: "brackets",
  },
  {
    center: [-122.432774, 37.776446],
    paint: [0.8, 0.55, 0.42],
    accent: [0.42, 0.22, 0.19],
    roof: [0.28, 0.24, 0.24],
    attic: "tower",
  },
];

const ivory: RGB = [0.99, 0.95, 0.86];
const gold: RGB = [0.97, 0.68, 0.32];
const stone: RGB = [0.54, 0.5, 0.45];
const slate: RGB = [0.18, 0.25, 0.3];
const floor = 2.48;
const eaves = 10.1;

export const paintedLadies: [string, (g: GeoBuilder) => void][] = row.map((house) => [
  "Painted Ladies",
  (g) => buildHouse(g, house),
]);

// The geometry of the projecting bays and the paired attic sashes follows
// SF Planning's Alamo Square Historic Walking Tour, stop 2.
function windowBay(g: GeoBuilder, f: LocalFrame, a: Point, b: Point, paint: RGB) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1];
  const width = Math.hypot(dx, dy);
  const midpoint = g.lngLatAt(f, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
  const angle = Math.atan2(dy, dx) + Math.atan2(f.sin, f.cos);
  const wall = g.frame(...midpoint, (angle * 180) / Math.PI);
  for (const sill of [2.89, 6.59]) {
    const side = width / 2 - 0.135;
    const head = sill + 2.62;
    g.panel(
      wall,
      [-side, -0.19, sill],
      [side, -0.19, sill],
      [side, -0.19, head],
      [-side, -0.19, head],
      paint,
      MAT_BAY_WINDOW,
    );
    for (const x of [-side - 0.065, side + 0.065]) {
      const strip = (z: number, top: number, color: RGB) =>
        g.panel(
          wall,
          [x - 0.056, -0.36, z],
          [x + 0.056, -0.36, z],
          [x + 0.056, -0.36, top],
          [x - 0.056, -0.36, top],
          color,
          MAT_STONE,
        );
      strip(sill, head - 0.18, ivory);
      strip(head - 0.18, head, gold);
    }
    for (const z of [sill - 0.13, head])
      g.panel(
        wall,
        [-width / 2, -0.36, z],
        [width / 2, -0.36, z],
        [width / 2, -0.36, z + 0.13],
        [-width / 2, -0.36, z + 0.13],
        ivory,
        MAT_STONE,
      );
  }
}

// Applied trim and inset panels face the park (local west).
function face(
  g: GeoBuilder,
  f: LocalFrame,
  x: number,
  y: number,
  width: number,
  bottom: number,
  top: number,
  color: RGB,
  material = MAT_STONE,
) {
  const a = y + width / 2,
    b = y - width / 2;
  g.panel(f, [x, a, bottom], [x, b, bottom], [x, b, top], [x, a, top], color, material);
}

function stoop(g: GeoBuilder, f: LocalFrame, h: Cottage, y: number) {
  const dark = h.accent;
  g.box(f, -7.62, y, 1.76, 1.86, -0.72, floor, stone, MAT_STONE, ivory);
  for (let i = 0; i < 11; i++) {
    const z = 0.28 + 0.2 * i;
    const x = -12.02 + 0.32 * i;
    face(g, f, x, y, 1.75, z - 0.2, z, stone);
    g.flatPoly(
      f,
      [
        [x, y - 0.875],
        [x + 0.32, y - 0.875],
        [x + 0.32, y + 0.875],
        [x, y + 0.875],
      ],
      z,
      ivory,
    );
  }
  for (const side of [-1, 1]) {
    const rail = y + side * 0.82;
    for (let i = 0; i < 11; i++) {
      const z = 0.28 + 0.2 * i;
      g.box(f, -11.9 + 0.32 * i, rail, 0.082, 0.082, z - 0.16, z + 0.88, ivory);
    }
    g.strutLngLat(
      [...g.lngLatAt(f, -11.98, rail), 1.13],
      [...g.lngLatAt(f, -8.5, rail), 3.31],
      0.112,
      dark,
    );
    g.box(f, -12, rail, 0.23, 0.23, -0.43, 1.27, dark);
    g.dome(f, -12, rail, 0.17, 0.17, 1.27, 0.25, 3, 7, ivory);
    for (const z of [floor, 6.18]) {
      g.cylinder(f, -8.29, rail, 0.13, 0.13, z, 0.098, 0.098, z + 3.26, 8, ivory);
      g.box(f, -8.29, rail, 0.34, 0.34, z, z + 0.32, dark);
      g.box(f, -8.29, rail, 0.32, 0.32, z + 3.07, z + 3.38, ivory);
      g.box(f, -8.29, rail, 0.28, 0.28, z + 2.97, z + 3.05, gold);
    }
  }
  // Paneled door, transom and a recessed upper sash behind the balcony.
  face(g, f, -6.81, y, 1.5, floor, 5.45, dark);
  face(g, f, -7.02, y, 1.18, 4.88, 5.29, [0.97, 0.77, 0.47], MAT_EMISSIVE);
  for (const dy of [-0.28, 0.28]) {
    face(g, f, -7.02, y + dy, 0.43, 3.38, 4.64, slate);
    face(g, f, -7.02, y + dy, 0.43, 2.73, 3.17, h.paint);
  }
  g.box(f, -7.48, y, 2.57, 1.83, 5.85, 6.18, ivory, MAT_STONE, dark);
  for (let i = -5; i <= 5; i++) {
    g.box(f, -8.54, y + 0.18 * i, 0.09, 0.085, 6.18, 6.84, ivory);
  }
  g.box(f, -8.54, y, 0.23, 2.15, 6.84, 6.98, ivory);
  for (let i = -6; i <= 6; i++) {
    const t = i / 6;
    const z = 5.7 - 0.68 * (1 - Math.sqrt(1 - t * t));
    face(g, f, -8.39, y + 0.14 * i, 0.14, z, 5.86, ivory);
  }
  face(g, f, -6.81, y, 1.51, 6.47, 9.29, ivory);
  face(g, f, -7.02, y, 1.21, 6.68, 9.12, slate);
  g.box(f, -7.78, y, 1.71, 1.88, 9.54, 9.72, ivory);
  if (h.attic === "tower") {
    g.frustum(f, -7.51, y, 2.68, 2.19, 9.72, 0.56, 0.23, 10.97, h.roof, MAT_VICTORIAN);
    face(g, f, -8.9, y, 2.18, 9.56, 9.81, dark);
  }
  // Lanterns hang from the inside of each porch, behind the fretwork.
  g.cylinder(f, -7.59, y, 0.035, 0.035, 5.34, 0.035, 0.035, 5.85, 6, dark);
  g.cylinder(f, -7.59, y, 0.15, 0.15, 4.98, 0.18, 0.18, 5.34, 6, [1, 0.78, 0.44], MAT_EMISSIVE);
}

function gable(g: GeoBuilder, f: LocalFrame, h: Cottage) {
  const peak = eaves + 4.08;
  g.gableRoof(
    f,
    -0.56,
    0,
    16.32,
    6.53,
    eaves,
    4.08,
    h.roof,
    h.paint,
    MAT_VICTORIAN,
    true,
    MAT_VICTORIAN,
  );
  g.box(f, -7.55, 0, 2.87, 6.58, 9.73, eaves, ivory, MAT_STONE, h.accent);
  face(g, f, -9.01, 0, 6.52, eaves, eaves + 0.13, h.accent);
  for (let i = -11; i <= 11; i++) {
    g.box(f, -8.86, 0.278 * i, 0.28, 0.114, 9.49, 9.73, ivory);
  }
  // Separate bargeboards, finials and gilded roundels on the raking trim.
  for (const side of [-1, 1]) {
    for (const inset of [0, 0.32]) {
      const edge = side * (3.26 - inset);
      const z = peak - 1.25 * inset;
      const height = inset ? 0.108 : 0.245;
      g.panel(
        f,
        [-8.94, edge, eaves],
        [-8.94, 0, z],
        [-8.94, 0, z + height],
        [-8.94, edge, eaves + height],
        inset ? h.accent : ivory,
        MAT_STONE,
      );
    }
    if (h.attic === "lattice") {
      for (let i = 0; i < 6; i++) {
        for (let j = 0; j < 6 - i; j++) {
          g.box(
            f,
            -8.92,
            side * (1.07 + 0.265 * i),
            0.17,
            0.193,
            10.39 + 0.32 * j,
            10.61 + 0.32 * j,
            h.accent,
          );
        }
      }
    } else {
      face(g, f, -9.04, side * 1.57, 1.04, 10.41, 10.54, h.accent);
      face(g, f, -9.04, side * 1.1, 0.106, 10.54, 11.74, h.accent);
      g.panel(
        f,
        [-9.04, side * 2.08, 10.54],
        [-9.04, side * 1.95, 10.54],
        [-9.04, side * 1.15, 11.6],
        [-9.04, side * 1.15, 11.74],
        h.accent,
        MAT_STONE,
      );
      if (h.attic === "rosettes") {
        for (let i = 1; i < 11; i++) {
          g.dome(f, -9.02, side * (3.08 - 0.28 * i), 0.093, 0.093, 10.04 + 0.35 * i, 0.15, 2, 5, gold);
        }
      }
    }
  }
  face(g, f, -8.91, 0, 1.85, 10.35, 12.67, ivory);
  face(g, f, -9.1, 0, 2.06, 10.27, 10.47, ivory);
  face(g, f, -9.1, 0, 2.05, 12.57, 12.71, h.accent);
  for (const y of [-0.403, 0.403]) {
    for (const z of [10.55, 11.53]) {
      face(
        g,
        f,
        -9.1,
        y,
        0.665,
        z,
        z + 0.872,
        h.attic === "brackets" ? [0.71, 0.56, 0.4] : slate,
        MAT_EMISSIVE,
      );
    }
  }
  g.cylinder(f, -8.72, 0, 0.096, 0.096, peak - 0.15, 0.053, 0.053, peak + 0.63, 7, ivory);
  g.dome(f, -8.72, 0, 0.12, 0.12, peak + 0.62, 0.22, 3, 7, ivory);
}

// Victorian Alliance, Shannon-Kavanaugh House. The corner house has an
// octagonal tower, hipped roof and projecting bay on the north elevation.
function towerHouse(g: GeoBuilder, f: LocalFrame, h: Cottage) {
  g.frustum(f, 0.36, 0, 14.42, 6.68, 9.95, 8.51, 0.21, 13.63, h.roof, MAT_VICTORIAN);
  g.box(f, 0.4, 0, 14.29, 6.56, 9.68, 9.95, ivory);
  g.box(f, 0, 3.48, 4.54, 1.51, floor, 9.21, h.paint, MAT_VICTORIAN);
  windowBay(g, f, [2.29, 4.235], [0.0, 4.235], h.paint);
  windowBay(g, f, [0, 4.235], [-2.29, 4.235], h.paint);
  g.box(f, 0, 3.41, 4.91, 1.98, 9.21, 9.48, ivory);
  for (const x of [-3.53, 3.96]) {
    g.gableRoof(
      f,
      x,
      2.32,
      2.84,
      2.64,
      9.95,
      1.97,
      h.roof,
      h.paint,
      MAT_VICTORIAN,
      false,
      MAT_VICTORIAN,
    );
    g.panel(
      f,
      [x + 0.44, 3.85, 10.16],
      [x - 0.44, 3.85, 10.16],
      [x - 0.44, 3.85, 11.16],
      [x + 0.44, 3.85, 11.16],
      ivory,
      MAT_STONE,
    );
    g.panel(
      f,
      [x + 0.32, 4.05, 10.32],
      [x - 0.32, 4.05, 10.32],
      [x - 0.32, 4.05, 11.01],
      [x + 0.32, 4.05, 11.01],
      slate,
      MAT_STONE,
    );
  }
  const x = -6.9,
    y = 1.59;
  const octagon: Point[] = Array.from({ length: 8 }, (_, i) => {
    const a = ((i + 0.5) * Math.PI) / 4;
    return [x + 2.04 * Math.cos(a), y + 2.04 * Math.sin(a)];
  });
  g.prism(f, octagon, -0.82, 12.42, h.paint, MAT_VICTORIAN, ivory, MAT_STONE);
  for (let i = 1; i <= 5; i++) {
    const a = octagon[i],
      b = octagon[i + 1];
    windowBay(g, f, a, b, h.paint);
    const edge = (t: number): Point => [
      (a[0] - x) * 1.1 + x + (b[0] - a[0]) * t * 1.1,
      (a[1] - y) * 1.1 + y + (b[1] - a[1]) * t * 1.1,
    ];
    g.panel(
      f,
      [...edge(0.18), 10.34],
      [...edge(0.82), 10.34],
      [...edge(0.82), 11.97],
      [...edge(0.18), 11.97],
      slate,
      MAT_STONE,
    );
  }
  const rim = octagon.map(([u, v]): Point => [x + (u - x) * 1.14, y + (v - y) * 1.14]);
  for (const z of [1.99, 5.87, 9.96, 12.42]) {
    g.prism(f, rim, z, z + 0.28, ivory, MAT_STONE, h.accent, MAT_STONE);
  }
  const cap = g.frame(...g.lngLatAt(f, x, y), 31.5);
  g.cylinder(cap, 0, 0, 2.29, 2.29, 12.7, 1.24, 1.24, 14.96, 8, h.roof, MAT_VICTORIAN);
  g.cylinder(cap, 0, 0, 1.24, 1.24, 14.96, 0.19, 0.19, 16.03, 8, h.accent);
  g.cylinder(cap, 0, 0, 0.09, 0.09, 16.03, 0.06, 0.06, 16.89, 6, ivory);
}

function buildHouse(g: GeoBuilder, h: Cottage) {
  const f = g.frame(...h.center, 9);
  const corner = h.attic === "tower";
  const entry = corner ? -1.96 : 1.81;
  g.box(f, 0.4, 0, 13.8, 6.23, -1.1, floor, stone);
  g.box(f, 0.4, 0, 13.8, 6.23, floor, corner ? 9.68 : 10.29, h.paint, MAT_VICTORIAN, h.roof);
  for (const y of [-1.85, 0, 1.85]) {
    windowBay(g, f, [7.3, y - 0.68], [7.3, y + 0.68], h.paint);
  }
  g.box(
    f,
    -10.09,
    -entry * 0.62,
    4.13,
    3.41,
    -1,
    0.41,
    stone,
    MAT_STONE,
    [0.14, 0.27, 0.18],
    MAT_FOLIAGE,
  );
  stoop(g, f, h, entry);
  if (corner) {
    towerHouse(g, f, h);
  } else {
    const bay: Point[] = [
      [-5.89, 0.47],
      [-7.56, 0.47],
      [-8.57, -0.24],
      [-8.57, -1.97],
      [-7.56, -2.88],
      [-5.89, -2.88],
    ];
    g.prism(f, bay, -0.93, 9.93, h.paint, MAT_VICTORIAN, ivory, MAT_STONE);
    for (let i = 1; i <= 3; i++) windowBay(g, f, bay[i], bay[i + 1], h.paint);
    for (const z of [2.16, 5.86]) {
      const apron = bay.map(([x, y]): Point => [Math.min(x - 0.26, -6.68), (y + 1.21) * 1.115 - 1.21]);
      g.prism(f, apron, z, z + 0.29, ivory, MAT_STONE, h.accent, MAT_STONE);
    }
    face(g, f, -8.78, -1.08, 1.58, 0.89, 1.87, ivory);
    face(g, f, -8.97, -1.08, 1.32, 1.06, 1.72, slate);
    gable(g, f, h);
  }
  g.box(f, 3.3, 1.74, 1.06, 0.86, 10.21, 13.42, [0.52, 0.3, 0.24], MAT_BRICK);
  g.box(f, 3.3, 1.74, 1.29, 1.07, 13.42, 13.73, stone);
}
