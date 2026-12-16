"use client";
// Profile tabs (req6 plan §3.8): Overview, Career, Skills, Learning. Privacy lives in PrivacyTab.tsx.
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Check, CircleDashed, Lock, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { useDue, usePlan } from "@/lib/hooks";
import { daysBetween, todayISO } from "@/lib/srs";
import { CommunityCard, PersonaCard, ReadinessCard } from "./Extras";
import { topicById } from "@/content";
import { useFacts } from "@/lib/career/store";
import { normDate, showDate } from "@/lib/career/identity";
import { useApplications, jobTitle } from "@/lib/career/apply/store";
import { isTargetRole } from "@/lib/career/keywords/job";
import { careerSummary, field, goalsOf, skillRows, type SkillRow as FactSkill } from "@/lib/profile/career";
import { skillKeyForTopic } from "@/lib/profile/keys";
import { confirmGuess, useMarks } from "@/lib/profile/store";
import type { ProfileModel, SkillNode } from "@/lib/profile/model";
import { LABEL_COLOR } from "@/lib/profile/estimate";
import { Details } from "@/components/career/Details";
import { CareerDrawer } from "@/components/career/Drawer";
import { Bar, cn } from "@/components/ui";
import { LabelChip, OriginTag, SkillRow } from "./bits";
import { CommonMistakes } from "./MistakesTab";
import { BehaviourCards } from "./Behaviour";
import type { MistakeRow } from "@/lib/profile/useProfile";

const months = (m: number) => (m < 12 ? `${m} mo` : `${Math.floor(m / 12)} yr${m >= 24 ? "s" : ""}${m % 12 ? ` ${m % 12} mo` : ""}`);

export function useCareerFacts() {
  const facts = useFacts((s) => s.facts);
  useEffect(() => { useFacts.getState().init(); useApplications.getState().init(); }, []);
  return useMemo(() => Object.values(facts), [facts]);
}

function Card({ title, sub, children, right }: { title: string; sub?: React.ReactNode; children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <section className="card p-5">
      <div className="mb-3 flex items-start justify-between gap-3"><div><h2 className="display text-[17px] font-semibold">{title}</h2>{sub && <p className="mt-0.5 text-[12.5px] text-mute">{sub}</p>}</div>{right}</div>
      {children}
    </section>
  );
}

const Chip = ({ n }: { n: SkillNode }) => (
  <Link href={n.href ?? "/learn"} className="inline-flex items-center gap-1.5 rounded-lg border border-line px-2.5 py-1 text-[12.5px] hover:border-[#3a4160]" title={`${Math.round(n.est.estimate * 100)}% from ${n.est.n} answers`}>
    <span className="h-1.5 w-1.5 rounded-full" style={{ background: LABEL_COLOR[n.est.label] }} />{n.title}
  </Link>
);

