import { ImageResponse } from "next/og";
import { getPublicProjectBySlug } from "@/db/queries";

export const alt = "Project";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = await getPublicProjectBySlug(slug);
  const title = project?.title ?? "Project";
  const summary = project?.summary ?? "";
  const tech = (project?.techStack ?? []).slice(0, 6);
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
        <div style={{ display: "flex", fontSize: 76, fontWeight: 700, lineHeight: 1.05 }}>{title}</div>
        <div style={{ display: "flex", fontSize: 34, color: "#a3a3a3", marginTop: 26, lineHeight: 1.35 }}>
          {summary.slice(0, 160)}
        </div>
        <div style={{ display: "flex", marginTop: 40 }}>
          {tech.map((t) => (
            <div
              key={t}
              style={{
                display: "flex",
                fontSize: 26,
                padding: "8px 20px",
                marginRight: 14,
                borderRadius: 999,
                border: "2px solid #404040",
                color: "#d4d4d4",
              }}
            >
              {t}
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size },
  );
}
