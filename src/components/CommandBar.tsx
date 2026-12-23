import type { LandmarkPin } from "@/lib/landmarkPins";
import type { Entry } from "@/lib/catalogSearch";
import { useMemo, useState, useRef, useEffect } from "react";
import {
  Building2,
  MapPin,
  MapPinOff,
  Search,
  X,
  ChevronDown,
  Check,
  PanelLeft,
} from "lucide-react";
import type { Catalog } from "@/lib/catalog";
import type { Org, Hiring } from "@/lib/schema";
import { families } from "./HiringSummary";
import { sectors, stages } from "@/lib/view";
import { Logo, type Select } from "./Explore";

export type Menu = "search" | "region" | "share" | "info" | null;
export type MenuProps = { menu: Menu; show: (menu: Menu) => void };

export function AboutLink(props: React.ComponentProps<"a">) {
  // eslint-disable-next-line @next/next/no-html-link-for-pages
  return <a href="/about/" {...props} />;
}

export const categories = [
  "All",
  "Startups",
  "Big Tech",
  "VCs",
  "Institutions & Hubs",
  "Landmarks",
] as const;
export type Mode = (typeof categories)[number];

export type Filters = {
  mode: Mode;
  hiringOnly: boolean;
  roleFamily?: keyof typeof families;
  jobType?: "full-time" | "internship" | "contract";
  workplace?: "in-person" | "hybrid";
  tags: string[];
};

const ESTABLISHED_BIG = new Set([
  "stripe",
  "waymo",
  "discord",
  "postman",
  "rippling",
  "gusto",
  "brex",
  "plaid",
  "visa",
  "servicenow",
  "autodesk",
  "slack",
  "nvidia",
  "meta",
  "ibm",
  "cisco",
  "intel",
  "shopify",
  "amazon",
  "oracle",
  "sap",
  "palantir",
  "snowflake",
  "netflix",
  "spotify",
  "tesla",
  "linkedin",
  "paypal",
  "ebay",
  "intuit",
  "workday",
  "zoom",
  "okta",
  "twilio",
  "docusign",
  "dropbox",
  "lyft",
  "instacart",
  "robinhood",
  "atlassian",
  "github",
  "datadog",
  "mongodb",
]);

export function isBigCompany(o: Org) {
  return (
    o.kind === "company" &&
    (!!o.bigTech || o.stage === "public" || ESTABLISHED_BIG.has(o.id))
  );
}

export function matches(o: Org, f: Filters) {
  if (f.mode === "Landmarks") return false;
  if (f.mode === "Startups" && (o.kind !== "company" || isBigCompany(o)))
    return false;
  if (f.mode === "Big Tech" && !isBigCompany(o)) return false;
  if (f.mode === "VCs" && o.kind !== "investor") return false;
  if (
    f.mode === "Institutions & Hubs" &&
    !["university", "research", "accelerator", "community"].includes(o.kind)
  )
    return false;

  if (f.hiringOnly && !o.hire) return false;
  if (f.hiringOnly && f.roleFamily && !o.hiring?.families?.[f.roleFamily])
    return false;
  if (f.hiringOnly && f.jobType && !o.hiring?.jobTypes?.[f.jobType])
    return false;
  if (f.hiringOnly && f.workplace && !o.hiring?.workplaces?.[f.workplace])
    return false;

  const { tags } = f;
  return (
    (!tags.some((t) => t in sectors) ||
      (!!o.sector && tags.includes(o.sector))) &&
    (!tags.some((t) => t in stages) || (!!o.stage && tags.includes(o.stage)))
  );
}

// Load the index builder and the search engine together on hover, focus or ⌘K.
const loadSearch = () => import("@/lib/catalogSearch");

