// Fonts for designs read from an uploaded PDF. A PDF names its fonts ("ABCDEF+Lato-Bold", "Calibri,Bold", "ArialMT")
// but usually carries only the letters it used, so new text needs the full font from elsewhere. The ladder:
//   1. your own font file (exact, when you upload it),
//   2. the same family from the Fontsource CDN (Google Fonts and other open fonts, as TTF),
//   3. a free metric clone (same letter widths, so lines break the same: Carlito for Calibri…),
//   4. a look-alike, 5. the nearest font Ascent ships.
// Pure module (no aliases) so `node --test` can run it; `fetchJson` is injected where the network is needed.

export interface FontFile { weight: number; italic: boolean; url?: string; fileId?: string }
export interface DesignFont {
  key: string;            // the PDF's family, normalised ("lato", "calibri")
  original: string;       // as the PDF names it ("Calibri")
  family: string;         // the family name inside the font files Typst gets ("Carlito")
  source: "user" | "exact" | "clone" | "lookalike" | "builtin";
  note?: string;          // plain words for the UI ("same widths as Calibri, slightly different shapes")
  files: FontFile[];
}
export interface FontUse { key: string; weight: number; italic: boolean }

/** "ABCDEF+OpenSans-SemiBoldItalic" → { family: "Open Sans", weight: 600, italic: true } */
export function parsePsName(ps: string): { family: string; key: string; weight: number; italic: boolean } {
  let s = ps.replace(/^[A-Z]{6}\+/, "").trim();
  let style = "";
  const m = s.match(/^(.*?)[-,](.*)$/);
  if (m) { s = m[1]; style = m[2]; }
  // styles glued to the family: "ArialBold", "Calibri Bold", "TimesNewRomanPS-BoldMT"
  const glued = s.match(/^(.*?)(Bold|Semibold|SemiBold|Medium|Light|Black|Heavy|Italic|Oblique)+$/);
  if (glued && glued[1].length > 2) { style = s.slice(glued[1].length) + style; s = glued[1]; }
  s = s.replace(/(PSMT|PS|MT)$/, "").replace(/[_\s]+/g, " ").trim();
  const family = s.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2").trim();
  const st = style.toLowerCase();
  const weight = /black|heavy/.test(st) ? 900 : /extrabold|ultrabold/.test(st) ? 800 : /semibold|demibold|demi/.test(st) ? 600 : /bold/.test(st) ? 700 : /medium/.test(st) ? 500 : /extralight|ultralight/.test(st) ? 200 : /light/.test(st) ? 300 : /thin/.test(st) ? 100 : 400;
  return { family, key: family.toLowerCase().replace(/[^a-z0-9]/g, ""), weight, italic: /italic|oblique|\bit\b|^it$/.test(st) };
}

/** Free fonts with the same letter widths as common paid ones: lines break in the same places. */
export const CLONES: Record<string, { family: string; id: string; note: string }> = {
  calibri: { family: "Carlito", id: "carlito", note: "same letter widths as Calibri; the shapes differ a little" },
  cambria: { family: "Caladea", id: "caladea", note: "same letter widths as Cambria; the shapes differ a little" },
  arial: { family: "Arimo", id: "arimo", note: "same letter widths as Arial" },
  helvetica: { family: "Arimo", id: "arimo", note: "same letter widths as Helvetica" },
  helveticaneue: { family: "Arimo", id: "arimo", note: "close to Helvetica Neue, same widths as Helvetica" },
  timesnewroman: { family: "Tinos", id: "tinos", note: "same letter widths as Times New Roman" },
  times: { family: "Tinos", id: "tinos", note: "same letter widths as Times" },
  timesroman: { family: "Tinos", id: "tinos", note: "same letter widths as Times" },
  couriernew: { family: "Cousine", id: "cousine", note: "same letter widths as Courier New" },
  courier: { family: "Cousine", id: "cousine", note: "same letter widths as Courier" },
  georgia: { family: "Gelasio", id: "gelasio", note: "same letter widths as Georgia" },
};

