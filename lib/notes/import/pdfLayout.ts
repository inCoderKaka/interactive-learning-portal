// PDF text → markdown by looking at where the words sit on the page. A PDF has no headings, bullets or tables, only
// pieces of text with positions, so the structure is worked out from geometry: font size and font (headings), indents
// and short lines (list items, drawn bullets included), columns that line up (tables), and link areas (addresses).
// Text stays in the order the PDF stores it, which keeps two-column pages readable.
// Pure module so `node --test` can run it; read.ts collects the pieces with pdf.js.

export interface PdfItem { str: string; x: number; y: number; w: number; size: number; font: string }
export interface PdfLink { x0: number; y0: number; x1: number; y1: number; url: string }
/** y grows upwards, as PDFs store it. */
export interface PdfPage { height: number; items: PdfItem[]; links: PdfLink[] }

/* eslint-disable @typescript-eslint/no-explicit-any */
/** Collect the pieces of text and the link areas of every page (any pdf.js document: browser or the legacy build in Node). */
export async function pdfPages(pdf: { numPages: number; getPage(n: number): Promise<any> }): Promise<PdfPage[]> {
  const out: PdfPage[] = [];
  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const tc = await page.getTextContent();
    const notes = (await page.getAnnotations().catch(() => [])) as any[];
    out.push({
      height: page.view[3] - page.view[1],
      items: (tc.items as any[]).filter((i) => "str" in i).map((i) => ({ str: i.str, x: i.transform[4], y: i.transform[5], w: i.width, size: Math.hypot(i.transform[2], i.transform[3]) || Math.abs(i.transform[0]), font: i.fontName })),
      links: notes.filter((a) => a.subtype === "Link" && /^https?:/i.test(a.url ?? "")).map((a) => ({ x0: Math.min(a.rect[0], a.rect[2]), y0: Math.min(a.rect[1], a.rect[3]), x1: Math.max(a.rect[0], a.rect[2]), y1: Math.max(a.rect[1], a.rect[3]), url: a.url })),
    });
  }
  return out;
}
/* eslint-enable @typescript-eslint/no-explicit-any */

interface Seg { page: number; x0: number; x1: number; tx: number; y: number; size: number; font: string; /** font the line ends in */ endFont: string; text: string; bullet: boolean; /** two ends of one line set apart (a title and its dates) */ split?: boolean; /** fonts change within the line ("Title · Jan 2022" with a bold title) */ mixed?: boolean }
interface Cell { page: number; x0: number; x1: number; top: number; bottom: number; segs: Seg[] }
type Block = { kind: "line"; seg: Seg } | { kind: "table"; page: number; cols: number[]; rows: Cell[][] };

const GLYPH = /^(?:[•●▪◦■□‣∙·o\-–*]|\d{1,2}[.)]|)$/;
const STARTS_BULLET = /^(?:[•●▪◦■□‣∙]|[-–*]\s|\d{1,2}[.)]\s)\s*/;
const near = (a: number, b: number, tol: number) => Math.abs(a - b) <= tol;

// ---------- words under a link ----------

