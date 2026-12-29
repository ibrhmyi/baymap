import type { Map as CityMap } from "maplibre-gl";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { inside } from "../lib/inside";
import { Artwork } from "./ui";
import { Building2 } from "lucide-react";
import {
  base,
  selectionFor,
  tenancyAt,
  type Catalog,
  type Selection,
  type Site,
} from "../lib/catalog";
import { buildingAnchor } from "../lib/buildingAnchor";
import {
  anchorer,
  givesWay,
  overlaps,
  pinBox,
  type PinBox,
  type Foot,
} from "../lib/pinTrack";
import { floorLabel } from "../lib/view";
import { orgBrandPalette } from "../lib/colors";
import type { LandmarkPin } from "../lib/landmarkPins";
import { rank, budget, type Lens } from "../lib/priority";

type Badge = {
  kind: "landmark" | "org" | "place";
  id?: string;
  name: string;
  target?: Selection;
  landmark?: LandmarkPin;
  logo?: string;
  secondLogo?: string;
  more?: number;
  /** 0.78–1: labels toward the horizon draw smaller than nearby ones. */
  depth?: number;
  brandHex?: string;
  titanium?: boolean;
  initials?: string;
  building?: boolean;
  preview?: boolean;
  detail: string;
  x: number;
  y: number;
  foot: Foot;
  /** Half the label's width, and its reach above and below, in pixels. */
  half?: number;
  up?: number;
  down?: number;
  site?: Site;
  /** Fading out; gone from the next layout. */
  leaving?: boolean;
};

const keyOf = (b: Badge) => b.id ?? b.site?.id ?? b.name;
const FADE_MS = 180;

/** Hand-modeled landmarks and the building each pin stands for. */
const LANDMARK_SITES: Record<string, string> = {
  "lm-salesforce-tower": "b-415-mission-st",
  "lm-transamerica": "b-600-montgomery-st",
  "lm-555-california": "b-555-california-st",
  "lm-chase-center": "b-1-warriors-way",
  "lm-ferry-building": "b-1-ferry-building",
  "lm-coit-tower": "b-1-telegraph-hill-blvd",
};

function initialsOf(name: string) {
  return (
    name
      .split(/[\s-]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? "")
      .join("")
      .slice(0, 2) || "B"
  );
}

const blocks = () =>
  Array.from(
    document.querySelectorAll("[data-block],.maplibregl-ctrl"),
    (node) => node.getBoundingClientRect(),
  );

/** The middle of a ring's bounding box. */
function middle(ring: number[][]): [number, number] {
  const x = ring.map((p) => p[0]), y = ring.map((p) => p[1]);
  return [
    (Math.min(...x) + Math.max(...x)) / 2,
    (Math.min(...y) + Math.max(...y)) / 2,
  ];
}

/** How high a label may sit without hiding under the top bar. */
const ceilingOf = (rects: PinBox[]) =>
  Math.max(
    0,
    ...rects
      .filter((r) => r.top < 40 && r.bottom - r.top < 160)
      .map((r) => r.bottom),
  ) + 56;

let measureCtx: CanvasRenderingContext2D | null = null;
const textWidths = new Map<string, number>();
function textWidth(text: string): number {
  let w = textWidths.get(text);
  if (w !== undefined) return w;
  if (!measureCtx) {
    measureCtx = document.createElement("canvas").getContext("2d")!;
    measureCtx.font =
      '500 12.5px "Geist Variable", "Geist", ui-sans-serif, sans-serif';
  }
  w = measureCtx.measureText(text).width;
  if (textWidths.size > 4000) textWidths.clear();
  textWidths.set(text, w);
  return w;
}

type OcclusionCache = {
  key: string;
  results: Map<string, boolean>;
};

