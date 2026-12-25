/** Glossary matching (no React): the rehype plugin that marks terms, and lookup. See components/Glossary.tsx. */
import { GLOSSARY, type Gloss } from "../content/glossary.ts";
import type { Area } from "@/lib/types";

type Entry = { g: Gloss; form: string };
type Index = { re: RegExp; byKey: Map<string, Entry>; not: Map<Gloss, RegExp>; only: Map<Gloss, RegExp> };
const cache = new Map<string, Index>();
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const ACRONYM = /^[A-Z0-9/.-]{2,}$/;
const keyOf = (s: string) => s.toLowerCase().replace(/[’']/g, "'");

function indexFor(area?: Area): Index {
  const k = area ?? "-";
  if (cache.has(k)) return cache.get(k)!;
  const byKey = new Map<string, Entry>();
  // An area's own definition wins over a global one with the same spelling. A global one that is wrong in some area
  // stays out of that area, and out of places with no area, where nobody can tell which meaning is right.
  for (const g of GLOSSARY) if (g.area ? g.area === area : !g.off?.length || (area && !g.off.includes(area))) for (const form of [g.t, ...(g.alt ?? [])]) {
    const kk = keyOf(form);
    if (!byKey.has(kk) || (g.area && !byKey.get(kk)!.g.area)) byKey.set(kk, { g, form });
  }
  const forms = [...byKey.keys()].sort((a, b) => b.length - a.length);
  // \b fails next to symbols ("p99", "L4"), so look around for letters and digits instead; optional plural
  const re = new RegExp(`(?<![\\p{L}\\p{N}_-])(${forms.map(esc).join("|")})(?:s|es)?(?![\\p{L}\\p{N}_])`, "giu");
  const phrases = (pick: (g: Gloss) => string[] | undefined) => new Map([...new Set([...byKey.values()].map((e) => e.g))].filter((g) => pick(g)?.length)
    .map((g) => [g, new RegExp(`(?<![\\p{L}\\p{N}])(?:${pick(g)!.map((p) => p.split("*").map(esc).join("[\\p{L}\\p{N}'’-]+")).join("|")})(?![\\p{L}\\p{N}])`, "giu")]));
  const idx = { re, byKey, not: phrases((g) => g.not), only: phrases((g) => g.only) };
  cache.set(k, idx);
  return idx;
}

/** Every term in a piece of text that means what the glossary says, in order. `seen` keeps one mention of each. */
export function findTerms(text: string, area: Area | undefined, seen = new Set<string>()): { g: Gloss; at: number; text: string }[] {
  const { re, byKey, not, only } = indexFor(area), out: { g: Gloss; at: number; text: string }[] = [];
  for (const m of text.matchAll(re)) {
    const e = byKey.get(keyOf(m[1]));
    if (!e || seen.has(e.g.t)) continue;
    const { g, form } = e, tail = m[0].slice(m[1].length);
    // acronyms must match their case ("CAP", not "caps"; "CAS", not "cases"); words may differ in case
    if (ACRONYM.test(form) && (m[1] !== form || (tail && tail !== "s"))) continue;
    const inside = (r: RegExp) => [...text.matchAll(r)].some((x) => x.index <= m.index && x.index + x[0].length >= m.index + m[0].length);
    if ((not.has(g) && inside(not.get(g)!)) || (only.has(g) && !inside(only.get(g)!))) continue;
    seen.add(g.t);
    out.push({ g, at: m.index, text: m[0] });
  }
  return out;
}

type HNode = { type: string; tagName?: string; value?: string; properties?: Record<string, unknown>; children?: HNode[] };
const SKIP = new Set(["code", "pre", "a", "dfn", "h1", "h2", "h3", "h4", "h5", "h6", "th", "button", "script", "style", "math", "svg"]);

/** A rehype plugin, made per area. Each term is marked once per block. */
export function rehypeGlossary(area?: Area) {
  return () => (tree: HNode) => {
    const seen = new Set<string>();
    const walk = (node: HNode) => {
      if (!node.children) return;
      const out: HNode[] = [];
      for (const c of node.children) {
        if (c.type === "element") {
          const cls = String((c.properties?.className as string[] | undefined)?.join(" ") ?? "");
          if (!SKIP.has(c.tagName ?? "") && !cls.includes("katex")) walk(c);
          out.push(c);
          continue;
        }
        if (c.type !== "text" || !c.value) { out.push(c); continue; }
        const text = c.value;
        let last = 0;
        for (const m of findTerms(text, area, seen)) {
          if (m.at > last) out.push({ type: "text", value: text.slice(last, m.at) });
          out.push({ type: "element", tagName: "dfn", properties: { dataK: m.g.t }, children: [{ type: "text", value: m.text }] });
          last = m.at + m.text.length;
        }
        if (last === 0) out.push(c);
        else if (last < text.length) out.push({ type: "text", value: text.slice(last) });
      }
      node.children = out;
    };
    walk(tree);
  };
}

export const glossOf = (t: string, area?: Area) => indexFor(area).byKey.get(keyOf(t))?.g;

