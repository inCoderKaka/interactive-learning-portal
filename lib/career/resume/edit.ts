// Changing one printed field of a resume: what it says now, and the resume with it changed. An emptied point or skill is
// taken off; other emptied fields just stop being printed. Pure module.
import type { Ref } from "./anchor.ts";
import type { ResumeContent, ResumeItem } from "./model.ts";

type Bag = Record<string, unknown>;
const itemAt = (c: ResumeContent, r: Extract<Ref, { k: "item" }>): ResumeItem | undefined => c.sections.find((s) => s.id === r.sid)?.items.find((i) => i.id === r.iid);
export const dataAt = (c: ResumeContent, r: Ref): Bag | undefined => (r.k === "item" ? (itemAt(c, r)?.data as unknown as Bag | undefined) : undefined);
export const factAt = (c: ResumeContent, r: Ref) => (r.k === "item" ? itemAt(c, r)?.factId : undefined);

export function getField(c: ResumeContent, r: Ref): string {
  if (r.k === "header") return r.f === "link" ? c.header.links[r.i ?? 0]?.url ?? "" : c.header[r.f];
  if (r.k === "section") return c.sections.find((s) => s.id === r.sid)?.title ?? "";
  const d = dataAt(c, r); if (!d) return "";
  if (r.f === "bullet") return (d.bullets as string[] | undefined)?.[r.i ?? 0] ?? "";
  if (r.f === "tech") return ((d.tech as string[] | undefined) ?? []).join(", ");
  if (r.f === "degree") return [d.degree, d.field].filter(Boolean).join(", ");
  if (r.f === "dates") return [d.start, d.end].filter(Boolean).join(" – ") || String(d.date ?? "");
  return typeof d[r.f] === "string" ? (d[r.f] as string) : "";
}
export function setField(c: ResumeContent, r: Ref, value: string): ResumeContent {
  const n = structuredClone(c), v = value.replace(/\s+/g, " ").trim();
  if (r.k === "header") { if (r.f === "link") { if (v) n.header.links[r.i ?? 0] = { ...n.header.links[r.i ?? 0], url: v }; else n.header.links.splice(r.i ?? 0, 1); } else n.header[r.f] = v; return n; }
  if (r.k === "section") { const s = n.sections.find((x) => x.id === r.sid); if (s && v) s.title = v; return n; }
  const s = n.sections.find((x) => x.id === r.sid), d = dataAt(n, r); if (!s || !d) return n;
  if (r.f === "bullet") { const l = d.bullets as string[]; if (v) l[r.i ?? 0] = v; else l.splice(r.i ?? 0, 1); }
  else if (r.f === "tech") d.tech = v.split(",").map((x) => x.trim()).filter(Boolean);
  else if (r.f === "degree") { const [a, ...rest] = v.split(/,\s*/); d.degree = a; if (rest.length || d.field) d.field = rest.join(", "); }
  else if (r.f === "dates") { const [a, b] = v.split(/\s+[–-]\s+|\s+to\s+/i); if ("date" in d && !("start" in d)) d.date = v; else { d.start = a ?? ""; d.end = b ?? ""; } }
  else d[r.f] = v;
  if (!v && (((r.f === "name" || r.f === "text") && (s.kind === "skill" || s.kind === "achievement" || s.kind === "certification")) || (r.f === "text" && s.kind === "summary"))) { s.items = s.items.filter((i) => i.id !== r.iid); if (!s.items.length) n.sections = n.sections.filter((x) => x.id !== s.id); }
  return n;
}
/** a new, empty point at the end of a job or project */
export function addPoint(c: ResumeContent, r: Extract<Ref, { k: "item" }>, text: string): ResumeContent { const n = structuredClone(c), d = dataAt(n, r); if (d && text.trim()) d.bullets = [...((d.bullets as string[] | undefined) ?? []), text.trim()]; return n; }
const NAME: Record<string, string> = { name: "Name", headline: "Headline", email: "Email", phone: "Phone", location: "Location", link: "Link", role: "Title", org: "Company", type: "Employed as", dates: "Dates", description: "Description", degree: "Degree", school: "School", grade: "Grade", issuer: "Given by", bullet: "Point", tech: "Technologies", text: "Text" };
export const fieldName = (r: Ref) => (r.k === "section" ? "Section title" : NAME[r.f] ?? "Text");
