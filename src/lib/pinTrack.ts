import type { Map as CityMap } from "maplibre-gl";
import type { Point } from "./catalog";
import { projectHeight, projector } from "./homeCamera";

/** What a pin stands on: a point on the ground and a height above it. */
export type Foot = { center: Point; heightM: number };
export type PinBox = { left: number; right: number; top: number; bottom: number };

/** The room a pin takes on screen, with the dot below its label. */
export function pinBox(x: number, y: number, half: number, up = 44, down = 4): PinBox {
  return { left: x - half, right: x + half, top: y - up, bottom: y + down };
}

export function overlaps(a: PinBox, b: PinBox, padX = 0, padY = padX) {
  return (
    a.left < b.right + padX &&
    a.right > b.left - padX &&
    a.bottom > b.top - padY &&
    a.top < b.bottom + padY
  );
}

/**
 * Finds a roof on screen, for one position of the camera.
 *
 * Up close a tall tower's top leaves the screen (or hides under the top bar)
 * while the tower still fills the view. Its pin then slides down to the
 * highest point of the tower still in view, `ceiling` pixels from the top.
 * A building at the camera's back has no place on screen: NaN.
 */
export function anchorer(map: CityMap, ceiling: number) {
  const toScreen = projector(map);
  const known = new Map<string, Point>();
  const camera = map.transform.getCameraLngLat();
  const camLng = camera.lng;
  const camLat = camera.lat;
  const camAlt = map.transform.getCameraAltitude();
  const bearing = (map.getBearing() * Math.PI) / 180;
  const pitch = (map.getPitch() * Math.PI) / 180;
  const latScale = 111195 * Math.cos((camLat * Math.PI) / 180);
  const sinB = Math.sin(bearing);
  const cosB = Math.cos(bearing);
  const sinP = Math.sin(pitch);
  const invCosP = 1 / Math.cos(pitch);

  function reachAt([lng, lat]: Point) {
    const distAhead = (lng - camLng) * latScale * sinB + (lat - camLat) * 111195 * cosB;
    return camAlt + (distAhead * sinP - 1) * invCosP;
  }

  function find({ center, heightM }: Foot): Point {
    const clear = reachAt(center) - 5;
    if (clear < 0) return [NaN, NaN];
    const top = projectHeight(map, center, Math.min(heightM, clear), toScreen);
    if (top[1] >= ceiling) return top;
    const ground = toScreen(center);
    if (!Number.isFinite(ground.y) || ground.y <= ceiling + 40) return top;
    const t = (ground.y - ceiling) / (ground.y - top[1]);
    return [ground.x + (top[0] - ground.x) * t, ceiling];
  }
  function anchor(foot: Foot) {
    const key = `${foot.center[0]},${foot.center[1]},${foot.heightM}`;
    let at = known.get(key);
    if (!at) known.set(key, (at = find(foot)));
    return at;
  }
  return { anchor, toScreen };
}

/** Metres ahead of the camera along the ground; less than nothing at its back. */
export function ahead(map: CityMap, [lng, lat]: number[]) {
  const camera = map.transform.getCameraLngLat();
  const bearing = (map.getBearing() * Math.PI) / 180;
  const east = (lng - camera.lng) * 111195 * Math.cos((camera.lat * Math.PI) / 180);
  return east * Math.sin(bearing) + (lat - camera.lat) * 111195 * Math.cos(bearing);
}

/** How high above this spot things stay ahead of the camera, in metres.
 *  Anything beside or behind it projects mirrored. */
function reach(map: CityMap, center: Point) {
  const pitch = (map.getPitch() * Math.PI) / 180;
  return map.transform.getCameraAltitude() + (ahead(map, center) * Math.sin(pitch) - 1) / Math.cos(pitch);
}

/** False for a roof beside or behind the camera. */
export const inFront = (map: CityMap, { center, heightM }: Foot) =>
  heightM < reach(map, center);

/**
 * Which pins to show in one frame of a moving map, most important first. The
 * layout is only worked out again at rest, so pins drawing together on the
 * way (zooming out, turning) give way to the more important one. A pin that
 * gave way needs some room before it returns, or it would flicker.
 */
export function givesWay(
  pins: { box: PinBox; visible: boolean; away: boolean }[],
) {
  const shown: PinBox[] = [];
  return pins.map(({ box, visible, away }) => {
    const out =
      !visible || shown.some((other) => overlaps(box, other, away ? 8 : 0));
    if (!out) shown.push(box);
    return out;
  });
}
