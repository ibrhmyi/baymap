import React from "react";
import sharp from "sharp";
import { writeFileSync } from "node:fs";
import { ImageResponse } from "@vercel/og";
import { brand } from "../src/lib/brand";

// Builds public/brand/og-home.jpg, the share card for the map itself, from a
// 1200x630+ capture of the live map (pass its path). Rerun after big visual changes.
async function render(capture: string) {
  const hero = await sharp(capture).resize(1200, 630).jpeg({ quality: 88 }).toBuffer();
  const mark = await sharp("public/brand/mark.svg", { density: 120 }).resize(72, 72).png().toBuffer();
  const response = new ImageResponse(
    <div style={{ display: "flex", width: 1200, height: 630, position: "relative", backgroundColor: brand.background }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img width={1200} height={630} alt="" src={"data:image/jpeg;base64," + hero.toString("base64")} style={{ position: "absolute", top: 0, left: 0 }} />
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: 1200,
          height: 630,
          display: "flex",
          backgroundImage: "linear-gradient(90deg, rgba(10,13,18,0.95) 0%, rgba(10,13,18,0.86) 40%, rgba(10,13,18,0) 66%)",
        }}
      />
      <div style={{ position: "absolute", top: 64, left: 72, width: 560, height: 502, display: "flex", flexDirection: "column", justifyContent: "space-between", color: brand.foreground }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img width={72} height={72} alt="" style={{ borderRadius: 18 }} src={"data:image/png;base64," + mark.toString("base64")} />
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ fontSize: 84, letterSpacing: -3, lineHeight: 1 }}>{brand.name}</div>
          <div style={{ fontSize: 34, lineHeight: 1.25, color: "#d2d9e3" }}>{brand.tagline}</div>
          <div style={{ fontSize: 24, color: "#a5b3c4" }}>Who works where, and who is hiring.</div>
        </div>
        <div style={{ display: "flex", fontSize: 24, color: "#bbc4cf" }}>{brand.domain}</div>
      </div>
    </div>,
    { width: 1200, height: 630 },
  );
  const png = Buffer.from(await response.arrayBuffer());
  writeFileSync("public/brand/og-home.jpg", await sharp(png).jpeg({ quality: 86 }).toBuffer());
}
void render(process.argv[2]);
