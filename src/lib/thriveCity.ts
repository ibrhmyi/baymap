import { lettering } from "./lettering";
import type { Point } from "./catalog";
import type { GeoBuilder, LocalFrame, RGB, Vec3 } from "./landmarks3d";
import {
  MAT_ALUMINUM,
  MAT_ATRIUM,
  MAT_EMISSIVE,
  MAT_GALLERY,
  MAT_FOLIAGE,
  MAT_TERRACE_GLASS,
  MAT_MEMBRANE,
  MAT_MIRROR,
  MAT_PAVING,
  MAT_STEEL,
  MAT_STONE,
} from "./materials";

const silver: RGB = [0.89, 0.91, 0.95];
const slate: RGB = [0.17, 0.2, 0.25];
const glass: RGB = [0.28, 0.39, 0.5];
const timber: RGB = [0.68, 0.37, 0.19];
const gold: RGB = [1, 0.79, 0.42];
const led: RGB = [0.32, 0.68, 1];
const lawn: RGB = [0.18, 0.43, 0.23];
const radians = Math.PI / 180;

function sign(
  g: GeoBuilder,
  f: LocalFrame,
  roof: boolean,
  bearing = 0,
  radius = 0,
) {
  const ink: RGB = roof ? [0.09, 0.12, 0.18] : [1, 0.98, 0.93];
  const mark: RGB = [0.09, 0.44, 0.96];
  function paint(points: Point[], color: RGB) {
    if (roof) {
      g.flatPoly(f, points, 41.65, color);
      return;
    }
    const [a, b, c, d] = points.map(([x, y]): Vec3 => {
      if (bearing === 180) return [-76.92, 1.12 - 0.91 * x, 22 + y];
      const angle = bearing * radians + x / radius;
      return [radius * Math.cos(angle), radius * Math.sin(angle), 22 + y];
    });
    g.panel(f, a, b, c, d, color, MAT_EMISSIVE);
  }
  function word(text: string, x: number, y: number, w: number, h: number) {
    lettering((points) => paint(points, ink), text, x, y, w, h);
  }
  if (roof) {
    word("CHASE", -32, -6, 64, 12);
    word("CENTER", -32, -22, 64, 11);
  } else {
    word("CHASE", -15.7, -1.18, 13.5, 2.36);
    word("CENTER", 2.2, -1.18, 15.9, 2.36);
  }
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2;
    const size = roof ? 9.6 : 1.78;
    const corner = (x: number, y: number): Point => [
      size * (x * Math.cos(angle) - y * Math.sin(angle)),
      size * (y * Math.cos(angle) + x * Math.sin(angle)) + (roof ? 19 : 0),
    ];
    paint(
      [corner(-0.5, 0.5), corner(0.5, 0.5), corner(0.5, 1), corner(-0.5, 1)],
      mark,
    );
    paint(
      [
        corner(-0.5, 0.5),
        corner(-0.5, 1),
        corner(-0.95, 0.55),
        corner(-0.95, 0.5),
      ],
      mark,
    );
  }
}

