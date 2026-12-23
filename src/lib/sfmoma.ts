import type { Point } from "./catalog";
import type { GeoBuilder, LocalFrame, RGB, Vec3 } from "./landmarks3d";
import { lettering } from "./lettering";
import {
  MAT_STONE,
  MAT_STEEL,
  MAT_OCULUS,
  MAT_RIPPLE,
  MAT_EMISSIVE,
  MAT_GLASS_MOD,
  MAT_BOTTA,
  MAT_PRECAST,
  MAT_GALLERY,
  MAT_FOLIAGE,
} from "./materials";

const brick: RGB = [0.78, 0.395, 0.282];
const stone: RGB = [0.94, 0.933, 0.91];
const basalt: RGB = [0.19, 0.18, 0.19];
const glass: RGB = [0.19, 0.31, 0.4];
const iron: RGB = [0.14, 0.16, 0.2];
const slate: RGB = [0.31, 0.32, 0.36];
const light: RGB = [1, 0.8, 0.56];

// The top of the turret is a plane at 45 degrees. Stripes turn over
// the lip, running radially across the stone and down the inside reveal.
function turret(g: GeoBuilder, f: LocalFrame) {
  const rim = (i: number, r: number, drop = 0): Vec3 => {
    const angle = (Math.PI * i) / 64;
    const y = r * Math.sin(angle);
    return [-9 + r * Math.cos(angle), -25 + y, 33.3 + y - drop];
  };
  for (let i = 0; i < 128; i++) {
    const a = rim(i, 9.25),
      b = rim(i + 1, 9.25);
    const c = rim(i, 7.18),
      d = rim(i + 1, 7.18);
    const e = rim(i, 7.18, 0.92),
      h = rim(i + 1, 7.18, 0.92);
    const band = i % 2 ? stone : basalt;
    g.panel(
      f,
      [a[0], a[1], 14.7],
      [b[0], b[1], 14.7],
      b,
      a,
      basalt,
      MAT_OCULUS,
    );
    g.panel(f, a, b, d, c, band, MAT_STEEL);
    g.panel(f, c, d, h, e, band, MAT_STEEL);
    if (i % 2 === 0)
      g.panel(
        f,
        [-9, -25, 32.38],
        e,
        h,
        rim(i + 2, 7.18, 0.92),
        glass,
        MAT_OCULUS,
      );
  }
  const ridge = (x: number, y: number): Vec3 => [
    ...g.lngLatAt(f, x - 9, y - 25),
    32.51 + y,
  ];
  g.strutLngLat(ridge(0, -7.19), ridge(0, 7.19), 0.14, iron);
}

