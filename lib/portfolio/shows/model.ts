// Project previews (req9, 2026-12-25): what a project can show beside its words. Each one is a "show" of one kind, kept on
// the project's item (PItem.shows) so that versions, variants and copies carry it along. The kinds are the admin's to offer
// (lib/looks/catalogue.ts, "project-preview"). Everything here is public once the portfolio is shared: no keys, ever.
import type { PItem, PortfolioContent, PSection } from "../model.ts";
import { readLooks, type Looks } from "./drawings.ts";

export const SHOW_KINDS = ["screens", "live", "api", "results", "design", "ai", "example", "terminal", "video"] as const;
export type ShowKind = (typeof SHOW_KINDS)[number];

interface Base { id: string; kind: ShowKind; title?: string; note?: string; hidden?: boolean; /** where it was read from, for the owner */ from?: string }
export interface Shot { src: string; caption?: string; frame: "browser" | "phone" | "plain"; url?: string }
export interface ApiField { key: string; label?: string; value: string; type: "text" | "number" | "boolean" | "choice"; options?: string[]; /** visitors may change it */ open: boolean }
export interface ApiAnswer { status: number; ms: number; type: string; body: string; cut?: boolean; at: number }
export interface ApiCall { id: string; name: string; method: "GET" | "POST"; path: string; query: Record<string, string>; headers: Record<string, string>; body?: string; fields: ApiField[]; note?: string; saved?: ApiAnswer }
export interface Tile { label: string; value: string; note?: string }
export interface Series { name: string; points: [number, number][] }
export interface Chart { title: string; kind: "line" | "bar"; x?: string; y?: string; series: Series[]; /** bar charts: the name of each x */ names?: string[]; mark?: { x: number; label: string } }
export interface Grid { title: string; cols: string[]; rows: string[][]; /** the row to point at */ best?: number }
export interface Page { id: string; title: string; level: "hld" | "lld" | "ai" | "note"; md: string }
export interface Sample { type: "text" | "code" | "image" | "audio"; value: string }
export interface Pair { title?: string; before: Sample; after: Sample; labels?: [string, string]; note?: string }
export interface Run { cmd: string; out: string }

export type Show =
  | (Base & { kind: "screens"; shots: Shot[] })
  | (Base & { kind: "live"; url: string; frames: boolean; poster?: string })
  | (Base & { kind: "api"; base: string; calls: ApiCall[] })
  | (Base & { kind: "results"; tiles: Tile[]; charts: Chart[]; tables: Grid[] })
  | (Base & { kind: "design"; pages: Page[]; /** drawings that look different here than in the rest of the portfolio */ looks?: Looks })
  | (Base & { kind: "ai"; pages: Page[]; looks?: Looks })
  | (Base & { kind: "example"; pairs: Pair[] })
  | (Base & { kind: "terminal"; runs: Run[] })
  | (Base & { kind: "video"; url: string; poster?: string });
export type ShowOf<K extends ShowKind> = Extract<Show, { kind: K }>;

export const SHOW_NAME: Record<ShowKind, string> = { screens: "Screens", live: "Live site", api: "Try the API", results: "Results", design: "System design", ai: "AI architecture", example: "Input and output", terminal: "Terminal", video: "Video" };
export const nameOf = (s: Pick<Show, "kind" | "title">) => s.title?.trim() || SHOW_NAME[s.kind];

