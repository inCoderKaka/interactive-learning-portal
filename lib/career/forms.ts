// How each kind of fact is edited and summarised in the UI. Pure data, shared by the editor and the import review.

import type { FactSection, SectionData } from "./types";
import { showDate, normDate } from "./identity";
import type { DateDisplay } from "./config";

export type FieldKind = "text" | "area" | "lines" | "tags" | "date";
export interface FormField { key: string; label: string; kind: FieldKind; placeholder?: string; required?: boolean }

export type ListSection = Exclude<FactSection, "basics" | "apply">;

export const FORMS: Record<ListSection, FormField[]> = {
  experience: [
    { key: "role", label: "Role", kind: "text", placeholder: "Software Engineer II", required: true },
    { key: "org", label: "Company", kind: "text", placeholder: "Razorpay", required: true },
    { key: "start", label: "Start", kind: "date", placeholder: "Jun 2019" },
    { key: "end", label: "End", kind: "date", placeholder: "Present" },
    { key: "type", label: "Employed as", kind: "text", placeholder: "Full-time, Intern, Contract…" },
    { key: "location", label: "Location", kind: "text", placeholder: "Bengaluru" },
    { key: "description", label: "About the role (optional)", kind: "area", placeholder: "The team, product or platform you worked on" },
    { key: "bullets", label: "What you did (one per line)", kind: "lines", placeholder: "Built the payouts service handling 2M transactions a day" },
    { key: "tech", label: "Tech used (comma separated)", kind: "tags", placeholder: "Go, Kafka, PostgreSQL" },
  ],
  project: [
    { key: "name", label: "Name", kind: "text", required: true },
    { key: "description", label: "One-line description", kind: "area" },
    { key: "url", label: "Link", kind: "text", placeholder: "https://…" },
    { key: "links", label: "More links (one per line, Label: address)", kind: "lines", placeholder: "Code: https://github.com/you/project" },
    { key: "start", label: "Start", kind: "date" },
    { key: "end", label: "End", kind: "date" },
    { key: "tech", label: "Tech (comma separated)", kind: "tags" },
    { key: "bullets", label: "Highlights (one per line)", kind: "lines" },
  ],
  skill: [
    { key: "name", label: "Skill", kind: "text", required: true },
    { key: "category", label: "Group", kind: "text", placeholder: "Languages, Tools, Cloud…" },
    { key: "level", label: "Level", kind: "text", placeholder: "Advanced" },
  ],
  education: [
    { key: "school", label: "School", kind: "text", required: true },
    { key: "degree", label: "Degree", kind: "text", placeholder: "B.Tech" },
    { key: "field", label: "Field", kind: "text", placeholder: "Computer Science" },
    { key: "start", label: "Start", kind: "date" },
    { key: "end", label: "End", kind: "date" },
    { key: "grade", label: "Grade", kind: "text", placeholder: "CGPA 8.9/10" },
    { key: "location", label: "Location", kind: "text" },
  ],
  achievement: [{ key: "text", label: "Achievement", kind: "area", required: true }],
  certification: [
    { key: "name", label: "Name", kind: "text", required: true },
    { key: "issuer", label: "Issued by", kind: "text" },
    { key: "date", label: "Date", kind: "date" },
    { key: "url", label: "Verification link", kind: "text" },
    { key: "grade", label: "Score", kind: "text" },
  ],
  link: [
    { key: "label", label: "Label", kind: "text", placeholder: "GitHub" },
    { key: "url", label: "Address", kind: "text", required: true },
  ],
  publication: [
    { key: "title", label: "Title", kind: "text", required: true },
    { key: "venue", label: "Published in", kind: "text", placeholder: "Journal, conference, book or report" },
    { key: "date", label: "Date", kind: "date" },
    { key: "url", label: "Link", kind: "text", placeholder: "https://…" },
    { key: "authors", label: "Authors", kind: "text" },
    { key: "description", label: "Notes", kind: "area" },
  ],
  language: [
    { key: "name", label: "Language", kind: "text", required: true, placeholder: "Hindi" },
    { key: "level", label: "Level", kind: "text", placeholder: "Native, full professional, elementary…" },
  ],
  other: [
    { key: "heading", label: "Topic", kind: "text", placeholder: "Where it came from, e.g. At a glance" },
    { key: "text", label: "Detail", kind: "area", required: true },
  ],
  answer: [
    { key: "question", label: "Question", kind: "text", placeholder: "Why are you looking for a change?", required: true },
    { key: "answer", label: "Your answer", kind: "area", required: true },
    { key: "tags", label: "Tags (comma separated)", kind: "tags", placeholder: "motivation" },
  ],
};

export const BASIC_LABEL: Record<string, string> = { name: "Name", headline: "Headline", email: "Email", phone: "Phone", location: "Location", openTo: "Open to", interests: "Interests", summary: "Summary" };
export const APPLY_LABEL: Record<string, string> = {
  notice: "Notice period", currentCtc: "Current CTC", expectedCtc: "Expected CTC", workAuth: "Work authorisation", relocate: "Open to relocate", locations: "Preferred locations",
};
export const APPLY_HINT: Record<string, string> = {
  notice: "e.g. 60 days, serving, immediate", currentCtc: "e.g. 32", expectedCtc: "e.g. 45", workAuth: "e.g. Indian citizen", relocate: "e.g. Yes, within India", locations: "e.g. Bengaluru, Remote",
};

export const emptyData = (section: ListSection): SectionData[ListSection] =>
  Object.fromEntries(FORMS[section].map((f) => [f.key, f.kind === "lines" || f.kind === "tags" ? [] : ""])) as unknown as SectionData[ListSection];

export function dateRange(a: string | undefined, b: string | undefined, style: DateDisplay): string {
  const x = showDate(normDate(a), style), y = showDate(normDate(b), style);
  return x && y ? `${x} – ${y}` : x || y;
}

/** One-line title of a fact, for lists and the import review. */
export function titleOf(section: FactSection, d: unknown): string {
  const x = d as Record<string, string>;
  switch (section) {
    case "basics": return `${BASIC_LABEL[x.field] ?? x.field}: ${x.value}`;
    case "apply": return `${APPLY_LABEL[x.field] ?? x.field}: ${x.value}`;
    case "experience": return [x.role, x.org].filter(Boolean).join(" · ");
    case "project": return x.name;
    case "skill": return x.category ? `${x.name} (${x.category})` : x.name;
    case "education": return [x.degree, x.school].filter(Boolean).join(" · ");
    case "achievement": return x.text;
    case "certification": return [x.name, x.issuer].filter(Boolean).join(" · ");
    case "link": return x.label ? `${x.label}: ${x.url}` : x.url;
    case "publication": return [x.title, x.venue].filter(Boolean).join(" · ");
    case "language": return x.level ? `${x.name} (${x.level})` : x.name;
    case "other": return x.heading ? `${x.heading}: ${x.text}` : x.text;
    case "answer": return x.question;
  }
}

/** Plain label of a field, for the import review ("end" → "End", "bullets" → "what you did"). */
export function fieldLabel(section: FactSection, field: string): string {
  if (field === "value") return "value";
  const f = (FORMS as Record<string, FormField[]>)[section]?.find((x) => x.key === field);
  return (f?.label.replace(/\s*\(.*\)$/, "") ?? field).toLowerCase();
}
