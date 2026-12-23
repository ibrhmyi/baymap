import type { Point } from "./catalog";

export const TOWNSEND = "b-510-townsend-st";

// Local metres along the I-280 ramp (southeast) and Townsend (southwest).
// Upper levels approximated from the architect's section and roof deck.
// https://studios.com/510-townsend-street.html
export function townsendPoint(x: number, y: number): Point {
  return [
    -122.40030085 + ((x - y) * Math.SQRT1_2) / 88000,
    37.7736483 - ((x + y) * Math.SQRT1_2) / 111195,
  ];
}
