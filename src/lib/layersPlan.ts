import type { Block } from "./visaPlan";

/**
 * The layers of 1090 Dr. Maya Angelou Lane along each front, from its left end
 * as seen from the street: how far out each floor stands. The fronts: Toni
 * Stone Crossing, Dr. Maya Angelou Lane, Mission Rock Square, the west side.
 * Known: layers that shift sideways against each other, and terraces cut away
 * from a curved corner. Which corner, and where each cut falls, are guesses.
 */
const CUT = 0.3;
export const isCut = (out: number) => out <= CUT;
export const LAYERS: Block[][] = [
  [
    { to: 0.3, steps: [[1, 0.5], [3, 1.4], [5, 2.6], [7, 0.8], [9, 2]] },
    { to: 0.62, steps: [[1, 0.5], [2, 1.4], [3, CUT], [5, 2.6], [7, 0.8], [9, 2]] },
    { to: 1, steps: [[1, 0.5], [3, 1.4], [4, 2.6], [5, CUT], [7, 0.8], [9, 2]] },
  ],
  [
    { to: 0.2, steps: [[1, 0.5], [3, 2.6], [4, 1.8], [5, CUT], [7, 2.8], [8, 1.4], [9, CUT]] },
    { to: 0.42, steps: [[1, 0.5], [2, 2.6], [3, CUT], [5, 1.8], [6, 2.8], [7, CUT], [9, 1.4]] },
    { to: 0.72, steps: [[1, 0.5], [3, 2.6], [4, 1.8], [5, CUT], [7, 2.8], [9, 1.4]] },
    { to: 1, steps: [[1, 0.5], [3, 2.6], [5, 1.8], [7, 2.8], [8, 1.4], [9, CUT]] },
  ],
  [
    { to: 0.24, steps: [[1, 0.5], [3, 2.6], [5, 1.8], [6, 2.8], [7, CUT], [9, 1.4]] },
    { to: 0.52, steps: [[1, 0.5], [2, 2.6], [3, CUT], [5, 1.8], [7, 2.8], [8, 1.4], [9, CUT]] },
    { to: 0.74, steps: [[1, 0.5], [3, 2.6], [4, 1.8], [5, CUT], [6, 2.8], [7, CUT], [9, 1.4]] },
    { to: 1, steps: [[1, 0.5], [3, 2.6], [4, 1.8], [5, CUT], [7, 2.8], [8, 1.4], [9, CUT]] },
  ],
  [
    { to: 0.4, steps: [[1, 0.5], [3, 0.8], [5, 2.2], [7, 1.2], [9, 2.4]] },
    { to: 0.7, steps: [[1, 0.5], [3, 0.8], [4, 2.2], [5, CUT], [7, 1.2], [9, 2.4]] },
    { to: 1, steps: [[1, 0.5], [3, 0.8], [5, 2.2], [7, 1.2], [8, 2.4], [9, CUT]] },
  ],
];

export const outAt = (plan: Block[], share: number, floor: number) => {
  const { steps } = plan.find(({ to }) => share <= to)!;
  return (steps.find(([top]) => floor < top) ?? steps[steps.length - 1])[1];
};
