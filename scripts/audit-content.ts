/**
 * Content audit: structural checks over every topic, quiz, card, problem, design, reference and drill.
 *   npm run audit          structure only (fast, offline)
 *   npm run audit -- --net also checks every YouTube id against the oEmbed endpoint
 * Exits non-zero on any error; warnings are printed but do not fail.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { COMPANY_PROBLEMS, DESIGNS, EXTRA_PROBLEMS, PROBLEMS, SUBTOPICS, TOPICS, designById, problemById, topicById } from "@/content";
import { CO_QS } from "@/content/companies/questions";
import { GAMES } from "@/lib/games";
import { BIGO } from "@/content/games/bigo";
import { TRIVIA } from "@/content/games/trivia";
import { COMPANY_LIST, QUESTION_PAGES, EXPERIENCE_PAGES } from "@/content/companies/registry";
import { OUTLINE } from "@/content/outline";
import { DEEP } from "@/content/deep";
import { parseRevise } from "@/lib/revise-parse";
import { ALL_DESIGNS } from "../content/designs/all";
import { headOf } from "../content/designs/head";
import { buildBankCounts, buildMeta, buildTermPages } from "./deep-meta";
import { DESIGN_REFS, LC, PROBLEM_VIDEO, TOPIC_REFS } from "@/content/refs";
import { REF_HOMES } from "@/content/ref-homes";
import { AI_REFS } from "@/content/ai/refs";
import { DRILLS } from "@/content/drills";
import { checkDrill } from "@/lib/drills";
import { telling } from "@/lib/options";
import type { Drill } from "@/lib/types";
import { AI_DEEP_WIDGET_IDS, AI_WIDGET_IDS, CRAFT_WIDGET_IDS } from "@/components/viz/ai-ids";
import { HLD_WIDGET_IDS } from "@/components/viz/sd/ids";
import { LEVELS } from "@/content/levels";
import { SEE_IT } from "@/content/see-it";
import { PLACED } from "@/lib/learn/figures";
import { ALGOS } from "@/components/viz/algos";
import { LAB_IDS } from "@/components/viz/labs-ids";

const errors: string[] = [];
const warns: string[] = [];
const err = (m: string) => errors.push(m);
const warn = (m: string) => warns.push(m);
/** An authored question whose right option can be picked by its length (the pattern game's options are random page titles). */
const longest = (d: Drill, at: string) => { if ((d.kind === "pick" || d.kind === "blank") && d.answer >= 0 && telling(d)) err(`${at}: the right option is clearly the longest`); };
const YT = new Map<string, { where: string[]; title?: string }>();
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

// widget ids, read from source so the React files don't have to load here
const src = (f: string) => readFileSync(f, "utf8");
const hldBlock = /export const WIDGETS[^{]*\{([^}]*)\}/.exec(src("components/viz/Hld.tsx"))?.[1] ?? "";
const hldIds = [...hldBlock.matchAll(/"?([\w-]+)"?\s*:/g)].map((m) => m[1]);
const WIDGETS = new Set([...Object.keys(ALGOS), ...LAB_IDS, ...hldIds, ...AI_WIDGET_IDS, ...AI_DEEP_WIDGET_IDS, ...CRAFT_WIDGET_IDS, ...HLD_WIDGET_IDS]);

