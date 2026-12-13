// Strip the text out of a PDF, keeping everything else (req7 follow-up, "pinned" mode). The result is the resume's
// design alone (sidebars, rules, icons drawn as shapes, photos), used as the page background that Typst then sets every
// line of text on top of. Removing the text (not covering it) matters: covered text would stay in the file, and an ATS
// would read the old and the new words. Every BT…ET block is cut from the page content and from form XObjects.
// Pure module (no aliases) so `node --test` can run it.

import { decodePDFRawStream, PDFArray, PDFDict, PDFDocument, PDFName, PDFRawStream, PDFRef, PDFStream } from "@cantoo/pdf-lib";

const WS = new Set([0, 9, 10, 12, 13, 32]);
const DELIM = new Set([40, 41, 60, 62, 91, 93, 123, 125, 47, 37]); // ( ) < > [ ] { } / %

/** Remove every BT…ET block from a content stream. Strings, hex strings, comments and inline images are skipped
 *  properly, so "BT" inside a string or binary image data is never mistaken for an operator. */
export function stripTextOps(src: Uint8Array): { out: Uint8Array; removed: number } {
  const keep: [number, number][] = [];
  let i = 0, from = 0, btStart = -1, removed = 0;
  const n = src.length;
  const isRegular = (c: number) => !WS.has(c) && !DELIM.has(c);
  while (i < n) {
    const c = src[i];
    if (WS.has(c)) { i++; continue; }
    if (c === 37) { while (i < n && src[i] !== 10 && src[i] !== 13) i++; continue; } // % comment
    if (c === 40) { // ( literal string )
      let depth = 1; i++;
      while (i < n && depth > 0) { const d = src[i]; if (d === 92) i += 2; else { if (d === 40) depth++; else if (d === 41) depth--; i++; } }
      continue;
    }
    if (c === 60) { // < hex > or << dict
      if (src[i + 1] === 60) { i += 2; continue; }
      while (i < n && src[i] !== 62) i++;
      i++; continue;
    }
    if (c === 62) { i += src[i + 1] === 62 ? 2 : 1; continue; }
    if (c === 47) { i++; while (i < n && isRegular(src[i])) i++; continue; } // /Name
    if (DELIM.has(c)) { i++; continue; }
    // a regular token: number, keyword or operator
    const s = i;
    while (i < n && isRegular(src[i])) i++;
    const len = i - s;
    if (len === 2 && src[s] === 66 && src[s + 1] === 84 && btStart < 0) btStart = s; // BT
    else if (len === 2 && src[s] === 69 && src[s + 1] === 84 && btStart >= 0) { // ET
      keep.push([from, btStart]); from = i; btStart = -1; removed++;
    } else if (len === 2 && src[s] === 66 && src[s + 1] === 73) { // BI … ID <binary> EI
      while (i < n && !(src[i] === 73 && src[i + 1] === 68 && WS.has(src[i - 1]) && (WS.has(src[i + 2]) || i + 2 >= n))) i++;
      i += 3;
      while (i < n && !(WS.has(src[i - 1]) && src[i] === 69 && src[i + 1] === 73 && (i + 2 >= n || WS.has(src[i + 2]) || DELIM.has(src[i + 2])))) i++;
      i += 2;
    }
  }
  keep.push([from, btStart >= 0 ? btStart : n]);
  const total = keep.reduce((a, [x, y]) => a + (y - x) + 1, 0);
  const out = new Uint8Array(total);
  let o = 0;
  for (const [x, y] of keep) { out.set(src.subarray(x, y), o); o += y - x; out[o++] = 10; }
  return { out, removed };
}

function streamBytes(s: PDFStream): Uint8Array {
  return s instanceof PDFRawStream ? decodePDFRawStream(s).decode() : (s as unknown as { getContents(): Uint8Array }).getContents();
}

export interface StripResult { pdf: Uint8Array; pages: number; removed: number; sizes: { w: number; h: number }[] }

/** The PDF with all text removed. Throws for encrypted files. */
export async function stripText(bytes: Uint8Array): Promise<StripResult> {
  const doc = await PDFDocument.load(bytes, { updateMetadata: false });
  const ctx = doc.context;
  let removed = 0;
  const seen = new Set<string>();

  const stripForms = (res: PDFDict | undefined) => {
    const xo = res?.lookup(PDFName.of("XObject"));
    if (!(xo instanceof PDFDict)) return;
    for (const [, v] of xo.entries()) {
      if (!(v instanceof PDFRef) || seen.has(v.toString())) continue;
      seen.add(v.toString());
      const s = ctx.lookup(v);
      if (!(s instanceof PDFStream) || s.dict.get(PDFName.of("Subtype"))?.toString() !== "/Form") continue;
      const r = stripTextOps(streamBytes(s));
      removed += r.removed;
      const fresh = ctx.flateStream(r.out);
      for (const [k, val] of s.dict.entries()) if (!["/Length", "/Filter", "/DecodeParms"].includes(k.toString())) fresh.dict.set(k, val);
      ctx.assign(v, fresh);
      const res = s.dict.lookup(PDFName.of("Resources"));
      if (res instanceof PDFDict) { stripForms(res); res.delete(PDFName.of("Font")); }
    }
  };

  const sizes: { w: number; h: number }[] = [];
  for (const page of doc.getPages()) {
    const { width, height } = page.getSize();
    sizes.push({ w: width, h: height });
    const contents = page.node.Contents();
    if (!contents) continue;
    const parts: Uint8Array[] = [];
    if (contents instanceof PDFArray) { for (let k = 0; k < contents.size(); k++) { const s = contents.lookup(k); if (s instanceof PDFStream) parts.push(streamBytes(s)); } }
    else if (contents instanceof PDFStream) parts.push(streamBytes(contents));
    // streams of one page may split anywhere between tokens, so join them before cutting
    const joined = new Uint8Array(parts.reduce((a, p) => a + p.length + 1, 0));
    let o = 0;
    for (const p of parts) { joined.set(p, o); o += p.length; joined[o++] = 10; }
    const r = stripTextOps(joined);
    removed += r.removed;
    page.node.set(PDFName.of("Contents"), ctx.register(ctx.flateStream(r.out)));
    const res = page.node.Resources();
    stripForms(res);
    res?.delete(PDFName.of("Font")); // no text is left to use them
    page.node.delete(PDFName.of("Annots")); // links and form fields carry text of their own
  }
  // copy the pages into a fresh file: only what they still use comes along (the fonts are left behind)
  const out = await PDFDocument.create({ updateMetadata: false });
  for (const pg of await out.copyPages(doc, doc.getPageIndices())) out.addPage(pg);
  return { pdf: await out.save(), pages: sizes.length, removed, sizes };
}
