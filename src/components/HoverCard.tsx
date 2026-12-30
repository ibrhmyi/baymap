import type { Map as CityMap } from "maplibre-gl";
import { useLayoutEffect, useRef } from "react";
import type { Site } from "../lib/catalog";
import { buildingAnchor } from "../lib/buildingAnchor";
import { projectHeight, projector } from "../lib/homeCamera";
import { tenantsByImportance } from "../lib/colors";
import { floorLabel } from "../lib/view";
import { Logo } from "./Explore";

const ROWS = 5;
const GAP = 14;

/**
 * Who is in the building under the pointer, and on which floors. It stands
 * beside the building, from the roof down, so it covers neither the walls
 * nor the pin.
 */
export function HoverCard({
  map,
  site,
  floor,
}: {
  map: CityMap;
  site: Site;
  floor?: number;
}) {
  const card = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = card.current!;
    const { width, height } = map.transform;
    const toScreen = projector(map);
    const { pinCenter, pinHeight } = buildingAnchor(site);
    const heightM = pinHeight;
    const corners = (
      site.footprint.type === "Polygon"
        ? site.footprint.coordinates[0]
        : site.footprint.coordinates.flatMap((p) => p[0])
    ).flatMap((p) => {
      const at = p as [number, number];
      const ground = toScreen(at);
      return [projectHeight(map, at, heightM, toScreen), [ground.x, ground.y]];
    });
    const xs = corners.map((p) => p[0]);
    const right = Math.max(...xs) + GAP;
    const left = Math.min(...xs) - GAP - el.offsetWidth;
    const x = right + el.offsetWidth < width - 72 ? right : Math.max(12, left);
    const top = projectHeight(map, pinCenter, heightM, toScreen)[1];
    const y = Math.max(84, Math.min(top, height - el.offsetHeight - 16));
    el.style.translate = `${Math.round(x)}px ${Math.round(y)}px`;
  }, [map, site, floor]);

  const tenants = tenantsByImportance(site).filter(
    (t) => !floor || t.wholeBuilding || t.floors.includes(floor),
  );
  // One more name takes no more room than "+1 more".
  const shown = tenants.length > ROWS + 1 ? tenants.slice(0, ROWS) : tenants;
  const title = site.name ?? site.addresses[0];
  return (
    <div className="hover-card" ref={card} role="tooltip">
      <p>{title}</p>
      {shown.map((t) => (
        <div key={t.orgId}>
          <Logo src={t.org.logo} org={t.org} size={20} />
          <span>{t.org.name}</span>
          <small>{floorLabel(t)}</small>
        </div>
      ))}
      {tenants.length > shown.length && (
        <p>+{tenants.length - shown.length} more</p>
      )}
    </div>
  );
}
