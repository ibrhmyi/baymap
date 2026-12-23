import type { Map as CityMap } from "maplibre-gl";
import type { Point } from "./catalog";
import { projectHeight, projector } from "./camera";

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
 */
export function anchorer(map: CityMap, ceiling: number) {
  const toScreen = projector(map);
  const known = new Map<string, Point>();
  function find({ center, heightM }: Foot): Point {
    const top = projectHeight(map, center, heightM, toScreen);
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

/** False for a roof beside or behind the camera, which projects mirrored. */
export function inFront(map: CityMap, { center, heightM }: Foot) {
  const camera = map.transform.getCameraLngLat();
  const pitch = (map.getPitch() * Math.PI) / 180;
  const bearing = (map.getBearing() * Math.PI) / 180;
  const east =
    (center[0] - camera.lng) * 111195 * Math.cos((camera.lat * Math.PI) / 180);
  const north = (center[1] - camera.lat) * 111195;
  const ahead = east * Math.sin(bearing) + north * Math.cos(bearing);
  const below = map.transform.getCameraAltitude() - heightM;
  return ahead * Math.sin(pitch) + below * Math.cos(pitch) > 1;
}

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
