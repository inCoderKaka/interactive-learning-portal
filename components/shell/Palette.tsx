"use client";
// Search (⌘K). Only the best rows are drawn, so it opens and answers each letter at once however long the course gets.
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState, type ReactNode } from "react";
import { Command } from "cmdk";
import { AnimatePresence, motion } from "motion/react";
import { CornerDownRight, MessageSquarePlus, Palette as Paint, Search } from "lucide-react";
import { COMPANY_PROBLEMS, EXTRA_PROBLEMS, areaOf } from "@/content";
import { openFeedback } from "@/lib/feedback";
import { find, findable } from "@/lib/find-item";
import { useItems } from "@/lib/hooks";
import { useOptions } from "@/lib/looks";
import { HOME, SETTINGS, SITE } from "@/lib/sitemap";
import { useStore } from "@/lib/store";

/** every page you can jump to from search: the menu, its tabs, and the pages that live outside it */
const PAGES = [{ href: HOME.href, label: HOME.label, in: "Learn and Career" }, ...(["learn", "career"] as const).flatMap((pl) => SITE[pl].flatMap((p) => [{ href: p.href, label: p.label, in: pl === "learn" ? "Learn" : "Career" }, ...(p.tabs ?? []).filter((t) => t.href !== p.href).map((t) => ({ href: t.href, label: t.label, in: p.label }))])), { href: "/interviews", label: "Design questions in course order", in: "Mock interviews" }, { href: "/notes", label: "Notes", in: "You" }, { href: "/welcome", label: "About Ascent", in: "The introduction" }, ...Object.values(SETTINGS).flatMap((g) => [{ href: g.href, label: g.label, in: "Settings" }, ...g.sections.map((x) => ({ href: `${g.href}#${x.id}`, label: x.label, in: g.label }))])];
const FEEDBACK = "do:feedback", ROWS = 40, icon = <CornerDownRight size={15} className="text-mute" />, mail = <MessageSquarePlus size={15} className="text-mute" />;
const dot = (c: string) => <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: c }} />, NONE = { rows: [] as Row[], total: 0, best: 0 };
interface Row { href: string; label: string; end?: string; icon: ReactNode; small?: boolean }

export function Palette({ open, setOpen }: { open: boolean; setOpen: (b: boolean) => void }) {
  return <AnimatePresence>{open && <Box close={() => setOpen(false)} />}</AnimatePresence>;
}

function Box({ close }: { close: () => void }) {
  const items = useItems(), router = useRouter(), blind = useStore((s) => s.settings.blind), admin = useOptions((s) => s.admin);
  const [q, setQ] = useState(""), list = useRef<HTMLDivElement>(null);
  const pages = useMemo(() => [
    ...PAGES.map((n) => findable<Row>({ href: n.href, label: n.label, end: n.in, icon }, n.label, `page ${n.in}`)),
    findable<Row>({ href: FEEDBACK, label: "Send feedback", icon: mail }, "Send feedback", "report a bug problem idea suggestion"),
    findable<Row>({ href: "/feedback", label: "Feedback reports", icon: mail }, "Feedback reports", "page my"),
    ...(admin ? [findable<Row>({ href: "/admin", label: "Admin settings", end: "Admin", icon: <Paint size={15} className="text-mute" /> }, "Admin settings", "page what others can choose looks designs palettes buttons")] : []),
  ], [admin]);
  const course = useMemo(() => items.map((it) => findable<Row>({ href: it.href, label: it.title, end: it.kind, small: true, icon: dot(areaOf(it.area).color) }, it.title, `${it.id.replace("p-", "lc ")} ${blind ? "" : it.topic}`)), [items, blind]);
  // the problems outside your plan: listed only once you type
  const more = useMemo(() => { const have = new Set(items.map((i) => i.id)); return [...EXTRA_PROBLEMS, ...COMPANY_PROBLEMS].filter((p) => !have.has(p.id)).map((p) => findable<Row>({ href: `/problem/${p.id}`, label: p.title, end: "problem", small: true, icon: dot(areaOf("dsa").color) }, p.title, `${p.lc ? `lc ${p.lc}` : ""} ${blind ? "" : p.topic}`)); }, [items, blind]);
  const a = useMemo(() => find(pages, q, pages.length), [pages, q]), b = useMemo(() => find(course, q, ROWS), [course, q]), c = useMemo(() => (q.trim() ? find(more, q, 20) : NONE), [more, q]);
  // the closest match first, and on a tie the order they are written in
  const groups = [{ name: "Pages", ...a }, { name: "Curriculum", ...b }, { name: "More problems", ...c }].filter((g) => g.rows.length).sort((x, y) => Math.round(y.best) - Math.round(x.best)), total = b.total + c.total, shown = b.rows.length + c.rows.length;
  const go = (href: string) => { close(); if (href === FEEDBACK) openFeedback(); else router.push(href); };
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.14 }} className="scrim fixed inset-0 z-[90] p-4 pt-[12vh]" onClick={close}>
      <motion.div initial={{ y: -12, scale: 0.98 }} animate={{ y: 0, scale: 1 }} exit={{ y: -12, scale: 0.98 }} transition={{ duration: 0.16, ease: [0.2, 0.8, 0.2, 1] }} onClick={(e) => e.stopPropagation()} className="pop mx-auto max-w-xl overflow-hidden">
        <Command label="Search everything" loop shouldFilter={false}>
          <div className="flex items-center gap-3 border-b border-line px-4">
            <Search size={16} className="text-mute" />
            {/* each new letter starts the list from the top again */}
            <Command.Input autoFocus value={q} onValueChange={(v) => { setQ(v); list.current?.scrollTo(0, 0); }} placeholder="Jump to a topic, problem or page…" className="h-12 w-full bg-transparent text-[15px] outline-none placeholder:text-faint" />
            <kbd className="text-[11px]">esc</kbd>
          </div>
          <Command.List ref={list} className="max-h-[50vh] overflow-y-auto p-2">
            {!groups.length && <div className="px-3 py-8 text-center text-sm text-mute">Nothing matches. Try a LeetCode number or a pattern name.</div>}
            {/* keyed by its place too: when the closest match changes group, the rows are listed again in the new order */}
            {groups.map((g, i) => (
              <Command.Group key={`${i}${g.name}`} heading={g.name} className="text-[13px] text-faint [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-2">
                {g.rows.map((r) => (
                  <Command.Item key={r.href} value={r.href} onSelect={() => go(r.href)} className="flex cursor-pointer items-center gap-3 px-3 py-2 text-sm normal-case tracking-normal text-text">
                    {r.icon}<span className="truncate">{r.label}</span>{r.end && <span className={r.small ? "ml-auto shrink-0 text-[11px] text-faint" : "ml-auto shrink-0 text-[13px] text-faint"}>{r.end}</span>}
                  </Command.Item>
                ))}
              </Command.Group>
            ))}
            {total > shown && <p className="px-3 pb-2 pt-3 text-[12.5px] text-faint">{q.trim() ? `The closest ${shown} of ${total}. Keep typing to narrow it down.` : `Type to search every lesson, problem and design question.`}</p>}
          </Command.List>
        </Command>
      </motion.div>
    </motion.div>
  );
}
