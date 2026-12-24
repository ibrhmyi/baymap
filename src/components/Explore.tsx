import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { base, type Selection, type Tenant } from "@/lib/catalog";
import type { Org } from "@/lib/schema";
import { orgBrandPalette } from "@/lib/colors";
import { LANDMARK_PINS, type LandmarkPin } from "@/lib/landmarkPins";
import { category, floorLabel } from "@/lib/view";
import { orgPriority, type Lens } from "@/lib/priority";
import type { Filters } from "./CommandBar";
import { Artwork } from "./ui";

// Each opens from a tab, so neither is part of the first download.
const LandmarkGallery = lazy(() =>
  import("./LandmarkGallery").then((m) => ({ default: m.LandmarkGallery })),
);
const loadHiringFilters = () => import("./HiringFilters");
const HiringFilters = lazy(() =>
  loadHiringFilters().then((m) => ({ default: m.HiringFilters })),
);

export type Select = (s: Selection) => void;
export type SortMode = "Featured" | "Most Jobs" | "Newest / Seed" | "A–Z";

export function Logo({
  src,
  org,
  size = 34,
}: {
  src?: string;
  org?: Pick<Org, "id" | "name" | "kind" | "sector" | "brandColor">;
  size?: number;
}) {
  if (src) {
    return (
      <Artwork
        src={base + src}
        width={size}
        height={size}
        className="org-logo-img"
      />
    );
  }
  const pal = org ? orgBrandPalette(org) : undefined;
  const initials = (org?.name ?? "B")
    .split(/[\s-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("")
    .slice(0, 2);
  return (
    <span
      className="org-logo-monogram"
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.36),
        background: pal?.titanium
          ? "linear-gradient(145deg, #3a3a3a 0%, #141414 100%)"
          : `linear-gradient(145deg, ${pal?.hex ?? "#3B82F6"} 0%, #141414 115%)`,
      }}
    >
      {initials || "B"}
    </span>
  );
}

export function Row({
  tenant: t,
  open,
  highlight,
  lobby = false,
  showHiring = false,
}: {
  tenant: Tenant;
  open: Select;
  highlight?: (id?: string) => void;
  lobby?: boolean;
  showHiring?: boolean;
}) {
  const o = t.org;
  return (
    <button
      data-row={o.id}
      className={"row " + (lobby ? "compact" : "")}
      onPointerEnter={() => highlight?.(o.id)}
      onPointerLeave={() => highlight?.()}
      onFocus={() => highlight?.(o.id)}
      onBlur={() => highlight?.()}
      onClick={() => open({ kind: "org", id: o.id, buildingId: t.buildingId })}
    >
      <Logo src={o.logo} org={o} size={lobby ? 28 : 36} />
      <span className="row-text">
        <strong>{o.name}</strong>
        {lobby ? (
          <small>{floorLabel(t) || category(o)}</small>
        ) : (
          <small>
            {category(o)}
            <span> · {o.approxLocation || t.address}</span>
          </small>
        )}
      </span>
      {(showHiring || lobby) && o.hire ? (
        <span className="hiring-pill" aria-label="Hiring">
          {o.roles ? `${o.roles} roles` : "Hiring"}
        </span>
      ) : o.hire && o.roles ? (
        // Hiring is why people open BayMap: every list says it, quietly.
        <span className="row-roles">{o.roles} roles</span>
      ) : null}
      <ChevronRight className="chevron" />
    </button>
  );
}

const SORT_MODES: SortMode[] = [
  "Featured",
  "Most Jobs",
  "Newest / Seed",
  "A–Z",
];

type Props = {
  rows: Tenant[];
  open: Select;
  lens: Lens;
  categoryCount: number;
  filters: Filters;
  setFilters: (f: Filters) => void;
  hiringCount: number;
  sort: SortMode;
  setSort: (s: SortMode) => void;
  highlight: (id?: string) => void;
  onFlyLandmark?: (lm: LandmarkPin) => void;
};

