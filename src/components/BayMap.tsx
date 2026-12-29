"use client";
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { Map as CityMap } from "maplibre-gl";
import { ChevronLeft, X, Info } from "lucide-react";
import {
  directory,
  loadCatalog,
  readData,
  selectedSites,
  type Catalog,
  type Selection,
} from "@/lib/catalog";
import { details, path, selectionAt, type Details } from "@/lib/view";
import { home } from "@/lib/camera";
import { buildingAnchor } from "@/lib/buildingAnchor";
import type { LandmarkPin } from "@/lib/landmarkPins";
import { LANDMARK_COUNT } from "@/lib/landmarkCount";
import { City } from "./City";
import type { Hiring } from "@/lib/schema";
import { Age } from "./HiringSummary";
import {
  AboutLink,
  TopDock,
  matches,
  type Filters,
  type Menu,
} from "./CommandBar";
import { ExploreView, type SortMode } from "./Explore";
import { MapControls } from "./MapControls";
import { IconButton, Sheet, type Detent } from "./ui";

// Direct profile URLs still render on the server. A map visitor only
// downloads the profile and landmark controls on opening the first one.
const Share = lazy(() => import("./Share"));
const OrgView = lazy(() =>
  import("./Inspector").then((m) => ({ default: m.OrgView })),
);
const BuildingView = lazy(() =>
  import("./Inspector").then((m) => ({ default: m.BuildingView })),
);
const LandmarkView = lazy(() =>
  import("./LandmarkView").then((m) => ({ default: m.LandmarkView })),
);

const OfficeView = lazy(() =>
  import("./OfficeView").then((m) => ({ default: m.OfficeView })),
);

type Frame = {
  selection?: Selection;
  landmark?: LandmarkPin;
  immersive?: boolean;
  scroll: number;
};
function landmarkUrl(pin: LandmarkPin) {
  return path() + "?landmark=" + pin.id.slice(3);
}
function matchesLocation(frame: Frame) {
  const expected = new URL(path(frame.selection), location.origin);
  const actual = new URL(location.href);
  if (!!frame.immersive !== (actual.searchParams.get("view") === "3d"))
    return false;
  if (frame.landmark)
    return actual.pathname === path() &&
      actual.searchParams.get("landmark") === frame.landmark.id.slice(3);
  if (actual.searchParams.has("landmark")) return false;
  if (!frame.selection && actual.pathname === "/") return true;
  return (
    expected.pathname === actual.pathname.replace(/\/?$/, "/") &&
    expected.searchParams.get("office") === actual.searchParams.get("office")
  );
}

let cachedPins: LandmarkPin[] | undefined;
function loadLandmarkPin(id: string | null): Promise<LandmarkPin | undefined> {
  if (!id) return Promise.resolve(undefined);
  const full = "lm-" + id;
  if (cachedPins) return Promise.resolve(cachedPins.find((lm) => lm.id === full));
  return import("@/lib/landmarkPins").then(
    ({ LANDMARK_PINS }) => {
      cachedPins = LANDMARK_PINS;
      return LANDMARK_PINS.find((lm) => lm.id === full);
    },
    () => undefined,
  );
}

