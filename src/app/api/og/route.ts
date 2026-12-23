import { cardImage } from "@/lib/card";
import { catalog } from "@/lib/static";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const type = params.get("type");
  const id = params.get("id") ?? "";
  if (
    (type === "org" && catalog.organizations.has(id)) ||
    (type === "building" && catalog.buildings.has("b-" + id)) ||
    (type === "district" &&
      catalog.districts.features.some((f) => f.properties.id === id))
  ) {
    return cardImage(type, id);
  }
  return new Response("Missing card", { status: 404 });
}