function project(
  map: CityMap,
  data: Catalog,
  occlusion: OcclusionCache,
  lens: Lens,
  selected: Site[],
  hover?: string,
  activeOrg?: string,
  landmarksMode = false,
  landmarkPins: LandmarkPin[] = [],
): { badges: Badge[]; ceiling: number } {
  const zoom = map.getZoom();
  const { width, height } = map.transform;
  const limit = budget(zoom, width < 768);
  const rects: PinBox[] = blocks();
  const badges: Badge[] = [];
  const ceiling = ceilingOf(rects);
  const { anchor, toScreen } = anchorer(map, ceiling);
  const footOf = (s: Site): Foot => {
    const { pinCenter, pinHeight } = buildingAnchor(s);
    return { center: pinCenter, heightM: pinHeight };
  };
  const roofOf = (s: Site) => anchor(footOf(s));
  // Generous spacing between pins keeps the city readable.
  const padX = zoom < 13.5 ? 14 : 10;
  const padY = zoom < 13.5 ? 12 : 8;
  const hasSelection = selected.length > 0;
  // In a tilted view the top of the screen is far away. Labels there shrink
  // a little, as text on a real surface would, so the horizon stops piling
  // up with full-size pills.
  const tilt = Math.max(0, Math.min(1, (map.getPitch() - 30) / 25));
  const depthAt = (y: number) =>
    1 - 0.15 * tilt * Math.max(0, Math.min(1, 1 - (y / height - 0.12) / 0.5));
  // A clear corridor from roof to street keeps neighbouring labels off
  // the selected facade, including when the camera swings around it.
  for (const site of selected) {
    const [x, y] = roofOf(site);
    const ground = toScreen(buildingAnchor(site).orbitCenter);
    const margin = Math.min(width * 0.22, 128);
    rects.push(
      new DOMRect(
        Math.min(x, ground.x) - margin,
        y,
        Math.abs(x - ground.x) + 2 * margin,
        Math.max(0, ground.y - y),
      ),
    );
  }

  /**
   * Pins the badge at the first of its `spots` that is on screen, clear of
   * those already pinned, and not `hidden` behind another building. That
   * costly 3D test runs last, only for a badge that would otherwise be pinned.
   */
  function place(
    b: Omit<Badge, "x" | "y" | "foot">,
    spots: Foot[],
    { force = false, own }: { force?: boolean; own?: string | null } = {},
  ) {
    const half = b.half ??
      textWidth(b.name) / 2 +
      (b.kind === "org" ? 25 : 15) +
      (b.secondLogo ? 11 : 0) +
      (b.more ? (textWidth("+" + b.more) + 6) / 2 : 0);
    for (const foot of spots) {
      const [x, y] = anchor(foot);
      // Reserve the dot below the label too, including over the map credit.
      const r = pinBox(x, y, half, b.up, b.down);
      if (
        !Number.isFinite(x + y) ||
        r.left < 6 ||
        r.right > width - 6 ||
        r.top < 8 ||
        r.bottom > height - 12
      )
        continue;
      if (!force && rects.some((a) => overlaps(r, a, padX, padY))) continue;
      if (own !== undefined && hidden(own, foot, x, y)) continue;
      rects.push(r);
      badges.push({ ...b, x, y, foot, half });
      return true;
    }
    return false;
  }

  // Preview the exact tenant under the directory pointer, even at a
  // shared address. The map stays put while the user scans the list.
  const preview =
    !hasSelection && activeOrg
      ? data.offices.get(activeOrg)?.find(onScreen)
      : undefined;
  const sorted = data.sites
    .map((b) => rank(b, lens, selected.includes(b), b.id === hover))
    .sort(
      (a, b) =>
        Number(b.site === selected[0]) - Number(a.site === selected[0]) ||
        Number(b.site === preview) - Number(a.site === preview) ||
        (lens.hiring ? b.roles - a.roles : 0) ||
        b.score - a.score ||
        a.site.id.localeCompare(b.site.id),
    );

  // Show only one pin for each company in the directory.
  const seenOrgs = new Set<string>();
  let used = 0;
  // A company's one pin sits on its primary office whenever that is on screen.
  // A building in front can hide a roof, whose pin would then point at the
  // wrong building. The hit test is 3D-aware and knows the whole city.
  const tilted = map.getPitch() > 30;
  const camera = map.transform.getCameraLngLat();
  const center = map.getCenter();
  const occKey = `${center.lng.toFixed(6)},${center.lat.toFixed(6)},${zoom.toFixed(3)},${map.getPitch().toFixed(2)},${map.getBearing().toFixed(2)},${width}x${height},${selected.map((s) => s.id).join(",")}`;
  if (occlusion.key !== occKey) {
    occlusion.key = occKey;
    occlusion.results.clear();
  }
  const k = Math.cos((camera.lat * Math.PI) / 180);
  const bearingRad = (map.getBearing() * Math.PI) / 180;
  const sinB = Math.sin(bearingRad);
  const cosB = Math.cos(bearingRad);
  const aheadDist = (p: number[]) =>
    (p[0] - camera.lng) * 111195 * k * sinB + (p[1] - camera.lat) * 111195 * cosB;
  const distance = ([lng, lat]: number[]) =>
    Math.hypot((lng - camera.lng) * k, lat - camera.lat);
  function hidden(own: string | null, foot: Foot, x: number, y: number) {
    const cacheKey = `${own ?? ""}|${Math.round(x)}|${Math.round(y)}`;
    const cached = occlusion.results.get(cacheKey);
    if (cached !== undefined) return cached;
    // Results come nearest first. Our roof behind another building is
    // hidden; if the ray misses our roof altogether (an odd footprint),
    // compare how far each building is from the camera.
    const outline = (g: GeoJSON.Geometry) =>
      g.type === "Polygon"
        ? g.coordinates[0]
        : g.type === "MultiPolygon"
          ? g.coordinates[0][0]
          : [];
    const hits = map.queryRenderedFeatures([x, y], {
      layers: ["org-buildings", "sculpted-occluder", "context-buildings", "vacant-buildings"],
    });
    // Up close, a building at the camera's back seems to cover the whole view.
    while (hits.length && outline(hits[0].geometry).every((p) => aheadDist(p) < 5)) hits.shift();
    const isOwn = (f: (typeof hits)[number]) =>
      f.properties.id !== undefined && f.properties.id === own;
    let result: boolean;
    if (!hits.length || isOwn(hits[0])) result = false;
    else if (hits.some(isOwn)) result = true;
    else {
      const [front] = hits;
      const other = data.buildings.get(String(front.properties.id));
      if (other) result = distance(other.center) < distance(foot.center);
      else {
        const ring = outline(front.geometry);
        result = ring.length > 0 && Math.max(...ring.map(distance)) < distance(foot.center);
      }
    }
    occlusion.results.set(cacheKey, result);
    return result;
  }
  /** Where a pin may stand: mid-roof, else a part of the roof still in view. */
  function spotsOf(site: Site): Foot[] {
    const mid = footOf(site);
    if (!tilted) return [mid];
    // Setbacks and podiums each have a roof of their own.
    if (site.massing)
      return [
        mid,
        ...[...site.massing]
          .sort((a, b) => b.top - a.top)
          .slice(0, 4)
          .map((part): Foot => ({ center: middle(part.polygon[0]), heightM: part.top }))
          .filter((spot) => inside(spot.center, site.footprint)),
      ];
    const ring =
      site.footprint.type === "Polygon"
        ? site.footprint.coordinates[0]
        : site.footprint.coordinates[0][0];
    const [cx, cy] = mid.center;
    const corners = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([ex, ey]) =>
      ring.reduce((best, p) =>
        p[0] * ex * k + p[1] * ey > best[0] * ex * k + best[1] * ey ? p : best,
      ),
    );
    return [
      mid,
      ...corners
        .map((p): [number, number] => [cx + (p[0] - cx) * 0.6, cy + (p[1] - cy) * 0.6])
        .filter((p) => inside(p, site.footprint))
        .map((center) => ({ ...mid, center })),
    ];
  }
  function onScreen(s: Site) {
    const [x, y] = roofOf(s);
    return (
      Number.isFinite(x + y) && x >= 0 && x <= width && y >= 0 && y <= height
    );
  }

  for (const { orgs: candidates, site } of sorted) {
    if (
      used >= (hasSelection ? selected.length + (width < 768 ? 2 : 6) : limit)
    )
      break;
    const [x, y] = roofOf(site);
    if (!Number.isFinite(x + y) || x < 0 || x > width || y < 0 || y > height)
      continue;

    const count = site.tenants.length;
    if (!count) continue;
    const primaryHere = (o: { id: string }) =>
      !!site.tenants.find((t) => t.orgId === o.id)?.primary;

    const isSelected = selected.includes(site);
    const previewOrg = site === preview ? candidates.find((o) => o.id === activeOrg) : undefined;
    const activeTenant =
      activeOrg && isSelected
        ? tenancyAt(site, activeOrg)
        : undefined;
    const active = activeTenant?.org;
    // Strictly ONE floating pin per company on the map. When the lead is
    // already pinned (or will be, on its main office on screen), the building
    // is labeled with its next tenant instead of vanishing with all of them.
    const org =
      active ??
      previewOrg ??
      // Companies headquartered here come first: Lyft's 185 Berry St is
      // Lyft's, not a bigger name's satellite office in the same building.
      // A search keeps its matches' order.
      (lens.query
        ? candidates
        : [...candidates].sort(
            (a, b) => Number(primaryHere(b)) - Number(primaryHere(a)),
          )
      ).find((o) => {
        if (seenOrgs.has(o.id)) return false;
        const first = data.offices.get(o.id)?.[0];
        const home = first?.tenants.some((t) => t.orgId === o.id && t.primary) ? first : undefined;
        return isSelected || !home || home === site || !onScreen(home);
      });
    if (!org) continue;

    if (!isSelected && !previewOrg && !lens.hiring && !lens.query && lens.mode === "All") {
      // At city scale only names people know; the rest appear as you zoom in.
      if (zoom < 14.3 && !["S", "A"].includes(org.tier)) continue;
      if (zoom < 15 && org.tier === "C") continue;
      // Universities, institutes and venues get labels in their own tab or
      // up close, not in place of the companies at city scale.
      if (
        zoom < 14.6 &&
        !["company", "investor", "accelerator"].includes(org.kind)
      )
        continue;
    }

    const pal = orgBrandPalette(org);
    const rest = [...site.tenants]
      .sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99))
      .map((t) => t.org)
      .filter((o) => o.id !== org.id);
    // A building page labels the building, not whichever tenant ranks first.
    if (isSelected && !activeOrg && selected.length === 1 && count > 1) {
      const placed = place(
        {
          kind: "org",
          name: site.name ?? site.addresses[0],
          building: true,
          site,
          target: { kind: "building", id: site.id },
          detail: `${site.addresses[0]} · ${count} orgs`,
        },
        [footOf(site)],
        { force: true },
      );
      if (placed) used++;
      continue;
    }
    // Distinguish a company's other offices by address. The chosen
    // building keeps the company name even when it is a satellite.
    const label = activeTenant?.role === "former"
      ? org.name + " · Former office"
      : active && site !== selected[0] ? site.addresses[0] : org.name;
    // A second logo only once the building is close enough to read as one
    // place; at district scale it doubled every label's noise.
    const second = zoom >= 16 && width >= 768
      ? rest.find(o => o.logo && lens.visible?.has(o.id)) ?? rest.find(o => o.logo)
      : undefined;
    const pair = second && zoom >= 16 && !activeTenant && label + " · " + second.name;
    const name = pair && textWidth(pair) < 160 ? pair : label;
    const asked = isSelected || !!previewOrg;
    const placed = place(
      {
        kind: "org",
        name: activeTenant && floorLabel(activeTenant)
          ? label + " · " + floorLabel(activeTenant)
          : name,
        logo: org.logo,
        secondLogo: second?.logo,
        more: rest.length - (second ? 1 : 0),
        depth: isSelected || previewOrg ? 1 : depthAt(y),
        brandHex: pal.hex,
        titanium: pal.titanium,
        initials: initialsOf(org.name),
        site,
        target: selectionFor(site),
        preview: !!previewOrg,
        detail:
          (org.approxLocation || site.addresses[0]) +
          (activeTenant?.role !== "former" && rest.length
            ? " · " + count + " tenants · with " +
              rest
                .slice(0, 3)
                .map((o) => o.name)
                .join(", ") +
              (rest.length > 3 ? ` +${rest.length - 3}` : "")
            : ""),
      },
      // The one the visitor asked for shows even from behind.
      asked ? [footOf(site)] : spotsOf(site),
      { force: site === selected[0], own: asked || !tilted ? undefined : site.id },
    );
    if (placed) {
      seenOrgs.add(org.id);
      used++;
    }
  }

  if (landmarksMode) {
    for (const lm of landmarkPins) {
      const [x, y] = anchor(lm);
      if (!Number.isFinite(x + y) || x < 0 || x > width || y < 0 || y > height)
        continue;
      place(
        {
          kind: "landmark",
          id: lm.id,
          name: lm.name,
          brandHex: lm.accent,
          landmark: lm,
          detail: lm.district,
        },
        [lm],
        // From afar the pin is how one finds the landmark, seen or not.
        { own: tilted && zoom >= 15.5 ? (LANDMARK_SITES[lm.id] ?? null) : undefined },
      );
    }
  }

  // Neighbourhoods orient the city view. They take the room the pins leave,
  // a little to one side if need be, and go once streets have names.
  if (zoom >= 12 && zoom < 15.3) {
    const metre = 1 / 111195;
    const step = 170;
    for (const { name, center } of neighbourhoods(map)) {
      const lines = wrap(name);
      const widest = Math.max(...lines.map((l) => textWidth(l.toUpperCase())));
      const letters = Math.max(...lines.map((l) => l.length));
      place(
        {
          kind: "place",
          id: "place-" + name,
          name: lines.join("\n"),
          detail: "",
          // The label is set at 11 px, tracked out by 0.14 em.
          half: (widest * 11) / 12.5 / 2 + (letters * 1.54) / 2,
          up: lines.length * 7,
          down: lines.length * 7,
        },
        [[0, 0], [0, -1], [0, 1], [-1, 0], [1, 0]].map(([e, n]) => ({
          center: [
            center[0] + (e * step * metre) / k,
            center[1] + n * step * metre,
          ] as [number, number],
          heightM: 0,
        })),
      );
    }
  }

  return { badges, ceiling };
}

