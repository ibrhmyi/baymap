import { describe, it, expect } from "vitest";
import type { Map as CityMap } from "maplibre-gl";
import { anchorer, givesWay, inFront, overlaps, pinBox } from "../src/lib/pinTrack";

const pin = (x: number, extra = {}) => ({
  box: pinBox(x, 100, 40),
  visible: true,
  away: false,
  ...extra,
});

describe("Pins while the map moves", () => {
  it("reserves the label and the dot below it", () => {
    expect(pinBox(100, 100, 40)).toEqual({ left: 60, right: 140, top: 56, bottom: 104 });
    expect(overlaps(pinBox(0, 0, 10), pinBox(25, 0, 10))).toBe(false);
    expect(overlaps(pinBox(0, 0, 10), pinBox(25, 0, 10), 8)).toBe(true);
  });

  it("keeps the more important of two that meet", () => {
    expect(givesWay([pin(100), pin(150), pin(300)])).toEqual([false, true, false]);
  });

  it("does not give way to a pin that is itself hidden", () => {
    expect(givesWay([pin(100), pin(160), pin(220)])).toEqual([false, true, false]);
    expect(givesWay([pin(100, { visible: false }), pin(150)])).toEqual([true, false]);
  });

  it("returns only once there is room to spare", () => {
    expect(givesWay([pin(100), pin(184, { away: true })])[1]).toBe(true);
    expect(givesWay([pin(100), pin(184)])[1]).toBe(false);
    expect(givesWay([pin(100), pin(190, { away: true })])[1]).toBe(false);
  });
});

describe("Pins round the camera", () => {
  // Forty metres up, looking north and halfway down, over a flat plan of the city.
  const camera = { lng: -122.4, lat: 37.79 };
  const map = {
    getPitch: () => 60,
    getBearing: () => 0,
    project: ([, lat]: number[]) => ({ x: 400, y: 600 - (lat - camera.lat) * 100000 }),
    transform: {
      getCameraLngLat: () => camera,
      getCameraAltitude: () => 40,
      centerPoint: { x: 400, y: 400 },
      cameraToCenterDistance: 1000,
      pitchInRadians: Math.PI / 3,
      pixelsPerMeter: 4,
    },
  } as unknown as CityMap;
  const metres = (north: number) => [camera.lng, camera.lat + north / 111195] as [number, number];

  it("gives a building at the camera's back no place", () => {
    const behind = { center: metres(-300), heightM: 300 };
    expect(inFront(map, behind)).toBe(false);
    expect(anchorer(map, 80).anchor(behind)).toEqual([NaN, NaN]);
  });

  it("slides down a tower whose top is over the camera's shoulder", () => {
    const tower = { center: metres(60), heightM: 300 };
    expect(inFront(map, tower)).toBe(false);
    expect(anchorer(map, 80).anchor(tower)[1]).toBe(80);
  });
});
