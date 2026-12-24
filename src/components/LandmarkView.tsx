import { useEffect, useRef } from "react";
import {
  SceneTools,
  rotateBearing,
  sceneBearing,
  useDetail,
  inDetail,
} from "./SceneTools";
import { ArrowLeft, ArrowRight, LayoutGrid, Rotate3D, X } from "lucide-react";
import { LandmarkGallery } from "./LandmarkGallery";
import type { Map as CityMap } from "maplibre-gl";
import { LANDMARK_NOTES } from "@/lib/landmarkNotes";
import { LANDMARK_PINS, type LandmarkPin } from "@/lib/landmarkPins";
import { base } from "@/lib/catalog";
import { flight } from "@/lib/camera";
import { Artwork } from "./ui";

import { coast, shoreAngle } from "@/lib/islandShore";
import { details, tours } from "@/lib/landmarkDetails";
import { closeFrame, orbitDetail } from "@/lib/orbit";

function tourStop(pin: LandmarkPin) {
  const stops = tours[pin.id];
  if (!stops) return;
  const spot = new URLSearchParams(location.search).get("spot");
  return stops.find((stop) => stop.id === spot) ?? stops[0];
}

function detailShot(pin: LandmarkPin, map: CityMap) {
  const shot = tourStop(pin) ?? details[pin.id];
  // At street level a phone fits three cottages. Follow the row as
  // the camera turns to look uphill or towards the corner tower.
  if (pin.id === "lm-painted-ladies" && map.transform.width <= 700) {
    const bearing = sceneBearing(shot.bearing);
    if (bearing === 114) return { ...shot, center: [-122.43283, 37.77639] as [number, number] };
    if (bearing === 60) return { ...shot, center: [-122.43276, 37.776125] as [number, number] };
  }
  return { ...shot, center: shot.center ?? pin.center };
}

// Keep the long axis diagonal or vertical in portrait. The broadside
// views leave the island only a few windows tall on a phone.
const islandPortrait = [-72, -43, -22, 105, 132, 155];

// The camera targets the ridge, 38 m above the shore. In portrait the
// closer tip of the island can be much larger than the far end. Fit both
// tips and the tallest structures in perspective on each turn.
function islandFrame(map: CityMap, pin: LandmarkPin) {
  const { width, height, cameraToCenterDistance, pixelsPerMeter } =
    map.transform;
  const bearing = sceneBearing(height > width ? -43 : pin.flyBearing);
  const pitch = height > width ? 37 : 44;
  const angle = ((bearing + shoreAngle) * Math.PI) / 180;
  const tilt = (pitch * Math.PI) / 180;
  // Metres along and across the workshops, altitude above sea level.
  const bounds = [
    ...coast.map(([x, y]) => [x, y, 0]),
    [137, 116, 0],
    [83, 119, 0],
    [-262, -17, 25],
    [-210, 39, 52],
    [-127, 24, 61],
    [79, 0, 69],
  ].map(([x, y, z]) => {
    const horizontal = x * Math.cos(angle) - y * Math.sin(angle);
    const forward = x * Math.sin(angle) + y * Math.cos(angle);
    const vertical = forward * Math.cos(tilt) + (z - 38) * Math.sin(tilt);
    const depth = forward * Math.sin(tilt) - (z - 38) * Math.cos(tilt);
    return { horizontal, vertical, depth };
  });
  const top = 101;
  const bottom = width <= 700 ? 218 : 143;
  const available = Math.max(150, height - top - bottom);
  const fit = (scale: number) => {
    const projected = bounds.map(({ horizontal, vertical, depth }) => {
      const ratio = scale / (1 + (scale * depth) / cameraToCenterDistance);
      return { x: horizontal * ratio, y: vertical * ratio };
    });
    const xs = projected.map((p) => p.x);
    const ys = projected.map((p) => p.y);
    return {
      width: Math.max(...xs) - Math.min(...xs),
      height: Math.max(...ys) - Math.min(...ys),
      x: -(Math.max(...xs) + Math.min(...xs)),
      y: Math.max(...ys) + Math.min(...ys) + available + 2 * top - height,
    };
  };
  let lo = 0;
  let hi = cameraToCenterDistance / 290;
  for (let i = 0; i < 12; i++) {
    const mid = (lo + hi) / 2;
    const box = fit(mid);
    if (box.width <= width * 0.9 && box.height <= available) lo = mid;
    else hi = mid;
  }
  const { x, y } = fit(lo);
  return {
    center: pin.center,
    zoom: map.getZoom() + Math.log2(lo / pixelsPerMeter),
    bearing,
    pitch,
    padding: {
      top: Math.max(0, y),
      bottom: Math.max(0, -y),
      left: Math.max(0, x),
      right: Math.max(0, -x),
    },
  };
}

