import { buildDeYoung } from "./deYoung";
import { buildPalaceOfFineArts } from "./palace";
import { buildSutroTower } from "./sutroTower";
import type { GeoBuilder, RGB, Vec3 } from "./landmarks3d";
import {
  MAT_BEAUX_WIN,
  MAT_FOLIAGE,
  MAT_GLASS_MOD,
  MAT_MEADOW,
  MAT_PV,
  MAT_STEEL,
  MAT_STONE,
  MAT_WATER,
} from "./materials";

export { lagoonReflection } from "./lagoon";

export const westernLandmarks: [string, (g: GeoBuilder) => void][] = [
  ["Palace of Fine Arts", buildPalaceOfFineArts],
  ["Music Concourse", buildMusicConcourse],
  ["de Young", buildDeYoung],
  ["Cal Academy", buildCalAcademy],
  ["Sutro Tower", buildSutroTower],
];

function buildMusicConcourse(g: GeoBuilder) {
  const f = g.frame(-122.46745, 37.77055, 42);
  const limestone: RGB = [0.6, 0.56, 0.48];
  const lawn: RGB = [0.19, 0.34, 0.18];
  g.prism(
    f,
    [
      [-114, -20],
      [-100, -40],
      [82, -40],
      [124, 11],
      [84, 60],
      [-100, 60],
      [-114, 45],
    ],
    -2,
    0.8,
    [0.24, 0.25, 0.22],
    MAT_STONE,
    lawn,
    MAT_FOLIAGE,
  );
  g.box(f, -9, 11, 202, 8, 0.81, 1.09, limestone);
  g.box(f, 0, 11, 8, 93, 0.84, 1.27, limestone);
  for (const x of [-51, 0, 51]) {
    const r = x === 0 ? 12 : 7.2;
    g.cylinder(f, x, 11, r, r, 0.84, r, r, 1.5, 24, limestone);
    g.cylinder(
      f,
      x,
      11,
      r * 0.66,
      r * 0.66,
      1.5,
      r * 0.66,
      r * 0.66,
      2.1,
      24,
      limestone,
      MAT_STONE,
      [0.25, 0.47, 0.54],
      MAT_WATER,
    );
    g.cylinder(f, x, 11, 1.2, 1.2, 2.1, 0.55, 0.55, 5.3, 8, [0.82, 0.87, 0.83], MAT_STEEL);
  }
  // Spreckels Temple of Music, facing the fountains.
  g.box(f, -111, 11, 11, 58, 1.12, 7.4, limestone);
  g.box(f, -108, 11, 13, 25, 1.15, 13, limestone);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++)
      g.cylinder(f, -104.8, 11 + side * (14 + 3.4 * i), 0.65, 0.65, 1, 0.52, 0.52, 7.5, 8, limestone);
    g.box(f, -105, 11 + side * 21.5, 5, 16, 7.5, 8.5, limestone);
  }
  g.box(f, -101.3, 11, 0.96, 20, 1.25, 11.8, [0.16, 0.15, 0.15]);
  g.gableRoof(f, -108, 11, 14, 27, 13, 3.1, limestone, limestone, MAT_STONE);
}

function buildCalAcademy(g: GeoBuilder) {
  const f = g.frame(-122.46609, 37.76983, 42);
  const glass: RGB = [0.34, 0.52, 0.66];
  const steel: RGB = [0.77, 0.82, 0.85];
  const meadow: RGB = [0.39, 0.54, 0.24];
  const skylight: RGB = [0.62, 0.8, 0.88];

  g.box(f, 0, 0, 170, 117, -1, 1.4, [0.32, 0.33, 0.31]);
  g.box(f, 0, 0, 144, 88, 1.4, 13.5, glass, MAT_GLASS_MOD);
  for (const side of [-1, 1]) {
    for (let x = -72; x <= 72; x += 9) g.box(f, x, side * 46, 0.56, 0.56, 1.4, 13.5, steel, MAT_STEEL);
    g.box(f, side * 51, 44.6, 32, 1.8, 1.41, 12.8, [0.8, 0.78, 0.71], MAT_BEAUX_WIN);
    g.box(f, side * 9, 47.2, 16, 5, 1.42, 7.7, glass, MAT_GLASS_MOD, steel);
  }
  g.box(f, 0, 0, 162, 105, 13.5, 14.15, steel, MAT_STEEL, [0.28, 0.42, 0.54], MAT_PV);
  g.box(f, 0, 0, 146, 89, 14.15, 15.2, steel, MAT_STEEL, meadow, MAT_MEADOW);
  // A shallow bell profile joins the seven hills to the meadow with
  // horizontal tangents at both the base and summit.
  for (const [cx, cy, rise, radius] of [
    [-36, 0, 11.8, 30],
    [36, 0, 11.8, 30],
    [-60, 29, 4.5, 15],
    [0, 29, 5.4, 15],
    [60, 29, 4.5, 15],
    [-55, -27, 5, 17],
    [55, -27, 5, 17],
  ]) {
    const height = (r: number) => 15.16 + (rise * (1 + Math.cos((Math.PI * r) / radius))) / 2;
    const at = (r: number, i: number): Vec3 => {
      const a = (i * Math.PI) / 12;
      return [cx + r * Math.cos(a), cy + r * Math.sin(a), height(r)];
    };
    for (let ring = 0; ring < 9; ring++) {
      const a = (ring * radius) / 9;
      const b = ((ring + 1) * radius) / 9;
      for (let i = 0; i < 24; i++)
        g.panel(f, at(a, i), at(b, i), at(b, i + 1), at(a, i + 1), meadow, MAT_MEADOW);
    }
    if (cy !== 0) continue;
    for (let ring = 0; ring < 4; ring++) {
      const count = Math.max(1, ring * 6);
      for (let i = 0; i < count; i++) {
        const [x, y, z] = at(ring * 4.8, (i * 24) / count);
        g.cylinder(f, x, y, 1.48, 1.48, z - 1.36, 1.33, 1.33, z + 0.76, 8, steel, MAT_STEEL, skylight);
        g.cylinder(f, x, y, 1.02, 1.02, z + 0.76, 1, 1, z + 0.99, 8, glass, MAT_STEEL, glass, MAT_STEEL);
      }
    }
  }
  // The piazza's concave glass canopy slopes into an open central court.
  g.box(f, 0, 0, 26, 29, 15.2, 15.38, [0.12, 0.18, 0.23]);
  for (let i = 0; i < 32; i++) {
    const corner = (j: number, r: number): Vec3 => {
      const a = (j * Math.PI) / 16;
      const scale = r / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
      return [scale * Math.cos(a), scale * Math.sin(a) * 1.12, 15.45 + r * r * 0.019];
    };
    g.panel(f, corner(i, 3), corner(i, 13), corner(i + 1, 13), corner(i + 1, 3), skylight, MAT_STEEL);
    g.lineLngLat(
      [...g.lngLatAt(f, corner(i, 3)[0], corner(i, 3)[1]), 15.7],
      [...g.lngLatAt(f, corner(i, 13)[0], corner(i, 13)[1]), 18.75],
      steel,
    );
  }
}

// 14. SUTRO TOWER — Exact 298m Twin Peaks 3-Legged Red & White Tripod
// =========================================================================
