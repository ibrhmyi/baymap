import type { Map as CityMap } from "maplibre-gl";
import { useState, useEffect, useRef, type RefObject } from "react";
import { Plus, Minus, LocateFixed } from "lucide-react";
import { Glass, IconButton } from "./ui";

/** The eight view directions, clockwise from north, 45° apart. */
const DIRECTIONS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"] as const;
const DIRECTION_NAMES = [
  "north",
  "northeast",
  "east",
  "southeast",
  "south",
  "southwest",
  "west",
  "northwest",
];

const norm = (deg: number) => ((deg % 360) + 360) % 360;
/** Index of the direction closest to a bearing */
const nearest = (bearing: number) => Math.round(norm(bearing) / 45) % 8;

/** Compass dial: the red marker always points to true north, the centre
 *  shows which of the 8 directions the view is facing. */
function CompassDial({
  dialRef,
  initialBearing,
  label,
}: {
  dialRef: RefObject<SVGGElement | null>;
  initialBearing: number;
  label: string;
}) {
  return (
    <span className="compass-dial" aria-hidden="true">
      <svg viewBox="0 0 32 32" width="30" height="30">
        <g
          ref={dialRef}
          style={{
            transform: `rotate(${-initialBearing}deg)`,
            transformOrigin: "16px 16px",
          }}
        >
          <circle cx="16" cy="16" r="13.5" fill="none" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.2" />
          {[45, 90, 135, 180, 225, 270, 315].map((a) => (
            <line
              key={a}
              x1="16"
              y1={a % 90 ? "3.6" : "2.6"}
              x2="16"
              y2={a % 90 ? "5.2" : "5.8"}
              stroke="currentColor"
              strokeOpacity={a % 90 ? 0.4 : 0.7}
              strokeWidth="1.2"
              strokeLinecap="round"
              transform={`rotate(${a} 16 16)`}
            />
          ))}
          <path d="M16 0.8 L19 6.4 L13 6.4 Z" fill="#F87171" />
        </g>
      </svg>
      <span className="compass-label" data-len={label.length}>
        {label}
      </span>
    </span>
  );
}

/**
 * Zoom, compass, 2D and recenter, bottom right. A building view passes its
 * own `turn` (the compass steps between that building's camera angles) and
 * no `reset`, which leaves out 2D and recenter.
 */
export function MapControls({
  map,
  reset,
  turn: turnScene,
}: {
  map: CityMap;
  reset?: () => void;
  turn?: () => void;
}) {
  const dialRef = useRef<SVGGElement>(null);
  const initialBearing = useRef(map.getBearing());
  const [dirIdx, setDirIdx] = useState(() => nearest(map.getBearing()));
  const [flat, setFlat] = useState(() => map.getPitch() < 1);
  // Direction index we are currently turning to, so rapid clicks keep
  // stepping 45° from the target instead of from a mid-animation bearing.
  const pending = useRef<number | null>(null);
  const [pendingIdx, setPendingIdx] = useState<number | null>(null);

  useEffect(() => {
    let lastDir = nearest(map.getBearing());
    let lastFlat = map.getPitch() < 1;
    function update() {
      const b = map.getBearing();
      if (dialRef.current) {
        dialRef.current.style.transform = `rotate(${-b}deg)`;
      }
      const nextDir = nearest(b);
      if (nextDir !== lastDir) {
        lastDir = nextDir;
        setDirIdx(nextDir);
      }
      const nextFlat = map.getPitch() < 1;
      if (nextFlat !== lastFlat) {
        lastFlat = nextFlat;
        setFlat(nextFlat);
      }
    }
    function settle() {
      pending.current = null;
      setPendingIdx(null);
    }
    update();
    map.on("move", update);
    map.on("moveend", settle);
    return () => {
      map.off("move", update);
      map.off("moveend", settle);
    };
  }, [map]);

  const facing = pendingIdx ?? dirIdx;

  const turn = () => {
    if (turnScene) return turnScene();
    // Always advance one step from the direction the dial is showing.
    const from = pending.current ?? nearest(map.getBearing());
    const next = (from + 1) % 8;
    const target = next * 45;
    const reduce = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reduce) {
      map.jumpTo({ bearing: target });
      return;
    }
    // easeTo() stops any running turn first, which fires "moveend" and
    // clears the pending target; record the new target afterwards.
    map.easeTo({ bearing: target, duration: 650 });
    pending.current = next;
    setPendingIdx(next);
  };

  const nextName = DIRECTION_NAMES[(facing + 1) % 8];
  return (
    <Glass className={"controls" + (turnScene ? " scene-controls" : "")} data-block>
      <IconButton
        label="Zoom in"
        className="zoom"
        onClick={() => map.zoomIn()}
      >
        <Plus />
      </IconButton>
      <IconButton
        label="Zoom out"
        className="zoom"
        onClick={() => map.zoomOut()}
      >
        <Minus />
      </IconButton>
      <IconButton
        label={
          turnScene
            ? `Facing ${DIRECTION_NAMES[dirIdx]} · Turn the view`
            : `Facing ${DIRECTION_NAMES[facing]} · Click to face ${nextName}`
        }
        className="compass"
        onClick={turn}
      >
        <CompassDial
          dialRef={dialRef}
          initialBearing={initialBearing.current}
          label={DIRECTIONS[facing]}
        />
      </IconButton>
      {reset && (
        <>
          <IconButton
            label={flat ? "Tilt 3D" : "Top-down 2D"}
            onClick={() => map.easeTo({ pitch: flat ? 58 : 0, duration: 480 })}
          >
            {flat ? "3D" : "2D"}
          </IconButton>
          <IconButton label="Recenter SF" onClick={reset}>
            <LocateFixed />
          </IconButton>
        </>
      )}
    </Glass>
  );
}
