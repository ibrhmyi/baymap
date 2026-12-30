import { Age } from "./HiringSummary";
import { AboutLink } from "./CommandBar";

export function StatusPopover({
  orgCount,
  hiringTotal,
  checked,
}: {
  orgCount?: number;
  hiringTotal?: number;
  checked?: string;
}) {
  return (
    <div
      className="popover status-popover"
      role="dialog"
      aria-label="About BayMap and map attribution"
    >
      <div className="status-stats">
        <strong>{orgCount?.toLocaleString() ?? "…"} orgs</strong>
        {checked && (
          <span>
            {" "}
            · {hiringTotal} hiring · <Age date={checked} />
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
  );
}
