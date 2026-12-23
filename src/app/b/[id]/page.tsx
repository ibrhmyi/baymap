import { BayMap } from "@/components/BayMap";
import { metadata } from "@/lib/social";
export async function generateMetadata({ params }: Params) {
  return metadata("building", (await params).id);
}
import { catalog, route, type Params } from "@/lib/static";
export const dynamicParams = false;
export function generateStaticParams() {
  return catalog.sites.map((b) => ({ id: b.id.slice(2) }));
}
export default async function Page({ params }: Params) {
  return <BayMap initial={route("building", (await params).id)} />;
}
