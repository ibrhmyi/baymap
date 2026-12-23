import type { Point } from "./catalog";

// Two-line lettering on the roof. Stroke rectangles also let us
// map each letter on the entry sign to the curved glass behind it.
type Stroke = [number, number, number, number, number?];
const letters: Record<string, Stroke[]> = {
  F: [
    [0, 0, 1, 7],
    [1, 6, 5, 7],
    [1, 3, 4, 4],
  ],
  M: [
    [0, 0, 1, 7],
    [1.93, 3, 2.58, 7, -.93],
    [2.42, 3, 3.07, 7, .93],
    [4, 0, 5, 7],
  ],
  G: [
    [0, 0, 1, 7],
    [1, 0, 5, 1],
    [1, 6, 5, 7],
    [4, 1, 5, 4],
    [2, 3, 4, 4],
  ],
  I: [
    [0, 0, 5, 1],
    [0, 6, 5, 7],
    [2, 1, 3, 6],
  ],
  O: [
    [0, 1, 1, 6],
    [1, 0, 4, 1],
    [4, 1, 5, 6],
    [1, 6, 4, 7],
  ],
  L: [
    [0, 0, 1, 7],
    [1, 0, 5, 1],
  ],
  P: [
    [0, 0, 1, 7],
    [1, 6, 5, 7],
    [4, 4, 5, 6],
    [1, 3, 5, 4],
  ],
  K: [
    [0, 0, 1, 7],
    [1, 3, 2, 4],
    [4, 0, 5, 3, -3],
    [1, 4, 2, 7, 3],
  ],
  C: [
    [0, 0, 1, 7],
    [1, 0, 5, 1],
    [1, 6, 5, 7],
  ],
  H: [
    [0, 0, 1, 7],
    [1, 3, 4, 4],
    [4, 0, 5, 7],
  ],
  A: [
    [0, 0, 1, 6],
    [1, 6, 4, 7],
    [4, 0, 5, 6],
    [1, 3, 4, 4],
  ],
  S: [
    [0, 0, 5, 1],
    [4, 1, 5, 3],
    [0, 3, 5, 4],
    [0, 4, 1, 6],
    [0, 6, 5, 7],
  ],
  E: [
    [0, 0, 1, 7],
    [1, 0, 5, 1],
    [1, 3, 4, 4],
    [1, 6, 5, 7],
  ],
  N: [
    [0, 0, 1, 7],
    [3, 0, 4, 7, -2],
    [4, 0, 5, 7],
  ],
  T: [
    [0, 6, 5, 7],
    [2, 0, 3, 6],
  ],
  R: [
    [0, 0, 1, 7],
    [1, 6, 5, 7],
    [4, 4, 5, 6],
    [1, 3, 5, 4],
    [4, 0, 5, 3, -2],
  ],
};

export function lettering(
  paint: (points: Point[]) => void,
  text: string,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const advance = w / (6 * text.length - 1);
  for (const letter of text) {
    for (const [left, bottom, right, top, slant = 0] of letters[letter]) {
      const corner = (u: number, v: number): Point => [
        x + u * advance,
        y + (v * h) / 7,
      ];
      paint([
        corner(left, bottom),
        corner(right, bottom),
        corner(right + slant, top),
        corner(left + slant, top),
      ]);
    }
    x += 6 * advance;
  }
}
