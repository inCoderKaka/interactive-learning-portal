// Turning a saved API example and a visitor's values into one request. The owner fixes the address, the path and which
// values may change; a visitor's value can only ever fill a {{gap}}, so it can't point the request somewhere else.
import type { ApiCall, ApiField } from "./model.ts";

export type Values = Record<string, string>;
export interface Built { url: string; method: "GET" | "POST"; headers: Record<string, string>; body?: string }

/** The value used for a field: the visitor's when the field is open to them and it fits, the owner's otherwise. */
export function valueOf(f: ApiField, given?: string): string {
  if (!f.open || given === undefined) return f.value;
  const v = given.slice(0, 2000);
  if (f.type === "number") return v.trim() !== "" && Number.isFinite(Number(v)) ? String(Number(v)) : f.value;
  if (f.type === "boolean") return v === "true" ? "true" : "false";
  if (f.type === "choice") return f.options?.includes(v) ? v : f.value;
  return v;
}
const GAP = /\{\{\s*([\w-]+)\s*\}\}/g;
const fill = (s: string, by: Map<string, string>, wrap: (v: string) => string = (v) => v) => s.replace(GAP, (all, k: string) => (by.has(k) ? wrap(by.get(k)!) : all));

export function build(base: string, call: ApiCall, given: Values = {}): Built {
  const by = new Map(call.fields.map((f) => [f.key, valueOf(f, given[f.key])])), root = new URL(base);
  // "." and ".." survive encoding and would climb out of the owner's path
  const url = new URL(root.origin + root.pathname.replace(/\/+$/, "") + fill(call.path, by, (v) => { const x = encodeURIComponent(v); return /^\.{1,2}$/.test(x) ? "%20" : x; }));
  if (url.origin !== root.origin) throw new Error("That path leaves the API's address.");
  for (const [k, v] of Object.entries(call.query)) { const x = fill(v, by); if (x !== "") url.searchParams.set(k, x); }
  const headers = Object.fromEntries(Object.entries(call.headers).map(([k, v]) => [k, v.replace(/[\r\n]/g, " ")]));
  let body: string | undefined;
  if (call.method === "POST" && call.body) { body = fillBody(call, by); if (!Object.keys(headers).some((h) => /^content-type$/i.test(h))) headers["Content-Type"] = "application/json"; }
  return { url: url.href, method: call.method, headers, body };
}
/** In a JSON body a gap on its own becomes a real number or true/false; inside a longer text it stays text. */
function fillBody(call: ApiCall, by: Map<string, string>): string {
  const type = new Map(call.fields.map((f) => [f.key, f.type]));
  let tree: unknown; try { tree = JSON.parse(call.body!); } catch { return fill(call.body!, by); }
  const walk = (x: unknown): unknown => {
    if (typeof x === "string") { const one = x.match(/^\{\{\s*([\w-]+)\s*\}\}$/); if (one && by.has(one[1])) { const v = by.get(one[1])!, t = type.get(one[1]); return t === "number" ? Number(v) : t === "boolean" ? v === "true" : v; } return fill(x, by); }
    if (Array.isArray(x)) return x.map(walk); if (x && typeof x === "object") return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, walk(v)])); return x;
  };
  return JSON.stringify(walk(tree));
}
const q = (s: string) => `'${s.replace(/'/g, `'\\''`)}'`;
export function curl(b: Built): string { return [`curl ${b.method === "POST" ? "-X POST " : ""}${q(b.url)}`, ...Object.entries(b.headers).map(([k, v]) => `-H ${q(`${k}: ${v}`)}`), ...(b.body ? [`-d ${q(b.body)}`] : [])].join(" \\\n  "); }
/** JSON laid out for reading; anything else as it came. */
export function pretty(body: string, type = ""): { text: string; json: boolean } { if (/json/i.test(type) || /^\s*[[{]/.test(body)) try { return { text: JSON.stringify(JSON.parse(body), null, 2), json: true }; } catch { /* cut short, or not JSON after all */ } return { text: body, json: false }; }