/** No free twin: the closest free look. Lines may break differently. */
export const LOOKALIKES: Record<string, { family: string; id: string }> = {
  garamond: { family: "EB Garamond", id: "eb-garamond" }, adobegaramondpro: { family: "EB Garamond", id: "eb-garamond" }, garamondpremrpro: { family: "EB Garamond", id: "eb-garamond" },
  segoeui: { family: "Open Sans", id: "open-sans" }, aptos: { family: "Inter", id: "inter" }, avenir: { family: "Nunito Sans", id: "nunito-sans" }, avenirnext: { family: "Nunito Sans", id: "nunito-sans" },
  futura: { family: "Jost", id: "jost" }, gillsans: { family: "Lato", id: "lato" }, palatino: { family: "EB Garamond", id: "eb-garamond" }, palatinolinotype: { family: "EB Garamond", id: "eb-garamond" },
  bookantiqua: { family: "EB Garamond", id: "eb-garamond" }, century: { family: "Libre Caslon Text", id: "libre-caslon-text" }, centurygothic: { family: "Didact Gothic", id: "didact-gothic" },
  trebuchetms: { family: "Fira Sans", id: "fira-sans" }, verdana: { family: "DejaVu Sans", id: "dejavu-sans" }, tahoma: { family: "PT Sans", id: "pt-sans" }, calibrilight: { family: "Carlito", id: "carlito" },
  sfprotext: { family: "Inter", id: "inter" }, sfprodisplay: { family: "Inter", id: "inter" }, sfpro: { family: "Inter", id: "inter" }, proximanova: { family: "Montserrat", id: "montserrat" },
  gotham: { family: "Montserrat", id: "montserrat" }, myriadpro: { family: "PT Sans", id: "pt-sans" }, minionpro: { family: "Crimson Pro", id: "crimson-pro" }, baskerville: { family: "Libre Baskerville", id: "libre-baskerville" },
  helveticaneuelt: { family: "Arimo", id: "arimo" }, didot: { family: "Playfair Display", id: "playfair-display" }, bodoni: { family: "Bodoni Moda", id: "bodoni-moda" },
};

/** Fonts Ascent ships (public/fonts/resume): LaTeX resumes come out exact. */
const BUILTIN: Record<string, { family: string; files: FontFile[] }> = {
  computermodern: { family: "New Computer Modern", files: [{ weight: 400, italic: false, url: "/fonts/resume/NewCM10-Regular.otf" }, { weight: 400, italic: true, url: "/fonts/resume/NewCM10-Italic.otf" }, { weight: 700, italic: false, url: "/fonts/resume/NewCM10-Bold.otf" }, { weight: 700, italic: true, url: "/fonts/resume/NewCM10-BoldItalic.otf" }] },
  inter: { family: "Inter", files: [{ weight: 400, italic: false, url: "/fonts/resume/Inter-Regular.ttf" }, { weight: 400, italic: true, url: "/fonts/resume/Inter-Italic.ttf" }, { weight: 600, italic: false, url: "/fonts/resume/Inter-SemiBold.ttf" }, { weight: 700, italic: false, url: "/fonts/resume/Inter-Bold.ttf" }] },
  libertinusserif: { family: "Libertinus Serif", files: [{ weight: 400, italic: false, url: "/fonts/resume/LibertinusSerif-Regular.otf" }, { weight: 400, italic: true, url: "/fonts/resume/LibertinusSerif-Italic.otf" }, { weight: 700, italic: false, url: "/fonts/resume/LibertinusSerif-Bold.otf" }, { weight: 700, italic: true, url: "/fonts/resume/LibertinusSerif-BoldItalic.otf" }] },
  sourcesans3: { family: "Source Sans 3", files: [{ weight: 400, italic: false, url: "/fonts/resume/SourceSans3-Regular.otf" }, { weight: 400, italic: true, url: "/fonts/resume/SourceSans3-It.otf" }, { weight: 600, italic: false, url: "/fonts/resume/SourceSans3-Semibold.otf" }, { weight: 700, italic: false, url: "/fonts/resume/SourceSans3-Bold.otf" }] },
};
const LATEX = /^(cmr|cmbx|cmti|cmsl|cmss|cmtt|cmmi|cmsy|cmcsc|sfrm|sfbx|sfti|lmroman|lmsans|lmmono|latinmodern|newcm|computermodern)/;

const CDN = "https://cdn.jsdelivr.net/fontsource/fonts";
const API = "https://api.fontsource.org/v1/fonts";
export interface FontsourceInfo { id: string; family: string; weights: number[]; styles: string[]; subsets: string[] }
export type FetchJson = (url: string) => Promise<unknown | null>;

const nearest = (want: number, have: number[]) => have.reduce((a, b) => (Math.abs(b - want) < Math.abs(a - want) ? b : a), have[0] ?? 400);

/** TTF files for the weights and styles a design uses, from Fontsource (latin subset, which has • – and “ ”). */
export function fontsourceFiles(info: FontsourceInfo, uses: FontUse[]): FontFile[] {
  const subset = info.subsets.includes("latin") ? "latin" : info.subsets[0];
  const want = uses.length ? uses : [{ key: "", weight: 400, italic: false }];
  const files = new Map<string, FontFile>();
  for (const u of [...want, { key: "", weight: 400, italic: false }, { key: "", weight: 700, italic: false }]) {
    const w = nearest(u.weight, info.weights);
    const italic = u.italic && info.styles.includes("italic");
    files.set(`${w}${italic}`, { weight: w, italic, url: `${CDN}/${info.id}@latest/${subset}-${w}-${italic ? "italic" : "normal"}.ttf` });
  }
  return [...files.values()];
}

