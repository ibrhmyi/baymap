"use client";
import Link from "next/link";
import { useEffect, useState } from "react";

/**
 * The broken link's last path segment, offered as a search: a moved
 * company's old URL still gets the reader one click from its new profile.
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
  if (!query || query === "baymap") return null;
  return (
    <>
      <Link href={"/?q=" + encodeURIComponent(query)} prefetch={false}>
        Search the map for “{query}”
      </Link>
      {" · "}
    </>
  );
}