/** Rough relative letter widths, scaled to the piece's real width: good enough to find which words a link covers. */
const widthOf = (c: string) => (/[ilj.,'|:;!·]/.test(c) ? 0.26 : /[\sftrI()[\]/-]/.test(c) ? 0.32 : /[mwMW@%—]/.test(c) ? 0.86 : /[A-Z]/.test(c) ? 0.68 : 0.54);

const sumWidth = (t: string) => [...t].reduce((a, c) => a + widthOf(c), 0);

const bare = (u: string) => u.toLowerCase().replace(/^(https?:\/\/)?(www\.)?/, "").replace(/\/+$/, "");

/** The item's text with every linked word range written as [words](address). */
function withLinks(it: PdfItem, links: PdfLink[]): string {
  const mid = it.y + it.size * 0.3;
  const hits = links.filter((l) => mid >= l.y0 - 1 && mid <= l.y1 + 1 && l.x1 > it.x + 0.5 && l.x0 < it.x + it.w - 0.5).sort((a, b) => a.x0 - b.x0);
  if (!hits.length || !it.str.trim()) return it.str;
  const ws = [...it.str].map(widthOf), total = ws.reduce((a, b) => a + b, 0) || 1;
  const at: number[] = [it.x];
  for (const w of ws) at.push(at[at.length - 1] + (w / total) * it.w);
  const chars = [...it.str];
  // places a link can start or end: word edges, with brackets and commas left outside
  const starts = chars.map((_, i) => i).filter((i) => /[^\s(),;]/.test(chars[i]) && (i === 0 || /[\s(,;]/.test(chars[i - 1])));
  const ends = chars.map((_, i) => i + 1).filter((i) => /[^\s(),;]/.test(chars[i - 1]) && (i === chars.length || /[\s),;.]/.test(chars[i])));
  const closest = (xs: number[], x: number) => xs.reduce((b, i) => (Math.abs(at[i] - x) < Math.abs(at[b] - x) ? i : b), xs[0]);
  let out = "", from = 0;
  for (const l of hits) {
    const a = l.x0 <= it.x + 1 ? 0 : closest(starts, l.x0), b = l.x1 >= it.x + it.w - 1 ? chars.length : closest(ends, l.x1);
    if (a === undefined || b === undefined || a < from || b <= a) continue;
    const words = chars.slice(a, b).join("");
    if (!words.trim()) continue;
    const t = words.trim();
    out += chars.slice(from, a).join("");
    out += bare(t) === bare(l.url) ? words : `${words.match(/^\s*/)![0]}[${t}](${l.url.replace(/^(https?:\/\/[^/]+)\/$/, "$1")})${words.match(/\s*$/)![0]}`;
    from = b;
  }
  return out + chars.slice(from).join("");
}

// ---------- pieces → segments (one baseline, no wide gap) ----------

function segments(pages: PdfPage[]): Seg[] {
  const out: Seg[] = [];
  pages.forEach((pg, page) => {
    let last: Seg | null = null;
    for (const it of pg.items) {
      if (!it.str.trim()) { if (last && it.str && near(last.y, it.y, 2) && !last.text.endsWith(" ")) last.text += " "; continue; }
      const text = withLinks(it, pg.links);
      const gap: number = last ? it.x - last.x1 : 0;
      if (last && near(last.y, it.y, 2) && gap > -it.size) {
        const marker = GLYPH.test(last.text.trim());
        if (marker || gap <= Math.max(it.size, last.size) * 0.8) {
          if (marker) { last.bullet = true; last.tx = it.x; last.text = `${last.text.trim()} `; }
          else if (gap > it.size * 0.15 && !/\s$/.test(last.text) && !/^\s/.test(text)) last.text += " ";
          last.text += text;
          last.x1 = Math.max(last.x1, it.x + it.w);
          last.endFont = it.font;
          if (it.font !== last.font) last.mixed = true;
          if (it.size > last.size) last.size = it.size;
          continue;
        }
      }
      last = { page, x0: it.x, x1: it.x + it.w, tx: it.x, y: it.y, size: it.size, font: it.font, endFont: it.font, text, bullet: false };
      out.push(last);
    }
  });
  for (const s of out) {
    s.text = s.text.replace(/\]\(([^)]+)\)(\s*)\[([^\]]*)\]\(\1\)/g, "$2$3]($1)").replace(/\s+/g, " ").trim();
    if (STARTS_BULLET.test(s.text)) s.bullet = true;
  }
  return out.filter((s) => s.text);
}

/** Running headers and footers: the same words at the same height on most pages. */
function dropRunning(segs: Seg[], pages: PdfPage[]): Seg[] {
  if (pages.length < 3) return segs;
  const key = (s: Seg) => `${Math.round(s.y / 3)}|${s.text.replace(/\d+/g, "#")}`;
  const seen = new Map<string, Set<number>>();
  const edge = (s: Seg) => s.y > pages[s.page].height * 0.93 || s.y < pages[s.page].height * 0.07;
  for (const s of segs) if (edge(s)) seen.set(key(s), (seen.get(key(s)) ?? new Set()).add(s.page));
  return segs.filter((s) => !edge(s) || (seen.get(key(s))?.size ?? 0) < Math.max(3, pages.length * 0.6));
}

