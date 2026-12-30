// Where each thing in a resume is printed. The compiled PDF has the words with their positions but not which item they came
// from; the content has the items but no positions. Both hold the same words in nearly the same order, so each field is found
// in the page's text with everything but letters and digits taken out. That is what lets you edit a line where it is printed,
// and lets a check point at the line it is about. Pure module.
import { itemView, type ResumeContent, type ResumeSectionKind } from "./model.ts";
import { host } from "./model.ts";

export type Ref =
  | { k: "header"; f: "name" | "headline" | "email" | "phone" | "location" | "link"; i?: number }
  | { k: "section"; sid: string }
  | { k: "item"; sid: string; iid: string; kind: ResumeSectionKind; f: string; i?: number };
export const refKey = (r: Ref) => (r.k === "header" ? `h.${r.f}${r.i ?? ""}` : r.k === "section" ? `s.${r.sid}` : `i.${r.iid}.${r.f}${r.i ?? ""}`);

/** one run of text as pdf.js reports it, in points from the page's top left; y is the baseline */
export interface Run { page: number; x: number; y: number; w: number; size: number; text: string }
/** one printed line of a field */
export interface Box { page: number; x: number; y: number; w: number; h: number; size: number; text: string }
export interface Anchor { ref: Ref; key: string; text: string; boxes: Box[] }

const LETTER = /[\p{L}\p{N}]/u;
/** letters and digits only, joined letters taken apart, all in lower case; `at[i]` is where character i came from */
function bare(text: string): { s: string; at: number[] } {
  let s = ""; const at: number[] = [];
  for (let i = 0; i < text.length; ) {
    const ch = String.fromCodePoint(text.codePointAt(i)!);
    for (const c of ch.normalize("NFKC").toLowerCase()) if (LETTER.test(c)) { s += c; for (let k = 0; k < c.length; k++) at.push(i); }
    i += ch.length;
  }
  return { s, at };
}

/** every field a template prints, in the order it is printed */
export function fieldsOf(c: ResumeContent): { ref: Ref; text: string }[] {
  const out: { ref: Ref; text: string }[] = [], h = c.header, add = (ref: Ref, text: unknown) => { if (typeof text === "string" && text.trim()) out.push({ ref, text: text.trim() }); };
  for (const f of ["name", "headline", "email", "phone", "location"] as const) add({ k: "header", f }, h[f]);
  h.links.forEach((l, i) => add({ k: "header", f: "link", i }, l.url && host(l.url)));
  for (const s of c.sections) {
    if (s.hidden || !s.items.some((i) => !i.hidden)) continue;
    add({ k: "section", sid: s.id }, s.title);
    const items = s.items.filter((i) => !i.hidden);
    if (s.kind === "skill") {
      // printed group by group, in the order the groups first appear
      const groups = [...new Set(items.map((i) => (i.data as { category?: string }).category ?? ""))];
      for (const g of groups) for (const it of items) { const d = it.data as { name: string; category?: string }; if ((d.category ?? "") === g) add({ k: "item", sid: s.id, iid: it.id, kind: s.kind, f: "name" }, d.name); }
      continue;
    }
    for (const it of items) {
      const v = itemView(s.kind, it.data, c.style.dateStyle), d = it.data as unknown as Record<string, unknown>, at = (f: string, text: unknown, i?: number) => add({ k: "item", sid: s.id, iid: it.id, kind: s.kind, f, ...(i === undefined ? {} : { i }) }, text);
      if (s.kind === "summary" || s.kind === "achievement") { at("text", d.text); continue; }
      if (s.kind === "experience") { at("role", d.role); at("dates", v.dates); at("org", d.org); at("type", d.type); at("location", d.location); }
      else if (s.kind === "project") { at("name", d.name); at("dates", v.dates); at("description", d.description); }
      else if (s.kind === "education") { at("degree", v.title); at("dates", v.dates); at("school", d.school); at("grade", d.grade); }
      else if (s.kind === "certification") { at("name", d.name); at("issuer", d.issuer); at("dates", v.dates); }
      (v.bullets as string[] | undefined)?.forEach((b) => at("bullet", b, ((d.bullets as string[]) ?? []).indexOf(b)));
      if ((v.tags as string[] | undefined)?.length) at("tech", (v.tags as string[]).join(", "));
    }
  }
  return out;
}

/** find every field on the printed pages. Fields that can't be found (a code-mode design that leaves one out) are skipped */
export function anchors(runs: Run[], fields: { ref: Ref; text: string }[]): Anchor[] {
  let text = ""; const run: number[] = [], raw: number[] = [];
  runs.forEach((r, i) => { const b = bare(r.text); text += b.s; for (const a of b.at) { run.push(i); raw.push(a); } });
  const taken = new Uint8Array(text.length), out: Anchor[] = [];
  const find = (needle: string, from: number) => { for (let i = text.indexOf(needle, from); i >= 0; i = text.indexOf(needle, i + 1)) if (!taken[i] && !taken[i + needle.length - 1]) return i; return -1; };
  let base = 0, item = "", far = 0; // an item's own fields are looked for from where the last one ended
  for (const f of fields) {
    const needle = bare(f.text).s; if (!needle) continue;
    const id = f.ref.k === "item" ? f.ref.iid : refKey(f.ref);
    if (id !== item) { item = id; base = f.ref.k === "header" ? 0 : far; }
    let i = find(needle, base); if (i < 0) i = find(needle, 0); if (i < 0) continue;
    const end = i + needle.length; taken.fill(1, i, end); far = Math.max(far, end);
    const boxes: Box[] = [];
    for (let k = i; k < end; ) {
      const r = runs[run[k]], a = raw[k]; let e = k; while (e + 1 < end && run[e + 1] === run[k]) e++;
      const n = Math.max(1, r.text.length); let b = raw[e] + 1; while (b < r.text.length && !LETTER.test(r.text[b]) && !/\s/.test(r.text[b])) b++; // its full stop or bracket too
      const x = r.x + (r.w * a) / n, w = (r.w * (b - a)) / n, last = boxes[boxes.length - 1];
      if (last && last.page === r.page && Math.abs(last.y - r.y) < r.size * 0.45) { last.w = Math.max(last.x + last.w, x + w) - Math.min(last.x, x); last.x = Math.min(last.x, x); last.text += (/\s$/.test(last.text) || /^\s/.test(r.text) || x - (last.x + last.w) < 0.1 ? " " : " ") + r.text.slice(a, b); }
      else boxes.push({ page: r.page, x, y: r.y, w, h: r.size * 1.25, size: r.size, text: r.text.slice(a, b) });
      k = e + 1;
    }
    for (const b of boxes) b.text = b.text.replace(/\s+/g, " ").trim();
    out.push({ ref: f.ref, key: refKey(f.ref), text: f.text, boxes });
  }
  return out;
}

/** how far down its page the last printed line sits, 0 to 1 */
export const filled = (runs: Run[], pages: { h: number }[]) => { const last = pages.length - 1, y = Math.max(0, ...runs.filter((r) => r.page === last).map((r) => r.y)); return pages[last] ? Math.min(1, y / pages[last].h) : 0; };