export const LIMIT = { shows: 9, shots: 12, calls: 8, pages: 10, md: 40_000, points: 400, series: 6, rows: 40, answer: 20_000, runs: 12, pairs: 6 } as const;
let seq = 0;
export const sid = () => `v${Date.now().toString(36)}${(seq++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;

// ---- reading what was saved or proposed: anything of the wrong shape is dropped, never shown half-broken
const str = (x: unknown, max = 400) => (typeof x === "string" ? x : typeof x === "number" ? String(x) : "").slice(0, max);
const opt = (x: unknown, max?: number) => str(x, max).trim() || undefined;
const list = (x: unknown) => (Array.isArray(x) ? x : []) as Record<string, unknown>[];
/** only addresses a browser can safely open or load */
export const webUrl = (x: unknown): string | undefined => { const s = str(x, 2000).trim(); if (!s) return undefined; try { const u = new URL(s); return u.protocol === "https:" || u.protocol === "http:" ? u.href : undefined; } catch { return undefined; } };
/** pictures must come over https; the built-in sample uses the site's own files */
const picture = (x: unknown) => { const s = str(x, 2000); return /^\/(?!\/)[\w./-]+$/.test(s) ? s : webUrl(s)?.startsWith("https:") ? webUrl(s) : undefined; };
const num = (x: unknown) => (typeof x === "number" ? x : typeof x === "string" && x.trim() ? Number(x) : NaN);
const words = (x: unknown, max = 2000) => (Array.isArray(x) ? x : []).map((v) => str(v, max));
const record = (x: unknown): Record<string, string> => (x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).slice(0, 20).map(([k, v]) => [k.slice(0, 80), str(v, 1000)])) : {});
/** Header names that carry a secret. A portfolio is public, so these can't be part of a request. */
export const SECRET_HEADER = /^(authorization|proxy-authorization|cookie|x-?(api|auth|access|secret)-?(key|token)?|api-?key|.*(secret|token|password).*)$/i;

function sample(x: unknown): Sample | null {
  const o = (x ?? {}) as Record<string, unknown>, type = (["text", "code", "image", "audio"] as const).find((t) => t === o.type) ?? "text", value = type === "image" || type === "audio" ? picture(o.value) : str(o.value, 8000);
  return value ? { type, value } : null;
}
export function readChart(x: Record<string, unknown>): Chart | null {
  const names = words(x.names, 60).slice(0, 24), kind = x.kind === "bar" ? "bar" : "line";
  const series = list(x.series).slice(0, LIMIT.series).map((s) => ({ name: str(s.name, 60) || "Value", points: (Array.isArray(s.points) ? s.points : []).map((p: unknown) => (Array.isArray(p) ? [num(p[0]), num(p[1])] : [NaN, NaN]) as [number, number]).filter((p) => Number.isFinite(p[0]) && Number.isFinite(p[1])).slice(0, LIMIT.points) })).filter((s) => s.points.length > (kind === "line" ? 1 : 0));
  const mark = x.mark as { x?: unknown; label?: unknown } | undefined;
  return series.length ? { title: str(x.title, 120), kind, x: opt(x.x, 60), y: opt(x.y, 60), series, ...(kind === "bar" && names.length ? { names } : {}), ...(mark && Number.isFinite(num(mark.x)) ? { mark: { x: num(mark.x), label: str(mark.label, 60) } } : {}) } : null;
}
export function readGrid(x: Record<string, unknown>): Grid | null {
  const cols = words(x.cols, 80).slice(0, 10), rows = (Array.isArray(x.rows) ? x.rows : []).slice(0, LIMIT.rows).map((r: unknown) => { const c = words(r, 240).slice(0, cols.length); return [...c, ...Array<string>(cols.length - c.length).fill("")]; });
  const best = num(x.best); return cols.length && rows.length ? { title: str(x.title, 120), cols, rows, ...(Number.isInteger(best) && best >= 0 && best < rows.length ? { best } : {}) } : null;
}
export function readCall(x: Record<string, unknown>): ApiCall | null {
  const path = str(x.path, 600).trim(); if (!path.startsWith("/")) return null;
  const a = x.saved as Partial<ApiAnswer> | undefined;
  return {
    id: str(x.id, 40) || sid(), name: str(x.name, 80) || path, method: x.method === "POST" ? "POST" : "GET", path, query: record(x.query), body: x.method === "POST" ? opt(x.body, 8000) : undefined, note: opt(x.note, 400),
    headers: Object.fromEntries(Object.entries(record(x.headers)).filter(([k]) => /^[\w-]+$/.test(k) && !SECRET_HEADER.test(k))),
    fields: list(x.fields).slice(0, 12).flatMap((f) => { const key = str(f.key, 40); return /^[\w-]+$/.test(key) ? [{ key, label: opt(f.label, 80), value: str(f.value, 2000), type: (["number", "boolean", "choice"] as const).find((t) => t === f.type) ?? "text", options: f.type === "choice" ? words(f.options, 120).slice(0, 30) : undefined, open: f.open !== false } as ApiField] : []; }),
    ...(a && typeof a.body === "string" ? { saved: { status: num(a.status) || 0, ms: Math.round(num(a.ms) || 0), type: str(a.type, 120), body: a.body.slice(0, LIMIT.answer), cut: !!a.cut || a.body.length > LIMIT.answer || undefined, at: num(a.at) || 0 } } : {}),
  };
}

/** One saved or proposed preview, checked. null when there is nothing in it to show. */
export function readShow(x: unknown): Show | null {
  if (!x || typeof x !== "object") return null; const o = x as Record<string, unknown>, kind = SHOW_KINDS.find((k) => k === o.kind); if (!kind) return null;
  const base = { id: str(o.id, 40) || sid(), title: opt(o.title, 60), note: opt(o.note, 400), hidden: o.hidden === true || undefined, from: opt(o.from, 300) };
  switch (kind) {
    case "screens": { const shots = list(o.shots).slice(0, LIMIT.shots).flatMap((s) => { const src = picture(s.src); return src ? [{ src, caption: opt(s.caption, 200), frame: (["phone", "plain"] as const).find((f) => f === s.frame) ?? "browser", url: webUrl(s.url) } as Shot] : []; }); return { ...base, kind, shots }; }
    case "live": { const url = webUrl(o.url); return url ? { ...base, kind, url, frames: o.frames === true, poster: picture(o.poster) } : null; }
    case "api": { const b = webUrl(o.base); return b ? { ...base, kind, base: b.replace(/\/+$/, ""), calls: list(o.calls).slice(0, LIMIT.calls).flatMap((c) => readCall(c) ?? []) } : null; }
    case "results": return { ...base, kind, tiles: list(o.tiles).slice(0, 8).flatMap((t) => (str(t.value) ? [{ label: str(t.label, 80), value: str(t.value, 40), note: opt(t.note, 140) }] : [])), charts: list(o.charts).slice(0, 6).flatMap((c) => readChart(c) ?? []), tables: list(o.tables).slice(0, 6).flatMap((t) => readGrid(t) ?? []) };
    case "design": case "ai": return { ...base, kind, ...(readLooks(o.looks) && { looks: readLooks(o.looks) }), pages: list(o.pages).slice(0, LIMIT.pages).flatMap((p) => { const md = str(p.md, LIMIT.md); return md.trim() ? [{ id: str(p.id, 40) || sid(), title: str(p.title, 80) || "Overview", level: (["hld", "lld", "ai", "note"] as const).find((l) => l === p.level) ?? (kind === "ai" ? "ai" : "hld"), md }] : []; }) };
    case "example": return { ...base, kind, pairs: list(o.pairs).slice(0, LIMIT.pairs).flatMap((p) => { const before = sample(p.before), after = sample(p.after), l = words(p.labels, 40); return before && after ? [{ title: opt(p.title, 120), before, after, note: opt(p.note, 300), ...(l.length === 2 ? { labels: [l[0], l[1]] as [string, string] } : {}) }] : []; }) };
    case "terminal": return { ...base, kind, runs: list(o.runs).slice(0, LIMIT.runs).flatMap((r) => (str(r.cmd) ? [{ cmd: str(r.cmd, 600), out: str(r.out, 6000) }] : [])) };
    case "video": { const url = webUrl(o.url); return url ? { ...base, kind, url, poster: picture(o.poster) } : null; }
  }
}
export const readShows = (x: unknown): Show[] | undefined => { const seen = new Set<string>(), all = (Array.isArray(x) ? x : []).flatMap((s) => readShow(s) ?? []).slice(0, LIMIT.shows).map((s) => { const id = seen.has(s.id) ? sid() : s.id; seen.add(id); return { ...s, id }; }); return all.length ? all : undefined; };

/** Is there anything in it for a visitor? A preview just added in the editor starts empty. */
export function filled(s: Show): boolean {
  switch (s.kind) {
    case "screens": return s.shots.length > 0; case "api": return s.calls.length > 0 && !!webUrl(s.base); case "live": case "video": return !!webUrl(s.url); case "results": return s.tiles.length + s.charts.length + s.tables.length > 0;
    case "design": case "ai": return s.pages.length > 0; case "example": return s.pairs.length > 0; case "terminal": return s.runs.length > 0;
  }
}
/** what a visitor can open on a project, in the owner's order */
export const showsOf = (it: Pick<PItem, "shows">) => (it.shows ?? []).filter((s) => !s.hidden && filled(s));

/** the picture for a project's cover: the owner's own, else the first screenshot or poster */
export function coverOf(it: Pick<PItem, "shows" | "image">): string | undefined {
  if (it.image) return it.image; const all = showsOf(it), sc = all.find((s) => s.kind === "screens") as ShowOf<"screens"> | undefined;
  return (sc?.shots.find((x) => x.frame !== "phone") ?? sc?.shots[0])?.src ?? all.map((s) => ("poster" in s ? s.poster : undefined)).find(Boolean);
}

/** Every Mermaid drawing in a set of pages. */
export const drawingsIn = (pages: Page[]) => pages.flatMap((p) => [...p.md.matchAll(/```mermaid\s*\n([\s\S]*?)```/g)].map((m) => m[1]));
/** The first Mermaid drawing in a set of pages. */
export const firstDrawing = (pages: Page[]) => { for (const p of pages) { const m = p.md.match(/```mermaid\s*\n([\s\S]*?)```/); if (m) return m[1]; } return undefined; };

export const eachItem = (c: PortfolioContent, f: (it: PItem) => void) => { const walk = (s: PSection) => { s.items.forEach(f); s.subsections.forEach(walk); }; c.sections.forEach(walk); };
const same = (a?: string, b?: string) => !!a && !!b && a.toLowerCase().replace(/[^a-z0-9]/g, "") === b.toLowerCase().replace(/[^a-z0-9]/g, "");
/** A portfolio written afresh keeps the previews its projects already had in another one: matched by profile fact, link or name. */
export function carryShows(c: PortfolioContent, others: PortfolioContent[]): PortfolioContent {
  const had: PItem[] = []; for (const o of others) eachItem(o, (it) => { if (it.shows?.length) had.push(it); }); if (!had.length) return c;
  const out = structuredClone(c); eachItem(out, (it) => { if (it.kind !== "project" || it.shows?.length) return; const m = had.find((h) => (h.factId && h.factId === it.factId) || same(h.url, it.url)) ?? had.find((h) => same(h.title, it.title)); if (m) it.shows = structuredClone(m.shows); });
  return out;
}

/** What a visitor's browser gets: nothing the owner has hidden, and none of the notes meant for the owner. */
export function forVisitors(c: PortfolioContent): PortfolioContent {
  const walk = (s: PSection): PSection => ({ ...s, items: s.items.filter((i) => !i.hidden).map((i) => (i.shows ? { ...i, shows: i.shows.filter((x) => !x.hidden).map((x) => ({ ...x, from: undefined })) } : i)), subsections: s.subsections.filter((g) => !g.hidden).map(walk) });
  return { ...c, known: undefined, sections: c.sections.filter((s) => !s.hidden).map(walk) };
}
