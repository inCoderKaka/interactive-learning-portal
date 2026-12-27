/** Quick search over a list of titles: every word you type must be in the row; titles that start with it come first. */
export interface Findable<T> { row: T; title: string; all: string }
const plain = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\p{L}\p{N}+#]+/gu, " ").trim();
export const findable = <T>(row: T, title: string, more = ""): Findable<T> => { const t = plain(title); return { row, title: ` ${t}`, all: ` ${t} ${plain(more)} ` }; };

/** the letters in this order, with others between them: "bnry" finds Binary. 0 when they aren't; more when they sit close together */
function loose(text: string, letters: string) {
  let at = -1, first = -1;
  for (const c of letters) { at = text.indexOf(c, at + 1); if (at < 0) return 0; if (first < 0) first = at; }
  return letters.length / (at - first + 1);
}

export function find<T>(list: Findable<T>[], query: string, max: number): { rows: T[]; total: number; best: number } {
  const q = plain(query); if (!q) return { rows: list.slice(0, max).map((x) => x.row), total: list.length, best: 0 };
  const words = q.split(" "), hits: { row: T; s: number; i: number }[] = [];
  list.forEach(({ row, title, all }, i) => {
    let s = title === ` ${q}` ? 40 : title.startsWith(` ${q}`) ? 20 : title.includes(` ${q}`) ? 10 : 0;
    for (const w of words) {
      const n = title.includes(` ${w}`) ? 6 : all.includes(` ${w} `) ? 5 : title.includes(w) ? 3 : all.includes(w) ? 1 : 0;
      if (!n) return; s += n;
    }
    hits.push({ row, s: s - title.length / 1000, i });
  });
  // nothing has the words: letters left out or a word half remembered still find something
  if (!hits.length && q.length > 2) { const letters = q.replaceAll(" ", ""); list.forEach(({ row, title }, i) => { const s = loose(title, letters); if (s > 0.4) hits.push({ row, s, i }); }); }
  hits.sort((x, y) => y.s - x.s || x.i - y.i);
  return { rows: hits.slice(0, max).map((x) => x.row), total: hits.length, best: hits[0]?.s ?? 0 };
}
