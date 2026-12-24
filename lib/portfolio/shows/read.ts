// Turns what a project already has into previews, without AI: Markdown docs with their diagrams, tables of results, training
// logs, notebooks, an OpenAPI file, README pictures and terminal sessions. Pure functions; sources.ts does the fetching.
import YAML from "yaml";
import { readCall, readGrid, sid, type ApiCall, type Chart, type Grid, type Page, type Run, type Show, type Tile } from "./model.ts";
import { parse } from "./mermaid.ts";
import { embedOf } from "./video.ts";

export interface Doc { name: string; text: string; /** where relative links in it start from */ base?: string }
export interface Picture { src: string; name: string; alt?: string }
export interface Found { show: Show; /** where it came from, in words */ from: string }

// ---- secrets. A portfolio is public, so anything that looks like a key never gets into one, nor into a prompt
const SECRETS = [/-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?(-----END [A-Z ]*PRIVATE KEY-----|$)/g, /\b(sk|pk|rk)[-_](live|test|proj|ant|or)?[-_]?[A-Za-z0-9_-]{16,}/g, /\b(AKIA|ASIA)[A-Z0-9]{16}\b/g, /\bAIza[\w-]{30,}/g, /\bgh[pousr]_[A-Za-z0-9]{30,}/g, /\bgithub_pat_\w{40,}/g, /\bxox[abprs]-[\w-]{10,}/g, /\bhf_[A-Za-z0-9]{30,}/g, /\beyJ[\w-]{10,}\.[\w-]{10,}\.[\w-]{10,}/g, /\b(postgres(ql)?|mysql|mongodb(\+srv)?|redis|amqp):\/\/[^\s:@/]+:[^\s@]+@[^\s"'`)]+/gi, /((?:api[_-]?key|secret|token|password|passwd)["']?\s*[:=]\s*["']?)(?!\{\{|<|\$|your|xxx|\*|\.\.\.|null|true|false)[A-Za-z0-9_\-/+]{20,}/gi];
export const noSecrets = (s: string) => SECRETS.reduce((t, r) => t.replace(r, (all, g1) => (typeof g1 === "string" && /[:=]/.test(g1) ? `${g1}[removed]` : "[removed]")), s);

// ---- Markdown
export const front = (md: string): { data: Record<string, unknown>; body: string } => { const m = md.match(/^\uFEFF?---\r?\n([\s\S]*?)\r?\n---\r?\n/); if (!m) return { data: {}, body: md }; let data: unknown; try { data = YAML.parse(m[1]); } catch { /* not YAML after all */ } return { data: data && typeof data === "object" ? (data as Record<string, unknown>) : {}, body: md.slice(m[0].length) }; };
interface Part { level: number; title: string; body: string; trail: string[] }
const plain = (s: string) => s.replace(/!\[[^\]]*\]\([^)]*\)/g, "").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/[*_`#]/g, "").replace(/<[^>]+>/g, "").replace(/[\p{Extended_Pictographic}\uFE0F]/gu, "").replace(/\s+/g, " ").trim();
/** A document by its headings; a # inside a code block is not a heading. */
export function parts(md: string): Part[] {
  const out: Part[] = [{ level: 0, title: "", body: "", trail: [] }], trail: { level: number; title: string }[] = []; let fence = "";
  for (const line of md.split(/\r?\n/)) { const f = line.match(/^\s*(```+|~~~+)/)?.[1]; if (f) { if (!fence) fence = f[0]; else if (f[0] === fence) fence = ""; } const h = !fence && !f && line.match(/^(#{1,4})\s+(.+?)\s*#*$/); if (h) { const level = h[1].length, title = plain(h[2]); while (trail.length && trail.at(-1)!.level >= level) trail.pop(); out.push({ level, title, body: "", trail: trail.map((t) => t.title) }); trail.push({ level, title }); } else out.at(-1)!.body += `${line}\n`; }
  return out.filter((p) => p.title || p.body.trim());
}
const cells = (l: string) => l.trim().replace(/^\||\|$/g, "").split(/(?<!\\)\|/).map((c) => plain(c.replace(/\\\|/g, "|")).replace(/^~~|~~$/g, ""));
export function tables(md: string): { cols: string[]; rows: string[][]; bold?: number }[] {
  const out: { cols: string[]; rows: string[][]; bold?: number }[] = [], ls = md.split(/\r?\n/);
  for (let i = 0; i + 2 < ls.length; i++) if (ls[i].includes("|") && /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/.test(ls[i + 1]) && ls[i + 1].includes("-")) { const cols = cells(ls[i]), rows: string[][] = []; let k = i + 2, bold: number | undefined; for (; k < ls.length && ls[k].includes("|"); k++) { const raw = ls[k].trim().replace(/^\||\|$/g, "").split(/(?<!\\)\|/); if (raw.filter((c) => /\*\*.+\*\*/.test(c)).length > raw.length / 2) bold = bold === undefined ? rows.length : -1; rows.push(cells(ls[k])); } if (rows.length) out.push({ cols, rows, ...(bold !== undefined && bold >= 0 ? { bold } : {}) }); i = k; }
  return out;
}
const RESULT = /\b(result|benchmark|eval|evaluation|metric|performance|accuracy|comparison|score|latency|ablation|experiment|speed|quantiz|loss)/i, NUMERIC = /^[~<>≈±+−-]?\s*[$€₹]?\s*\d[\d.,]*\s*(%|[a-zA-Z/µ×]{0,8})(\s*[(±].*)?$/;
const isResult = (t: { cols: string[]; rows: string[][] }, about: string) => { const n = t.rows.flatMap((r) => r.slice(1)), share = n.filter((c) => NUMERIC.test(c)).length / (n.length || 1); return share > 0.55 || (share > 0.25 && RESULT.test(`${about} ${t.cols.join(" ")}`)); };

const AI = /\b(ai|llm|agent|agents|agentic|rag|retrieval|prompt|prompts|model|models|embedding|inference|training|fine-?tun\w*|neural|transformer|ml)\b/i, LLD = /\b(lld|low[- ]level|in detail|internals?|schema|data model|class(es)?|sequence|state machine|tables?|endpoints?|contracts?)\b/i, HLD = /\b(hld|high[- ]level|architecture|system design|overview|design|how it works|components?|data flow|infrastructure|deployment)\b/i;
/** Which kind of page something is, judged by its name first and its drawings second. */
export function levelOf(name: string, title: string, md: string): Page["level"] {
  const n = `${name.replace(/[/_.-]+/g, " ")} ${title}`; if (AI.test(n) && !/\bdata model/i.test(n)) return "ai"; if (LLD.test(n)) return "lld"; if (HLD.test(n)) return "hld"; return /```mermaid\s+(sequenceDiagram|erDiagram|classDiagram|stateDiagram)/.test(md) ? "lld" : /```mermaid/.test(md) ? "hld" : "note";
}
const tidyMd = (md: string, base?: string) => noSecrets(md).replace(/<!--[\s\S]*?-->|\{\/\*[\s\S]*?\*\/\}/g, "").replace(/^\s*(import|export)\s.+from\s.+$/gm, "").replace(/!\[([^\]]*)\]\(([^)\s]+)[^)]*\)/g, (_, alt: string, src: string) => { const u = absolute(src, base); return u && !BADGE.test(u) ? `![${alt}](${u})` : ""; }).replace(/<\/?(details|summary|div|p|br|center|a|img|picture|source|h\d)\b[^>]*>/gi, "").replace(/\n{3,}/g, "\n\n").trim();
const BADGE = /shields\.io|badge|\.svg(\?|$)|travis-ci|codecov|star-history|contrib\.rocks/i;
export const absolute = (src: string, base?: string): string | undefined => { try { const u = new URL(src, base); return u.protocol === "https:" ? u.href : undefined; } catch { return undefined; } };

