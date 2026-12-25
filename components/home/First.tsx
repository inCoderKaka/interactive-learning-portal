"use client";
// Home on the first day, whichever version has been chosen: nothing has been done yet, so there are no numbers to show and
// nothing to catch up on. It asks what you came for and gets you to the first step of that.
import Link from "next/link";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { PAGE_COUNT } from "@/lib/landscape/places";
import { addDays, daysBetween } from "@/lib/srs";
import { useStore } from "@/lib/store";
import { PageHead, btnClass, fmtMin } from "@/components/ui";
import { PaceHours, PaceSays, PaceWeeks, usePace, type Pace } from "./pace";
import { Panel, Places, Setup, Trail } from "./parts";
import type { HomeData } from "./useHome";

type Aim = "date" | "learn" | "jobs";
const AIMS: { id: Aim; name: string }[] = [{ id: "date", name: "I have an interview coming up" }, { id: "learn", name: "I want to learn it properly" }, { id: "jobs", name: "I’m applying for jobs now" }];
export default function First({ h }: { h: HomeData }) {
  const set = useStore((x) => x.setSettings), stamps = useStore((x) => x.prefStamps), [aim, setAim] = useState<Aim>("learn"), [pace, setPace] = useState<Pace>({ weeks: h.settings.weeks, hours: h.settings.hoursPerDay }), [date, setDate] = useState(""), [saved, setSaved] = useState(false);
  const weeks = date ? Math.max(1, Math.min(24, Math.floor(daysBetween(h.today, date) / 7))) : pace.weeks, /* rounded down: the plan has to be over by the day itself */ used: Pace = aim === "date" ? { ...pace, weeks } : pace, plan = usePace(used), chosen = saved || !!(stamps.weeks || stamps.hoursPerDay), first = h.next;
  const save = () => { set({ weeks: used.weeks, hoursPerDay: used.hours, weekendHours: undefined, startDate: h.today }); setSaved(true); document.getElementById("trail")?.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); };
  return (
    <div className="hm">
      <PageHead tall={52} title={<>Welcome{h.first ? <>,<br />{h.first}</> : <><br />to Ascent</>}</>} sub={`${PAGE_COUNT} lessons, practice, mock interviews and your whole job hunt, in one place. Say what you came for, and it sets itself up around that.`}
        right={first && <Link href={first.href} className={btnClass("primary")}>Open the first lesson<ArrowRight size={16} /></Link>} />
      <Panel id="aim" title="What brings you here?">
        <div className="px-6 pb-6 max-sm:px-[18px]">
          <div className="hm-aim" role="group" aria-labelledby="aim">{AIMS.map((a) => <button key={a.id} aria-pressed={aim === a.id} onClick={() => setAim(a.id)} className="hm-pick">{a.name}</button>)}</div>
          {aim === "jobs" ? (
            <div className="mt-6 max-w-[640px] text-[16.5px] leading-[26px]"><p>Start with your resume. Your details are read from it once, and every resume, application and portfolio here is filled in from them. Then add the jobs you’re after, and Home tells you when one of them needs you.</p><div className="mt-5 flex flex-wrap gap-2"><Link href="/career" className={btnClass("primary")}>Bring in your resume</Link><Link href="/career/applications" className={btnClass()}>Add a job</Link></div></div>
          ) : (
            <div className="mt-6 grid gap-x-12 gap-y-6 md:grid-cols-2">
              <div className="grid content-start gap-6">
                {aim === "date" ? <label className="block"><span className="text-[16px] font-medium">When is it?</span><input type="date" value={date} min={addDays(h.today, 1)} onChange={(e) => setDate(e.target.value)} className="mt-2 block h-11 w-full max-w-[260px] rounded-xl border border-line bg-panel2 px-3 text-[16px]" /></label> : <PaceWeeks pace={pace} set={setPace} />}
                <PaceHours pace={pace} set={setPace} />
              </div>
              <div className="flex flex-col">{aim === "date" && !date ? <p className="text-[16.5px] leading-[26px] text-mute">Pick the day, and the plan puts what matters most before it.</p> : <PaceSays plan={plan} />}<div className="mt-4"><button onClick={save} disabled={aim === "date" && !date} className={btnClass("primary")}>{chosen ? "Use this plan instead" : "Use this plan"}</button></div>{saved && <p role="status" className="mt-3 text-[15px] text-mute">Saved. {first ? `It starts with ${first.title}, ${fmtMin(first.item.est)}.` : "Your first stops are below."}</p>}</div>
            </div>
          )}
        </div>
      </Panel>
      <div className="hm-two is-even"><Trail h={h} /><Setup h={h} /></div>
      <Places h={h} />
    </div>
  );
}
