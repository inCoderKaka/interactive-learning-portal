// Measure an uploaded resume PDF with pdf.js: every run of text with its position, size, font and colour, and the
// shapes of the design (sidebars, header bands, rules). The numbers come from the file, not from a model, so a rebuilt
// design is as exact as the fonts allow. Works with any pdf.js document proxy (browser or the legacy build in Node).

export interface Seg {
  page: number;
  x: number; y: number;      // left and baseline, in points from the page's top-left
  w: number; size: number;
  font: string;              // the PDF's font family ("Lato")
  weight: number; italic: boolean;
  color: string;             // "#1f3a5f"
  text: string;
}
export interface Shape { page: number; x: number; y: number; w: number; h: number; fill?: string; stroke?: string }
export interface MeasuredPage { w: number; h: number; segs: Seg[]; shapes: Shape[] }
export interface Measured { pages: MeasuredPage[]; fonts: Record<string, { original: string; generic: string; uses: { weight: number; italic: boolean }[] }> }

type M = number[];
const mul = (a: M, b: M): M => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
const ap = (m: M, x: number, y: number): [number, number] => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];

/* eslint-disable @typescript-eslint/no-explicit-any */
type Doc = { numPages: number; getPage(n: number): Promise<any> };

const hex = (a: unknown): string => {
  if (typeof a === "string") return a.toLowerCase();
  if (Array.isArray(a) && a.length >= 3) return "#" + a.slice(0, 3).map((v) => Math.round(Math.max(0, Math.min(255, Number(v) <= 1 ? Number(v) * 255 : Number(v)))).toString(16).padStart(2, "0")).join("");
  return "#000000";
};

/** Read shapes and text colours from the operator list, tracking the transformation matrix. */
function scanOps(ops: { fnArray: number[]; argsArray: any[] }, OPS: Record<string, number>, pageH: number, page: number) {
  const shapes: Shape[] = [];
  const colors: { x: number; y: number; color: string }[] = [];
  let ctm: M = [1, 0, 0, 1, 0, 0];
  let fill = "#000000", stroke = "#000000";
  const stack: { ctm: M; fill: string; stroke: string }[] = [];
  let tlm: M = [1, 0, 0, 1, 0, 0], leading = 0;
  const FILLS = new Set([OPS.fill, OPS.eoFill, OPS.fillStroke, OPS.eoFillStroke, OPS.closeFillStroke, OPS.closeEOFillStroke].filter((x) => x !== undefined));
  const STROKES = new Set([OPS.stroke, OPS.closeStroke].filter((x) => x !== undefined));
  for (let i = 0; i < ops.fnArray.length; i++) {
    const fn = ops.fnArray[i], a = ops.argsArray[i];
    switch (fn) {
      case OPS.save: stack.push({ ctm, fill, stroke }); break;
      case OPS.restore: { const s = stack.pop(); if (s) ({ ctm, fill, stroke } = s); break; }
      case OPS.transform: ctm = mul(ctm, a as M); break;
      case OPS.setFillRGBColor: case OPS.setFillColor: case OPS.setFillGray: case OPS.setFillCMYKColor: fill = hex(Array.isArray(a) && a.length === 1 ? a[0] : a); break;
      case OPS.setStrokeRGBColor: case OPS.setStrokeColor: case OPS.setStrokeGray: case OPS.setStrokeCMYKColor: stroke = hex(Array.isArray(a) && a.length === 1 ? a[0] : a); break;
      case OPS.beginText: tlm = [1, 0, 0, 1, 0, 0]; break;
      case OPS.setTextMatrix: tlm = (Array.isArray(a[0]) || ArrayBuffer.isView(a[0]) ? Array.from(a[0] as ArrayLike<number>) : a) as M; break;
      case OPS.moveText: tlm = mul(tlm, [1, 0, 0, 1, a[0], a[1]]); break;
      case OPS.setLeadingMoveText: leading = -a[1]; tlm = mul(tlm, [1, 0, 0, 1, a[0], a[1]]); break;
      case OPS.setLeading: leading = a[0]; break;
      case OPS.nextLine: tlm = mul(tlm, [1, 0, 0, 1, 0, -leading]); break;
      case OPS.showText: case OPS.showSpacedText: case OPS.nextLineShowText: case OPS.nextLineSetSpacingShowText: {
        const [x, y] = ap(mul(ctm, tlm), 0, 0);
        colors.push({ x, y: pageH - y, color: fill });
        break;
      }
      case OPS.constructPath: {
        const paint = a?.[0], mm = a?.[2];
        if (!mm || mm.length < 4 || !Number.isFinite(mm[0])) break;
        const pts = [ap(ctm, mm[0], mm[1]), ap(ctm, mm[2], mm[3]), ap(ctm, mm[0], mm[3]), ap(ctm, mm[2], mm[1])];
        const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
        const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
        const sh: Shape = { page, x: x0, y: pageH - y1, w: x1 - x0, h: y1 - y0 };
        if (FILLS.has(paint)) sh.fill = fill;
        else if (STROKES.has(paint)) sh.stroke = stroke;
        else break;
        shapes.push(sh);
        break;
      }
    }
  }
  return { shapes, colors };
}

