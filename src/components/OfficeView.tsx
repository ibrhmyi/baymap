import { foundrySquare } from "@/lib/foundrySquare";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { MapControls } from "./MapControls";
import type { Map as CityMap } from "maplibre-gl";
import { officeAddress, tenancyAt, type Catalog, type Selection, type Site } from "@/lib/catalog";
import { floorLabel, occupied, UNCONFIRMED, type Details } from "@/lib/view";
import { floorHex } from "@/lib/xray";
import { clearBearing } from "@/lib/camera";
import { buildingAnchor } from "@/lib/buildingAnchor";
import { footprintRadius, widePitch } from "@/lib/officeFraming";
import { OFFICE_TOWERS } from "@/lib/sculpted";
import { thirdStreet } from "@/lib/thirdStreet";
import { TOWNSEND } from "@/lib/townsend";
import { brannanView, marketView, MINNA, PHELAN, SECOND } from "@/lib/officeFronts";
import {
  SceneTools,
  rotateBearing,
  sceneBearing,
  sceneParam,
  useDetail,
  inDetail,
} from "./SceneTools";
import { type Detail, closeFrame, orbitBuilding, orbitDetail } from "@/lib/orbit";
import { facadeGrid } from "@/lib/colors";
import { Logo } from "./Explore";
import { officePostcard } from "@/lib/postcard";
import { mountOfficeSign, signCeiling } from "@/lib/officeSign";

/** A scrolling list that fades at the end where it goes on. */
function FadingList({ children }: { children: ReactNode }) {
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = list.current!;
    const update = () => {
      el.toggleAttribute("data-above", el.scrollTop > 2);
      el.toggleAttribute(
        "data-below",
        el.scrollTop + el.clientHeight < el.scrollHeight - 2,
      );
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    el.addEventListener("scroll", update, { passive: true });
    return () => {
      observer.disconnect();
      el.removeEventListener("scroll", update);
    };
  }, [children]);
  return <div className="floor-list" ref={list}>{children}</div>;
}

// Minna is only twelve metres wide between the office and the tower
// opposite. Keep the orbit on the street side of the front windows.
const minnaFront: [number, number] = [-122.4003928, 37.7867524];
const minnaStops = [-120, 30];
function minnaWide(map: CityMap) {
  // The zoom limit pushes the lens farther down the block on tall
  // screens. Keep both camera stops inside the twelve-metre street.
  const { cameraToCenterDistance, pixelsPerMeter } = map.transform;
  const zoom = Math.min(
    19.95,
    map.getZoom() + Math.log2(cameraToCenterDistance / (63 * pixelsPerMeter)),
  );
  const range = cameraToCenterDistance / (pixelsPerMeter * 2 ** (zoom - map.getZoom()));
  const pitch = 54;
  const turn = Math.asin(9 / (range * Math.sin(pitch * Math.PI / 180))) * 180 / Math.PI;
  return { zoom, pitch, stops: [-135 + turn, 45 - turn] };
}

// Look over the low building opposite the court, between the towers
// at 222 Second and 250 Second. Aim just above the front of the atrium.
const secondStops = [51, 68];

function sidebar(map: CityMap) {
  const panel = map.getContainer().closest("main[data-embedded]")?.querySelector("aside");
  return panel && map.transform.width >= 768 ? Math.round(panel.getBoundingClientRect().right) : 0;
}

// How much of the map's lower edge the phone's sheet covers: a company opens
// it low, a building half way (--sheet in spatial.css).
function sheetCover(map: CityMap) {
  const main = map.getContainer().closest<HTMLElement>("main[data-embedded]");
  const sheet =
    main?.dataset.detent === "peek" ? Math.min(294, innerHeight * 0.4) : innerHeight * 0.54;
  return Math.max(0, sheet - (innerHeight - map.getContainer().getBoundingClientRect().bottom));
}

