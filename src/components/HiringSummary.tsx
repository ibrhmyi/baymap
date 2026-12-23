import { useEffect, useState } from "react";

export const families = {
  eng: "Engineering",
  ml: "AI & Research",
  product: "Product",
  design: "Design",
  gtm: "Sales & GTM",
  ops: "Operations",
} as const;

export const jobTypeLabels = {
  "full-time": "Full-Time",
  internship: "Internship / New Grad",
  contract: "Contract",
} as const;

export const workplaceLabels = {
  "in-person": "In-Person SF",
  hybrid: "Hybrid",
} as const;

export function Age({ date }: { date: string }) {
  const [hours, setHours] = useState<number>();
  useEffect(() => {
    function update() {
      setHours(
        Math.max(0, Math.floor((Date.now() - Date.parse(date)) / 3600000)),
      );
    }
    update();
    const timer = setInterval(update, 60000);
    return () => clearInterval(timer);
  }, [date]);
  if (hours === undefined) return null;
  return (
    <time dateTime={date} title={date}>
      {hours === 0
        ? "<1h"
        : hours < 24
          ? hours + "h"
          : Math.floor(hours / 24) + "d"}{" "}
      ago
    </time>
  );
}
