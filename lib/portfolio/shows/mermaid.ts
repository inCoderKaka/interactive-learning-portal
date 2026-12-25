// Reads Mermaid, the diagram text GitHub draws in READMEs and design docs, into plain data that Diagram.tsx draws in the
// portfolio's own colours. Covers what system design docs use: flowcharts, sequence, state and entity diagrams.
// null = a kind (or a mistake) we can't draw; importers then leave that drawing out instead of showing something wrong.

export type Shape = "box" | "round" | "store" | "choice" | "actor" | "dot" | "end" | "table";
export interface Node { id: string; label: string; shape: Shape; group?: string; fields?: string[][] }
export interface Edge { from: string; to: string; label?: string; dashed?: boolean; plain?: boolean; /** between tables: how many of each */ ends?: [string, string] }
export interface Flow { type: "flow"; /** a state machine or tables; anything else is a system */ what?: "states" | "data"; dir: "LR" | "TB"; nodes: Node[]; edges: Edge[]; groups: { id: string; label: string; parent?: string }[] }
export interface Step { from: string; to: string; label: string; reply?: boolean; /** "loop: every hour", shown above it */ inside?: string; note?: boolean }
export interface Sequence { type: "sequence"; actors: { id: string; label: string }[]; steps: Step[] }
export type Drawing = Flow | Sequence;