// ---- topics ----
const seen = new Set<string>();
for (const t of TOPICS) {
  const at = `topic ${t.id}`;
  if (seen.has(t.id)) err(`${at}: duplicate id`);
  seen.add(t.id);
  if (!t.title || !t.blurb || !t.lesson) err(`${at}: missing title, blurb or lesson`);
  if (!t.signals.length) warn(`${at}: no "reach for this when" signals`);
  if (!t.pitfalls.length) warn(`${at}: no pitfalls`);
  for (const p of t.prereq ?? []) if (!topicById.has(p)) err(`${at}: prereq "${p}" is not a topic`);
  if (t.viz && !WIDGETS.has(t.viz)) err(`${at}: viz "${t.viz}" is not a registered widget`);
  for (const m of t.lesson.matchAll(/\[\[widget:([\w-]+)\]\]/g)) if (!WIDGETS.has(m[1])) err(`${at}: lesson widget "${m[1]}" is not registered`);
  for (const m of t.lesson.matchAll(/\[\[yt:([\w-]{11})(?:\|[^\]]*)?\]\]/g)) ytUse(m[1], at);
  if (/\$\{/.test(t.lesson)) err(`${at}: lesson contains a literal \${`);
  const qs = new Set<string>();
  t.quiz.forEach((q, i) => {
    const qa = `${at} quiz ${i + 1}`;
    if (q.answer < 0 || q.answer >= q.options.length) err(`${qa}: answer index ${q.answer} out of range (no "*" option?)`);
    if (new Set(q.options.map((o) => o.trim().toLowerCase())).size !== q.options.length) err(`${qa}: duplicate options`);
    if (q.options.length < 2) err(`${qa}: fewer than two options`);
    if (q.answer >= 0 && telling(q)) err(`${qa}: the right option is clearly the longest`);
    if (!q.why) warn(`${qa}: no explanation`);
    if (qs.has(norm(q.q))) err(`${qa}: duplicate question`);
    qs.add(norm(q.q));
  });
  if (!t.quiz.length) warn(`${at}: no quiz`);
  const refs = TOPIC_REFS[t.id] ?? AI_REFS[t.id] ?? [];
  if (!refs.length) warn(`${at}: no references`);
  if (!refs.some((r) => r.yt)) warn(`${at}: no video`);
  const featured = refs.filter((r) => r.featured);
  if (featured.length > 1) err(`${at}: ${featured.length} featured refs (want one)`);
  for (const r of refs) if (r.yt) ytUse(r.yt, at, r.title);
  const urls = refs.map((r) => r.url);
  if (new Set(urls).size !== urls.length) err(`${at}: duplicate reference URL`);
  const d = DRILLS[t.id] ?? [];
  if (d.length < 3) warn(`${at}: only ${d.length} quick-play drills`);
  d.forEach((x, i) => { for (const m of checkDrill(x)) err(`${at} drill ${i + 1} (${x.kind}): ${m}`); longest(x, `${at} drill ${i + 1}`); });
}
for (const id of Object.keys(DRILLS)) if (!topicById.has(id)) err(`drills keyed by unknown topic "${id}"`);
for (const id of Object.keys(TOPIC_REFS)) if (!topicById.has(id)) err(`TOPIC_REFS keyed by unknown topic "${id}"`);
for (const id of Object.keys(AI_REFS)) if (!topicById.has(id)) err(`AI_REFS keyed by unknown topic "${id}"`);

// ---- cards: every front a standalone question, no duplicates across the deck ----
const fronts = new Map<string, string>();
let cardCount = 0;
for (const t of TOPICS) for (const [f, b] of t.cards ?? []) {
  cardCount++;
  const k = norm(f);
  if (fronts.has(k)) err(`card duplicated in ${t.id} and ${fronts.get(k)}: "${f}"`);
  fronts.set(k, t.id);
  if (!b.trim()) err(`card in ${t.id} has an empty back: "${f}"`);
  if (!/[?.:]$/.test(f.trim())) warn(`card in ${t.id} front doesn't end like a question or prompt: "${f}"`);
}

// ---- problems ----
const pids = new Set<string>();
for (const p of [...PROBLEMS, ...COMPANY_PROBLEMS]) {
  const at = `problem ${p.id}`;
  if (p.company && p.sub && !topicById.has(p.sub)) err(`${at}: page "${p.sub}" does not exist`);
  if (pids.has(p.id)) err(`${at}: duplicate id`);
  pids.add(p.id);
  if (!topicById.has(p.topic)) err(`${at}: topic "${p.topic}" does not exist`);
  if (!p.approaches.length) err(`${at}: no approaches`);
  for (const a of p.approaches) if (!a.name || !a.idea || !a.time || !a.space) err(`${at}: approach "${a.name}" is missing a field`);
  if (p.lc && !LC[p.lc] && !p.url) warn(`${at}: LeetCode ${p.lc} has no known slug (falls back to search)`);
  if (!p.hints.length) warn(`${at}: no hints`);
}
for (const [lc, [id]] of Object.entries(PROBLEM_VIDEO)) ytUse(id, `problem video lc ${lc}`);

