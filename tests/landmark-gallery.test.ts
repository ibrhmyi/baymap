import { existsSync } from "node:fs";
import { expect, test } from "vitest";
import { LANDMARK_COUNT } from "../src/lib/landmarkCount";
import { LANDMARK_NOTES, LANDMARK_SECTIONS } from "../src/lib/landmarkNotes";
import { LANDMARK_PINS } from "../src/lib/landmarkPins";

test("every landmark in the gallery has a line about it and a cover", () => {
  expect(LANDMARK_COUNT).toBe(LANDMARK_PINS.length);
  expect(Object.keys(LANDMARK_NOTES).sort()).toEqual(LANDMARK_PINS.map((pin) => pin.id).sort());
  for (const { id } of LANDMARK_PINS)
    expect(existsSync(`public/landmarks/${id.replace("lm-", "")}.webp`), id).toBe(true);
});

test("the gallery opens with a section and every section has landmarks", () => {
  const ids = LANDMARK_PINS.map((pin) => pin.id);
  const starts = Object.keys(LANDMARK_SECTIONS).map((id) => ids.indexOf(id));
  expect(starts[0]).toBe(0);
  expect(starts).toEqual([...starts].sort((a, b) => a - b));
  expect(starts).not.toContain(-1);
});
