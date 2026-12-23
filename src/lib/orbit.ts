import type { EaseToOptions, Map as CityMap } from "maplibre-gl";
import { animateFlight, flight } from "./camera";
import type { Point } from "./catalog";
import { groundOf, onGroundChange } from "./terrain";

type Pivot = {
  center: Point;
  // Height of the orbit pivot above ground in metres.
  elevation: number;
  pitch: number;
};

export type FramedDetail = Pivot & {
  span: number;
  // Keep both wings of a facade in frame on portrait displays.
  minWidth?: number;
  minDistance?: number;
};
// In narrow alleys the camera must stay between opposite walls,
// regardless of screen size. Distance is measured from the pivot in metres.
export type Detail = FramedDetail | (Pivot & { distance: number });

export function closeFrame(map: CityMap, shot: Detail, bearing: number, left = 0) {
  const { height, pixelsPerMeter } = map.transform;
  const width = map.transform.width - left;
  const space = height - (width <= 700 ? 222 : 158);
  const scale = "distance" in shot
    ? map.transform.cameraToCenterDistance / shot.distance
    : Math.min(
        Math.min(width * 1.25, Math.max(145, space)) / shot.span,
        width / (shot.minWidth ?? 1),
        map.transform.cameraToCenterDistance / (shot.minDistance ?? 1),
      );
  const zoom = Math.min(
    map.getMaxZoom(),
    map.getZoom() + Math.log2(scale / pixelsPerMeter),
  );
  return {
    center: shot.center,
    bearing,
    pitch: shot.pitch,
    zoom,
    padding: { left, right: 0, top: 0, bottom: width <= 700 ? 118 : 68 },
  };
}

// MapLibre normally orbits a point on the ground. Lift that point to the
// architectural detail so a rotation keeps the same window or spire in view.
// The terrain tiles can arrive after a shared link has already opened.
export function orbitDetail(
  map: CityMap,
  shot: Detail,
  bearing: number,
  groundAt = shot.center,
  left = 0,
) {
  map.stop();
  const maxZoom = map.getMaxZoom();
  if ("distance" in shot) map.setMaxZoom(23);
  const previous = map.transformCameraUpdate;
  const clamped = map.getCenterClampedToGround();
  const start = map.getCenterElevation();
  let progress = 1;
  const target = () => shot.elevation + (groundOf(map)?.(...groundAt) ?? 0);
  map.setCenterClampedToGround(false);
  map.transformCameraUpdate = () => ({
    elevation: start + progress * (target() - start),
  });
  const align = () => {
    if (
      !map.isMoving() &&
      Math.abs(map.getCenterElevation() - target()) > 0.05
    ) {
      map.setCenterElevation(target());
    }
  };
  const settle = () => {
    progress = 1;
    align();
  };
  const stop = onGroundChange(map, align);
  map.on("moveend", settle);
  const move = {
    ...closeFrame(map, shot, bearing, left),
    animate: animateFlight(map),
    duration: 1250,
    easing(t: number) {
      progress = t * t * (3 - 2 * t);
      return progress;
    },
  };
  // Pull back over the roof when crossing between distant close-ups.
  // An interpolated pan would pass through the middle of the building.
  const { lng, lat } = map.getCenter();
  const distance = Math.hypot(
    (shot.center[0] - lng) * 87900,
    (shot.center[1] - lat) * 111195,
  );
  if (map.getZoom() > 17 && distance > 100)
    map.flyTo({ ...move, minZoom: 16.5, duration: 1850 });
  else map.easeTo(move);
  return () => {
    stop();
    map.off("moveend", settle);
    map.stop();
    map.transformCameraUpdate = previous;
    map.setCenterClampedToGround(clamped);
    if ("distance" in shot) map.setMaxZoom(maxZoom);
  };
}

/**
 * Orbit a whole building around its 3D vertical midpoint instead of its ground
 * base. Keeps rotation centered on the building and zoom aimed straight into
 * and out of the building's center. If the user pans away from the building,
 * smoothly relaxes back to ground elevation and pointer-centered zoom.
 */
export function orbitBuilding(
  map: CityMap,
  pivotCenter: Point,
  pivotElevation: number,
  view: EaseToOptions,
) {
  let centerZoom = false;
  const distanceFromPivot = () => {
    const { lng, lat } = map.getCenter();
    return Math.hypot(
      (lng - pivotCenter[0]) * 87900,
      (lat - pivotCenter[1]) * 111195,
    );
  };
  const syncZoomMode = () => {
    const near = distanceFromPivot() <= 160;
    if (near === centerZoom) return;
    centerZoom = near;
    if (near) {
      map.scrollZoom?.enable({ around: "center" });
      map.touchZoomRotate?.enable({ around: "center" });
    } else {
      map.scrollZoom?.enable();
      map.touchZoomRotate?.enable();
    }
  };
  syncZoomMode();

  if (pivotElevation <= 0) {
    map.on("moveend", syncZoomMode);
    map.flyTo({ ...view, ...flight(map, pivotCenter) });
    return () => {
      map.off("moveend", syncZoomMode);
      map.scrollZoom?.enable();
      map.touchZoomRotate?.enable();
    };
  }

  map.stop();
  const previous = map.transformCameraUpdate;
  const clamped = map.getCenterClampedToGround();
  const start = map.getCenterElevation();
  let progress = 1;
  const target = () => {
    const { lng, lat } = map.getCenter();
    const d = distanceFromPivot();
    const blend = d <= 90 ? 1 : d >= 300 ? 0 : 1 - (d - 90) / 210;
    const ground = groundOf(map)?.(lng, lat) ?? 0;
    return ground + pivotElevation * blend;
  };
  map.setCenterClampedToGround(false);
  map.transformCameraUpdate = () => ({
    elevation: start + progress * (target() - start),
  });
  const align = () => {
    if (!map.isMoving() && Math.abs(map.getCenterElevation() - target()) > 0.05) {
      map.setCenterElevation(target());
    }
  };
  const settle = () => {
    progress = 1;
    align();
    syncZoomMode();
  };
  const stopGround = onGroundChange(map, align);
  map.on("moveend", settle);
  const pace = flight(map, pivotCenter);
  const baseEasing = pace.easing;
  progress = pace.animate === false ? 1 : 0;
  map.flyTo({
    ...view,
    ...pace,
    easing(t: number) {
      const e = baseEasing(t);
      progress = e;
      return e;
    },
  });
  return () => {
    stopGround();
    map.off("moveend", settle);
    map.stop();
    map.transformCameraUpdate = previous;
    map.setCenterClampedToGround(clamped);
    map.scrollZoom?.enable();
    map.touchZoomRotate?.enable();
  };
}