function useStack(data?: Catalog, initial?: Details) {
  const stack = useRef<Frame[]>([{ selection: initial?.selection, scroll: 0 }]);
  const [frame, setFrame] = useState({ position: 0 });
  const [landmarkLoading, setLandmarkLoading] = useState(false);
  const { position } = frame;
  function go(position: number) {
    setFrame({ position });
  }
  const pane = useRef<HTMLDivElement>(null);

  const selection = stack.current[position].selection;
  function save() {
    stack.current[position].scroll = pane.current?.scrollTop ?? 0;
  }
  function sharedBuilding(entry?: Selection): Selection | undefined {
    if (entry?.kind !== "org") return;
    const site = data ? selectedSites(data, entry)[0] : initial?.site;
    if (site && site.tenants.length > 1 && site.tenants.some(t => t.orgId === entry.id))
      return { kind: "building", id: site.id };
  }
  function push(s: Selection) {
    save();
    stack.current.length = position + 1;
    function append(entry: Selection) {
      const bayIndex = stack.current.length;
      const parent = stack.current[bayIndex - 1].selection;
      const buildingParent = parent?.kind === "building" ? parent.id : undefined;
      window.history.pushState({ bayIndex, buildingParent }, "", path(entry));
      stack.current.push({ selection: entry, scroll: 0 });
    }
    // Named search and directory hits open immediately, with the same
    // parent in browser history as a trip through the building pin.
    const parent = sharedBuilding(s);
    if (parent && !(selection?.kind === "building" && selection.id === parent.id))
      append(parent);
    append(s);
    go(stack.current.length - 1);
  }
  const immersive = stack.current[position].immersive;
  function inspect(site: Selection) {
    if (!immersive) return push(site);
    const url = new URL(path(site), location.origin);
    url.searchParams.set("view", "3d");
    stack.current[position] = { selection: site, immersive: true, scroll: 0 };
    window.history.replaceState({ bayIndex: position }, "", url);
    go(position);
  }
  const landmark = stack.current[position].landmark;
  function visit(pin: LandmarkPin) {
    if (landmark) {
      stack.current[position].landmark = pin;
      window.history.replaceState({ bayIndex: position }, "", landmarkUrl(pin));
      go(position);
    } else {
      save();
      stack.current.splice(position + 1, Infinity, {
        landmark: pin,
        scroll: 0,
      });
      window.history.pushState(
        { bayIndex: position + 1 },
        "",
        landmarkUrl(pin),
      );
      go(position + 1);
    }
  }
  function reset(target?: Selection) {
    stack.current = [{ selection: target, scroll: 0 }];
    window.history.replaceState({ bayIndex: 0 }, "", path(target));
    go(0);
  }
  // A direct link has no in-app history. Give its Back button a parent
  // without adding a synthetic entry on every page reload.
  const previous = position ? stack.current[position - 1].selection : sharedBuilding(selection);
  function back() {
    // A reload loses the in-memory stack but preserves the real parent.
    if (position || (previous && history.state?.buildingParent === previous.id))
      window.history.back();
    else if (immersive) {
      stack.current[0].immersive = false;
      window.history.replaceState({ bayIndex: 0 }, "", path(selection));
      go(0);
    } else reset(previous);
  }
  useLayoutEffect(() => {
    delete document.documentElement.dataset.scene; // see layout.tsx
    window.history.replaceState({ ...window.history.state, bayIndex: 0 }, "");
    const query = new URLSearchParams(location.search);
    const lmId = !initial ? query.get("landmark") : null;
    if (lmId) {
      setLandmarkLoading(true);
      void loadLandmarkPin(lmId).then((pin) => {
        if (pin) stack.current[0].landmark = pin;
        setLandmarkLoading(false);
        go(0);
      });
    }
    if (initial?.site && query.get("view") === "3d") {
      stack.current[0].immersive = true;
      go(0);
    }
    const slug = query.get("office");
    const office = initial?.other.find((site) => site.id === "b-" + slug);
    if (slug && office && initial?.selection.kind === "org") {
      stack.current[0].selection = {
        ...initial.selection,
        buildingId: office.id,
      };
      go(0);
    }
  }, [initial]);
  // Subscribed once and pointed at the latest closure: re-subscribing on
  // every render could drop a Back press that landed between renders, which
  // left the profile open on the home URL.
  const onPop = useRef<(e: PopStateEvent, page: object) => void>(undefined);
  onPop.current = (e, page) => {
    const next = e.state?.bayIndex ?? 0;
    if (stack.current[next] && matchesLocation(stack.current[next])) {
      save();
      go(next);
      return;
    }
    // An entry from before a reload, or before a phone dropped the tab: read
    // it from its address. Reloading would start the city over, and lose a
    // second Back pressed meanwhile.
    const target = data && selectionAt(data, location);
    const lmId = target ? null : new URLSearchParams(location.search).get("landmark");
    const cachedLm = lmId && cachedPins ? cachedPins.find((lm) => lm.id === "lm-" + lmId) : undefined;
    const found: Frame = {
      selection: target ?? undefined,
      landmark: cachedLm,
      immersive: new URLSearchParams(location.search).get("view") === "3d",
      scroll: 0,
    };
    if (!data || target === null || !matchesLocation(found)) {
      location.reload();
      return;
    }
    // The router would swap in the page this entry was made on, and with it a
    // new map. Move the entry onto the page that is open instead.
    e.stopImmediatePropagation();
    const own = { bayIndex: 0, buildingParent: e.state?.buildingParent };
    window.history.replaceState({ ...page, ...own }, "");
    window.history.replaceState(own, "", location.href);
    stack.current = [found];
    go(0);
  };
  useEffect(() => {
    const page = window.history.state;
    const pop = (e: PopStateEvent) => onPop.current?.(e, page);
    // Ahead of the router's own listener.
    window.addEventListener("popstate", pop, true);
    return () => window.removeEventListener("popstate", pop, true);
  }, []);
  useLayoutEffect(() => {
    if (pane.current) pane.current.scrollTop = stack.current[position].scroll;
  }, [position, selection]);
  return {
    selection,
    landmark,
    landmarkLoading,
    immersive,
    inspect,
    visit,
    push,
    back,
    homeView: () => reset(),
    pane,
    previous,
  };
}

