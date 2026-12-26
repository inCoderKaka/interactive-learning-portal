"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Command } from "cmdk";
import confetti from "canvas-confetti";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { Flame, House, MessageSquarePlus, NotebookPen, Palette as Paint, Search, Sparkles, CornerDownRight } from "lucide-react";
import { useStore } from "@/lib/store";
import { BookingBanner } from "@/components/interview/BookingBanner";
import { streakOf } from "@/lib/gamify";
import { useItems, useSolvedRepair, useTrailLog } from "@/lib/hooks";
import { areaOf } from "@/content";
import { Breather, FocusChip } from "./Focus";
import { ReaderRoot } from "./reader/Reader";
import { LevelUp } from "./Juice";
import { StickyLayer } from "./notes/StickyLayer";
import { SelectionMenu } from "./select/SelectionMenu";
import { ChatPanel } from "./chat/ChatPanel";
import { ImportPill } from "./notes/ImportPill";
import { FeedbackButton, FeedbackOutbox, FeedbackSheet } from "./feedback/FeedbackSheet";
import { UsageTracker } from "./profile/UsageTracker";
import { openFeedback } from "@/lib/feedback";
import { HOME, SETTINGS, SITE, navOf, tabOf } from "@/lib/sitemap";
import { Stage } from "./landscape/Stage";
import { Pane, PlaceSwitch } from "./shell/Pane";
import { usePlace } from "@/lib/landscape/here";
import { LightMenu } from "./shell/Light";
import { ControlsHost } from "./controls/Host";
import { useLook } from "@/lib/look";
import { goIn, readVisit, useVisit } from "@/lib/visit";
import { useLoadOptions, useOptions } from "@/lib/looks";
import { cn } from "./ui";

/** every page you can jump to from search: the menu, its tabs, and the pages that live outside it */
const PAGES = [{ href: HOME.href, label: HOME.label, in: "Learn and Career" }, ...(["learn", "career"] as const).flatMap((pl) => SITE[pl].flatMap((p) => [{ href: p.href, label: p.label, in: pl === "learn" ? "Learn" : "Career" }, ...(p.tabs ?? []).filter((t) => t.href !== p.href).map((t) => ({ href: t.href, label: t.label, in: p.label }))])), { href: "/interviews", label: "Design questions in course order", in: "Mock interviews" }, { href: "/notes", label: "Notes", in: "You" }, { href: "/welcome", label: "About Ascent", in: "The introduction" }, ...Object.values(SETTINGS).flatMap((g) => [{ href: g.href, label: g.label, in: "Settings" }, ...g.sections.map((x) => ({ href: `${g.href}#${x.id}`, label: x.label, in: g.label }))])];

