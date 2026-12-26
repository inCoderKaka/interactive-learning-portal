"use client";
// What an Explain / Doubt chat sends besides the question (req4): where the passage sits (area, chapter, page, the
// headings above it), the paragraph it is in and the ones either side, which pages the learner has finished in this
// area and which come next, and their coding language. Not sent: the whole article, their notes, their name.
import { areaOf, designById, problemById, topicById } from "@/content";
import { COURSE } from "@/lib/interviews";
import { SEL_BLOCK } from "@/lib/notes/selection";
import type { Area, Progress } from "@/lib/types";

const clip = (s: string, n: number) => { const t = s.replace(/\s+/g, " ").trim(); return t.length > n ? t.slice(0, n - 1) + "…" : t; };

export interface Where { title: string; area: Area | null; chapter: string | null; article: string | null; page: string | null }

/** The page a route is about: a learn page, or the page a problem / design belongs to. */
export function whereOf(path: string): Where {
  const [, seg, id] = path.split("?")[0].split("/");
  const t = seg === "learn" ? topicById.get(id) : undefined; if (t) return { title: t.title, area: t.area, chapter: t.chapter ?? t.id, article: id, page: id }; // Today and the settings are under /learn too, and are no lesson
  if (seg === "problem") { const p = problemById.get(id); return { title: p?.title ?? id, area: "dsa", chapter: p?.topic ?? null, article: id, page: p?.sub ?? p?.topic ?? null }; }
  if (seg === "design") { const d = designById.get(id); return { title: d?.title ?? id, area: d?.area ?? null, chapter: d?.topic ?? null, article: id, page: d?.topic ?? null }; }
  return { title: path, area: null, chapter: null, article: null, page: null };
}

function headingsAbove(block: Element, main: Element): string[] {
  const out: Record<string, string> = {};
  for (const h of main.querySelectorAll("h1, h2, h3, h4")) {
    if (!(h.compareDocumentPosition(block) & Node.DOCUMENT_POSITION_FOLLOWING) && h !== block) break;
    if (h === block) break;
    const lvl = +h.tagName[1];
    out[lvl] = clip(h.textContent ?? "", 90);
    for (let k = lvl + 1; k <= 4; k++) delete out[k];
  }
  return Object.keys(out).sort().map((k) => out[k]);
}

function neighbours(block: Element, main: Element) {
  const list = [...main.querySelectorAll(SEL_BLOCK)].filter((e) => !e.closest("[data-notes-layer], [data-select-menu], [data-chat-panel], [data-read-skip]") && (e.textContent ?? "").trim());
  // outermost blocks only, so a list item and its list don't both appear
  const top = list.filter((e) => !list.some((o) => o !== e && o.contains(e)));
  const at = top.findIndex((e) => e === block || e.contains(block) || block.contains(e));
  const t = (e?: Element) => (e ? clip(e.textContent ?? "", 1200) : "");
  return { before: t(top[at - 1]), here: t(at >= 0 ? top[at] : block), after: t(top[at + 1]) };
}

/** Pages the learner finished in this area (most recent first) and the next ones in the course. */
function progressLines(area: Area | null, page: string | null, progress: Record<string, Progress>) {
  if (!area) return [];
  const inArea = COURSE.filter((id) => topicById.get(id)?.area === area);
  const done = inArea.filter((id) => progress[`t-${id}`]?.status === "done").sort((a, b) => (progress[`t-${b}`]?.updated ?? 0) - (progress[`t-${a}`]?.updated ?? 0));
  const from = page ? inArea.indexOf(page) : -1;
  const next = inArea.slice(from + 1).filter((id) => progress[`t-${id}`]?.status !== "done").slice(0, 12);
  const title = (id: string) => topicById.get(id)?.title ?? id;
  return [
    `Pages the learner has finished in ${areaOf(area).name}${done.length > 25 ? " (25 most recent)" : ""}: ${done.length ? done.slice(0, 25).map(title).join("; ") : "none yet"}.`,
    `Pages still to come, in course order: ${next.length ? next.map(title).join("; ") : "none"}.`,
  ];
}

export function buildContext(range: Range, main: Element, path: string, progress: Record<string, Progress>) {
  const w = whereOf(path);
  const node = range.commonAncestorContainer;
  const el = (node.nodeType === 3 ? node.parentElement : (node as Element)) ?? main;
  const block = el.closest(SEL_BLOCK) ?? el;
  const nb = neighbours(block, main);
  const lines = [
    w.area && `Area: ${areaOf(w.area).name}`,
    w.chapter && `Chapter: ${topicById.get(w.chapter)?.title ?? w.chapter}`,
    `Page: ${w.title}`,
    ...(() => { const h = headingsAbove(block, main); return h.length ? [`Section: ${h.join(" › ")}`] : []; })(),
    ...progressLines(w.area, w.page, progress),
    "",
    "Text around the selection:",
    nb.before && `[before] ${nb.before}`,
    `[contains the selection] ${nb.here}`,
    nb.after && `[after] ${nb.after}`,
  ].filter((x): x is string => typeof x === "string");
  return { context: lines.join("\n"), where: w };
}
