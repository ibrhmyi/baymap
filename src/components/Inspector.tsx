import { useState, useEffect, useMemo } from "react";
import { ArrowUpRight, ChevronRight, MapPin, Search } from "lucide-react";
import { base, tenancyAt, type Catalog } from "@/lib/catalog";
import { officePhotos } from "@/lib/officePhotos";
import { category, floorLabel, occupied, stageOf, UNCONFIRMED, type BuildingSummary, type Details } from "@/lib/view";
import { floorHex } from "@/lib/xray";
import { Logo, Row, type Select } from "./Explore";
import { Chip } from "./ui";
import type { Org, Source, Hiring } from "@/lib/schema";
import { HiringBlock } from "./Hiring";
import { SUGGEST_EDIT_URL } from "@/lib/brand";
import { isBigCompany } from "./CommandBar";

function FloorStack({
  site,
  active,
}: {
  site: BuildingSummary;
  active?: string;
}) {
  const bars = Math.min(40, site.floors);
  const height = Math.min(7, 104 / bars);
  return (
    <svg
      aria-label={site.floors + " floors"}
      role="img"
      width="56"
      height={Math.max(32, height * bars)}
      viewBox={"0 0 56 " + height * bars}
    >
      {Array.from({ length: bars }, (_, i) => {
        const levels = Array.from({ length: site.floors }, (_, f) => f + 1).filter(
          (f) => Math.floor(((f - 1) * bars) / site.floors) === i,
        );
        const lit = site.tenants.some(
          (t) =>
            t.orgId === active &&
            levels.some((f) => occupied(t, site.floors).includes(f)),
        );
        const fill = lit
          ? "#fff"
          : (levels.map((f) => floorHex(site.tenants, f)).find(Boolean) ?? "#4a4a4a");
        return (
          <rect
            key={i}
            x={lit ? 6 : 1}
            width="48"
            y={(bars - i - 1) * height}
            height={height * 0.68}
            rx="0.8"
            fill={fill}
          />
        );
      })}
    </svg>
  );
}