// ---- company question banks (session 11) ----
for (const c of COMPANY_LIST) {
  if (!topicById.has(c.chapter)) err(`company ${c.id}: chapter ${c.chapter} is not a topic`);
  if (!topicById.has(c.guide)) err(`company ${c.id}: guide page ${c.guide} is not a page`);
  if (!topicById.has(c.qpage)) err(`company ${c.id}: questions page ${c.qpage} is not a page`);
  if (c.xpage && !topicById.has(c.xpage)) err(`company ${c.id}: experiences page ${c.xpage} is not a page`);
}
for (const [co, bank] of Object.entries(CO_QS)) {
  if (!COMPANY_LIST.some((c) => c.id === co)) err(`company bank "${co}" has no registry entry`);
  for (const q of [...(bank.hld ?? []), ...(bank.lld ?? []), ...(bank.ai ?? []), ...(bank.code ?? [])]) {
    const ok = q.ref.startsWith("lc") ? /^lc\d+$/.test(q.ref) : q.ref.startsWith("d-") ? designById.has(q.ref) : problemById.has(q.ref);
    if (!ok) err(`company ${co}: reference ${q.ref} does not resolve`);
    if (!q.src.length || q.src.some((u) => !/^https:\/\//.test(u))) err(`company ${co}: ${q.ref} needs https sources`);
  }
}
for (const d of DESIGNS.filter((x) => x.extra)) if (!Object.values(CO_QS).some((b) => [b.hld, b.lld, b.ai].some((l) => l?.some((q) => q.ref === d.id)))) warn(`${d.id}: company question that no company lists`);
void QUESTION_PAGES; void EXPERIENCE_PAGES;

// ---- arcade games (session 11) ----
for (const g of GAMES) {
  const es = g.build({ areas: new Set(["dsa", "hld", "lld", "ai", "craft"]), covered: null }, null);
  if (es.length < 5) err(`game ${g.id}: only ${es.length} questions`);
  es.forEach((e, i) => { if (!topicById.has(e.topic)) err(`game ${g.id} #${i + 1}: topic ${e.topic} missing`); for (const m of checkDrill(e.d)) err(`game ${g.id} #${i + 1} (${e.d.kind}): ${m}`); });
}
BIGO.forEach((d, i) => longest(d, `big-o #${i + 1}`));
TRIVIA.forEach(([, d], i) => longest(d, `trivia #${i + 1}`));
for (const [page] of TRIVIA) if (!topicById.has(page)) err(`trivia: page ${page} missing`);

// ---- designs ----
const dids = new Set<string>();
for (const d of ALL_DESIGNS) {
  const at = `design ${d.id}`;
  if (dids.has(d.id)) err(`${at}: duplicate id`);
  dids.add(d.id);
  if (!topicById.has(d.topic)) err(`${at}: topic "${d.topic}" does not exist`);
  if (!d.stages.length) err(`${at}: no stages`);
  for (const r of DESIGN_REFS[d.id] ?? []) if (r.yt) ytUse(r.yt, at, r.title);
  const ids = new Set(d.arch?.nodes.map((n) => n.id));
  for (const e of d.arch?.edges ?? []) if (!ids.has(e.a) || !ids.has(e.b)) err(`${at}: arch edge ${e.a}→${e.b} references a missing node`);
  const boxes = new Set(d.classes?.boxes.map((b) => b.name));
  for (const r of d.classes?.rels ?? []) if (!boxes.has(r.a) || !boxes.has(r.b)) err(`${at}: class relation ${r.a}→${r.b} references a missing box`);
}

// ---- YouTube ids ----
function ytUse(id: string, where: string, title?: string) {
  if (!/^[\w-]{11}$/.test(id)) err(`${where}: "${id}" is not a YouTube id`);
  const u = YT.get(id) ?? { where: [], title };
  u.where.push(where);
  YT.set(id, u);
}

async function net() {
  const out: Record<string, { title: string; author: string } | null> = {};
  const ids = [...YT.keys()];
  let i = 0;
  await Promise.all(Array.from({ length: 8 }, async () => {
    while (i < ids.length) {
      const id = ids[i++];
      try {
        const r = await fetch(`https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${id}&format=json`);
        if (!r.ok) { out[id] = null; err(`YouTube ${id} (${YT.get(id)!.where.join(", ")}) returned ${r.status}: removed, private or not embeddable`); continue; }
        const j = await r.json();
        out[id] = { title: j.title, author: j.author_name };
      } catch (e) { warn(`YouTube ${id}: network error ${(e as Error).message}`); }
    }
  }));
  writeFileSync(process.env.YT_OUT ?? "/dev/null", JSON.stringify(out, null, 1));
  return Object.values(out).filter(Boolean).length;
}

// ---- subtopic pages (content/deep) ----
const outlineIds = new Set<string>();
for (const [ch, subs] of Object.entries(OUTLINE)) {
  if (!topicById.has(ch)) err(`outline: chapter "${ch}" is not a topic`);
  for (const [id] of subs) {
    if (outlineIds.has(id) || TOPICS.some((t) => t.id === id)) err(`outline: id "${id}" is duplicated or collides with a chapter`);
    outlineIds.add(id);
  }
}
for (const id of Object.keys(DEEP)) if (!outlineIds.has(id)) err(`deep: "${id}" has a body but is not in the outline`);
const lcKnown = new Set(JSON.parse(readFileSync("scripts/videos/leetcode.json", "utf8")).map((r: [string]) => Number(r[0])));
for (const t of SUBTOPICS) {
  const d = DEEP[t.id], at = `page ${t.id}`;
  if (d.lesson.length < 800) warn(`${at}: lesson is short (${d.lesson.length} chars)`);
  const recall = parseRevise(d.revise).reduce((n, b) => n + (b.kind === "recall" ? b.items.length : 0), 0);
  if (recall < 4) err(`${at}: revise sheet has only ${recall} recall items`);
  if (d.doubts.length < 2) warn(`${at}: only ${d.doubts.length} common doubts`);
  if (!d.notes) warn(`${at}: no cheat-sheet notes`);
  else if (d.notes.split("\n").filter((l) => l.trim() && !l.trim().startsWith("#")).length < 12) warn(`${at}: cheat sheet has under 12 lines`);
  if (!d.quiz.length) err(`${at}: no quiz`);
  d.quiz.forEach((q, i) => { if (q.answer < 0 || q.answer >= q.options.length) err(`${at}: quiz ${i + 1} has no valid answer`); else if (telling(q)) err(`${at}: quiz ${i + 1}: the right option is clearly the longest`); });
  if (d.sources.length < 2) warn(`${at}: fewer than 2 primary sources`);
  for (const w of d.widgets ?? []) if (!WIDGETS.has(w)) err(`${at}: widget "${w}" is not registered`);
  for (const m of d.lesson.matchAll(/\[\[widget:([\w-]+)\]\]/g)) if (!WIDGETS.has(m[1])) err(`${at}: lesson widget "${m[1]}" is not registered`);
  for (const m of d.lesson.matchAll(/\]\(\/learn\/([\w-]+)\)/g)) if (!topicById.has(m[1])) err(`${at}: link to /learn/${m[1]} which is not a page`);
  // company-focus markers (lib/focus.ts): {co:a,b} at a line start must name registry companies
  for (const txt of [d.lesson, d.revise ?? "", d.notes ?? ""]) for (const m of txt.matchAll(/\{co:([a-z0-9,-]+)\}/g)) for (const co of m[1].split(",")) if (!COMPANY_LIST.some((c) => c.id === co)) err(`${at}: {co:${co}} is not a registry company`);
  for (const p of d.prereq ?? []) if (!topicById.has(p)) err(`${at}: prereq "${p}" is not a page`);
  for (const n of d.problems ?? []) if (!lcKnown.has(n)) err(`${at}: LeetCode ${n} does not exist`);
}
for (const p of EXTRA_PROBLEMS) if (!topicById.has(p.topic) || (p.sub && !topicById.has(p.sub))) err(`extra problem ${p.id}: unknown placement ${p.topic}/${p.sub}`);

// chapter references moved to the page that teaches them (content/ref-homes.ts): every title must exist, every target be a page
for (const [ch, homes] of Object.entries(REF_HOMES)) {
  const refs = TOPIC_REFS[ch] ?? AI_REFS[ch];
  if (!refs) { err(`ref-homes: ${ch} has no chapter references`); continue; }
  for (const [title, to] of Object.entries(homes)) {
    if (!refs.some((r) => r.title === title)) err(`ref-homes: ${ch} has no reference titled "${title}"`);
    if (!topicById.has(to)) err(`ref-homes: ${ch} → unknown page ${to}`);
  }
}

// what lessons and exercises link to by id: outside demos, three-level answers and chapter drawings
for (const [id, links] of Object.entries(SEE_IT)) { if (!topicById.has(id)) err(`see-it: unknown page ${id}`); for (const [url] of links) if (!url.startsWith("https://")) err(`see-it: ${id} has a bad address ${url}`); }
for (const id of Object.keys(LEVELS)) if (!designById.has(id)) err(`levels: unknown exercise ${id}`);
for (const d of DESIGNS) if (d.area === "hld" && !d.extra && !LEVELS[d.id]) err(`${d.id}: no answer at three levels (content/levels.ts)`);
for (const id of PLACED) if (topicById.get(id)?.chapter !== undefined || !topicById.has(id)) err(`figures: ${id} is not a chapter`);

(async () => {
  // interview checkpoints (req3): every HLD and LLD design is placed by prerequisites and has an interview-path tree
  for (const d of ALL_DESIGNS.filter((x) => x.area === "hld" || x.area === "lld" || x.area === "ai")) {
    if (!d.prereqs?.length) { err(`${d.id}: no prereqs, so it has no checkpoint`); continue; }
    for (const p of d.prereqs) if (!topicById.has(p)) err(`${d.id}: prereq ${p} is not a page`);
    if (!d.paths?.length) err(`${d.id}: no interview paths`);
    const ids = new Set<string>();
    const walk = (ns: NonNullable<typeof d.paths>) => { for (const n of ns) { if (ids.has(n.id)) err(`${d.id}: duplicate path node ${n.id}`); ids.add(n.id); if (n.children) walk(n.children); } };
    walk(d.paths ?? []);
  }
  const fresh = JSON.stringify(await buildMeta()), stored = JSON.stringify(JSON.parse(readFileSync("content/deep/meta.json", "utf8")));
  if (JSON.stringify(ALL_DESIGNS.map(headOf)) !== JSON.stringify(DESIGNS)) err("content/designs/heads.json is stale: run npm run design:heads");
  if (fresh !== stored) err("content/deep/meta.json is stale: run npm run deep:meta");
  if (JSON.stringify(await buildTermPages()) !== JSON.stringify(JSON.parse(readFileSync("content/games/term-pages.json", "utf8")))) err("content/games/term-pages.json is stale: run npm run deep:meta");
  if (JSON.stringify(await buildBankCounts()) !== JSON.stringify(JSON.parse(readFileSync("content/games/bank-counts.json", "utf8")))) err("content/games/bank-counts.json is stale: run npm run deep:meta");
  let checked = 0;
  if (process.argv.includes("--net")) checked = await net();
  for (const w of warns) console.log(`warn  ${w}`);
  for (const e of errors) console.log(`ERROR ${e}`);
  const drills = Object.values(DRILLS).reduce((n, d) => n + d.length, 0);
  console.log(`\n${SUBTOPICS.length} subtopic pages (${Object.keys(DEEP).length} written of ${outlineIds.size} outlined), ${EXTRA_PROBLEMS.length} extra problem pages`);
  console.log(`${TOPICS.length} topics, ${TOPICS.reduce((n, t) => n + t.quiz.length, 0)} quiz questions, ${cardCount} cards, ${drills} drills, ${PROBLEMS.length} problems, ${DESIGNS.length} designs, ${YT.size} videos${checked ? ` (${checked} verified online)` : ""}`);
  console.log(`${errors.length} errors, ${warns.length} warnings`);
  process.exit(errors.length ? 1 : 0);
})();
