import type { Point } from "./catalog";

export const FACADE_ORIGIN: Point = [-122.4, 37.79];

// Per atlas mark: slot, top-left corner, top edge and vertical drop in cm.
export type Mark = [number, number, number, number, number, number, number];
export type RoofPlan = {
  grid: number;
  roofs: Record<string, { at: Point; marks: Mark[] }>;
};
