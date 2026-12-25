// The four kinds of drawing a design page can hold, and the ways each can look. A look is chosen for the whole portfolio
// (theme.drawings) or for one preview (show.looks); which looks are on offer is up to the admins (lib/looks/catalogue.ts,
// "drawing-system" and so on). Pure data and small readings of a drawing, so tests and the database's migration can follow it.
import type { Drawing, Flow, Node } from "./mermaid.ts";

export const DRAWINGS = ["system", "calls", "states", "data"] as const;
export type DrawingKind = (typeof DRAWINGS)[number];
export const LOOKS = { system: ["plain", "signal", "tiles", "layers"], calls: ["plain", "signal", "stage", "trace"], states: ["plain", "signal", "orbit", "transit"], data: ["plain", "signal", "keys", "focus"] } as const satisfies Record<DrawingKind, readonly string[]>;
export type DrawingLook = (typeof LOOKS)[DrawingKind][number];
/** which look each kind of drawing gets. One that isn't here is drawn plain. */
export type Looks = Partial<Record<DrawingKind, DrawingLook>>;
export const DRAWING_NAME: Record<DrawingKind, string> = { system: "System drawings", calls: "Call flows", states: "State machines", data: "Data models" };

export const kindOf = (d: Drawing): DrawingKind => (d.type === "sequence" ? "calls" : d.what ?? "system");
export function readLooks(x: unknown): Looks | undefined {
  if (!x || typeof x !== "object") return undefined; const o = x as Record<string, unknown>, out: Looks = {};
  for (const k of DRAWINGS) { const l = (LOOKS[k] as readonly string[]).find((y) => y === o[k]); if (l) out[k] = l as DrawingLook; } return Object.keys(out).length ? out : undefined;
}

// ---- what a box is, read from its words, for its icon and colour
export type Role = "person" | "screen" | "phone" | "gate" | "lock" | "service" | "step" | "worker" | "queue" | "cache" | "store" | "model" | "file" | "search" | "bell" | "choice";
const SAID: [Role, RegExp][] = [
  ["cache", /\b(redis|memcached?|cache|caching)\b/i], ["queue", /\b(queue|kafka|topic|stream|pub.?sub|event bus|broker|sqs|rabbitmq|outbox)\b/i],
  ["model", /\b(llm|models?|gpt\S*|gemini|claude|llama|bert|classifier|embedd?(er|ing)s?|transformer|neural|c?rnn|cnn|svm|xgboost|random forest|whisper|agents?|judge|planner)\b/i],
  ["phone", /\b(mobile|phone|android|ios|iphone)\b/i], ["screen", /\b(browser|web ?(app|site|client|ui)|frontend|front.end|client|ui|dashboard|page|pwa|extension|next\.?js|react)\b/i],
  ["person", /\b(user|customer|shopper|guest|visitor|admin|you|people|person|owner|driver|rider|buyer|seller|patient|student|team|developer|operator)\b/i],
  ["gate", /\b(gateway|load.balancer|proxy|router|routing|cdn|nginx|edge|ingress|dns)\b/i], ["lock", /\b(auth\w*|oauth|login|sign.?in|guard\w*|permissions?|security|firewall|secrets?|vault|policy|policies|rls)\b/i],
  ["worker", /\b(workers?|jobs?|cron|schedul\w+|batch|pipeline|consumer|runner)\b/i], ["bell", /\b(mail|email|notif\w*|sms|push|alerts?|webhooks?|slack|telegram|whatsapp)\b/i],
  ["search", /\b(search|retriev\w+|rerank\w*|lookup|rag)\b/i], ["store", /\b(databases?|db|postgres\w*|mysql|sqlite|mongo\w*|dynamo\w*|tables?|storage|bucket|s3|warehouse|vectors?|pgvector|index|store|memory|supabase)\b/i],
  ["file", /\b(files?|documents?|docs?|pdfs?|reports?|logs?|csv|dataset|data|config|images?|audio|text|books?|recordings?|resume|features?|transcript)\b/i],
  ["service", /\b(services?|servers?|apis?|backend|engines?|controllers?|microservices?|daemon|adapters?|ports?|providers?|payments?|ollama|openai|anthropic|agora|sdk|cluster|ledger|programs?)\b/i],
];
export function roleOf(n: Pick<Node, "label"> & { shape?: Node["shape"] }): Role {
  if (n.shape === "choice") return "choice"; const hit = SAID.find(([, r]) => r.test(n.label))?.[0];
  return n.shape === "store" ? (hit === "cache" || hit === "queue" ? hit : "store") : hit ?? "step";
}

