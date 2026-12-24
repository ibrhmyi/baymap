import { expect, test } from "vitest";
import maplibregl from "maplibre-gl";
import * as materials from "../src/lib/materials";
import { close, helpers, surf } from "../src/lib/closeMaterials";
import { buildLandmarkGeometry, SKYLINE, solidFrag } from "../src/lib/landmarks3d";

const drawn = (shader: string) =>
  new Set([...shader.matchAll(/mat == (\d+)/g)].map((match) => Number(match[1])));

test("the skyline wears only materials that load with it", () => {
  const { builder } = buildLandmarkGeometry(maplibregl.MercatorCoordinate, SKYLINE);
  const first = drawn(solidFrag());
  const missing = new Set<number>();
  for (let i = 13; i < builder.solid.length; i += 14) {
    const material = Math.round(builder.solid[i]);
    // Stone is what the shader falls back on.
    if (material !== materials.MAT_STONE && !first.has(material)) missing.add(material);
  }
  expect([...missing]).toEqual([]);
});

test("every material is drawn once the close-up ones have joined", () => {
  const all = drawn(solidFrag({ helpers, surf, close }));
  const missing = Object.entries(materials).filter(
    ([name, id]) => name.startsWith("MAT_") && id !== materials.MAT_STONE && !all.has(id as number),
  );
  expect(missing).toEqual([]);
});