export async function measurePdf(doc: Doc, OPS: Record<string, number>): Promise<Measured> {
  const pages: MeasuredPage[] = [];
  const fonts: Measured["fonts"] = {};
  const { parsePsName } = await import("./fonts.ts");
  for (let p = 1; p <= Math.min(doc.numPages, 4); p++) {
    const page = await doc.getPage(p);
    const [vx0, vy0, vx1, vy1] = page.view as number[];
    const w = vx1 - vx0, h = vy1 - vy0;
    const ops = await page.getOperatorList();
    const tc = await page.getTextContent();
    const { shapes, colors } = scanOps(ops, OPS, h + vy0, p - 1);
    const fontOf = (id: string) => {
      let ps = id;
      try { ps = page.commonObjs.get(id)?.name ?? id; } catch { /* not loaded */ }
      const f = parsePsName(ps);
      const generic = tc.styles?.[id]?.fontFamily ?? "sans-serif";
      const e = (fonts[f.key] ??= { original: f.family, generic, uses: [] });
      if (!e.uses.some((u) => u.weight === f.weight && u.italic === f.italic)) e.uses.push({ weight: f.weight, italic: f.italic });
      return f;
    };
    // items → segments: neighbours on one baseline, same font, small gap
    const segs: Seg[] = [];
    for (const it of tc.items as { str: string; transform: number[]; width: number; fontName: string }[]) {
      if (!it.str || !it.str.trim()) continue;
      const t = it.transform;
      const size = Math.hypot(t[2], t[3]) || Math.hypot(t[0], t[1]);
      const x = t[4] - vx0, y = h + vy0 - t[5];
      const f = fontOf(it.fontName);
      const near = colors.filter((c) => Math.abs(c.y - y) < Math.max(1, size * 0.25) && c.x <= x + 1).sort((a, b) => b.x - a.x)[0];
      const color = near?.color ?? "#000000";
      const last = segs[segs.length - 1];
      const gap = last ? x - (last.x + last.w) : Infinity;
      if (last && Math.abs(last.y - y) < 0.6 && last.font === f.key && last.weight === f.weight && last.italic === f.italic && Math.abs(last.size - size) < 0.3 && last.color === color && gap > -1 && gap < size * 0.6) {
        last.text += (gap > size * 0.12 && !last.text.endsWith(" ") && !it.str.startsWith(" ") ? " " : "") + it.str;
        last.w = x + it.width - last.x;
      } else segs.push({ page: p - 1, x, y, w: it.width, size, font: f.key, weight: f.weight, italic: f.italic, color, text: it.str });
    }
    for (const s of segs) s.text = s.text.replace(/\s+/g, " ").trim();
    pages.push({ w, h, segs: segs.filter((s) => s.text), shapes: shapes.filter((s) => s.w > 0.3 || s.h > 0.3) });
    page.cleanup?.();
  }
  return { pages, fonts };
}
