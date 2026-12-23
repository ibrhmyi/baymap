import type { Point } from "./catalog";

// Approximate upper floor outlines in metres from First & Howard, based on
// STUDIOS' aerial and roof deck photos (https://studios.com/foundry-square.html).
// x runs southeast along Howard. y runs southwest along First.
type Pavilion = {
  west: number;
  east: number;
  north: number;
  south: number;
  bearing: number;
  // Recessed lobby on the short facade facing Howard.
  lobby: Point;
  plazaDepth: number;
};

export const foundrySquare = new Map<string, Pavilion>([
  [
    "b-400-howard-st",
    {
      west: -64,
      east: -18,
      north: -96,
      south: -39,
      bearing: 3,
      lobby: [-23, -36],
      plazaDepth: 21,
    },
  ],
  [
    "b-405-howard-st",
    {
      west: 9,
      east: 89,
      north: -97,
      south: -39,
      bearing: 87,
      lobby: [18, -36.1],
      plazaDepth: 21,
    },
  ],
  [
    "b-505-howard-st",
    {
      west: 10,
      east: 57,
      north: 31,
      south: 78,
      bearing: 177,
      lobby: [19.5, 22.2],
      plazaDepth: 11,
    },
  ],
  [
    "b-500-howard-st",
    {
      west: -64,
      east: -18,
      north: 31,
      south: 69,
      bearing: -87,
      lobby: [-22.5, 21.7],
      plazaDepth: 11,
    },
  ],
]);

export function howardPoint(x: number, y: number): Point {
  return [
    -122.396005 + ((x - y) * Math.SQRT1_2) / 88000,
    37.7885 - ((x + y) * Math.SQRT1_2) / 111195,
  ];
}