// The ground-floor shop glazing sits behind a striped colonnade.
// Above it the two sides step back around the atrium's vertical slit.
function thirdStreet(g: GeoBuilder, f: LocalFrame) {
  g.box(f, -9, -24.56, 65.9, 49.88, -1, 0.84, slate);
  g.box(f, -9, -22.4, 65, 44.2, 0.84, 5.66, glass, MAT_GLASS_MOD);
  g.box(f, -9, -44.67, 9.6, 0.73, 1.12, 5.08, iron, MAT_STEEL);
  for (let i = -2; i <= 2; i++) {
    const x = -9 + i * 1.73;
    g.panel(
      f,
      [x - 0.8, -45.21, 1.18],
      [x + 0.8, -45.21, 1.18],
      [x + 0.8, -45.21, 4.43],
      [x - 0.8, -45.21, 4.43],
      glass,
      MAT_GALLERY,
    );
    g.box(f, -9 + i * 1.73, -45.36, 0.056, 0.14, 1.78, 2.56, stone, MAT_STEEL);
  }
  for (let i = 0; i < 10; i++) {
    const x = -38.25 + 6.5 * i;
    g.box(f, x, -47.9, 0.92, 1.5, 0.76, 5.62, stone, MAT_OCULUS);
    g.box(
      f,
      x,
      -46.13,
      0.18,
      1.82,
      5.29,
      5.56,
      light,
      MAT_EMISSIVE,
      light,
      MAT_EMISSIVE,
    );
  }
  g.box(f, -9, -47, 65.5, 4.2, 5.6, 5.97, iron, MAT_STEEL);
  g.box(f, -9, -24.62, 65.75, 48.76, 5.97, 14.91, brick, MAT_BOTTA, slate);
  g.box(f, -9, -49.22, 0.92, 0.82, 7.55, 15.11, glass, MAT_GLASS_MOD);
  g.box(f, -9, -36.4, 0.84, 24.12, 14.92, 15.14, iron, MAT_STEEL);
  for (const side of [-1, 1]) {
    // Narrow rooflights in the deep ledges overhead.
    for (let i = 0; i < 4; i++) {
      const x = -9 + side * (13 + i * 4.8);
      g.box(
        f,
        x,
        -32,
        3.76,
        9.74,
        23.82,
        24.21,
        slate,
        MAT_STEEL,
        glass,
        MAT_GLASS_MOD,
      );
      for (let j = -3; j <= 3; j++)
        g.box(f, x, -32 + j * 1.31, 3.8, 0.17, 24.21, 24.41, iron, MAT_STEEL);
    }
    g.box(
      f,
      -9 + side * 18.48,
      -44.65,
      28.61,
      0.36,
      23.81,
      24.44,
      brick,
      MAT_BOTTA,
      iron,
    );
    g.box(
      f,
      -9 + side * 32.59,
      -22.58,
      0.41,
      43.1,
      23.81,
      24.44,
      brick,
      MAT_BOTTA,
      iron,
    );

    g.box(
      f,
      -9 + side * 18.48,
      -22.64,
      28.84,
      44.66,
      14.91,
      23.53,
      brick,
      MAT_BOTTA,
      slate,
    );
    g.box(
      f,
      -9 + side * 18.48,
      -22.64,
      29,
      44.82,
      23.53,
      23.81,
      basalt,
      MAT_STEEL,
    );
    g.box(
      f,
      -9 + side * 19.31,
      -12.43,
      18.98,
      24.33,
      23.81,
      30.4,
      brick,
      MAT_BOTTA,
      slate,
    );
    g.box(
      f,
      -9 + side * 19.31,
      -12.43,
      19.24,
      24.54,
      30.4,
      30.61,
      iron,
      MAT_STEEL,
    );
    for (let j = 0; j < 7; j++) {
      const x = -9 + side * (14 + j * 2);
      // Recessed iron window surround (brick front is at y = -24.595) so the
      // glass pane sits cleanly inside the jambs without floating forward.
      for (const s of [-1, 1]) {
        g.box(f, x + s * 0.28, -24.68, 0.16, 0.56, 25.37, 27.9, iron, MAT_STEEL);
      }
      g.box(f, x, -24.68, 0.4, 0.56, 25.37, 25.53, iron, MAT_STEEL);
      g.box(f, x, -24.68, 0.4, 0.56, 27.74, 27.9, iron, MAT_STEEL);
      g.panel(
        f,
        [x - 0.2, -24.78, 25.53],
        [x + 0.2, -24.78, 25.53],
        [x + 0.2, -24.78, 27.74],
        [x - 0.2, -24.78, 27.74],
        glass,
        MAT_GLASS_MOD,
      );
    }
    g.box(
      f,
      -9 + side * 8.94,
      -8.5,
      1.45,
      15.48,
      15.07,
      30.15,
      iron,
      MAT_STEEL,
    );
    for (let i = 0; i < 5; i++) {
      g.box(
        f,
        -9 + side * (8 + i * 5.45),
        -46.92,
        0.18,
        3.7,
        15.09,
        15.22,
        slate,
        MAT_STEEL,
      );
    }
  }
  g.box(f, -9, -6.33, 15.8, 11.55, 15.08, 30.06, glass, MAT_GLASS_MOD);
  g.box(f, -9, -9.18, 15.65, 4, 30.06, 30.24, iron, MAT_STEEL);
  turret(g, f);
  for (const [word, x, z] of [
    ["SF", -38, 19.23],
    ["MO", -33.58, 20.62],
    ["MA", -30.22, 18.21],
  ] as const) {
    lettering(
      (points) => {
        const [a, b, c, d] = points.map(([u, v]): Vec3 => [u, -45.16, v]);
        g.panel(f, a, b, c, d, stone, MAT_EMISSIVE);
      },
      word,
      x,
      z,
      4.05,
      1.85,
    );
  }
}

