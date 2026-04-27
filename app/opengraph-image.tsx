import { ImageResponse } from "next/og";

export const runtime = "edge";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Cadence — Engineering Health Platform";

// JetBrains Mono Bold from jsdelivr CDN — raw TTF, no parsing needed.
// ImageResponse caches generated PNGs at the edge, so font fetch happens
// once per cold revalidation.
const FONT_URL =
  "https://cdn.jsdelivr.net/gh/JetBrains/JetBrainsMono@master/fonts/ttf/JetBrainsMono-Bold.ttf";

export default async function OpengraphImage() {
  let fontData: ArrayBuffer | null = null;
  try {
    const res = await fetch(FONT_URL, { cache: "force-cache" });
    if (res.ok) fontData = await res.arrayBuffer();
  } catch {
    // Fall back to system mono if CDN unreachable.
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          backgroundColor: "#0a0a0a",
          color: "#e8e8e8",
          fontFamily: fontData ? "JetBrainsMono" : "monospace",
          display: "flex",
          flexDirection: "column",
          padding: "80px",
          position: "relative",
        }}
      >
        <div
          style={{
            fontSize: 22,
            color: "#8a8a8a",
            letterSpacing: "0.18em",
            textTransform: "uppercase",
          }}
        >
          Cadence
        </div>
        <div
          style={{
            fontSize: 92,
            marginTop: "auto",
            letterSpacing: "-0.02em",
            lineHeight: 1.05,
            display: "flex",
            flexDirection: "column",
          }}
        >
          <span>Engineering health,</span>
          <span>at a glance.</span>
        </div>
        <div
          style={{
            fontSize: 22,
            color: "#8a8a8a",
            marginTop: 40,
            letterSpacing: "0.08em",
            textTransform: "uppercase",
          }}
        >
          PR velocity · review depth · incident response
        </div>
        <div
          style={{
            position: "absolute",
            bottom: 80,
            right: 80,
            width: 200,
            height: 4,
            backgroundColor: "#50e3a4",
          }}
        />
      </div>
    ),
    {
      ...size,
      fonts: fontData
        ? [
            {
              name: "JetBrainsMono",
              data: fontData,
              weight: 700,
              style: "normal",
            },
          ]
        : [],
    },
  );
}
