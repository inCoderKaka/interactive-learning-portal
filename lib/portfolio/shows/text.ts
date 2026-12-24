// The plain-text forms the studio edits: a chart or a table as CSV, a terminal session as "$ command" lines, and an API
// example pasted as a curl command. Pure, both ways.
import { csvRows } from "./read.ts";
import { SECRET_HEADER, sid, type ApiCall, type ApiField, type Chart, type Grid, type Run } from "./model.ts";

const cell = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s), line = (r: (string | number)[]) => r.map((v) => cell(String(v))).join(",");
export const gridText = (g: Pick<Grid, "cols" | "rows">) => [g.cols, ...g.rows].map(line).join("\n");
export function gridOf(text: string): Pick<Grid, "cols" | "rows"> | null { const [cols, ...rows] = csvRows(text); return cols?.length && rows.length ? { cols, rows: rows.map((r) => cols.map((_, i) => r[i] ?? "")) } : null; }
export function chartText(c: Chart): string { const xs = [...new Set(c.series.flatMap((s) => s.points.map((p) => p[0])))].sort((a, b) => a - b), by = c.series.map((s) => new Map(s.points)); return [line([c.x ?? (c.names ? "Name" : "x"), ...c.series.map((s) => s.name)]), ...xs.map((x) => line([c.kind === "bar" ? c.names?.[x] ?? x : x, ...by.map((m) => m.get(x) ?? "")]))].join("\n"); }
/** First column: the steps of a line, or the names of the bars. Each other column is a series. */
export function chartOf(text: string, kind: Chart["kind"]): Pick<Chart, "series" | "names" | "x"> | string {
  const [head, ...rows] = csvRows(text); if (!head || head.length < 2 || !rows.length) return "Two columns at least: a name or a step, then a number.";
  const xs = rows.map((r) => Number(r[0])), bad = rows.findIndex((r, i) => (kind === "line" && (r[0] === "" || !Number.isFinite(xs[i]))) || r.slice(1).some((v) => v !== "" && !Number.isFinite(Number(v)))); if (bad >= 0) return `Line ${bad + 2} has something that isn't a number.`;
  const series = head.slice(1).map((name, k) => ({ name: name || `Series ${k + 1}`, points: rows.flatMap((r, i): [number, number][] => (r[k + 1] === undefined || r[k + 1] === "" ? [] : [[kind === "bar" ? i : xs[i], Number(r[k + 1])]])) })).filter((s) => s.points.length); if (!series.length) return "No numbers in it yet."; if (kind === "line" && series.every((s) => s.points.length < 2)) return "A line needs two points at least.";
  return { series, x: head[0] || undefined, names: kind === "bar" ? rows.map((r) => r[0]) : undefined };
}
export const runsText = (r: Run[]) => r.map((x) => `$ ${x.cmd}${x.out ? `\n${x.out}` : ""}`).join("\n\n");
export function runsOf(text: string): Run[] { const out: Run[] = []; for (const l of text.split(/\r?\n/)) { const c = l.match(/^\$ ?(.*)$/); if (c) out.push({ cmd: c[1], out: "" }); else if (out.length) { const r = out.at(-1)!; r.out += `${r.out ? "\n" : ""}${l}`; } } return out.map((r) => ({ cmd: r.cmd.trim(), out: r.out.replace(/\s+$/, "") })).filter((r) => r.cmd); }

/** the {{gaps}} of a request, each with a field: known ones keep their settings, ones no longer used go */
export function fieldsFor(c: Pick<ApiCall, "path" | "query" | "headers" | "body" | "fields">): ApiField[] { const text = [c.path, ...Object.values(c.query), ...Object.values(c.headers), c.body ?? ""].join("\n"), keys = [...new Set([...text.matchAll(/\{\{\s*([\w-]+)\s*\}\}/g)].map((m) => m[1]))]; return keys.map((key) => c.fields.find((f) => f.key === key) ?? { key, value: "", type: "text", open: true }); }

/** A curl command as an example. Keys and cookies are left behind and named, because the example will be public. */
export function fromCurl(text: string): { base: string; call: ApiCall; left: string[] } | null {
  const words: string[] = []; for (const m of text.replace(/\\\r?\n/g, " ").matchAll(/\$?'((?:[^'\\]|\\.|'\\'')*)'|"((?:[^"\\]|\\.)*)"|(\S+)/g)) words.push(m[1] !== undefined ? m[1].replace(/'\\''/g, "'") : m[2] !== undefined ? m[2].replace(/\\(["\\$`])/g, "$1") : m[3]); if (words[0] !== "curl") return null;
  let url = "", method = "", body: string | undefined; const headers: Record<string, string> = {}, left: string[] = [];
  for (let i = 1; i < words.length; i++) { const w = words[i]; if (w === "-X" || w === "--request") method = words[++i] ?? ""; else if (w === "-H" || w === "--header") { const [, k, v] = (words[++i] ?? "").match(/^([^:]+):\s*(.*)$/) ?? []; if (!k) continue; if (SECRET_HEADER.test(k.trim())) left.push(k.trim()); else headers[k.trim()] = v; } else if (/^(-d|--data(-raw|-binary|-ascii)?|--json)$/.test(w)) { body = words[++i]; if (w === "--json") headers["Content-Type"] = "application/json"; } else if (w === "--url") url = words[++i] ?? ""; else if (/^(-u|--user|-b|--cookie)$/.test(w)) { left.push(w === "-u" || w === "--user" ? "the password" : "the cookie"); i++; } else if (/^(-o|--output|-m|--max-time|-A|--user-agent|-e|--referer|--connect-timeout)$/.test(w)) i++; else if (!w.startsWith("-") && !url) url = w; }
  let u: URL; try { u = new URL(/^https?:/.test(url) ? url : `https://${url}`); } catch { return null; } const query: Record<string, string> = {}; u.searchParams.forEach((v, k) => { if (/^(api_?key|key|token|access_token|secret|password)$/i.test(k)) left.push(k); else query[k] = v; });
  const path = decodeURI(u.pathname) || "/"; return { base: u.origin, call: { id: sid(), name: path.split("/").filter(Boolean).at(-1) ?? "Example", method: (method || (body !== undefined ? "POST" : "GET")).toUpperCase() === "POST" ? "POST" : "GET", path, query, headers, body, fields: [] }, left };
}
