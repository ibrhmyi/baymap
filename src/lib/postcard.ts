import type { Map as CityMap } from "maplibre-gl";
import { officeAddress, tenancyAt, type Point, type Site } from "./catalog";
import { floorLabel, type Details } from "./view";

export type Postcard = {
  title: string;
  place: string;
  center: Point;
};

export function officePostcard(view: Details, site: Site, tenant?: string): Postcard {
  const id = view.org?.id ?? tenant;
  const active = id && tenancyAt(site, id);
  return {
    title: active ? active.org.name : view.title,
    place: active
      ? [officeAddress(active), floorLabel(active, site)].filter(Boolean).join(" · ")
      : (view.district ?? ""),
    center: site.center,
  };
}

// Capture the map inside its render event. WebGL clears the drawing buffer
// when the frame is presented. Keeping it around between frames slows panning.
function snapshot(map: CityMap, signal: AbortSignal) {
  return new Promise<HTMLCanvasElement>((resolve, reject) => {
    const timer = setTimeout(cancel, 15000);
    function cleanup() {
      clearTimeout(timer);
      map.off("render", render);
      signal.removeEventListener("abort", cancel);
    }
    function cancel() {
      cleanup();
      reject(new Error("Capture cancelled"));
    }
    function render() {
      if (map.isMoving() || !map.loaded()) return;
      cleanup();
      try {
        const source = map.getCanvas();
        const canvas = document.createElement("canvas");
        canvas.width = source.width;
        canvas.height = source.height;
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Canvas unavailable");
        context.drawImage(source, 0, 0);
        const sign = map.getContainer().querySelector<HTMLCanvasElement>(".office-sign");
        if (sign && !sign.hidden) {
          const frame = source.getBoundingClientRect();
          const box = sign.getBoundingClientRect();
          context.scale(source.width / frame.width, source.height / frame.height);
          context.drawImage(sign, box.left - frame.left, box.top - frame.top, box.width, box.height);
          context.resetTransform();
        }
        resolve(canvas);
      } catch (error) {
        reject(error);
      }
    }
    signal.addEventListener("abort", cancel);
    map.on("render", render);
    map.triggerRepaint();
  });
}

export async function renderPostcard(
  map: CityMap,
  { title, place, center: [lng, lat] }: Postcard,
  signal: AbortSignal,
) {
  const canvas = await snapshot(map, signal);
  const ctx = canvas.getContext("2d")!;
  const { width, height } = canvas;
  const portrait = width < height;
  const unit = Math.min(width / (portrait ? 460 : 1080), height / 620);
  const gutter = unit * (portrait ? 26 : 50);
  const usable = width - 2 * gutter;
  const bottom = height - 28 * unit;
  const shade = ctx.createLinearGradient(0, height - unit * 290, 0, height);
  shade.addColorStop(0, "rgba(3,9,17,0)");
  shade.addColorStop(0.63, "rgba(3,9,17,.85)");
  shade.addColorStop(1, "#030911");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, width, height);

  function line(
    text: string,
    offset: number,
    size: number,
    weight: number,
    color: string,
    spacing = 0,
    right = false,
  ) {
    ctx.font = weight + " " + size * unit + 'px "Geist Variable", sans-serif';
    ctx.letterSpacing = spacing * unit + "px";
    const ratio = Math.min(1, usable / ctx.measureText(text).width);
    ctx.font =
      weight + " " + size * unit * ratio + 'px "Geist Variable", sans-serif';
    ctx.fillStyle = color;
    ctx.textAlign = right ? "right" : "left";
    ctx.fillText(
      text,
      right ? width - gutter : gutter,
      bottom - offset * unit,
      usable,
    );
  }

  line(
    "SAN FRANCISCO   /   " + place.toUpperCase(),
    124,
    13,
    600,
    "#c8dafa",
    1.25,
  );
  line(title, 58, portrait ? 48 : 60, 550, "#ffffff", -1.8);
  ctx.fillStyle = "#ffffff50";
  ctx.fillRect(gutter, bottom - 34 * unit, usable, Math.max(1, unit));
  line("BayMap", 0, 20, 650, "#ffffff", -0.8);
  line(
    lat.toFixed(4) + "° N    " + Math.abs(lng).toFixed(4) + "° W",
    2,
    13,
    500,
    "#c8dafa",
    0.6,
    true,
  );
  line(
    "© OpenStreetMap contributors · OpenFreeMap · DataSF · USDA · USGS",
    -17,
    10,
    400,
    "#a0aec1",
  );

  const image = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve),
  );
  signal.throwIfAborted();
  if (!image) throw new Error("Image unavailable");
  return new File([image], "BayMap - " + title.replace(/[\\/]/g, "-") + ".png", { type: image.type });
}

export async function downloadPostcard(map: CityMap, card: Postcard, signal: AbortSignal) {
  const image = await renderPostcard(map, card, signal);
  const link = document.createElement("a");
  link.download = image.name;
  link.href = URL.createObjectURL(image);
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
