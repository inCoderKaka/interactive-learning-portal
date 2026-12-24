// Chat editing (req6 P10) and proof numbers (P12), with your key. personal-assistant's third design, which worked:
// the AI never rewrites the whole tree (that is what lost content there, bugs B-017/B-038). Step 1 plans typed
// operations; step 2 rewrites only the one section a content edit targets; a loss guard rejects silent removals.
import type { Settings } from "@/lib/types";
import { runTask } from "@/lib/interview/tasks";
import { addSection, deleteItem, deleteSection, findSection, moveItemTo, updateSection } from "./edit";
import { normalize, SECTION_TITLE, type PItem, type PortfolioContent, type PSection, type SectionKind } from "./model";

export type Op =
  | { op: "edit_section"; section: string; instruction: string }
  | { op: "edit_intro"; instruction: string }
  | { op: "move_section"; section: string; to: number }
  | { op: "rename_section"; section: string; title: string }
  | { op: "delete_section"; section: string }
  | { op: "delete_item"; item: string }
  | { op: "merge_sections"; from: string; into: string }
  | { op: "split_section"; section: string; items: string[]; title: string }
  | { op: "change_kind"; section: string; kind: SectionKind }
  | { op: "move_item"; item: string; to_section: string }
  | { op: "add_section"; kind: SectionKind; title: string; instruction?: string };

export interface Proposal { reply: string; ops: Op[]; next: PortfolioContent; deletes: string[]; warnings: string[] }
export interface ChatTurn { role: "user" | "assistant"; text: string }

const KINDS: SectionKind[] = ["about", "experience", "projects", "skills", "education", "certifications", "achievements", "publications", "links", "custom"];

function json<T>(text: string): T {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const body = fenced ? fenced[1] : text;
  const a = body.indexOf("{"), b = body.lastIndexOf("}");
  if (a < 0 || b < 0) throw new Error("The AI did not return JSON. Try again, or pick a stronger model for the portfolio tasks in Career settings → AI in Career.");
  return JSON.parse(body.slice(a, b + 1)) as T;
}

/** A short outline the planner sees: section ids, kinds, titles and item ids with titles. No full text. */
export function outline(c: PortfolioContent): string {
  const lines: string[] = [`INTRO: name="${c.name}" role="${c.headline}" pitch="${c.pitch.slice(0, 120)}" numbers=${c.stats.map((s) => `${s.value} ${s.label}`).join("; ") || "none"}`];
  const walk = (s: PSection, d: number) => {
    lines.push(`${"  ".repeat(d)}SECTION id=${s.id} kind=${s.kind} title="${s.title}"${s.hidden ? " (hidden)" : ""}`);
    for (const i of s.items) lines.push(`${"  ".repeat(d + 1)}item id=${i.id} ${i.kind}: "${(i.title || i.description || "").slice(0, 60)}"${i.subtitle ? ` · ${i.subtitle}` : ""}`);
    s.subsections.forEach((x) => walk(x, d + 1));
  };
  c.sections.forEach((s) => walk(s, 0));
  return lines.join("\n");
}

const PLAN_SYSTEM = `You help someone edit their portfolio website. You see an OUTLINE (ids, kinds, titles), not the full text.
Turn their request into a short list of typed operations. Use ids exactly as given. Never invent facts.
Operations:
- {"op":"edit_section","section":"<id>","instruction":"<what to change in that section, specific>"}  (rewrite text, reorder, add or remove items INSIDE one section)
- {"op":"edit_intro","instruction":"..."}  (name, role, pitch, numbers)
- {"op":"move_section","section":"<id>","to":<0-based index>}
- {"op":"rename_section","section":"<id>","title":"..."}
- {"op":"delete_section","section":"<id>"}
- {"op":"delete_item","item":"<id>"}
- {"op":"merge_sections","from":"<id>","into":"<id>"}
- {"op":"split_section","section":"<id>","items":["<item id>",...],"title":"<new section title>"}
- {"op":"change_kind","section":"<id>","kind":"${KINDS.join("|")}"}
- {"op":"move_item","item":"<id>","to_section":"<id>"}
- {"op":"add_section","kind":"...","title":"...","instruction":"<what to write in it, from facts already in the portfolio>"}
Prefer the fewest operations. If the request is unclear or would need facts that aren't there, return no ops and ask in "reply".
Return ONLY JSON: {"reply":"<one or two plain sentences saying what you'll do>","ops":[...]}`;

