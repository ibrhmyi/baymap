"use client";
import { lazy, Suspense, useEffect, useState } from "react";
import { base } from "@/lib/catalog";

// Every page downloads this file, so the search comes only when it is needed.
const Nearest = lazy(() => import("./Nearest"));

/**
 * The broken link's last path segment, looked up: a moved company's old URL
 * still gets the reader one click from its new profile.
 */
export function SearchFor() {
  const [query, setQuery] = useState("");
  useEffect(() => {
    const slug = location.pathname.split("/").filter(Boolean).at(-1) ?? "";
    setQuery(
      decodeURIComponent(slug)
        .replace(/^b-/, "")
        .replace(/[-_]+/g, " ")
        // Search needs every word to match; legal suffixes never do.
        .replace(/\b(inc|llc|ltd|corp|co|hq|sf)\b/gi, "")
        .replace(/\s+/g, " ")
        .trim(),
    );
  }, []);
  const known = query && query !== "baymap";
  return (
    <>
      {known && (
        <Suspense>
          <Nearest query={query} />
        </Suspense>
      )}
      <p>
        {known && (
          <>
            <a href={base + "/?q=" + encodeURIComponent(query)}>
              Search the map for “{query}”
            </a>
            {" · "}
          </>
        )}
        <a href={base + "/"}>Open the map</a>
      </p>
    </>
  );
}
