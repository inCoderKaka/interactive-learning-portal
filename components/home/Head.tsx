"use client";
// How Home and Learn's Today page open: a title, one sentence, the next thing to do and, on Home, the choice of home page.
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowRight, LayoutTemplate } from "lucide-react";
import { REVIEW_SESSION } from "@/lib/hooks";
import { useDefault, useOffered } from "@/lib/looks";
import { CATALOGUE } from "@/lib/looks/catalogue";
import { useStore } from "@/lib/store";
import { PageHead, btnClass, cn, fmtMin } from "@/components/ui";
import type { HomeData } from "./useHome";

/** the home page this person gets: their own pick, or the one set on the admin page */
export function useHomePage() { const own = useStore((x) => x.settings.ui?.home), first = useDefault("home-page"); return CATALOGUE["home-page"].some((c) => c.id === own) ? own! : first; }

/** a home page in outline: what is at the top of it, and what follows */
export function HomePicture({ id }: { id: string }) {
  const r = (x: number, y: number, w: number, h: number, c = "var(--color-line2)", rx = 2) => <rect key={`${x}-${y}`} x={x} y={y} width={w} height={h} rx={rx} fill={c} />, a = "var(--color-accent)", l = "var(--color-line2)", body = {
    pickup: [r(8, 8, 34, 5), r(8, 16, 14, 5, a), r(8, 27, 64, 9), r(8, 39, 34, 15), r(45, 39, 27, 15)],
    climb: [r(8, 8, 26, 5), <path key="p" d="M8 40L18 36L26 37L36 27L46 24V40Z" fill={a} opacity=".35" />, <path key="l" d="M8 40L18 36L26 37L36 27L46 24" stroke={a} strokeWidth="2" fill="none" />, <path key="d" d="M49 22L72 12" stroke={l} strokeWidth="2" strokeDasharray="1 4" strokeLinecap="round" />, r(8, 44, 64, 10)],
    places: [r(8, 8, 22, 4), ...[17, 26, 35, 44].flatMap((y) => [r(8, y, 20 + (y % 7), 5, y === 17 ? a : l), r(43, y, 16 + (y % 9), 5)])],
    daily: [r(8, 8, 30, 5), r(8, 18, 36, 36), r(12, 23, 24, 3, a), r(12, 31, 28, 4, "var(--color-panel)"), r(12, 38, 28, 4, "var(--color-panel)"), r(12, 45, 28, 4, "var(--color-panel)"), r(47, 18, 25, 10), r(47, 31, 25, 10), r(47, 44, 25, 10)],
  }[id];
  return <svg viewBox="0 0 80 58" className="block w-full rounded-[11px] border border-line" style={{ background: "var(--color-panel2)" }} aria-hidden>{body}</svg>;
}
export function HomeChoices({ className }: { className?: string }) {
  const ui = useStore((x) => x.settings.ui), set = useStore((x) => x.setSettings), at = useHomePage(), l = useOffered("home-page", at); if (l.length < 2) return null;
  return (
    <div role="group" aria-label="Home page" className={className}>
      <div className="grid grid-cols-2 gap-2">{l.map((o) => <button key={o.id} aria-pressed={at === o.id} onClick={() => set({ ui: { ...ui, home: o.id } })} className={cn("tile p-1.5 pb-2 text-left", at === o.id ? "is-on" : "")}><HomePicture id={o.id} /><span className="mt-1.5 block px-1 text-[14.5px] font-medium leading-[19px]">{o.name}</span><span className="mt-0.5 block px-1 text-[13.5px] leading-[18px] text-mute">{o.hint}</span></button>)}</div>
    </div>
  );
}
/** the choice, on the page it changes. Gone when there is nothing to choose between */
function Change() {
  const at = useHomePage(), many = useOffered("home-page", at).length > 1, [open, setOpen] = useState(false), box = useRef<HTMLDivElement>(null), btn = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (!open) return; const out = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); }, esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); btn.current?.focus(); } }; addEventListener("pointerdown", out); addEventListener("keydown", esc); return () => { removeEventListener("pointerdown", out); removeEventListener("keydown", esc); }; }, [open]);
  if (!many) return null;
  return (
    <div ref={box} className="pointer-events-auto relative z-30">
      <button ref={btn} onClick={() => setOpen(!open)} aria-expanded={open} className={btnClass("ghost")}><LayoutTemplate size={17} />Change this page</button>
      {open && <div role="dialog" aria-label="Change this page" className="pop animate-rise absolute left-0 top-full mt-2 max-h-[62vh] w-[min(400px,calc(100vw-32px))] overflow-y-auto p-3 max-sm:fixed max-sm:inset-x-4 max-sm:bottom-[120px] max-sm:left-4 max-sm:top-auto max-sm:w-auto"><HomeChoices /></div>}
    </div>
  );
}

/** today's leaf of a tear-off calendar, for the Paper desk look (hidden in the others) */
function TearOff() { const d = new Date(), t = (o: Intl.DateTimeFormatOptions) => d.toLocaleDateString("en-GB", o); return <div className="tearoff" aria-hidden><small>{t({ month: "long" })}</small><b>{d.getDate()}</b><small>{t({ weekday: "long" })}</small></div>; }

/** what to do next, in a sentence */
export function nextLine(h: HomeData): ReactNode {
  const { next, stops, day, away, finishedToday } = h;
  if (!stops.length) return day?.rest ? "It’s a rest day. Your reviews are here if you feel like it." : "Nothing is planned for today. Pick anything you like.";
  if (!next) return "That’s today’s trail done. Anything from here is extra.";
  return <>{away >= 3 ? `It’s been ${away} days, and the plan has moved everything along for you. Next: ` : finishedToday || h.log.min ? "Next up: " : "First today: "}<b className="font-semibold">{next.title}</b>, {next.item.est < 60 ? `${next.item.est} minutes` : fmtMin(next.item.est)}.</>;
}
/** how the day stands in both places, in a sentence */
export function dayLine(h: HomeData): string {
  const { stops, day, finishedToday, career: c, hunt } = h, n = stops.length - finishedToday, learn = !stops.length ? (day?.rest ? "It’s a rest day from learning" : "Nothing to learn is planned today") : n ? `${n} stop${n === 1 ? "" : "s"} to learn today` : "Today’s learning is done", things = `${c.length} thing${c.length === 1 ? "" : "s"}`;
  return `${learn}${c.length ? `, and ${things} waiting in your job hunt` : hunt.sent || hunt.saved ? ", and nothing is waiting in your job hunt" : ""}.`;
}
/** today: Learn's own page, with the reviews beside the next stop and no choice of page */
export function Head({ h, title, sub, tall, today }: { h: HomeData; title: ReactNode; sub?: ReactNode; tall: number; today?: boolean }) {
  const { next, due } = h, n = Math.min(REVIEW_SESSION, due);
  return (
    <PageHead tall={tall} title={title} sub={sub ?? (today ? nextLine(h) : dayLine(h))} right={<>{next && <Link href={next.href} className={btnClass("primary")}>{h.finishedToday || h.log.min ? "Carry on" : "Start"}{!today && " learning"}<ArrowRight size={16} /></Link>}{today && n > 0 && <Link href="/review" className={btnClass()}>Review {n} card{n === 1 ? "" : "s"}</Link>}{!today && <Change />}</>}>
      <TearOff />
    </PageHead>
  );
}
export const Hello = ({ h }: { h: HomeData }) => <>{h.hello}{h.first && <>,<br />{h.first}</>}</>;
