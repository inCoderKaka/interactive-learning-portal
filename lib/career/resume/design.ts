// Your own resume design, read from the PDF you uploaded (req7 follow-up; research in reports/Editing uploaded resume
// PDFs.md). The words become ordinary resume content (so editing, variants and "bring in base updates" work as for any
// resume); the look is kept in one of two ways:
//   pinned  your PDF with its text removed is the page background, and every line is set back at the exact spot it
//           came from, in the matched font. Unchanged lines come out as they were; edited ones take their place.
//           Best for wording changes. Shapes (bullet dots, rules) stay where they were.
//   flow    a design measured from the PDF (fonts, sizes, colours, columns, sidebar, heading style), rendered by one
//           Typst template that flows text freely: for adding bullets, reordering, or anything that needs room.
// Pure module (no aliases) so `node --test` can run it.

import { host, itemView, templateData, type ResumeContent, type TemplateData } from "./model.ts";
import type { Measured, Seg } from "./measure.ts";
import type { DesignFont } from "./fonts.ts";

// ---------------------------------------------------------------- fields: every piece of text, with a stable key

export interface Field { key: string; text: string; hidden: boolean }

/** Every piece of text the resume shows. Keys use item and section ids, so they survive edits, copies and variants. */
export function contentFields(c: ResumeContent): Field[] {
  const out: Field[] = [];
  const h = c.header;
  const add = (key: string, text: string | undefined, hidden = false) => { if (text && text.trim()) out.push({ key, text: text.trim(), hidden }); };
  add("h:name", h.name); add("h:headline", h.headline); add("h:email", h.email); add("h:phone", h.phone); add("h:location", h.location);
  h.links.forEach((l, i) => add(`h:link:${i}`, l.url ? host(l.url) : l.label));
  for (const s of c.sections) {
    const sh = !!s.hidden || !s.items.some((i) => !i.hidden);
    add(`s:${s.id}`, s.title, sh);
    if (s.kind === "skill") {
      const groups = new Map<string, string[]>();
      for (const it of s.items) if (!it.hidden) { const v = itemView("skill", it.data, c.style.dateStyle) as { name: string; group: string }; groups.set(v.group, [...(groups.get(v.group) ?? []), v.name]); }
      for (const [g, names] of groups) add(`g:${s.id}:${g}`, names.join(", "), sh);
      continue;
    }
    for (const it of s.items) {
      const v = itemView(s.kind, it.data, c.style.dateStyle) as Record<string, unknown>;
      const hid = sh || !!it.hidden;
      for (const f of ["title", "org", "location", "dates", "detail", "urlText", "text"]) add(`${it.id}:${f}`, typeof v[f] === "string" ? (v[f] as string) : "", hid);
      ((v.bullets as string[] | undefined) ?? []).forEach((b, i) => add(`${it.id}:b${i}`, b, hid));
      const tags = (v.tags as string[] | undefined) ?? [];
      if (tags.length) add(`${it.id}:tags`, tags.join(", "), hid);
    }
  }
  return out;
}

// ---------------------------------------------------------------- pinned layout

export interface PinStyle { font: string; weight: number; italic: boolean; size: number; color: string }
export type Part = { t: string } | { key: string; orig: string; was: string };
export interface PinRun {
  page: number; x: number; y: number;   // left and baseline, points from the page's top-left
  right: number;                        // right edge as in the PDF
  align: "left" | "right" | "center";
  width: number | null;                 // wrap width (blocks); null = one line
  lines: number; pitch: number;         // lines it had, and the distance between baselines
  avail: number;                        // room to the right before the next thing on the line
  chars: number;                        // characters it had (to guess overflow before compiling)
  style: PinStyle;
  parts: Part[];
}
export interface PinnedLayout { bg: { fileId: string }; pages: { w: number; h: number }[]; runs: PinRun[]; unplaced: string[] }

const isW = (ch: string) => /[\p{L}\p{N}]/u.test(ch);
const norm = (s: string) => [...s.toLowerCase()].filter(isW).join("");

