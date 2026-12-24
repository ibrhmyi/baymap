/**
 * The blocks of Visa's building at Mission Rock along each front, from its left
 * end as seen from the street: where one ends, as a share of the front, and how
 * far out it stands up to each floor. The fronts: park, bay, Toni Stone
 * Crossing, Bridgeview Way. visaFront.ts builds them, and visaTerraces.ts plants
 * the ledges. That the planting climbs from the park and the tower leaves the
 * fifth floor is known; the rest of the arrangement is a guess.
 */
export type Block = { to: number; steps: [number, number][] };

export const VISA_BLOCKS: Block[][] = [
  [
    { to: 0.2, steps: [[2, 3], [9, 1.6], [13, 0.4]] },
    { to: 0.45, steps: [[3, 3], [13, 0.2]] },
    { to: 0.72, steps: [[5, 2.8], [11, 1.3], [13, 0.2]] },
    { to: 1, steps: [[4, 3], [13, 1.6]] },
  ],
  [
    { to: 0.28, steps: [[13, 1.6]] },
    { to: 0.56, steps: [[5, 2], [13, 0.2]] },
    { to: 0.78, steps: [[3, 2], [8, 1.2], [13, 0.2]] },
    { to: 1, steps: [[2, 2], [9, 1.6], [13, 0.4]] },
  ],
  [
    { to: 0.3, steps: [[7, 1.4], [13, 0.2]] },
    { to: 0.55, steps: [[5, 2], [13, 0.9]] },
    { to: 0.78, steps: [[10, 0.2], [13, 1.2]] },
    { to: 1, steps: [[13, 1.6]] },
  ],
  [
    { to: 0.24, steps: [[4, 2], [13, 1.6]] },
    { to: 0.52, steps: [[5, 1.4], [13, 0.2]] },
    { to: 0.76, steps: [[2, 2], [12, 1.4], [13, 0.2]] },
    { to: 1, steps: [[7, 1.4], [13, 0.2]] },
  ],
];
