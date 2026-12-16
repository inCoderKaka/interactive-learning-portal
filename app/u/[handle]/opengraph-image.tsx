// The preview card shown when a custom portfolio address (/u/<handle>) is pasted into a chat or LinkedIn (req6 P16).
import { ImageResponse } from "next/og";
import { loadPublic } from "@/lib/portfolio/public";

export const alt = "Portfolio";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  const r = await loadPublic({ handle }, { count: false });
  const c = r && !("locked" in r) ? r.content : null;
  const accent = c?.theme.accent ?? "#3d63dd";
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#fbfaf7", padding: "72px 80px", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", width: 72, height: 6, background: accent, borderRadius: 3 }} />
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 84, fontWeight: 700, letterSpacing: -3, color: "#1c1c1f", lineHeight: 1 }}>{c?.name ?? "Portfolio"}</div>
          {c?.headline && <div style={{ fontSize: 36, color: "#1c1c1f", marginTop: 20 }}>{c.headline}</div>}
          {c?.pitch && <div style={{ fontSize: 28, color: "#5f5f66", marginTop: 22, maxWidth: 900, lineHeight: 1.35 }}>{c.pitch.slice(0, 140)}</div>}
        </div>
        <div style={{ display: "flex", gap: 40, fontSize: 24, color: "#5f5f66" }}>
          {(c?.stats ?? []).slice(0, 4).map((s, i) => <div key={i} style={{ display: "flex", flexDirection: "column" }}><span style={{ fontSize: 40, fontWeight: 700, color: "#1c1c1f" }}>{s.value}</span><span>{s.label}</span></div>)}
        </div>
      </div>
    ),
    size,
  );
}
