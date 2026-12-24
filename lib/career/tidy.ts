// The AI half of tidying My details: what rules can't see, such as one achievement worded three ways across a resume, a
// LinkedIn page and a portfolio. The model answers only with ids and line numbers, so it cannot invent, reword or lose a fact.
// Pure module (the AI call is passed in) so `node --test` can run it.
import type { Candidate, Fact, FactSection, SectionData } from "./types.ts";
import type { Tidy } from "./consolidate.ts";
import { fold } from "./merge.ts";

export const TIDY_SYSTEM = `You tidy one person's career record, which was imported from several documents about the same career. You see numbered items (ids like e1, p2, s14) and, under jobs and projects, numbered lines.
Find ONLY:
- "merge": ids in the same section that are the same real thing named or worded differently (the same job, project, certificate, achievement, or skill: "Kafka" and "Apache Kafka", "RAG" and "RAG pipeline"). A person promoted at one company with separate dates has separate jobs. Different roles, projects or certificates are never merged.
- "lines": for one job or project, groups of line numbers that tell the same accomplishment in other words. Put the clearest, most specific line first; the others are dropped. Lines about different systems or with different results are not the same.
- "drop": ids not worth keeping anywhere: skills everyone has or that say nothing (an editor, a ticket tool, "software development", "agile"), a skill that only repeats part of another, an achievement that only repeats a job's lines, a link to a certificate file. Never drop a job, a degree, or a project with real content. When unsure, keep it.
Return ONLY JSON: {"merge":[["s1","s9"]],"lines":[{"id":"e1","same":[[3,10],[5,12,31]]}],"drop":[{"id":"s4","why":"<max 6 words>"}]}`;

const LETTER: Partial<Record<FactSection, string>> = { experience: "e", project: "p", skill: "s", education: "d", achievement: "a", certification: "c", link: "l", publication: "b" };

/** The record as the model reads it, and which fact each short id means. */
export function tidyInput(facts: Fact[]): { text: string; ids: Map<string, Fact> } {
  const ids = new Map<string, Fact>(), out: string[] = [];
  for (const [section, letter] of Object.entries(LETTER) as [FactSection, string][]) {
    const fs = facts.filter((f) => f.status === "active" && f.section === section); if (!fs.length) continue;
    out.push(`\n${section.toUpperCase()}`);
    fs.forEach((f, i) => {
      const id = `${letter}${i + 1}`, d = f.data as unknown as Record<string, string> & { bullets?: string[] }; ids.set(id, f);
      out.push(`${id} ${[d.org ?? d.school ?? d.name ?? d.title ?? d.label ?? d.text, d.role ?? d.degree ?? d.category ?? d.issuer ?? d.url, [d.start, d.end].filter(Boolean).join(" to ")].filter(Boolean).join(" | ").slice(0, 260)}`);
      d.bullets?.forEach((b, k) => out.push(`  ${k}. ${b.slice(0, 240)}`));
    });
  }
  return { text: out.join("\n").trim(), ids };
}

export function readTidy(reply: string, ids: Map<string, Fact>): Tidy {
  const a = reply.indexOf("{"), b = reply.lastIndexOf("}"); if (a < 0 || b < 0) throw new Error("The AI did not return JSON.");
  const j = JSON.parse(reply.slice(a, b + 1)) as { merge?: unknown; lines?: unknown; drop?: unknown }, list = (x: unknown): unknown[] => (Array.isArray(x) ? x : []);
  const used = new Set<string>(), groups: Tidy["groups"] = [], cuts = new Map<string, Set<number>>();
  for (const l of list(j.lines) as { id?: string; same?: unknown }[]) {
    const f = ids.get(String(l?.id)), n = (f?.data as { bullets?: string[] } | undefined)?.bullets?.length ?? 0; if (!f || !n) continue;
    const cut = cuts.get(f.id) ?? new Set<number>(), kept = new Set<number>();
    for (const g of list(l.same)) { const [first, ...rest] = list(g).map(Number).filter((x) => Number.isInteger(x) && x >= 0 && x < n); if (first === undefined || cut.has(first)) continue; kept.add(first); for (const r of rest) if (!kept.has(r)) cut.add(r); }
    if (cut.size && cut.size <= n * 0.7) cuts.set(f.id, cut); // most of a job called "the same" is a misreading, not a tidy
  }
  const trim = (f: Fact) => { const c = cuts.get(f.id); return c ? { ...f.data, bullets: (f.data as { bullets: string[] }).bullets.filter((_, i) => !c.has(i)) } : f.data; };
  for (const g of list(j.merge)) {
    const from = [...new Set(list(g).map(String))].map((x) => ids.get(x)).filter((f): f is Fact => !!f && !used.has(f.id)); if (from.length < 2 || from.some((f) => f.section !== from[0].section)) continue;
    from.forEach((f) => used.add(f.id));
    const best = [...from].sort((x, y) => JSON.stringify(y.data).length - JSON.stringify(x.data).length), section = from[0].section;
    // a skill keeps its shortest name, prose keeps its fullest version, and jobs and projects bring their details together
    const into: SectionData[FactSection] = section === "skill" ? [...from].sort((x, y) => (x.data as { name: string }).name.length - (y.data as { name: string }).name.length)[0].data : section === "achievement" || section === "link" ? best[0].data : best.slice(1).reduce<Candidate>((m, f) => fold(m, { section, data: trim(f) }), { section, data: trim(best[0]) }).data;
    groups.push({ section, from, into });
  }
  for (const [id] of cuts) { const f = [...ids.values()].find((x) => x.id === id)!; if (!used.has(id)) { used.add(id); groups.push({ section: f.section, from: [f], into: trim(f) as never }); } }
  const drops: Tidy["drops"] = [];
  for (const d of list(j.drop) as { id?: string; why?: string }[]) {
    const f = ids.get(String(d?.id)); if (!f || used.has(f.id) || !["skill", "achievement", "link", "certification", "project"].includes(f.section) || f.source === "user") continue;
    if (f.section === "project" && ((f.data as { bullets?: string[] }).bullets?.length ?? 0) > 1) continue;
    used.add(f.id); drops.push({ fact: f, why: String(d.why ?? "").slice(0, 60) });
  }
  return { groups, drops };
}