// Station angles increase counterclockwise from the bay. The standing
// seams of the rainscreen sweep up between two projecting glass atria.
function arena(g: GeoBuilder, f: LocalFrame) {
  function point(angle: number, radius: number, z: number): Vec3 {
    return [
      radius * Math.cos(angle * radians),
      radius * Math.sin(angle * radians),
      z,
    ];
  }
  const rise = (angle: number) => 1.75 * Math.sin((angle + 21) * 2 * radians);
  function ribbon(
    start: number,
    end: number,
    inner: number,
    outer: number,
    bottom: number,
    top: number,
    color: RGB,
    mat: number,
    slope = 0,
  ) {
    for (let i = start; i < end; i += 2) {
      const a = slope * rise(i);
      const b = slope * rise(i + 2);
      g.panel(
        f,
        point(i, inner, bottom + a),
        point(i + 2, inner, bottom + b),
        point(i + 2, outer, top + b),
        point(i, outer, top + a),
        color,
        mat,
      );
    }
  }
  g.cylinder(f, 0, 0, 65, 65, 0.5, 65, 65, 39, 120, slate, MAT_STONE, slate);
  for (const [start, end] of [
    [34, 158],
    [202, 314],
  ]) {
    ribbon(start, end, 68, 68, 1.5, 10.4, timber, MAT_STONE, 0.5);
    ribbon(start, end, 68, 68, 10.4, 10.83, led, MAT_EMISSIVE, 0.5);
    ribbon(start, end, 68, 71, 10.83, 10.83, timber, MAT_STONE, 0.5);
    ribbon(start, end, 71, 73.6, 10.83, 26.8, silver, MAT_ALUMINUM, 0.5);
    ribbon(start, end, 73.6, 73.6, 26.8, 27.23, led, MAT_EMISSIVE, 0.5);
    ribbon(start, end, 73.6, 72.7, 27.23, 27.8, slate, MAT_STEEL, 0.5);
    ribbon(start, end, 72.7, 71, 27.8, 38.6, silver, MAT_ALUMINUM, 0.5);
    ribbon(start, end, 71, 65, 38.6, 39, slate, MAT_STEEL, 0.5);
  }

  for (const [start, end, radius] of [
    [-46, 34, 76],
    [158, 202, 74],
  ]) {
    ribbon(start, end, radius, radius, 1.45, 33.4, glass, MAT_ATRIUM);
    ribbon(start, end, radius, 67, 33.4, 33.4, timber, MAT_STONE);
    ribbon(start, end, 67, 67, 33.4, 39.5, slate, MAT_STEEL);
    for (let i = start + 2; i < end; i += 6) {
      const [x, y] = point(i, radius - 1.2, 0);
      g.cylinder(f, x, y, 0.39, 0.39, 33.3, 0.39, 0.39, 37.1, 8, silver);
    }
    const out = radius + 4.4;
    ribbon(start, end, 66, out, 36.7, 36.7, timber, MAT_STONE);
    ribbon(start, end, out, out, 36.7, 37.15, led, MAT_EMISSIVE);
    ribbon(start, end, out, out, 37.15, 41, silver, MAT_ALUMINUM);
    ribbon(start, end, out, 66, 41, 40, slate, MAT_STEEL);
    ribbon(
      start,
      end,
      radius + 0.24,
      radius + 0.24,
      9.3,
      9.8,
      silver,
      MAT_EMISSIVE,
    );
    for (const angle of [start, end]) {
      g.panel(
        f,
        point(angle, 65, 1.4),
        point(angle, radius, 1.4),
        point(angle, radius, 33.4),
        point(angle, 65, 33.4),
        slate,
        MAT_ATRIUM,
      );
      g.panel(
        f,
        point(angle, 65, 36.7),
        point(angle, out, 36.7),
        point(angle, out, 41),
        point(angle, 65, 41),
        silver,
        MAT_STEEL,
      );
    }
  }
  foot(g, f);
  sign(g, f, false, -8, 76.48);
  g.cylinder(
    f,
    0,
    0,
    66.6,
    66.6,
    37.5,
    66.6,
    66.6,
    39.8,
    120,
    slate,
    MAT_STEEL,
    slate,
  );
  g.cylinder(
    f,
    0,
    0,
    62.5,
    62.5,
    39.8,
    61,
    61,
    41.4,
    120,
    silver,
    MAT_STEEL,
    [0.76, 0.78, 0.83],
    MAT_MEMBRANE,
  );
  for (const radius of [63, 66]) {
    g.arcBand(
      f,
      0,
      0,
      radius - 0.28,
      radius,
      0,
      Math.PI * 2,
      39.7,
      40.25,
      120,
      slate,
      MAT_STEEL,
      silver,
    );
  }
  sign(g, g.frame(f.lng, f.lat, 23), true);
}

/**
 * Doors, shop glass and lamps in the timber foot on the two long sides. The
 * bicycle valet on the south side is where OpenStreetMap maps it. Which of the
 * other bays are glass and which are doors is a guess.
 */