// The arcade opens onto the pedestrian crossing to Yerba Buena Gardens.
function forecourt(g: GeoBuilder, f: LocalFrame) {
  const pavement: RGB = [0.57, 0.54, 0.51];
  g.box(
    f,
    -9,
    -51.45,
    65.8,
    3.54,
    -1,
    0.76,
    pavement,
    MAT_STONE,
    pavement,
    MAT_BOTTA,
  );
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const x = -9 + side * (6.52 + 6.5 * i);
      g.box(
        f,
        x,
        -44.5,
        5.82,
        0.76,
        1.22,
        4.63,
        [0.76, 0.086, 0.032],
        MAT_STONE,
      );
      for (let j = -1; j <= 1; j++)
        g.box(
          f,
          x + j * 1.94,
          -45.54,
          0.175,
          0.28,
          1.03,
          4.94,
          iron,
          MAT_STEEL,
        );
      g.box(f, x, -45.17, 5.8, 0.24, 5.2, 5.43, light, MAT_EMISSIVE);
    }
  }
  g.box(f, -9, -46.67, 10.1, 2.62, 4.63, 4.89, iron, MAT_STEEL);
  g.box(f, -9, -48.31, 10.12, 0.22, 4.61, 4.79, light, MAT_EMISSIVE);
}

