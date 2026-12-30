"use client";
// Admin settings. Admins only: which home pages, finishes, looks, designs and colours everyone else is offered, and which one they start with. The database holds
// the same rule (look_options), so this page is a view of it, not the lock.
import Link from "next/link";
import dynamic from "next/dynamic";
import { useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { setDefaultOption, setOption, useOptions } from "@/lib/looks";
import { CATALOGUE, KINDS, MANY, ONE, defaultOf, isOn, type Choice, type Kind } from "@/lib/looks/catalogue";
import { useAccent, useFinish, useSiteLook, useTheme } from "@/lib/look";
import { lookOf } from "@/lib/looks/palettes";
import type { Layout } from "@/lib/portfolio/model";
import type { DrawingKind } from "@/lib/portfolio/shows/drawings";
import { SAMPLE } from "@/lib/portfolio/sample";
import { Section } from "@/components/settings/Frame";
import { HomePicture, useHomePage } from "@/components/home/Head";
import { LookPicture, Peak } from "@/components/shell/Light";
import { DayPicture } from "@/components/career/today/Picture";
import { FinishPicture } from "@/components/controls/Finish";
import { Empty, PageHead, btnClass } from "@/components/ui";

const ShowSample = dynamic(() => import("@/components/portfolio/shows/Sample").then((m) => m.ShowSample), { ssr: false });
const DrawingSample = dynamic(() => import("@/components/portfolio/shows/draw/Picker").then((m) => m.DrawingSample), { ssr: false });
const PortfolioView = dynamic(() => import("@/components/portfolio/View").then((m) => m.PortfolioView), { ssr: false });

const ABOUT: Record<Kind, { title: string; sub: string; start: (name: string) => string }> = {
  "home-page": { title: "Home page", sub: "What people see first once they are in. Someone who has done nothing yet gets a first-day page instead, whichever of these is chosen. They can switch on the page itself when more than one is offered.", start: (n) => `Everyone starts with ${n}.` },
  "career-day": { title: "Career’s Today page", sub: "How the day in the job hunt opens. This one is the same for everybody: whichever you set is what every person sees.", start: (n) => `Everyone sees ${n}.` },
  "site-look": { title: "Site looks", sub: "The scene, the cards and the type on every page of Ascent.", start: (n) => `Everyone starts with ${n}.` },
  "site-finish": { title: "Buttons and cards", sub: "How everything you can press, type into or read on is made, on every page.", start: (n) => `Everyone starts with ${n}.` },
  "site-palette": { title: "Site colours", sub: "The first six change the colour of buttons, links and finished trails. The others change the pages and cards too.", start: (n) => `Everyone starts with ${n}.` },
  "portfolio-design": { title: "Portfolio designs", sub: "What a visitor to someone's portfolio sees.", start: (n) => `The editor shows ${n} first.` },
  "portfolio-palette": { title: "Portfolio colours", sub: "The ready-made colours in the portfolio editor. Anyone can still mix their own.", start: (n) => `New portfolios start with ${n}.` },
  "drawing-system": { title: "Drawings: systems", sub: "How boxes and arrows look on the design pages of a project.", start: (n) => `New portfolios start with ${n}.` },
  "drawing-calls": { title: "Drawings: call flows", sub: "How the messages between the parts of a system look.", start: (n) => `New portfolios start with ${n}.` },
  "drawing-states": { title: "Drawings: state machines", sub: "How states and the changes between them look.", start: (n) => `New portfolios start with ${n}.` },
  "drawing-data": { title: "Drawings: data models", sub: "How tables and the relations between them look.", start: (n) => `New portfolios start with ${n}.` },
  "project-preview": { title: "Project previews", sub: "What people can add to a project in their portfolio, beside its words. Nobody starts with one: they pick from the ones you offer.", start: () => "" },
};

/** the thing itself, small */
function Preview({ kind, c, dark }: { kind: Kind; c: Choice; dark: boolean }) {
  if (kind === "home-page") return <span className="block w-36"><HomePicture id={c.id} /></span>;
  if (kind === "career-day") return <span className="block w-36"><DayPicture id={c.id} /></span>;
  if (kind === "site-finish") return <FinishPicture id={c.id} big />;
  if (kind === "portfolio-design") return <div inert className="plate h-24 w-36 overflow-hidden"><div style={{ zoom: 0.16, height: 96 / 0.16, width: "100%" }}><PortfolioView content={SAMPLE} layout={c.id as Layout} mode={dark ? "dark" : "light"} embedded motion={false} thumb /></div></div>;
  if (kind.startsWith("drawing-")) return <DrawingSample kind={kind.slice(8) as DrawingKind} look={c.id} dark={dark} />;
  if (kind === "project-preview") return <ShowSample kind={c.id} dark={dark} />;
  if (kind === "portfolio-palette") return <span className="block h-9 w-9 rounded-full" style={{ background: c.swatch![0] }} />;
  if (kind === "site-palette") return <span className="flex gap-1.5">{(["light", "dark"] as const).map((t) => { const l = lookOf(c.id, t); return <span key={t} className="block w-[68px]"><Peak c={l.accent} dark={t === "dark"} own={l.paper && l} /></span>; })}</span>;
  return <span className="block w-36"><LookPicture look={c.id} accent="ember" theme={dark ? "dark" : "light"} /></span>;
}

/** the kinds that change this site for you: an admin can wear one that isn't on offer yet, from here */
const MINE: Partial<Record<Kind, "home" | "look" | "finish" | "accent">> = { "home-page": "home", "site-look": "look", "site-finish": "finish", "site-palette": "accent" };
function Mine({ kind, c }: { kind: Kind; c: Choice }) {
  const ui = useStore((s) => s.settings.ui), set = useStore((s) => s.setSettings), at = { home: useHomePage(), look: useSiteLook(), finish: useFinish(), accent: useAccent() as string }, field = MINE[kind];
  if (!field) return null;
  return at[field] === c.id ? <span className="inline-flex h-8 items-center gap-1.5 px-3 text-[13px] text-mute"><Check size={14} />You use this</span>
    : <button onClick={() => set({ ui: { ...ui, [field]: c.id } })} className={btnClass("ghost", "sm")}>Use it myself</button>;
}

function Row({ kind, c }: { kind: Kind; c: Choice }) {
  const rows = useOptions((s) => s.rows), dark = useTheme() === "dark", on = isOn(rows, kind, c.id), many = MANY.has(kind), first = !many && defaultOf(rows, kind) === c.id, [busy, setBusy] = useState(false), [wrong, setWrong] = useState("");
  const go = (f: () => Promise<string | null>) => async () => { setBusy(true); setWrong(""); const e = await f(); setBusy(false); if (e) setWrong(e); };
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-line py-4 first:border-t-0 first:pt-0 last:pb-0">
      <Preview kind={kind} c={c} dark={dark} />
      <div className="min-w-[160px] flex-1">
        <div className="text-[16px] font-semibold">{c.name}</div>
        {c.hint && <p className="mt-0.5 max-w-md text-[14px] leading-[20px] text-mute">{c.hint}</p>}
        {wrong && <p role="alert" className="mt-1 text-[14px] text-bad">Not saved: {wrong}</p>}
      </div>
      <div className="flex w-full items-center justify-end gap-3 sm:w-auto">
        {ONE.has(kind) ? <Link href={`/career/today?as=${c.id}`} className={btnClass("ghost", "sm")}>See it</Link> : <Mine kind={kind} c={c} />}
        {busy && <Loader2 size={16} className="animate-spin text-mute" aria-label="Saving" />}
        {first ? <span className="inline-flex h-9 items-center gap-1.5 px-3 text-[14px] font-semibold text-accent"><Check size={16} />{ONE.has(kind) ? "Everyone sees this" : "Default"}</span>
          : !many && <button onClick={go(() => setDefaultOption(kind, c.id))} disabled={busy} className={btnClass("soft", "sm")}>{ONE.has(kind) ? "Use for everyone" : "Make default"}</button>}
        {!ONE.has(kind) && <button role="switch" aria-checked={on} aria-label={`Offer ${c.name} to everyone`} disabled={busy || first} title={first ? "The default is always offered. Make another one the default first." : undefined} onClick={go(() => setOption(kind, c.id, !on))} className="switch"><i /></button>}
      </div>
    </li>
  );
}

