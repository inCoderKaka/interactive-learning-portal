"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import confetti from "canvas-confetti";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { Flame, House, Palette as Paint, Search, Sparkles } from "lucide-react";
import { useStore } from "@/lib/store";
import { BookingBanner } from "@/components/interview/BookingBanner";
import { streakOf } from "@/lib/gamify";
import { useSolvedRepair, useTrailLog } from "@/lib/hooks";
import { Breather, FocusChip } from "./Focus";
import { FeedbackButton } from "./feedback/FeedbackSheet";
import { HOME, SETTINGS, SITE, navOf, tabOf, type Place } from "@/lib/sitemap";
import { Stage } from "./landscape/Stage";
import { ICON, Pane, PlaceSwitch } from "./shell/Pane";
import { Later } from "./shell/Later";
import { useMenu } from "@/lib/career/menu";
import { usePlace } from "@/lib/landscape/here";
import { LightMenu } from "./shell/Light";
import { ControlsHost } from "./controls/Host";
import { useLook } from "@/lib/look";
import { goIn, readVisit, useVisit } from "@/lib/visit";
import { useLoadOptions } from "@/lib/looks";
import { cn } from "./ui";

function Celebration() {
  const c = useStore((s) => s.celebrate);
  const [show, setShow] = useState<typeof c>(null);
  useEffect(() => {
    if (!c) return;
    setShow(c);
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      confetti({ particleCount: 70, spread: 75, startVelocity: 38, origin: { y: 0.85 }, colors: ["#c8f547", "#4fd1c5", "#7aa7ff", "#ffb454", "#ff8fb3"], disableForReducedMotion: true });
    const t = setTimeout(() => setShow(null), 3200);
    return () => clearTimeout(t);
  }, [c]);
  return (
    <AnimatePresence>
      {show && (
        <motion.div key={show.key} initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }} role="status"
          className="pop is-on fixed bottom-[134px] left-1/2 z-[80] flex -translate-x-1/2 items-center gap-3 px-4 py-3 lg:bottom-8">
          <Sparkles size={18} className="text-accent" />
          <div className="text-sm"><span className="font-semibold text-accent">+{show.xp} XP</span><span className="ml-2 text-mute">{show.title}</span></div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** the tabs of the menu page you're on */
function PageTabs({ path }: { path: string }) {
  const nav = navOf(path), tabs = nav?.page.tabs, on = nav && tabOf(nav.page, path); if (!tabs) return null;
  return <nav aria-label={nav!.page.label} className="seg bare pointer-events-auto flex min-w-0 gap-0.5 overflow-x-auto [scrollbar-width:none]">{tabs.map((t) => <Link key={t.href} href={t.href} aria-current={on === t ? "page" : undefined} className="whitespace-nowrap px-3 py-2 text-[14.5px] font-medium">{t.label}</Link>)}</nav>;
}

/** the pages of the place you are in, at the bottom of a phone */
function PhoneNav({ path, place }: { path: string; place: Place }) {
  const { at, applied, landed } = useMenu(), on = at ?? navOf(path)?.page.href;
  return <nav aria-label="Pages" className="mt-1.5 flex">{SITE[place].map((n) => { const I = ICON[n.icon], sent = n.href === "/career/applications", is = on === n.href; return (
    <Link key={n.href} href={n.href} aria-label={sent && applied ? `${n.label}, ${applied} sent` : n.label} aria-current={is ? "page" : undefined} className={cn("grid min-w-0 flex-auto justify-items-center gap-0.5 py-1 text-[clamp(10.5px,2.95vw,12.5px)] font-medium leading-4 tracking-[-.01em]", is ? "text-accent" : "text-mute")}>
      <i data-fly={sent ? "applications" : undefined} className="relative"><I key={sent ? landed : 0} size={20} strokeWidth={1.9} className={sent && landed ? "so-land" : undefined} />{sent && applied > 0 && <b className="num absolute -top-1.5 left-3 min-w-[17px] rounded-full bg-fill px-1 text-center text-[10.5px] not-italic leading-[17px] text-onfill">{applied}</b>}</i>{n.short ?? n.label}
    </Link>); })}</nav>;
}

/** keeps the record of what was left over from each day, and of what is solved; renders nothing */
function TrailLog() { useTrailLog(); useSolvedRepair(); return null; }

export default function Shell({ children }: { children: React.ReactNode }) {
  const perWeek = useStore((s) => s.settings.daysPerWeek);
  const path = usePathname(), init = useStore((s) => s.init), ready = useStore((s) => s.ready), syncError = useStore((s) => s.syncError), activity = useStore((s) => s.activity);
  const [palette, setPalette] = useState(false), [light, setLight] = useState(false), streak = useMemo(() => streakOf(activity, undefined, perWeek), [activity, perWeek]), place = usePlace(path);
  useLoadOptions();
  useLook(/^\/[pu]\//.test(path));
  useEffect(() => init(), [init]);
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setPalette((p) => !p); }
      if (e.key === "Escape") setPalette(false);
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);
  const reduced = useStore((s) => s.settings.visuals?.motion === "reduced");
  const visit = useVisit((s) => s.visit), alone = path.startsWith("/p/") || path.startsWith("/u/") || path.startsWith("/preview/"), front = path === "/welcome" || path === "/login";
  useEffect(() => { readVisit(); }, []);
  // opening any page of the app counts as going in, so Home is one click away
  useEffect(() => { if (path !== "/" && !front && !alone) goIn(); }, [path, front, alone]);
  if (alone) return <>{children}</>;
  // Stage is the first child here and below, so the mountain stays put when a visitor goes in: only the camera moves
  if (front) return <MotionConfig reducedMotion={reduced ? "always" : "user"}><Stage />{children}<ControlsHost /></MotionConfig>;
  if (path === "/" && visit !== "in") return <MotionConfig reducedMotion={reduced ? "always" : "user"}><Stage /><div className="visit-new">{children}</div><div className="visit-in grid min-h-dvh place-items-center text-sm text-mute animate-pulse-soft">Loading your trail…</div><ControlsHost /></MotionConfig>;
  const wide = /^\/career\/portfolio\/./.test(path), tabs = !!navOf(path)?.page.tabs;
  return (
    <MotionConfig reducedMotion={reduced ? "always" : "user"}>
      <Stage />
      <Pane />
      <div className="frame relative flex min-h-dvh flex-col">
        <div className="pointer-events-none sticky top-0 z-40 flex items-start gap-3 px-3 pt-3 sm:px-5 sm:pt-4">
          {tabs && <div className="glass pointer-events-auto hidden min-w-0 rounded-[18px] p-1 md:block"><PageTabs path={path} /></div>}
          <div className="glass pointer-events-auto ml-auto flex shrink-0 items-center gap-0.5 rounded-[18px] p-1">
            <button onClick={() => setPalette(true)} title="Search everything (⌘K)" className="flex h-[38px] items-center gap-2 rounded-xl px-3 text-[14.5px] font-medium hover:bg-text/8"><Search size={17} /><span className="hidden xl:inline">Search</span></button>
            <FeedbackButton />
            <div title={`Study streak: ${streak.cur} day${streak.cur === 1 ? "" : "s"} in a row with at least 10 minutes or one finished item. One missed day a week doesn’t end it. Best: ${streak.best}.`} className={cn("num hidden h-[38px] items-center gap-1.5 rounded-xl px-2.5 text-[14.5px] font-semibold sm:flex", streak.doneToday ? "text-accent" : "text-mute")}><Flame size={17} />{streak.cur}</div>
            <FocusChip />
            <button onClick={() => setLight((x) => !x)} aria-expanded={light} aria-label="Look and settings" className="icon-b lg:!hidden"><Paint size={18} /></button>
          </div>
          <LightMenu open={light} onClose={() => setLight(false)} className="pointer-events-auto right-3 top-[70px] !origin-top lg:hidden"><div className="mt-3 grid border-t border-line pt-2 text-[15px]">{[SETTINGS[place], SETTINGS.common].map((x) => <Link key={x.href} href={x.href} onClick={() => setLight(false)} className="rounded-lg px-1 py-2 font-medium">{x.label}</Link>)}</div></LightMenu>
        </div>
        {syncError && (
          <div role="alert" className="card mx-4 mt-3 border-bad/40 px-4 py-2 text-[14px] text-bad sm:mx-6">
            Can&apos;t reach your account right now ({syncError}). Your progress is safe on this device and is sent as soon as the connection is back.
            <button className="ml-3 underline" onClick={() => useStore.setState({ syncError: null })}>Dismiss</button>
          </div>
        )}
        {ready && <TrailLog />}
        {ready && <BookingBanner />}
        {tabs && <div data-sky className="px-3 pt-3 md:hidden"><div className="glass rounded-[18px] p-1"><PageTabs path={path} /></div></div>}
        <main className={cn("relative w-full flex-1 px-4 pb-40 pt-8 sm:px-6 lg:pb-20", !wide && "max-w-[1290px]")}>
          {ready ? children : <div className="grid h-[60vh] place-items-center text-sm text-mute animate-pulse-soft">Loading your trail…</div>}
        </main>
      </div>

      <div className="glass fixed inset-x-2.5 bottom-2.5 z-40 rounded-[26px] px-2.5 py-2 lg:hidden">
        <div className="flex items-center gap-2"><Link href={HOME.href} aria-label={HOME.label} aria-current={path === HOME.href ? "page" : undefined} className="grid h-[42px] w-[46px] flex-none place-items-center rounded-2xl text-mute aria-[current]:bg-text/10 aria-[current]:text-accent"><House size={20} /></Link><div className="min-w-0 flex-1"><PlaceSwitch place={place} path={path} /></div></div>
        {path !== HOME.href && <PhoneNav path={path} place={place} />}
      </div>

      <Celebration />
      {ready && <Later palette={palette} setPalette={setPalette} />}
      <Breather />
      <ControlsHost />
    </MotionConfig>
  );
}
