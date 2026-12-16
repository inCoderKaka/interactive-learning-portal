"use client";
// The Career area frame (req5 §2.1): one header, the tabs as sub-routes (each tab loads only its own code), the
// first-visit checklist, and the single drawer. Keywords live inside Apply since req7 (one list per job).

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Check, Circle, Settings2, X } from "lucide-react";
import { careerConfig, type CareerTab } from "@/lib/career/config";
import { importsOf, useFacts } from "@/lib/career/store";
import { initDocs, useDocs } from "@/lib/career/docs";
import { useApplications } from "@/lib/career/apply/store";
import { hasJd } from "@/lib/career/keywords/job";
import { watchTargetMigration } from "@/lib/career/apply/migrate";
import { PageHead, cn } from "@/components/ui";
import { CareerDrawer } from "./Drawer";
import { openImport } from "./Details";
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

const HIDE_KEY = "ascent:career:checklist-hidden";

function Checklist() {
  const facts = useFacts((s) => s.facts);
  const docs = useDocs((s) => s.rows);
  const hasResume = Object.values(docs).some((d) => d.kind === "resume" && !d.deleted);
  const jobs = useApplications((s) => s.rows);
  const hasJob = Object.values(jobs).some((j) => !j.deleted && hasJd(j));
  const [hidden, setHidden] = useState(true);
  useEffect(() => { setHidden(localStorage.getItem(HIDE_KEY) === "1"); }, []);
  const imported = useMemo(() => importsOf(facts).length > 0 || Object.values(facts).filter((f) => f.status === "active").length >= 5, [facts]);
  const steps: { label: string; done?: boolean; action?: () => void; href?: string; soon?: string }[] = [
    { label: "Import your details", done: imported, action: () => openImport() },
    { label: "Add your resume", done: hasResume, href: "/career/resumes" },
    { label: "Add a job you want", done: hasJob, href: "/career/applications" },
    { label: "Check LinkedIn", soon: "Online profiles tab, later" },
  ];
  if (hidden || !careerConfig().checklist) return null;
  return (
    <div className="card mb-6 flex flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3">
      <span className="eyebrow">Get started</span>
      {steps.map((s, i) => (
        s.href ? (
          <Link key={s.label} href={s.href} className={cn("inline-flex items-center gap-1.5 text-[13px]", s.done ? "text-ok" : "text-text hover:text-accent")}>
            {s.done ? <Check size={14} /> : <Circle size={12} />}<span className="num text-faint">{i + 1}</span>{s.label}
          </Link>
        ) : (
        <button key={s.label} disabled={!s.action} onClick={s.action} title={s.soon ? `Coming: ${s.soon}` : undefined}
          className={cn("inline-flex items-center gap-1.5 text-[13px]", s.done ? "text-ok" : s.action ? "text-text hover:text-accent" : "cursor-default text-faint")}>
          {s.done ? <Check size={14} /> : <Circle size={12} />}<span className="num text-faint">{i + 1}</span>{s.label}{s.soon && <span className="text-[11px]">(soon)</span>}
        </button>
        )
      ))}
      <button aria-label="Hide checklist" className="ml-auto rounded p-1 text-faint hover:text-text" onClick={() => { localStorage.setItem(HIDE_KEY, "1"); setHidden(true); }}><X size={14} /></button>
    </div>
  );
}

export function CareerShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const init = useFacts((s) => s.init);
  useEffect(() => { init(); initDocs(); return watchTargetMigration(); }, [init]);
  useRuleRunner();
  // the portfolio editor takes the whole width: no header, checklist or tabs
  if (/^\/career\/portfolio\/./.test(path)) return <>{children}<CareerDrawer /><UndoToast /></>;
  const tabs = TABS.filter((t) => careerConfig().visibleTabs.includes(t.id));
  const active = tabs.find((t) => (t.href === "/career" ? path === "/career" : path.startsWith(t.href)))?.id;
  return (
    <div>
      <PageHead eyebrow="Career" title="Your job hunt toolkit" sub="Tools that work alongside any auto-apply service: your details in one place, the right keywords, tailored resumes, and a strong LinkedIn."
        right={<Link href="/settings#career" aria-label="Career settings" title="Career settings" className="grid h-9 w-9 place-items-center rounded-lg border border-line text-mute hover:border-accent/50 hover:text-text"><Settings2 size={16} /></Link>} />
      <Checklist />
      <nav aria-label="Career sections" className="mb-7 flex gap-1 overflow-x-auto rounded-xl border border-line bg-panel p-1">
        {tabs.map((t) => (
          <Link key={t.id} href={t.href} aria-current={active === t.id ? "page" : undefined}
            className={cn("whitespace-nowrap rounded-lg px-3.5 py-1.5 text-[13.5px] font-medium transition", active === t.id ? "bg-panel2 text-text shadow-inner" : "text-mute hover:text-text")}>
            {t.label}
          </Link>
        ))}
      </nav>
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