/** The most common value, weighted. */
function mode<T>(xs: [T, number][]): T | undefined {
  const m = new Map<T, number>();
  for (const [x, w] of xs) m.set(x, (m.get(x) ?? 0) + w);
  return [...m].sort((a, b) => b[1] - a[1])[0]?.[0];
}

/** Usual distance between two lines of one paragraph, as a multiple of the font size. */
function leadingOf(segs: Seg[]): number {
  const d: [number, number][] = [];
  for (let i = 1; i < segs.length; i++) {
    const a = segs[i - 1], b = segs[i], dy = a.y - b.y;
    if (a.page === b.page && near(a.tx, b.x0, 2) && near(a.size, b.size, 0.3) && dy > a.size * 0.9 && dy < a.size * 2.2) d.push([Math.round((dy / a.size) * 20) / 20, 1]);
  }
  return mode(d) ?? 1.2;
}

// ---------- tables ----------

/** Consecutive lines that share a left edge and the usual spacing: one table cell, if this turns out to be a table. */
function cells(segs: Seg[], leading: number): Cell[] {
  const out: Cell[] = [];
  for (const s of segs) {
    const c = out[out.length - 1], l = c?.segs[c.segs.length - 1];
    const dy = l ? l.y - s.y : 0;
    if (l && c.page === s.page && near(c.x0, s.x0, 2) && near(l.size, s.size, 0.6) && dy > 2 && dy <= s.size * leading * 1.2) {
      c.segs.push(s); c.bottom = s.y; c.x1 = Math.max(c.x1, s.x1);
    } else out.push({ page: s.page, x0: s.x0, x1: s.x1, top: s.y + s.size * 0.8, bottom: s.y, segs: [s] });
  }
  return out;
}