// ---------------------------------------------------------------- Overview
export function OverviewTab({ model, mistakes }: { model: ProfileModel; mistakes: MistakeRow[] }) {
  const facts = useCareerFacts();
  const name = useStore((s) => s.settings.name);
  const due = useDue();
  const plan = usePlan();
  const progress = useStore((s) => s.progress);
  const c = useMemo(() => careerSummary(facts), [facts]);
  const skills = useMemo(() => skillRows(facts).filter((s) => s.proven.length).slice(0, 8), [facts]);
  const cur = c.roles.find((r) => r.current) ?? c.roles[0];
  const studied = model.studied.reduce((a, s) => ({ done: a.done + s.done, total: a.total + s.total, min: a.min + s.minutes }), { done: 0, total: 0, min: 0 });
  const nextPage = useMemo(() => {
    for (const s of model.studied) for (const ch of s.chapters) if (ch.done < ch.total) return { title: ch.title, href: `/learn/${ch.id}` };
    return null;
  }, [model.studied]);
  const topMistake = mistakes.find((m) => m.status.state === "common" && m.origin !== "guessed" && m.sig?.lesson);
  const actions = [
    topMistake && { text: `Drill “${topMistake.title}”: it came back ${topMistake.status.times} times.`, href: `/play/${topMistake.sig!.lesson}` },
    model.gaps[0] && { text: `Practise ${model.gaps[0].title}: it's your weakest area right now.`, href: model.gaps[0].href ?? "/play" },
    due.length > 0 && { text: `Do today's review: ${due.length} card${due.length === 1 ? "" : "s"} due.`, href: "/review" },
    nextPage && { text: `Keep going: ${nextPage.title}.`, href: nextPage.href },
    !facts.length && { text: "Import your resume or LinkedIn so your profile knows your career.", href: "/career" },
  ].filter(Boolean).slice(0, 3) as { text: string; href: string }[];

  return (
    <div className="grid gap-5">
      <section className="card p-6">
        <div className="display text-2xl font-semibold">{field(facts, "basics", "name") || name || "You"}</div>
        <div className="mt-1 text-[14px] text-mute">{field(facts, "basics", "headline") || (cur ? `${cur.role} at ${cur.org}` : "Add your details in Career to fill this in.")}</div>
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px]">
          {c.seniority && <span className="inline-flex items-center gap-1.5">{c.seniority.level}<OriginTag o={c.seniority.origin} /></span>}
          {c.years > 0 && <span className="text-mute">{c.years} years of experience</span>}
          {c.peopleLed && <span className="text-mute" title={c.peopleLed.why}>led a team of {c.peopleLed.n}</span>}
        </div>
        <div className="mt-5 grid grid-cols-2 gap-4 border-t border-line pt-4 sm:grid-cols-4">
          {[[`${studied.done}/${studied.total}`, "pages studied"], [`${Math.round(studied.min / 60)} h`, "time on pages"], [String(model.evidence.length), "answers and ratings"], [String(Object.values(progress).filter((p) => (p.mocks ?? 0) > 0).length), "questions mocked"]].map(([v, l]) => (
            <div key={l}><div className="num display text-xl font-semibold">{v}</div><div className="text-[12px] text-mute">{l}</div></div>
          ))}
        </div>
      </section>

      <div className="grid gap-5 md:grid-cols-2">
        <Card title="Strong at" sub="Strong, with enough evidence to be sure.">
          {model.strengths.length ? <div className="flex flex-wrap gap-1.5">{model.strengths.map((n) => <Chip key={n.key} n={n} />)}</div> : <p className="text-[13px] text-faint">Nothing is sure yet. Play and review more, and strengths show up here.</p>}
        </Card>
        <Card title="Work on" sub="Weak, with at least 5 pieces of evidence.">
          {model.gaps.length ? <div className="flex flex-wrap gap-1.5">{model.gaps.map((n) => <Chip key={n.key} n={n} />)}</div> : <p className="text-[13px] text-faint">No clear weak spots yet.</p>}
        </Card>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <Card title="Top proven skills" sub="Skills a job or project of yours shows.">
          {skills.length ? <div className="flex flex-wrap gap-1.5">{skills.map((s) => <span key={s.name} className="rounded-lg border border-line px-2.5 py-1 text-[12.5px]">{s.name}{s.fresh === "current" && <span className="ml-1.5 text-[11px] text-ok">now</span>}</span>)}</div> : <p className="text-[13px] text-faint">Import your resume in Career → My details.</p>}
        </Card>
        <Card title="Next three things">
          {actions.length ? <ol className="grid gap-2">{actions.map((a, i) => <li key={a.href + i}><Link href={a.href} className="group flex items-start gap-2.5 text-[13.5px]"><span className="num mt-px text-faint">{i + 1}</span><span className="flex-1 group-hover:text-accent">{a.text}</span><ArrowRight size={14} className="mt-1 text-faint group-hover:text-accent" /></Link></li>)}</ol> : <p className="text-[13px] text-faint">You&apos;re all caught up.</p>}
        </Card>
      </div>
      <ReadinessCard model={model} coverage={plan.coverage} daysLeft={Math.max(0, daysBetween(todayISO(), plan.endDate))} />
      <div className="grid gap-5 md:grid-cols-2"><PersonaCard /><CommunityCard /></div>
      <Card title="Mistakes that keep coming back" sub="Your common mistakes, most frequent first." right={<Link href="/profile?tab=mistakes" className="text-[12.5px] text-accent hover:underline">All mistakes</Link>}><CommonMistakes mistakes={mistakes} /></Card>
    </div>
  );
}