function orbitPivotElevation(site: Site) {
  if (site.id === MINNA || site.id === SECOND) return 0;
  const { orbitHeight } = buildingAnchor(site);
  // Lift the orbit pivot to the vertical midpoint for mid-rise and tall
  // buildings so rotating and zooming stay centered on the building's 3D mass.
  // Keep low buildings (<= 16 m) ground-clamped so hillside terrain stays exact.
  return orbitHeight > 16 ? Math.round(orbitHeight * 0.48 * 10) / 10 : 0;
}

function frame(map: CityMap, site: Site, bearing: number, signed: boolean) {
  const left = sidebar(map);
  const fullWidth = map.transform.width;
  const width = fullWidth - left;
  const { height, pixelsPerMeter, cameraToCenterDistance } = map.transform;
  const anchor = buildingAnchor(site);
  const building = anchor.orbitHeight;
  const pinTop = anchor.pinHeight;
  const halfWidth = footprintRadius(anchor.orbitCenter, site.footprint);
  if (site.id === SECOND) {
    const distance = Math.max(112, (63 * cameraToCenterDistance) / width);
    return {
      center: [-122.397178, 37.786336] as [number, number],
      bearing: bearing <= 59 ? secondStops[0] : secondStops[1],
      pitch: 45,
      zoom: map.getZoom() + Math.log2(cameraToCenterDistance / distance / pixelsPerMeter),
      padding: { top: 0, bottom: 0, left, right: 0 },
    };
  }
  if (site.id === MINNA) {
    const { zoom, pitch, stops } = minnaWide(map);
    return {
      center: minnaFront,
      bearing: bearing < 0 ? stops[0] : stops[1],
      pitch,
      zoom,
      padding: { top: 0, bottom: 0, left, right: 0 },
    };
  }
  const pitch =
    (entranceBearing(site.id) === undefined ? site.widePitch : undefined) ??
    widePitch(building, halfWidth);
  const rad = (pitch * Math.PI) / 180;
  const embedded = !!map.getContainer().closest("main[data-embedded]");
  const small = fullWidth < 768;
  const pivotZ = orbitPivotElevation(site);

  // Clean UI-only padding keeps the building centered in the free viewport
  // at every zoom level (never shifting the pivot to the bottom edge).
  const phone = small && embedded;
  const ceiling = phone && !signed ? 84 : signCeiling(map) + 18;
  const padTop = phone ? ceiling : small ? 84 : 96;
  const padBottom = small
    ? embedded
      ? Math.round(sheetCover(map)) + 20
      : 176
    : embedded
      ? 36
      : 128;
  const centerY = (height + padTop - padBottom) / 2;
  const roomAbove = Math.max(80, centerY - ceiling);
  const roomBelow = Math.max(80, height - padBottom - 16 - centerY);
  const availW = Math.max(140, width - 32);

  const up = Math.max(0, pinTop - pivotZ);
  const down = pivotZ;
  const sinP = Math.sin(rad);
  const cosP = Math.cos(rad);
  const D = cameraToCenterDistance;

  // Binary search for the tightest scale (pixelsPerMeter) that keeps the full
  // building, its footprint depth, and its rooftop pin comfortably in frame.
  let lo = 0.05;
  let hi = Math.min(
    (availW * 0.37) / Math.max(1, halfWidth),
    up > 0 ? (0.55 * D) / (up * cosP) : 20,
    20,
  );
  for (let i = 0; i < 14; i++) {
    const s = (lo + hi) / 2;
    const depthPx = halfWidth * cosP * s;
    const upPx = (up * sinP * s) / Math.max(0.15, 1 - (up * cosP * s) / D) + depthPx;
    const downPx = (down * sinP * s) / (1 + (down * cosP * s) / D) + depthPx;
    if (upPx <= roomAbove && downPx <= roomBelow) lo = s;
    else hi = s;
  }

  const zoom = Math.max(
    map.getMinZoom(),
    Math.min(19.5, map.getZoom() + Math.log2(lo / pixelsPerMeter)),
  );
  return {
    center: anchor.orbitCenter,
    zoom,
    pitch,
    bearing,
    padding: {
      left,
      right: 0,
      top: padTop,
      bottom: padBottom,
    },
  };
}

