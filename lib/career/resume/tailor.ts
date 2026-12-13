// AI tailoring as changes you accept or reject (req5 C14). The AI proposes a short list of edits to one resume; each
// is checked by the truth guard: a keyword the edit adds that no fact in My details backs up is flagged, and stays off
// until you add the proof or accept it on purpose. Applying the accepted changes is pure (testable).

import type { ResumeContent, ResumeItem } from "./model.ts";
import { rid } from "./model.ts";

export type TailorOp =
  | { op: "rewrite_bullet"; itemId: string; index: number; text: string }
  | { op: "add_bullet"; itemId: string; text: string }
  | { op: "hide_item"; itemId: string }
  | { op: "show_item"; itemId: string }
  | { op: "move_item"; itemId: string; to: number }
  | { op: "move_section"; sectionId: string; to: number }
  | { op: "add_skill"; name: string; group?: string }
  | { op: "set_headline"; text: string }
  | { op: "set_summary"; text: string };

export type TailorChange = TailorOp & { id: string; reason: string; keywords: string[]; unproven: string[]; accept: boolean; before?: string };

const findItem = (c: ResumeContent, id: string) => {
  for (const s of c.sections) { const i = s.items.findIndex((x) => x.id === id); if (i >= 0) return { s, i, item: s.items[i] }; }
  return null;
};
const bulletsOf = (item: ResumeItem) => ((item.data as { bullets?: string[] }).bullets ??= []);

/** Text a change replaces, for showing "before → after". */
export function beforeText(c: ResumeContent, op: TailorOp): string | undefined {
  if (op.op === "rewrite_bullet") { const f = findItem(c, op.itemId); return f ? bulletsOf(f.item)[op.index] : undefined; }
  if (op.op === "set_headline") return c.header.headline;
  if (op.op === "set_summary") return (c.sections.find((s) => s.kind === "summary")?.items[0]?.data as { text?: string } | undefined)?.text;
  return undefined;
}

/** Is the change still applicable to this content (ids exist, indexes in range)? */
export function valid(c: ResumeContent, op: TailorOp): boolean {
  switch (op.op) {
    case "rewrite_bullet": { const f = findItem(c, op.itemId); return !!f && Number.isInteger(op.index) && op.index >= 0 && op.index < bulletsOf(f.item).length && !!op.text?.trim(); }
    case "add_bullet": return !!findItem(c, op.itemId) && !!op.text?.trim();
    case "hide_item": case "show_item": case "move_item": return !!findItem(c, op.itemId);
    case "move_section": return c.sections.some((s) => s.id === op.sectionId);
    case "add_skill": return !!op.name?.trim();
    case "set_headline": case "set_summary": return !!op.text?.trim();
    default: return false;
  }
}

export function applyTailor(content: ResumeContent, changes: TailorChange[]): ResumeContent {
  const c: ResumeContent = structuredClone(content);
  for (const ch of changes) {
    if (!ch.accept || !valid(c, ch)) continue;
    switch (ch.op) {
      case "rewrite_bullet": { const f = findItem(c, ch.itemId)!; bulletsOf(f.item)[ch.index] = ch.text.trim(); break; }
      case "add_bullet": { const f = findItem(c, ch.itemId)!; bulletsOf(f.item).push(ch.text.trim()); break; }
      case "hide_item": findItem(c, ch.itemId)!.item.hidden = true; break;
      case "show_item": findItem(c, ch.itemId)!.item.hidden = false; break;
      case "move_item": { const f = findItem(c, ch.itemId)!; const [it] = f.s.items.splice(f.i, 1); f.s.items.splice(Math.max(0, Math.min(ch.to, f.s.items.length)), 0, it); break; }
      case "move_section": { const i = c.sections.findIndex((s) => s.id === ch.sectionId); const [s] = c.sections.splice(i, 1); c.sections.splice(Math.max(0, Math.min(ch.to, c.sections.length)), 0, s); break; }
      case "add_skill": {
        let sec = c.sections.find((s) => s.kind === "skill");
        if (!sec) { sec = { id: rid("s"), kind: "skill", title: "Skills", items: [] }; c.sections.push(sec); }
        sec.items.push({ id: rid("i"), data: ch.group ? { name: ch.name.trim(), category: ch.group } : { name: ch.name.trim() } } as ResumeItem);
        break;
      }
      case "set_headline": c.header.headline = ch.text.trim(); break;
      case "set_summary": {
        let sec = c.sections.find((s) => s.kind === "summary");
        if (!sec) { sec = { id: rid("s"), kind: "summary", title: "Summary", items: [] }; c.sections.unshift(sec); }
        sec.hidden = false;
        if (sec.items[0]) sec.items[0] = { ...sec.items[0], data: { text: ch.text.trim() } } as ResumeItem;
        else sec.items.push({ id: rid("i"), data: { text: ch.text.trim() } } as ResumeItem);
        break;
      }
    }
  }
  return c;
}

/** The resume as compact JSON for the AI: ids it must refer to, bullets with their index. */
export function compactResume(c: ResumeContent) {
  return {
    headline: c.header.headline,
    sections: c.sections.map((s) => ({
      sectionId: s.id, kind: s.kind, title: s.title,
      items: s.items.map((i) => {
        const d = i.data as unknown as Record<string, unknown>;
        return { itemId: i.id, hidden: !!i.hidden, ...(s.kind === "summary" ? { text: d.text } : s.kind === "skill" ? { name: d.name, group: d.category } : { title: [d.role ?? d.name ?? d.degree, d.org ?? d.school].filter(Boolean).join(" @ "), bullets: d.bullets, tech: d.tech }) };
      }),
    })),
  };
}

export const TAILOR_SYSTEM = (strength: "light" | "medium" | "heavy") => `You tailor a software engineer's resume to a target role. You propose a SHORT list of concrete edits; the person accepts or rejects each.
Hard rules:
- Never invent experience, employers, numbers, projects or skills. Only rephrase, reorder or surface what the resume or the person's facts already show.
- Use a target keyword only where the facts support it. Put the exact keyword spelling the JD uses.
- Keep each bullet one line, starting with a strong verb, numbers first when the original has numbers.
- Strength "${strength}": ${strength === "light" ? "only reorder items and sections, hide irrelevant items, and add missing keywords to existing bullets" : strength === "medium" ? "also rewrite bullets for relevance and clarity" : "also restructure: hide whole sections, rewrite the headline and summary"}.
Return ONLY JSON: {"changes":[{"op":"rewrite_bullet","itemId":"…","index":0,"text":"…","keywords":["Kafka"],"reason":"…"} | {"op":"add_bullet","itemId":"…","text":"…","keywords":[],"reason":"…"} | {"op":"hide_item","itemId":"…","reason":"…"} | {"op":"show_item","itemId":"…","reason":"…"} | {"op":"move_item","itemId":"…","to":0,"reason":"…"} | {"op":"move_section","sectionId":"…","to":1,"reason":"…"} | {"op":"add_skill","name":"…","group":"…","keywords":["…"],"reason":"…"} | {"op":"set_headline","text":"…","keywords":[],"reason":"…"} | {"op":"set_summary","text":"…","keywords":[],"reason":"…"}]}
At most 12 changes, most valuable first. "reason" is one short plain sentence.`;