export function landmarkFrame(map: CityMap, pin: LandmarkPin) {
  if (inDetail() && details[pin.id]) {
    const shot = detailShot(pin, map);
    return closeFrame(map, shot, sceneBearing(shot.bearing));
  }
  if (pin.id === "lm-alcatraz") return islandFrame(map, pin);
  const { width, height } = map.transform;
  const bridge = pin.id === "lm-golden-gate" || pin.id === "lm-bay-bridge";
  const tall = !bridge && pin.heightM > 200;
  const narrow = width <= 700;
  const park = pin.id === "lm-transit-center";
  const ferry = pin.id === "lm-ferry-building";
  const pier = pin.id === "lm-exploratorium";
  const available = Math.max(240, height - (narrow ? 182 : 134));
  // Look along the spans on portrait displays. A side view fits a wide
  // viewport but leaves the bridge towers tiny on a phone.
  const portrait = narrow && height > width;
  const goldenGate = pin.id === "lm-golden-gate";
  let span = tall ? 480 : 710;
  if (bridge) span = portrait ? (goldenGate ? 620 : 810) : 1190;
  if (pin.id === "lm-painted-ladies") span = 870;
  if (pin.id === "lm-oracle-park") span = 795;
  if (pin.id === "lm-cal-academy" || pin.id === "lm-de-young") span = 875;
  if (portrait && park) span = 840;
  if (portrait && ferry) span = 825;
  if (portrait && pier) span = 860;
  const scale = Math.min(available / 745, width / span);
  const zoom = Math.min(20, pin.flyZoom + Math.log2(scale));
  // Stay above the 172 m tower southwest of the ferry terminal.
  const pitch = bridge ? 66 : tall ? 63 : park ? 32 : pier || ferry ? 48 : 55;
  // Anchor the base below centre by half the projected building height.
  // Using camera padding keeps that pivot fixed when rotating the view.
  const pixels =
    pin.heightM * map.transform.pixelsPerMeter * 2 ** (zoom - map.getZoom());
  const offset = Math.round(
    Math.min(available * 0.68, pixels) - (narrow ? 115 : 68),
  );
  let bearing = pin.flyBearing;
  if (portrait && bridge) bearing = goldenGate ? 10 : 16;
  if (portrait && park) bearing = -7;
  if (portrait && ferry) bearing = -4;
  if (portrait && pier) bearing = 38;
  return {
    center: pin.center,
    zoom,
    pitch,
    bearing: sceneBearing(bearing),
    padding: {
      top: Math.max(0, offset),
      bottom: Math.max(0, -offset),
      left: 0,
      right: 0,
    },
  };
}

