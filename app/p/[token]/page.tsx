// A shared portfolio (req6 P9): server-rendered from the published version. Unknown, disabled, expired and switched-off
// links all look the same. Unlisted links are hidden from search engines; public ones may be listed.
import type { Metadata } from "next";
import { loadPublic } from "@/lib/portfolio/public";
import { PublicPortfolio, PublicMissing, PasswordGate } from "@/components/portfolio/Public";

export const dynamic = "force-dynamic";
type P = { params: Promise<{ token: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { token } = await params;
  const r = await loadPublic(token, { count: false });
  if (!r || "locked" in r) return { title: "Portfolio", robots: { index: false, follow: false } };
  const c = r.content;
  return {
    title: [c.name, c.headline].filter(Boolean).join(" · "),
    description: c.pitch || undefined,
    robots: r.visibility === "public" ? { index: true, follow: true } : { index: false, follow: false },
    openGraph: { title: c.name, description: c.pitch || c.headline, type: "profile" },
  };
}

export default async function Page({ params }: P) {
  const { token } = await params;
  const r = await loadPublic(token);
  if (!r) return <PublicMissing />;
  if ("locked" in r) return <PasswordGate token={token} />;
  return <PublicPortfolio content={r.content} credit={r.credit} source={{ token }} />;
}
