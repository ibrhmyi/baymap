import { calAcademy } from "./calAcademy";
import { buildDeYoung } from "./deYoung";
import { buildPalaceOfFineArts } from "./palace";
import { buildSutroTower } from "./sutroTower";
import type { GeoBuilder, RGB } from "./landmarks3d";
import {
  MAT_FOLIAGE,
  MAT_STEEL,
  MAT_STONE,
  MAT_WATER,
} from "./materials";

export { lagoonReflection } from "./lagoon";

export const westernLandmarks: [string, (g: GeoBuilder) => void][] = [
  ["Palace of Fine Arts", buildPalaceOfFineArts],
  ["Music Concourse", buildMusicConcourse],
  ["de Young", buildDeYoung],
  ...calAcademy,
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

// 14. SUTRO TOWER — Exact 298m Twin Peaks 3-Legged Red & White Tripod
// =========================================================================
