import { ChevronLeft } from "lucide-react";
import { base } from "@/lib/catalog";
import { brand } from "@/lib/brand";
import { SearchFor } from "./SearchFor";

export const metadata = { title: "Not found · " + brand.name };
// Plain links: every page downloads this one's code, and next/link with it.
export default function NotFound() {
  return (
    <main className="about">
      <a className="back" href={base + "/"}>
        <ChevronLeft size={16} aria-hidden="true" /> {brand.name}
      </a>
      <h1>We could not find that page</h1>
      <p>
        The company, building or district may have moved, or it is not on the
        map yet.
      </p>
      <SearchFor />
    </main>
  );
}
