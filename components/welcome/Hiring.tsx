"use client";
// The second mountain: the job hunt, the portfolio, the look, and the questions people ask.
import dynamic from "next/dynamic";
import { useId, useState } from "react";
import { CAREER, SIDES, type Side } from "@/lib/landscape/career";
import { COMPANY_LIST } from "@/content/companies/registry";
import { useChoices } from "@/lib/looks";
import { useAccent, useTheme } from "@/lib/look";
import { lookOf } from "@/lib/looks/palettes";
import type { Layout } from "@/lib/portfolio/model";
import { SAMPLE } from "@/lib/portfolio/sample";
import { useStore } from "@/lib/store";
import { Peak } from "@/components/shell/Light";
import { btnClass, cn } from "@/components/ui";
import { More, Stop } from "./bits";

const PortfolioView = dynamic(() => import("@/components/portfolio/View").then((m) => m.PortfolioView), { ssr: false, loading: () => <div className="h-full bg-panel2" /> });

const WORK: Record<Side, { name: string; say: string; go: string }> = {
  jobs: { name: "Applications", say: "Every job you’re after, the stage it’s at, and the next thing to do. If a company goes quiet, you’ll know when to write.", go: "Open applications" },
  details: { name: "Your details", say: "Your jobs, projects and skills, written down once. Your resumes, applications and site are filled in from here.", go: "Open your details" },
  resumes: { name: "Resumes", say: "One main resume, and a version of it for each job, checked against the words in the job advert.", go: "Open resumes" },
  portfolio: { name: "Portfolio", say: "A site of your own, made from the same details, with a link to send.", go: "Open portfolios" },
};
export function Hunt({ at, setAt, onGo }: { at: Side; setAt: (s: Side) => void; onGo: (href: string) => void }) {
  return (
    <Stop id="hunt" title="Then the second mountain: getting hired" sub="Knowing the answers is half of it. The other half is the search itself, so that has its own trails.">
      <div className="card overflow-hidden">
        {SIDES.map((s) => <div key={s}><button aria-expanded={s === at} onClick={() => setAt(s)} className="wl-row"><span className="text-[17px] font-semibold">{WORK[s].name}</span></button><More open={s === at}><div className="border-b border-line px-5 pb-5 pt-4"><p className="text-[15.5px] leading-[24px]">{WORK[s].say}</p><button onClick={() => onGo(CAREER[s].lodges[CAREER[s].lodges.length - (s === "jobs" ? 1 : CAREER[s].lodges.length)].href)} className={btnClass("soft", "md", "mt-4")}>{WORK[s].go}</button></div></More></div>)}
      </div>
    </Stop>
  );
}

export function Site() {
  const designs = useChoices("portfolio-design"), [at, setAt] = useState<Layout>("split"), theme = useTheme();
  return (
    <Stop id="site" title="Your work, as a site of its own" sub="Pick a design and your details fill it. Switch whenever you like; nothing has to be written again." wide={
      <div className="card overflow-hidden">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line px-3 py-2.5 sm:px-4"><div role="group" aria-label="Design" className="flex min-w-0 gap-1 overflow-x-auto [scrollbar-width:none]">{designs.map((d) => <button key={d.id} aria-pressed={at === d.id} title={d.hint} onClick={() => setAt(d.id as Layout)} className="wl-tab">{d.name}</button>)}</div><p className="ml-auto px-1 text-[14.5px] text-mute">Asha Rao is made up. The designs are real.</p></div>
        {/* a picture of the page to look at and scroll: its links lead nowhere, so they are out of reach */}
        <div className="h-[min(60vh,580px)] overflow-y-auto" tabIndex={0} role="group" aria-label="A sample portfolio"><div inert className="pointer-events-none" style={{ zoom: 0.78 }}><PortfolioView key={at} content={SAMPLE} layout={at} mode={theme} embedded motion={false} /></div></div>
      </div>
    } />
  );
}

export function LightUp() {
  const ui = useStore((s) => s.settings.ui), set = useStore((s) => s.setSettings), theme = useTheme(), accent = useAccent(), offered = useChoices("site-palette", accent), id = useId(), tile = (on: boolean) => cn("rounded-2xl border-2 p-1.5 pb-2 text-center text-[15px] font-medium transition-colors", on ? "border-accent bg-text/5" : "border-transparent hover:bg-text/5");
  return (
    <Stop id="light" title="Day or night, it’s your mountain" sub="Try it: the whole place changes with the light.">
      <div className="card p-5">
        <div className="grid grid-cols-2 gap-2" role="group" aria-label="Light">{(["light", "dark"] as const).map((t) => <button key={t} aria-pressed={theme === t} onClick={() => set({ ui: { ...ui, theme: t } })} className={tile(theme === t)}><Peak id={id + t} c={lookOf(accent, t).accent} dark={t === "dark"} /><span className="mt-1.5 block">{t === "light" ? "Day" : "Night"}</span></button>)}</div>
        <div className="mt-4 grid grid-cols-3 gap-2" role="group" aria-label="Colour">{offered.map((o) => { const l = lookOf(o.id, theme); return <button key={o.id} aria-pressed={accent === l.id} onClick={() => set({ ui: { ...ui, accent: l.id } })} className={tile(accent === l.id)}><Peak c={l.accent} dark={theme === "dark"} own={l.paper && l} /><span className="mt-1.5 block">{o.name}</span></button>; })}</div>
      </div>
    </Stop>
  );
}

const ASKS: [string, string][] = [
  ["Do I need an account?", "No. Go in and use it. What you do is saved in this browser, and it moves to your account if you make one later. An account lets you carry on from another device."],
  ["What does it cost?", "Nothing today. The AI parts, like the mock interviewer and the reviews of your answers, use your own key from Gemini, Claude or OpenAI, and that company may charge you for it. You can also use a model running on your own computer. The lessons, the plan and the practice cards work without any of that."],
  ["Is it only for big tech interviews?", `No. The lessons cover what most software interviews ask, and there are pages for ${COMPANY_LIST.length} companies, from ${COMPANY_LIST[0].name} and ${COMPANY_LIST[1].name} to ${COMPANY_LIST.find((c) => c.name === "Stripe")?.name ?? COMPANY_LIST[2].name}.`],
  ["I’m starting from nothing. Is this too hard?", "Start at the foot of a side and go up. New words are explained where they first appear, and you can ask the AI about any sentence you select."],
  ["Who makes it?", "One engineer, who is still building it. If something is wrong or missing, there’s a feedback button on every page of the app, and it goes straight to them."],
];
export function Answers() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <Stop id="asks" title="Fair questions">
      <div className="card overflow-hidden">{ASKS.map(([q, a], i) => <div key={q}><h3><button aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)} className="wl-row text-[17px] font-semibold">{q}</button></h3><More open={open === i}><p className="border-b border-line px-5 pb-5 pt-4 text-[15.5px] leading-[25px]">{a}</p></More></div>)}</div>
    </Stop>
  );
}
