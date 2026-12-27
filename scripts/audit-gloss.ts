// Shows how each hover definition is used: the words around every mention, over all lessons, per area.
//   node scripts/ts.mjs scripts/audit-gloss.ts dsa            every term marked on DSA pages
//   node scripts/ts.mjs scripts/audit-gloss.ts dsa edge,key   only these, with whole lines
// Use it after adding a term or a page: a word that means something else there needs `not` phrases or an `area`.
import { DEEP } from "@/content/deep";
import { ALL_DESIGNS } from "@/content/designs/all";
import { TOPICS, topicById } from "@/content";
import { findTerms } from "@/lib/glossary";
import type { Area } from "@/lib/types";

const [area, only] = process.argv.slice(3) as [Area, string?], pick = only?.split(",");
const texts: string[] = [];
const collect = (v: unknown, key = "") => {
  if (typeof v === "string") { if (v.length > 30 && !/^(template|url|viz|id|say|code)$/.test(key)) texts.push(v); }
  else if (Array.isArray(v)) v.forEach((x) => collect(x, key));
  else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) if (!["quiz", "sources", "refs", "cards", "widgets", "arch", "classes", "signals", "pitfalls"].includes(k)) collect(x, k);
};
for (const [id, d] of Object.entries(DEEP)) if (topicById.get(id)?.area === area) collect(d);
for (const t of TOPICS) if (t.area === area) collect(t);
for (const d of ALL_DESIGNS) if (d.area === area) collect(d);
const uses = new Map<string, Map<string, number>>();
for (const t of texts) for (const line of t.replace(/```[\s\S]*?```/g, "\n").replace(/\$\$?[^$\n]+\$\$?/g, " ").split("\n")) {
  if (/^#{1,4} /.test(line)) continue;
  const l = line.replace(/`[^`]*`/g, "¤").replace(/\[([^\]]*)\]\([^)]*\)/g, "¤").replace(/\*+/g, "");
  for (const m of findTerms(l, area)) {
    if (pick && !pick.includes(m.g.t)) continue;
    const pre = l.slice(0, m.at), post = l.slice(m.at + m.text.length);
    const ctx = pick ? `${pre.slice(-60)}[${m.text}]${post.slice(0, 60)}` : `${pre.trim().split(/\s+/).slice(-2).join(" ")} _${m.text === m.g.t ? "" : m.text} ${post.trim().split(/\s+/).slice(0, 2).join(" ")}`.replace(/^[^\p{L}_]+|[^\p{L}_]+$/gu, "");
    const u = uses.get(m.g.t) ?? new Map(); uses.set(m.g.t, u); u.set(ctx, (u.get(ctx) ?? 0) + 1);
  }
}
for (const [t, u] of [...uses].sort((a, b) => a[0].localeCompare(b[0]))) {
  const all = [...u].sort((a, b) => b[1] - a[1]), n = all.reduce((a, x) => a + x[1], 0);
  if (pick) { console.log(`\n${t} (${n})`); for (const [c, k] of all) console.log(`  ${k > 1 ? k + "× " : ""}${c}`); }
  else console.log(`${t} ${n}: ${all.slice(0, 14).map(([c]) => c).join(" | ")}`);
}
