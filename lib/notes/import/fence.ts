// Documents exported from Google Docs or Word carry code as plain paragraphs, with every symbol escaped and no fence round
// it. This finds those runs and fences them, so that code stays code: indented, unescaped and in one piece. Pure.

const unescape = (s: string) => s.replace(/\\([_*[\]<>#\-+=!|~`.(){}&^$])/g, "$1");

/** a line that can only be code */
const STRONG = /[;{}]\s*(\/\/.*|\/\*.*)?$|^\s*(\/\/|\/\*|#include\b|using namespace|template\s*<|(class|struct|enum)\s+\w+.*[{:]?\s*$|(public|private|protected)\s*:|return\b.*;|(else\s+)?if\s*\(.*\)|else\b\s*(\{|$|\/\/)|for\s*\(.*|while\s*\(.*\)|do\s*\{|switch\s*\(|case\s+[\w'"]+\s*:|default\s*:|def\s+\w+\s*\(.*\)|(async\s+)?function\s+\w+\s*\(|(const|let|var|auto|int|long|bool|char|string|double|float|void|vector<|unordered_\w+<|map<|set<|multiset<|pair<|queue<|stack<|priority_queue<|deque<|list<)[\w<>,:\s*&]*\s*[\w[\]]+\s*(=|\(|\[|;|,\s*$))/;
/** could be a piece of a longer statement */
const WEAK = /^\s*[)\]}]|[,(&|?:+=<]\s*(\/\/.*)?$|^\s*(&&|\|\||[?:+*/.]|<<|>>)\s*\S|\w+\s*\([^)]*\)\s*(\/\/.*)?$|^\s*[\w.[\]>-]+\s*[-+*/]?=\s*\S+/;
const HEAD = /^\s*#{1,6}\s+/;

/** many words and next to no symbols: somebody is talking */
const prose = (l: string) => { const w = l.trim().split(/\s+/).filter((x) => /^[A-Za-z’',.-]{2,}$/.test(x)).length; return w >= 5 && !/[;{}]|\/\//.test(l) && w / l.trim().split(/\s+/).length > 0.6; };
const bare = (l: string) => unescape(l.replace(HEAD, "").replace(/^\s*(\*{1,3}|_{1,3})(.*?)\1\s*$/, "$2"));
/** a code line that was given a heading style by accident. Real headings are kept unless they are unmistakably code */
const codeHead = (l: string) => HEAD.test(l) && /^\s*(\*.*\*\s*)$/.test(l.replace(HEAD, "")) && STRONG.test(bare(l));

export function fenceCode(md: string): string {
  const lines = md.split("\n"), out: string[] = []; let i = 0;
  const code = (l: string) => (HEAD.test(l) ? codeHead(l) : !/^\s*(!\[|\||>)/.test(l) && !/^\s*([-*+]|\d+[.)])\s+\S/.test(l) && !prose(unescape(l)) && STRONG.test(unescape(l)));
  while (i < lines.length) {
    const l = lines[i];
    if (/^\s*(```|~~~)/.test(l)) { const f = l.trim().slice(0, 3); out.push(l); i++; while (i < lines.length && !lines[i].trim().startsWith(f)) out.push(lines[i++]); if (i < lines.length) out.push(lines[i++]); continue; }
    if (!l.trim() || !code(l)) { out.push(l); i++; continue; }
    // a run of code: it goes on while its brackets are open, or while code keeps coming
    const run: string[] = []; let depth = 0, solid = 0, j = i, last = i;
    for (; j < lines.length; j++) {
      const x = lines[j]; if (!x.trim()) { run.push(""); continue; }
      if (/^\s*(```|~~~|!\[|\|\s)/.test(x) || /!\[[^\]]*\]\[[^\]]+\]/.test(x)) break;
      const head = HEAD.test(x), is = code(x), t = bare(x); if (head && !is) break;
      if (!is) { let k = j + 1; while (k < lines.length && !lines[k].trim()) k++; const next = k < lines.length && code(lines[k]); if (prose(t) && !(depth > 0 && next)) break; if (depth <= 0 && !(WEAK.test(t) && (next || solid > 0) && !/^\s*([-*+]|\d+[.)])\s+\S/.test(x))) break; }
      run.push(t.replace(/\s+$/, "")); last = j; if (is) solid++;
      const clean = t.replace(/\/\/.*$/, "").replace(/"(\\.|[^"\\])*"|'(\\.|[^'\\])'/g, ""); depth = Math.max(0, depth + (clean.match(/\{/g)?.length ?? 0) - (clean.match(/\}/g)?.length ?? 0));
    }
    const body = run.slice(0, last - i + 1);
    if (solid >= 2 || /;\s*$/.test(body[0])) { const text = body.join("\n").replace(/\n{3,}/g, "\n\n"), ticks = text.includes("```") ? "~~~" : "```"; out.push("", ticks + langOf(text), text, ticks, ""); } else out.push(...lines.slice(i, last + 1));
    i = last + 1;
  }
  return out.join("\n");
}

function langOf(t: string) {
  if (/#include|vector<|nullptr|::|cout|unordered_|public:|int main\(/.test(t)) return "cpp";
  if (/System\.out|public (static|class)|ArrayList|new HashMap/.test(t)) return "java";
  if (/^\s*def \w+\(.*\).*:|^\s*(elif|import \w+$)/m.test(t)) return "python";
  if (/\b(const|let) \w+ =|=>|console\.log/.test(t)) return "js";
  return "cpp";
}