// ---------------------------------------------------------------- Career
export function CareerTab() {
  const facts = useCareerFacts();
  const settings = useStore((s) => s.settings);
  const jobs = useApplications((s) => s.rows);
  const c = useMemo(() => careerSummary(facts), [facts]);
  const g = useMemo(() => goalsOf(facts, { targets: Object.values(jobs).filter((j) => isTargetRole(j, todayISO())).map((j) => jobTitle(j)), companies: settings.companies, startDate: settings.startDate, weeks: settings.weeks, hoursPerDay: settings.hoursPerDay, daysPerWeek: settings.daysPerWeek }), [facts, jobs, settings]);
  const [showEdit, setShowEdit] = useState(false);
  return (
    <div className="grid gap-5">
      <Card title="Career at a glance" sub="Worked out from your details. Guesses are marked; confirm or reject them.">
        {c.roles.length ? (
          <div className="grid gap-4">
            <dl className="grid grid-cols-2 gap-3 text-[13px] sm:grid-cols-4">
              <div><dt className="text-[12px] text-mute">Experience</dt><dd className="num font-semibold">{c.years} years</dd></div>
              <div><dt className="text-[12px] text-mute">Level</dt><dd className="flex items-center gap-1.5 font-semibold">{c.seniority?.level ?? "—"}{c.seniority && <OriginTag o={c.seniority.origin} />}</dd></div>
              <div><dt className="text-[12px] text-mute">People led</dt><dd className="font-semibold" title={c.peopleLed?.why}>{c.peopleLed?.n ?? "—"}</dd></div>
              <div><dt className="text-[12px] text-mute">Companies</dt><dd className="num font-semibold">{c.tenure.length}</dd></div>
            </dl>
            <ol className="grid gap-0 border-l border-line pl-4">
              {c.roles.map((r, i) => (
                <li key={i} className="relative pb-3 last:pb-0">
                  <span className={cn("absolute -left-[21px] top-1.5 h-2 w-2 rounded-full", r.current ? "bg-accent" : "bg-line")} />
                  <div className="text-[13.5px] font-medium">{r.role} <span className="text-mute">at {r.org}</span></div>
                  <div className="text-[12px] text-faint">{showDate(normDate(r.start)) || "?"} – {r.current ? "now" : showDate(normDate(r.end)) || "?"} · {months(r.months)}</div>
                </li>
              ))}
            </ol>
            {c.domains.length > 0 && <Guesses label="Domains" items={c.domains.map((d) => ({ key: `career:domain.${d.name.toLowerCase().replace(/\W+/g, "-")}`, text: d.name, why: d.why }))} />}
            {c.gaps.length > 0 && <p className="text-[12.5px] text-mute">Gaps of 6+ months: {c.gaps.map((x) => `${x.from} to ${x.to} (${months(x.months)})`).join(", ")}. Worth a one-line answer ready for interviews.</p>}
          </div>
        ) : <p className="text-[13px] text-faint">No jobs yet. Add them below or import a resume.</p>}
      </Card>

      <Card title="Goals and job preferences" sub={<>Target roles are jobs in Career → Applications with an interview lined up. Also your company focus, apply facts and your plan. <Lock size={11} className="inline" /> = private: never in AI prompts, the portfolio or anything shared.</>}>
        <dl className="grid gap-2.5 text-[13px] sm:grid-cols-2">
          <Pref k="Target roles" v={g.targets.join(", ")} href="/career/applications" />
          <Pref k="Company focus" v={g.companies.length ? `${g.companies.length} compan${g.companies.length === 1 ? "y" : "ies"}` : "Every company"} href="/settings#companies" />
          <Pref k="Plan finishes" v={g.planEnd ? `${new Date(g.planEnd).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })} · ${g.hoursPerWeek} h a week` : ""} href="/roadmap" />
          <Pref k="Locations" v={[g.locations, g.relocate && `relocate: ${g.relocate}`].filter(Boolean).join(" · ")} href="/career" />
          <Pref k="Notice period" v={g.notice} href="/career" locked />
          <Pref k="Expected salary" v={g.expectedCtc} href="/career" locked />
          <Pref k="Work authorisation" v={g.workAuth} href="/career" locked />
        </dl>
      </Card>

      <section className="grid gap-3">
        <div className="flex items-center justify-between"><h2 className="display text-[17px] font-semibold">Your details</h2><button onClick={() => setShowEdit(!showEdit)} className="text-[13px] text-accent hover:underline">{showEdit ? "Hide" : "Show and edit"}</button></div>
        <p className="text-[12.5px] text-mute">The same details as Career → My details: edit them here or there.</p>
        {showEdit && <><Details /><CareerDrawer /></>}
      </section>
    </div>
  );
}

