// The line at the foot of a public portfolio that names Ascent. Which one a page carries is decided by the database
// (portfolio_credit): the people who build Ascent say so in their own words, "Made with Ascent" waits for a free plan,
// and everyone else has no line. It opens in a new tab, so the portfolio stays where the visitor left it.
import type { Credit } from "@/lib/portfolio/public";

export function CreditLine({ credit }: { credit: NonNullable<Credit> }) {
  const link = (label: string) => <a href="/welcome" target="_blank" rel="noopener" className="pf-link">{label}</a>;
  if (credit === "watermark") return <p className="pf-footer">Made with {link("Ascent")}</p>;
  return <p className="pf-footer pf-maker"><span>I designed and built this page as one part of Ascent, the platform I’m building for engineers to learn, practise and run their job hunt. </span>{link("Explore Ascent")}</p>;
}
