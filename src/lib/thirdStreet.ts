import type { Point } from "./catalog";

// SHoP's two Third Street buildings share a pair of glazed bridges over
// Pierpoint Lane. Model the west-facing Commons and the returns facing
// the lane. The surveyed footprint rings have opposite winding.
export const thirdStreet = new Map([
  ["b-1455-3rd-st", { north: true, bearing: 67 }],
  ["b-1515-3rd-st", { north: false, bearing: 110 }],
]);

export function foldingPanels(
  north: boolean,
  heading: number,
  span: number,
  bays: number,
  floors: number,
  visit: (floor: number, start: number, halfWidth: number, depth: number) => void,
) {
  if (span < 20 || floors < 2) return;
  const side = north ? -1 : 1;
  const west = side * Math.sin(heading) > 0.9;
  const lane = Math.cos(heading) < -0.9;
  if (!west && !lane) return;
  for (let floor = 1; floor < floors - 1; floor++) {
    for (let bay = 0; bay < bays; bay++) {
      // A staggered pattern of pairs of leaves hinged at the middle.
      const pattern = (floor * 13 + bay * 7 + Math.floor(floor / 2) * bay) % 19;
      if (pattern > (west ? 7 : 4)) continue;
      const width = span / bays / 3;
      const start = (3 * bay + (pattern % 2)) * width;
      visit(floor, start, width, side * (0.42 + 0.05 * pattern));
    }
  }
}

// Approximate landings from the SF Planning drawings, levels 4 and 6.
// Both spans extend just inside the glazing, hiding the mitered ends.
export const pierpointBridges: { from: Point; to: Point; height: number }[] = [
  {
    from: [-122.389035, 37.769918],
    to: [-122.389115, 37.769675],
    height: 14,
  },
  {
    from: [-122.38899, 37.769922],
    to: [-122.388766, 37.769695],
    height: 23,
  },
];