const idOf = (family: string) => family.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

async function fontsource(id: string, fetchJson: FetchJson): Promise<FontsourceInfo | null> {
  const j = (await fetchJson(`${API}/${id}`).catch(() => null)) as FontsourceInfo | null;
  return j && j.id && Array.isArray(j.weights) ? j : null;
}

/** Pick a font for one PDF family. `generic` is pdf.js's guess ("serif", "sans-serif", "monospace"). */
export async function resolveFont(original: string, uses: FontUse[], generic: string, fetchJson: FetchJson): Promise<DesignFont> {
  const key = original.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (LATEX.test(key)) return { key, original, family: BUILTIN.computermodern.family, source: "exact", note: "the LaTeX font, shipped with Ascent", files: BUILTIN.computermodern.files };
  const own = BUILTIN[key];
  if (own) return { key, original, family: own.family, source: "exact", files: own.files };
  const exact = await fontsource(idOf(original), fetchJson);
  if (exact) return { key, original, family: exact.family, source: "exact", note: "the same font, free from Google Fonts / Fontsource", files: fontsourceFiles(exact, uses) };
  const clone = CLONES[key];
  if (clone) { const info = await fontsource(clone.id, fetchJson); if (info) return { key, original, family: info.family, source: "clone", note: clone.note, files: fontsourceFiles(info, uses) }; }
  const look = LOOKALIKES[key];
  if (look) { const info = await fontsource(look.id, fetchJson); if (info) return { key, original, family: info.family, source: "lookalike", note: `${original} isn't free; ${info.family} looks close. Lines may break a little differently. Upload your own ${original} file for an exact match.`, files: fontsourceFiles(info, uses) }; }
  const fb = /mono/i.test(generic) ? null : /serif/i.test(generic) && !/sans/i.test(generic) ? BUILTIN.libertinusserif : BUILTIN.sourcesans3;
  if (!fb) { const info = await fontsource("cousine", fetchJson); if (info) return { key, original, family: info.family, source: "lookalike", note: `stand-in for ${original}`, files: fontsourceFiles(info, uses) }; }
  const b = fb ?? BUILTIN.sourcesans3;
  return { key, original, family: b.family, source: "builtin", note: `${original} wasn't found. Upload the font file for an exact match.`, files: b.files };
}

/** Family, weight and italic of a TTF/OTF file, from its "name" table (typographic family 16 / subfamily 17, else 1 / 2). */
export function fontInfo(buf: Uint8Array): { family: string; weight: number; italic: boolean } | null {
  const names = fontNames(buf);
  const family = names?.[16] ?? names?.[1];
  if (!family) return null;
  const sub = (names?.[17] ?? names?.[2] ?? "Regular").toLowerCase();
  const p = parsePsName(`X-${sub.replace(/\s+/g, "")}`);
  return { family, weight: p.weight, italic: p.italic };
}

/** The family name inside a TTF/OTF file. */
export function fontFamilyName(buf: Uint8Array): string | null {
  const n = fontNames(buf);
  return n?.[16] ?? n?.[1] ?? null;
}

function fontNames(buf: Uint8Array): Record<number, string> | null {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  if (buf.length < 12) return null;
  const tag = dv.getUint32(0);
  if (tag === 0x774f4646 || tag === 0x774f4632) return null; // WOFF/WOFF2: not read here
  const n = dv.getUint16(4);
  let off = -1;
  for (let i = 0; i < n; i++) { const r = 12 + i * 16; if (r + 16 > buf.length) return null; if (dv.getUint32(r) === 0x6e616d65) { off = dv.getUint32(r + 8); break; } }
  if (off < 0 || off + 6 > buf.length) return null;
  const count = dv.getUint16(off + 2), strings = off + dv.getUint16(off + 4);
  const found: Record<number, string> = {};
  for (let i = 0; i < count; i++) {
    const r = off + 6 + i * 12;
    if (r + 12 > buf.length) break;
    const pid = dv.getUint16(r), nid = dv.getUint16(r + 6), len = dv.getUint16(r + 8), so = dv.getUint16(r + 10);
    if (![1, 2, 16, 17].includes(nid)) continue;
    const bytes = buf.subarray(strings + so, strings + so + len);
    let s = "";
    if (pid === 0 || pid === 3) for (let k = 0; k + 1 < bytes.length; k += 2) s += String.fromCharCode((bytes[k] << 8) | bytes[k + 1]);
    else s = String.fromCharCode(...bytes);
    if (s && !found[nid]) found[nid] = s;
  }
  return found;
}