function officeDetail(site: Site, bearing: number, levels?: number[]): Detail {
  const tower = OFFICE_TOWERS.get(site.id);
  const { height, storey } = facadeGrid(site);
  const rise = tower ? tower.occupiedHeight / site.floors : storey;
  const target = levels?.length
    ? (Math.max(...levels) - 0.5) * rise
    : (tower?.occupiedHeight ?? height) * 0.66;
  const anchor = buildingAnchor(site);
  const halfWidth = footprintRadius(anchor.orbitCenter, site.footprint);
  // A broad, low office seen from above hides its entrance behind the
  // roof. Look across the facade from just over the opposite sidewalk.
  const brannan = brannanView(site.id);
  const market = marketView(site.id);
  if (site.id === MINNA) {
    return {
      center: minnaFront,
      elevation: Math.max(1, target - 1.7),
      pitch: 74,
      distance: 33,
    };
  }
  if (site.id === SECOND) {
    // The opposite tower is just 31 metres from this pivot. Move along
    // Second Street to see both wings, or across it to face the arcade.
    const along = Math.cos((bearing - 45) * Math.PI / 180);
    return {
      center: [-122.397247, 37.786212],
      elevation: levels?.length ? Math.max(3, target - 2) : 7.25,
      pitch: 74,
      distance: 27 / Math.max(0.48, along),
    };
  }
  if (site.id === "b-1515-3rd-st") {
    // Look down Third Street, keeping the lens on the tram tracks
    // between the Commons and the buildings on the west sidewalk.
    const along = Math.cos((bearing - 85.5) * Math.PI / 180);
    return {
      center: [-122.389154, 37.769392],
      elevation: levels?.length ? Math.max(3, target - 2) : 13,
      pitch: 73,
      distance: 31 / Math.max(.47, along),
    };
  }
  if (market) {
    const flatiron = site.id === PHELAN;
    return {
      center: market.center,
      pitch: flatiron ? 73 : 65,
      elevation: Math.max(5, target - (flatiron ? 4 : 12)),
      span: levels?.length ? 39 : 55,
      minDistance: halfWidth + 20,
    };
  }
  const lowRise = brannan || (!levels?.length && site.id === TOWNSEND);
  const automatic = entranceBearing(site.id) === undefined;
  const clearPitch = automatic ? site.viewPitch : undefined;
  const pitch = clearPitch ?? (lowRise ? 74 : target > halfWidth ? 70 : 61);
  const angle = (pitch * Math.PI) / 180;
  return {
    center: brannan?.center ?? (automatic && site.detailCenter ? site.detailCenter : anchor.orbitCenter),
    pitch,
    // Aim just below the floor at the core to center the near windows.
    elevation: Math.max(0, target - (0.55 * halfWidth) / Math.tan(angle)),
    span: lowRise
      ? height * 2.35
      : Math.max(26, Math.min(66, rise * 10)),
    minDistance: (halfWidth + 24) / Math.sin(angle),
  };
}

function entranceBearing(id: string) {
  if (id === TOWNSEND) return -53;
  return OFFICE_TOWERS.get(id)?.bearing ??
    thirdStreet.get(id)?.bearing ??
    foundrySquare.get(id)?.bearing ??
    brannanView(id)?.bearing ??
    marketView(id)?.bearing;
}

function bearings(map: CityMap, site: Site, detail: boolean) {
  if (detail && site.id === "b-1515-3rd-st") return [26, 85, 110, 144];
  if (site.id === SECOND) return detail ? [-16, 11, 106] : secondStops;
  if (site.id === MINNA) return detail ? minnaStops : minnaWide(map).stops;
  // Custom towers have a preferred opening angle, but still need the
  // surveyed stops to keep neighboring towers out of the line of sight.
  if (!OFFICE_TOWERS.has(site.id) && entranceBearing(site.id) !== undefined) return;
  return detail ? site.viewAngles : site.wideAngles ?? site.viewAngles;
}

/** Where the clearest view shows a blank wall, look towards the front instead. */
const FRONTS = new Map([
  ["b-1300-bryant-st", -58], ["b-350-treat-ave", -78],
  ["b-999-brannan-st", 90], ["b-2445-16th-st", 131],
]);

