// A resume's content (req5 C7/C8, Typst engine): structured data, built from My details, edited in form mode, and
// turned into data.json that a Typst template renders. Items keep the id of the fact they came from, so changes in
// My details can be offered as updates. Pure module (no aliases, .ts imports) so `node --test` can run it.

import type { Fact, FactSection, SectionData } from "../types.ts";
import { normDate, showDate } from "../identity.ts";
import type { FlowDesign, PinnedLayout } from "./design.ts";
import type { DesignFont } from "./fonts.ts";

export type TemplateId = "classic" | "modern" | "elegant" | "accent";
export type ResumeSectionKind = "summary" | "experience" | "project" | "education" | "skill" | "achievement" | "certification";

export interface ResumeItem<K extends ResumeSectionKind = ResumeSectionKind> {
  id: string;
  factId?: string;
  /** the fact's data as it was when added (or as edited for this resume) */
  data: K extends "summary" ? { text: string } : SectionData[Exclude<K, "summary"> extends FactSection ? Exclude<K, "summary"> : never];
  hidden?: boolean;
}

export interface ResumeSection { id: string; kind: ResumeSectionKind; title: string; hidden?: boolean; items: ResumeItem[] }

export interface ResumeHeader { name: string; headline: string; email: string; phone: string; location: string; links: { label: string; url: string }[] }

export interface ResumeStyle { size: number; accent: string; margins: "tight" | "normal" | "roomy"; page: "a4" | "letter"; dateStyle: "mon-yyyy" | "mm/yyyy" | "yyyy-mm" }

export interface ResumeContent {
  v: 1;
  template: TemplateId;
  /** code mode: the user's own copy of the template's Typst source (data still comes from the form) */
  templateSource?: string;
  /** imported from your own PDF (req7 follow-up): "pinned" sets text on your original design, "flow" rebuilds the
   *  design from measurements; unset = one of the built-in templates */
  render?: "pinned" | "flow";
  design?: FlowDesign;
  pinned?: PinnedLayout;
  fonts?: DesignFont[];
  style: ResumeStyle;
  header: ResumeHeader;
  sections: ResumeSection[];
}

export const SECTION_TITLES: Record<ResumeSectionKind, string> = {
  summary: "Summary", experience: "Experience", project: "Projects", education: "Education", skill: "Skills", achievement: "Achievements", certification: "Certifications",
};

const DEFAULT_ORDER: ResumeSectionKind[] = ["summary", "experience", "project", "education", "skill", "achievement", "certification"];

let n = 0;
export const rid = (p: string) => `${p}-${Date.now().toString(36)}${(n++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;

const sortExperience = (a: Fact, b: Fact) => {
  const ea = normDate((a.data as SectionData["experience"]).end), eb = normDate((b.data as SectionData["experience"]).end);
  const ka = ea === "present" || !ea ? "9999" : ea, kb = eb === "present" || !eb ? "9999" : eb;
  if (ka !== kb) return kb.localeCompare(ka);
  return normDate((b.data as SectionData["experience"]).start).localeCompare(normDate((a.data as SectionData["experience"]).start));
};

/** how far a course goes: school, diploma, bachelor's, master's, doctorate. What isn't recognised counts as a diploma */
export function studyLevel(e: SectionData["education"]): number {
  const d = `${e.degree} ${e.field ?? ""}`;
  if (/\bph\.?\s?d\b|doctor/i.test(d)) return 4;
  if (/\bmaster|\bm\.?\s?(?:tech|sc|com|phil|eng)\b|\bM\.?\s?[ESA]\b\.?|\bmba\b|\bmca\b|\bpgdm\b|post[- ]?grad/i.test(d)) return 3;
  if (/\bbachelor|\bb\.?\s?(?:tech|sc|com|arch|eng)\b|\bB\.?\s?[ESA]\b\.?|\bbba\b|\bbca\b|\bintegrated\b|undergrad/i.test(d)) return 2;
  if (/\b(?:class|std|grade)\s*(?:x|xii|10|12)\b|\b(?:10|12)\s?th\b|\b(?:ssc|hsc|sslc|cbse|icse|isc)\b|higher secondary|senior secondary|high school|matric|intermediate|\b10\s?\+\s?2\b/i.test(d)) return 0;
  return /\bschool\b|vidyalaya/i.test(e.school) && !/universit|institut|college|school of/i.test(e.school) ? 0 : 1;
}
const sortStudies = (a: Fact, b: Fact) => { const x = a.data as SectionData["education"], y = b.data as SectionData["education"]; return normDate(y.end).localeCompare(normDate(x.end)) || studyLevel(y) - studyLevel(x); };

/** A new base resume from My details: every active fact, newest jobs first. */
export function buildFromFacts(facts: Fact[], opts: { template?: TemplateId; page?: "a4" | "letter"; dateStyle?: ResumeStyle["dateStyle"] } = {}): ResumeContent {
  const active = facts.filter((f) => f.status === "active");
  const field = (section: "basics", name: string) => (active.find((f) => f.section === section && (f.data as SectionData["basics"]).field === name)?.data as SectionData["basics"] | undefined)?.value ?? "";
  const of = <S extends FactSection>(s: S) => active.filter((f) => f.section === s).sort((a, b) => a.created - b.created) as Fact<S>[];
  const sections: ResumeSection[] = [];
  for (const kind of DEFAULT_ORDER) {
    let items: ResumeItem[] = [];
    if (kind === "summary") { const t = field("basics", "summary"); if (t) items = [{ id: rid("i"), data: { text: t } } as ResumeItem]; }
    else {
      let fs = of(kind as FactSection);
      if (kind === "experience") fs = [...fs].sort(sortExperience);
      if (kind === "project") fs = [...fs].sort((a, b) => ((b.data as SectionData["project"]).stars ?? 0) - ((a.data as SectionData["project"]).stars ?? 0));
      if (kind === "education") fs = [...fs].sort(sortStudies);
      items = fs.map((f) => ({ id: rid("i"), factId: f.id, data: structuredClone(f.data) } as ResumeItem));
    }
    if (items.length) sections.push({ id: rid("s"), kind, title: SECTION_TITLES[kind], items, hidden: kind === "summary" });
  }
  return {
    v: 1,
    template: opts.template ?? "classic",
    style: { size: 10.5, accent: "#1f4e79", margins: "normal", page: opts.page ?? "a4", dateStyle: opts.dateStyle ?? "mon-yyyy" },
    header: {
      name: field("basics", "name"), headline: field("basics", "headline"), email: field("basics", "email"), phone: field("basics", "phone"), location: field("basics", "location"),
      links: of("link").map((f) => ({ label: f.data.label, url: f.data.url })),
    },
    sections,
  };
}

const dates = (a: string | undefined, b: string | undefined, st: ResumeStyle["dateStyle"]) => {
  const x = showDate(normDate(a), st), y = showDate(normDate(b), st);
  return x && y ? `${x} – ${y}` : x || y;
};
export const host = (u: string) => u.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
const href = (u: string) => (/^(https?:|mailto:)/.test(u) ? u : `https://${u}`);