export function BayMap({ initial }: { initial?: Details }) {
  const [data, setData] = useState<Catalog>();
  const {
    landmark,
    landmarkLoading,
    immersive,
    inspect,
    visit,
    selection,
    push,
    back,
    homeView,
    pane,
    previous,
  } = useStack(data, initial);
  const [error, setError] = useState(false);
  const [map, setMap] = useState<CityMap>();
  const [highlight, setHighlight] = useState<string>();
  const [menu, show] = useState<Menu>(null);
  const [collapsed, collapse] = useState(false);
  useEffect(() => {
    if (!initial && innerWidth >= 768 && innerWidth < 1024) collapse(true);
  }, [initial]);
  const [detent, setDetent] = useState<Detent>("peek");
  const [sort, setSort] = useState<SortMode>("Featured");
  const [filters, setFilters] = useState<Filters>({
    mode: "All",
    hiringOnly: false,
    tags: [],
  });
  const [postings, setPostings] = useState<Map<string, Hiring>>();
  const needsJobs =
    menu === "search" || selection?.kind === "org" || filters.hiringOnly;

  useEffect(() => {
    if (!needsJobs || postings) return;
    const controller = new AbortController();
    readData<Hiring[]>("hiring.json", controller.signal)
      .then((rows) => setPostings(new Map(rows.map((row) => [row.orgId, row]))))
      .catch(() => {
        /* summaries and board links work offline */
      });
    return () => controller.abort();
  }, [needsJobs, postings]);

  const jobs = useMemo(
    () =>
      new Map(
        data?.orgs.flatMap((o) =>
          o.hiring ? [[o.id, o.hiring] as const] : [],
        ),
      ),
    [data],
  );

  const lens = useMemo(
    () => ({
      visible: new Set(
        data?.orgs.filter((o) => matches(o, filters)).map((o) => o.id),
      ),
      hiring: filters.hiringOnly,
      mode: filters.mode,
      jobs,
    }),
    [data, filters, jobs],
  );

  const view = selection
    ? data
      ? details(data, selection)
      : initial
    : undefined;
  const office = !!view?.site && !error;
  // Old ?view=3d links still open the standalone scene.
  const fullScreen = immersive && office;
  const embedded = office && !fullScreen;
  const district = selection?.kind === "district" ? selection.id : undefined;

  const current = useMemo(
    () => data && directory(data, undefined, undefined),
    [data],
  );
  // Count each organization once, even when it has several offices.
  const categoryRows = useMemo(() => {
    if (!data) return [];
    const offices = district ? directory(data, undefined, undefined, district) : current;
    const category = { ...filters, hiringOnly: false };
    return offices?.filter(t => matches(t.org, category)) ?? [];
  }, [current, data, district, filters]);
  const rows = useMemo(() => filters.hiringOnly
    ? categoryRows.filter(t => lens.visible.has(t.orgId))
    : categoryRows, [categoryRows, filters.hiringOnly, lens]);
  const prior = previous && data ? details(data, previous) : undefined;

  useEffect(() => {
    const controller = new AbortController();
    loadCatalog(controller.signal)
      .then(setData)
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!map || landmark || fullScreen) return;
    function drag() {
      setDetent("peek");
    }
    map.on("dragstart", drag);
    return () => {
      map.off("dragstart", drag);
    };
  }, [map, landmark, fullScreen]);

  useEffect(() => {
    setHighlight(undefined);
    show(null);
    if (selection) {
      collapse(false);
      setDetent(selection.kind === "org" ? "peek" : "half");
    } else if (filters.mode !== "All") {
      collapse(false);
      setDetent("half");
    } else setDetent("peek");
  }, [selection, filters.mode]);

  const open = useCallback(
    (s: Selection) => {
      show(null);
      if (s.kind === "building" && previous?.kind === "building" && s.id === previous.id) {
        back();
        return;
      }
      if (
        s.kind === "org" &&
        s.buildingId &&
        data?.offices.get(s.id)?.[0].id === s.buildingId
      )
        push({ kind: "org", id: s.id });
      else push(s);
    },
    [push, data, previous, back],
  );

  function toggle() {
    if (innerWidth < 768) setDetent(detent === "peek" ? "half" : "peek");
    else collapse(!collapsed);
  }

  function changeFilters(f: Filters) {
    const next =
      f.mode === "Landmarks"
        ? {
            ...f,
            hiringOnly: false,
            roleFamily: undefined,
            jobType: undefined,
            workplace: undefined,
          }
        : f;
    setFilters(next);
    if (next.mode !== filters.mode) {
      collapse(false);
      if (selection && (!district || next.mode === "Landmarks")) homeView();
    }
    if (next.hiringOnly && detent === "peek") setDetent("half");
    if (pane.current) pane.current.scrollTop = 0;
  }

  const landmarksMode = filters.mode === "Landmarks";

  function flyToLandmark(lm: LandmarkPin) {
    show(null);
    visit(lm);
  }

  const keyRef = useRef<(e: KeyboardEvent) => void>(undefined);
  keyRef.current = (e: KeyboardEvent) => {
    // Escape belongs to the native dialog until it closes.
    if (e.target instanceof Element && e.target.closest("dialog")) return;
    if (landmark || fullScreen) {
      if (e.key === "Escape") back();
      return;
    }
    if (e.target instanceof HTMLSelectElement) return;
    const input = e.target instanceof HTMLInputElement;
    if (
      ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") ||
      (!input && e.key === "/")
    ) {
      e.preventDefault();
      show("search");
      document.getElementById("search")?.focus();
      return;
    }
    if (e.key === "Escape") {
      if (menu) show(null);
      else if (selection) back();
      else if (input) (e.target as HTMLInputElement).blur();
      return;
    }
    if (input || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "[") toggle();
    if (e.key.toLowerCase() === "h") {
      collapse(false);
      changeFilters({ ...filters, hiringOnly: !filters.hiringOnly });
    }
    if (map && (e.key.toLowerCase() === "q" || e.key.toLowerCase() === "e")) {
      const delta = e.key.toLowerCase() === "q" ? -35 : 35;
      const target = office && view?.site && data ? data.buildings.get(view.site.id) : undefined;
      let center: [number, number] | undefined;
      const detailView = new URLSearchParams(location.search).get("detail") === "1";
      if (target && !detailView && target.id !== "b-111-minna-st" && target.id !== "b-235-2nd-st") {
        const anchor = buildingAnchor(target).orbitCenter;
        const { lng, lat } = map.getCenter();
        if (Math.hypot((lng - anchor[0]) * 87900, (lat - anchor[1]) * 111195) <= 160) {
          center = anchor;
        }
      }
      map.easeTo({
        ...(center ? { center } : {}),
        bearing: map.getBearing() + delta,
        duration: 420,
      });
    }
    if (
      e.key === "ArrowDown" &&
      !pane.current?.contains(e.target as Node) &&
      !menu
    ) {
      e.preventDefault();
      pane.current?.querySelector<HTMLButtonElement>(".row")?.focus();
    }
  };
  useEffect(() => {
    function dismiss(e: PointerEvent) {
      if (!(e.target as HTMLElement).closest("[data-menu]")) show(null);
    }
    function key(e: KeyboardEvent) {
      keyRef.current?.(e);
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", key);
    };
  }, []);

  const menus = { menu, show };
  const checked = useMemo(
    () =>
      [...jobs.values()]
        .map((j) => j.checkedAt)
        .sort()
        .at(-1),
    [jobs],
  );
  const hiringCount = useMemo(
    () =>
      filters.hiringOnly
        ? rows.length
        : categoryRows.filter((t) => t.org.hire).length,
    [filters.hiringOnly, rows.length, categoryRows],
  );

  const infoOpen = menu === "info";
  const status = (
    <div className="status-wrap" data-block data-menu>
      <button
        type="button"
        className={"status-btn liquid-glass " + (infoOpen ? "is-open" : "")}
        aria-label="About BayMap and map sources"
        aria-expanded={infoOpen}
        title="About & map sources"
        onClick={() => show(infoOpen ? null : "info")}
      >
        <Info />
      </button>
      {infoOpen && (
        <div
          className="popover status-popover"
          role="dialog"
          aria-label="About BayMap and map attribution"
        >
          <div className="status-stats">
            <strong>{current?.length.toLocaleString() ?? "…"} orgs</strong>
            {checked && (
              <span>
                {" "}
                · {current?.filter((t) => t.org.hire).length} hiring ·{" "}
                <Age date={checked} />
              </span>
            )}
          </div>
          <AboutLink className="status-about-link">
            About &amp; sources ↗
          </AboutLink>
          <div className="status-attrib">
            <a href="https://openfreemap.org/" target="_blank" rel="noreferrer">
              OpenFreeMap
            </a>
            {" · "}
            <a
              href="https://openmaptiles.org/"
              target="_blank"
              rel="noreferrer"
            >
              OpenMapTiles
            </a>
            {" · "}
            <a
              href="https://www.openstreetmap.org/copyright"
              target="_blank"
              rel="noreferrer"
            >
              © OpenStreetMap
            </a>
            {" · "}
            <a
              href="https://data.sfgov.org/d/ynuv-fyni"
              target="_blank"
              rel="noreferrer"
            >
              Buildings: DataSF LiDAR
            </a>
            {" · "}
            <a
              href="https://registry.opendata.aws/terrain-tiles/"
              target="_blank"
              rel="noreferrer"
            >
              Terrain: USGS 3DEP
            </a>
          </div>
        </div>
      )}
    </div>
  );

  // OSM's attribution guidelines ask for a credit that stays on the map.
  const credit = (
    <a
      className="map-credit"
      data-block
      href="https://www.openstreetmap.org/copyright"
      target="_blank"
      rel="noreferrer"
    >
      © OpenStreetMap · OpenFreeMap
    </a>
  );

  return (
    <main
      data-detent={detent}
      data-home={(!selection && !landmark) || undefined}
      data-landmark={landmark?.id}
      data-office={fullScreen || undefined}
      data-embedded={embedded || undefined}
    >
      {error ? (
        <div className="map-error" role="alert">
          City data unavailable. <a href="">Reload</a>
        </div>
      ) : (
        <div className="map-loading" role="status">
          <span className="map-loading-bar" aria-hidden />
          {landmark || office ? "Loading 3D view…" : "Loading the city…"}
        </div>
      )}
      {data && !landmarkLoading && (
        <City
          data={data}
          selection={selection}
          onSelect={open}
          onReady={setMap}
          highlight={highlight}
          lens={lens}
          landmark={landmark}
          immersive={office}
          onFlyLandmark={flyToLandmark}
          landmarksInColor={!!landmark || office || landmarksMode || filters.mode === "All"}
          landmarksMode={landmarksMode}
        />
      )}
      {landmark && (
        <Suspense
          fallback={
            <button className="scene-tools" onClick={back}>
              Close landmark
            </button>
          }
        >
          <LandmarkView pin={landmark} map={map} visit={visit} close={back} />
        </Suspense>
      )}
      {fullScreen && !data && (
        <div className="landmark-view">
          <button className="scene-tools" onClick={back} aria-label="Close building view">
            <X />
          </button>
        </div>
      )}
      {office && view && data && (
        <Suspense
          fallback={fullScreen && (
            <button className="scene-tools" onClick={back}>
              Close 3D view
            </button>
          )}
        >
          <OfficeView
            key={view.site.id + ":" + view.selection.kind}
            embedded={embedded}
            collapsed={collapsed}
            map={map}
            data={data}
            view={view}
            inspect={inspect}
            close={back}
            highlight={setHighlight}
          />
        </Suspense>
      )}
      <TopDock
        onFlyLandmark={flyToLandmark}
        {...menus}
        data={data}
        open={open}
        postings={postings}
        filters={filters}
        setFilters={changeFilters}
        sidebarOpen={!collapsed}
        onToggleSidebar={toggle}
        count={landmarksMode ? LANDMARK_COUNT : rows.length}
      />
      <div
        className={
          "stack-anchor " +
          (collapsed ? "collapsed" : "") +
          (selection ? " selected" : "")
        }
      >
        <aside
          className="liquid-glass"
          data-block
          data-stack
          aria-label="Organization directory"
        >
          <Sheet detent={detent} setDetent={setDetent} />
          {selection && (
            <div className="toolbar">
              <button className="back" onClick={back}>
                <ChevronLeft />
                {prior?.title ?? "Back"}
                {prior?.selection.kind === "building"
                  ? " (" + prior.site.tenants.length + ")"
                  : ""}
              </button>
              <Suspense fallback={null}>
                <Share
                  map={map}
                  site={view?.site && data?.buildings.get(view.site.id)}
                  tenant={highlight}
                  menu={menu}
                  show={show}
                  view={view!}
                />
              </Suspense>
              <IconButton label="Close" onClick={homeView}>
                <X />
              </IconButton>
            </div>
          )}
          <div
            ref={pane}
            className="scroll"
            key={
              selection?.kind +
              ":" +
              selection?.id +
              ":" +
              (selection?.kind === "org" ? selection.buildingId : "")
            }
          >
            {!data && !error && !view && <p className="waiting">Loading offices…</p>}
            <Suspense fallback={<h1>{view?.title}</h1>}>
              {view?.org && (
                <OrgView
                  view={view}
                  data={data}
                  open={open}
                  job={postings?.get(view.org.id)}
                />
              )}
              {view?.selection.kind === "building" && (
                <BuildingView
                  hiring={lens.hiring}
                  view={view}
                  open={open}
                  highlight={setHighlight}
                  active={highlight}
                />
              )}
            </Suspense>
            {district && <h1>{view?.title}</h1>}
            {data && (!selection || district) && (
              <ExploreView
                rows={rows}
                open={open}
                lens={lens}
                filters={filters}
                setFilters={changeFilters}
                pool={categoryRows}
                hiringCount={hiringCount}
                sort={sort}
                setSort={(mode) => {
                  setSort(mode);
                  if (pane.current) pane.current.scrollTop = 0;
                }}
                highlight={setHighlight}
                onFlyLandmark={flyToLandmark}
              />
            )}
          </div>
        </aside>
      </div>
      {map && !office && (
        <MapControls
          map={map}
          reset={() => {
            homeView();
            requestAnimationFrame(() =>
              map.easeTo({
                ...home(innerWidth < 768),
                padding: { top: 0, left: 0, bottom: 0, right: 0 },
              }),
            );
          }}
        />
      )}
      {status}
      {credit}
    </main>
  );
}