function Pref({ k, v, href, locked }: { k: string; v: string; href: string; locked?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3 rounded-lg border border-line px-3 py-2">
      <dt className="flex items-center gap-1.5 text-mute">{locked && <Lock size={11} />}{k}</dt>
      <dd className="min-w-0 truncate text-right">{v || <Link href={href} className="text-faint hover:text-accent">add</Link>}</dd>
    </div>
  );
}

function Guesses({ label, items }: { label: string; items: { key: string; text: string; why: string }[] }) {
  const marks = useMarksRows();
  return (
    <div>
      <div className="mb-1.5 text-[12px] text-mute">{label} <OriginTag o="guessed" /></div>
      <div className="flex flex-wrap gap-1.5">
        {items.filter((x) => !marks[x.key]?.rejected).map((x) => {
          const ok = marks[x.key]?.confirmed;
          return (
            <span key={x.key} title={x.why} className={cn("inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[12.5px]", ok ? "border-line" : "border-dashed border-faint italic text-mute")}>
              {x.text}
              {!ok && <><button aria-label={`Confirm ${x.text}`} onClick={() => confirmGuess(x.key, true)} className="text-faint hover:text-ok"><Check size={12} /></button><button aria-label={`${x.text} is not true`} onClick={() => confirmGuess(x.key, false)} className="text-faint hover:text-bad"><X size={12} /></button></>}
            </span>
          );
        })}
      </div>
    </div>
  );
}
const useMarksRows = () => useMarks((s) => s.rows);

// ---------------------------------------------------------------- Skills
const FRESH: Record<NonNullable<FactSkill["fresh"]>, string> = { current: "in your current role", recent: "within 3 years", old: "over 3 years ago" };

export function SkillsTab({ model }: { model: ProfileModel }) {
  const facts = useCareerFacts();
  const rows = useMemo(() => skillRows(facts).map((r) => ({ ...r, practised: practisedFor(r.name, model) })), [facts, model]);
  return (
    <Card title="Skills, four ways" sub="Claimed: you list it. Proven: a job or project shows it. Practised: your answers on Ascent. Fresh: when you last used it at work.">
      {rows.length ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-[13px]">
            <thead><tr className="text-left text-[11.5px] uppercase tracking-wider text-faint"><th className="py-2 pr-3 font-semibold">Skill</th><th className="px-2 font-semibold">Claimed</th><th className="px-2 font-semibold">Proven</th><th className="px-2 font-semibold">Practised</th><th className="px-2 font-semibold">Last used</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.name} className="border-t border-line align-top">
                  <td className="py-2 pr-3 font-medium">{r.name}{r.level && <span className="ml-1.5 text-[11.5px] text-faint">{r.level}</span>}</td>
                  <td className="px-2 py-2">{r.claimed ? <Check size={14} className="text-ok" /> : <span className="text-faint">—</span>}</td>
                  <td className="px-2 py-2" title={r.proven.join("\n")}>{r.proven.length ? <span className="text-mute">{r.proven[0]}{r.proven.length > 1 && <span className="text-faint"> +{r.proven.length - 1}</span>}</span> : <span className="inline-flex items-center gap-1 text-warn"><CircleDashed size={12} />not shown</span>}</td>
                  <td className="px-2 py-2">{r.practised ? <span className="inline-flex flex-col"><LabelChip est={model.skill(r.practised.key)} /><span className="text-[11.5px] text-faint">{r.practised.label}</span></span> : <span className="text-faint">—</span>}</td>
                  <td className="px-2 py-2 text-mute">{r.fresh ? FRESH[r.fresh] : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <p className="text-[13px] text-faint">No skills yet. Import a resume, LinkedIn or GitHub in Career → My details.</p>}
    </Card>
  );
}