/** Link each piece of content to the runs of text it came from in the PDF. */
export function pinFrom(m: Measured, c: ResumeContent): Omit<PinnedLayout, "bg"> {
  const segs: (Seg & { idx: number })[] = m.pages.flatMap((p) => p.segs).map((s, idx) => ({ ...s, idx }));
  // the whole document as one string of letters and digits, remembering where each came from
  const G: string[] = [], segOf: number[] = [], offOf: number[] = [], wordOf: number[] = [];
  let word = 0;
  for (const s of segs) {
    word++;
    [...s.text].forEach((ch, k) => { if (isW(ch)) { G.push(ch.toLowerCase()); segOf.push(s.idx); offOf.push(k); wordOf.push(word); } else word++; });
  }
  const g = G.join("");
  const claim = new Int32Array(G.length).fill(-1);
  const fields = contentFields(c);
  const segStart = (p: number) => p === 0 || segOf[p - 1] !== segOf[p];
  const segEnd = (p: number) => p === G.length - 1 || segOf[p + 1] !== segOf[p];
  let cursor = 0;
  fields.forEach((f, fi) => {
    const nf = norm(f.text);
    if (nf.length < 2) return;
    let best = -1, bestScore = -1;
    for (let pos = g.indexOf(nf); pos >= 0; pos = g.indexOf(nf, pos + 1)) {
      const end = pos + nf.length - 1;
      if ((pos > 0 && wordOf[pos - 1] === wordOf[pos]) || (end + 1 < G.length && wordOf[end + 1] === wordOf[end])) continue;
      let free = true;
      for (let k = pos; k <= end; k++) if (claim[k] >= 0) { free = false; break; }
      if (!free) continue;
      const score = (segStart(pos) ? 2 : 0) + (segEnd(end) ? 2 : 0) + (pos >= cursor ? 1 : 0);
      if (score > bestScore || (score === bestScore && best < cursor && pos >= cursor)) { best = pos; bestScore = score; }
      if (score === 5) break;
    }
    if (best < 0) return;
    for (let k = best; k < best + nf.length; k++) claim[k] = fi;
    cursor = best + nf.length;
  });

  // which segments each field covers, and whether it covers them whole
  const bySeg = new Map<number, number[]>();
  G.forEach((_, k) => { const a = bySeg.get(segOf[k]) ?? []; a.push(k); bySeg.set(segOf[k], a); });
  const fieldSegs = new Map<number, Set<number>>();
  claim.forEach((fi, k) => { if (fi >= 0) { const s = fieldSegs.get(fi) ?? new Set(); s.add(segOf[k]); fieldSegs.set(fi, s); } });
  const whole = (si: number, fi: number) => (bySeg.get(si) ?? []).every((k) => claim[k] === fi);
  const kind = new Map<number, "block" | "inline">();
  const unplaced: string[] = [];
  // several segments make one block only if they read as one paragraph: one per line, each on the next line down,
  // same size and style, starting at about the same x. Anything else (a title, a date and a bullet that the reading
  // lumped together) stays exactly as printed.
  const paragraph = (ids: number[]) => {
    const ss = ids.sort((a, b) => a - b).map((i) => segs[i]);
    for (let i = 1; i < ss.length; i++) {
      const a = ss[i - 1], b = ss[i];
      const dy = b.y - a.y;
      if (a.page !== b.page || dy < a.size * 0.6 || dy > a.size * 2.2 || Math.abs(a.size - b.size) > 0.3 || a.font !== b.font || a.italic !== b.italic || Math.abs(a.x - b.x) > a.size * 2) return false;
    }
    return true;
  };
  for (const [fi, ss] of fieldSegs) {
    if ([...ss].every((si) => whole(si, fi)) && paragraph([...ss])) kind.set(fi, "block");
    else if (ss.size === 1) kind.set(fi, "inline");
    else { unplaced.push(fields[fi].key); claim.forEach((x, k) => { if (x === fi) claim[k] = -1; }); }
  }
  fields.forEach((f, fi) => { if (!fieldSegs.has(fi) && norm(f.text).length >= 2 && !f.hidden) unplaced.push(f.key); });

  const sameLine = (a: Seg, b: Seg) => a.page === b.page && Math.abs(a.y - b.y) < Math.max(1, a.size * 0.3);
  const colRight = (s: Seg) => Math.max(s.x + s.w, ...segs.filter((o) => o.page === s.page && Math.abs(o.x - s.x) < 1.5 && Math.abs(o.size - s.size) < 1.5).map((o) => o.x + o.w));
  const alignOf = (s: Seg): PinRun["align"] => {
    // right-aligned: something sits to its left on the line, and its right edge lines up with other text (a dates
    // column) or with the page's text edge; a sidebar line on the same baseline alone doesn't count
    const left = segs.filter((o) => o !== s && sameLine(o, s) && o.x + o.w < s.x - s.size);
    const r = s.x + s.w;
    const pageRight = Math.max(...segs.filter((o) => o.page === s.page).map((o) => o.x + o.w));
    if (left.length && (r > pageRight - 2 || segs.some((o) => o !== s && o.page === s.page && !sameLine(o, s) && Math.abs(o.x + o.w - r) < 1.5))) return "right";
    const pw = m.pages[s.page].w, cx = s.x + s.w / 2;
    const leftEdge = Math.min(...segs.filter((o) => o.page === s.page).map((o) => o.x));
    return Math.abs(cx - pw / 2) < 3 && s.x > leftEdge + 20 ? "center" : "left";
  };
  const availOf = (s: Seg, align: PinRun["align"]) => {
    const line = segs.filter((o) => o !== s && sameLine(o, s));
    if (align === "center") return m.pages[s.page].w - 2 * Math.min(...segs.filter((o) => o.page === s.page).map((o) => o.x));
    if (align === "right") { const l = line.filter((o) => o.x < s.x).map((o) => o.x + o.w); return s.x + s.w - (l.length ? Math.max(...l) + s.size : Math.min(...segs.map((o) => o.x))); }
    // what stops it on the right: text beside it (even on a nearby line, like the main column beside a sidebar), the
    // edge of a coloured panel it sits in, or the page's text edge
    const near = segs.filter((o) => o !== s && o.page === s.page && Math.abs(o.y - s.y) < s.size * 1.5 && o.x > s.x + s.w).map((o) => o.x - s.size * 0.8);
    const panel = m.pages[s.page].shapes.filter((sh) => sh.fill && sh.h > s.size * 3 && sh.x <= s.x && sh.x + sh.w >= s.x + s.w && sh.y <= s.y && sh.y + sh.h >= s.y).map((sh) => sh.x + sh.w - (s.x - sh.x));
    const pageEdge = Math.max(colRight(s), ...segs.filter((o) => o.page === s.page).map((o) => o.x + o.w));
    return Math.min(pageEdge, ...near, ...panel) - s.x;
  };
  const styleOf = (s: Seg): PinStyle => ({ font: s.font, weight: s.weight, italic: s.italic, size: +s.size.toFixed(2), color: s.color });

  const runs: PinRun[] = [];
  const done = new Set<number>();
  // blocks: one field over one or more whole segments
  for (const [fi, k] of kind) {
    if (k !== "block") continue;
    const ss = [...fieldSegs.get(fi)!].sort((a, b) => a - b).map((i) => segs[i]);
    ss.forEach((s) => done.add(s.idx));
    const first = ss[0];
    const ys = [...new Set(ss.map((s) => Math.round(s.y * 2) / 2))];
    const lines = ys.length;
    const align = lines === 1 ? alignOf(first) : "left";
    const right = Math.max(...ss.map((s) => s.x + s.w));
    const x = Math.min(...ss.map((s) => s.x));
    const pitch = lines > 1 ? (ss[ss.length - 1].y - first.y) / (lines - 1) : first.size * 1.2;
    const orig = ss.map((s) => s.text).join(" ");
    runs.push({
      page: first.page, x, y: first.y, right, align, lines, pitch: +pitch.toFixed(2),
      width: align === "left" ? +(Math.max(right, colRight(first)) - x + 1).toFixed(2) : null,
      avail: +availOf(first, align).toFixed(2), chars: orig.length, style: styleOf(first),
      parts: [{ key: fields[fi].key, orig, was: fields[fi].text }],
    });
  }
  // everything else, one segment at a time: plain text, with any inline fields in it
  for (const s of segs) {
    if (done.has(s.idx)) continue;
    const ks = bySeg.get(s.idx) ?? [];
    const parts: Part[] = [];
    let at = 0;
    for (let i = 0; i < ks.length; i++) {
      const fi = claim[ks[i]];
      if (fi < 0 || kind.get(fi) !== "inline") continue;
      let j = i;
      while (j + 1 < ks.length && claim[ks[j + 1]] === fi) j++;
      const a = offOf[ks[i]], b = offOf[ks[j]] + 1;
      if (a > at) parts.push({ t: s.text.slice(at, a) });
      parts.push({ key: fields[fi].key, orig: s.text.slice(a, b), was: fields[fi].text });
      at = b; i = j;
    }
    if (at < s.text.length) parts.push({ t: s.text.slice(at) });
    const align = alignOf(s);
    runs.push({ page: s.page, x: s.x, y: s.y, right: s.x + s.w, align, width: null, lines: 1, pitch: s.size * 1.2, avail: +availOf(s, align).toFixed(2), chars: s.text.length, style: styleOf(s), parts });
  }
  runs.sort((a, b) => a.page - b.page || a.y - b.y || a.x - b.x);
  return { pages: m.pages.map((p) => ({ w: +p.w.toFixed(2), h: +p.h.toFixed(2) })), runs, unplaced };
}