function defaultBearing(map: CityMap, site: Site, data: Catalog) {
  const detail = inDetail();
  if (site.id === MINNA) {
    const [reverse, front] = minnaStops;
    return sceneBearing(front) < 0 ? reverse : front;
  }
  const front = FRONTS.get(site.id);
  if (front !== undefined) {
    const off = (b: number) => Math.abs(((b - front + 540) % 360) - 180);
    const [near = front] = [...(bearings(map, site, detail) ?? [])].sort((a, b) => off(a) - off(b));
    return sceneBearing(off(near) < 25 ? near : front);
  }
  return sceneBearing(
    (detail ? undefined : marketView(site.id)?.wide) ??
      entranceBearing(site.id) ?? bearings(map, site, detail)?.[0] ?? clearBearing(site, 20, data.sites),
  );
}

export function officeFrame(map: CityMap, site: Site, data: Catalog, signed: boolean) {
  const bearing = defaultBearing(map, site, data);
  if (inDetail()) return closeFrame(map, officeDetail(site, bearing), bearing, sidebar(map));
  return frame(map, site, bearing, signed);
}

type Props = {
  embedded: boolean;
  collapsed: boolean;
  map?: CityMap;
  data: Catalog;
  view: Details;
  inspect: (s: Selection) => void;
  close: () => void;
  highlight: (id?: string) => void;
};