const PAGE = 14_000;
/** What isn't built must not be shown as if it were. */
const LATER = /\b(planned|proposal|proposed|future|roadmap|not (yet )?built|to-?do|coming soon|next steps|where .+ going)\b/i, later = (p: Part) => LATER.test(p.title) || p.trail.some((t) => LATER.test(t));
/** One page while it is short enough, else one for each heading, and again inside a section that is still too long. */
function split(ps: Part[], name: string): { title: string; md: string }[] {
  const text = (l: Part[], top: number) => l.map((p) => `${p.level > top && p.title ? `${"#".repeat(Math.max(2, p.level - top + 1))} ${p.title}\n` : ""}${p.body}`).join(""), size = ps.reduce((n, p) => n + p.body.length, 0), deeper = ps.slice(1).map((p) => p.level); if (size <= PAGE || !deeper.length) return [{ title: name, md: text(ps, ps[0]?.level ?? 0) }];
  const top = Math.min(...deeper), groups: Part[][] = []; for (const p of ps) if (p.level === top || !groups.length) groups.push([p]); else groups.at(-1)!.push(p);
  return groups.flatMap((g, i) => (i === 0 && g[0].level !== top && g.reduce((n, p) => n + p.body.trim().length, 0) < 200 ? [] : split(g, g[0].level === top ? g[0].title : name)));
}
/** The design pages in a document: all of it when it is a design document, else only the sections with a drawing. */
export function designPages(d: Doc): Page[] {
  const { body } = front(d.text), ps = parts(body), h1 = ps.find((p) => p.level === 1)?.title, file = d.name.split("/").at(-1)!.replace(/\.\w+$/, ""), nice = h1 || file.replace(/[-_]+/g, " ").replace(/^\w/, (c) => c.toUpperCase()), readme = /^readme$/i.test(file), whole = !readme && (HLD.test(d.name.replace(/[/_.-]+/g, " ")) || LLD.test(d.name.replace(/[/_.-]+/g, " ")) || /\b(ai|arch)\b/i.test(d.name.replace(/[/_.-]+/g, " ")) || /```mermaid/.test(body));
  const page = (title: string, md: string): Page | null => { const text = tidyMd(md, d.base); return text.length > 60 ? { id: sid(), title: title.slice(0, 60), level: levelOf(d.name, title, md), md: text } : null; };
  if (whole) { const all = split(ps.filter((p) => !later(p)), nice), drawn = all.filter((g) => /```mermaid/.test(g.md)); return (drawn.length ? drawn : all).slice(0, 10).flatMap((g) => page(g.title.replace(/^[\d.]+\s+/, ""), g.md) ?? []); }
  return ps.filter((p) => !later(p) && /```mermaid/.test(p.body)).flatMap((p) => page(p.title || nice, p.body) ?? []);
}

/** "$ command" lines and what they printed. */
export function sessions(md: string): Run[] {
  const out: Run[] = [];
  for (const [, code] of md.matchAll(/```(?:console|shell-session|terminal|bash|sh|shell|text)?\s*\n([\s\S]*?)```/g)) { if (!/^\s*\$ \S/m.test(code)) continue; let run: Run | undefined; for (const l of noSecrets(code).split(/\r?\n/)) { const c = l.match(/^\s*\$ (.+)$/); if (c) { run = { cmd: c[1].trim(), out: "" }; out.push(run); } else if (run) run.out += `${run.out ? "\n" : ""}${l}`; } }
  return out.map((r) => ({ cmd: r.cmd, out: r.out.trimEnd() })).filter((r) => r.out).slice(0, 8);
}

export function readmePictures(d: Doc): Picture[] {
  const out: Picture[] = [], add = (src: string, alt: string) => { const u = absolute(src, d.base); if (u && !BADGE.test(u) && /\.(png|jpe?g|webp|gif|avif)(\?|$)|user-images|user-attachments/i.test(u) && !/logo|icon|avatar|banner/i.test(`${u.split("/").at(-1)} ${alt}`) && !out.some((p) => p.src === u)) out.push({ src: u, name: u.split("/").at(-1)!.split("?")[0], alt: plain(alt) || undefined }); };
  for (const m of d.text.matchAll(/!\[([^\]]*)\]\(([^)\s]+)[^)]*\)|<img\b[^>]*>/g)) if (m[2]) add(m[2], m[1]); else { const src = m[0].match(/\bsrc=["']([^"']+)/)?.[1]; if (src) add(src, m[0].match(/\balt=["']([^"']*)/)?.[1] ?? ""); }
  return out.slice(0, 12);
}

// ---- numbers
const nice = (k: string) => { const s = k.replace(/[/_]+/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").trim(); return /^(val|train|test|eval) /i.test(s) ? s.replace(/^val\b/i, "Validation").replace(/^train\b/i, "Training").replace(/^test\b/i, "Test").replace(/^eval\b/i, "Evaluation") : s.replace(/^\w/, (c) => c.toUpperCase()); };
const STEP = /^(global_?)?(step|epoch|iter(ation)?s?|batch|time|day|date|x)$/i, SKIP = /^(total_flos|epoch|step|.*_per_second|.*runtime.*|lr|learning_rate|grad_norm)$/i, isNum = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x);
const short = (n: number) => (Number.isInteger(n) ? n.toLocaleString("en-US") : Math.abs(n) >= 100 ? n.toFixed(1) : String(+n.toPrecision(3)));
const thin = (p: [number, number][], most = 240) => (p.length <= most ? p : p.filter((_, i) => i % Math.ceil(p.length / most) === 0 || i === p.length - 1));
/** Columns of numbers against a step: things measured alike (losses together, accuracies together) share a chart, because a chart has one scale. */
function curves(x: string, xs: number[], cols: Record<string, (number | null)[]>): Chart[] {
  const by = new Map<string, { name: string; points: [number, number][] }[]>(); for (const [k, v] of Object.entries(cols)) { const points = thin(v.flatMap((y, i): [number, number][] => (y !== null && isNum(xs[i]) ? [[xs[i], +y.toPrecision(5)]] : []))); if (points.length < 2) continue; const what = k.replace(/^(train|val|valid|validation|test|eval)[\s/_-]*/i, "").replace(/[\s/_-]*(train|val|test|eval)$/i, "").toLowerCase() || "value"; by.set(what, [...(by.get(what) ?? []), { name: nice(k), points }]); }
  return [...by].map(([what, s]): Chart => { const v = s.find((q) => /valid|eval|test/i.test(q.name)), low = v && /loss|error|perplex/i.test(what) ? v.points.reduce((a, b) => (b[1] < a[1] ? b : a)) : undefined; return { title: s.length > 1 ? nice(what) : s[0].name, kind: "line", x: nice(x), series: s.slice(0, 6), ...(low && low[0] !== v!.points.at(-1)![0] ? { mark: { x: low[0], label: `Best ${short(low[1])}` } } : {}) }; }).slice(0, 4);
}
function rowsToShow(rows: Record<string, unknown>[], title: string): { charts: Chart[]; tables: Grid[] } {
  const keys = [...new Set(rows.flatMap((r) => Object.keys(r)))], x = keys.find((k) => STEP.test(k) && rows.filter((r) => isNum(r[k])).length > 2), nums = keys.filter((k) => k !== x && !SKIP.test(k) && rows.some((r) => isNum(r[k])));
  if (x && nums.length && rows.length > 3) { const got = rows.filter((r) => isNum(r[x])); return { charts: curves(x, got.map((r) => r[x] as number), Object.fromEntries(nums.map((k) => [k, got.map((r) => (isNum(r[k]) ? (r[k] as number) : null))]))), tables: [] }; }
  const cols = keys.filter((k) => rows.some((r) => typeof r[k] !== "object" && r[k] !== undefined)).slice(0, 8), grid = cols.length > 1 && rows.length <= 40 ? readGrid({ title, cols: cols.map(nice), rows: rows.map((r) => cols.map((c) => (isNum(r[c]) ? short(r[c] as number) : String(r[c] ?? "")))) }) : null; return { charts: [], tables: grid ? [grid] : [] };
}
type Numbers = { tiles: Tile[]; charts: Chart[]; tables: Grid[] };
/** Results in a JSON file: a Hugging Face trainer state, columns of a run, rows of a run, or a flat set of scores. */
export function fromJson(text: string, title: string): Numbers | null {
  let j: unknown; try { j = JSON.parse(text); } catch { const ls = text.trim().split(/\r?\n/); try { j = ls.length > 1 ? ls.slice(0, 5000).map((l) => JSON.parse(l)) : null; } catch { return null; } }
  if (!j || typeof j !== "object") return null; const none: Numbers = { tiles: [], charts: [], tables: [] }, o = j as Record<string, unknown>, objects = (x: unknown): x is Record<string, unknown>[] => Array.isArray(x) && x.length > 0 && x.every((r) => r && typeof r === "object" && !Array.isArray(r));
  if (objects(o.log_history)) return { ...none, ...rowsToShow(o.log_history, title) }; if (objects(j)) return { ...none, ...rowsToShow(j, title) }; if (Array.isArray(j)) return null;
  const lists = Object.entries(o).filter((e): e is [string, number[]] => Array.isArray(e[1]) && e[1].length > 2 && e[1].every((v) => isNum(v) || v === null));
  if (lists.length) { const n = Math.max(...lists.map((l) => l[1].length)), x = lists.find(([k]) => STEP.test(k)), xs = x ? x[1] : Array.from({ length: n }, (_, i) => i + 1), charts = curves(x?.[0] ?? "Step", xs, Object.fromEntries(lists.filter((l) => l !== x && !SKIP.test(l[0]) && l[1].length === xs.length))); if (charts.length) return { ...none, charts }; }
  const flat = Object.entries(o).filter((e): e is [string, number] => isNum(e[1]) && !SKIP.test(e[0])); // {accuracy: 0.93, f1: 0.91}
  const groups = Object.entries(o).filter((e): e is [string, Record<string, unknown>] => !!e[1] && typeof e[1] === "object" && !Array.isArray(e[1]) && Object.values(e[1]).some(isNum)); // {base: {loss: 3.9}, int8: {loss: 3.9}}
  const g = groups.length > 1 ? rowsToShow(groups.map(([k, v]) => ({ name: nice(k), ...Object.fromEntries(Object.entries(v).filter(([, y]) => typeof y !== "object")) })), title).tables : []; const tiles = flat.slice(0, 6).map(([k, v]) => ({ label: nice(k), value: short(v) }));
  return tiles.length || g.length ? { ...none, tiles, tables: g } : null;
}
export function csvRows(text: string): string[][] { const sep = text.split("\n")[0].includes("\t") ? "\t" : text.split("\n")[0].includes(";") && !text.split("\n")[0].includes(",") ? ";" : ",", out: string[][] = [[]]; let q = false, c = ""; for (let i = 0; i < text.length; i++) { const x = text[i]; if (q) { if (x === '"') { if (text[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += x; } else if (x === '"') q = true; else if (x === sep) { out.at(-1)!.push(c.trim()); c = ""; } else if (x === "\n") { out.at(-1)!.push(c.trim()); c = ""; out.push([]); } else if (x !== "\r") c += x; } out.at(-1)!.push(c.trim()); return out.filter((r) => r.some(Boolean)); }
export function fromCsv(text: string, title: string): Numbers | null { const [head, ...rows] = csvRows(text); if (!rows.length || head.length < 2) return null; const r = rowsToShow(rows.slice(0, 5000).map((c) => Object.fromEntries(head.map((h, i) => [h || `Column ${i + 1}`, c[i] === "" || c[i] === undefined ? undefined : Number.isFinite(Number(c[i])) ? Number(c[i]) : c[i]]))), title); return r.charts.length || r.tables.length ? { tiles: [], ...r } : null; }
/** Whatever was pasted or uploaded: Markdown tables, JSON or CSV. */
export function numbersIn(text: string, title: string): Numbers | null { const t = text.trim(); if (/^[[{]/.test(t)) return fromJson(t, title); const md = tables(t); if (md.length) return { tiles: [], charts: [], tables: md.flatMap((x) => readGrid({ title, cols: x.cols, rows: x.rows, best: x.bold }) ?? []) }; return fromCsv(t, title); }
/** The scores in a Hugging Face model card's header. */
export function modelIndex(data: Record<string, unknown>): Tile[] { const list = (x: unknown) => (Array.isArray(x) ? x : []) as Record<string, unknown>[]; return list(data["model-index"]).flatMap((m) => list(m.results)).flatMap((r) => list(r.metrics).flatMap((x) => (isNum(x.value) || typeof x.value === "string" ? [{ label: String(x.name ?? x.type ?? "Score"), value: isNum(x.value) ? short(x.value) : String(x.value), note: String((r.dataset as { name?: string })?.name ?? "") || undefined }] : []))).slice(0, 6); }

// ---- an API described by an OpenAPI file: the calls anyone may make, reading first
export function fromOpenApi(text: string, live?: string): { base: string; calls: ApiCall[] } | null {
  let d: Record<string, unknown>; try { d = YAML.parse(text) as typeof d; } catch { return null; } if (!d || typeof d !== "object" || !d.paths || !(d.openapi || d.swagger)) return null;
  const servers = (d.servers as { url?: string }[] | undefined)?.map((s) => s.url ?? "") ?? (d.host ? [`https://${d.host}${d.basePath ?? ""}`] : []), at = servers.find((s) => /^https:\/\//.test(s) && !/localhost|example\.(com|org)|\{/.test(s)) ?? (live && servers[0]?.startsWith("/") ? new URL(servers[0], live).href : live); if (!at) return null;
  const ref = (x: unknown): Record<string, unknown> => { const r = (x as { $ref?: string })?.$ref; if (!r) return (x ?? {}) as Record<string, unknown>; let v: unknown = d; for (const k of r.replace(/^#\//, "").split("/")) v = (v as Record<string, unknown>)?.[k.replace(/~1/g, "/").replace(/~0/g, "~")]; return (v ?? {}) as Record<string, unknown>; };
  const calls: ApiCall[] = [], locked = Array.isArray(d.security) && d.security.length > 0;
  for (const [path, item] of Object.entries(d.paths as Record<string, Record<string, unknown>>)) {
    const op = item?.get as Record<string, unknown> | undefined; if (!op) continue; const sec = op.security as unknown[] | undefined; if (sec ? sec.length > 0 && !sec.some((s) => s && Object.keys(s as object).length === 0) : locked) continue;
    const ps = [...((item.parameters as unknown[]) ?? []), ...((op.parameters as unknown[]) ?? [])].map(ref), query: Record<string, string> = {}, sample = (p: Record<string, unknown>) => { const s = ref(p.schema), v = p.example ?? s.example ?? s.default ?? (s.enum as unknown[])?.[0]; return v === undefined ? "" : String(v); };
    const fields = ps.filter((p) => p.in === "path" || (p.in === "query" && (p.required || sample(p)))).map((p) => { const s = ref(p.schema), key = String(p.name).replace(/[^\w-]/g, "_"); if (p.in === "query") query[String(p.name)] = `{{${key}}}`; return { key, label: nice(String(p.name)), value: sample(p), type: s.enum ? "choice" : s.type === "integer" || s.type === "number" ? "number" : s.type === "boolean" ? "boolean" : "text", options: (s.enum as unknown[])?.map(String), open: true }; });
    if (fields.some((f) => !f.value)) continue; // nothing sensible to send
    const c = readCall({ name: String(op.summary ?? op.operationId ?? path).slice(0, 60), method: "GET", path: path.replace(/\{([^}]+)\}/g, (_, k: string) => `{{${k.replace(/[^\w-]/g, "_")}}}`), query, fields }); if (c) calls.push(c);
  }
  return calls.length ? { base: at.replace(/\/+$/, ""), calls: calls.slice(0, 6) } : null;
}

/** A Jupyter notebook: its words, its printed output and its pictures. */
export function fromNotebook(text: string): { md: string; pictures: Picture[] } | null {
  let nb: { cells?: { cell_type?: string; source?: string | string[]; outputs?: { data?: Record<string, string | string[]>; text?: string | string[] }[] }[] }; try { nb = JSON.parse(text); } catch { return null; } if (!Array.isArray(nb.cells)) return null;
  const join = (x: unknown) => (Array.isArray(x) ? x.join("") : typeof x === "string" ? x : ""), pictures: Picture[] = [], md: string[] = []; let title = "";
  for (const c of nb.cells) { const s = join(c.source); if (c.cell_type === "markdown") { md.push(s); title = parts(s).filter((p) => p.title).at(-1)?.title ?? title; continue; } if (c.cell_type !== "code") continue; for (const o of c.outputs ?? []) { const png = join(o.data?.["image/png"]).replace(/\s/g, ""); if (png) pictures.push({ src: `data:image/png;base64,${png}`, name: `figure-${pictures.length + 1}.png`, alt: title || undefined }); const t = join(o.text) || join(o.data?.["text/plain"]); if (t.trim() && !png) md.push(`\`\`\`text\n${t.slice(0, 1500).replace(/```/g, "")}\n\`\`\``); } }
  return { md: noSecrets(md.join("\n\n")), pictures: pictures.slice(0, 12) };
}