/** Labels may hold <br/>, quotes, entities, and icon codes. */
export const tidy = (s: string) => s.trim().replace(/^["'`]+|["'`]+$/g, "").replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "").replace(/\\n/g, "\n").replace(/#quot;|&quot;/g, "\"").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/#(\d+);/g, (_, n) => String.fromCharCode(Number(n))).replace(/\bfa[bsr]?:fa-[\w-]+\s*/g, "").replace(/\*\*|__/g, "").split("\n").map((l) => l.trim()).filter(Boolean).join("\n");

export function parse(src: string): Drawing | null {
  const lines = src.replace(/^\s*---\n[\s\S]*?\n---\s*\n/, "").replace(/%%\{[\s\S]*?\}%%/g, "").split("\n").map((l) => l.replace(/%%.*$/, "").trim()).filter(Boolean), head = lines.shift() ?? "";
  try {
    const d = /^(flowchart|graph)\b/i.test(head) ? flow(head, lines) : /^sequenceDiagram/i.test(head) ? sequence(lines) : /^stateDiagram/i.test(head) ? state(lines) : /^erDiagram/i.test(head) ? er(lines) : null;
    return d && (d.type === "flow" ? d.nodes.length > 1 : d.steps.length > 0) ? d : null;
  } catch { return null; }
}

// ---- flowcharts
const OPEN: [string, string, Shape][] = [["([", "])", "round"], ["[[", "]]", "box"], ["[(", ")]", "store"], ["(((", ")))", "round"], ["((", "))", "round"], ["{{", "}}", "box"], ["[/", "/]", "box"], ["[\\", "\\]", "box"], ["[/", "\\]", "box"], ["[\\", "/]", "box"], [">", "]", "box"], ["{", "}", "choice"], ["[", "]", "box"], ["(", ")", "round"]];
const TEXTED = /^\s*[<ox]?(--|==|-\.)\s*(?:"([^"]*)"|([^\s>|=.\-"][^|]*?))\s*(?:--+|==+|\.+-)([>ox])?\s*/;           // A -- label --> B
const LINK = /^\s*[<ox]?(--+|==+|-\.+-?|~~~+)(>|[ox](?=\s))?\s*(?:\|\s*("[^"]*"|[^|]*)\s*\|)?\s*/;                        // A --> B, A -->|label| B

function flow(head: string, lines: string[]): Flow {
  const nodes = new Map<string, Node>(), edges: Edge[] = [], groups: Flow["groups"] = [], stack: string[] = [], dir = /\b(LR|RL)\b/.test(head) ? "LR" : "TB";
  const see = (id: string, label?: string, shape?: Shape) => { const n = nodes.get(id); if (!n) nodes.set(id, { id, label: label ?? id, shape: shape ?? "box", group: stack.at(-1) }); else { if (label !== undefined) { n.label = label; n.shape = shape!; } if (!n.group && stack.length) n.group = stack.at(-1); } return id; };
  const node = (s: string): [string, string] | null => {
    const m = s.match(/^\s*([A-Za-z0-9_][\w.-]*?)(?=\s|$|[[({>&;]|:::|@\{|--|==|-\.|~~~)/); if (!m) return null; let rest = s.slice(m[0].length); const id = m[1];
    for (const [a, b, shape] of OPEN) {
      if (!rest.startsWith(a)) continue; const quoted = rest.slice(a.length).match(/^\s*"([^"]*)"\s*/), from = a.length + (quoted ? quoted[0].length : 0), end = rest.indexOf(b, from); if (end < 0 || (quoted && end !== from)) continue;
      see(id, tidy(quoted ? quoted[1] : rest.slice(a.length, end)) || id, shape); rest = rest.slice(end + b.length); return [id, rest.replace(/^:::[\w-]+/, "")];
    }
    const at = rest.match(/^@\{([^}]*)\}/); if (at) { const l = at[1].match(/label:\s*"([^"]*)"/); see(id, l ? tidy(l[1]) : undefined, /shape:\s*(cyl|db|database)/.test(at[1]) ? "store" : /shape:\s*(diam|decision)/.test(at[1]) ? "choice" : "box"); return [id, rest.slice(at[0].length)]; }
    see(id); return [id, rest.replace(/^:::[\w-]+/, "")];
  };
  const many = (s: string): [string[], string] | null => { const ids: string[] = []; for (;;) { const n = node(s); if (!n) return null; ids.push(n[0]); s = n[1]; const and = s.match(/^\s*&\s*/); if (!and) return [ids, s]; s = s.slice(and[0].length); } };
  for (const line of lines.flatMap((l) => (/["[({|]/.test(l) ? [l.replace(/;\s*$/, "")] : l.split(";")))) {
    if (/^(classDef|class|style|linkStyle|click|direction|accTitle|accDescr)\b/.test(line) || !line.trim()) continue;
    const sub = line.match(/^subgraph\s+(.*)$/i); if (sub) { const m = sub[1].match(/^([\w.-]+)\s*\[(.*)\]\s*$/) ?? [null, sub[1].replace(/\W+/g, "_") || `g${groups.length}`, sub[1]], id = /^[\w.-]+$/.test(sub[1]) ? sub[1] : m[1]!; groups.push({ id, label: tidy(m[2] ?? id), parent: stack.at(-1) }); stack.push(id); continue; }
    if (/^end$/i.test(line)) { stack.pop(); continue; }
    let left = many(line); if (!left) continue;
    for (;;) {
      const plain = left[1].match(LINK), texted = plain && /^(--|==|-\.)$/.test(plain[1]) && !plain[2] ? left[1].match(TEXTED) : null, m = texted ?? plain; if (!m || !m[0].trim()) break; const right = many(left[1].slice(m[0].length)); if (!right) break;
      const label = tidy((texted ? m[2] ?? m[3] : m[3]) ?? "") || undefined, dashed = m[1].startsWith("-."), head = texted ? m[4] : m[2];
      if (!m[1].startsWith("~")) for (const a of left[0]) for (const b of right[0]) edges.push({ from: a, to: b, label, dashed: dashed || undefined, plain: !head || undefined });
      left = right;
    }
  }
  // a group used as the end of an arrow stands for its first box; the box Mermaid would invent for it goes away
  const ids = new Set(groups.map((g) => g.id)), first = (id: string): string | undefined => [...nodes.values()].find((n) => n.group === id && !ids.has(n.id))?.id ?? groups.filter((g) => g.parent === id).map((g) => first(g.id)).find(Boolean);
  for (const e of edges) { if (ids.has(e.from)) e.from = first(e.from) ?? e.from; if (ids.has(e.to)) e.to = first(e.to) ?? e.to; }
  for (const id of ids) if (first(id)) nodes.delete(id);
  const used = new Set([...nodes.values()].map((n) => n.group)), kept = groups.filter((g) => used.has(g.id) || groups.some((x) => x.parent === g.id && used.has(x.id)));
  return { type: "flow", dir, nodes: [...nodes.values()], edges: edges.filter((e) => nodes.has(e.from) && nodes.has(e.to)), groups: kept };
}

// ---- sequences
function sequence(lines: string[]): Sequence {
  const actors: Sequence["actors"] = [], steps: Step[] = [], stack: string[] = [], see = (id: string, label?: string) => { const a = actors.find((x) => x.id === id); if (!a) actors.push({ id, label: label ?? id }); else if (label) a.label = label; };
  for (const l of lines) {
    const p = l.match(/^(?:create\s+)?(?:participant|actor)\s+(\S+?)(?:@\{[^}]*\})?(?:\s+as\s+(.+))?$/i); if (p) { see(p[1], p[2] ? tidy(p[2]) : undefined); continue; }
    const b = l.match(/^(loop|alt|opt|par|critical|break|rect)\b\s*(.*)$/i); if (b) { stack.push(b[1].toLowerCase() === "rect" ? "" : `${{ loop: "Repeats", alt: "If", opt: "Only if", par: "At once", critical: "Must finish", break: "Stops if" }[b[1].toLowerCase()]}: ${tidy(b[2])}`.replace(/: $/, "")); continue; }
    const e = l.match(/^(else|and|option)\b\s*(.*)$/i); if (e) { stack[stack.length - 1] = `${e[1].toLowerCase() === "and" ? "At once" : "Otherwise"}: ${tidy(e[2])}`.replace(/: $/, ""); continue; }
    if (/^end$/i.test(l)) { stack.pop(); continue; }
    const n = l.match(/^note\s+(?:over|left of|right of)\s+([^:,]+)(?:,\s*([^:]+))?:\s*(.+)$/i); if (n) { see(n[1].trim()); steps.push({ from: n[1].trim(), to: (n[2] ?? n[1]).trim(), label: tidy(n[3]), note: true }); continue; }
    const m = l.match(/^(.+?)\s*(<<--?>>|--?>>|--?>|--?x|--?\))\s*[+-]?\s*([^:]+?)\s*:\s*(.*)$/); if (m) { const from = m[1].trim(), to = m[3].trim(); see(from); see(to); steps.push({ from, to, label: tidy(m[4]), reply: m[2].startsWith("--") || undefined, inside: [...stack].reverse().find(Boolean) }); }
  }
  for (const s of steps) see(s.to); return { type: "sequence", actors, steps };
}

// ---- states: a flowchart with a start and an end
function state(lines: string[]): Flow {
  const nodes = new Map<string, Node>(), edges: Edge[] = [], groups: Flow["groups"] = [], stack: string[] = []; let dir: Flow["dir"] = "TB", note = false;
  const see = (id: string, end: boolean) => { const key = id === "[*]" ? `${end ? "end" : "start"}:${stack.at(-1) ?? ""}` : id; if (!nodes.has(key)) nodes.set(key, { id: key, label: id === "[*]" ? (end ? "End" : "Start") : id.replace(/_/g, " "), shape: id === "[*]" ? (end ? "end" : "dot") : "round", group: stack.at(-1) }); return key; };
  for (const l of lines) {
    if (note) { if (/^end note$/i.test(l)) note = false; continue; }
    if (/^note\b/i.test(l)) { note = !l.includes(":"); continue; } const d = l.match(/^direction\s+(LR|RL|TB|BT)/i); if (d) { if (!stack.length) dir = /R/i.test(d[1]) ? "LR" : "TB"; continue; } if (/^(classDef|class|hide|--)/.test(l)) continue; if (l === "}") { stack.pop(); continue; }
    const named = l.match(/^state\s+"([^"]+)"\s+as\s+(\w+)\s*(\{)?$/i), group = l.match(/^state\s+(\w+)\s*\{$/i), special = l.match(/^state\s+(\w+)\s+<<(\w+)>>$/i);
    if (group || named?.[3]) { const id = group ? group[1] : named![2]; groups.push({ id, label: group ? id.replace(/_/g, " ") : tidy(named![1]), parent: stack.at(-1) }); nodes.delete(id); stack.push(id); continue; }
    if (named) { nodes.get(see(named[2], false))!.label = tidy(named[1]); continue; } if (special) { nodes.get(see(special[1], false))!.shape = special[2] === "choice" ? "choice" : "box"; continue; }
    const e = l.match(/^(\[\*\]|[\w.-]+)\s*-->\s*(\[\*\]|[\w.-]+)\s*(?::\s*(.*))?$/); if (e) { edges.push({ from: see(e[1], false), to: see(e[2], true), label: e[3] ? tidy(e[3]) : undefined }); continue; }
    const say = l.match(/^([\w.-]+)\s*:\s*(.+)$/); if (say) nodes.get(see(say[1], false))!.label = tidy(say[2]);
  }
  const ids = new Set(groups.map((g) => g.id)), first = (id: string) => [...nodes.values()].find((n) => n.group === id && n.shape !== "dot")?.id ?? [...nodes.values()].find((n) => n.group === id)?.id;
  for (const e of edges) { if (ids.has(e.from)) e.from = first(e.from) ?? e.from; if (ids.has(e.to)) e.to = first(e.to) ?? e.to; } for (const id of ids) if (first(id)) nodes.delete(id);
  return { type: "flow", what: "states", dir, nodes: [...nodes.values()], edges, groups };
}

// ---- tables and how they relate
const MANY = (s: string) => (/[{}]/.test(s) ? "many" : /o/.test(s) ? "0 or 1" : "1");
function er(lines: string[]): Flow {
  const nodes = new Map<string, Node>(), edges: Edge[] = []; let open: Node | null = null, dir: Flow["dir"] = "LR"; const see = (id: string) => { const k = tidy(id); if (!nodes.has(k)) nodes.set(k, { id: k, label: k, shape: "table", fields: [] }); return nodes.get(k)!; };
  for (const l of lines) {
    if (open) { if (l === "}") open = null; else { const f = l.match(/^(\S+)\s+(\S+)\s*(.*)$/); if (f) open.fields!.push([f[2], f[1], f[3].match(/\b(PK|FK|UK)\b/)?.[1] ?? ""]); } continue; }
    const d = l.match(/^direction\s+(\w+)/i); if (d) { dir = /R/i.test(d[1]) ? "LR" : "TB"; continue; }
    const r = l.match(/^("[^"]+"|[\w.-]+)\s*([|}][|o]|[|o]\|)\s*(--|\.\.)\s*([|o][|{]|\|[|o])\s*("[^"]+"|[\w.-]+)\s*(?::\s*(.*))?$/); if (r) { const a = see(r[1]), b = see(r[5]); edges.push({ from: a.id, to: b.id, label: [r[6] ? tidy(r[6]) : "", `${MANY(r[2])} to ${MANY(r[4])}`].filter(Boolean).join("\n"), dashed: r[3] === ".." || undefined, plain: true, ends: [MANY(r[2]), MANY(r[4])] }); continue; }
    const e = l.match(/^("[^"]+"|[\w.-]+)(?:\s*\[([^\]]+)\])?\s*(\{)?\s*(\})?$/); if (e) { const n = see(e[1]); if (e[2]) n.label = tidy(e[2]); if (e[3] && !e[4]) open = n; }
  }
  return { type: "flow", what: "data", dir, nodes: [...nodes.values()], edges, groups: [] };
}

/** what a drawing says, for people who can't see it */
export function inWords(d: Drawing): string { if (d.type === "sequence") { const n = new Map(d.actors.map((a) => [a.id, a.label])); return d.steps.map((s, i) => `${i + 1}. ${n.get(s.from)} to ${n.get(s.to)}: ${s.label}`).join(". "); } const n = new Map(d.nodes.map((x) => [x.id, x.label.replace(/\n/g, " ")])); return d.edges.map((e) => `${n.get(e.from)} to ${n.get(e.to)}${e.label ? ` (${e.label.replace(/\n/g, " ")})` : ""}`).join("; "); }