/** Cells side by side form rows; three or more rows on the same column edges form a table. */
function blocks(segs: Seg[], leading: number): Block[] {
  const cs = cells(segs, leading);
  const rows: Cell[][] = [];
  for (const c of cs) {
    const r = rows[rows.length - 1], l = r?.[r.length - 1];
    const side = l && l.page === c.page && c.x0 >= l.x1 - 1 && Math.min(l.top, c.top) - Math.max(l.bottom, c.bottom) > Math.min(l.top - l.bottom, c.top - c.bottom) * 0.5;
    if (side && !l.segs[0].bullet) r.push(c); else rows.push([c]);
  }
  const out: Block[] = [];
  const asLines = (r: Cell[]) => {
    // "Acme Corp            2019 – 2021": one line, its two ends joined
    const ss: Seg[] = [];
    for (const s of r.flatMap((c) => c.segs)) {
      const i = ss.findIndex((x) => near(x.y, s.y, 2) && s.x0 >= x.x1 - 1);
      if (i < 0) ss.push(s);
      else ss[i] = { ...ss[i], x1: s.x1, endFont: s.endFont, size: Math.max(ss[i].size, s.size), split: true, mixed: ss[i].mixed || s.mixed || ss[i].font !== s.font, text: `${ss[i].text} ${s.text}` };
    }
    for (const seg of ss) out.push({ kind: "line", seg });
  };
  const fits = (r: Cell[], cols: number[]) => r.every((c) => cols.some((x) => near(x, c.x0, 3)));
  const rowText = (r: Cell[]) => r.map(cellText).join("|");
  for (let i = 0; i < rows.length;) {
    const prev = out[out.length - 1];
    // a table that goes on over the page prints its column titles again
    if (prev?.kind === "table" && rows[i][0].page === prev.page + 1 && rows[i + 1]?.[0].page === rows[i][0].page && rowText(rows[i]) === rowText(prev.rows[0]) && fits(rows[i + 1], prev.cols)) i++;
    // the table the last page ended with goes on
    if (prev?.kind === "table" && rows[i][0].page === prev.page + 1 && fits(rows[i], prev.cols) && (rows[i].length > 1 || !near(rows[i][0].x0, prev.cols[0], 3))) {
      let j = i;
      const first = rows[i];
      const header = rowText(prev.rows[0]);
      while (j < rows.length && rows[j][0].page === first[0].page && fits(rows[j], prev.cols) && (rows[j].length > 1 || !near(rows[j][0].x0, prev.cols[0], 3))) {
        const r = rows[j];
        if (rowText(r) !== header) {
          const tail = prev.rows[prev.rows.length - 1];
          if (j === i && !r.some((c) => near(c.x0, prev.cols[0], 3))) for (const c of r) { const t = tail.find((x) => near(x.x0, c.x0, 3)); if (t) t.segs.push(...c.segs); else tail.push(c); }
          else prev.rows.push(r);
        }
        j++;
      }
      prev.page = first[0].page;
      i = j;
      continue;
    }
    if (rows[i].length < 2) { asLines(rows[i]); i++; continue; }
    // centred column titles do not start on the column edges, so the edges come from the row below them
    const under = rows[i + 1], titles = !!under && under[0].page === rows[i][0].page && under.length >= 2 && rows[i].length <= under.length + 1 && !fits(rows[i], under.map((c) => c.x0))
      && rows[i].every((c) => c.segs[0].font !== under[under.length - 1].segs[0].font && c.x0 >= under[0].x0 - 3) && rows[i][0].bottom - under[0].top < rows[i][0].segs[0].size * 2;
    const cols = (titles ? under : rows[i]).map((c) => c.x0);
    let j = i + 1;
    while (j < rows.length && rows[j][0].page === rows[i][0].page && rows[j].length >= 2 && near(rows[j][0].x0, cols[0], 3)) {
      const shared = rows[j].filter((c) => cols.some((x) => near(x, c.x0, 3))).length;
      if (shared < 2) break;
      for (const c of rows[j]) if (!cols.some((x) => near(x, c.x0, 3))) cols.push(c.x0);
      j++;
    }
    if (j - i >= 3) { out.push({ kind: "table", page: rows[i][0].page, cols: cols.sort((a, b) => a - b), rows: rows.slice(i, j).map((r, k) => (titles && k === 0 ? snap(r, cols) : [...r])) }); i = j; }
    else { asLines(rows[i]); i++; }
  }
  return out;
}

/** Put centred column titles on the edge of the column they sit in. */
const snap = (r: Cell[], cols: number[]) => r.map((c) => ({ ...c, x0: cols.filter((x) => x <= c.x0 + 3).pop() ?? cols[0] }));

const cellText = (c: Cell) => c.segs.map((s) => s.text).join(" ");

function tableMd(t: Extract<Block, { kind: "table" }>, join: (lines: string[]) => string): string {
  const row = (r: Cell[]) => `| ${t.cols.map((x) => join(r.filter((c) => near(c.x0, x, 3)).flatMap((c) => c.segs.map((s) => s.text))).replace(/\|/g, "\\|")).join(" | ")} |`;
  // a header row is set in another font than the cells under it; otherwise every row is content
  const rest = mode(t.rows.slice(1).flatMap((r) => r.slice(1).flatMap((c) => c.segs.map((s): [string, number] => [s.font, s.text.length]))));
  const head = t.rows[0].length > 1 && t.rows[0].every((c) => c.segs[0].font !== rest);
  const sep = `|${t.cols.map(() => " --- |").join("")}`;
  const lines = t.rows.map(row);
  return (head ? [lines[0], sep, ...lines.slice(1)] : [`|${t.cols.map(() => "  |").join("")}`, sep, ...lines]).join("\n");
}

// ---------- lines → headings, paragraphs, lists ----------