function foot(g: GeoBuilder, f: LocalFrame) {
  const VALET = 294, warm: RGB = [1, 0.8, 0.54], frame: RGB = [0.2, 0.2, 0.22];
  for (const [start, end] of [[40, 152], [208, 308]])
    for (let angle = start, i = 0; angle <= end; angle += 7.166, i++) {
      const bay = g.frame(...g.lngLatAt(f, 68.06 * Math.cos(angle * radians), 68.06 * Math.sin(angle * radians)), 4.5 + angle);
      const valet = Math.abs(angle - VALET) < 3.6, door = valet || i % 4 === 2, high = 5.9;
      // x runs out of the wall, y along it.
      g.box(bay, 0, 0, 0.7, 6.6, 1.2, 1.75, slate, MAT_STONE);
      g.facet(bay, [0.15, -3], [0.15, 3], 1.75, high, [0.9, 0.8, 0.66], MAT_GALLERY);
      g.box(bay, 0.1, 0, 0.9, 6.6, high, high + 0.4, frame, MAT_STEEL);
      for (const y of [-3.15, -1, 1, 3.15]) g.box(bay, 0.1, y, 0.9, y % 1 ? 0.3 : 0.16, 1.75, high, frame, MAT_STEEL);
      if (door) {
        g.box(bay, 1.95, 0, 2.4, 6.6, 4.5, 4.75, frame, MAT_STEEL);
        g.box(bay, 1.95, 0, 1.8, 6, 4.3, 4.47, valet ? led : warm, MAT_EMISSIVE);
      }
      // A small lamp on the timber between two bays.
      const lamp = g.frame(...g.lngLatAt(f, 68.2 * Math.cos((angle + 3.58) * radians), 68.2 * Math.sin((angle + 3.58) * radians)), 4.5 + angle + 3.58);
      g.cylinder(lamp, 0, 0, 0.18, 0.18, 7.2, 0.24, 0.24, 7.75, 6, warm, MAT_EMISSIVE, frame, MAT_STEEL);
    }
}

// Olafur Eliasson's Seeing spheres. Five 4.8 m orbs span 22 m,
// with a ring of LEDs around each inward-facing mirror.
function seeingSpheres(g: GeoBuilder, f: LocalFrame) {
  for (let i = 0; i < 5; i++) {
    const angle = (i * 72 + 10) * radians;
    const x = 73 + 8.6 * Math.cos(angle);
    const y = -51 + 8.6 * Math.sin(angle);
    // Pass the centre in arena coordinates to the reflection shader.
    // Blue selects a radial normal on the shell or a flat one on its face.
    const shell: RGB = [x / 100, -y / 100, 1];
    const mirror: RGB = [x / 100, -y / 100, 0];
    const globe = g.frame(...g.lngLatAt(f, x, y));
    const azimuth = angle + 4.5 * radians;
    const cos = Math.cos(azimuth);
    const sin = Math.sin(azimuth);
    // Sweep circles perpendicular to the radial axis so the steel
    // surface ends precisely at the flat mirror.
    function ring(depth: number, radius: number, segment: number): Vec3 {
      const t = (segment * Math.PI) / 12;
      const side = radius * Math.cos(t);
      return [
        depth * cos - side * sin,
        depth * sin + side * cos,
        3.95 + radius * Math.sin(t),
      ];
    }
    const edge = Math.acos(-1.44 / 2.4);
    function arc(step: number, segment: number) {
      const t = (step * edge) / 10;
      return ring(2.4 * Math.cos(t), 2.4 * Math.sin(t), segment);
    }
    for (let j = 0; j < 24; j++) {
      for (let k = 0; k < 10; k++) {
        g.panel(
          globe,
          arc(k, j),
          arc(k + 1, j),
          arc(k + 1, j + 1),
          arc(k, j + 1),
          shell,
          MAT_MIRROR,
        );
      }
      const a = ring(-1.44, 1.78, j);
      const b = ring(-1.44, 1.78, j + 1);
      g.panel(globe, arc(10, j), a, b, arc(10, j + 1), gold, MAT_EMISSIVE);
      const center = ring(-1.44, 0, 0);
      g.panel(globe, center, b, a, center, mirror, MAT_MIRROR);
    }
  }
}