const flat = (s: string) => s.replace(/\n/g, " ");
export const flatten = flat;

/** Where a state machine begins and may finish, without the dots Mermaid draws for them. */
export function statesOf(d: Flow) {
  const dots = new Set(d.nodes.filter((n) => n.shape === "dot").map((n) => n.id)), ends = new Set(d.nodes.filter((n) => n.shape === "end").map((n) => n.id)), states = d.nodes.filter((n) => !dots.has(n.id) && !ends.has(n.id)), first = d.edges.find((e) => dots.has(e.from) && !d.nodes.find((n) => n.id === e.from)?.group)?.to;
  return { states, moves: d.edges.filter((e) => states.some((s) => s.id === e.from) && states.some((s) => s.id === e.to)), start: states.some((s) => s.id === first) ? first! : states[0]?.id ?? "", final: new Set(d.edges.filter((e) => ends.has(e.to)).map((e) => e.from)) };
}

const BAD = /\b(fail\w*|reject\w*|cancel\w*|errors?|time.?out|expire\w*|retry|retries|refus\w*|den(y|ied)|invalid|abort\w*|returned|refund\w*|(send|sent) back|roll(ed)?.?back|revert\w*|no|lost|blocked|declin\w*)\b/i;
/** The way things usually go: the longest walk from the start that doesn't pass a failure. Boxes in order. */
export function mainPath(nodes: { id: string; label: string }[], edges: { from: string; to: string; label?: string }[], start?: string, final?: Set<string>): string[] {
  const from = start ?? nodes.find((n) => edges.some((e) => e.from === n.id) && !edges.some((e) => e.to === n.id && e.from !== n.id))?.id ?? nodes[0]?.id; if (!from) return [];
  const out = new Map(nodes.map((n) => [n.id, edges.filter((e) => e.from === n.id && e.to !== n.id)])), name = new Map(nodes.map((n) => [n.id, n.label])); let best: string[] = [from], top = -Infinity, left = 6000;
  const walk = (path: string[], seen: Set<string>, score: number) => {
    const at = path.at(-1)!, s = score + (final?.has(at) ? 1.5 : 0); if (s > top) { top = s; best = [...path]; } if (left-- < 0) return;
    out.get(at)!.forEach((e, i) => { if (seen.has(e.to)) return; seen.add(e.to); path.push(e.to); walk(path, seen, score + 1 - i * 0.05 - (BAD.test(`${e.label ?? ""} ${name.get(e.to)}`) ? 3 : 0)); path.pop(); seen.delete(e.to); });
  };
  walk([from], new Set([from]), 0); return best;
}

// ---- layers: a system as a stack of floors
export interface Tier { id: string; label?: string; nodes: string[] }
export function tiersOf(d: Flow, rank: Map<string, number>): Tier[] {
  const top = (id?: string): string | undefined => { const g = d.groups.find((x) => x.id === id); return g?.parent && d.groups.some((x) => x.id === g.parent) ? top(g.parent) : g?.id; }, of = new Map(d.nodes.map((n) => [n.id, top(n.group)])), at = (id: string) => rank.get(id) ?? 0, mean = (ids: string[]) => ids.reduce((s, id) => s + at(id), 0) / ids.length;
  const named = [...new Set(of.values())].filter((x) => x !== undefined).map((g): Tier => ({ id: g!, label: d.groups.find((x) => x.id === g)!.label, nodes: d.nodes.filter((n) => of.get(n.id) === g).map((n) => n.id) }));
  const loose = new Map<number, string[]>(); for (const n of d.nodes) if (!of.get(n.id)) loose.set(at(n.id), [...(loose.get(at(n.id)) ?? []), n.id]);
  const all = [...named, ...[...loose].map(([r, nodes]): Tier => ({ id: `r${r}`, nodes }))].sort((a, b) => mean(a.nodes) - mean(b.nodes));
  // too many floors are hard to follow: the two smallest neighbours without a name share one
  while (all.length > 6) { let best = -1, size = Infinity; for (let i = 0; i + 1 < all.length; i++) { const n = all[i].nodes.length + all[i + 1].nodes.length + (all[i].label || all[i + 1].label ? 100 : 0); if (n < size) { size = n; best = i; } } if (size >= 100) break; const [a, b] = all.splice(best, 2); all.splice(best, 0, { id: a.id, nodes: [...a.nodes, ...b.nodes] }); }
  return all;
}

