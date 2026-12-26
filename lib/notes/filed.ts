// Imported notes that kept your own words: which page shows which, and the mistakes in them, most frequent first. Pure.
import type { Evidence } from "@/lib/profile/types";
import type { NoteMistake, PortalNote } from "./types";

const live = (n: PortalNote) => n.kind === "imported" && !n.deleted;
const byPlace = (a: PortalNote, b: PortalNote) => a.created - b.created || (a.src?.blocks[0] ?? "").localeCompare(b.src?.blocks[0] ?? "", undefined, { numeric: true });
/** the question a note is about */
export const questionId = (n: PortalNote) => (n.kind === "imported" && n.page.startsWith("/problem/") ? n.page.slice(9) : null);
export const onQuestion = (notes: Record<string, PortalNote>, id: string) => Object.values(notes).filter((n) => live(n) && n.page === `/problem/${id}`).sort(byPlace);

const CODE = new Set(["solution", "attempt", "reference", "clarify", "other", "todo"]);
/** A lesson page shows what was written about the topic, and what a question taught that holds beyond it. Solutions stay with their question */
export function onLesson(notes: Record<string, PortalNote>, id: string) {
  const here = Object.values(notes).filter((n) => live(n) && (n.topic === id || n.pages?.includes(id))).sort(byPlace), own = here.filter((n) => !questionId(n)), asked = here.filter((n) => questionId(n));
  return { notes: [...own, ...asked.filter((n) => !CODE.has(n.piece ?? "other"))], questions: [...new Set(asked.filter((n) => n.topic === id).map((n) => questionId(n)!))] };
}

export interface Slip { key: string; sig?: string; name: string; times: number; questions: number; seen: { text: string; note: string; question: string | null; title: string }[] }
export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48);
const keyOf = (m: NoteMistake) => (m.sig ? m.sig : `other.${slug(m.name ?? m.text)}`);
/** The mistakes your notes own up to: ones made on most questions first */
export function slipsOf(notes: PortalNote[], nameOf: (sig: string) => string | undefined): Slip[] {
  const by = new Map<string, Slip>();
  for (const n of notes) if (live(n)) for (const m of n.mistakes ?? []) {
    const key = keyOf(m), s = by.get(key) ?? { key, sig: m.sig, name: (m.sig && nameOf(m.sig)) || m.name || "Something else", times: 0, questions: 0, seen: [] };
    s.times++; s.seen.push({ text: m.text, note: n.id, question: questionId(n), title: n.title ?? "" }); by.set(key, s);
  }
  for (const s of by.values()) s.questions = new Set(s.seen.map((x) => x.question ?? x.note)).size;
  return [...by.values()].sort((a, b) => b.questions - a.questions || b.times - a.times || a.name.localeCompare(b.name));
}
/** The same mistakes as evidence for the profile. Read from the notes each time, so taking an import back takes them back */
export function evidenceFromNotes(notes: PortalNote[], keyFor: (sig: string) => string | undefined): Evidence[] {
  return notes.filter(live).flatMap((n) => (n.mistakes ?? []).map((m, i) => ({ id: `nt:${n.id}:${i}`, at: n.created, source: "import" as const, ref: questionId(n) ?? n.id, facet: (m.sig && keyFor(m.sig)) || `mistake:other.${slug(m.name ?? m.text)}`, outcome: 0, weight: 1, origin: "imported" as const, label: `In your notes: “${m.text}”` })));
}
