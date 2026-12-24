import { families, jobTypeLabels, workplaceLabels } from "./HiringSummary";
import type { Filters } from "./CommandBar";

/** Discipline, job type and workplace pills above the hiring directory. */
export function HiringFilters({
  filters,
  setFilters,
}: {
  filters: Filters;
  setFilters: (filters: Filters) => void;
}) {
  return (
    <div className="dir-hiring-filters">
      <div className="dir-filter-pills">
        <button
          className={
            "fam-pill " + (!filters.roleFamily ? "seg-pill-active" : "")
          }
          onClick={() => setFilters({ ...filters, roleFamily: undefined })}
        >
          All Roles
        </button>
        {(
          Object.entries(families) as Array<[keyof typeof families, string]>
        ).map(([key, label]) => (
          <button
            key={key}
            className={
              "fam-pill " +
              (filters.roleFamily === key ? "seg-pill-active" : "")
            }
            onClick={() =>
              setFilters({
                ...filters,
                roleFamily: filters.roleFamily === key ? undefined : key,
              })
            }
          >
            {label}
          </button>
        ))}
      </div>
      <div className="dir-filter-pills">
        {(
          Object.entries(jobTypeLabels) as Array<
            ["full-time" | "internship" | "contract", string]
          >
        ).map(([key, label]) => (
          <button
            key={key}
            className={
              "jtype-pill " +
              (filters.jobType === key ? "seg-pill-active" : "")
            }
            onClick={() =>
              setFilters({
                ...filters,
                jobType: filters.jobType === key ? undefined : key,
              })
            }
          >
            {label}
          </button>
        ))}
        {(
          Object.entries(workplaceLabels) as Array<
            ["in-person" | "hybrid", string]
          >
        ).map(([key, label]) => (
          <button
            key={key}
            className={
              "jtype-pill " +
              (filters.workplace === key ? "seg-pill-active" : "")
            }
            onClick={() =>
              setFilters({
                ...filters,
                workplace: filters.workplace === key ? undefined : key,
              })
            }
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
