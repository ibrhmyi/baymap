import { BayMap } from "@/components/BayMap";
import { metadata } from "@/lib/social";
export async function generateMetadata({ params }: Params) {
  return metadata("district", (await params).id);
}
import { catalog, route, type Params } from "@/lib/static";
export const dynamicParams = false;
export function generateStaticParams() {
  return catalog.districts.features.map((d) => ({ id: d.properties.id }));
}
export default async function Page({ params }: Params) {
  return <BayMap initial={route("district", (await params).id)} />;
}
