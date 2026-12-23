import type { Point } from "./catalog";

// Opposite sides of Brannan. The frontages are the short side of the
// through-lot at 651 and the southeast wall of the old battery works.
export const BATTERY_WORKS = "b-888-brannan-st";
export const PLOW_WORKS = "b-651-brannan-st";
export const SECOND = "b-235-2nd-st";
export const MINNA = "b-142-minna-st";
export const PHELAN = "b-760-market-st";
export const FOLSOM = "b-633-folsom-st";
export const MONADNOCK = "b-685-market-st";

export function marketView(id: string): { bearing: number; wide?: number; center: Point } | undefined {
  // Face the curved east end from Grant, and the arch from Kearny.
  if (id === PHELAN)
    // From further off, a tower on Market covers half the front from there.
    // Turn to O'Farrell, where every floor runs the length of the block.
    return { bearing: -111, wide: -140, center: [-122.40521, 37.78659] as Point };
  if (id === MONADNOCK)
    return { bearing: 116, center: [-122.402929, 37.787771] as Point };
}

// Anchor the close-up halfway from the core to each Brannan entrance.
// A pivot at the core places the doors under the caption on long lots.
export function brannanView(id: string) {
  if (id === BATTERY_WORKS)
    return { bearing: -35, center: [-122.40527, 37.77181] as Point };
  if (id === PLOW_WORKS)
    return { bearing: 129, center: [-122.39979, 37.77536] as Point };
}

// Keep the glazing, concrete piers and cast iron spandrels on one grid.
export function windowBays(span: number, id?: string) {
  if (id === BATTERY_WORKS) return Math.max(1, Math.round(span / 5.75));
  if (id === PLOW_WORKS) return Math.max(1, Math.round(span / 5.25));
  if (id === SECOND) return Math.max(1, Math.round(span / 5.4));
  if (id === MINNA) return 3;
  if (id === FOLSOM) return Math.max(1, Math.round(span / 3.1));
  if (id === PHELAN) return Math.max(1, Math.round(span / 4.54));
  if (id === MONADNOCK) return Math.max(1, Math.round(span / 4.78));
  return Math.max(1, Math.round(span / 4.2));
}
