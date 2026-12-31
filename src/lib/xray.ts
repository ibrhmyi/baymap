import type { Site } from "./catalog";
import { orgBrandPalette } from "./colors";
/**
 * The colour a floor is lit in. Tenants sharing one see the light of the
 * first of them, so a legend must ask for the floor, not for the company.
 */
export function floorHex(
  tenants: Pick<Site["tenants"][number], "org" | "floors" | "wholeBuilding">[],
  floor: number,
) {
  const holder = tenants.find((t) => t.wholeBuilding || t.floors.includes(floor));
  return holder && orgBrandPalette(holder.org).hex;
}
// The hand-built towers and close-up office glass use the same tenant lights.
// Two tenants may share a level. The chosen one takes precedence.
export function floorLights(site: Site, active?: string) {
  // A white brand mark can otherwise be as bright as the selected floor, so
  // the others step back behind a chosen one.
  const lights = new Float32Array(64 * 4);
  const chosen = site.tenants.find((t) => t.orgId === active);
  // Some companies' sources say how many floors they have, or that they have
  // the building, but not which floors. Leave the tower unlit for them:
  // a neighbour's light would read as theirs.
  if (chosen && !chosen.floors.length) return lights;
  // Every other floor turns its own lamps down (alpha below 0, or a
  // neighbour's .33), so the chosen floors are the ones with somebody in.
  if (chosen) for (let i = 3; i < lights.length; i += 4) lights[i] = -1;
  for (const tenant of site.tenants) {
    const selected = tenant.orgId === active;
    const rgb = orgBrandPalette(tenant.org).rgb;
    for (const floor of tenant.floors) {
      const i = 4 * (floor - 1);
      if (floor < 1 || floor > 64 || (lights[i + 3] > 0 && !selected)) continue;
      lights.set(selected ? [1, 1, 1, 1] : [...rgb.map(c => c / 255), chosen ? .33 : .94], i);
    }
  }
  return lights;
}
