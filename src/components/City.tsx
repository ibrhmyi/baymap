import type { Map as CityMap, JumpToOptions, MapMouseEvent, StyleSpecification } from "maplibre-gl";
import { useEffect, useRef, useState, useMemo } from "react";
import {
  type Catalog,
  type Selection,
  base,
  readData,
  selectedSites,
  selectionFor,
  type Site,
} from "../lib/catalog";
import { home, monitorFlights } from "../lib/homeCamera";
import { addLayers, display, updateFloors } from "../lib/mapStyle";
import type { RoofPlan } from "../lib/rooftops";
import type { facades } from "../lib/facades";
import type { landmarks3d } from "../lib/landmarks3d";
import type { Lens } from "../lib/priority";
import { borrowGround, skipFramebufferChecks, standOnGround } from "../lib/terrain";
import type { HoverCard } from "./HoverCard";
import { Labels } from "./Labels";
import { inside } from "@/lib/inside";

import type { LandmarkPin } from "@/lib/landmarkPins";

const all: Lens = {};
const none: Site[] = [];
type Props = {
  data: Catalog;
  selection?: Selection;
  onReady: (map: CityMap) => void;
  onSelect: (s: Selection) => void;
  lens?: Lens;
  highlight?: string;
  landmarksInColor?: boolean;
  landmarksMode?: boolean;
  landmark?: LandmarkPin;
  immersive?: boolean;
  onFlyLandmark: (pin: LandmarkPin) => void;
};
export function City({
  data,
  selection,
  onSelect,
  onReady,
  lens = all,
  highlight,
  landmarksInColor = true,
  landmarksMode = false,
  landmark,
  immersive,
  onFlyLandmark,
}: Props) {
  const host = useRef<HTMLDivElement>(null);
  const overview = useRef<JumpToOptions | undefined>(undefined);
  const [map, setMap] = useState<CityMap>();
  const detail = useRef<ReturnType<typeof facades> | undefined>(undefined);
  const monuments = useRef<ReturnType<typeof landmarks3d> | undefined>(
    undefined,
  );
  const landmarksInColorRef = useRef(landmarksInColor);
  const [fps, setFps] = useState<string>();
  useEffect(() => {
    if (!map || new URLSearchParams(location.search).get("benchmark") !== "1")
      return;
    let live = true;
    let stop: (() => void) | undefined;
    void import("../lib/benchmark").then(({ benchmark }) => {
      if (live) stop = benchmark(map, setFps);
    });
    return () => {
      live = false;
      stop?.();
    };
  }, [map]);
  const [failed, setFailed] = useState(false);
  // True once the first tiles are drawn; "load" fires while the canvas is still empty.
  const [painted, setPainted] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [hover, setHover] = useState<Site>();
  const activeOrg = selection?.kind === "org" ? selection.id : undefined;
  const [hoverFloor, setHoverFloor] = useState<number>();
  // The card waits for the pointer to settle, then follows it at once from
  // one building to the next. Phones, which never hover, never download it.
  const [Card, setCard] = useState<typeof HoverCard>();
  const hovering = !!hover;
  useEffect(() => {
    if (!hovering) return;
    let live = true;
    // Offline, the building still lights up; only its card stays away.
    const loading = import("./HoverCard").then((m) => m.HoverCard, () => undefined);
    const timer = setTimeout(
      () => void loading.then((loaded) => live && setCard(() => loaded)),
      120,
    );
    return () => {
      live = false;
      clearTimeout(timer);
      setCard(undefined);
    };
  }, [hovering]);
  const selected = useMemo(() => {
    const matches = selectedSites(data, selection);
    if (!immersive) return matches;
    return matches.filter((site, i) => i === 0 || site.tenants.some(
      t => t.orgId === activeOrg && t.role === "campus",
    ));
  }, [data, selection, immersive, activeOrg]);
  const profile = useMemo(() => {
    if (landmark || immersive || !selection) return;
    const district = data.districts.features.find(
      (f) => selection.kind === "district" && f.properties.id === selection.id,
    );
    const targets = selection.kind === "org" && selection.buildingId
      ? selected.slice(0, 1)
      : selected;
    if (district || targets.length) return { targets, district: district?.properties };
  }, [data, selection, selected, landmark, immersive]);
  // Request tiles at the shared address even when opening a profile.
  const initial = useRef({ landmark, office: immersive && selected[0], profile });
  useEffect(() => {
    const controller = new AbortController();
    let city: CityMap | undefined;
    function wake() {
      if (document.visibilityState === "visible") city?.triggerRepaint();
    }
    async function init() {
      // The 3D models and facade shaders only matter once WebGL is up, so
      // they download alongside MapLibre instead of in the first bundle.
      const { landmark, office, profile } = initial.current;
      const [
        { Map, MercatorCoordinate },
        style,
        { landmarks3d, facades },
        skyline,
        roofPlan,
        scene,
        initialFocus,
      ] = await Promise.all([
        import("maplibre-gl"),
        readData<StyleSpecification>("basemap.json", controller.signal),
        import("../lib/cityLayers"),
        readData<{ tiles: string[]; bay: number[] }>(
          "skyline.json",
          controller.signal,
        ).catch(() => undefined),
        readData<RoofPlan>("rooftops.json", controller.signal).catch(() => undefined),
        landmark
          ? import("./LandmarkView").then(({ landmarkFrame }) =>
              (map: CityMap) => landmarkFrame(map, landmark))
          : office
            ? import("./OfficeView").then(({ officeFrame }) =>
                (map: CityMap) => officeFrame(map, office, data))
            : undefined,
        profile ? import("../lib/camera").then((m) => m.focus) : undefined,
      ]);
      for (const source of Object.values(style.sources)) {
        if ("tiles" in source && source.tiles) {
          source.tiles = source.tiles.map((url) =>
            url.startsWith("/") ? location.origin + base + url : url,
          );
        }
      }
      if (controller.signal.aborted) return;
      const cityPath = location.origin + base + "/city/";
      const tiles = new Set(skyline?.tiles);
      const start = home(window.innerWidth < 768);
      const instance = (city = new Map({
        container: host.current!,
        style,
        // The tile pyramid is sparse offshore. An empty protobuf is a
        // valid empty vector tile, so ocean cells need no HTTP request.
        transformRequest(url) {
          if (
            tiles.size &&
            url.startsWith(cityPath) &&
            !tiles.has(url.slice(cityPath.length, -4))
          ) {
            return { url: "data:application/x-protobuf;base64," };
          }
          return { url };
        },
        ...start,
        attributionControl: false,
        // Keep the DOM and controls at native resolution. Bound only the
        // multisampled WebGL surface on Retina desktops and 3x phones.
        pixelRatio: Math.min(window.devicePixelRatio, 2),
        maxCanvasSize: [2048, 2048],
        canvasContextAttributes: {
          preserveDrawingBuffer: false,
          antialias: true,
        },
        maxPitch: 75,
        minZoom: 11.5,
        maxZoom: 20,
        dragRotate: true,
        touchPitch: true,
        maxBounds: [
          [-122.56, 37.68],
          [-122.323, 37.84],
        ],
      }));
      skipFramebufferChecks(instance);
      // MapLibre reuses one grid for the color, depth and picking passes.
      // Set its resolution before the first tile builds that shared mesh.
      instance.on("terrain", () => {
        if (!instance.terrain) return;
        instance.terrain.meshSize = 64;
        borrowGround(instance);
      });
      monitorFlights(instance);
      standOnGround(instance);
      if (scene || profile) {
        overview.current = {
          ...start,
          padding: { top: 0, right: 0, bottom: 0, left: 0 },
        };
        if (scene) instance.jumpTo(scene(instance));
        else if (profile && initialFocus)
          initialFocus(instance, data.sites, profile.targets, profile.district, false);
      }
      instance.on("webglcontextlost", (e) => {
        e.originalEvent.preventDefault();
        setRestoring(true);
      });
      instance.on("webglcontextrestored", () => {
        // MapLibre restores serialized layers only. Recreate the custom
        // buffers and reapply the active lens after the style reloads.
        instance.once("style.load", () => {
          if (controller.signal.aborted) return;
          if (monuments.current) {
            instance.addLayer(monuments.current.layer);
            monuments.current.setColorMode(landmarksInColorRef.current);
          }
          if (detail.current) instance.addLayer(detail.current.layer);
          setRestoring(false);
          wake();
        });
      });
      const paint = () => {
        if (!controller.signal.aborted) setPainted(true);
      };
      instance.once("idle", paint);
      setTimeout(paint, 5000);
      // Fetch city geometry alongside the basemap. Waiting for "load"
      // serializes the two tile requests and paints an empty neighborhood.
      instance.once("style.load", () => {
        if (controller.signal.aborted) return;
        addLayers(instance, data);
        monuments.current = landmarks3d(MercatorCoordinate, skyline?.bay);
        instance.addLayer(monuments.current.layer);
        monuments.current.setColorMode(landmarksInColorRef.current);
        detail.current = facades(
          data.sites,
          MercatorCoordinate,
          monuments.current,
          roofPlan,
        );
        instance.addLayer(detail.current.layer);
        setMap(instance);
        onReady(instance);
        // Handle for the benchmark, e2e tests and console debugging.
        (window as unknown as { baymap?: CityMap }).baymap = instance;
        window.dispatchEvent(
          new CustomEvent("baymap:ready", { detail: instance }),
        );
      });
      instance.on("error", (e) => {
        if (
          !instance.isStyleLoaded() &&
          !("sourceId" in e) &&
          !controller.signal.aborted
        )
          setFailed(true);
      });
      document.addEventListener("visibilitychange", wake);
    }
    init().catch(() => {
      if (!controller.signal.aborted) setFailed(true);
    });
    return () => {
      controller.abort();
      document.removeEventListener("visibilitychange", wake);
      city?.remove();
    };
  }, [data, onReady]);
  useEffect(() => {
    if (!map) return;
    const first = initial.current.profile;
    initial.current.profile = undefined;
    if (!landmark && !immersive && !profile) {
      if (overview.current) map.jumpTo(overview.current);
      overview.current = undefined;
      return;
    }
    overview.current ??= {
      center: map.getCenter(),
      zoom: map.getZoom(),
      pitch: map.getPitch(),
      bearing: map.getBearing(),
      padding: map.getPadding(),
    };
    if (profile && profile !== first) {
      let active = true;
      import("../lib/camera").then(
        ({ focus }) => active && focus(map, data.sites, profile.targets, profile.district),
        () => {},
      );
      return () => {
        active = false;
      };
    }
  }, [map, data, profile, landmark, immersive]);
  useEffect(() => {
    landmarksInColorRef.current = landmarksInColor;
    if (map && monuments.current && !restoring) {
      monuments.current.setColorMode(landmarksInColor);
    }
  }, [map, landmarksInColor, restoring]);
  // Shared scenes use one neutral city. Changing the lit office only
  // updates the custom glass and lights, without rebuilding vector tiles.
  const scene = !!landmark || !!immersive;
  const mapSites = scene && selected.length <= 1 ? none : selected;
  const mapLens = scene ? all : lens;
  const tenant = selected.length ? highlight ?? activeOrg : undefined;
  const mapTenant = scene ? undefined : tenant;
  useEffect(() => {
    if (map && detail.current && !restoring)
      display(map, data.sites, mapSites, mapLens, detail.current.update, scene);
  }, [map, data, mapSites, mapLens, restoring, scene]);
  useEffect(() => {
    if (!map || restoring || !scene) return;
    const ids = new Set(selected.map((site) => site.id));
    detail.current?.update(ids, new Set(), new Set(), true);
  }, [map, selected, restoring, scene]);
  // With nothing selected, the camera's centre is the middle of the map the
  // user can see, right of the directory, so the zoom buttons and keys zoom
  // there. Applied at rest, with a matching re-centre, so nothing moves.
  useEffect(() => {
    if (!map || selection || landmark || immersive) return;
    const settle = () => {
      if (map.isMoving() || map.transform.width < 768) return;
      const stack = document.querySelector("[data-stack]")?.getBoundingClientRect();
      const left = stack && stack.width > 0 && stack.left < 40 ? Math.round(stack.right + 12) : 0;
      const padding = map.getPadding();
      if (Math.abs((padding.left ?? 0) - left) < 2 && !padding.top && !padding.bottom && !padding.right) return;
      const { width, height } = map.transform;
      const center = map.unproject([left + (width - left) / 2, height / 2]);
      map.jumpTo({ center, padding: { top: 0, right: 0, bottom: 0, left } });
    };
    settle();
    map.on("moveend", settle);
    return () => {
      map.off("moveend", settle);
    };
  }, [map, selection, landmark, immersive]);
  useEffect(() => {
    if (map && !restoring) updateFloors(map, mapSites, mapTenant);
  }, [map, mapSites, mapTenant, restoring]);
  useEffect(() => {
    if (map && !restoring) {
      detail.current?.setFloors(
        immersive ? selected[0] : undefined,
        tenant,
      );
      monuments.current?.setFloors(selected, tenant);
    }
  }, [map, selected, tenant, restoring, immersive]);
  useEffect(() => {
    if (!map || !hover) return;
    const feature = { source: "buildings", id: hover.id };
    map.setFeatureState(feature, { hover: true });
    detail.current?.setHover(hover.id);
    monuments.current?.setHover(hover.id);
    return () => {
      // The map may be gone already, style and all.
      if (map.style && map.getSource("buildings"))
        map.setFeatureState(feature, { hover: false });
      detail.current?.setHover();
      monuments.current?.setHover();
    };
  }, [map, hover]);
  useEffect(() => {
    // In a building view the neighbouring company buildings stay on screen,
    // muted; they still open on click. The open building is the scene itself.
    if (!map || landmark) return;
    const open = new Set(immersive ? selected.map((b) => b.id) : []);
    let district: string | undefined;
    let frame = 0;
    let lastCursor = "";
    let lastX = -999;
    let lastY = -999;
    const setCursor = (value: string) => {
      if (lastCursor === value) return;
      lastCursor = value;
      map!.getCanvas().style.cursor = value;
    };
    function clearHover() {
      setHover(undefined);
      if (district)
        map!.setFeatureState(
          { source: "districts", id: district },
          { hover: false },
        );
      district = undefined;
      setCursor("");
    }
    function reset() {
      cancelAnimationFrame(frame);
      lastX = -999;
      lastY = -999;
      clearHover();
    }
    function hit(e: MapMouseEvent) {
      const city = e.target;
      const hits = city.queryRenderedFeatures(e.point, {
        layers: [
          "selected-floors",
          "tower-floors",
          "selected-shell",
          "org-buildings",
          "roof-caps",
          "sculpted-hit",
          "sculpted-occluder",
        ],
      });
      const front = hits[0];
      if (front) {
        const feature =
          front.layer.id === "selected-shell" || front.layer.id === "sculpted-occluder"
            ? (hits.find(
                (f) =>
                  f.source === "floors" &&
                  f.properties.id === front.properties.id,
              ) ?? front)
            : front;
        const id = feature.properties.id;
        const site = data.buildings.get(id);
        if (open.has(id)) return;
        if (site) return { site, floor: feature.properties.floor };
      }
      if (city.getZoom() < 13.5 && !immersive) {
        if (city.getPitch() === 0) {
          const site = selected.find((b) =>
            inside(e.lngLat.toArray(), b.footprint),
          );
          if (site) return { site };
        }
        const [area] = city.queryRenderedFeatures(e.point, {
          layers: ["districts-fill"],
        });
        if (area) return { district: area.properties.id };
      }
    }
    function move(e: MapMouseEvent) {
      if (e.target.isMoving()) return;
      if (Math.abs(e.point.x - lastX) < 2 && Math.abs(e.point.y - lastY) < 2) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        lastX = e.point.x;
        lastY = e.point.y;
        const result = hit(e);
        if (!result) {
          clearHover();
          return;
        }
        setCursor("pointer");
        if (district !== result.district) {
          if (district)
            e.target.setFeatureState(
              { source: "districts", id: district },
              { hover: false },
            );
          district = result.district;
          if (district)
            e.target.setFeatureState(
              { source: "districts", id: district },
              { hover: true },
            );
        }
        setHover(result.site);
        setHoverFloor(result.floor);
      });
    }
    function click(e: MapMouseEvent) {
      const result = hit(e);
      if (result?.district) onSelect({ kind: "district", id: result.district });
      if (result?.site) onSelect(selectionFor(result.site));
    }
    map.on("mousemove", move);
    map.on("click", click);
    map.on("movestart", reset);
    map.on("mouseout", reset);
    return () => {
      cancelAnimationFrame(frame);
      map
        .off("mousemove", move)
        .off("click", click)
        .off("movestart", reset)
        .off("mouseout", reset);
    };
  }, [map, data, selected, onSelect, landmark, immersive]);
  return (
    <>
      {fps && (
        <output className="map-error" data-block>
          {fps}
        </output>
      )}
      <div
        id="city"
        ref={host}
        className={map && painted && !restoring ? "ready" : ""}
      />
      {map && painted && !restoring && !landmark && (
        <>
          {!immersive && <Labels
            onFlyLandmark={onFlyLandmark}
            map={map}
            activeOrg={activeOrg ?? highlight}
            data={data}
            lens={lens}
            selected={selected}
            hover={hover?.id}
            onSelect={onSelect}
            onHover={(site) => {
              setHover(site);
              setHoverFloor(undefined);
            }}
            landmarksMode={landmarksMode}
          />}
          {Card && hover && (
            <Card map={map} site={hover} floor={hoverFloor} />
          )}
        </>
      )}
      {(restoring || (failed && !map)) && (
        <div className="map-error" role="status">
          {restoring
            ? "Restoring map…"
            : landmark
              ? "3D unavailable · Showing preview"
              : immersive
                ? "3D unavailable · Close to browse the directory"
                : "Map unavailable · Browse the directory"}
        </div>
      )}
    </>
  );
}
