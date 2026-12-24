import { calAcademy } from "./calAcademy";
import { buildDeYoung } from "./deYoung";
import { buildPalaceOfFineArts } from "./palace";
import { buildSutroTower } from "./sutroTower";
import type { GeoBuilder } from "./landmarks3d";

export { lagoonReflection } from "./lagoon";

export const westernLandmarks: [string, (g: GeoBuilder) => void][] = [
  ["Palace of Fine Arts", buildPalaceOfFineArts],
  ["de Young", buildDeYoung],
  ...calAcademy,
  ["Sutro Tower", buildSutroTower],
];