export default function AdminPage() {
  const user = useStore((s) => s.user), { admin, failed, rows } = useOptions();
  if (!user || admin === false) return <><PageHead tall={42} title="Admin settings" /><Empty title="This page is for admins">{user ? "Your account isn't one. Your own look is in Settings." : "Sign in with an admin account to open it."}<div className="mt-4"><Link href={user ? "/settings#look" : "/login"} className="font-medium text-accent underline underline-offset-2">{user ? "Go to Settings" : "Sign in"}</Link></div></Empty></>;
  if (admin === null) return <><PageHead tall={42} title="Admin settings" /><div className="card grid h-40 place-items-center text-mute"><Loader2 className="animate-spin" size={20} aria-label="Checking your account" /></div></>;
  return (
    <div>
      <PageHead tall={42} title="Admin settings" sub="What everyone else can choose from, and what they start with. Switching something off only stops new picks: whoever already uses it keeps it." right={<><Link href="/settings" className={btnClass()}>Your own settings</Link><Link href="/feedback" className={btnClass("ghost")}>Feedback reports</Link></>} />
      <div className="grid max-w-[860px] gap-4">
        {failed && <div role="alert" className="card border-bad/40 px-5 py-3 text-[14.5px] text-bad">The list couldn&apos;t be fetched, so this may be out of date. Reload to try again.</div>}
        {KINDS.map((k) => { const n = CATALOGUE[k].filter((c) => isOn(rows, k, c.id)).length, all = CATALOGUE[k].length; return (
          <Section key={k} id={k} title={ABOUT[k].title} sub={<>{ABOUT[k].sub} {ABOUT[k].start(CATALOGUE[k].find((c) => c.id === defaultOf(rows, k))?.name ?? "")} {all > 1 && !ONE.has(k) && <span className="num">{n === all ? `All ${all} are offered.` : n ? `${n} of ${all} are offered.` : "None are offered yet."}</span>}</>}>
            <ul>{CATALOGUE[k].map((c) => <Row key={c.id} kind={k} c={c} />)}</ul>
          </Section>
        ); })}
      </div>
    </div>
  );
}
