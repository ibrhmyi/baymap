export const brand = {
  name: "BayMap",
  domain: "baymap.org",
  tagline: "San Francisco tech, building by building, floor by floor.",
  background: "#0A0D12",
  foreground: "#F4F6F9",
  hiring: "#30D158",
} as const;
export const origin = "https://" + brand.domain;
export const SUGGEST_EDIT_URL =
  process.env.NEXT_PUBLIC_SUGGEST_EDIT_URL ||
  "mailto:ibrahim.yildiz@uni.minerva.edu?subject=BayMap%20office%20update";
