import { brannanCourt } from "./brannanCourt";
import type { LANDMARK_BUILDERS } from "./landmarks3d";
import { pierpointLane } from "./pierpoint";

/**
 * Bridges, canopies and gardens that belong to glass company
 * buildings. Their walls and ordinary roofs come from fronts.ts and roofs.ts.
 */
export const glassOffices: typeof LANDMARK_BUILDERS = [...pierpointLane, ...brannanCourt];
