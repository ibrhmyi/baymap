import { civicPlaza } from "./civicPlaza";
import type { GeoBuilder, RGB } from "./landmarks3d";
import {
  MAT_ARCADE,
  MAT_BEAUX_WIN,
  MAT_DRUM,
  MAT_EMISSIVE,
  MAT_GLASS_MOD,
  MAT_LIGHTWELL,
  MAT_STEEL,
  MAT_STONE,
  MAT_WASH,
} from "./materials";

// =========================================================================
// 4. SAN FRANCISCO CITY HALL
// Polk Street elevation and dome proportions from the City Hall docent
// guide (pp. 5–6). Local +x faces the plaza. The spire is 307 ft 6 in.
function buildCityHall(g: GeoBuilder) {
  const f = g.frame(-122.41923, 37.77928, 8);
  const granite: RGB = [0.82, 0.78, 0.71];
  const trim: RGB = [0.97, 0.91, 0.79];
  const slate: RGB = [0.26, 0.31, 0.38];
  const bronze: RGB = [0.37, 0.3, 0.23];
  const gold: RGB = [1, 0.71, 0.28];
  const light: RGB = [1, 0.86, 0.57];

  g.box(f, 0, 0, 90, 126, 0.1, 1.6, granite);
  g.box(f, 0, 0, 84, 122, 1.6, 24.5, granite, MAT_BEAUX_WIN, slate);
  g.box(f, 0, 0, 86, 124, 7, 7.7, trim);
  g.box(f, 0, 0, 87, 125, 23.6, 25.1, trim);
  g.box(f, 0, 0, 85, 123, 25.1, 28.5, granite, MAT_BEAUX_WIN);
  g.frustum(f, 0, 0, 84, 122, 28.5, 70, 108, 31.6, slate, MAT_STEEL);
  for (const side of [-1, 1]) {
    // North and South Light Courts. The long skylights run across
    // the block under leaded ridges and transverse steel glazing bars.
    const court = 32 * side;
    g.box(f, 0, court, 37, 18, 31.5, 32.65, bronze);
    g.gableRoof(
      f,
      0,
      court,
      36,
      17,
      32.65,
      3.3,
      light,
      slate,
      MAT_STEEL,
      true,
      MAT_LIGHTWELL,
    );
    g.box(f, 0, court, 36.3, 0.42, 35.85, 36.15, bronze);
    for (let x = -18; x <= 18; x += 3) {
      for (const flank of [-1, 1]) {
        g.strutLngLat(
          [...g.lngLatAt(f, x, court + flank * 8.55), 32.7],
          [...g.lngLatAt(f, x, court), 36],
          0.11,
          bronze,
        );
      }
    }
    g.box(f, side * 34, 0, 0.45, 105, 31.55, 32.35, trim);
    g.box(f, 0, side * 53, 68.5, 0.55, 31.55, 32.48, trim);
    for (const end of [-1, 1]) {
      const y = 54 * end;
      g.box(f, 39 * side, y, 11, 16.6, 1.6, 26.4, granite, MAT_BEAUX_WIN);
      g.gableRoof(f, 39 * side, y, 12, 17.2, 26.4, 2.8, slate, trim, MAT_STONE);
      for (let i = 0; i < 7; i++)
        g.box(
          f,
          42 * side,
          end * (16.8 + i * 4.2),
          2.1,
          1.1,
          7.7,
          23.6,
          trim,
          MAT_WASH,
        );
      for (const vent of [24, 37, 47]) {
        g.box(
          f,
          side * 26,
          end * vent,
          5.5,
          3,
          31.45,
          32.75,
          bronze,
          MAT_STEEL,
          slate,
        );
        for (let rib = -2; rib <= 2; rib++)
          g.box(
            f,
            side * 26 + rib,
            end * vent,
            0.32,
            2.8,
            32.75,
            33.08,
            trim,
            MAT_STEEL,
          );
      }
    }

    // Three tall fanlights behind the paired portico columns.
    g.box(f, side * 46, 0, 5, 32, 1.8, 2.05, granite);
    for (let i = 1; i < 8; i++)
      g.box(
        f,
        side * (46.925 + i * 0.28),
        0,
        3.15 + i * 0.56,
        32 + i * 0.36,
        1.8 - i * 0.25,
        2.05 - i * 0.25,
        granite,
      );
    g.box(f, side * 44, 0, 9, 30, 2.05, 7.9, granite, MAT_BEAUX_WIN);
    g.box(f, side * 43, 0, 3, 30.5, 7.9, 25.6, granite);
    const x = side * 44.75;
    g.panel(
      f,
      [x, -12 * side, 8],
      [x, 12 * side, 8],
      [x, 12 * side, 24],
      [x, -12 * side, 24],
      trim,
      MAT_ARCADE,
    );
    for (const y of [-13.8, -11.8, -4, 4, 11.8, 13.8]) {
      g.cylinder(
        f,
        side * 47,
        y,
        0.96,
        0.96,
        7.9,
        0.8,
        0.8,
        24,
        10,
        trim,
        MAT_WASH,
      );
      g.box(f, side * 47, y, 1.8, 1.8, 24, 25, trim);
    }
    for (const entrance of [-8, 0, 8]) {
      g.box(
        f,
        side * 48.46,
        entrance,
        0.51,
        4.75,
        2.06,
        6.9,
        bronze,
        MAT_STEEL,
      );
      for (const door of [-1, 1]) {
        g.box(
          f,
          side * 48.96,
          entrance + door,
          0.16,
          1.7,
          2.08,
          5.94,
          light,
          MAT_EMISSIVE,
        );
      }
    }
    g.box(f, side * 41, 0, 16, 32, 25, 27.2, trim);
    g.gableRoof(f, side * 36, 0, 26, 32, 27.2, 7.6, slate, granite, MAT_STONE);
    for (const end of [-1, 1])
      g.strutLngLat(
        [...g.lngLatAt(f, 49.2 * side, 16 * end), 27.2],
        [...g.lngLatAt(f, 49.2 * side, 0), 34.8],
        0.45,
        trim,
        MAT_STONE,
      );
  }

  // Paired columns, urns and gilded bosses follow the sixteen bays.
  const tier = (
    bottom: number,
    top: number,
    radius: number,
    color: RGB,
    material = MAT_STONE,
    upper = radius,
  ) =>
    g.cylinder(
      f,
      0,
      0,
      radius,
      radius,
      bottom,
      upper,
      upper,
      top,
      48,
      color,
      material,
    );
  g.cylinder(f, 0, 0, 21, 21, 29, 21, 21, 36, 8, granite);
  tier(36, 38, 19.8, trim);
  tier(38, 51.5, 16.2, granite, MAT_DRUM);
  tier(51.5, 53.2, 19, trim);
  tier(53.2, 57.5, 16.6, granite);
  tier(54.2, 54.55, 16.78, gold, MAT_STEEL);
  tier(57.5, 58, 17.1, gold, MAT_STEEL);
  g.dome(
    f,
    0,
    0,
    16.3,
    16.3,
    58,
    19,
    12,
    32,
    slate,
    MAT_STEEL,
    gold,
    MAT_STEEL,
  );
  for (let i = 0; i < 16; i++) {
    const angle = (i * Math.PI) / 8;
    const x = Math.cos(angle),
      y = Math.sin(angle);
    for (const sign of [-1, 1]) {
      const cx = 17.7 * x - sign * 0.68 * y;
      const cy = 17.7 * y + sign * 0.68 * x;
      g.cylinder(
        f,
        cx,
        cy,
        0.56,
        0.56,
        38,
        0.47,
        0.47,
        50.4,
        8,
        trim,
        MAT_WASH,
      );
      g.cylinder(f, cx, cy, 0.5, 0.5, 50.4, 0.7, 0.7, 51.5, 8, trim);
    }
    g.cylinder(f, 18 * x, 18 * y, 0.69, 0.69, 53.2, 0.25, 0.25, 55.7, 8, trim);
    g.dome(f, 18 * x, 18 * y, 0.34, 0.34, 55.7, 0.67, 3, 8, gold, MAT_EMISSIVE);
    g.cylinder(
      f,
      16.45 * x,
      16.45 * y,
      0.58,
      0.58,
      53.2,
      0.58,
      0.58,
      57.7,
      8,
      trim,
    );
    // Gold leaf ornament between the ribs, following the dome's slope.
    const a = angle + Math.PI / 16;
    g.cylinder(
      f,
      11.6 * Math.cos(a),
      11.6 * Math.sin(a),
      1,
      1,
      70.5,
      0.15,
      0.15,
      73.9,
      8,
      gold,
      MAT_STEEL,
    );
  }

  // The glazed lantern sits inside a ring of slender bronze uprights.
  tier(76, 77.4, 5.4, bronze, MAT_STEEL, 4.2);
  tier(77.4, 78, 4.3, gold, MAT_STEEL);
  tier(78, 83.5, 2.3, light, MAT_EMISSIVE);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    g.cylinder(
      f,
      3.3 * Math.cos(a),
      3.3 * Math.sin(a),
      0.48,
      0.48,
      78,
      0.28,
      0.28,
      84.4,
      6,
      bronze,
      MAT_STEEL,
    );
  }
  tier(83.5, 84.5, 3.8, gold, MAT_STEEL);
  tier(84.5, 88.5, 3.4, slate, MAT_STEEL, 1.2);
  tier(88.5, 89.3, 1.45, gold, MAT_EMISSIVE);
  tier(89.3, 93.73, 0.82, gold, MAT_STEEL, 0.05);
}