function sourceDate(s: Source) {
  return new Date(s.checkedAt).toLocaleString("en-US", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function orgKind(o: Org) {
  if (o.kind === "investor") return "VC";
  if (o.kind !== "company") return category(o);
  return isBigCompany(o) ? "Big Tech" : "Startup";
}

const investorKey = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, "");

function indexInvestors(data?: Catalog) {
  const index = new Map<string, Org>();
  for (const org of data?.orgs ?? []) {
    // Corporate investors and accelerators also appear in funding rounds.
    for (const name of [org.name, org.id, ...(org.aliases ?? [])]) {
      const key = investorKey(name);
      if (key && !index.has(key)) index.set(key, org);
    }
  }
  return index;
}

export function OrgView({
  view,
  data,
  open,
  job,
}: {
  view: Details;
  data?: Catalog;
  open: Select;
  job?: Hiring;
}) {
  const { site: b, org: o } = view;
  const investors = useMemo(() => indexInvestors(data), [data]);
  const [apple, setApple] = useState(false);
  useEffect(
    () => setApple(/iPhone|iPad|Macintosh/.test(navigator.userAgent)),
    [],
  );
  if (!o || !b) return null;
  const t = tenancyAt(b, o.id)!;
  const former = t.role === "former";
  const photo = officePhotos[o.id];
  const backed =
    o.kind === "investor" && data
      ? data.orgs
          .filter((c) =>
            c.investors?.some((inv) => investors.get(investorKey(inv))?.id === o.id),
          )
          .flatMap((c) => {
            const office = data.offices.get(c.id)?.[0];
            const tenant = office?.tenants.find((x) => x.orgId === c.id);
            return tenant ? [tenant] : [];
          })
          .sort(
            (a, b) =>
              "SABC".indexOf(a.org.tier) - "SABC".indexOf(b.org.tier) ||
              a.org.name.localeCompare(b.org.name),
          )
      : [];
  const maps =
    (apple
      ? "https://maps.apple.com/?q="
      : "https://www.google.com/maps/search/?api=1&query=") +
    encodeURIComponent(t.address + ", San Francisco, CA");

  const activeHiring = job ?? o.hiring;
  const roleCount = activeHiring?.sfRoles ?? o.roles ?? 0;
  const careersUrl = activeHiring?.boardUrl || o.links.careers;
  const xHandle = o.links.x
    ? "@" + o.links.x.replace(/\/+$/, "").split("/").at(-1)
    : undefined;

  const stageVal = o.valuation?.replace(/^Public \((.+)\)$/, "$1");
  const stageKey = !o.valuation
    ? ""
    : o.valuation.startsWith("$")
      ? "Valuation"
      : o.valuation.startsWith("Public")
        ? "Listed"
        : "Status";

  // Headcount is company-wide, not the SF office's.
  const teamLabel = o.teamSize
    ? o.teamSize + " people"
    : undefined;

  return (
    <div className="dossier">
      <div className="dossier-hero">
        <Logo src={o.logo} org={o} size={50} />
        <div className="dossier-title">
          <div className="dossier-name-row">
            <h1>{o.name}</h1>
            {(o.formerly || o.aliases?.[0]) && (
              <span className="dossier-alias">
                {o.formerly ? "formerly " + o.formerly : "aka " + o.aliases![0]}
              </span>
            )}
          </div>
          <div className="secondary">
            {[
              orgKind(o),
              o.sector && o.kind === "company" && category(o),
              stageOf(o),
              o.yc?.batch,
            ]
              .filter(Boolean)
              .join(" · ")}
          </div>
        </div>
      </div>

      <div className="dossier-actions">
        {o.links.website && (
          <a
            className="action-btn primary"
            href={o.links.website}
            target="_blank"
            rel="noreferrer"
          >
            Website <ArrowUpRight />
          </a>
        )}
        {careersUrl && (
          <a
            className="action-btn"
            href={careersUrl}
            target="_blank"
            rel="noreferrer"
          >
            Careers{roleCount > 0 ? ` (${roleCount})` : ""} <ArrowUpRight />
          </a>
        )}
      </div>

      <p className="dossier-overview">{o.description || o.oneLiner}</p>

      {/* Building & Floor Stack Context */}
      <section className="location">
        {/* The stack earns its place only when it can light this company's
            floors; with none known it is a row of identical grey bars. */}
        {(t.floors.length > 0 || t.wholeBuilding) && <FloorStack site={b} active={o.id} />}
        <div>
          <strong>
            {former ? "Former office · " : ""}
            {b.name || t.address}
          </strong>
          <div className="secondary">
            {[
              former
                ? (data?.offices.get(o.id) ?? []).some((s) =>
                    s.tenants.some((x) => x.orgId === o.id),
                  )
                  ? "Moved out"
                  : "No current office in San Francisco"
                : t.primary
                  ? "SF HQ"
                  : "This office",
              // Skip the address when it is already the heading.
              b.name ? o.approxLocation || t.address : o.approxLocation,
              view.district,
              floorLabel(t, b) || (!former && UNCONFIRMED),
            ]
              .filter(Boolean)
              .join(" · ")}
          </div>
          <a href={maps} target="_blank" rel="noreferrer">
            <MapPin /> Open in Maps <ArrowUpRight />
          </a>
        </div>
      </section>

      {photo?.site === b.id && !former && (
        <figure className="office-photo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`${base}/offices/${o.id}.webp`}
            alt={photo.alt}
            width={960}
            height={640}
            decoding="async"
          />
          <figcaption>
            Inside, {photo.year} · Photo (cropped):{" "}
            <a href={photo.source} target="_blank" rel="noreferrer">{photo.by}</a>,{" "}
            <a href={photo.terms} target="_blank" rel="noreferrer">{photo.license}</a>
          </figcaption>
        </figure>
      )}

      <div className="bento-grid">
        {o.founded && (
          <div className="bento-cell">
            <span className="bento-label">Founded</span>
            <strong className="bento-val">{o.founded}</strong>
          </div>
        )}
        {stageVal && (
          <div className="bento-cell">
            <span className="bento-label">{stageKey}</span>
            <strong className="bento-val">{stageVal}</strong>
          </div>
        )}
        {teamLabel && (
          <div className="bento-cell">
            <span className="bento-label">Team size</span>
            <strong className="bento-val">{teamLabel}</strong>
          </div>
        )}
        {o.founders && o.founders.length > 0 && (
          <div className="bento-cell span-2">
            <span className="bento-label">Founders and leadership</span>
            <strong className="bento-val">{o.founders.join(", ")}</strong>
          </div>
        )}
        {o.investors && o.investors.length > 0 && (
          <div className="bento-cell span-2">
            <span className="bento-label">Key investors</span>
            <div className="investor-chips">
              {o.investors.map((inv) => {
                const target = investors.get(investorKey(inv));
                if (target) {
                  return (
                    <button
                      key={inv}
                      type="button"
                      className="investor-chip clickable"
                      onClick={() => open({ kind: "org", id: target.id })}
                      title={`Fly to ${target.name} in San Francisco`}
                    >
                      {inv} <ArrowUpRight />
                    </button>
                  );
                }
                return (
                  <span key={inv} className="investor-chip">
                    {inv}
                  </span>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {o.productTags && o.productTags.length > 0 && (
        <p className="secondary" aria-label="Product focus">
          {o.productTags.join(" · ")}
        </p>
      )}

      {/* An investor's companies that are on the map, from their profiles. */}
      {backed.length > 0 && (
        <section className="backed" aria-label="Backed companies on BayMap">
          <h2>Backed on BayMap · {backed.length}</h2>
          {backed.map((t) => (
            <Row key={t.orgId} tenant={t} open={open} />
          ))}
        </section>
      )}

      {activeHiring && (
        <HiringBlock orgName={o.name} job={activeHiring} detail={job} />
      )}

      {view.other.length > 0 && (
        <div className="other">
          <small>
            {view.other.length + 1} SF buildings · {t.address}
          </small>
          {view.other.map((site) => (
            <button
              key={site.id}
              onClick={() =>
                open({ kind: "org", id: o.id, buildingId: site.id })
              }
            >
              {site.address}
              <ChevronRight />
            </button>
          ))}
        </div>
      )}

      <button
        className="lobby-link"
        onClick={() => open({ kind: "building", id: b.id })}
      >
        {former ? "View current tenants" : b.tenants.length > 1
          ? `Also in this building · ${b.tenants.length - 1} more`
          : "View building"}
        <ChevronRight />
      </button>

      {(o.links.x || o.links.github || o.links.linkedin) && (
        <div className="profile-links">
          {o.links.x && (
            <a
              href={o.links.x}
              target="_blank"
              rel="noreferrer"
            >
              𝕏 {xHandle}
            </a>
          )}
          {o.links.github && (
            <a
              href={o.links.github}
              target="_blank"
              rel="noreferrer"
            >
              GitHub <ArrowUpRight />
            </a>
          )}
          {o.links.linkedin && (
            <a
              href={o.links.linkedin}
              target="_blank"
              rel="noreferrer"
            >
              LinkedIn <ArrowUpRight />
            </a>
          )}
        </div>
      )}

      <footer>
        {former ? "Former office" : "Office"} {t.confidence} {sourceDate(t.source)} ·{" "}
        <a href={t.source.url} target="_blank" rel="noreferrer">
          Source ↗
        </a>
        {" · "}
        <a href={SUGGEST_EDIT_URL}>Suggest an edit ↗</a>
      </footer>
    </div>
  );
}

export function BuildingView({
  hiring,
  view,
  open,
  highlight,
  active,
}: {
  view: Details;
  open: Select;
  highlight: (id?: string) => void;
  active?: string;
  hiring: boolean;
}) {
  const b = view.site!;
  const [query, setQuery] = useState("");
  const [onlyHiring, setOnlyHiring] = useState(hiring);
  useEffect(() => setOnlyHiring(hiring), [hiring]);
  const activeTenants = b.tenants.filter((t) => t.org.hire);
  const rows = b.tenants
    .filter((t) => !onlyHiring || !activeTenants.length || t.org.hire)
    .filter((t) => t.org.name.toLowerCase().includes(query.toLowerCase()))
    .sort(
      (x, y) =>
        Math.max(0, ...occupied(y, b.floors)) -
        Math.max(0, ...occupied(x, b.floors)),
    );
  return (
    <>
      <div className="identity">
        <FloorStack site={b} active={active} />
        <div>
          <h1>{view.title}</h1>
          {b.name && b.addresses[0] !== b.name && <div>{b.addresses[0]}</div>}
          <span className="secondary">
            {view.district} · {b.estimatedFloors ? "About " : ""}
            {b.floors} floors · {Math.round(b.heightM)} m
          </span>
        </div>
      </div>
      <div className="tenant-filters">
        <div className="chips">
          {/* A filter that cannot change the list is not offered. */}
          {activeTenants.length > 0 && activeTenants.length < b.tenants.length ? (
            <>
              <Chip active={!onlyHiring} onClick={() => setOnlyHiring(false)}>
                All · {b.tenants.length}
              </Chip>
              <Chip active={onlyHiring} onClick={() => setOnlyHiring(true)}>
                Hiring · {activeTenants.length}
              </Chip>
            </>
          ) : (
            <span className="tenant-count">
              {b.tenants.length === 1 ? "1 company" : b.tenants.length + " companies"}
            </span>
          )}
          {activeTenants.length > 0 && (
            <span className="secondary">
              {activeTenants.reduce((sum, t) => sum + (t.org.roles ?? 0), 0)} SF roles
            </span>
          )}
        </div>
        {b.tenants.length > 15 && (
          <label className="jobs-search">
            <Search size={15} />
            <input
              type="search"
              placeholder="Filter tenants"
              aria-label="Filter tenants"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
        )}
      </div>
      {!rows.length && <p>{onlyHiring && !query ? "No tenants with current SF openings" : "No matching tenants"}</p>}
      {rows.map(t => (
        <Row key={t.orgId} tenant={t} open={open} highlight={highlight} lobby />
      ))}
      <footer>
        <a href={b.heightSource.url} target="_blank" rel="noreferrer">
          Building source ↗
        </a>
      </footer>
    </>
  );
}