export interface PinnedRunOut { page: number; x: number; y: number; right: number; align: string; width: number | null; lines: number; pitch: number; avail: number; font: string; weight: number; italic: boolean; size: number; color: string; text: string; over: boolean }

/** The runs with today's words: unchanged pieces exactly as in the PDF, edited ones in their place, hidden ones gone. */
export function pinnedRuns(c: ResumeContent): { runs: PinnedRunOut[]; overflow: string[]; extra: string[] } {
  const p = c.pinned;
  if (!p) return { runs: [], overflow: [], extra: [] };
  const now = new Map(contentFields(c).map((f) => [f.key, f]));
  const family = (k: string) => c.fonts?.find((f) => f.key === k)?.family ?? "Source Sans 3";
  const overflow: string[] = [];
  const placed = new Set<string>();
  const runs = p.runs.map((r) => {
    let changed = false;
    const text = r.parts.map((pt) => {
      if ("t" in pt) return pt.t;
      placed.add(pt.key);
      const f = now.get(pt.key);
      if (!f || f.hidden) { changed = true; return ""; }
      if (f.text === pt.was) return pt.orig;
      changed = true;
      return f.text;
    }).join("").replace(/\s+/g, " ").trim();
    // a rough guess from character counts; the preview marks real overflow exactly
    const span = Math.max(1, r.right - r.x);
    const perLine = r.lines > 1 ? r.chars / (r.lines - 0.5) : r.chars * ((r.width ?? r.avail) / span);
    const cap = r.lines > 1 ? perLine * r.lines : r.chars * (Math.max(r.width ?? 0, r.avail) / span);
    const over = changed && text.length > Math.max(r.chars, cap) * 1.04;
    if (over) overflow.push(text.slice(0, 60));
    return { page: r.page, x: r.x, y: r.y, right: r.right, align: r.align, width: r.width, lines: r.lines, pitch: r.pitch, avail: r.avail, font: family(r.style.font), weight: r.style.weight, italic: r.style.italic, size: r.style.size, color: r.style.color, text, over };
  }).filter((r) => r.text);
  const extra = [...now.values()].filter((f) => !f.hidden && !placed.has(f.key) && !p.unplaced.includes(f.key)).map((f) => f.text.slice(0, 60));
  return { runs, overflow, extra };
}

