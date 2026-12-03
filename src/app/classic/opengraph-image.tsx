import { ImageResponse } from "next/og";
import { getPublicPortfolio } from "@/db/queries";

export const alt = "Portfolio";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  const { profile } = await getPublicPortfolio();
  const name = profile?.fullName ?? "Portfolio";
  const headline = profile?.headline ?? "";
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: 80,
          background: "#0a0a0a",
          color: "#fafafa",
        }}
      >
        <div style={{ display: "flex", width: 72, height: 6, background: "#a5b4fc", marginBottom: 40 }} />
        <div style={{ display: "flex", fontSize: 84, fontWeight: 700, lineHeight: 1.05 }}>{name}</div>
        <div style={{ display: "flex", fontSize: 38, color: "#a3a3a3", marginTop: 28, lineHeight: 1.3 }}>
          {headline}
        </div>
      </div>
    ),
    { ...size },
  );
}