// =========================================================================
// 15. ASIAN ART MUSEUM — Exact DataSF 200 Larkin St (+8.2°) Beaux-Arts Gallery
// =========================================================================
function buildAsianArtMuseum(g: GeoBuilder) {
  const f = g.frame(-122.41598, 37.78025, 8.2);
  const granite: RGB = [0.78, 0.77, 0.75];
  const graniteLight: RGB = [0.88, 0.87, 0.85];
  const glass: RGB = [0.34, 0.48, 0.62];

  // The former public library faces west onto Civic Center Plaza.
  const bronze: RGB = [0.22, 0.19, 0.16];
  const slate: RGB = [0.34, 0.36, 0.4];
  g.box(f, 0, 0, 105, 66, 0.25, 2.4, [0.2, 0.22, 0.26], MAT_STONE);
  g.box(f, 1, 0, 100, 58, 2.4, 23.1, granite, MAT_BEAUX_WIN, slate);
  for (const y of [-25, 25]) {
    g.box(f, -48, y, 10, 10, 2.4, 24, graniteLight, MAT_BEAUX_WIN, slate);
    g.box(f, -48, y, 11, 11, 23.8, 25.4, graniteLight, MAT_STONE, slate);
  }
  // Recessed bronze doors, broad steps and freestanding column shafts.
  for (let i = 0; i < 6; i++) {
    g.box(
      f,
      -57 + i * 0.87,
      0,
      0.87,
      33,
      0.25 + i * 0.51,
      0.76 + i * 0.51,
      granite,
      MAT_STONE,
    );
  }
  g.box(f, -51, 0, 4.6, 39.1, 2.4, 3.5, graniteLight, MAT_STONE);
  g.box(f, -49, 0, 1, 38, 3.5, 21.8, bronze, MAT_STONE);
  for (let i = -3; i <= 3; i++) {
    g.box(f, -49.8, i * 5.2, 1.25, 4.2, 3.55, 18.9, glass, MAT_GLASS_MOD);
    g.box(f, -50.6, i * 5.2, 0.9, 4.95, 9.7, 10.2, granite, MAT_STONE);
  }
  for (let i = 0; i < 8; i++) {
    const y = (i - 3.5) * 5.2;
    g.box(f, -51.8, y, 2.3, 2.3, 3.51, 4.8, graniteLight, MAT_STONE);
    g.cylinder(
      f,
      -51.8,
      y,
      0.97,
      0.97,
      4.8,
      0.76,
      0.76,
      20.1,
      12,
      graniteLight,
      MAT_STONE,
    );
    g.box(f, -51.8, y, 2.35, 2.35, 20.1, 21.1, graniteLight, MAT_STONE);
  }
  g.box(f, -51, 0, 5.4, 39.2, 21.1, 23.6, granite, MAT_STONE);
  g.box(f, 0, 0, 104, 59, 23.1, 24.8, graniteLight, MAT_STONE, slate);
  g.box(f, -51, 0, 6.6, 40.5, 23.61, 25.8, graniteLight, MAT_STONE, slate);
  // Skylights and parapets above the two galleries.
  g.box(f, 0, 0, 66, 30, 24.8, 31, glass, MAT_GLASS_MOD, graniteLight);
  for (const y of [-8, 8]) {
    g.frustum(f, 0, y, 57, 12, 31, 54, 6, 33, glass, MAT_GLASS_MOD);
    for (let x = -24; x <= 24; x += 6) {
      g.box(f, x, y, 0.36, 6.5, 32.8, 33.35, graniteLight, MAT_STONE);
    }
  }
}

export const civicCenter: [string, (g: GeoBuilder) => void][] = [
  ["City Hall", buildCityHall],
  ["Asian Art Museum", buildAsianArtMuseum],
  ["Civic Center Plaza", civicPlaza],
];