export function TopDock({
  onFlyLandmark,
  data,
  postings,
  open,
  menu,
  show,
  filters,
  setFilters,
  sidebarOpen,
  onToggleSidebar,
  count,
}: MenuProps & {
  onFlyLandmark: (pin: LandmarkPin) => void;
  data?: Catalog;
  open: Select;
  postings?: Map<string, Hiring>;
  filters: Filters;
  setFilters: (f: Filters) => void;
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  count: number;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [engine, setEngine] = useState<Awaited<ReturnType<typeof loadSearch>>>();
  const search = useMemo(
    () => data && engine?.indexCatalog(data, postings),
    [data, postings, engine],
  );
  const results = useMemo(() => search?.(query) ?? [], [search, query]);

  const searchOpen = menu === "search";
  const regionOpen = menu === "region";

  // /?q=stripe opens search already typed: the 404 page sends a
  // broken link's last word here.
  useEffect(() => {
    const url = new URL(location.href);
    const q = url.searchParams.get("q")?.trim();
    if (!q) return;
    url.searchParams.delete("q");
    history.replaceState(history.state, "", url);
    // After the page's own mount effects, which close any open menu.
    setTimeout(() => {
      setQuery(q);
      show("search");
    });
  }, [show]);

  useEffect(() => {
    if (engine || !searchOpen) return;
    let live = true;
    void loadSearch().then((module) => live && setEngine(module));
    return () => {
      live = false;
    };
  }, [engine, searchOpen]);

  useEffect(() => {
    if (!searchOpen) {
      setQuery("");
      setActive(0);
      input.current?.blur();
    } else {
      // Cancelled if search closes first: on a slow frame a quick
      // type-and-Enter would otherwise get focus back after choosing, which
      // reopens search and leaves Escape closing it instead of the profile.
      const frame = requestAnimationFrame(() => input.current?.focus());
      return () => cancelAnimationFrame(frame);
    }
  }, [searchOpen]);

  useEffect(() => {
    if (searchOpen)
      document
        .getElementById("match-" + active)
        ?.scrollIntoView({ block: "nearest" });
  }, [active, searchOpen]);

  function choose(entry?: Entry) {
    if (entry?.landmark) onFlyLandmark(entry.landmark);
    else if (entry?.selection) open(entry.selection);
  }

  return (
    <header className="top-dock-wrap" data-block data-menu>
      <div className="top-dock liquid-glass">
        <button
          className={
            "dock-dir-btn " + (sidebarOpen ? "is-open" : "")
          }
          aria-label={sidebarOpen ? "Hide directory" : "Show directory"}
          aria-pressed={sidebarOpen}
          title={sidebarOpen ? "Hide directory ([)" : `Show directory (${count})`}
          onClick={onToggleSidebar}
        >
          <PanelLeft />
        </button>

        <div className="dock-brand">
          <button
            className="dock-brand-btn"
            aria-label="BayMap region"
            aria-expanded={regionOpen}
            onClick={() => show(regionOpen ? null : "region")}
          >
            <span className="dock-wordmark">
              Bay<span>Map</span>
            </span>
            <span className="dock-region">
              SF <ChevronDown />
            </span>
          </button>
          {regionOpen && (
            <div className="popover regions">
              <div>
                San Francisco <Check />
              </div>
              <div aria-disabled="true">San Jose <small>Coming soon</small></div>
            </div>
          )}
        </div>

        <nav
          className="dock-segments"
          aria-label="Organization categories"
          role="tablist"
        >
          {categories.map((mode) => {
            const isActive = filters.mode === mode;
            return (
              <button
                key={mode}
                aria-label={mode}
                role="tab"
                aria-selected={isActive}
                className={
                  "dock-seg " + (isActive ? "seg-pill-active" : "")
                }
                onClick={() => {
                  setFilters({ ...filters, mode });
                  show(null);
                }}
              >
                {mode === "Institutions & Hubs" ? "Hubs" : mode}
              </button>
            );
          })}
        </nav>

        <span className="dock-divider" aria-hidden="true" />

        <div
          className={"dock-search " + (searchOpen ? "is-open" : "")}
          onPointerEnter={() => void loadSearch()}
        >
          <Search />
          <input
            id="search"
            ref={input}
            placeholder="Search companies, VCs"
            value={query}
            autoComplete="off"
            aria-label="Search BayMap"
            role="combobox"
            aria-expanded={searchOpen}
            aria-controls="matches"
            aria-autocomplete="list"
            aria-activedescendant={
              searchOpen && results[active] ? "match-" + active : undefined
            }
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
              show("search");
            }}
            onFocus={() => show("search")}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                choose(results[active]);
              }
              if (results.length && ["ArrowUp", "ArrowDown"].includes(e.key)) {
                e.preventDefault();
                setActive(
                  (active + results.length + (e.key === "ArrowDown" ? 1 : -1)) %
                    results.length,
                );
              }
            }}
          />
          {searchOpen ? (
            <button
              className="dock-search-clear"
              aria-label="Close search"
              onClick={() => show(null)}
            >
              <X />
            </button>
          ) : (
            <kbd>⌘K</kbd>
          )}
        </div>
      </div>

      {/* Search Results Popover */}
      {searchOpen && (
        <div
          id="matches"
          className="popover results dock-results"
          role="listbox"
          aria-label="Search results"
        >
          {!results.length && (
            <p>
              {search ? `Nothing in San Francisco for “${query.trim()}”` : "Loading…"}
              {search && <small>Try a company, a street or a neighborhood.</small>}
            </p>
          )}
          {results.map((r, i) => (
            <div key={r.id} role="presentation">
              {r.group !== results[i - 1]?.group && (
                <h2 aria-hidden="true">{r.group}</h2>
              )}
              <div
                role="option"
                id={"match-" + i}
                aria-selected={i === active}
                aria-disabled={!r.selection && !r.landmark}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(r)}
                onMouseMove={() => setActive(i)}
              >
                {r.org ? (
                  <Logo src={r.org.logo} org={r.org} size={30} />
                ) : r.group === "Buildings" ? (
                  <Building2 />
                ) : !r.selection && !r.landmark ? (
                  <MapPinOff />
                ) : (
                  <MapPin />
                )}
                <span className="row-text">
                  <strong>{r.name}</strong>
                  <small>{r.detail}</small>
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </header>
  );
}