const SECTION_SYSTEM = `You edit ONE section of a portfolio website, given as JSON. Apply the instruction and return the whole section as JSON with the same shape.
Rules: keep "id" values of items you keep; new items get "id":"new". Never invent employers, dates, numbers or skills that aren't in the section or the CONTEXT. Keep text concise: one line per "description", bullets one line each. Do not drop items unless the instruction asks to remove them.
Return ONLY JSON: {"section":{"title":"...","items":[{"id":"...","kind":"...","title":"...","subtitle":"...","description":"...","value":"...","tags":[],"bullets":[],"start":"...","end":"...","url":"..."}]}}`;

const clean = (x: Partial<PItem>, kind: PItem["kind"]): Partial<PItem> => ({
  kind: (x.kind as PItem["kind"]) || kind, title: String(x.title ?? ""), subtitle: x.subtitle || undefined, description: x.description || undefined, value: x.value || undefined,
  tags: Array.isArray(x.tags) ? x.tags.map(String).slice(0, 10) : [], bullets: Array.isArray(x.bullets) ? x.bullets.map(String).slice(0, 100) : [], // a role from a long portfolio can have 60+
  start: x.start || undefined, end: x.end || undefined, url: x.url || undefined, level: x.level,
});

/** without the previews: they are long, a chat edit never changes them, and items keep them by id */
const bare = (l: PItem[]) => l.map((i) => ({ ...i, shows: undefined }));

/** Step 2: rewrite one section. Items keep their ids (and their link to your profile facts); the loss guard runs here. */
async function editOne(s: Settings, c: PortfolioContent, sec: PSection, instruction: string, o: { temperature?: number; signal?: AbortSignal; allowRemove: boolean }): Promise<{ section: PSection; warnings: string[] }> {
  const context = outline(c).slice(0, 4000);
  const out = await runTask(s, "portfolio.section", SECTION_SYSTEM, [{ role: "user", content: `CONTEXT (other sections, outline only):\n${context}\n\nSECTION:\n${JSON.stringify({ title: sec.title, kind: sec.kind, items: bare(sec.items) })}\n\nINSTRUCTION: ${instruction}` }], { signal: o.signal, params: o.temperature !== undefined ? { temperature: o.temperature } : undefined });
  const j = json<{ section?: { title?: string; items?: Partial<PItem>[] } }>(out);
  if (!j.section || !Array.isArray(j.section.items)) throw new Error("The AI returned a section without items. Try again.");
  const byId = new Map(sec.items.map((i) => [i.id, i]));
  const items: PItem[] = j.section.items.map((x) => {
    const old = x.id ? byId.get(String(x.id)) : undefined;
    const base = clean(x, old?.kind ?? sec.items[0]?.kind ?? "text");
    return old ? { ...old, ...base, id: old.id, factId: old.factId, hidden: old.hidden } : { ...(base as PItem), id: `i${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}` };
  });
  const warnings: string[] = [];
  const kept = items.filter((i) => byId.has(i.id)).length;
  // loss guard: silent removals are refused; asked-for removals are allowed but listed
  if (kept < sec.items.length) {
    if (!o.allowRemove && sec.items.length - kept > 0) throw new Error(`The AI's version of “${sec.title}” dropped ${sec.items.length - kept} item(s) you didn't ask to remove, so it was rejected. Try again, or say which items to remove.`);
    warnings.push(`Removes ${sec.items.length - kept} item(s) from “${sec.title}”.`);
  }
  const before = JSON.stringify(bare(sec.items)).length, after = JSON.stringify(bare(items)).length;
  if (after < before * 0.4 && !o.allowRemove) throw new Error(`The AI's version of “${sec.title}” is much shorter than the original, so it was rejected to protect your content. Try again with a more specific request.`);
  return { section: { ...sec, title: j.section.title?.trim() || sec.title, items }, warnings };
}

const REMOVE = /\b(remove|delete|drop|cut|trim|shorten|fewer|only keep|keep only)\b/i;

