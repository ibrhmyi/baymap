import type { Tenant } from "@/lib/catalog";
import { matches, type Filters } from "./CommandBar";
import { families, jobTypeLabels, workplaceLabels } from "./HiringSummary";

type Facet = "roleFamily" | "jobType" | "workplace";
const none = { roleFamily: undefined, jobType: undefined, workplace: undefined };

/** Discipline, job type and workplace pills above the hiring directory. */
export function HiringFilters({
  filters,
  setFilters,
  pool,
}: {
  filters: Filters;
  setFilters: (filters: Filters) => void;
  /** Everyone in the current category, hiring or not. */
  pool: Tenant[];
}) {
  const count = (change: Partial<Filters>) => {
    const f = { ...filters, ...change };
    return pool.filter((t) => matches(t.org, f)).length;
  };
  // Counts follow the other filters, so a choice that would leave nobody is dimmed.
  const pills = (facet: Facet, labels: Record<string, string>) =>
    Object.entries(labels).map(([key, label]) => {
      const on = filters[facet] === key;
      const n = count({ [facet]: key });
      return (
        <button
          key={key}
          type="button"
          className={
            (facet === "roleFamily" ? "fam-pill " : "jtype-pill ") +
            (on ? "seg-pill-active" : "")
          }
          aria-pressed={on}
          disabled={!n && !on}
          onClick={() => setFilters({ ...filters, [facet]: on ? undefined : key })}
        >
          {label} {facet === "roleFamily" && <span>{n}</span>}
        </button>
      );
    });
  const chosen = [
    filters.roleFamily && families[filters.roleFamily],
    filters.jobType && jobTypeLabels[filters.jobType],
    filters.workplace && workplaceLabels[filters.workplace],
  ].filter(Boolean);
  const all = count(none);

  return (
    <>
      {all > 0 && (
        <div className="dir-hiring-filters">
          <div className="dir-filter-pills">
            <button
              type="button"
              className={
                "fam-pill " + (!filters.roleFamily ? "seg-pill-active" : "")
              }
              aria-pressed={!filters.roleFamily}
              onClick={() => setFilters({ ...filters, roleFamily: undefined })}
            >
              All Roles
            </button>
            {pills("roleFamily", families)}
          </div>
          <div className="dir-filter-pills">
            {pills("jobType", jobTypeLabels)}
            {pills("workplace", workplaceLabels)}
          </div>
        </div>
      )}
      {!count({}) && (
        <div className="jobs-empty">
          <p role="status">
            {all ? `No roles listed under ${chosen.join(" · ")}` : "No San Francisco roles listed here right now"}
          </p>
          <button
            type="button"
            className="jtype-pill"
            onClick={() => setFilters({ ...filters, ...none, hiringOnly: all > 0 })}
          >
            Show all {all || pool.length}
          </button>
        </div>
      )}
    </>
  );
}
