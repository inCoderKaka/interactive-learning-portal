// A portfolio at its custom address, /u/<handle> (req6 P16). It is the same share link as /p/<token> under a memorable
// name, so it goes through the same checks: unknown, turned off, expired and switched-off all look the same, unlisted
// links are hidden from search engines, and a password-protected link asks for its password.
import type { Metadata } from "next";
import { loadPublic } from "@/lib/portfolio/public";
import { PublicPortfolio, PublicMissing, PasswordGate } from "@/components/portfolio/Public";

export const dynamic = "force-dynamic";
type P = { params: Promise<{ handle: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { handle } = await params;
  const r = await loadPublic({ handle }, { count: false });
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
  const { handle } = await params;
  const r = await loadPublic({ handle });
  if (!r) return <PublicMissing />;
  if ("locked" in r) return <PasswordGate handle={handle} />;
  return <PublicPortfolio content={r.content} credit={r.credit} source={{ handle }} />;
}
