// Tidying My details: an import only ever compared a document with what was saved, never the saved facts with each other,
// so three documents about one person left the same job in twice and 120 separate skills. This finds facts that are the same
// thing, folds each group into one, and drops skills that say nothing. Nothing is lost: the old rows are superseded under
// one reference, so the whole tidy can be undone like an import (undoImport).
// Pure module (no aliases) so `node --test` can run it.
import type { Candidate, Fact, FactSection, SectionData } from "./types.ts";
import { newId } from "./types.ts";
import { coreName, keyFor, linkKey, normText, numbersOf, sameEntity, similar, skillKey } from "./identity.ts";
import { fold } from "./merge.ts";

export interface TidyGroup { section: FactSection; from: Fact[]; into: SectionData[FactSection] }
export interface TidyDrop { fact: Fact; why: string }
export interface Tidy { groups: TidyGroup[]; drops: TidyDrop[] }

/** Words that describe any engineer's day, not a skill someone would look for. */
export const EMPTY_SKILL = /^(software (testing|development|engineering)|product development|agile( development| methodolog(y|ies)|\/scrum)?|scrum|jira|confluence|jupyter( notebook)?|vs ?code|intellij( idea)?|eclipse|ms office|microsoft office|communication|team ?work|leadership|problem solving|debugging|performance optimi[sz]ation|programming|coding|others?|tools)$/i;

const words = (s: string) => normText(s).split(" ").filter((w) => w && !/^(and|the|of|with|apache|based|a|an|using)$/.test(w));
/** "Kafka" and "Apache Kafka", "LangGraph" and "LangGraph agentic workflows": the shorter name is already in the longer. */
function sameSkill(a: string, b: string): boolean {
  if (skillKey(a) === skillKey(b)) return true;
  const x = words(a.replace(/\(.*?\)/g, " ")), y = words(b.replace(/\(.*?\)/g, " "));
  return x.length > 0 && x.length === y.length && x.every((w) => y.includes(w));
}

/** One event told twice in different words shares its numbers and most of its rarer words. */
export function sameStory(a: string, b: string): boolean {
  const na = normText(a), nb = normText(b);
  if (similar(na, nb) >= 0.8 && numbersOf(na) === numbersOf(nb)) return true;
  const long = (s: string) => new Set(s.split(" ").filter((w) => w.length >= 4 && !/^(with|from|that|this|team|head|across|wide|range|tech|btech|secured|solved)$/.test(w)));
  const wa = long(na), wb = long(nb), few = Math.min(wa.size, wb.size);
  if (few < 4) return false;
  let hit = 0; for (const w of wa) if (wb.has(w)) hit++;
  const da: string[] = na.match(/\d+/g) ?? [], db: string[] = nb.match(/\d+/g) ?? [];
  const share = da.some((n) => db.includes(n)), clash = da.length > 0 && db.length > 0 && !share;
  return !clash && hit / few >= (share ? 0.5 : 0.7);
}

/** A repo and the write-up of the same project: they share an address, or the repo's description opens with the project's name. */
function sameProject(a: SectionData["project"], b: SectionData["project"]): boolean {
  const at = (p: SectionData["project"]) => [p.url, ...(p.links ?? [])].filter(Boolean).map((l) => linkKey(l)).filter((l) => l.includes("/"));
  const x = at(a), opens = (p: SectionData["project"], q: SectionData["project"]) => { const n = coreName(q.name); return n.length >= 4 && normText(p.description).startsWith(`${n} `) && /^[^:–—-]{3,40}[:–—-]/.test(p.description); };
  return at(b).some((l) => x.includes(l)) || opens(a, b) || opens(b, a);
}

function same(section: FactSection, a: Fact, b: Fact): boolean {
  if (section === "project" && sameProject(a.data as SectionData["project"], b.data as SectionData["project"])) return true;
  if (section === "skill") return sameSkill((a.data as { name: string }).name, (b.data as { name: string }).name);
  if (section === "achievement") return sameStory((a.data as { text: string }).text, (b.data as { text: string }).text);
  return sameEntity(section, a.data as never, b.data as never);
}

const FOLDED: FactSection[] = ["experience", "project", "skill", "education", "achievement", "certification", "link", "publication", "language", "other"];

export function planTidy(all: Fact[]): Tidy {
  const active = all.filter((f) => f.status === "active").sort((a, b) => a.created - b.created);
  const groups: TidyGroup[] = [], drops: TidyDrop[] = [];
  for (const section of FOLDED) {
    const sets: Fact[][] = [];
    for (const f of active.filter((x) => x.section === section)) {
      if (section === "skill" && EMPTY_SKILL.test((f.data as { name: string }).name.trim())) { drops.push({ fact: f, why: "Not a skill people look for" }); continue; }
      const set = sets.find((g) => g.some((x) => same(section, x, f)));
      if (set) set.push(f); else sets.push([f]);
    }
    for (const from of sets) {
      if (from.length < 2) continue;
      // what you typed yourself wins, then the version that says the most
      const best = [...from].sort((a, b) => Number(b.source === "user") - Number(a.source === "user") || JSON.stringify(b.data).length - JSON.stringify(a.data).length);
      const into = section === "achievement" || section === "other" || section === "link" ? best[0].data : best.slice(1).reduce<Candidate>((m, f) => fold(m, { section, data: f.data }), { section, data: best[0].data }).data;
      groups.push({ section, from, into });
    }
  }
  return { groups, drops };
}

/** The rows to write for a tidy: one new fact per group, the old ones superseded, all under one reference. */
export function applyTidy(t: Tidy, ref: string, now = Date.now()): Fact[] {
  const out: Fact[] = [];
  for (const g of t.groups) {
    const lead = g.from.find((f) => f.source === "user") ?? g.from[0];
    const id = newId();
    out.push({ id, section: g.section, key: keyFor(g.section, g.into), data: g.into, source: lead.source, sourceRef: ref, sourceLabel: "Tidied from your imports", status: "active", created: Math.min(...g.from.map((f) => f.created)), updated: now });
    for (const f of g.from) out.push({ ...f, status: "superseded", supersededBy: id, updated: now });
  }
  // a dropped fact points at the tidy itself, so undoing the tidy brings it back
  for (const d of t.drops) out.push({ ...d.fact, status: "superseded", supersededBy: ref, updated: now });
  return out;
}

export function undoTidy(all: Fact[], ref: string, now = Date.now()): Fact[] {
  const made = all.filter((f) => f.sourceRef === ref && f.status !== "removed"), gone = new Set([ref, ...made.map((f) => f.id)]);
  return [...made.map((f) => ({ ...f, status: "removed" as const, updated: now })), ...all.filter((f) => f.status === "superseded" && f.supersededBy && gone.has(f.supersededBy)).map((f) => ({ ...f, status: "active" as const, supersededBy: undefined, updated: now }))];
}
