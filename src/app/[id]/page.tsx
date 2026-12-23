import { BayMap } from "@/components/BayMap";
import { metadata } from "@/lib/social";
export async function generateMetadata({ params }: Params) {
  return metadata("org", (await params).id);
}
import { catalog, route, type Params } from "@/lib/static";
export const dynamicParams = false;
export function generateStaticParams() {
  return catalog.orgs.map((o) => ({ id: o.id }));
}
export default async function Page({ params }: Params) {
  return <BayMap initial={route("org", (await params).id)} />;
}
