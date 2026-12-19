// Long documents are read in parts (a big portfolio is ~40k characters; one AI reply cannot hold all of it verbatim).
// Parts follow the document's headings, never cut a table or a bullet from its sub-bullets, and each part carries its
// heading trail (with an entry's role/date line), so bullets read in part 3 still land on the right job.
// Pure module (no aliases) so `node --test` can run it.

export interface Chunk {
  text: string;
  /** headings above this part (and the line under an entry heading that names the role and dates); not content */
  context: string[];
  /** 1-based, inclusive */
  startLine: number;
  endLine: number;
}

const HEADING = /^(#{1,6})\s+(.*)$/;
const TOP_BULLET = /^([-*+•●▪]|\d+[.)])\s/;
const isTable = (l: string | undefined) => !!l && l.trimStart().startsWith("|");

/** The heading trail above line `at` (0-based): each heading, plus up to two short lines under entry headings. */
export function contextAt(lines: string[], at: number): string[] {
  const stack: { level: number; out: string[] }[] = [];
  for (let i = 0; i < at; i++) {
    const h = lines[i].match(HEADING);
    if (!h) continue;
    const level = h[1].length;
    while (stack.length && stack[stack.length - 1].level >= level) stack.pop();
    const out = [lines[i].trim()];
    if (level >= 3) {
      for (let j = i + 1, n = 0; j < Math.min(lines.length, at) && n < 2; j++) {
        const t = lines[j].trim();
        if (!t) { if (n) break; continue; }
        if (HEADING.test(t) || TOP_BULLET.test(t) || isTable(t) || t.length > 300) break;
        out.push(t); n++;
      }
    }
    stack.push({ level, out });
  }
  // a part that starts at a heading is not under that heading's earlier siblings
  const own = lines[at]?.match(HEADING);
  if (own) while (stack.length && stack[stack.length - 1].level >= own[1].length) stack.pop();
  return stack.flatMap((s) => s.out);
}

/** Split markdown into parts of about `target` characters along its structure. */
export function chunkDoc(md: string, target = 8000): Chunk[] {
  const lines = md.replace(/\r\n?/g, "\n").split("\n");
  const pre = [0];
  for (const l of lines) pre.push(pre[pre.length - 1] + l.length + 1);
  const size = (a: number, b: number) => pre[b] - pre[a];

  // 1. segments that start at headings
  type Seg = { start: number; end: number; level: number };
  const segs: Seg[] = [];
  let cur: Seg = { start: 0, end: 0, level: 0 };
  lines.forEach((l, i) => {
    const h = l.match(HEADING);
    if (!h) return;
    if (i > cur.start) { cur.end = i; segs.push(cur); cur = { start: i, end: 0, level: h[1].length }; }
    else cur.level = h[1].length;
  });
  cur.end = lines.length;
  segs.push(cur);

  // 2. cut oversized segments where it is safe: a top-level bullet, or a line after a blank line; never inside a table
  // and never between a bullet and its indented sub-bullets
  const safe = (i: number) => {
    const l = lines[i];
    if (!l.trim() || /^\s/.test(l)) return false;
    if (isTable(l) && isTable(lines[i - 1])) return false;
    return TOP_BULLET.test(l) || !lines[i - 1]?.trim();
  };
  const pieces: Seg[] = [];
  for (const s of segs) {
    if (size(s.start, s.end) <= target) { pieces.push(s); continue; }
    let a = s.start, lastSafe = -1;
    for (let i = s.start + 1; i < s.end; i++) {
      if (size(a, i + 1) > target && lastSafe > a) { pieces.push({ start: a, end: lastSafe, level: a === s.start ? s.level : 0 }); a = lastSafe; }
      if (safe(i)) lastSafe = i;
    }
    pieces.push({ start: a, end: s.end, level: a === s.start ? s.level : 0 });
  }

  // 3. pack pieces into parts; start a new part at a top-level section once the current one is half full
  const chunks: Chunk[] = [];
  const push = (a: number, b: number) => {
    const text = lines.slice(a, b).join("\n");
    if (text.trim()) chunks.push({ text, context: contextAt(lines, a), startLine: a + 1, endLine: b });
  };
  let a = pieces[0]?.start ?? 0, b = a;
  for (const p of pieces) {
    const major = p.level >= 1 && p.level <= 2;
    if (b > a && (size(a, p.end) > target || (major && size(a, b) >= target * 0.5))) { push(a, b); a = p.start; }
    b = p.end;
  }
  push(a, b);
  return chunks;
}

/** Halve a part (when the AI's answer for it did not fit), keeping its heading trail. */
export function splitChunk(c: Chunk): Chunk[] {
  const parts = chunkDoc(c.text, Math.max(600, Math.ceil(c.text.length / 2)));
  if (parts.length < 2) return [c];
  return parts.map((p) => ({ ...p, context: [...c.context, ...p.context], startLine: c.startLine + p.startLine - 1, endLine: c.startLine + p.endLine - 1 }));
}
