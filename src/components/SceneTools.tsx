import { useEffect, useRef, useState, useReducer } from "react";
import { Check, Download, Link2, X, ZoomIn, ZoomOut } from "lucide-react";
import type { Map as CityMap } from "maplibre-gl";
import { downloadPostcard, type Postcard } from "@/lib/postcard";

// Keep a scene's orientation while adapting zoom and padding to the recipient.
export function sceneBearing(fallback: number) {
  const value = new URLSearchParams(location.search).get("bearing");
  const bearing = Number(value);
  return value?.trim() && Math.abs(bearing) <= 180 ? bearing : fallback;
}

export function sceneParam(
  key: "tenant" | "bearing" | "detail" | "spot",
  value?: string,
) {
  const url = new URL(location.href);
  if (key === "detail" || key === "spot") url.searchParams.delete("bearing");
  if (key === "detail") url.searchParams.delete("spot");
  if (value) url.searchParams.set(key, value);
  else url.searchParams.delete(key);
  history.replaceState(history.state, "", url);
}

export function inDetail() {
  return new URLSearchParams(location.search).get("detail") === "1";
}

export function useDetail() {
  // The viewer stays mounted across destinations. Follow the current
  // URL when Next/Previous replaces the scene or Back restores one.
  const [, refresh] = useReducer((value: number) => value + 1, 0);
  const detail = inDetail();
  function toggle() {
    sceneParam("detail", detail ? undefined : "1");
    refresh();
  }
  function visit(spot: string) {
    sceneParam("spot", spot);
    refresh();
  }
  return { detail, toggle, visit };
}

export function rotateBearing(map: CityMap, stops?: number[]) {
  const current = map.getBearing();
  const bearing = stops
    ? stops.find(angle => angle > current + 0.5) ?? stops[0]
    : ((current + 240) % 360) - 180;
  sceneParam("bearing", String(Math.round(bearing)));
  return bearing;
}

export function SceneTools({
  embedded,
  close,
  label,
  sceneId,
  move,
  map,
  postcard,
  zoom,
}: {
  embedded?: boolean;
  close: () => void;
  label: string;
  sceneId: string;
  move?: (direction: number) => void;
  map?: CityMap;
  postcard: Postcard;
  zoom?: ReturnType<typeof useDetail>;
}) {
  const [notice, setNotice] = useState("");
  const capture = useRef<AbortController | null>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!map) return;
    const rotate = (event: { originalEvent?: Event }) => {
      if (event.originalEvent) {
        sceneParam("bearing", String(Math.round(map.getBearing())));
        setNotice("");
      }
    };
    map.on("rotateend", rotate);
    return () => {
      map.off("rotateend", rotate);
    };
  }, [map]);
  useEffect(() => {
    if (embedded) return;
    const opener = document.activeElement;
    closeButton.current?.focus({ preventScroll: true });
    return () => {
      if (opener instanceof HTMLButtonElement)
        opener.focus({ preventScroll: true });
    };
  }, [embedded]);

  useEffect(() => {
    setNotice("");
    return () => {
      capture.current?.abort();
      capture.current = null;
    };
  }, [sceneId, postcard.title, zoom?.detail]);
  useEffect(() => {
    if (
      !notice ||
      notice.startsWith("http") ||
      notice === "Preparing postcard…"
    )
      return;
    const timer = setTimeout(() => setNotice(""), 2500);
    return () => clearTimeout(timer);
  }, [notice]);
  useEffect(() => {
    if (!move) return;
    function key(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.target instanceof Element && event.target.closest("dialog, input, select, [role=tablist]")) return;
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        move?.(event.key === "ArrowLeft" ? -1 : 1);
      }
    }
    document.addEventListener("keydown", key, true);
    return () => document.removeEventListener("keydown", key, true);
  }, [move]);

  async function save() {
    if (!map || capture.current) return;
    const controller = new AbortController();
    capture.current = controller;
    setNotice("Preparing postcard…");
    try {
      await downloadPostcard(map, postcard, controller.signal);
      if (!controller.signal.aborted) setNotice("Postcard downloaded");
    } catch {
      if (!controller.signal.aborted)
        setNotice("Couldn’t save this view. Try again.");
    } finally {
      if (capture.current === controller) capture.current = null;
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(location.href);
      setNotice("Link copied");
    } catch {
      setNotice(location.href);
    }
  }
  return (
    <>
      {map && zoom && (
        <button className="scene-zoom" onClick={zoom.toggle}>
          {zoom.detail ? <ZoomOut /> : <ZoomIn />}
          {zoom.detail ? "Wide view" : "Close-up"}
        </button>
      )}
      {!embedded && <div className="scene-tools">
        <button ref={closeButton} onClick={close} aria-label={"Close " + label}>
          <X />
        </button>
        <button onClick={copy} aria-label={"Copy " + label + " link"}>
          {notice === "Link copied" ? <Check /> : <Link2 />}
        </button>
        {map && (
          <button
            onClick={save}
            aria-label="Download postcard"
            title="Download postcard"
          >
            <Download />
          </button>
        )}
      </div>}
      {notice && <span role="status">{notice}</span>}
    </>
  );
}