export function LandmarkView({
  map,
  pin,
  visit,
  close,
}: {
  map?: CityMap;
  pin: LandmarkPin;
  visit: (pin: LandmarkPin) => void;
  close: () => void;
}) {
  const zoom = useDetail();
  const gallery = useRef<HTMLDialogElement>(null);
  const detail = !!details[pin.id] && zoom.detail;
  const stop = detail ? tourStop(pin) : undefined;
  const shot = stop ?? details[pin.id];
  const index = LANDMARK_PINS.findIndex((lm) => lm.id === pin.id);
  const count = LANDMARK_PINS.length;
  const previous = LANDMARK_PINS[(index + count - 1) % count];
  const next = LANDMARK_PINS[(index + 1) % count];
  useEffect(() => {
    if (!map) return;
    const resize = () => map.jumpTo(landmarkFrame(map, pin));
    const stop = detail
      ? orbitDetail(
          map,
          detailShot(pin, map),
          sceneBearing(shot.bearing),
          pin.center,
        )
      : undefined;
    if (!detail)
      map.flyTo({
        ...landmarkFrame(map, pin),
        ...flight(map, pin.center),
      });
    map.on("resize", resize);
    return () => {
      stop?.();
      map.off("resize", resize);
    };
  }, [map, pin, detail, shot]);
  return (
    <>
      <section className="landmark-view" aria-label="Landmark viewer">
        <Artwork
          className="scene-still"
          src={base + "/landmarks/" + pin.id.slice(3) + ".webp"}
          width={720}
          height={480}
        />
        <SceneTools
          map={map}
          postcard={{
            title: pin.name,
            place: detail ? shot.subject : pin.district,
            center: detail && shot.center ? shot.center : pin.center,
          }}
          sceneId={stop ? pin.id + stop.id : pin.id}
          zoom={shot ? zoom : undefined}
          label="landmark"
          close={close}
          move={(delta) => visit(delta < 0 ? previous : next)}
        />
        {map && stop && (
          <div className="scene-stops" role="group" aria-label="Close-up views">
            {tours[pin.id].map((spot) => (
              <button
                key={spot.id}
                aria-pressed={spot === stop}
                onClick={() => {
                  if (spot !== stop) zoom.visit(spot.id);
                }}
              >
                {spot.label}
              </button>
            ))}
          </div>
        )}
        <div className="scene-caption">
          <div aria-live="polite" aria-atomic="true">
            <p>{pin.district}</p>
            <h1>{pin.name}</h1>
            <span>{detail ? shot.subject : LANDMARK_NOTES[pin.id]}</span>
          </div>
          <div className="scene-nav">
            <button
              aria-label={"Previous landmark · " + previous.name}
              data-tip={"← " + previous.name}
              onClick={() => visit(previous)}
            >
              <ArrowLeft />
            </button>
            <button
              aria-label="Rotate landmark view"
              data-tip="Turn the view"
              disabled={!map}
              onClick={() => {
                if (!map) return;
                const { height, width } = map.transform;
                const portraitIsland = !detail && pin.id === "lm-alcatraz" && height > width;
                const stops = pin.id === "lm-painted-ladies"
                  ? [60, detail ? 81 : pin.flyBearing, 114]
                  : portraitIsland ? islandPortrait : stop?.bearings;
                const bearing = rotateBearing(map, stops);
                map.easeTo({
                  ...landmarkFrame(map, pin),
                  bearing,
                  duration: 1200,
                });
              }}
            >
              <Rotate3D />
            </button>
            <button
              aria-label={"Next landmark · " + next.name}
              data-tip={next.name + " →"}
              onClick={() => visit(next)}
            >
              <ArrowRight />
            </button>
            <button
              aria-label="Browse landmarks"
              data-tip="All landmarks"
              aria-haspopup="dialog"
              onClick={() => {
                const dialog = gallery.current!;
                dialog.showModal();
                const current = dialog.querySelector<HTMLButtonElement>(
                  '[aria-current="true"]',
                );
                current?.focus({ preventScroll: true });
                current?.scrollIntoView({ block: "center" });
              }}
            >
              <LayoutGrid />
            </button>
          </div>
        </div>
      </section>
      <dialog
        ref={gallery}
        className="scene-gallery"
        aria-labelledby="gallery-title"
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
      >
        <header>
          <h2 id="gallery-title">San Francisco landmarks</h2>
          <button
            aria-label="Close gallery"
            onClick={() => gallery.current?.close()}
          >
            <X />
          </button>
        </header>
        <LandmarkGallery
          current={pin}
          visit={(destination) => {
            gallery.current?.close();
            if (destination !== pin) visit(destination);
          }}
        />
      </dialog>
    </>
  );
}
