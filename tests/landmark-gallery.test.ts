import { existsSync } from "node:fs";
import { expect, test } from "vitest";
import { LANDMARK_NOTES } from "../src/lib/landmarkNotes";
import { LANDMARK_PINS } from "../src/lib/landmarkPins";

test("every landmark in the gallery has a line about it and a cover", () => {
  expect(Object.keys(LANDMARK_NOTES).sort()).toEqual(LANDMARK_PINS.map((pin) => pin.id).sort());
  for (const { id } of LANDMARK_PINS)
    expect(existsSync(`public/landmarks/${id.replace("lm-", "")}.webp`), id).toBe(true);
});