// ---------------------------------------------------------------- flow design

export interface FlowDesign {
  page: { w: number; h: number };
  margins: { top: number; bottom: number; left: number; right: number };
  fonts: { name: string; heading: string; body: string };          // font keys (see DesignFont.key)
  weights: { name: number; heading: number; title: number };
  sizes: { name: number; headline: number; heading: number; body: number; small: number };
  colors: { text: string; name: string; headline: string; heading: string; muted: string; rule: string | null; sideBg: string | null; sideText: string; sideHeading: string };
  heading: { upper: boolean; rule: boolean };
  header: { align: "left" | "center"; where: "top" | "main" | "side" };
  side: null | { at: "left" | "right"; width: number; gutter: number; bg: number; sections: string[] };
  contacts: { where: "header" | "side"; title: string | null; sep: string };
  orgInline: boolean;                                               // "Senior Engineer, DataCo" on one line
  orgItalic: boolean;
  datesRight: boolean;
  leading: number;                                                  // baseline-to-baseline, in multiples of the body size
  /** baseline-to-baseline distances in points, measured from the PDF; the flow template puts text edges at the
   *  baseline so these come out exactly */
  gaps: { pitch: number; nameHeadline: number; headlineContacts: number; headerAfter: number; headBefore: number; headAfter: number; rule: number; sub: number; toList: number; list: number; item: number };
  nudge: { scale: number; spacing: number };
}