// The expansion bows over the Howard Street lobby. Follow its section
// in bands, leaving actual openings at the galleries and outdoor terrace.
function expansion(g: GeoBuilder, f: LocalFrame) {
  const pearl: RGB = [0.94, 0.95, 0.99];
  const facade = (x: number, z: number): Vec3 => {
    const bow = 4.8 * Math.sin((Math.PI * (x + 42)) / 108);
    const slope = Math.max(0, z - 39) * 0.24;
    const fold =
      0.28 * Math.sin(0.16 * x + 0.4 * z) +
      0.17 * Math.sin(0.23 * x - 0.62 * z);
    // Glazing flares open at one end of each of the upper galleries.
    const across = (x + 42) / 108;
    const foldHeight =
      z === 39.65
        ? 1.85 * Math.sin(2 * Math.PI * across)
        : z === 36
          ? -1.4 * Math.cos(2 * Math.PI * across)
          : z >= 44.7 && z < 57
            ? 1.08 * Math.sin(5.1 * across + z * 0.23)
            : 0;
    return [
      x,
      26 + bow - slope + fold,
      z + foldHeight * Math.sin(across * Math.PI) * 0.74,
    ];
  };
  type Band = [number, number, ...[number, number][]];
  const bands: Band[] = [
    [8.7, 11.6],
    [11.6, 14.3, [20, 25]],
    [14.3, 19],
    [19, 22.2, [-22, -18], [34, 40]],
    [22.2, 27.1],
    [27.1, 30.4, [-22, -18], [28, 36]],
    [30.4, 36],
    [36, 39.65, [-11, 19], [39, 65]],
    [39.65, 44.7],
    [44.7, 47.2, [-38, 2], [13, 61]],
    [47.2, 49.2],
    [49.2, 51.6, [-33, 55]],
    [51.6, 53.7],
    [53.7, 56.2, [-19, 4], [23, 51]],
    [56.2, 57.3],
  ];
  const panel = (a: Vec3, b: Vec3, c: Vec3, d: Vec3) =>
    g.panel(f, a, b, c, d, pearl, MAT_RIPPLE);
  // Use the same vertices on both sides of every horizontal joint.
  // A window jamb in just one band would leave a gap in the curved skin.
  const seams = new Set<number>([5, 9]);
  for (let x = -42; x <= 66; x += 3) seams.add(x);
  for (const [, , ...slots] of bands) {
    for (const x of slots.flat()) seams.add(x);
  }
  const cuts = [...seams].sort((a, b) => a - b);
  for (const [low, high, ...slots] of bands) {
    if (low >= 8.7 && high <= 30.4) slots.push([5, 9]);
    for (let i = 1; i < cuts.length; i++) {
      const a = cuts[i - 1],
        b = cuts[i];
      const opening = slots.some(([x0, x1]) => a >= x0 && b <= x1);
      const bottomA = facade(a, low),
        bottomB = facade(b, low);
      const topA = facade(a, high),
        topB = facade(b, high);
      if (!opening) panel(bottomB, bottomA, topA, topB);
      else {
        const inner = (v: Vec3): Vec3 => [
          v[0],
          v[1] - (low === 36 ? 2.7 : 0.42),
          v[2],
        ];
        g.panel(
          f,
          inner(bottomB),
          inner(bottomA),
          inner(topA),
          inner(topB),
          glass,
          MAT_GALLERY,
        );
        const verticalSlot = low < 30.4 && a >= 5 && b <= 9;
        if (!verticalSlot || low === 8.7)
          panel(bottomA, inner(bottomA), inner(bottomB), bottomB);
        if (!verticalSlot || high === 30.4)
          panel(topB, inner(topB), inner(topA), topA);
        if (slots.some(([x]) => a === x))
          panel(bottomA, topA, inner(topA), inner(bottomA));
        if (slots.some(([, x]) => b === x))
          panel(bottomB, inner(bottomB), inner(topB), topB);
        if (low === 36)
          g.panel(
            f,
            bottomA,
            bottomB,
            [b, bottomB[1], bottomB[2] + 1.16],
            [a, bottomA[1], bottomA[2] + 1.16],
            slate,
            MAT_GLASS_MOD,
          );
      }
      if (high === 57.3)
        g.panel(f, topA, [a, 5, high], [b, 5, high], topB, slate, MAT_STEEL);
    }
    // Return the facade onto Howard and the alley. Long horizontal
    // strips frame the top three gallery floors.
    for (const end of [-42, 66]) {
      const front = facade(end, low),
        back = facade(end, high);
      const reveal =
        low === 44.7 ||
        low === 49.2 ||
        low === 53.7 ||
        low === 36 ||
        low === 11.6;
      const left: Vec3 = [end, 0, low],
        right: Vec3 = [end, 0, high];
      if (!reveal) g.panel(f, left, front, back, right, pearl, MAT_STONE);
      else {
        panel(left, [end, 4, low], [end, 4, high], right);
        g.panel(
          f,
          [end, 4, low],
          [end, 18, low],
          [end, 18, high],
          [end, 4, high],
          glass,
          MAT_GALLERY,
        );
        panel([end, 18, low], front, back, [end, 18, high]);
      }
    }
    // From Third Street, the top of the expansion dips just behind
    // the skylight. The two upper galleries run uphill to Howard.
    const street = (x: number, z: number): Vec3 => {
      const crest = Math.min(1, Math.max(0, (z - 30) / 14));
      const lift = crest * (Math.abs(x + 9) / 12 - 2.75);
      return [x, 0, z + lift * Math.sin(((x + 42) * Math.PI) / 108)];
    };
    const windows =
      low === 44.7
        ? [-32, 19]
        : low === 49.2
          ? [-26, 39]
          : low === 53.7
            ? [-3, 34]
            : undefined;
    for (const [a, b] of [
      [-42, -32],
      [-32, -26],
      [-26, -9],
      [-9, -3],
      [-3, 19],
      [19, 34],
      [34, 39],
      [39, 66],
    ]) {
      const opening = windows && a >= windows[0] && b <= windows[1];
      const lowerA = street(a, low),
        lowerB = street(b, low);
      const upperA = street(a, high),
        upperB = street(b, high);
      g.panel(
        f,
        lowerA,
        lowerB,
        upperB,
        upperA,
        opening ? glass : pearl,
        opening ? MAT_GALLERY : MAT_STONE,
      );
      if (high === 57.3) {
        g.panel(
          f,
          upperA,
          [a, 5, high],
          [b, 5, high],
          upperB,
          slate,
          MAT_STEEL,
        );
      }
    }
  }
  g.box(f, 12, 12.5, 107.52, 24.71, -1, 8.7, glass, MAT_GALLERY, iron);
  for (let i = 0; i < 6; i++) {
    g.box(f, 66.4, 2 + i * 4.44, 0.54, 0.56, 0, 8.69, pearl);
    g.box(
      f,
      66.37,
      4.15 + i * 4.44,
      0.18,
      3.47,
      8.2,
      8.46,
      light,
      MAT_EMISSIVE,
    );
  }
  const logo: RGB = [0.86, 0.074, 0.034];
  for (const [word, y, z] of [
    ["SF", 2, 18.18],
    ["MO", 5.6, 19.48],
    ["MA", 8.9, 17.19],
  ] as const) {
    lettering(
      (points) => {
        const [a, b, c, d] = points.map(([u, v]): Vec3 => [66.23, u, v]);
        g.panel(f, a, b, c, d, logo, MAT_EMISSIVE);
      },
      word,
      y,
      z,
      3.26,
      1.76,
    );
  }
  // Living wall on the outdoor sculpture terrace along the east facade.
  const garden: RGB = [0.17, 0.39, 0.165];
  g.box(f, 18.3, 34.82, 51, 7.55, -1.3, 10.8, pearl, MAT_STONE, slate);
  g.box(f, 18.3, 38.47, 50.86, 0.6, 10.8, 16.79, slate, MAT_STEEL);
  for (let j = 0; j < 2; j++) {
    for (let i = 0; i < 21; i++) {
      const x = -5.65 + 2.39 * i;
      g.box(
        f,
        x,
        37.66,
        2.16,
        1.54 + 0.115 * Math.sin(x + j),
        11 + j * 2.8,
        13.56 + j * 2.8,
        garden,
        MAT_FOLIAGE,
      );
    }
  }
  for (const x of [-3, 12, 28, 39]) {
    g.box(f, x, 34.53, 3.3, 1.25, 10.8, 11.31, iron, MAT_STEEL, stone);
  }
  // Mechanical screens and skylights behind the parapet.
  for (let i = 0; i < 3; i++) {
    const x = -23 + i * 32;
    g.box(f, x, 11, 27, 11, 57.31, 58.8, slate, MAT_STEEL, iron);
    for (let j = -3; j < 4; j++) {
      g.box(
        f,
        x + j * 3.48,
        10.8,
        2.81,
        8.7,
        58.8,
        59.4,
        slate,
        MAT_STEEL,
        glass,
        MAT_GLASS_MOD,
      );
    }
  }
}