/** Plan, then apply each op to a copy. Nothing is changed until you accept the proposal. */
export async function proposeEdit(s: Settings, c: PortfolioContent, history: ChatTurn[], request: string, o: { temperature?: number; signal?: AbortSignal } = {}): Promise<Proposal> {
  const hist = history.slice(-6).map((t) => `${t.role === "user" ? "USER" : "YOU"}: ${t.text}`).join("\n");
  const raw = await runTask(s, "portfolio.plan", PLAN_SYSTEM, [{ role: "user", content: `OUTLINE:\n${outline(c)}\n\n${hist ? `EARLIER:\n${hist}\n\n` : ""}REQUEST: ${request}` }], { signal: o.signal, params: o.temperature !== undefined ? { temperature: o.temperature } : undefined });
  const plan = json<{ reply?: string; ops?: Op[] }>(raw);
  let next = structuredClone(c);
  const deletes: string[] = [], warnings: string[] = [];
  const allowRemove = REMOVE.test(request);
  const ops = (plan.ops ?? []).slice(0, 8);
  for (const op of ops) {
    switch (op.op) {
      case "edit_section": {
        const sec = findSection(next.sections, op.section);
        if (!sec) { warnings.push(`Skipped an edit to a section that doesn't exist.`); break; }
        const r = await editOne(s, next, sec, op.instruction, { temperature: o.temperature, signal: o.signal, allowRemove });
        next = { ...next, sections: replaceSection(next.sections, r.section) };
        warnings.push(...r.warnings);
        break;
      }
      case "edit_intro": {
        const sec: PSection = { id: "intro", kind: "custom", title: "Intro", subsections: [], items: [{ id: "intro", kind: "text", title: next.name, subtitle: next.headline, description: next.pitch, tags: [], bullets: next.stats.map((x) => `${x.value} | ${x.label}`) }] };
        const r = await editOne(s, next, sec, `${op.instruction}. title = name, subtitle = role, description = one-line pitch, bullets = proof numbers written "value | label".`, { temperature: o.temperature, signal: o.signal, allowRemove: false });
        const it = r.section.items[0];
        if (it) next = { ...next, name: it.title || next.name, headline: it.subtitle ?? next.headline, pitch: it.description ?? next.pitch, stats: it.bullets.map((b) => { const [v, ...l] = b.split("|"); return { value: v.trim(), label: l.join("|").trim() }; }).filter((x) => x.value).slice(0, 4) };
        break;
      }
      case "move_section": {
        const i = next.sections.findIndex((x) => x.id === op.section);
        if (i < 0) break;
        const [x] = next.sections.splice(i, 1);
        next.sections.splice(Math.max(0, Math.min(next.sections.length, op.to)), 0, x);
        break;
      }
      case "rename_section": next = updateSection(next, op.section, { title: op.title }); break;
      case "change_kind": if (KINDS.includes(op.kind)) next = updateSection(next, op.section, { kind: op.kind }); break;
      case "delete_section": { const sec = findSection(next.sections, op.section); if (sec) { deletes.push(`the section “${sec.title}” (${sec.items.length} items)`); next = deleteSection(next, op.section); } break; }
      case "delete_item": { const it = findItem(next.sections, op.item); if (it) { deletes.push(`“${it.title || it.description?.slice(0, 40)}”`); next = deleteItem(next, op.item); } break; }
      case "move_item": next = moveItemTo(next, op.item, op.to_section); break;
      case "merge_sections": {
        const from = findSection(next.sections, op.from), into = findSection(next.sections, op.into);
        if (!from || !into || from.id === into.id) break;
        for (const it of from.items) next = moveItemTo(next, it.id, into.id);
        next = deleteSection(next, from.id);
        break;
      }
      case "split_section": {
        const r = addSection(next, findSection(next.sections, op.section)?.kind ?? "custom", op.title || "New section");
        next = r.content;
        for (const id of op.items) next = moveItemTo(next, id, r.id);
        break;
      }
      case "add_section": {
        const kind = KINDS.includes(op.kind) ? op.kind : "custom";
        const r = addSection(next, kind, op.title || SECTION_TITLE[kind]);
        next = r.content;
        if (op.instruction) {
          const sec = findSection(next.sections, r.id)!;
          const e = await editOne(s, next, sec, op.instruction, { temperature: o.temperature, signal: o.signal, allowRemove: false });
          next = { ...next, sections: replaceSection(next.sections, e.section) };
        }
        break;
      }
    }
  }
  return { reply: plan.reply?.trim() || (ops.length ? "Here's the change." : "I'm not sure what to change. Could you say which section?"), ops, next: normalize(next), deletes, warnings };
}