const mode = <T>(xs: T[], weight: (x: T) => number = () => 1): T | undefined => {
  const m = new Map<string, { v: T; n: number }>();
  for (const x of xs) { const k = JSON.stringify(x); const e = m.get(k) ?? { v: x, n: 0 }; e.n += weight(x); m.set(k, e); }
  return [...m.values()].sort((a, b) => b.n - a.n)[0]?.v;
};
const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : 0; };
const DATE = /\b(19|20)\d{2}\b|present/i;

/** Measure a flow design from the PDF's first page: sizes, fonts, colours, columns, header and heading style. */
export function designFrom(m: Measured, c: ResumeContent, pin?: Omit<PinnedLayout, "bg">): FlowDesign {
  const pg = m.pages[0];
  const segs = pg.segs;
  const W = pg.w, H = pg.h;
  const titles = new Map(c.sections.map((s) => [norm(s.title), s.id]));
  const heads = segs.filter((s) => titles.has(norm(s.text)));
  const name = [...segs].sort((a, b) => b.size - a.size || a.y - b.y)[0];
  const others = segs.filter((s) => s !== name && !heads.includes(s));
  const body = mode(others, (s) => s.text.length) ?? name;
  const bodySize = mode(others.map((s) => +s.size.toFixed(1)), () => 1) ?? 10;
  const bodySegs = others.filter((s) => Math.abs(s.size - bodySize) < 0.3);
  const headline = segs.find((s) => s !== name && c.header.headline && norm(s.text) === norm(c.header.headline))
    ?? segs.filter((s) => s !== name && s.y > name.y && s.y < name.y + name.size * 2.2 && Math.abs(s.x - name.x) < 4)[0];
  const head = mode(heads, () => 1);
  const dates = others.filter((s) => DATE.test(s.text) && s.text.length < 30);
  const small = mode(dates.map((s) => +s.size.toFixed(1))) ?? bodySize;
  const muted = mode(dates.map((s) => s.color)) ?? mode(others.filter((s) => s.italic).map((s) => s.color)) ?? body.color;
  const sameLine = (a: Seg, b: Seg) => Math.abs(a.y - b.y) < Math.max(1, a.size * 0.3);
  const datesRight = dates.some((d) => segs.some((o) => o !== d && sameLine(o, d) && o.x + o.w < d.x - d.size));
  const titleW = mode(others.filter((s) => s.weight >= 600 && !DATE.test(s.text)).map((s) => s.weight)) ?? 700;
  const orgItalic = others.some((s) => s.italic);

  // a sidebar: a tall filled shape at one edge of the page
  const sb = pg.shapes.filter((s) => s.fill && s.h > H * 0.6 && s.w > W * 0.15 && s.w < W * 0.5 && (s.x < 2 || s.x + s.w > W - 2) && !/^#f{6}$/i.test(s.fill)).sort((a, b) => b.h - a.h)[0];
  let side: FlowDesign["side"] = null;
  const inSide = (s: Seg) => !!side && (side.at === "left" ? s.x < side.bg : s.x > W - side.bg);
  if (sb) {
    const at = sb.x < 2 ? "left" : "right";
    const inner = segs.filter((s) => (at === "left" ? s.x + s.w <= sb.x + sb.w + 1 : s.x >= sb.x - 1));
    const outer = segs.filter((s) => !inner.includes(s));
    const pad = at === "left" ? Math.min(...inner.map((s) => s.x)) : W - Math.max(...inner.map((s) => s.x + s.w));
    const width = sb.w - 2 * pad;
    const mainEdge = at === "left" ? Math.min(...outer.map((s) => s.x)) : W - Math.max(...outer.map((s) => s.x + s.w));
    side = { at, width: +width.toFixed(1), gutter: +(mainEdge - pad - width).toFixed(1), bg: +sb.w.toFixed(1), sections: [] };
  } else {
    // columns without a coloured sidebar: a vertical gap no text crosses, below the header
    const firstHead = Math.min(...heads.map((h) => h.y), H);
    const below = segs.filter((s) => s.y >= firstHead - 2);
    const minX = Math.min(...segs.map((s) => s.x)), maxX = Math.max(...segs.map((s) => s.x + s.w));
    for (let x = minX + (maxX - minX) * 0.22; x < minX + (maxX - minX) * 0.78; x += 2) {
      if (below.some((s) => s.x < x + 6 && s.x + s.w > x - 6)) continue;
      const l = below.filter((s) => s.x + s.w <= x), r = below.filter((s) => s.x >= x);
      if (l.length < 4 || r.length < 4) continue;
      const lw = Math.max(...l.map((s) => s.x + s.w)) - minX, rx = Math.min(...r.map((s) => s.x));
      const at = lw < maxX - rx ? "left" : "right";
      const width = at === "left" ? lw : maxX - rx;
      side = { at, width: +width.toFixed(1), gutter: +(at === "left" ? rx - (minX + lw) : rx - Math.max(...l.map((s) => s.x + s.w))).toFixed(1), bg: 0, sections: [] };
      break;
    }
  }
  if (side) {
    const s = side;
    s.sections = heads.filter((h) => (s.at === "left" ? (sb ? h.x < sb.x + sb.w : h.x < Math.min(...segs.map((q) => q.x)) + s.width + 2) : (sb ? h.x > sb.x : h.x > W - Math.min(...segs.map((q) => W - q.x - q.w)) - s.width - 2))).map((h) => titles.get(norm(h.text))!).filter(Boolean);
    // the sidebar "Contact" heading has no content section; contacts then live in the sidebar
  }
  const sideSegs = side ? segs.filter(inSide) : [];
  const email = c.header.email ? segs.find((s) => norm(s.text).includes(norm(c.header.email))) : undefined;
  const contactsSide = !!email && sideSegs.includes(email) && !inSide(name);
  const contactHead = contactsSide ? sideSegs.filter((s) => s.y < email!.y && s.weight >= 600 && !titles.has(norm(s.text)) && s.text.length < 24).sort((a, b) => b.y - a.y)[0] : undefined;
  const sideHead = heads.find((h) => sideSegs.includes(h));
  const where: FlowDesign["header"]["where"] = side && inSide(name) ? "side" : side && !sb ? "top" : side ? "main" : "top";
  const regionL = where === "main" && side?.at === "left" ? (side.bg || 0) : 0, regionR = where === "main" && side?.at === "right" ? W - side.bg : W;
  const align = Math.abs(name.x + name.w / 2 - (regionL + regionR) / 2) < 4 && name.x > regionL + 30 ? "center" : "left";
  // the heading rule: a thin shape just below a heading
  const rule = heads.length ? pg.shapes.find((sh) => sh.h < 2.5 && sh.w > 30 && heads.some((h) => sh.y > h.y - 1 && sh.y < h.y + h.size * 1.6 && Math.abs(sh.x - h.x) < 12)) : undefined;
  const pitches: number[] = [];
  const sorted = [...bodySegs].sort((a, b) => a.y - b.y);
  for (let i = 1; i < sorted.length; i++) { const d = sorted[i].y - sorted[i - 1].y; if (d > bodySize * 0.9 && d < bodySize * 1.9 && Math.abs(sorted[i].x - sorted[i - 1].x) < 2) pitches.push(d); }
  const pitch = median(pitches) || bodySize * 1.25;
  const gaps = measureGaps(c, pin, pitch, name, headline, side ? (x: number) => (side!.at === "left" ? x < (side!.bg || side!.width + 30) : x > W - (side!.bg || side!.width + 30)) : () => false);
  if (rule && head) gaps.rule = +(rule.y - head.y).toFixed(2);
  const xs = segs.map((s) => s.x), rs = segs.map((s) => s.x + s.w), tops = segs.map((s) => s.y - s.size);
  const sidePad = side && sb ? (side.at === "left" ? Math.min(...sideSegs.map((s) => s.x)) : W - Math.max(...sideSegs.map((s) => s.x + s.w))) : 0;
  const left = side?.at === "left" && sb ? sidePad : Math.min(...xs);
  const right = side?.at === "right" && sb ? sidePad : W - Math.max(...rs);
  const top = Math.max(12, Math.min(...segs.map((s) => s.y)));
  return {
    page: { w: +W.toFixed(2), h: +H.toFixed(2) },
    margins: { top: +top.toFixed(1), bottom: +Math.max(Math.min(...tops), 28).toFixed(1), left: +Math.max(12, left).toFixed(1), right: +Math.max(12, right).toFixed(1) },
    fonts: { name: name.font, heading: head?.font ?? body.font, body: body.font },
    weights: { name: name.weight, heading: head?.weight ?? 700, title: titleW },
    sizes: { name: +name.size.toFixed(1), headline: +(headline?.size ?? bodySize * 1.15).toFixed(1), heading: +(head?.size ?? bodySize * 1.1).toFixed(1), body: bodySize, small },
    colors: {
      text: mode(bodySegs.filter((s) => !inSide(s)).map((s) => s.color), () => 1) ?? body.color,
      name: name.color, headline: headline?.color ?? muted, heading: mode(heads.filter((h) => !inSide(h)).map((h) => h.color)) ?? head?.color ?? body.color, muted,
      rule: rule ? (rule.fill ?? rule.stroke ?? null) : null, sideBg: sb?.fill ?? null,
      sideText: mode(sideSegs.filter((s) => !heads.includes(s)).map((s) => s.color)) ?? body.color, sideHeading: sideHead?.color ?? head?.color ?? body.color,
    },
    heading: { upper: heads.length > 0 && heads.filter((h) => h.text === h.text.toUpperCase()).length >= heads.length / 2, rule: !!rule },
    header: { align, where },
    contacts: { where: contactsSide ? "side" : "header", title: contactHead ? contactHead.text : null, sep: contactSep(pin) },
    orgInline: orgInline(c, pin),
    side, orgItalic, datesRight,
    leading: +(pitch / bodySize).toFixed(3),
    gaps,
    nudge: { scale: 1, spacing: 1 },
  };
}

/** The text between contact details on one line in the PDF ("  |  ", " · "). */
function contactSep(pin?: Omit<PinnedLayout, "bg">): string {
  for (const r of pin?.runs ?? []) {
    const i = r.parts.findIndex((p) => "key" in p && p.key.startsWith("h:") && p.key !== "h:name" && p.key !== "h:headline");
    const sep = i >= 0 ? r.parts[i + 1] : undefined;
    if (sep && "t" in sep && r.parts[i + 2] && "key" in r.parts[i + 2]) { const m = sep.t.match(/[|·•/–—,]/); return m ? (m[0] === "," ? ", " : ` ${m[0]} `) : "   "; }
  }
  return " · ";
}

/** Does the PDF put the company on the same line as the job title? */
function orgInline(c: ResumeContent, pin?: Omit<PinnedLayout, "bg">): boolean {
  const runOf = new Map<string, PinRun>();
  for (const r of pin?.runs ?? []) for (const p of r.parts) if ("key" in p) runOf.set(p.key, r);
  const items = c.sections.filter((s) => s.kind === "experience" || s.kind === "education" || s.kind === "project").flatMap((s) => s.items);
  const same = items.filter((it) => { const t = runOf.get(`${it.id}:title`), o = runOf.get(`${it.id}:org`); return t && o && (t === o || (t.page === o.page && Math.abs(t.y - o.y) < 1)); }).length;
  const apart = items.filter((it) => { const t = runOf.get(`${it.id}:title`), o = runOf.get(`${it.id}:org`); return t && o && t !== o && Math.abs(t.y - o.y) >= 1; }).length;
  return same > apart;
}

/** Vertical rhythm from where each piece of content sits in the PDF (via the pinned links). */
function measureGaps(c: ResumeContent, pin: Omit<PinnedLayout, "bg"> | undefined, pitch: number, name: Seg, headline: Seg | undefined, inSide: (x: number) => boolean): FlowDesign["gaps"] {
  const at = new Map<string, PinRun>();
  for (const r of pin?.runs ?? []) for (const p of r.parts) if ("key" in p && !at.has(p.key)) at.set(p.key, r);
  const last = (r: PinRun) => r.y + (r.lines - 1) * r.pitch;
  const runs = pin?.runs ?? [];
  const col = (r: PinRun) => inSide(r.x);
  const above = (r: PinRun) => runs.filter((o) => o.page === r.page && col(o) === col(r) && last(o) < r.y - 1).sort((a, b) => last(b) - last(a))[0];
  const below = (r: PinRun) => runs.filter((o) => o.page === r.page && col(o) === col(r) && o.y > r.y + 1).sort((a, b) => a.y - b.y)[0];
  const sub: number[] = [], toList: number[] = [], list: number[] = [], item: number[] = [], hb: number[] = [], ha: number[] = [];
  for (const s of c.sections) {
    const h = at.get(`s:${s.id}`);
    if (h) { const a = above(h), b = below(h); if (a && h.y - last(a) < pitch * 6) hb.push(h.y - last(a)); if (b && b.y - h.y < pitch * 4) ha.push(b.y - h.y); }
    if (s.kind === "skill" || s.kind === "summary" || s.kind === "achievement") continue;
    s.items.forEach((it, k) => {
      const t = at.get(`${it.id}:title`), o = at.get(`${it.id}:org`) ?? at.get(`${it.id}:location`) ?? at.get(`${it.id}:detail`);
      const bs = Object.keys(it.data as object).length ? [...Array(20).keys()].map((i) => at.get(`${it.id}:b${i}`)).filter((x): x is PinRun => !!x) : [];
      if (t && o && o.y > t.y + 1 && o.page === t.page) sub.push(o.y - t.y);
      const head = o && t && o.y > t.y ? o : t;
      if (head && bs[0] && bs[0].page === head.page && bs[0].y > head.y) toList.push(bs[0].y - head.y);
      for (let i = 1; i < bs.length; i++) if (bs[i].page === bs[i - 1].page) list.push(bs[i].y - last(bs[i - 1]));
      const next = s.items[k + 1] && at.get(`${s.items[k + 1].id}:title`);
      const end = [t, o, ...bs].filter((x): x is PinRun => !!x).sort((a, b) => last(b) - last(a))[0];
      if (next && end && next.page === end.page && next.y > last(end)) item.push(next.y - last(end));
    });
  }
  const med = (xs: number[], d: number) => { const v = median(xs.filter((x) => x > 0 && x < pitch * 8)); return +(v || d).toFixed(2); };
  const email = at.get("h:email");
  return {
    pitch: +pitch.toFixed(2),
    // with no headline, this is the gap from the name to the line under it (usually the contacts)
    nameHeadline: +(headline && headline.y > name.y ? headline.y - name.y : name.size * 0.95).toFixed(2),
    headlineContacts: +(email && headline && !inSide(email.x) && email.y > headline.y ? email.y - headline.y : pitch * 1.4).toFixed(2),
    headerAfter: med(hb.slice(0, 1), pitch * 2.6),
    headBefore: med(hb, pitch * 2.6), headAfter: med(ha, pitch * 2), rule: +(pitch * 0.4).toFixed(2),
    sub: med(sub, pitch), toList: med(toList, pitch * 1.25), list: med(list, pitch * 1.1), item: med(item, pitch * 1.9),
  };
}

// ---------------------------------------------------------------- what the Typst templates read

export function renderData(c: ResumeContent, o: { preview?: boolean } = {}): TemplateData {
  const d = templateData(c);
  const family = (k: string) => c.fonts?.find((f) => f.key === k)?.family ?? "Source Sans 3";
  if (c.render === "flow" && c.design) {
    const D = c.design;
    d.design = { ...D, fam: { name: family(D.fonts.name), heading: family(D.fonts.heading), body: family(D.fonts.body) } };
  }
  if (c.render === "pinned" && c.pinned) d.pinned = { pages: c.pinned.pages, runs: pinnedRuns(c).runs };
  d.preview = !!o.preview;
  return d;
}

/** The font files a resume needs: its design fonts, or none (built-in templates bring their own). */
export const designFonts = (c: ResumeContent): DesignFont[] => (c.render ? c.fonts ?? [] : []);
