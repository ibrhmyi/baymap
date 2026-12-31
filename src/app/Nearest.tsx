"use client";
import { useEffect, useState } from "react";
import { ChevronRight } from "lucide-react";
import { Artwork } from "@/components/ui";
import { base, loadCatalog } from "@/lib/catalog";
import { indexCatalog, type Entry } from "@/lib/catalogSearch";
import { nearest } from "@/lib/nearest";
import { path } from "@/lib/view";

/** What the map's own search finds for a broken link, best first. */
export default function Nearest({ query }: { query: string }) {
  const [found, setFound] = useState<Entry[]>([]);
  useEffect(() => {
    const controller = new AbortController();
    loadCatalog(controller.signal).then(
      (data) => setFound(nearest(query, indexCatalog(data)(query))),
      // The search link below still works.
      () => {},
    );
    return () => controller.abort();
  }, [query]);
  if (!found.length) return null;
  return (
    <section className="nearest">
      <h2>Did you mean</h2>
      <ul>
        {found.map(({ id, logo, name, detail, selection, landmark }) => (
          <li key={id}>
            <a href={base + (landmark ? "/?landmark=" + landmark.id.slice(3) : path(selection))}>
              {logo && <Artwork src={base + logo} width={36} height={36} />}
              <span>
                {name}
                <small>{detail}</small>
              </span>
              <ChevronRight size={16} aria-hidden="true" />
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
