import { Building2, MapPin, MapPinOff } from "lucide-react";
import type { Entry } from "@/lib/catalogSearch";
import { Logo } from "./Explore";

export { indexCatalog } from "@/lib/catalogSearch";

/** The rows under the search field. They load with the search engine. */
export function SearchResults({
  results,
  active,
  setActive,
  choose,
}: {
  results: Entry[];
  active: number;
  setActive: (index: number) => void;
  choose: (entry: Entry) => void;
}) {
  return results.map((r, i) => (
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
  ));
}