const replaceSection = (secs: PSection[], s: PSection): PSection[] => secs.map((x) => (x.id === s.id ? s : { ...x, subsections: replaceSection(x.subsections, s) }));
const findItem = (secs: PSection[], id: string): PItem | undefined => { for (const s of secs) { const i = s.items.find((x) => x.id === id); if (i) return i; const n = findItem(s.subsections, id); if (n) return n; } };

// ---- proof numbers (P12) ----
export interface StatSuggestion { value: string; label: string; from: string }

/** No-key suggestions: numbers already written in your experience and projects (%, k/M, ×, people, years). */
export function statsFromText(c: PortfolioContent): StatSuggestion[] {
  const out: StatSuggestion[] = [];
  const walk = (s: PSection) => {
    for (const it of s.items) for (const line of [it.description ?? "", ...it.bullets]) {
      for (const m of line.matchAll(/(\d[\d,.]*\s?(?:%|k|K|M|B|x|×|\+)|\d+\s(?:engineers|people|users|customers|countries|services|teams))/g)) {
        const value = m[1].replace(/\s+/g, "");
        const rest = line.slice((m.index ?? 0) + m[0].length).replace(/^[\s,:-]+/, "").split(/[.;,]/)[0].split(/\s+/).slice(0, 5).join(" ");
        if (rest.length > 3) out.push({ value, label: rest.toLowerCase(), from: `${it.title}${it.subtitle ? ` · ${it.subtitle}` : ""}` });
      }
    }
    s.subsections.forEach(walk);
  };
  c.sections.forEach(walk);
  const seen = new Set<string>();
  return out.filter((x) => !seen.has(x.value + x.label) && (seen.add(x.value + x.label), true)).slice(0, 8);
}

export async function suggestStats(s: Settings, c: PortfolioContent, signal?: AbortSignal): Promise<StatSuggestion[]> {
  const text = c.sections.flatMap((x) => [...x.items, ...x.subsections.flatMap((y) => y.items)]).map((i) => `${i.title}${i.subtitle ? ` at ${i.subtitle}` : ""}: ${[i.description, ...i.bullets].filter(Boolean).join(" ")}`).join("\n").slice(0, 6000);
  const out = await runTask(s, "portfolio.stats", `From a person's experience and projects, pick 3 or 4 numbers for the "proof" strip at the top of their portfolio (like "7+ years building software", "12M payments a day", "1.2k GitHub stars"). Use ONLY numbers stated in the text, or simple counts of what's listed (years, companies, projects). Short labels (2-5 words, lowercase). Return ONLY JSON: {"stats":[{"value":"12M","label":"payments a day","from":"<which job or project>"}]}`, [{ role: "user", content: text }], { signal });
  const j = json<{ stats?: StatSuggestion[] }>(out);
  return (j.stats ?? []).filter((x) => x.value && x.label).slice(0, 4).map((x) => ({ value: String(x.value).slice(0, 10), label: String(x.label).slice(0, 40), from: String(x.from ?? "") }));
}

// ---- summary variants (P17) ----
export async function suggestSummaries(s: Settings, c: PortfolioContent, signal?: AbortSignal): Promise<{ pitches: string[]; abouts: string[] }> {
  const out = await runTask(s, "portfolio.summary", `You write the opening of a software engineer's portfolio. From the OUTLINE and TEXT, write three different one-line pitches (under 20 words, first person, concrete, no buzzwords) and three different About paragraphs (2-3 sentences, first person, plain and specific). Use only facts given; never invent employers, numbers or skills. Vary the angle: impact, craft, what you're looking for. Return ONLY JSON: {"pitches":["…","…","…"],"abouts":["…","…","…"]}`,
    [{ role: "user", content: `OUTLINE:\n${outline(c)}\n\nTEXT:\n${c.sections.flatMap((x) => x.items).map((i) => [i.title, i.subtitle, i.description, ...i.bullets].filter(Boolean).join(" · ")).join("\n").slice(0, 5000)}` }], { signal });
  const j = json<{ pitches?: string[]; abouts?: string[] }>(out);
  return { pitches: (j.pitches ?? []).map(String).filter(Boolean).slice(0, 3), abouts: (j.abouts ?? []).map(String).filter(Boolean).slice(0, 3) };
}