/** A claimed skill's learning evidence: the Ascent page whose title names it, if it has evidence. */
function practisedFor(name: string, model: ProfileModel): { key: string; label: string } | null {
  const n = name.toLowerCase().trim();
  if (n.length < 2) return null;
  const re = new RegExp(`(^|[^a-z0-9+#])${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[^a-z0-9+#])`, "i");
  for (const t of topicById.values()) {
    if (!re.test(t.title)) continue;
    const key = skillKeyForTopic(t.id);
    if (key && model.skill(key).n > 0) return { key, label: t.title };
  }
  return null;
}

// ---------------------------------------------------------------- Learning
export function LearningTab({ model }: { model: ProfileModel }) {
  const [area, setArea] = useState<string>("all");
  const nodes = model.chapters.filter((n) => n.depth === 2 && (area === "all" || n.area === area)).sort((a, b) => b.est.n - a.est.n);
  const iv = model.chapters.filter((n) => n.area === "interview" && n.depth === 2);
  const pagesOf = (key: string) => model.pages.filter((p) => p.key.startsWith(key + "."));
  return (
    <div className="grid gap-5">
      <Card title="What you've studied" sub="Pages marked done in each area, and time spent on them.">
        <div className="grid gap-3">
          {model.studied.filter((s) => s.total).map((s) => (
            <details key={s.area} className="group">
              <summary className="flex cursor-pointer list-none items-center gap-3 text-[13px]">
                <span className="w-44 shrink-0 font-medium">{s.name}</span>
                <div className="flex-1"><Bar value={s.total ? s.done / s.total : 0} /></div>
                <span className="num w-28 shrink-0 text-right text-mute">{s.done}/{s.total} · {Math.round(s.minutes / 60)} h</span>
              </summary>
              <ul className="mt-2 grid gap-1 pl-4 sm:grid-cols-2">
                {s.chapters.map((ch) => <li key={ch.id} className="flex items-center justify-between gap-2 text-[12.5px]"><Link href={`/learn/${ch.id}`} className="truncate text-mute hover:text-text">{ch.title}</Link><span className={cn("num shrink-0", ch.done === ch.total ? "text-ok" : "text-faint")}>{ch.done}/{ch.total}</span></li>)}
              </ul>
            </details>
          ))}
        </div>
      </Card>

      <BehaviourCards model={model} />

      <Card title="Strength by chapter" sub="From quick-play answers, reviews, quizzes, AI-graded attempts and mock interviews. Open a row to see why, practise, or correct it."
        right={<select aria-label="Area" value={area} onChange={(e) => setArea(e.target.value)} className="rounded-lg border border-line bg-panel2 px-2 py-1 text-[12.5px]"><option value="all">All areas</option>{model.studied.map((s) => <option key={s.area} value={s.area}>{s.name}</option>)}</select>}>
        {nodes.length ? (
          <ul className="grid gap-1.5">
            {nodes.map((n) => (
              <div key={n.key}>
                <SkillRow n={n} ev={model.evidenceFor(n.key)} marks={model.marks} />
                {pagesOf(n.key).length > 1 && <ul className="ml-5 mt-1 grid gap-1 border-l border-line pl-3">{pagesOf(n.key).map((p) => <SkillRow key={p.key} n={p} ev={model.evidenceFor(p.key)} marks={model.marks} />)}</ul>}
              </div>
            ))}
          </ul>
        ) : <p className="text-[13px] text-faint">No answers yet. Quick-play rounds, reviews and page quizzes all count.</p>}
      </Card>

      {iv.length > 0 && (
        <Card title="Mock interviews" sub="Each scorecard dimension, across your mocks.">
          <ul className="grid gap-1.5">{iv.flatMap((k) => model.chapters.filter((n) => n.key === k.key).concat(model.pages.filter((p) => p.key.startsWith(k.key + ".")))).map((n) => <SkillRow key={n.key} n={n} ev={model.evidenceFor(n.key)} marks={model.marks} />)}</ul>
        </Card>
      )}
    </div>
  );
}