function promenade(g: GeoBuilder, f: LocalFrame) {
  // Low storefronts line the eastern walk under the curve of the arena.
  for (let i = -2; i <= 2; i++) {
    const y = 5 + 15.5 * i;
    g.box(f, 91, y, 10, 15.15, 1.5, 7.25, glass, MAT_ATRIUM);
    g.box(f, 91, y, 12, 15.32, 7.25, 7.91, timber, MAT_STONE, slate);
    g.box(f, 84.65, y, 0.28, 14.9, 7.24, 7.59, gold, MAT_EMISSIVE);
    for (const side of [-1, 1]) {
      g.box(f, 85.4, y + side * 6.7, 0.62, 0.62, 1.5, 7.26, slate, MAT_STEEL);
    }
  }
  for (let i = -6; i <= 6; i++) {
    const x = 11 * i;
    const y = 83 + Math.cos(i) * 1.4;
    g.box(f, x, y, 8, 3.5, 1.5, 2.28, slate, MAT_STONE, lawn, MAT_FOLIAGE);
    g.box(f, x, y - 2.33, 6.9, 0.68, 1.58, 2.06, timber, MAT_STONE);
    g.box(f, x, y - 2.96, 6.5, 0.2, 1.72, 1.88, gold, MAT_EMISSIVE);
  }
  for (const y of [-68, 69]) {
    for (let i = 0; i < 3; i++) {
      const x = y < 0 ? 65 + i * 14 : 72 + i * 10;
      g.cylinder(
        f,
        x,
        y,
        1.58,
        1.58,
        1.52,
        1.58,
        1.58,
        1.92,
        16,
        slate,
        MAT_STEEL,
        lawn,
        MAT_FOLIAGE,
      );
    }
  }
  seeingSpheres(g, f);
}

function plaza(g: GeoBuilder, f: LocalFrame) {
  g.prism(
    f,
    [
      [-139, -75],
      [91, -75],
      [100, -64],
      [100, 91],
      [-45, 91],
      [-56, 104],
      [-128, 104],
      [-132, 68],
      [-140, -23],
    ],
    -1,
    1.55,
    slate,
    MAT_STONE,
    [0.63, 0.61, 0.58],
    MAT_PAVING,
  );
  // West entrance, marquee and the outdoor video board over the doors.
  g.box(f, -74.2, 0, 3.1, 39, 12, 31.8, slate, MAT_STEEL);
  g.box(f, -76.12, 0, 0.32, 37.8, 12.6, 31.2, [0.06, 0.22, 0.54], MAT_EMISSIVE);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      g.box(
        f,
        -76.61,
        side * (14 + i),
        0.26,
        0.55,
        13,
        16 + i * 0.9,
        gold,
        MAT_EMISSIVE,
      );
    }
  }
  sign(g, f, false, 180, 77);
  g.box(f, -74, 0, 9.8, 42, 8.5, 9.1, timber, MAT_STONE, slate);
  g.box(f, -79.25, 0, 0.28, 41.4, 8.48, 8.94, gold, MAT_EMISSIVE);
  for (let i = -5; i <= 5; i++) {
    g.box(f, -74.56, i * 3.5, 0.6, 3.32, 1.5, 8.5, glass, MAT_ATRIUM);
    g.box(f, -75.25, i * 3.5, 0.28, 0.22, 1.5, 8.35, slate, MAT_STEEL);
  }
  for (const side of [-1, 1]) {
    const y = 11 + side * 14;
    g.cylinder(
      f,
      -102,
      y,
      8.3,
      9.8,
      1.54,
      8.3,
      9.8,
      1.75,
      32,
      slate,
      MAT_STONE,
      lawn,
      MAT_FOLIAGE,
    );
    for (const end of [-1, 1]) {
      const arc = end === 1 ? 0 : Math.PI;
      g.arcBand(
        f,
        -102,
        y,
        8.65,
        9.25,
        arc - 0.68,
        arc + 0.68,
        1.52,
        2.12,
        12,
        slate,
        MAT_STEEL,
        timber,
        MAT_STONE,
        slate,
        MAT_STEEL,
        1,
        1.17,
      );
      // Low, warm edge lights along the planted islands.
      g.arcBand(
        f,
        -102,
        y,
        9.27,
        9.45,
        arc - 0.64,
        arc + 0.64,
        1.72,
        1.84,
        12,
        gold,
        MAT_EMISSIVE,
        gold,
        MAT_EMISSIVE,
        gold,
        MAT_EMISSIVE,
        1,
        1.17,
      );
    }
    for (let i = 0; i < 4; i++) {
      const x = -115 + i * 9;
      const row = side < 0 ? -14.7 : 43;
      g.box(
        f,
        x,
        row,
        6.8,
        1.45,
        1.5,
        2.26,
        timber,
        MAT_STONE,
        lawn,
        MAT_FOLIAGE,
      );
      g.box(
        f,
        x,
        row - side * 1.01,
        6.44,
        0.16,
        1.68,
        1.84,
        gold,
        MAT_EMISSIVE,
      );
    }
    for (let i = 0; i < 6; i++) {
      const y = side * (5.2 + i * 2.7);
      g.cylinder(
        f,
        -81.5,
        y,
        0.17,
        0.17,
        1.5,
        0.17,
        0.17,
        2.53,
        8,
        slate,
        MAT_STEEL,
        gold,
        MAT_EMISSIVE,
      );
    }
  }

  // Crescent-shaped gatehouse and amphitheater facing the arena.
  const arc = (r: number, t: number): Point => [
    -107 - r * Math.cos(t * radians),
    10 + r * Math.sin(t * radians),
  ];
  const crescent = (a: number, b: number, end = 40): Point[] => {
    const ring: Point[] = [];
    for (let i = -end; i <= end; i += 4) ring.push(arc(b, i));
    for (let i = end; i >= -end; i -= 4) ring.push(arc(a, i));
    return ring;
  };
  g.prism(
    f,
    crescent(22.75, 31),
    1.48,
    13.2,
    glass,
    MAT_ATRIUM,
    slate,
    MAT_STEEL,
  );
  g.prism(
    f,
    crescent(21.6, 32),
    13.2,
    14.2,
    silver,
    MAT_STEEL,
    silver,
    MAT_STONE,
  );
  for (const r of [22.2, 31.45]) {
    g.flatPoly(f, crescent(r, r + 0.32, 36), 14.43, slate, MAT_STEEL);
  }
  for (let i = 0; i < 8; i++) {
    g.prism(
      f,
      crescent(15 + i, 16 + i, 36),
      1.45 + i * 0.44,
      1.89 + i * 0.44,
      timber,
      MAT_STONE,
      timber,
      MAT_STONE,
    );
  }
}

