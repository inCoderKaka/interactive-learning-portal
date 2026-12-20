"use client";
// The Career area frame (req5 §2.1): one header, the tabs as sub-routes (each tab loads only its own code) and the
// single drawer. What to do first is on the Journey page (app/career/journey).
// Keywords live inside Apply since req7 (one list per job).

import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { careerConfig, type CareerTab } from "@/lib/career/config";
import { useFacts } from "@/lib/career/store";
import { initDocs } from "@/lib/career/docs";
import { watchTargetMigration } from "@/lib/career/apply/migrate";
import { PageHead } from "@/components/ui";
import { useLandscape } from "@/lib/landscape/store";
import { CareerDrawer } from "./Drawer";
import { UndoToast } from "./UndoToast";
import { useRuleRunner } from "@/lib/career/apply/actions";

const TABS: { id: CareerTab; href: string; label: string }[] = [
  { id: "details", href: "/career", label: "My details" },
  { id: "resumes", href: "/career/resumes", label: "Resumes" },
  { id: "profiles", href: "/career/profiles", label: "Online profiles" },
  { id: "find", href: "/career/find", label: "Find jobs" },
  { id: "apply", href: "/career/applications", label: "Applications" },
  { id: "portfolio", href: "/career/portfolio", label: "Portfolio" },
];

const HEAD: Record<string, [string, string]> = {
  details: ["About you", "Facts about you, kept once. Resumes, portfolio and application forms are filled from these."], resumes: ["Resumes", "Your base resumes, and a version for each job you want."], profiles: ["Online profiles", "What recruiters see on LinkedIn, Naukri and GitHub, and what to change."],
  find: ["Find jobs", "Searches for your roles and cities, and the careers pages of companies you follow."], apply: ["Jobs", "Every job from saved to offer, and whose move it is."], portfolio: ["Portfolio", "Your public site, built from your details. Save versions, make variants for different roles, and share a link."],
};

export function CareerShell({ children }: { children: ReactNode }) {
  const own = useLandscape((x) => x.head); // one job brings its own title
  const path = usePathname();
  const init = useFacts((s) => s.init);
  useEffect(() => { init(); initDocs(); return watchTargetMigration(); }, [init]);
  useRuleRunner();
  // the portfolio editor takes the whole width, and settings and the journey bring their own opening
  if (/^\/career\/(portfolio\/.|settings$|journey$)/.test(path)) return <>{children}<CareerDrawer /><UndoToast /></>;
  const tabs = TABS.filter((t) => careerConfig().visibleTabs.includes(t.id));
  const active = tabs.find((t) => (t.href === "/career" ? path === "/career" : path.startsWith(t.href)))?.id;
  return (
    <div>
      <PageHead tall={path.startsWith("/career/applications") && !own ? 64 : 44} title={own?.title ?? HEAD[active ?? "details"][0]} sub={own ? own.sub : HEAD[active ?? "details"][1]} />
      {children}
      <CareerDrawer />
      <UndoToast />
    </div>
  );
}

/** Placeholder for tabs whose phase hasn't shipped: says what's coming, in plain words. */
export function Soon({ title, phase, points }: { title: string; phase: string; points: string[] }) {
  return (
    <div className="card max-w-2xl px-6 py-8">
      <div className="eyebrow mb-2">{phase}</div>
      <h2 className="display text-xl font-semibold">{title}</h2>
      <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-mute marker:text-faint">{points.map((p) => <li key={p}>{p}</li>)}</ul>
    </div>
  );
}
