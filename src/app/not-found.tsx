import Link from "next/link";
import { brand } from "@/lib/brand";
import { SearchFor } from "./SearchFor";

export const metadata = { title: "Not found · " + brand.name };
export default function NotFound() {
  return (
    <main className="about">
      <Link href="/" prefetch={false}>
        ← {brand.name}
      </Link>
      <h1>We could not find that page</h1>
      <p>
        The company, building or district may have moved, or it is not on the
        map yet. Search the map for it, or browse the directory.
      </p>
      <p>
        <SearchFor />
        <Link href="/" prefetch={false}>
          Open the map
        </Link>
      </p>
    </main>
  );
}