const PLACE_CLASSES = ["suburb", "quarter", "neighbourhood"];
/** Neighbourhoods in the tiles in view, the broadest first. */
function neighbourhoods(map: CityMap) {
  const found = new Map<string, { name: string; center: [number, number]; order: number }>();
  const features = map.querySourceFeatures("openmaptiles", {
    sourceLayer: "place",
    filter: ["in", ["get", "class"], ["literal", PLACE_CLASSES]],
  });
  for (const f of features) {
    const name = String(f.properties.name_en ?? f.properties.name ?? "");
    if (!name || found.has(name) || f.geometry.type !== "Point") continue;
    found.set(name, {
      name,
      center: f.geometry.coordinates as [number, number],
      order: PLACE_CLASSES.indexOf(f.properties.class),
    });
  }
  return [...found.values()].sort(
    (a, b) => a.order - b.order || a.name.localeCompare(b.name),
  );
}

/** Breaks a long name once, where its two lines come out most even. */
function wrap(name: string) {
  const words = name.split(" ");
  if (name.length < 11 || words.length < 2) return [name];
  let best = [name];
  for (let i = 1; i < words.length; i++) {
    const lines = [words.slice(0, i).join(" "), words.slice(i).join(" ")];
    const longest = (l: string[]) => Math.max(...l.map((x) => x.length));
    if (longest(lines) < longest(best)) best = lines;
  }
  return best;
}