/** Joins wrapped lines; a word cut at a line end is put back together ("commu-" + "nication", but "real-" + "time"). */
function joiner(segs: Seg[]) {
  // whole words only: the two halves of a word cut at a line end are left out
  const vocab = new Set(segs.flatMap((s, i) => s.text.toLowerCase().replace(/[a-z]+-$/, "").replace(/-$/.test(segs[i - 1]?.text ?? "") ? /^[a-z]+/ : /^$/, "").split(/[^a-z0-9]+/)));
  // does this document cut words ("commu-" / "nication")? Then most line-end hyphens leave two halves that are not words
  const cuts = segs.flatMap((s, i) => { const l = s.text.match(/([A-Za-z]+)-$/)?.[1], r = segs[i + 1]?.text.match(/^[a-z]+/)?.[0]; return l && r ? [vocab.has(l.toLowerCase() + r) || (!vocab.has(l.toLowerCase()) && !vocab.has(r))] : []; });
  const hyphenates = cuts.filter(Boolean).length > cuts.length / 2;
  return (lines: string[]) => lines.reduce((a, b) => {
    if (!a) return b;
    const m = a.match(/([A-Za-z0-9%]+)-$/);
    if (!m || !/^[a-z0-9]/i.test(b)) return /[–/]$/.test(a) && /^\S/.test(b) && !/\s[–/]$/.test(a) ? a + b : `${a} ${b}`;
    const left = m[1].toLowerCase(), right = b.match(/^[a-z]+/)?.[0] ?? "";
    const whole = !!right && (vocab.has(left + right) || (hyphenates && !vocab.has(left) && !vocab.has(right)));
    return whole ? a.slice(0, -1) + b : a + b;
  }, "").replace(/\]\(([^)]+)\)(\s*)\[([^\]]*)\]\(\1\)/g, "$2$3]($1)").replace(/\s+/g, " ").trim();
}

