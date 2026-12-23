import React from "react";
import sharp from "sharp";
import { ImageResponse } from "@vercel/og";
import { brand } from "./brand";
import { social } from "./social";
import type { Selection } from "./catalog";
import { catalog } from "./static";

function Watermark() {
  return (
    <div style={{ display: "flex", fontSize: 26, color: "#bbc4cf" }}>
      {brand.name + " · " + brand.domain}
    </div>
  );
}
export async function cardImage(kind: Selection["kind"], id: string) {
  const { title, subtitle, location, badge, logo, lit } = social(kind, id);
  const png = await sharp("public" + (logo ?? "/brand/mark.svg"), {
    density: 120,
  })
    .resize(96, 96)
    .png()
    .toBuffer();
  const map = await dotMap(new Set(lit));
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        width: 1200,
        height: 630,
        backgroundColor: brand.background,
        color: brand.foreground,
        padding: "60px 72px",
        alignItems: "center",
        justifyContent: "space-between",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          width: 700,
          height: 510,
          justifyContent: "space-between",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          width={96}
          height={96}
          alt=""
          style={{ borderRadius: 12 }}
          src={"data:image/png;base64," + png.toString("base64")}
        />
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div
            style={{
              fontSize: title.length > 21 ? 48 : 64,
              letterSpacing: -2,
              lineHeight: 1.05,
            }}
          >
            {title}
          </div>
          <CardSubtitle text={subtitle} />
          <div style={{ fontSize: 26, color: "#a5b3c4" }}>{location}</div>
          {badge && (
            <div
              style={{
                display: "flex",
                color: brand.hiring,
                fontSize: 24,
                padding: "8px 18px",
                backgroundColor: "#112d20",
                borderRadius: 32,
                alignSelf: "flex-start",
              }}
            >
              {badge}
            </div>
          )}
        </div>
        <Watermark />
      </div>
      {map}
    </div>,
    { width: 1200, height: 630 },
  );
}

// The bundled OG font lacks arrows. Draw them locally so an offline export
// doesn't replace them with missing-glyph boxes.
function CardSubtitle({ text }: { text: string }) {
  const style = { fontSize: 30, color: "#d2d9e3" };
  if (!text.includes("→")) return <div style={style}>{text}</div>;
  return (
    <div style={{ ...style, display: "flex", flexWrap: "wrap", alignItems: "center" }}>
      {text.split("→").map((part, index) => (
        <div key={index} style={{ display: "flex", alignItems: "center" }}>
          {index > 0 && (
            <svg width="44" height="40" viewBox="0 0 44 40">
              <path d="M9 20h25m-9-9 9 9-9 9" fill="none" stroke={style.color} strokeWidth="2.3" />
            </svg>
          )}
          {part.trim()}
        </div>
      ))}
    </div>
  );
}

// Every mapped SF building as a dot, with this card's buildings lit, framed on
// the downtown core unless a lit building sits outside it. The background dots
// are drawn once per framing as a PNG; each card only draws its own marks.
const W = 340;
const H = 500;
const backgrounds = new Map<string, Promise<string>>();
async function dotMap(lit: Set<string>) {
  const kx = Math.cos((37.78 * Math.PI) / 180);
  const sorted = (values: number[]) => [...values].sort((a, b) => a - b);
  const lngs = sorted(catalog.sites.map((s) => s.center[0]));
  const lats = sorted(catalog.sites.map((s) => s.center[1]));
  const at = (v: number[], q: number) => v[Math.floor(q * (v.length - 1))];
  const own = catalog.sites.filter((s) => lit.has(s.id));
  let [x0, x1] = [at(lngs, 0.12), at(lngs, 0.9)];
  let [y0, y1] = [at(lats, 0.1), at(lats, 0.92)];
  for (const s of own) {
    x0 = Math.min(x0, s.center[0]);
    x1 = Math.max(x1, s.center[0]);
    y0 = Math.min(y0, s.center[1]);
    y1 = Math.max(y1, s.center[1]);
  }
  // Fit the box into the panel at one scale, centered, with a margin.
  const scale = Math.min((W - 40) / ((x1 - x0) * kx), (H - 40) / (y1 - y0));
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const project = ([lng, lat]: [number, number]) => [
    W / 2 + (lng - cx) * kx * scale,
    H / 2 - (lat - cy) * scale,
  ];
  const key = [x0, x1, y0, y1].join();
  if (!backgrounds.has(key)) {
    const dots = catalog.sites
      .map((s) => project(s.center as [number, number]))
      .filter(([x, y]) => x > 4 && x < W - 4 && y > 4 && y < H - 4)
      .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#465265"/>`);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${dots.join("")}</svg>`;
    backgrounds.set(
      key,
      sharp(Buffer.from(svg))
        .png()
        .toBuffer()
        .then((png) => "data:image/png;base64," + png.toString("base64")),
    );
  }
  const background = await backgrounds.get(key)!;
  const marks = own.map((s) => project(s.center as [number, number]));
  // A neighborhood lights many buildings: plain bright dots, no rings.
  const many = marks.length > 3;
  return (
    <div style={{ display: "flex", position: "relative", width: W, height: H }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={background}
        width={W}
        height={H}
        alt=""
        style={{ position: "absolute", left: 0, top: 0 }}
      />
      <svg
        width={W}
        height={H}
        viewBox={`0 0 ${W} ${H}`}
        style={{ position: "absolute", left: 0, top: 0 }}
      >
        {marks.map(([x, y], i) => (
          <circle
            key={"bg" + i}
            cx={x}
            cy={y}
            r={many ? 4 : 8}
            fill={brand.background}
          />
        ))}
        {!many &&
          marks.map(([x, y], i) => (
            <circle
              key={"r" + i}
              cx={x}
              cy={y}
              r={15}
              fill="none"
              stroke={brand.foreground}
              strokeOpacity={0.35}
              strokeWidth={2}
            />
          ))}
        {marks.map(([x, y], i) => (
          <circle
            key={"m" + i}
            cx={x}
            cy={y}
            r={many ? 3.6 : 7}
            fill={brand.foreground}
          />
        ))}
      </svg>
    </div>
  );
}