// The 4th–6th floors span the retail podium. At level seven both
// buildings step back to expose a planted terrace facing the plaza.
// South side based on the 1725 Third Street leasing plans (levels 4, 7, 8).
function offices(g: GeoBuilder, f: LocalFrame) {
  const south: Point[] = [
    [-139, -34],
    [-137, -63],
    [-136, -68],
    [-133, -72],
    [-129, -74],
    [-124, -75],
    [-40, -75],
    [-40, -71],
    [-51, -65],
    [-61, -56],
    [-70, -44],
    [-76, -31],
    [-80, -17],
    [-126, -17],
    [-131, -18],
    [-135, -21],
    [-138, -26],
  ];
  const north: Point[] = [
    [-133, 70],
    [-132, 61],
    [-129, 55],
    [-124, 52],
    [-118, 51],
    [-70, 51],
    [-62, 60],
    [-53, 68],
    [-43, 75],
    [-30, 81],
    [-30, 103],
    [-128, 103],
  ];
  const southTower: Point[] = [
    [-137, -40],
    [-135, -63],
    [-133, -68],
    [-129, -71],
    [-124, -73],
    [-77, -73],
    [-77, -52],
    [-78, -47],
    [-81, -43],
    [-85, -41],
    [-91, -40],
  ];
  const northTower: Point[] = [
    [-112, 103],
    [-110, 84],
    [-107, 78],
    [-102, 74],
    [-97, 73],
    [-55, 73],
    [-55, 93],
    [-57, 99],
    [-60, 102],
    [-64, 104],
  ];
  const inset = (ring: Point[], scale: number) => {
    const x = ring.reduce((sum, p) => sum + p[0], 0) / ring.length;
    const y = ring.reduce((sum, p) => sum + p[1], 0) / ring.length;
    return ring.map(([u, v]): Point => [
      x + (u - x) * scale,
      y + (v - y) * scale,
    ]);
  };
  for (const [base, tower] of [
    [south, southTower],
    [north, northTower],
  ]) {
    g.prism(
      f,
      inset(base, 0.87),
      1.4,
      10.6,
      glass,
      MAT_ATRIUM,
      timber,
      MAT_STONE,
    );
    g.prism(
      f,
      inset(base, 0.995),
      10.6,
      11.2,
      timber,
      MAT_STONE,
      timber,
      MAT_STONE,
    );
    g.prism(f, base, 11.2, 26.5, glass, MAT_TERRACE_GLASS, slate, MAT_STEEL);
    g.prism(
      f,
      inset(base, 0.98),
      26.5,
      26.96,
      silver,
      MAT_STEEL,
      [0.57, 0.55, 0.53],
      MAT_PAVING,
    );
    g.prism(f, tower, 26.96, 48.8, glass, MAT_TERRACE_GLASS, slate, MAT_STEEL);
    g.prism(
      f,
      inset(tower, 0.87),
      48.8,
      51.1,
      timber,
      MAT_STEEL,
      [0.45, 0.46, 0.5],
      MAT_STONE,
    );
    for (let i = -1; i <= 1; i++) {
      const [x, y] = base === south ? [-107, -58] : [-83, 88];
      g.box(f, x + 11 * i, y, 9, 14, 51.05, 52.1, slate, MAT_STEEL);
      for (const side of [-1, 1]) {
        g.cylinder(
          f,
          x + 11 * i,
          y + side * 3.3,
          2.8,
          2.8,
          52.1,
          2.8,
          2.8,
          52.8,
          16,
          glass,
          MAT_STEEL,
          slate,
        );
      }
    }
  }
  // Wood fins and shadow gaps along the service cores.
  for (let floor = 0; floor < 10; floor++) {
    const z = 4.46 + floor * 4.425;
    g.box(
      f,
      -112,
      floor < 5 ? -75 : -73,
      14,
      1.15,
      z,
      z + 4.02,
      timber,
      MAT_STONE,
      slate,
    );
    if (floor >= 5)
      g.box(f, -55, 84, 1.25, 11, z, z + 4.05, timber, MAT_STONE, slate);
  }
  for (const side of [-1, 1]) {
    const front = side === 1 ? 51 : -17;
    for (let i = 0; i < 6; i++) {
      const x = -119 + i * 7.3;
      g.box(f, x, front + side * 1.2, 0.59, 0.69, 1.5, 10.75, slate, MAT_STEEL);
      g.box(
        f,
        x,
        front - side * 0.19,
        0.28,
        0.78,
        11.3,
        26.4,
        silver,
        MAT_STEEL,
      );
      g.box(
        f,
        x + 3.1,
        front + side * 0.33,
        5.5,
        0.5,
        6.8,
        7.31,
        gold,
        MAT_EMISSIVE,
      );
      g.box(
        f,
        x + 3.1,
        front + side * 0.83,
        6.3,
        0.38,
        1.6,
        6.65,
        glass,
        MAT_ATRIUM,
      );
    }
    // The parapet follows the rounded edge of each planted terrace.
    const edge = side === 1 ? north : south;
    for (let i = 0; i < edge.length; i++) {
      const [x, y] = edge[i];
      const [u, v] = edge[(i + 1) % edge.length];
      if (Math.abs(y - front) > 17 || Math.abs(v - front) > 17) continue;
      const railing = g.frame(
        ...g.lngLatAt(f, (x + u) / 2, (y + v) / 2),
        4.5 + Math.atan2(v - y, u - x) / radians,
      );
      const span = Math.hypot(u - x, v - y);
      g.box(
        railing,
        0,
        0.68,
        span - 0.42,
        0.19,
        27.98,
        28.1,
        silver,
        MAT_STEEL,
      );
      const n = Math.ceil(span / 1.94);
      for (let k = 0; k < n; k++) {
        g.box(
          railing,
          ((k + 0.5) * span) / n - span / 2,
          0.68,
          0.17,
          0.17,
          26.92,
          27.98,
          slate,
          MAT_STEEL,
        );
      }
    }
    for (const [x, offset, w] of [
      [-125, 10.4, 5],
      [-87, 17.65, 10],
      [-103, 18.2, 9],
    ]) {
      const y = front + side * offset;
      g.box(
        f,
        x,
        y,
        w,
        2.8,
        26.86,
        27.69,
        timber,
        MAT_STONE,
        lawn,
        MAT_FOLIAGE,
      );
      for (let k = 0; k < w - 1; k += 2) {
        g.cylinder(
          f,
          x - w / 2 + k + 1.2,
          y + 0.27 * Math.sin(k),
          1,
          0.94,
          27.68,
          0.66,
          0.59,
          28.56 + 0.43 * Math.sin(x + k),
          9,
          lawn,
          MAT_FOLIAGE,
          lawn,
          MAT_FOLIAGE,
        );
      }
      g.box(
        f,
        x,
        y - side * 1.95,
        w - 0.15,
        0.65,
        26.89,
        27.36,
        slate,
        MAT_STEEL,
        timber,
      );
      const led = y - side * 2.47;
      const half = w / 2 - 0.16;
      g.panel(
        f,
        [x - half, led, 27.12],
        [x + half, led, 27.12],
        [x + half, led, 27.21],
        [x - half, led, 27.21],
        gold,
        MAT_EMISSIVE,
      );
    }
    // Terrace seating behind the trellis, with shaded planters.
    for (let i = 0; i < 5; i++) {
      const x = -114 + i * 7;
      const y = front + side * (10.2 + 1.5 * Math.cos(i));
      g.cylinder(
        f,
        x,
        y,
        0.17,
        0.17,
        26.86,
        0.17,
        0.17,
        27.71,
        6,
        slate,
        MAT_STEEL,
      );
      g.cylinder(
        f,
        x,
        y,
        1.08,
        1.08,
        27.71,
        1.08,
        1.08,
        27.94,
        12,
        timber,
        MAT_STONE,
        timber,
      );
      for (const offset of [-1, 1]) {
        g.box(
          f,
          x + 1.54 * offset,
          y,
          0.62,
          1.85,
          26.94,
          27.51,
          slate,
          MAT_STEEL,
          timber,
        );
      }
      if (i % 2 === 0) {
        g.cylinder(
          f,
          x,
          y + side * 3.85,
          1.24,
          1.24,
          26.89,
          1.48,
          1.48,
          27.91,
          12,
          slate,
          MAT_STEEL,
          lawn,
        );
      }
    }
    // Curving trellis outside the seventh-floor cafeteria.
    for (let i = 0; i < 17; i++) {
      const x = -120 + i * 2.25;
      const y = front + side * 2.2;
      const rib = (dy: number, z: number): Vec3 => [
        ...g.lngLatAt(f, x, y + dy * side),
        z,
      ];
      g.strutLngLat(rib(0, 27), rib(0.6, 29.4), 0.14, timber);
      g.strutLngLat(rib(0.6, 29.4), rib(3.5, 30.7), 0.14, timber);
    }
    for (const offset of [0, 1.58, 3.12]) {
      const y = front + side * (2.8 + offset);
      const z = 29.57 + offset * 0.448;
      g.box(f, -102, y, 36.4, 0.16, z, z + 0.16, timber, MAT_STONE);
    }
    for (let i = 0; i < 8; i++) {
      const x = -118 + i * 4.5;
      const y = front + side * 3.6;
      g.box(
        f,
        x,
        y,
        3.84,
        1.52,
        26.94,
        27.65,
        slate,
        MAT_STEEL,
        lawn,
        MAT_FOLIAGE,
      );
      g.cylinder(
        f,
        x,
        y,
        1,
        0.68,
        27.65,
        0.8,
        0.48,
        28.43,
        8,
        lawn,
        MAT_FOLIAGE,
        lawn,
        MAT_FOLIAGE,
      );
    }
  }
}

function build(g: GeoBuilder) {
  const f = g.frame(-122.38742, 37.76789, 4.5);
  plaza(g, f);
  promenade(g, f);
  arena(g, f);
  offices(g, f);
}

export const thriveCity: [string, (g: GeoBuilder) => void][] = [
  ["Chase Center", build],
];