function Palette({ open, setOpen }: { open: boolean; setOpen: (b: boolean) => void }) {
  const items = useItems();
  const router = useRouter();
  const blind = useStore((s) => s.settings.blind), admin = useOptions((s) => s.admin);
  const go = (href: string) => { setOpen(false); router.push(href); };
  // the best match is first, so each new letter starts the list from the top again
  const list = useRef<HTMLDivElement>(null), top = () => setTimeout(() => list.current?.scrollTo(0, 0), 30);
  return (
    <AnimatePresence>
      {open && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="scrim fixed inset-0 z-[90] p-4 pt-[12vh]" onClick={() => setOpen(false)}>
          <motion.div initial={{ y: -12, scale: 0.98 }} animate={{ y: 0, scale: 1 }} exit={{ y: -12, scale: 0.98 }} onClick={(e) => e.stopPropagation()} className="pop mx-auto max-w-xl overflow-hidden">
            <Command label="Search everything" loop>
              <div className="flex items-center gap-3 border-b border-line px-4">
                <Search size={16} className="text-mute" />
                <Command.Input autoFocus onValueChange={top} placeholder="Jump to a topic, problem or page…" className="h-12 w-full bg-transparent text-[15px] outline-none placeholder:text-faint" />
                <kbd className="text-[11px]">esc</kbd>
              </div>
              <Command.List ref={list} className="max-h-[50vh] overflow-y-auto p-2">
                <Command.Empty className="px-3 py-8 text-center text-sm text-mute">Nothing matches. Try a LeetCode number or a pattern name.</Command.Empty>
                <Command.Group heading="Pages" className="text-[13px] text-faint [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-2">
                  {PAGES.map((n) => (
                    <Command.Item key={n.href} value={`page ${n.label} ${n.in}`} onSelect={() => go(n.href)} className="flex cursor-pointer items-center gap-3 px-3 py-2 text-sm normal-case tracking-normal text-text">
                      <CornerDownRight size={15} className="text-mute" />{n.label}<span className="ml-auto text-[13px] text-faint">{n.in}</span>
                    </Command.Item>
                  ))}
                  <Command.Item value="send feedback report a bug problem idea suggestion" onSelect={() => { setOpen(false); openFeedback(); }} className="flex cursor-pointer items-center gap-3 px-3 py-2 text-sm normal-case tracking-normal text-text">
                    <MessageSquarePlus size={15} className="text-mute" />Send feedback
                  </Command.Item>
                  <Command.Item value="page my feedback reports" onSelect={() => go("/feedback")} className="flex cursor-pointer items-center gap-3 px-3 py-2 text-sm normal-case tracking-normal text-text">
                    <MessageSquarePlus size={15} className="text-mute" />Feedback reports
                  </Command.Item>
                  {admin && <Command.Item value="page admin settings what others can choose looks designs palettes buttons" onSelect={() => go("/admin")} className="flex cursor-pointer items-center gap-3 px-3 py-2 text-sm normal-case tracking-normal text-text">
                    <Paint size={15} className="text-mute" />Admin settings<span className="ml-auto text-[13px] text-faint">Admin</span>
                  </Command.Item>}
                </Command.Group>
                <Command.Group heading="Curriculum" className="text-[13px] text-faint [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-2">
                  {items.map((it) => (
                    <Command.Item key={it.id} value={`${it.title} ${it.id.replace("p-", "lc ")} ${blind ? "" : it.topic}`} onSelect={() => go(it.href)} className="flex cursor-pointer items-center gap-3 px-3 py-2 text-sm normal-case tracking-normal text-text">
                      <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: areaOf(it.area).color }} />
                      <span className="truncate">{it.title}</span>
                      <span className="ml-auto shrink-0 text-[11px] text-faint">{it.kind}</span>
                    </Command.Item>
                  ))}
                </Command.Group>
              </Command.List>
            </Command>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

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
          className="pop is-on fixed bottom-20 left-1/2 z-[80] flex -translate-x-1/2 items-center gap-3 px-4 py-3 lg:bottom-8">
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
            <Link href="/notes" title="Notes" className="flex h-[38px] items-center gap-2 rounded-xl px-3 text-[14.5px] font-medium hover:bg-text/8"><NotebookPen size={17} /><span className="hidden xl:inline">Notes</span></Link>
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
        {path !== HOME.href && <nav aria-label="Pages" className="mt-1 flex">{SITE[place].map((n) => <Link key={n.href} href={n.href} aria-current={navOf(path)?.page === n ? "page" : undefined} className={cn("flex-auto py-2 text-center text-[clamp(11.5px,3.3vw,13.5px)] font-medium tracking-[-.01em]", navOf(path)?.page === n ? "text-accent" : "text-mute")}>{n.label}</Link>)}</nav>}
      </div>

      <Palette open={palette} setOpen={setPalette} />
      <Celebration />
      <LevelUp />
      {ready && <StickyLayer />}
      {ready && <SelectionMenu />}
      {ready && <ChatPanel />}
      {ready && <Suspense><ImportPill /></Suspense>}
      {ready && <FeedbackSheet />}
      {ready && <FeedbackOutbox />}
      {ready && <UsageTracker />}
      <Breather />
      <ReaderRoot />
      <ControlsHost />
    </MotionConfig>
  );
}