// The PCI construction survey shows a four-storey podium and two
// staggered wings, with a six-sided crown at Third and Howard.
function hotel(g: GeoBuilder, f: LocalFrame) {
  const panel: RGB = [0.81, 0.8, 0.77];
  const base: Point[] = [
    [28.8, -48.6],
    [61.5, -48.6],
    [66.7, -43.4],
    [66.7, -0.62],
    [28.8, -0.62],
  ];
  g.prism(f, base, -1, 15, panel, MAT_PRECAST, slate, MAT_STONE);
  g.box(f, 44.2, -49.16, 27, 0.59, 1, 6.7, glass, MAT_GALLERY);
  g.box(f, 44.2, -50, 24.7, 4.3, 5.23, 5.65, slate, MAT_STEEL);
  const high: Point[] = [
    [49, -47],
    [61.3, -47],
    [65.25, -43.05],
    [65.25, -27.9],
    [49, -27.9],
  ];
  g.prism(f, high, 15, 90.3, panel, MAT_PRECAST, slate, MAT_STONE);
  g.box(f, 40.12, -37.75, 17.35, 17.94, 15, 81.3, panel, MAT_PRECAST, slate);
  g.box(f, 56.54, -15.9, 16.83, 23.5, 15, 84.3, panel, MAT_PRECAST, slate);
  for (const x of [32.04, 35.7, 39.7, 43.7, 47.6, 49.7, 53.4, 57.4, 61.26]) {
    const tall = x > 49;
    const top = tall ? 90.04 : 81.05;
    g.box(
      f,
      x,
      tall ? -47.21 : -46.94,
      0.63,
      0.99,
      15.1,
      top,
      panel,
      MAT_STONE,
    );
  }
  for (const y of [
    -42.6, -38.9, -35, -31, -28.6, -26.98, -23.6, -19.7, -15.8, -11.9, -8,
    -4.78,
  ])
    g.box(
      f,
      y < -28 ? 65.42 : 65.12,
      y,
      0.99,
      0.56,
      15.15,
      y < -28 ? 90.1 : 84.1,
      panel,
    );
  g.box(f, 57.06, -37.6, 13.44, 16.41, 90.3, 96, panel, MAT_STONE, slate);
  g.box(f, 57, -36, 8.1, 8.5, 96, 97.6, slate, MAT_STEEL);
  g.box(f, 40, -37.5, 11.7, 8, 81.3, 83, slate, MAT_STEEL);
  for (let i = 0; i < 3; i++) {
    g.box(f, 56.3, -10 - i * 6, 9.1, 4.1, 84.3, 85.5, slate, MAT_STEEL);
  }
}

function build(g: GeoBuilder) {
  const f = g.frame(-122.40062, 37.78592, -45.5);
  thirdStreet(g, f);
  forecourt(g, f);
  expansion(g, f);
  hotel(g, f);
}

export const sfmoma: [string, (g: GeoBuilder) => void][] = [["SFMOMA", build]];