export function Labels({
  map,
  data,
  lens,
  selected,
  activeOrg,
  onSelect,
  onHover,
  onFlyLandmark,
  hover,
  landmarksMode = false,
}: {
  map: CityMap;
  data: Catalog;
  lens: Lens;
  selected: Site[];
  activeOrg?: string;
  onSelect: (s: Selection) => void;
  onFlyLandmark: (pin: LandmarkPin) => void;
  onHover: (site?: Site) => void;
  hover?: string;
  landmarksMode?: boolean;
}) {
  const overlay = useRef<HTMLDivElement>(null);
  const [badges, setBadges] = useState<Badge[]>([]);
  // What the DOM shows now, for the frames between two layouts.
  const shown = useRef<Badge[]>([]);
  const ceiling = useRef(0);
  const known = useRef(new WeakSet<Element>());
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [landmarkPins, setLandmarkPins] = useState<LandmarkPin[]>([]);
  const occlusionRef = useRef<OcclusionCache>({ key: "", results: new Map() });
  const partialRef = useRef(false);
  const fadeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const latest = useRef({ data, lens, selected, hover, activeOrg, landmarksMode, landmarkPins });
  latest.current = { data, lens, selected, hover, activeOrg, landmarksMode, landmarkPins };

  const drawRef = useRef<(invalidateOcclusion?: boolean) => void>(() => {});
  drawRef.current = (invalidateOcclusion = false) => {
    if (map.isMoving()) return;
    if (invalidateOcclusion) occlusionRef.current.key = "";
    partialRef.current = !map.areTilesLoaded();
    const cur = latest.current;
    const { badges: next, ceiling: nextCeiling } = project(
      map,
      cur.data,
      occlusionRef.current,
      cur.lens,
      cur.selected,
      cur.hover,
      cur.activeOrg,
      cur.landmarksMode,
      cur.landmarkPins,
    );
    ceiling.current = nextCeiling;
    const stay = new Set(next.map(keyOf));
    setBadges((now) => [
      ...next,
      ...now
        .filter((b) => !stay.has(keyOf(b)))
        .map((b) => ({ ...b, leaving: true })),
    ]);
    clearTimeout(fadeTimer.current);
    fadeTimer.current = setTimeout(
      () =>
        setBadges((now) =>
          now.some((b) => b.leaving) ? now.filter((b) => !b.leaving) : now,
        ),
      FADE_MS,
    );
  };

  useEffect(() => {
    if (!landmarksMode) return;
    Promise.all([import("../lib/landmarkNotes"), import("../lib/landmarkPins")]).then(
      ([n, p]) => {
        setNotes(n.LANDMARK_NOTES);
        setLandmarkPins(p.LANDMARK_PINS);
      },
      () => {},
    );
  }, [landmarksMode]);

  // Keep map & ResizeObserver listeners stable so hovering never tears them down.
  useEffect(() => {
    const root = overlay.current!;
    const settle = () => {
      if (partialRef.current) drawRef.current(true);
    };
    const follow = () => {
      const { width, height } = map.transform;
      const { anchor } = anchorer(map, ceiling.current);
      const nodes = root.children as HTMLCollectionOf<HTMLElement>;
      const pins = shown.current.map((b, i) => {
        const [x, y] = anchor(b.foot);
        nodes[i].style.translate = `${x}px ${y}px`;
        return {
          box: pinBox(x, y, b.half ?? 0, b.up, b.down),
          away: "away" in nodes[i].dataset,
          visible: x >= 0 && x <= width && y >= 0 && y <= height,
        };
      });
      givesWay(pins).forEach((out, i) => {
        if (out !== pins[i].away) nodes[i].toggleAttribute("data-away", out);
      });
    };
    const start = () => root.classList.add("is-moving");
    const stop = () => {
      if (map.isMoving()) return;
      root.classList.remove("is-moving");
      drawRef.current(true);
    };
    const onResize = () => drawRef.current(true);
    // A label is no reason for the map under it not to zoom.
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      map.getCanvasContainer().dispatchEvent(new WheelEvent(e.type, e));
    };
    const observer = new ResizeObserver(onResize);
    document
      .querySelectorAll("[data-block]")
      .forEach((n) => observer.observe(n));
    map.on("movestart", start);
    map.on("move", follow);
    map.on("moveend", stop);
    map.on("resize", onResize);
    map.on("idle", settle);
    root.addEventListener("wheel", wheel, { passive: false });
    return () => {
      clearTimeout(fadeTimer.current);
      observer.disconnect();
      map
        .off("movestart", start)
        .off("move", follow)
        .off("moveend", stop)
        .off("idle", settle)
        .off("resize", onResize);
      root.removeEventListener("wheel", wheel);
    };
  }, [map]);

  // Re-project when inputs change; camera-keyed occlusion cache skips redundant
  // 3D MapLibre raycasts whenever only hover / activeOrg changed at rest.
  useEffect(() => {
    drawRef.current(false);
  }, [map, data, lens, selected, hover, activeOrg, landmarksMode, landmarkPins]);

  useLayoutEffect(() => {
    shown.current = badges;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    Array.from(overlay.current!.children).forEach((node, i) => {
      if (!badges[i].leaving) node.removeAttribute("data-away");
      if (known.current.has(node)) return;
      known.current.add(node);
      if (!still)
        node.animate([{ opacity: 0, scale: 0.94 }, {}], {
          duration: FADE_MS,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        });
    });
  }, [badges]);

  return (
    <div className="html-overlay" ref={overlay}>
      {badges.map((b) => {
        if (b.kind === "place")
          return (
            <span
              key={keyOf(b)}
              className={"place-name" + (b.leaving ? " is-leaving" : "")}
              style={{ translate: `${b.x}px ${b.y}px` }}
            >
              {b.name}
            </span>
          );
        const chosen = !!b.site && selected.includes(b.site);
        return <button
          key={keyOf(b)}
          className={
            "badge " +
            b.kind +
            (chosen || b.preview ? " is-selected" : "") +
            (b.site && selected.length && !chosen ? " is-neighbor" : "") +
            (b.leaving ? " is-leaving" : "")
          }
          style={
            {
              translate: `${b.x}px ${b.y}px`,
              "--org-brand": b.brandHex ?? "#D4D4D4",
              "--depth": b.depth ?? 1,
            } as React.CSSProperties
          }
          onClick={() => {
            if (b.target) onSelect(b.target);
            else if (b.landmark) onFlyLandmark(b.landmark);
          }}
          aria-label={`${b.name}, ${notes[b.id ?? ""] ?? b.detail}`}
          onMouseEnter={() => onHover(b.site)}
          onMouseLeave={() => onHover()}
        >
          {b.logo ? (
            <Artwork src={base + b.logo} width={20} height={20} loading="eager" />
          ) : b.building ? (
            <span className="pin-monogram pin-building" aria-hidden="true">
              <Building2 />
            </span>
          ) : b.kind === "org" ? (
            <span
              className="pin-monogram"
              style={{
                background: b.titanium
                  ? "linear-gradient(145deg, #4a4a4a, #1a1a1a)"
                  : b.brandHex,
              }}
              aria-hidden="true"
            >
              {b.initials}
            </span>
          ) : null}
          {b.secondLogo && (
            <Artwork className="pin-second" src={base + b.secondLogo} width={20} height={20} loading="eager" />
          )}
          <span className="pin-name">{b.name}</span>
          {!!b.more && <span className="pin-more">+{b.more}</span>}
          {/* A company's building has its own card, see HoverCard. */}
          {!b.site && (
            <span className="map-tip" role="tooltip">
              {notes[b.id ?? ""] ?? b.detail}
            </span>
          )}
        </button>;
      })}
    </div>
  );
}