export interface TemplateSection { id?: string; kind: ResumeSectionKind; title: string; items?: Record<string, unknown>[]; groups?: { name: string; skills: string[] }[] }
export interface TemplateData { name: string; headline: string; contacts: { text: string; url: string }[]; style: { size: number; accent: string; margins: string; page: string }; sections: TemplateSection[]; design?: unknown; pinned?: unknown; preview?: boolean }

/** One item as templates see it: plain strings and lists, already formatted. */
export function itemView(kind: ResumeSectionKind, data: unknown, st: ResumeStyle["dateStyle"]): Record<string, unknown> {
  const d = (data ?? {}) as Record<string, unknown>;
  const str = (k: string) => (typeof d[k] === "string" ? (d[k] as string) : "");
  const list = (k: string) => (Array.isArray(d[k]) ? (d[k] as string[]).filter(Boolean) : []);
  switch (kind) {
    case "summary": return { text: str("text") };
    case "experience": return { title: str("role"), org: str("org"), location: [str("type"), str("location")].filter(Boolean).join(" · "), dates: dates(str("start"), str("end"), st), bullets: list("bullets"), tags: list("tech") };
    case "project": return { title: str("name"), org: str("description"), url: str("url") ? href(str("url")) : "", urlText: str("url") ? host(str("url")) : "", dates: dates(str("start"), str("end"), st), bullets: list("bullets"), tags: list("tech") };
    case "education": return { title: [str("degree"), str("field")].filter(Boolean).join(", "), org: str("school"), dates: dates(str("start"), str("end"), st), detail: str("grade"), bullets: [] as string[], tags: [] as string[] };
    case "skill": return { name: str("name"), group: str("category") || "", level: str("level") };
    case "achievement": return { text: str("text") };
    case "certification": return { title: str("name"), org: str("issuer"), dates: showDate(normDate(str("date")), st), url: str("url") ? href(str("url")) : "" };
  }
}

/** What a template sees: plain strings and lists, already formatted. Hidden things are left out. */
export function templateData(c: ResumeContent): TemplateData {
  const st = c.style.dateStyle;
  const sections: TemplateSection[] = c.sections.filter((s) => !s.hidden && s.items.some((i) => !i.hidden)).map((s) => {
    const items = s.items.filter((i) => !i.hidden).map((i) => ({ id: i.id, ...itemView(s.kind, i.data, st) }));
    // skills are rendered as groups: "Languages: Go, Java"
    if (s.kind === "skill") {
      const groups = new Map<string, string[]>();
      for (const it of items as unknown as { name: string; group: string }[]) groups.set(it.group, [...(groups.get(it.group) ?? []), it.name]);
      return { id: s.id, kind: s.kind, title: s.title, groups: [...groups].map(([name, skills]) => ({ name, skills })) };
    }
    return { id: s.id, kind: s.kind, title: s.title, items: items as Record<string, unknown>[] };
  });
  const h = c.header;
  const contacts = [
    h.email && { text: h.email, url: `mailto:${h.email}` },
    h.phone && { text: h.phone, url: `tel:${h.phone.replace(/[^\d+]/g, "")}` },
    h.location && { text: h.location, url: "" },
    ...h.links.filter((l) => l.url).map((l) => ({ text: host(l.url), url: href(l.url) })),
  ].filter((x): x is { text: string; url: string } => !!x);
  return {
    name: h.name, headline: h.headline, contacts,
    style: { size: c.style.size, accent: c.style.accent, margins: c.style.margins, page: c.style.page === "letter" ? "us-letter" : "a4" },
    sections,
  };
}