// ---- a call flow as a trace: which call was made inside which, and where each one was answered
export interface Span { i: number; from: string; to: string; label: string; depth: number; start: number; end: number; answer?: string; answered?: number; kind: "call" | "self" | "note"; inside?: string }
export function traceOf(d: Extract<Drawing, { type: "sequence" }>): Span[] {
  const rows: Span[] = [], open: Span[] = []; let inside: string | undefined;
  const until = (n: number, i: number) => { while (open.length > n) { const s = open.pop()!; s.end = Math.max(s.end, i); for (const p of open) p.end = Math.max(p.end, s.end); } };
  d.steps.forEach((s, i) => {
    const say = s.inside !== inside ? s.inside : undefined; inside = s.note ? inside : s.inside; const row = (kind: Span["kind"], depth: number): Span => ({ i, from: s.from, to: s.to, label: s.label, depth, start: i, end: i, kind, inside: s.note ? undefined : say });
    if (s.note) { rows.push(row("note", open.length)); return; }
    if (s.reply && s.from !== s.to) {
      let k = open.length - 1; while (k >= 0 && !(open[k].to === s.from && open[k].from === s.to)) k--; if (k < 0) { k = open.length - 1; while (k >= 0 && open[k].to !== s.from) k--; }
      if (k >= 0) { until(k + 1, i - 1); const c = open.pop()!; c.end = i; c.answer = s.label; c.answered = i; for (const p of open) p.end = Math.max(p.end, i); return; }
    }
    // made by whoever is being called right now; anything opened since then has finished without a word
    let k = open.length - 1; while (k >= 0 && open[k].to !== s.from) k--; until(k + 1, i - 1);
    const r = row(s.from === s.to ? "self" : "call", k + 1); rows.push(r); for (const p of open) p.end = Math.max(p.end, i); if (r.kind === "call") open.push(r);
  });
  until(0, 0); return rows;
}

// ---- tables: which field points at which table
export interface Relation { /** the edge it came from */ i: number; /** holds the key */ from: string; to: string; field?: number; key?: number; label: string; /** how many of `from`, and of `to` */ ends: [string, string] }
const stem = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "").replace(/ies$/, "y").replace(/(ss|us)$/, "$1_").replace(/s$/, "").replace(/_$/, "");
export function relationsOf(d: Flow): Relation[] {
  const by = new Map(d.nodes.map((n) => [n.id, n])), used = new Set<string>();
  return d.edges.map((e, i) => {
    const ends = e.ends ?? ["1", "1"], lines = (e.label ?? "").split("\n"), label = e.ends ? lines.slice(0, -1).join(" ") : lines.join(" "), a = by.get(e.from)!, b = by.get(e.to)!;
    const find = (t: Node, o: Node) => { const f = t.fields ?? [], s = stem(o.label), keys = f.map((x, k) => [x, k] as const).filter(([x, k]) => /FK/.test(x[2]) && !used.has(`${t.id}:${k}`)); return (keys.find(([x]) => stem(x[0].replace(/_?(id|key|uuid|ref)$/i, "")) === s) ?? keys.find(([x]) => stem(x[0]).includes(s) || (s.endsWith(stem(x[0].replace(/_?(id|key)$/i, ""))) && stem(x[0].replace(/_?(id|key)$/i, "")).length > 2)))?.[1]; };
    const inB = find(b, a), inA = find(a, b), flip = inB !== undefined && inA !== undefined ? ends[0] === "many" && ends[1] !== "many" : inA !== undefined || (inB === undefined && ends[0] === "many" && ends[1] !== "many"), [from, to, field] = flip ? [a, b, inA] : [b, a, inB]; if (field !== undefined) used.add(`${from.id}:${field}`);
    const pk = (to.fields ?? []).findIndex((x) => /PK/.test(x[2])); return { i, from: from.id, to: to.id, field, key: pk < 0 ? undefined : pk, label, ends: flip ? [ends[0], ends[1]] : [ends[1], ends[0]] };
  });
}

/** Why a look can't show this drawing, or nothing when it can. It is then drawn plain. */
export function unfit(d: Drawing, look: DrawingLook): string | undefined {
  const boxes = d.type === "flow" ? d.nodes.length : d.actors.length, many = (n: number) => (boxes > n ? `it has ${boxes} ${d.type === "flow" ? (d.what === "states" ? "states" : d.what === "data" ? "tables" : "boxes") : "parts"}, and this look has room for ${n}` : undefined);
  switch (look) {
    case "tiles": case "transit": return many(24); case "layers": return many(26); case "stage": return many(8);
    case "orbit": { const s = d.type === "flow" ? statesOf(d).states.length : 0; return s > 12 ? `it has ${s} states, and this look has room for 12` : s < 2 ? "it has too few states" : undefined; }
    default: return undefined;
  }
}