export function layoutToMarkdown(pages: PdfPage[]): string {
  const segs = dropRunning(segments(pages), pages);
  if (!segs.length) return "";
  const leading = leadingOf(segs);
  const bs = blocks(segs, leading);
  const lines = bs.flatMap((b) => (b.kind === "line" ? [b.seg] : []));
  const join = joiner(segs);
  const weigh = lines.length ? lines : segs;
  const body = mode(weigh.map((s): [number, number] => [Math.round(s.size * 10) / 10, s.text.length])) ?? 10;
  // counted piece by piece: many list items open with a few bold words
  const bodyFont = mode(pages.flatMap((p) => p.items.filter((i) => near(i.size, body, 0.15)).map((i): [string, number] => [i.font, i.str.trim().length])));
  const short = (s: Seg) => s.text.replace(/\]\([^)]*\)/g, "]").length < 120;

  const isHeading = (s: Seg, prev?: Seg) => {
    if (!short(s) || s.bullet) return false;
    if (s.size >= body * 1.18) return true;
    // a slightly larger line on its own, in another font, with room above it ("Data ingestion and pipelines")
    const room = !prev || prev.page !== s.page || prev.y - s.y > s.size * leading * 1.25;
    // the same holds for one printed at body size, as long as the whole line is in the other font
    return s.size >= body * (s.mixed ? 1.03 : 0.98) && s.font !== bodyFont && room && !/[.,;:]$/.test(s.text);
  };
  const sizes: number[] = [];
  lines.forEach((s, i) => { if (isHeading(s, lines[i - 1]) && !sizes.some((z) => near(z, s.size, 0.35))) sizes.push(s.size); });
  sizes.sort((a, b) => b - a);
  const level = (s: Seg) => Math.min(6, sizes.findIndex((z) => near(z, s.size, 0.35)) + 1);

  // left edge of the running text: the last heading's, when text under it lines up with it
  const edges = lines.filter((s, i) => !isHeading(s, lines[i - 1]));
  const leftmost = (page: number) => Math.min(...edges.filter((s) => s.page === page).map((s) => s.x0), Infinity);
  const rightOf = (base: number) => Math.max(...edges.filter((s) => s.x0 >= base - 3 && s.x0 <= base + body * 8).map((s) => s.x1), 0);
  const rights = new Map<number, number>();
  const right = (base: number) => { const k = Math.round(base); if (!rights.has(k)) rights.set(k, rightOf(base)); return rights.get(k)!; };

  const out: string[] = [];
  let para: string[] = [], lead = "", prev: Seg | undefined, prevHeading = 0;
  let base = edges.length ? leftmost(edges[0].page) : 0;
  let indents: number[] = [];
  let glyphs = false; // this list prints its bullets as characters, so only those start an item
  const flush = () => {
    if (para.length) {
      const t = join(para);
      if (t) out.push(lead + t);
    }
    para = []; lead = "";
  };
  for (const b of bs) {
    if (b.kind === "table") { flush(); out.push(tableMd(b, join)); prev = undefined; prevHeading = 0; indents = []; glyphs = false; continue; }
    const s = b.seg;
    // the tagline under the title is text, even when it is bold
    const tagline = out.length === 1 && prevHeading === 1 && s.size < body * 1.03;
    if (!tagline && isHeading(s, prev)) {
      const l = level(s);
      const wraps = prev && prevHeading === l && prev.page === s.page && near(prev.x0, s.x0, 3) && prev.y - s.y < s.size * 1.4;
      if (wraps) out[out.length - 1] += ` ${s.text}`;
      else { flush(); out.push(`${"#".repeat(l)} ${s.text}`); }
      if (edges.some((e) => near(e.x0, s.x0, 3))) base = s.x0;
      prev = s; prevHeading = l; indents = []; glyphs = false;
      continue;
    }
    if (s.x0 < base - 3) base = s.x0;
    const samePage = prev && prev.page === s.page;
    const gap = !!samePage && (prev!.y - s.y > s.size * Math.max(leading * 1.3, 1.45) || s.y > prev!.y + 2);
    const shift = !!prev && !near(s.x0, prev.tx, 3) && !(para.length && near(s.x0, prev.x0, 3) && !prev.bullet);
    // would the next word have fitted on the line above? then the break was meant
    const next = s.text.replace(/^\[/, "").split(/(?<=[-/])|\s/)[0];
    const nextW = ((s.x1 - s.x0) * sumWidth(next)) / Math.max(0.1, sumWidth(s.text.replace(/\]\([^)]*\)/g, "")));
    const listed = s.bullet || s.x0 > base + 4;
    const ended = !!prev && /[.!?:;)%]$/.test(prev.text.replace(/\]\([^)]*\)$/, ""));
    // a break in mid-sentence needs a clearer sign than one after a full stop
    const slack = s.size * (ended ? (listed ? 0.4 : 1.2) : /^[a-z]/.test(s.text) || /,$/.test(prev?.text ?? "") ? 8 : 2.5);
    const cut = !!prev && right(base) - prev.x1 > nextW + slack;
    // "… to zero." then "**Next topic:** …": a lead-in in another font opens a new item
    const leadIn = listed && ended && s.font !== bodyFont && s.font !== prev!.endFont;
    const startsNew = !prev || !para.length || s.bullet || gap || shift || prev.split || ((cut || leadIn) && !glyphs);
    if (s.bullet) glyphs = true;
    else if (!listed) glyphs = false;
    if (startsNew) {
      flush();
      if (listed) {
        while (indents.length && s.x0 < indents[indents.length - 1] - 3) indents.pop();
        if (!indents.length || s.x0 > indents[indents.length - 1] + 3) indents.push(s.x0);
        // an indented line under a printed bullet that is not one itself is more of that item
        lead = `${"  ".repeat(indents.length - 1)}- `;
      } else indents = [];
      para.push(s.bullet ? s.text.replace(STARTS_BULLET, "") : s.text);
    } else para.push(s.text);
    prev = s; prevHeading = 0;
  }
  flush();
  // list items sit on consecutive lines; everything else is its own block
  return out.reduce((a, b) => (a ? a + (/^\s*- /.test(b) && /(^|\n)\s*- [^\n]*$/.test(a) ? "\n" : "\n\n") + b : b), "");
}