/** Everything these documents can show as they are. */
export function findShows(docs: Doc[], o: { live?: string; pictures?: Picture[]; label?: string } = {}): Found[] {
  const out: Found[] = [], pages: { p: Page; from: string }[] = [], n: Numbers = { tiles: [], charts: [], tables: [] }, from = new Set<string>(), runs: Run[] = [], ran = new Set<string>(), pics: Picture[] = [...(o.pictures ?? [])], videos: string[] = []; let api: { got: { base: string; calls: ApiCall[] }; from: string } | undefined;
  for (const d of docs) {
    const title = d.name.split("/").at(-1)!.replace(/\.\w+$/, "").replace(/[-_]+/g, " "), add = (x: Numbers | null) => { if (!x) return; n.tiles.push(...x.tiles); n.charts.push(...x.charts); n.tables.push(...x.tables); from.add(d.name); };
    if (/\.(ya?ml|json)$/i.test(d.name) && /["']?(openapi|swagger)["']?\s*:/.test(d.text.slice(0, 2000))) { const got = fromOpenApi(d.text, o.live); if (got && !api) api = { got, from: d.name }; continue; }
    if (/\.(json|jsonl)$/i.test(d.name)) { add(fromJson(d.text, nice(title))); continue; } if (/\.(csv|tsv)$/i.test(d.name)) { add(fromCsv(d.text, nice(title))); continue; } if (!/\.(md|mdx|markdown|txt|ipynb)$/i.test(d.name) && /\.\w{2,5}$/.test(d.name)) continue;
    const { data, body } = front(d.text); n.tiles.push(...modelIndex(data)); for (const p of designPages(d)) pages.push({ p, from: d.name });
    for (const p of parts(body)) for (const t of tables(p.body)) if (isResult(t, [...p.trail, p.title].join(" "))) { const g = readGrid({ title: p.title || nice(title), cols: t.cols, rows: t.rows, best: t.bold }); if (g && n.tables.length < 6) { n.tables.push(g); from.add(d.name); } }
    const s = sessions(body); if (s.length) { runs.push(...s); ran.add(d.name); } pics.push(...readmePictures(d).filter((p) => !pics.some((q) => q.src === p.src))); for (const [u] of body.matchAll(/https:\/\/(?:www\.)?(?:youtube\.com\/watch\?v=|youtu\.be\/|loom\.com\/share\/|vimeo\.com\/)[\w?=&-]+/g)) if (embedOf(u).kind === "frame" && !videos.includes(u)) videos.push(u);
  }
  const names = (s: Iterable<string>) => { const a = [...s]; return a.length > 3 ? `${a.slice(0, 3).join(", ")} and ${a.length - 3} more` : a.join(", "); }, put = (show: Show, f: string) => out.push({ show: { ...show, from: f.slice(0, 300) }, from: f });
  if (pics.length) put({ id: sid(), kind: "screens", shots: pics.slice(0, 12).map((p) => ({ src: p.src, caption: p.alt, frame: "plain" as const })) }, o.label ?? "Pictures in the documents");
  if (o.live) put({ id: sid(), kind: "live", url: o.live, frames: false }, o.live); if (api) put({ id: sid(), kind: "api", ...api.got }, api.from);
  if (n.tiles.length + n.charts.length + n.tables.length) put({ id: sid(), kind: "results", tiles: n.tiles.slice(0, 8), charts: n.charts.slice(0, 6), tables: n.tables.slice(0, 6) }, names(from));
  const order = { hld: 0, ai: 1, lld: 2, note: 3 }, own = pages.filter((x) => x.p.level !== "ai"), ai = pages.filter((x) => x.p.level === "ai"); own.sort((a, b) => order[a.p.level] - order[b.p.level]);
  if (own.length) put({ id: sid(), kind: "design", pages: own.slice(0, 10).map((x) => x.p) }, names(new Set(own.map((x) => x.from)))); if (ai.length) put({ id: sid(), kind: "ai", pages: ai.slice(0, 10).map((x) => x.p) }, names(new Set(ai.map((x) => x.from))));
  if (runs.length) put({ id: sid(), kind: "terminal", runs: runs.slice(0, 8) }, names(ran)); if (videos[0]) put({ id: sid(), kind: "video", url: videos[0] }, videos[0]);
  return out;
}
/** Every drawing in a page must be one we can draw; one that isn't stays as code only if its owner wrote it. */
export const badDrawings = (md: string) => [...md.matchAll(/```mermaid\s*\n([\s\S]*?)```/g)].filter((m) => !parse(m[1])).map((m) => m[0]);