export function ExploreView({
  rows,
  open,
  lens,
  categoryCount,
  filters,
  setFilters,
  hiringCount,
  sort,
  setSort,
  highlight,
  onFlyLandmark,
}: Props) {
  const list = useRef<HTMLDivElement>(null);
  const ordered = useMemo(() => {
    if (sort === "A–Z") {
      return [...rows].sort((a, b) => a.org.name.localeCompare(b.org.name));
    }
    if (sort === "Most Jobs") {
      return [...rows].sort(
        (a, b) =>
          (b.org.roles ?? 0) - (a.org.roles ?? 0) ||
          (b.org.hire ? 1 : 0) - (a.org.hire ? 1 : 0) ||
          orgPriority(b.org, lens.jobs?.get(b.orgId)) -
            orgPriority(a.org, lens.jobs?.get(a.orgId)),
      );
    }
    if (sort === "Newest / Seed") {
      const seedWeight = (o: Org) =>
        o.stage === "pre-seed"
          ? 300
          : o.stage === "seed"
            ? 240
            : o.stage === "series-a"
              ? 140
              : 0;
      return [...rows].sort(
        (a, b) =>
          seedWeight(b.org) +
            (b.org.founded ?? 0) -
            (seedWeight(a.org) + (a.org.founded ?? 0)) ||
          orgPriority(b.org, lens.jobs?.get(b.orgId)) -
            orgPriority(a.org, lens.jobs?.get(a.orgId)),
      );
    }
    return [...rows].sort(
      (a, b) =>
        (lens.hiring ? (b.org.roles ?? 0) - (a.org.roles ?? 0) : 0) ||
        orgPriority(b.org, lens.jobs?.get(b.orgId)) -
          orgPriority(a.org, lens.jobs?.get(a.orgId)) ||
        a.org.name.localeCompare(b.org.name),
    );
  }, [rows, lens, sort]);

  const [start, setStart] = useState(0);
  const [size, setSize] = useState(20);
  const offset = Math.min(start, Math.max(0, ordered.length - size));

  useEffect(() => {
    const el = list.current;
    if (!el) return;
    const panel = el.closest(".scroll");
    if (!panel) return;
    function update() {
      if (!el || !panel) return;
      setStart(
        Math.max(0, Math.floor((panel.scrollTop - el.offsetTop) / 58) - 4),
      );
      setSize(Math.ceil(panel.clientHeight / 58) + 9);
    }
    const observer = new ResizeObserver(update);
    observer.observe(panel);
    update();
    panel.addEventListener("scroll", update);
    return () => {
      observer.disconnect();
      panel.removeEventListener("scroll", update);
    };
  }, [rows, filters.mode]);

  if (filters.mode === "Landmarks") {
    return (
      <>
        <div className="panel-title">
          <h1>
            Landmarks <span>· {LANDMARK_PINS.length}</span>
          </h1>
        </div>
        <Suspense fallback={<div className="landmark-gallery" />}>
          <LandmarkGallery visit={onFlyLandmark} />
        </Suspense>
      </>
    );
  }

  function focusRow(index: number) {
    const el = list.current!;
    const panel = el.closest(".scroll")!;
    if (index < 0 || index >= ordered.length) return;
    if (index < offset || index >= offset + size)
      panel.scrollTop = el.offsetTop + index * 58;
    requestAnimationFrame(() =>
      el
        .querySelector<HTMLButtonElement>(
          '[data-row="' + ordered[index].orgId + '"]',
        )
        ?.focus(),
    );
  }

  return (
    <>
      <div className="directory-tools">
        <div className="dir-mode-tabs" role="tablist" aria-label="Directory view">
          <button
            role="tab"
            aria-selected={!filters.hiringOnly}
            className={
              "dir-tab " + (!filters.hiringOnly ? "seg-pill-active" : "")
            }
            onClick={() =>
              setFilters({
                ...filters,
                hiringOnly: false,
                roleFamily: undefined,
                jobType: undefined,
                workplace: undefined,
              })
            }
          >
            {filters.mode === "Institutions & Hubs" ? "Hubs" : filters.mode}
            <small>{categoryCount}</small>
          </button>
          <button
            role="tab"
            aria-selected={filters.hiringOnly}
            className={
              "dir-tab hiring-tab " + (filters.hiringOnly ? "is-active" : "")
            }
            onPointerEnter={() => void loadHiringFilters()}
            onClick={() =>
              setFilters({ ...filters, hiringOnly: true })
            }
          >
            Hiring
            <small>{hiringCount}</small>
          </button>
        </div>
        <label className="directory-sort">
          {sort}
          <ChevronDown aria-hidden="true" />
          <select
            aria-label="Sort directory"
            value={sort}
            onChange={(e) => setSort(e.target.value as SortMode)}
          >
            {SORT_MODES.map((mode) => (
              <option key={mode}>{mode}</option>
            ))}
          </select>
        </label>
      </div>

      {/* Inline Job-Type & Role Filters inside Directory when Hiring tab is active */}
      {filters.hiringOnly && (
        <Suspense fallback={<div className="dir-hiring-filters" />}>
          <HiringFilters filters={filters} setFilters={setFilters} />
        </Suspense>
      )}

      {!ordered.length && (
        <p className="secondary">
          No matching organizations here. Zoom out or adjust filters.
        </p>
      )}
      <div
        ref={list}
        style={{ height: ordered.length * 58, paddingTop: offset * 58 }}
        className="directory"
        onKeyDown={(e) => {
          if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
          e.preventDefault();
          const index = Array.from(
            e.currentTarget.querySelectorAll("button"),
          ).indexOf(e.target as HTMLButtonElement);
          focusRow(offset + index + (e.key === "ArrowDown" ? 1 : -1));
        }}
      >
        {ordered.slice(offset, offset + size).map((t) => (
          <Row
            key={t.orgId}
            tenant={t}
            open={open}
            highlight={highlight}
            showHiring={filters.hiringOnly || sort === "Most Jobs"}
          />
        ))}
      </div>
    </>
  );
}
