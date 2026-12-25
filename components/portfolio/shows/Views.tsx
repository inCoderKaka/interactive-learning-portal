"use client";
// What each kind of preview looks like when it is open. Everything uses the portfolio's own colours and type.
import { useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { ApiAnswer, ApiCall, Page, Pair, Sample, Shot, Show, ShowOf } from "@/lib/portfolio/shows/model";
import { build, curl, pretty, valueOf, type Values } from "@/lib/portfolio/shows/call";
import { embedOf } from "@/lib/portfolio/shows/video";
import { Diagram } from "./Diagram";
import { GridView, Plot } from "./Plot";
import { runCall } from "./run";
import { ShowsCtx } from "./ctx";
import { LooksCtx } from "./draw/ctx";

export const hostOf = (u: string) => { try { return new URL(u).host.replace(/^www\./, ""); } catch { return u; } };
const Copy = ({ text }: { text: string }) => { const [done, setDone] = useState(false); return <button type="button" className="pv-quiet" onClick={() => { void navigator.clipboard?.writeText(text).then(() => { setDone(true); setTimeout(() => setDone(false), 1500); }); }}>{done ? "Copied" : "Copy"}</button>; };

/** a window or a phone around a picture */
export function Frame({ kind, url, children }: { kind: Shot["frame"]; url?: string; children: ReactNode }) {
  if (kind === "plain") return <div className="pv-frame" data-kind="plain">{children}</div>;
  return <div className="pv-frame" data-kind={kind}>{kind === "browser" && <div className="pv-chrome" aria-hidden><i /><i /><i /><span>{url ? hostOf(url) : ""}</span></div>}{children}</div>;
}
const Img = ({ src, alt, eager }: { src: string; alt: string; eager?: boolean }) => (
  // eslint-disable-next-line @next/next/no-img-element -- any https picture the owner adds; next/image would need every host configured
  <img src={src} alt={alt} loading={eager ? "eager" : "lazy"} decoding="async" />
);

function Screens({ s }: { s: ShowOf<"screens"> }) {
  const [at, setAt] = useState(0), i = Math.min(at, s.shots.length - 1), x = s.shots[i], n = s.shots.length, go = (d: number) => setAt((i + d + n) % n), name = (y: Shot, k: number) => y.caption ?? `Screen ${k + 1}`;
  return <div className="pv-screens" onKeyDown={(e) => { if (n > 1 && (e.key === "ArrowRight" || e.key === "ArrowLeft")) { e.preventDefault(); go(e.key === "ArrowRight" ? 1 : -1); } }}>
    <div className="pv-stage" data-phone={x.frame === "phone" ? "" : undefined}><Frame kind={x.frame} url={x.url}><Img key={x.src} src={x.src} alt={name(x, i)} eager /></Frame></div>
    <div className="pv-under"><p>{x.caption}</p>{n > 1 && <span className="pv-turn"><button type="button" aria-label="Previous screen" onClick={() => go(-1)}>←</button><em>{i + 1} of {n}</em><button type="button" aria-label="Next screen" onClick={() => go(1)}>→</button></span>}</div>
    {n > 1 && <ul className="pv-reel">{s.shots.map((y, k) => <li key={k}><button type="button" aria-label={name(y, k)} aria-current={k === i} onClick={() => setAt(k)}><Img src={y.src} alt="" /></button></li>)}</ul>}
  </div>;
}

function Live({ s }: { s: ShowOf<"live"> }) {
  const [on, setOn] = useState(false), [phone, setPhone] = useState(false), own = typeof location !== "undefined" && hostOf(s.url) === hostOf(location.href), can = s.frames && !own;
  return <div className="pv-live">
    <div className="pv-stage" data-phone={phone ? "" : undefined}><Frame kind={phone ? "phone" : "browser"} url={s.url}>{on ? <iframe src={s.url} title={hostOf(s.url)} loading="lazy" referrerPolicy="no-referrer" sandbox="allow-scripts allow-same-origin allow-forms allow-popups" allow="fullscreen" />
      : <div className="pv-poster">{s.poster ? <Img src={s.poster} alt={`${hostOf(s.url)} as it looked when this was added`} eager /> : <span className="pv-host">{hostOf(s.url)}</span>}<div className="pv-poster-go">{can ? <button type="button" className="pv-main" onClick={() => setOn(true)}>Use it here</button> : <a className="pv-main" href={s.url} target="_blank" rel="noreferrer">Open the site ↗</a>}</div></div>}</Frame></div>
    <div className="pv-under"><p>{can ? on ? "This is the real site, running inside this page." : "Loads the real site inside this page." : "This site only opens in a tab of its own."}</p><span className="pv-turn">{can && <button type="button" aria-pressed={phone} onClick={() => setPhone(!phone)}>{phone ? "Desktop size" : "Phone size"}</button>}{can && <a href={s.url} target="_blank" rel="noreferrer">Open in a tab ↗</a>}</span></div>
  </div>;
}

/** JSON with its names picked out */
function Json({ text }: { text: string }) { const parts = useMemo(() => text.split(/("(?:\\.|[^"\\])*"(?=\s*:)|"(?:\\.|[^"\\])*"|\b(?:true|false|null)\b|-?\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b)/g), [text]); return <>{parts.map((p, i) => (i % 2 ? <span key={i} data-t={p[0] === "\"" ? (/^\s*:/.test(parts[i + 1] ?? "") ? "k" : "s") : "n"}>{p}</span> : p))}</>; }
const when = (t: number) => new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

function Call({ s, call, item }: { s: ShowOf<"api">; call: ApiCall; item: string }) {
  const { source } = useContext(ShowsCtx), [values, setValues] = useState<Values>({}), [busy, setBusy] = useState(false), [live, setLive] = useState<ApiAnswer | null>(null), [why, setWhy] = useState(""), [code, setCode] = useState(false);
  const made = useMemo(() => { try { return build(s.base, call, values); } catch { return null; } }, [s.base, call, values]), a = live ?? call.saved ?? null, body = a ? pretty(a.body, a.type) : null;
  const run = async () => { setBusy(true); setWhy(""); try { setLive(await runCall(source, { item, show: s.id, base: s.base }, call, values)); } catch (e) { setLive(null); setWhy((e as Error).message); } setBusy(false); };
  return <div className="pv-api">
    <form onSubmit={(e) => { e.preventDefault(); void run(); }}>
      <p className="pv-line"><b data-m={call.method}>{call.method}</b><code>{made ? made.url.replace(/^https?:\/\//, "") : call.path}</code></p>
      {call.note && <p className="pv-say">{call.note}</p>}
      {call.fields.map((f) => { const v = values[f.key] ?? f.value, set = (x: string) => setValues({ ...values, [f.key]: x }); return <label key={f.key} className="pv-field"><span>{f.label ?? f.key}{!f.open && <em>fixed</em>}</span>{f.type === "choice" ? <select disabled={!f.open} value={v} onChange={(e) => set(e.target.value)}>{f.options?.map((o) => <option key={o}>{o}</option>)}</select> : f.type === "boolean" ? <select disabled={!f.open} value={v === "true" ? "true" : "false"} onChange={(e) => set(e.target.value)}><option>true</option><option>false</option></select> : f.value.length > 60 || f.value.includes("\n") ? <textarea rows={3} readOnly={!f.open} value={v} onChange={(e) => set(e.target.value)} maxLength={2000} /> : <input readOnly={!f.open} inputMode={f.type === "number" ? "decimal" : undefined} value={v} onChange={(e) => set(e.target.value)} maxLength={2000} />}{f.type === "number" && valueOf(f, v) !== v && v !== "" && Number(v) !== Number(valueOf(f, v)) && <small>Needs a number; {f.value} is sent.</small>}</label>; })}
      <div className="pv-send"><button type="submit" className="pv-main" disabled={busy}>{busy ? "Sending…" : "Send request"}</button><button type="button" className="pv-quiet" aria-expanded={code} onClick={() => setCode(!code)}>{code ? "Hide the command" : "As a command"}</button></div>
      {code && made && <div className="pv-term pv-curl"><pre>{curl(made)}</pre><Copy text={curl(made)} /></div>}
    </form>
    <div className="pv-answer" aria-busy={busy}><header aria-live="polite">{a ? <><b data-ok={a.status >= 200 && a.status < 400 ? "" : undefined}>{a.status || "No answer"}</b><span>{a.ms} ms</span><span>{live ? "Just now, live" : `Saved ${a.at ? when(a.at) : "earlier"}`}</span></> : <span>The answer appears here.</span>}{body && <Copy text={body.text} />}</header>
      {why && <p className="pv-why" role="alert">{why}{call.saved ? " This is a saved answer." : ""}</p>}
      {a && /^image\//.test(a.type) && /^data:image\//.test(a.body) ? <Img src={a.body} alt="The picture the API sent back" /> : body && <pre tabIndex={0}>{body.json ? <Json text={body.text} /> : body.text || "(empty)"}</pre>}{a?.cut && <p className="pv-cut">Shortened: the full answer is longer.</p>}</div>
  </div>;
}
function Api({ s, item }: { s: ShowOf<"api">; item: string }) { const [at, setAt] = useState(s.calls[0].id), call = s.calls.find((c) => c.id === at) ?? s.calls[0]; return <>{s.calls.length > 1 && <div className="pv-pick" role="group" aria-label="Examples">{s.calls.map((c) => <button key={c.id} type="button" aria-pressed={c === call} onClick={() => setAt(c.id)}>{c.name}</button>)}</div>}<Call key={call.id} s={s} call={call} item={item} /></>; }

function Results({ s }: { s: ShowOf<"results"> }) {
  return <div className="pv-results">{s.tiles.length > 0 && <dl className="pv-tiles">{s.tiles.map((t, i) => <div key={i}><dt>{t.label}</dt><dd>{t.value}</dd>{t.note && <small>{t.note}</small>}</div>)}</dl>}{s.charts.length > 0 && <div className="pv-plots" data-n={Math.min(2, s.charts.length)}>{s.charts.map((c, i) => <Plot key={i} c={c} />)}</div>}{s.tables.map((g, i) => <GridView key={i} g={g} />)}</div>;
}

export function Markdown({ md, title }: { md: string; title?: string }) {
  const text = useMemo(() => md.replace(/^\s*#\s+.*\n/, (h) => (title && h.replace(/^\s*#\s+/, "").trim().toLowerCase() === title.toLowerCase() ? "" : h)), [md, title]);
  return <div className="pv-md"><ReactMarkdown remarkPlugins={[remarkGfm]} components={{
    pre: ({ children }) => { const c = (children as { props?: { className?: string; children?: unknown } })?.props; return c?.className?.includes("language-mermaid") ? <Diagram code={String(c.children)} /> : <pre className="pv-code" tabIndex={0}>{children}</pre>; },
    a: ({ href, children }) => (/^(https?:|mailto:)/.test(href ?? "") ? <a href={href} target="_blank" rel="noreferrer">{children}</a> : <>{children}</>), // a link inside someone's repo leads nowhere from here
    img: ({ src, alt }) => (typeof src === "string" && src.startsWith("https://") ? <Img src={src} alt={alt ?? ""} /> : null),
    h1: ({ children }) => <h4 className="pv-h1">{children}</h4>, h2: ({ children }) => <h4>{children}</h4>, h3: ({ children }) => <h5>{children}</h5>, h4: ({ children }) => <h6>{children}</h6>,
    table: ({ children }) => <div className="pv-table" tabIndex={0} role="group" aria-label="Table"><table>{children}</table></div>,
  }}>{text}</ReactMarkdown></div>;
}
const LEVEL: Record<Page["level"], string> = { hld: "High level", lld: "In detail", ai: "AI", note: "Notes" };
function Pages({ s }: { s: ShowOf<"design" | "ai"> }) {
  const [at, setAt] = useState(s.pages[0].id), p = s.pages.find((x) => x.id === at) ?? s.pages[0], top = useRef<HTMLDivElement>(null), levels = [...new Set(s.pages.map((x) => x.level))], i = s.pages.indexOf(p), next = s.pages[i + 1], go = (id: string) => { setAt(id); top.current?.scrollIntoView({ block: "start" }); };
  if (s.pages.length === 1) return <Markdown md={p.md} title={p.title} />;
  return <div className="pv-doc" ref={top}><nav aria-label="Pages">{levels.map((l) => <div key={l}>{levels.length > 1 && <span>{LEVEL[l]}</span>}{s.pages.filter((x) => x.level === l).map((x) => <button key={x.id} type="button" aria-current={x === p ? "page" : undefined} onClick={() => go(x.id)}>{x.title}</button>)}</div>)}</nav><div><h4 className="pv-h1">{p.title}</h4><Markdown md={p.md} title={p.title} />{next && <button type="button" className="pv-next" onClick={() => go(next.id)}><small>Next</small>{next.title} →</button>}</div></div>;
}

function Piece({ x }: { x: Sample }) { return x.type === "image" ? <Img src={x.value} alt="" /> : x.type === "audio" ? <audio controls preload="none" src={x.value} /> : x.type === "code" ? <pre tabIndex={0}>{x.value}</pre> : <blockquote>{x.value}</blockquote>; }
/** two pictures of the same thing: drag the line between them */
function Wipe({ p }: { p: Pair }) { const [at, setAt] = useState(50), l = p.labels ?? ["Before", "After"]; return <div className="pv-wipe" style={{ "--at": `${at}%` } as never}><Img src={p.after.value} alt={l[1]} /><div aria-hidden><Img src={p.before.value} alt="" /></div><i aria-hidden /><span>{l[0]}</span><span>{l[1]}</span><input type="range" min={0} max={100} value={at} onChange={(e) => setAt(Number(e.target.value))} aria-label={`Compare: ${l[0]} on the left, ${l[1]} on the right`} /></div>; }
function Example({ s }: { s: ShowOf<"example"> }) {
  return <div className="pv-pairs">{s.pairs.map((p, i) => <section key={i}>{p.title && <h4>{p.title}</h4>}{p.before.type === "image" && p.after.type === "image" ? <Wipe p={p} /> : <div className="pv-pair"><div><small>{p.labels?.[0] ?? "In"}</small><Piece x={p.before} /></div><span aria-hidden>→</span><div><small>{p.labels?.[1] ?? "Out"}</small><Piece x={p.after} /></div></div>}{p.note && <p className="pv-say">{p.note}</p>}</section>)}</div>;
}

function Terminal({ s }: { s: ShowOf<"terminal"> }) {
  const [n, setN] = useState<number | null>(null), end = useRef<HTMLSpanElement>(null), playing = n !== null && n < s.runs.length; // null: everything is there, which is also what print and readers get
  useEffect(() => { if (!playing) return; const id = setTimeout(() => setN((x) => (x === null ? x : x + 1)), 1100); end.current?.scrollIntoView({ block: "nearest" }); return () => clearTimeout(id); }, [playing, n]);
  return <><div className="pv-term"><pre tabIndex={0}>{s.runs.slice(0, n ?? undefined).map((r, i) => <span key={i} className="pv-run"><b><i aria-hidden>$ </i>{r.cmd}</b>{r.out && `\n${r.out}`}{"\n"}</span>)}{playing && <span ref={end} className="pv-run"><b><i aria-hidden>$ </i>{s.runs[n!].cmd}</b><u aria-hidden /></span>}</pre></div>
    <div className="pv-under"><p>Recorded output, not a live shell.</p><span className="pv-turn">{s.runs.length > 1 && <button type="button" onClick={() => setN(playing ? null : 0)}>{playing ? "Show it all" : "Replay"}</button>}</span></div></>;
}
function Video({ s }: { s: ShowOf<"video"> }) {
  const e = embedOf(s.url), [on, setOn] = useState(false), poster = s.poster ?? e.poster;
  if (e.kind === "file") return <div className="pv-stage"><video controls preload="metadata" poster={s.poster} src={s.url} /></div>;
  if (e.kind === "link") return <p className="pv-say"><a className="pv-main" href={s.url} target="_blank" rel="noreferrer">Watch on {hostOf(s.url)} ↗</a></p>;
  return <div className="pv-stage"><div className="pv-video">{on ? <iframe src={e.src} title="Video" allow="autoplay; fullscreen; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" sandbox="allow-scripts allow-same-origin allow-popups allow-presentation" /> : <button type="button" onClick={() => setOn(true)}>{poster && <Img src={poster} alt="" eager />}<span className="pv-main">Play the video</span></button>}</div></div>;
}

/** the pages in the looks chosen for this preview, and otherwise in the portfolio's */
function Drawn({ s }: { s: ShowOf<"design" | "ai"> }) { const all = useContext(LooksCtx), looks = useMemo(() => ({ ...all, ...s.looks }), [all, s.looks]); return <LooksCtx.Provider value={looks}><Pages s={s} /></LooksCtx.Provider>; }

export function ShowView({ s, item }: { s: Show; item: string }) {
  return <div className="pv-view" data-kind={s.kind}>{s.note && <p className="pv-lead">{s.note}</p>}{s.kind === "screens" ? <Screens s={s} /> : s.kind === "live" ? <Live s={s} /> : s.kind === "api" ? <Api s={s} item={item} /> : s.kind === "results" ? <Results s={s} /> : s.kind === "design" || s.kind === "ai" ? <Drawn s={s} /> : s.kind === "example" ? <Example s={s} /> : s.kind === "terminal" ? <Terminal s={s} /> : <Video s={s} />}</div>;
}