export function OfficeView({
  embedded,
  collapsed,
  map,
  data,
  view,
  inspect,
  close,
  highlight,
}: Props) {
  const { org } = view;
  const site = data.buildings.get(view.site.id)!;
  const offices = org ? (data.offices.get(org.id) ?? []) : [];
  const index = offices.indexOf(site);
  const top = (t: (typeof site.tenants)[number]) =>
    Math.max(...occupied(t, site.floors));
  const floors = site.tenants
    .filter((t) => t.floors.length || t.wholeBuilding)
    .sort((a, b) => top(b) - top(a));
  const [selected, select] = useState(() => {
    if (org) return;
    const id = new URLSearchParams(location.search).get("tenant");
    return floors.find((t) => t.orgId === id)?.orgId;
  });
  const activeId = org?.id ?? selected;
  const active = activeId ? tenancyAt(site, activeId) : undefined;
  // A company's own page always flies its sign over the roof.
  const signed = !!org;
  const title = active?.org.name ?? view.title;
  const selectedButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    selectedButton.current?.scrollIntoView({ block: "nearest" });
  }, [selected]);
  const zoom = useDetail();
  const detail = zoom.detail;
  const levels = detail ? active?.floors : undefined;

  useEffect(() => {
    if (!map || !active || active.role === "former") return;
    // When the roof leaves the close-up, use the inspected facade instead.
    const shot = detail ? officeDetail(site, map.getBearing(), levels) : undefined;
    const anchor = buildingAnchor(site);
    return mountOfficeSign(
      map,
      active,
      shot?.center ?? anchor.pinCenter,
      shot?.elevation ?? anchor.pinHeight,
    );
  }, [map, site, active, detail, levels]);

  useEffect(() => {
    if (!map) return;
    const bearing = defaultBearing(map, site, data);
    const shot = detail ? officeDetail(site, bearing, levels) : undefined;
    const anchor = buildingAnchor(site);
    const stop = shot
      ? orbitDetail(map, shot, bearing, shot.center, sidebar(map))
      : orbitBuilding(
          map,
          anchor.orbitCenter,
          orbitPivotElevation(site),
          frame(map, site, bearing, signed),
        );
    const resize = () =>
      map.jumpTo(
        shot
          ? closeFrame(map, officeDetail(site, map.getBearing(), levels), map.getBearing(), sidebar(map))
          : frame(map, site, map.getBearing(), signed),
      );
    map.on("resize", resize);
    return () => {
      stop?.();
      map.off("resize", resize);
    };
  }, [map, site, data, detail, levels, signed, embedded, collapsed]);

  useEffect(() => {
    highlight(selected);
    return () => highlight(undefined);
  }, [highlight, selected]);

  /** The address an arrow leads to, shown as its tooltip. */
  function neighbor(delta: number) {
    const office = offices[(index + delta + offices.length) % offices.length];
    return office?.addresses[0] ?? "";
  }

  function move(delta: number) {
    if (!org) return;
    const office = offices[(index + delta + offices.length) % offices.length];
    inspect({
      kind: "org",
      id: org.id,
      buildingId: office === offices[0] ? undefined : office.id,
    });
  }

  return (
    <>
    {/* Outside the scene so it matches the map's own controls exactly. */}
      {map && (
        <MapControls
          map={map}
          turn={() => {
            const stops = bearings(map, site, detail)?.slice().sort((a, b) => a - b);
            const bearing = rotateBearing(map, stops);
            if (detail) {
              const view = closeFrame(map, officeDetail(site, bearing, levels), bearing, sidebar(map));
              if (site.id === MINNA || site.id === SECOND) map.jumpTo(view);
              else map.easeTo({ ...view, duration: 1100 });
              return;
            }
            const view = frame(map, site, bearing, signed);
            // A sweeping turn would pass through the opposite tower.
            if (site.id === MINNA || site.id === SECOND) {
              map.jumpTo(view);
              return;
            }
            // Keep the user's current zoom & pitch while orbiting cleanly
            // around the building's true 3D center.
            map.easeTo({
              center: view.center,
              padding: view.padding,
              bearing,
              zoom: map.getZoom(),
              duration: 1000,
            });
          }}
        />
      )}
    <section
      className="landmark-view office-view"
      aria-label="3D building viewer"
    >
      <SceneTools
        embedded={embedded}
        map={map}
        postcard={officePostcard(view, site, selected)}
        sceneId={site.id}
        close={close}
        label="building view"
        move={offices.length > 1 ? move : undefined}
      />
      {!org && floors.length > 0 && (
        <div
          className="floor-rail"
          role="group"
          aria-label="Highlight a tenant"
        >
          <FadingList>{floors.map((t) => (
            <button
              key={t.orgId}
              ref={selected === t.orgId ? selectedButton : undefined}
              aria-pressed={selected === t.orgId}
              aria-label={t.org.name + " · " + floorLabel(t)}
              title={t.org.name + " · " + floorLabel(t)}
              style={{ "--floor": floorHex(site.tenants, top(t)) } as CSSProperties}
              onClick={() => {
                const id = selected === t.orgId ? undefined : t.orgId;
                sceneParam("tenant", id);
                select(id);
              }}
            >
              <Logo src={t.org.logo} org={t.org} size={26} />
              {t.wholeBuilding
                ? "All"
                : (t.floorsSource === "suite-heuristic" ? "~" : "") + top(t)}
            </button>
          ))}</FadingList>
        </div>
      )}
      <div className="scene-caption">
        {(!embedded || collapsed) && <div aria-live="polite" aria-atomic="true">
          <p>
            {[
              view.district,
              offices.length > 1 &&
                "Office " + (index + 1) + " of " + offices.length,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <h1>
            {active?.org.logo && (
              <Logo src={active.org.logo} org={active.org} size={48} />
            )}
            {title}
          </h1>
          <span>
            {[
              active
                ? officeAddress(active)
                : site.name && site.addresses[0],
              active
                ? floorLabel(active, site) || (active.role !== "former" && UNCONFIRMED)
                : (site.estimatedFloors ? "About " : "") + site.floors + " floors",
              Math.round(site.heightM) + " m",
            ]
              .filter(Boolean)
              .join(" · ")}
          </span>
        </div>}
        <div className="scene-nav">
          {offices.length > 1 && (
            <button
              aria-label={"Previous office · " + neighbor(-1)}
              data-tip={"← " + neighbor(-1)}
              onClick={() => move(-1)}
            >
              <ArrowLeft />
            </button>
          )}
          {offices.length > 1 && (
            <button
              aria-label={"Next office · " + neighbor(1)}
              data-tip={neighbor(1) + " →"}
              onClick={() => move(1)}
            >
              <ArrowRight />
            </button>
          )}
        </div>
      </div>
    </section>
    </>
  );
}
