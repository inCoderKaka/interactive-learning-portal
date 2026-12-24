// Where previews can be made from: a public repository, any public web page, files from the computer, or pasted text. Runs in the
// owner's browser. A source is first a list of what is in it, so its owner picks what may be read; nothing else is opened.
// Private repositories can't be reached from here on purpose: their owner uploads the files they are happy to show.
import { front, fromNotebook, absolute, type Doc, type Picture } from "./read.ts";
import { embedOf } from "./video.ts";

export interface Part { docs: Doc[]; pictures: Picture[] }
export interface Entry { id: string; name: string; size?: number; pick: boolean; load: (signal?: AbortSignal) => Promise<Part> }
export interface Src { id: string; name: string; about?: string; /** its running site, if it has one */ live?: string; entries: Entry[] }
let n = 0; const id = () => `s${(n++).toString(36)}`;

const TEXT = /\.(md|mdx|markdown|txt|csv|tsv|json|jsonl|ya?ml|ipynb)$/i, IMAGE = /\.(png|jpe?g|webp|gif|avif)$/i, SKIP = /(^|\/)(node_modules|vendor|dist|build|\.git|\.next|coverage|third_party|site-packages|__pycache__|fixtures?|locales?|i18n)\//i, DULL = /(package(-lock)?|tsconfig[\w.]*|composer|angular|renovate|vercel|components|manifest|\.eslintrc|\.prettierrc|pnpm-lock|devcontainer|launch|settings)\.(json|ya?ml)$|(^|\/)(license|contributing|code_of_conduct|changelog|security|claude|agents)\b|\.github\/|requirements[\w-]*\.txt$|vocab|tokenizer/i;
const GOOD = /architect|design|hld|lld|system|\bai\b|eval|result|benchmark|metric|report|history|trainer_state|openapi|swagger|quantiz|ablation|experiment/i;
/** notes made on the way: worth listing, not worth ticking */
const DRAFTS = /(^|[/_-])(adr|adrs|decisions?|inputs?|verbatim|sessions?|review|meeting|minutes|retro|worklog|backlog|tickets?|bugs|status|handoff|tracks|req_?\d+)([/_.-]|$)/i;
const rank = (p: string) => (DRAFTS.test(p) ? 5 : /^readme\.(md|mdx|markdown)$/i.test(p) ? 0 : /readme/i.test(p) && !p.includes("/") ? 1 : GOOD.test(p) ? 2 : /^docs?\//i.test(p) ? 3 : 4) + p.split("/").length / 100;

/** one file's text as a document; a notebook also brings its figures */
export function asPart(name: string, text: string, base?: string): Part { if (/\.ipynb$/i.test(name)) { const nb = fromNotebook(text); return { docs: nb?.md ? [{ name: name.replace(/\.ipynb$/i, ".md"), text: nb.md, base }] : [], pictures: nb?.pictures ?? [] }; } return { docs: [{ name, text: text.slice(0, 2_000_000), base }], pictures: [] }; }

async function json<T>(url: string, signal: AbortSignal | undefined, missing: string): Promise<T> {
  const r = await fetch(url, { signal, headers: url.includes("api.github.com") ? { Accept: "application/vnd.github+json" } : {} }).catch((e) => { throw signal?.aborted ? e : new Error("You seem to be offline."); });
  if (r.status === 404 || r.status === 401) throw new Error(missing); if (r.status === 403 || r.status === 429) throw new Error("GitHub allows 60 of these an hour from one network, and they are used up. Try again later, or upload the files."); if (!r.ok) throw new Error(`That address answered ${r.status}.`); return r.json() as Promise<T>;
}
const PRIVATE = "Nothing public there. If it is a private repository, upload the files you want to use instead.";
function repoOf(raw: (path: string) => string, files: { path: string; size?: number }[]): Entry[] {
  const texts = files.filter((f) => TEXT.test(f.path) && !SKIP.test(f.path) && !DULL.test(f.path) && (f.size ?? 0) < (/\.ipynb$/i.test(f.path) ? 6e6 : 1.5e6)).sort((a, b) => rank(a.path) - rank(b.path)).slice(0, 80);
  const pics = files.filter((f) => IMAGE.test(f.path) && !SKIP.test(f.path) && /screen|demo|preview|docs?\/|assets?\/|images?\/|figures?\/|plots?\/|results?\//i.test(f.path) && !/logo|icon|favicon|avatar|badge/i.test(f.path) && (f.size ?? 9e3) > 8000 && (f.size ?? 0) < 6e6).slice(0, 24); let picked = 0;
  return [...texts.map((f): Entry => { const r = rank(f.path), pick = r < 3 && picked < 10; if (pick) picked++; return { id: id(), name: f.path, size: f.size, pick, load: async (signal) => { const x = await fetch(raw(f.path), { signal }); if (!x.ok) throw new Error(`${f.path} answered ${x.status}.`); return asPart(f.path, await x.text(), raw(f.path)); } }; }), ...pics.map((f): Entry => ({ id: id(), name: f.path, size: f.size, pick: /screen|demo|preview/i.test(f.path), load: async () => ({ docs: [], pictures: [{ src: raw(f.path), name: f.path.split("/").at(-1)! }] }) }))];
}
const enc = (p: string) => p.split("/").map(encodeURIComponent).join("/");
async function github(owner: string, repo: string, signal?: AbortSignal): Promise<Src> {
  const r = await json<{ default_branch: string; description: string | null; homepage: string | null; full_name: string }>(`https://api.github.com/repos/${owner}/${repo}`, signal, PRIVATE), t = await json<{ tree: { path: string; type: string; size?: number }[] }>(`https://api.github.com/repos/${owner}/${repo}/git/trees/${encodeURIComponent(r.default_branch)}?recursive=1`, signal, "This repository is empty.");
  return { id: id(), name: r.full_name, about: r.description ?? undefined, live: site(r.homepage), entries: repoOf((p) => `https://raw.githubusercontent.com/${r.full_name}/${enc(r.default_branch)}/${enc(p)}`, t.tree.filter((f) => f.type === "blob")) };
}
async function hugging(kind: "models" | "datasets" | "spaces", name: string, signal?: AbortSignal): Promise<Src> {
  const r = await json<{ siblings?: { rfilename: string }[]; cardData?: { title?: string } }>(`https://huggingface.co/api/${kind}/${name}`, signal, PRIVATE), at = `https://huggingface.co/${kind === "models" ? "" : `${kind}/`}${name}`;
  return { id: id(), name, live: kind === "spaces" ? `https://${name.replace(/[/_.]+/g, "-").toLowerCase()}.hf.space` : undefined, entries: repoOf((p) => `${at}/resolve/main/${enc(p)}`, (r.siblings ?? []).map((f) => ({ path: f.rfilename }))) };
}
const site = (u?: string | null) => { if (!u?.trim()) return undefined; const x = absolute(/^https?:/.test(u) ? u.replace(/^http:/, "https:") : `https://${u}`); return x && !/github\.com|npmjs\.com|pypi\.org/.test(x) ? x : undefined; };

const HEAD = /^\s*(?:%%\{[^]*?\}%%\s*)?(?:flowchart|graph|sequenceDiagram|erDiagram|stateDiagram(?:-v2)?|classDiagram)\b/;
/** Drawings a page builds in the browser from their Mermaid text: that text is still in the page's own data. */
function hidden(doc: Document): { at: string; code: string }[] {
  let all = ""; doc.querySelectorAll("script").forEach((s) => { const t = s.textContent ?? "", m = t.match(/^\s*self\.__next_f\.push\((\[[^]*\])\)\s*;?\s*$/); if (m) { try { const x = JSON.parse(m[1]) as unknown[]; if (typeof x[1] === "string") all += x[1]; } catch { /* not data */ } } else if (s.type === "application/json" || s.id === "__NEXT_DATA__") all += t; });
  const heads = [...doc.querySelectorAll("h1,h2,h3,h4")].map((h) => (h.textContent ?? "").trim()).filter(Boolean), at = heads.map((h) => ({ h, i: all.indexOf(JSON.stringify(h).slice(1, -1)) })).filter((x) => x.i >= 0).sort((a, b) => a.i - b.i), seen = new Set<string>(), out: { at: string; code: string }[] = [];
  for (const m of all.matchAll(/"((?:flowchart|graph|sequenceDiagram|erDiagram|stateDiagram|classDiagram)(?:\\.|[^"\\])*)"/g)) { let code = ""; try { code = JSON.parse(`"${m[1]}"`) as string; } catch { continue; } if (!code.includes("\n") || seen.has(code)) continue; seen.add(code); out.push({ at: at.filter((x) => x.i < m.index).at(-1)?.h ?? "", code }); }
  return out;
}
/** A web page as Markdown, without its menus. */
export function pageText(doc: Document, url: string): string {
  const root = doc.querySelector("article") ?? doc.querySelector("main") ?? doc.body, lines: string[] = []; if (!root) return ""; const tidy = (s: string) => s.replace(/\s+/g, " ");
  const inline = (n: Node): string => { if (n.nodeType === 3) return tidy(n.textContent ?? ""); if (!(n instanceof Element) || /^(script|style|svg|button|noscript|template)$/i.test(n.tagName)) return ""; const t = [...n.childNodes].map(inline).join(""); switch (n.tagName) { case "CODE": return t.trim() ? `\`${t.trim()}\`` : ""; case "STRONG": case "B": return t.trim() ? `**${t.trim()}**` : ""; case "BR": return "\n"; case "IMG": { const u = absolute(n.getAttribute("src") ?? "", url); return u ? `![${n.getAttribute("alt") ?? ""}](${u})` : ""; } case "A": { const u = absolute(n.getAttribute("href") ?? "", url); return u && t.trim() && !n.getAttribute("href")!.startsWith("#") ? `[${t.trim()}](${u})` : t; } default: return t; } };
  const block = (e: Element, depth = 0) => {
    const tag = e.tagName; if (/^(NAV|HEADER|FOOTER|ASIDE|SCRIPT|STYLE|SVG|BUTTON|FORM|NOSCRIPT|TEMPLATE|DIALOG)$/i.test(tag) || e.getAttribute("aria-hidden") === "true") return;
    if (/^H[1-6]$/.test(tag)) { const t = tidy(e.textContent ?? "").replace(/\s*[#¶]\s*$/, "").trim(); if (t) lines.push(`${"#".repeat(Math.min(4, Number(tag[1])))} ${t}`, ""); return; }
    if (tag === "PRE" || e.classList.contains("mermaid")) { const c = (e.textContent ?? "").trim(), lang = HEAD.test(c) ? "mermaid" : e.querySelector("[class*=language-]")?.className.match(/language-([\w-]+)/)?.[1] ?? ""; if (c) lines.push(`\`\`\`${lang}`, c, "```", ""); return; }
    if (tag === "TABLE") { const rows = [...e.querySelectorAll("tr")].map((r) => [...r.children].map((c) => inline(c).replace(/\n/g, " ").replace(/\|/g, "\\|").trim())); if (rows.length > 1) lines.push(`| ${rows[0].join(" | ")} |`, `|${rows[0].map(() => " --- |").join("")}`, ...rows.slice(1).map((r) => `| ${r.join(" | ")} |`), ""); return; }
    if (tag === "UL" || tag === "OL") { [...e.children].forEach((li, i) => { const own = [...li.childNodes].filter((c) => !(c instanceof Element && /^(UL|OL)$/.test(c.tagName))).map(inline).join("").trim(); if (own) lines.push(`${"  ".repeat(depth)}${tag === "OL" ? `${i + 1}.` : "-"} ${own.replace(/\n+/g, " ")}`); li.querySelectorAll(":scope > ul, :scope > ol").forEach((x) => block(x, depth + 1)); }); if (!depth) lines.push(""); return; }
    if (/^(P|BLOCKQUOTE|FIGCAPTION|DT|DD|IMG)$/.test(tag) || ![...e.children].some((c) => /^(P|DIV|SECTION|ARTICLE|MAIN|UL|OL|PRE|TABLE|H[1-6]|FIGURE|BLOCKQUOTE|DL|DETAILS)$/.test(c.tagName))) { const t = inline(e).trim(); if (t) lines.push(tag === "BLOCKQUOTE" ? `> ${t.replace(/\n/g, "\n> ")}` : t, ""); return; } [...e.children].forEach((c) => block(c, depth));
  };
  block(root); if (root.tagName === "HEADER") [...root.children].forEach((c) => block(c)); const h1 = doc.querySelector("h1")?.textContent?.trim(); if (h1 && !lines.some((l) => l.startsWith("# "))) lines.unshift(`# ${tidy(h1)}`, "");
  for (const d of hidden(doc)) { const flat = (s: string) => tidy(s).toLowerCase(), i = d.at ? lines.findIndex((l) => /^#{1,4} /.test(l) && flat(l.replace(/^#+ /, "")) === flat(d.at)) : -1; let to = i < 0 ? lines.length : i + 1; while (i >= 0 && to < lines.length && !/^#{1,4} /.test(lines[to])) to++; lines.splice(to, 0, "```mermaid", d.code.trim(), "```", ""); }
  return lines.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}
async function fetched(url: string, signal?: AbortSignal): Promise<{ html: string; finalUrl: string; contentType: string }> { const r = await fetch("/api/career/fetch", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url, files: true }), signal }), o = (await r.json().catch(() => null)) as { html: string; finalUrl: string; contentType: string; error?: string } | null; if (!r.ok || !o || o.error) throw new Error(o?.error ?? "That address couldn't be read."); return o; }
const DOCS = /architect|design|docs?\b|eval|result|benchmark|how-it-works|system|research|case-stud|technical|report/i;
async function page(url: string, signal?: AbortSignal): Promise<Src> {
  const got = await fetched(url, signal), at = new URL(got.finalUrl), label = (u: URL) => `${u.host.replace(/^www\./, "")}${u.pathname.replace(/\/$/, "")}`;
  if (!/html/i.test(got.contentType) && !/^\s*<(!doctype|html)/i.test(got.html)) { const name = at.pathname.split("/").at(-1) || "file.txt", named = TEXT.test(name) ? name : `${name}${/json/i.test(got.contentType) ? ".json" : /ya?ml/i.test(got.contentType) ? ".yaml" : /csv/i.test(got.contentType) ? ".csv" : ".md"}`; return { id: id(), name: label(at), entries: [{ id: id(), name: named, size: got.html.length, pick: true, load: async () => asPart(named, got.html, got.finalUrl) }] }; }
  const doc = new DOMParser().parseFromString(got.html, "text/html"), text = pageText(doc, got.finalUrl), links = new Map<string, URL>(); doc.querySelectorAll("a[href]").forEach((a) => { const h = absolute(a.getAttribute("href") ?? "", got.finalUrl); if (!h) return; const u = new URL(h); u.hash = ""; u.search = ""; if (u.host === at.host && u.pathname !== at.pathname && DOCS.test(u.pathname) && !/\.(pdf|zip|png|jpg)$/i.test(u.pathname)) links.set(u.href, u); });
  const pageEntry = (u: URL, pick: boolean, load: Entry["load"], size?: number): Entry => ({ id: id(), name: label(u), pick, size, load });
  return { id: id(), name: label(at), about: doc.querySelector('meta[name="description"]')?.getAttribute("content") ?? undefined, live: DOCS.test(at.pathname) ? undefined : got.finalUrl, entries: [pageEntry(at, true, async () => ({ docs: [{ name: `${label(at)}.md`, text, base: got.finalUrl }], pictures: [] }), text.length), ...[...links.values()].slice(0, 20).map((u) => pageEntry(u, /architect|design|eval|result|benchmark/i.test(u.pathname), async (s) => { const g = await fetched(u.href, s); return { docs: [{ name: `${label(u)}.md`, text: pageText(new DOMParser().parseFromString(g.html, "text/html"), g.finalUrl), base: g.finalUrl }], pictures: [] }; }))] };
}

export async function readAddress(input: string, signal?: AbortSignal): Promise<Src> {
  const s = input.trim(), href = /^https?:\/\//i.test(s) ? s : /^[\w.-]+\/[\w.-]+$/.test(s) && !/\.[a-z]{2,}\//i.test(s) ? `https://github.com/${s}` : `https://${s}`; let u: URL; try { u = new URL(href); } catch { throw new Error("That isn't an address. Try one like github.com/you/project."); }
  const h = u.host.replace(/^www\./, ""), p = u.pathname.split("/").filter(Boolean);
  if (h === "github.com") { if (p.length < 2) throw new Error("Give the address of one repository, like github.com/you/project."); if (p[2] === "blob") { const name = p.slice(4).join("/"), raw = `https://raw.githubusercontent.com/${p[0]}/${p[1]}/${p.slice(3).join("/")}`; return { id: id(), name, entries: [{ id: id(), name, pick: true, load: async (sg) => { const r = await fetch(raw, { signal: sg }); if (!r.ok) throw new Error(PRIVATE); return asPart(name, await r.text(), raw); } }] }; } return github(p[0], p[1].replace(/\.git$/, ""), signal); }
  if (h === "huggingface.co" && p.length > 1) return p[0] === "spaces" || p[0] === "datasets" ? hugging(p[0], p.slice(1, 3).join("/"), signal) : hugging("models", p.slice(0, 2).join("/"), signal);
  if (embedOf(u.href).kind === "frame") return { id: id(), name: `Video on ${h}`, entries: [{ id: id(), name: u.href, pick: true, load: async () => ({ docs: [{ name: "video.md", text: u.href }], pictures: [] }) }] };
  return page(u.href, signal);
}
const asData = (f: Blob) => new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = () => no(r.error); r.readAsDataURL(f); });
export function readUploads(files: File[]): { src: Src | null; skipped: string[] } {
  const good = files.filter((f) => (TEXT.test(f.name) && f.size < 8e6) || (/^image\//.test(f.type) && f.size < 20e6)), skipped = files.filter((f) => !good.includes(f)).map((f) => f.name);
  return { skipped, src: good.length ? { id: id(), name: good.length === 1 ? good[0].name : `${good.length} files from your computer`, entries: good.map((f) => { const name = f.webkitRelativePath || f.name; return { id: id(), name, size: f.size, pick: true, load: async () => (/^image\//.test(f.type) ? { docs: [], pictures: [{ src: await asData(f), name: f.name }] } : asPart(name, await f.text())) }; }) } : null };
}
/** Pasted text: what it is shows in how it starts. */
export function readPaste(text: string): Src { const t = text.trim(), name = /^(openapi|swagger)\s*:/m.test(t.slice(0, 400)) ? "pasted.yaml" : /^[[{]/.test(t) ? "pasted.json" : !/^#|```|\|/m.test(t) && t.split("\n").length > 2 && t.split("\n").slice(0, 5).every((l) => l.split(",").length === t.split("\n")[0].split(",").length && l.includes(",")) ? "pasted.csv" : "pasted.md"; return { id: id(), name: front(t).body.split("\n")[0].replace(/^#+\s*/, "").slice(0, 50) || "Pasted text", entries: [{ id: id(), name, size: t.length, pick: true, load: async () => asPart(name, t) }] }; }

export async function loadAll(srcs: Src[], signal?: AbortSignal): Promise<Part & { live?: string; failed: string[] }> {
  const out: Part & { live?: string; failed: string[] } = { docs: [], pictures: [], live: srcs.find((s) => s.live)?.live, failed: [] };
  for (const s of srcs) for (const r of await Promise.all(s.entries.filter((e) => e.pick).map((e) => e.load(signal).catch((x) => { if (signal?.aborted) throw x; out.failed.push(e.name); return null; })))) if (r) { out.docs.push(...r.docs); out.pictures.push(...r.pictures); } return out;
}
