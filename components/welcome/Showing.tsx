"use client";
// The two parts of the landing page that are for looking: a sample portfolio in each design, and who makes Ascent.
import dynamic from "next/dynamic";
import { useState } from "react";
import { useChoices } from "@/lib/looks";
import { useTheme } from "@/lib/look";
import type { Layout } from "@/lib/portfolio/model";
import { SAMPLE } from "@/lib/portfolio/sample";
import { Stop } from "./bits";

const PortfolioView = dynamic(() => import("@/components/portfolio/View").then((m) => m.PortfolioView), { ssr: false, loading: () => <div className="h-full bg-panel2" /> });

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

const BUILT: [string, string][] = [
  ["The mountain", "is drawn live in your browser, on land worn into shape by simulated rain. Every lesson has a fixed place on it, so you learn your way around."],
  ["Your work", "is saved on your device first and sent to your account afterwards. It keeps working when the connection doesn’t."],
  ["Resumes", "are typeset in the browser. A change shows on the page as you make it."],
  ["The interviewer", "listens and answers out loud, and scores the round from what you said."],
];
/** for people who came to see how it is made as much as for people who want to use it */
export function Maker() {
  return (
    <Stop id="maker" title="One engineer builds all of this" sub="It’s still being built. Every page of the app has a feedback button, and it goes straight to them.">
      <dl className="card divide-y divide-line">{BUILT.map(([t, d]) => <div key={t} className="px-6 py-4 text-[16px] leading-[25px]"><dt className="inline font-semibold">{t} </dt><dd className="inline text-mute">{d}</dd></div>)}</dl>
    </Stop>
  );
}
