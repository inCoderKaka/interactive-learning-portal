/** One picture each for the technique pages: windows, lists, text, numbers, range structures and design problems. */
import { hi, span, type Algo, type GEdge, type GNode, type S, type Step } from "../types.ts";

const and = (xs: (string | number)[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
type F = { note: string; tag?: Step["tag"]; at?: Step["at"]; ask?: Step["ask"] };

const countWindows: Algo = {
  title: "Count stretches with at most 2 different letters",
  about: "Fix the right end and push the left end until the window is valid. Then every start between left and right works too, so add the length of the window.",
  key: [["cur", "valid window"], ["bad", "too many kinds"], ["dim", "left behind"]],
  code: `
l = total = 0
for r in range(len(s)):
    window.add(s[r])
    while kinds(window) > 2:      #@shrink
        window.remove(s[l]); l += 1
    total += r - l + 1            #@count`,
  steps() {
    const s = [..."abacb"], out: Step[] = []; let l = 0, tot = 0;
    const f = (o: F, r: number, h: S = "cur"): Step => ({ ...o, rows: [{ cells: s, idx: true, range: r >= 0 ? [l, r] : undefined, hi: r >= 0 ? { ...span(0, l - 1, "dim"), ...span(l, r, h) } : {}, ptr: r >= 0 ? { l, r } : undefined }], vars: { total: tot } });
    out.push(f({ note: "A stretch is a group of neighbouring letters. We count them by their right end.", at: "count" }, -1));
    s.forEach((_, r) => { if (new Set(s.slice(l, r + 1)).size > 2) { out.push(f({ note: `"${s.slice(l, r + 1).join("")}" has 3 different letters. Move the left end.`, tag: ["3 kinds: shrink", "bad"], at: "shrink" }, r, "bad")); while (new Set(s.slice(l, r + 1)).size > 2) l++; }
      const n = r - l + 1, all = Array.from({ length: n }, (_, k) => s.slice(l + k, r + 1).join("")); if (r === 2) out.push(f({ note: "\"aba\" is valid.", at: "count" }, r)); if (r === 2) out[out.length - 1].ask = { q: "How many valid stretches end at this last a?", options: ["1", "3"], answer: 1, why: "aba, ba and a. A part of a valid stretch is valid as well." };
      tot += n; out.push(f({ note: `Valid stretches that end here: ${all.join(", ")}. That is ${n}, the length of the window.`, tag: [`+ ${n}`, "hit"], at: "count" }, r)); });
    out.push(f({ note: `${tot} stretches with at most 2 kinds. For exactly 2 kinds, count "at most 2" and take away "at most 1".`, tag: [`Total: ${tot}`, "hit"], at: "count" }, 4));
    return out;
  },
};

const ring: Algo = {
  title: "A queue in a fixed array: the ring",
  about: "Taking from the front of an array would leave a hole that everything has to move into. Instead, let two markers walk round and round. After the last place comes place 0 again.",
  key: [["done", "waiting"], ["cur", "just came in"], ["bad", "just left"], ["dim", "free"]],
  code: `
def push(x):
    data[tail] = x
    tail = (tail + 1) % size     #@push
def pop():
    x = data[head]
    head = (head + 1) % size     #@pop
    return x`,
  steps() {
    const N = 5, d: string[] = Array(N).fill(""), out: Step[] = []; let h = 0, t = 0, n = 0;
    const f = (o: F, i = -1, s: S = "cur"): Step => ({ ...o, rows: [{ cells: [...d], idx: true, hi: { ...hi(d.map((v, k) => [k, v ? "done" : "dim"])), ...(i >= 0 ? { [i]: s } : {}) }, ptr: h === t ? { "head, tail": h } : { head: h, tail: t } }], vars: { waiting: n } });
    const push = (x: string, ask?: Step["ask"]) => { if (ask) out.push(f({ note: `${x} arrives. The tail stands at ${t}.`, at: "push", ask })); d[t] = x; const p = t; t = (t + 1) % N; n++; out.push(f({ note: `${x} takes place ${p}. The tail moves on to ${t}${t === 0 ? ": after the last place comes the first" : ""}.`, tag: [`${x} in`, "cur"], at: "push" }, p)); };
    const pop = () => { const x = d[h], p = h; d[h] = ""; h = (h + 1) % N; n--; out.push(f({ note: `${x} came first, so ${x} leaves place ${p}. The head moves on. Nobody else had to move.`, tag: [`${x} out`, "bad"], at: "pop" }, p, "bad")); };
    out.push(f({ note: "Five places, all free. The head marks who leaves next, the tail where the next one goes.", at: "push" })); push("Ana"); push("Ben"); push("Cy"); pop(); pop(); push("Dee"); push("Eve"); push("Fay", { q: "Place 4 was the last one. Where does Fay go?", options: ["The queue is full", "Place 0"], answer: 1, why: "Places 0 and 1 are free again. The remainder (% 5) leads the tail back to the start." });
    out.push(f({ note: "The queue now runs over the edge: Cy, Dee, Eve, Fay. In and out both cost one step, for ever, without moving anyone.", tag: ["Round and round", "hit"], at: "pop" })); return out;
  },
};

const ternary: Algo = {
  title: "Finding a peak by asking two places",
  about: "The bars rise to one peak and then fall. Compare two places inside the range. The peak cannot lie beyond the lower one, so that part is out.",
  key: [["cur", "the two places"], ["bad", "thrown away now"], ["dim", "gone"], ["hit", "peak"]],
  code: `
while hi - lo > 2:
    a = lo + (hi - lo) // 3
    b = hi - (hi - lo) // 3
    if f(a) < f(b): lo = a + 1    #@left
    else: hi = b - 1              #@right
return the best of what is left   #@end`,
  steps() {
    const v = [2, 4, 7, 11, 16, 20, 23, 24, 22, 17, 11, 6, 3], out: Step[] = []; let lo = 0, h = v.length - 1, q = 0;
    const f = (o: F, x: Record<number, S>, p: Record<string, number>): Step => ({ ...o, bars: { vals: v, hi: { ...span(0, lo - 1, "dim"), ...span(h + 1, v.length - 1, "dim"), ...x }, ptr: p }, vars: { "still possible": h - lo + 1 } });
    out.push(f({ note: "One hill, no second one. We don't want to look at every bar.", at: "left" }, {}, { lo, hi: h }));
    while (h - lo > 2) { const t = Math.floor((h - lo) / 3), a = lo + t, b = h - t, L = v[a] < v[b]; if (!q++) out.push(f({ note: `Compare place ${a} (${v[a]}) with place ${b} (${v[b]}).`, at: "left" }, { [a]: "cur", [b]: "cur" }, { a, b })); if (q === 1) out[out.length - 1].ask = { q: "Can the peak lie to the left of a?", options: ["Yes", "No"], answer: L ? 1 : 0, why: L ? "Then the bars would only fall from there on, and b could not be higher than a." : "a is higher than b, so the hill may already be falling at a." }; out.push(f({ note: `${v[a]} is ${L ? "lower" : "not lower"} than ${v[b]}. So the peak is not ${L ? `at ${a} or left of it` : `at ${b} or right of it`}. A third is gone.`, tag: [L ? "Left third is out" : "Right third is out", "bad"], at: L ? "left" : "right" }, { ...(L ? span(lo, a, "bad") : span(b, h, "bad")), [L ? b : a]: "cur" }, { a, b })); if (L) lo = a + 1; else h = b - 1; }
    let m = lo; for (let i = lo; i <= h; i++) if (v[i] > v[m]) m = i;
    out.push(f({ note: `Only ${h - lo + 1} bars are left: look at them directly. The peak is ${v[m]} at place ${m}. The same idea works for smooth curves, where you stop when the range is small enough.`, tag: [`Peak: ${v[m]}`, "hit"], at: "end" }, { [m]: "hit" }, { peak: m })); return out;
  },
};

const copyList: Algo = {
  title: "Copying a list with extra arrows",
  about: "Each node also has a second arrow to any node. The copy must have the same arrows among its own nodes. Trick: put every copy right behind its original. Then \"the copy of X\" is always X.next.",
  key: [["cur", "originals"], ["hit", "copies"], ["front", "extra arrows"]],
  code: `
for each node: insert its copy right behind it   #@weave
for each node:
    if node.extra:
        node.next.extra = node.extra.next        #@extra
pull the two lists apart                         #@split`,
  steps() {
    const N = ["A", "B", "C"], R: [string, string][] = [["A", "C"], ["C", "B"]], X = (i: number) => 60 + i * 110; const c = (x: string) => `${x}'`;
    const f = (o: F, nodes: GNode[], edges: GEdge[]): Step => ({ ...o, graph: { nodes, edges } });
    const a1 = N.map((x, i): GNode => ({ id: x, x: X(i * 2), y: 60, label: x, s: "cur" })), wv = N.flatMap((x, i): GNode[] => [{ id: x, x: X(i * 2), y: i === 1 ? -5 : 60, label: x, s: "cur" }, { id: c(x), x: X(i * 2 + 1), y: i === 1 ? 235 : 170, label: c(x), s: "hit" }]);
    const chain: GEdge[] = N.flatMap((x, i): GEdge[] => [{ a: x, b: c(x), dir: true }, ...(i < 2 ? [{ a: c(x), b: N[i + 1], dir: true }] : [])]);
    const ex = (k: number, mk: boolean): GEdge[] => R.slice(0, k).flatMap(([p, q]): GEdge[] => [...(mk ? [{ a: c(p), b: c(q), dir: true, s: "front" as const, w: "extra" }] : [])]);
    const o1: GEdge[] = R.map(([p, q]) => ({ a: p, b: q, dir: true, s: "front", w: "extra" }));
    return [
      f({ note: "Three nodes. Besides the normal arrows, A has an extra arrow to C, and C has one to B.", at: "weave" }, [{ ...a1[0] }, { ...a1[1], y: 160 }, { ...a1[2] }], [{ a: "A", b: "B", dir: true }, { a: "B", b: "C", dir: true }, { a: "A", b: "C", dir: true, s: "front", w: "extra" }, { a: "C", b: "B", dir: true, s: "front", w: "extra" }]),
      f({ note: "Put a copy behind every node: A, A', B, B', C, C'. No table is needed to find a copy: it is always the next node.", tag: ["Weave in the copies", "hit"], at: "weave", ask: { q: "A's extra arrow leads to C. Where must the extra arrow of A' lead?", options: ["To C", "To C'"], answer: 1, why: "The copy must not point into the old list. And C' is simply C.next." } }, wv, [...chain, ...o1.slice(0, 1)]),
      f({ note: "A' gets its extra arrow: follow A's extra arrow to C, then go one step on to C'.", tag: ["A' → C'", "front"], at: "extra" }, wv, [...chain.map((e): GEdge => ({ ...e, s: "dim" })), ...o1.slice(0, 1), ...ex(1, true)]),
      f({ note: "The same for C': C's extra arrow leads to B, and behind it stands B'.", tag: ["C' → B'", "front"], at: "extra" }, wv, [...chain.map((e): GEdge => ({ ...e, s: "dim" })), ...o1.slice(1), ...ex(2, true)]),
      f({ note: "Pull the two lists apart by joining every second node again. The old list is as it was, and the copy stands on its own. Three walks, no extra table.", tag: ["Two separate lists", "hit"], at: "split" }, [...N.map((x, i): GNode => ({ id: x, x: 100 + i * 200, y: 60, label: x, s: "cur" })), ...N.map((x, i): GNode => ({ id: c(x), x: 100 + i * 200, y: 200, label: c(x), s: "hit" }))], [{ a: "A", b: "B", dir: true }, { a: "B", b: "C", dir: true }, { a: "A'", b: "B'", dir: true }, { a: "B'", b: "C'", dir: true }]),
    ];
  },
};

const stringBuild: Algo = {
  title: "Why adding letters one by one is slow",
  about: "In many languages a text cannot be changed. Adding one letter makes a new text and copies all the old letters. Collecting the pieces in a list and joining them once copies each letter once.",
  key: [["bad", "copied again"], ["cur", "new letter"], ["hit", "joined once"]],
  code: `
s = ""
for c in letters:
    s = s + c             # copies all of s  #@plus
parts = []
for c in letters:
    parts.append(c)       # one step         #@list
s = "".join(parts)        # one copy         #@join`,
  steps() {
    const w = [..."HELLO"], out: Step[] = []; let cp = 0, l = 0; const b = (i: number): Step["bars"] => ({ vals: [cp, l], below: ["s + c", "join"], hi: { [i]: "cur" } });
    out.push({ note: "We want to build HELLO letter by letter. The bars count copied letters.", at: "plus", rows: [{ label: "s", cells: ["", "", "", "", ""], hi: span(0, 4, "dim") }], bars: b(0) });
    w.forEach((c, i) => { cp += i + 1; out.push({ tag: [`${i + 1} letters copied`, "bad"], at: "plus", note: i ? `Add ${c}: a new text of ${i + 1} letters is made. The ${i} old one${i > 1 ? "s are" : " is"} copied along.` : `Add ${c}.`, rows: [{ label: "s", cells: w.map((x, k) => (k <= i ? x : "")), hi: { ...span(0, i - 1, "bad"), [i]: "cur", ...span(i + 1, 4, "dim") } }], bars: b(0), ask: i === 4 ? { q: "With 100,000 letters, how many would be copied?", options: ["About 100,000", "About 5,000,000,000"], answer: 1, why: "1 + 2 + 3 + … grows with the square of the length." } : undefined }); });
    out.push({ tag: ["Just collect", "cur"], at: "list", note: "Now with a list: each letter is put at the end. Nothing is copied yet.", rows: [{ label: "parts", cells: w, hi: span(0, 4, "cur") }], bars: b(1) }); l = 5;
    out.push({ tag: ["Join once", "hit"], at: "join", note: "join knows the full length, makes one block and copies each letter once: 5 instead of 15. In Java the same trick is called StringBuilder.", rows: [{ label: "s", cells: w, hi: span(0, 4, "hit") }], bars: b(1) }); return out;
  },
};

const zFn: Algo = {
  title: "Z-function: how much of the beginning repeats here?",
  about: "For every place, count how many letters from there on match the beginning of the text. A stretch that already matched is a copy of the beginning, so its numbers can be copied too.",
  key: [["done", "the beginning"], ["front", "matching stretch"], ["cur", "this place"], ["hit", "number written"]],
  code: `
for i in range(1, n):
    if i < right:                       # inside a known match
        z[i] = min(right - i, z[i - left])   #@copy
    while s[z[i]] == s[i + z[i]]:
        z[i] += 1                       #@grow
    if i + z[i] > right:
        left, right = i, i + z[i]       #@box`,
  steps() {
    const s = [..."aabcaabxaab"], n = s.length, z: (number | string)[] = ["–", ...Array(n - 1).fill("")], out: Step[] = []; let l = 0, r = 0, asked = false; const Z: number[] = [0];
    const f = (o: F, i: number, k = 0): Step => ({ ...o, rows: [{ label: "text", cells: s, idx: true, range: r > l ? [l, r - 1] : undefined, hi: { ...span(0, k - 1, "done"), ...span(i, i + k - 1, "front"), ...(i > 0 && !k ? { [i]: "cur" as const } : {}) } }, { label: "z", cells: [...z], hi: i > 0 && z[i] !== "" ? { [i]: "hit" } : {} }] });
    out.push(f({ note: "The first place is skipped: the text always matches itself.", at: "grow" }, 0));
    for (let i = 1; i < n; i++) { let k = 0; const inside = i < r, was = inside ? Math.min(r - i, Z[i - l]) : 0; if (inside && !asked) { asked = true; out.push(f({ note: `Place ${i} lies inside the frame, a stretch that equals the beginning. So here it looks just like place ${i - l}.`, at: "copy", ask: { q: `Place ${i - l} has the number ${Z[i - l]}. What do we know about place ${i}?`, options: ["Nothing, compare again", `It starts with the same number, ${was}`], answer: 1, why: "A copy of the text has the same matches, as far as the frame reaches." } }, i)); } k = was; while (i + k < n && s[k] === s[i + k]) k++; Z[i] = k; z[i] = k; const nb = i + k > r; if (nb) { l = i; r = i + k; } const copied = inside && was > 0; if (k || copied || i < 3) out.push(f({ note: `${copied ? `Copy ${was} from place ${i - (nb ? i : l) || i - l}. ` : ""}${k ? `"${s.slice(i, i + k).join("")}" is the same as the beginning${i + k < n ? `; then ${s[k]} and ${s[i + k]} differ` : ", up to the end of the text"}. Number: ${k}.` : `${s[i]} is not ${s[0]}. Number: 0.`}`.replace(/Copy (\d+) from place \d+\. /, copied ? `Copy the number ${was}, no comparing needed. ` : ""), tag: [`z[${i}] = ${k}`, k ? "hit" : "dim"], at: copied && k === was ? "copy" : nb && k ? ["grow", "box"] : "grow" }, i, k)); }
    out.push(f({ note: "To search for a pattern, write pattern + a separator + text and look for places whose number equals the length of the pattern. Each letter is compared successfully only once, so it is one pass.", tag: ["One pass", "hit"], at: "box" }, 0)); return out;
  },
};

const suffixes: Algo = {
  title: "Suffix array: a phone book of all endings",
  about: "Every part of a text is the beginning of one of its endings. Sort all endings like names in a phone book, and any part can be found by binary search.",
  key: [["cur", "looking here"], ["hit", "starts with \"an\""], ["dim", "ruled out"]],
  code: `
ends = all endings of "banana"      #@list
sa = sorted(ends)                   #@sort
find "an" in sa by binary search    #@find`,
  steps() {
    const w = "banana", E = [...w].map((_, i) => i), S0 = [...E].sort((a, b) => (w.slice(a) < w.slice(b) ? -1 : 1)), out: Step[] = [];
    const f = (o: F, ord: number[], st: (i: number, r: number) => S | undefined): Step => ({ ...o, grid: { rowH: ord.map((i) => `from ${i}`), cells: ord.map((i) => Array.from({ length: 6 }, (_, k) => w.slice(i)[k] ?? "")), s: ord.map((i, r) => Array.from({ length: 6 }, (_, k) => (w.slice(i)[k] ? st(i, r) : "dim" as const))) } });
    const pre = (i: number, r: number, k: S) => (w.slice(i).startsWith("an") ? "hit" as const : r === -1 ? k : undefined);
    out.push(f({ note: "The six endings of \"banana\", with the place where each one starts.", at: "list", ask: { q: "\"nan\" is inside banana. Which ending begins with it?", options: ["The one from 2: nana", "None"], answer: 0, why: "Start reading at any place inside a text and you get one of its endings." } }, E, () => undefined));
    out.push(f({ note: "Sorted like in a phone book. Endings that begin alike now stand together. Only the starting places are stored: 5, 3, 1, 0, 4, 2.", tag: ["Sorted", "front"], at: "sort" }, S0, () => undefined));
    out.push(f({ note: "Where does \"an\" appear? Look in the middle: \"banana\" comes after \"an\", so go up.", tag: ["Look in the middle", "cur"], at: "find" }, S0, (_, r) => (r === 3 ? "cur" : r > 3 ? "dim" : undefined)));
    out.push(f({ note: "All endings that begin with \"an\" are neighbours. They start at 3 and 1, so \"an\" appears twice in banana. Finding them took a few looks, however long the text is.", tag: ["Found at 1 and 3", "hit"], at: "find" }, S0, (i) => pre(i, 0, "cur")));
    return out;
  },
};

const lazy: Algo = {
  title: "Lazy updates: leave a note at the door",
  about: "Add 5 to all numbers in a big range. Boxes that lie completely inside get the change at once, plus a note: \"my children still need + 5\". The note is only passed on when somebody asks below.",
  key: [["hit", "changed, note left"], ["front", "on the way"], ["cur", "note passed down"]],
  code: `
def add(box, l, r, x):
    if box completely inside [l, r]:   #@note
        box.sum += x * box.length
        box.note += x; return
    pass the note down to the children #@push
    add(left, ...); add(right, ...)
    box.sum = left.sum + right.sum     #@fix`,
  steps() {
    const a = [1, 2, 3, 4], id = (l: number, r: number) => `${l}-${r}`, B: [number, number, number, number][] = [[0, 3, 300, 30], [0, 1, 160, 115], [2, 3, 440, 115], [0, 0, 90, 200], [1, 1, 230, 200], [2, 2, 370, 200], [3, 3, 510, 200]], sum: Record<string, number> = {}, note: Record<string, number> = {}; for (const [l, r] of B) sum[id(l, r)] = a.slice(l, r + 1).reduce((x, y) => x + y, 0);
    const f = (o: F, st: Record<string, S>): Step => ({ ...o, graph: { nodes: B.map(([l, r, x, y]) => ({ id: id(l, r), x, y, label: String(sum[id(l, r)]), s: st[id(l, r)], sub: note[id(l, r)] ? `note: + ${note[id(l, r)]}` : l === r ? `at ${l}` : `${l} to ${r}` })), edges: B.filter(([l, r]) => l < r).flatMap(([l, r]): GEdge[] => { const m = (l + r) >> 1; return [{ a: id(l, r), b: id(l, m) }, { a: id(l, r), b: id(m + 1, r) }]; }) } });
    const out = [f({ note: "Every box holds the sum of its range. The numbers are 1, 2, 3 and 4.", at: "note" }, {})];
    out.push(f({ note: "Add 5 to places 0 to 2. The top box is only partly covered: ask its children.", tag: ["+ 5 for 0 to 2", "front"], at: "push", ask: { q: "Box \"0 to 1\" lies completely inside. How much does its sum grow?", options: ["5", "10"], answer: 1, why: "Two numbers grow by 5 each." } }, { "0-3": "front" }));
    sum["0-1"] += 10; note["0-1"] = 5; out.push(f({ note: "Its sum grows by 2 × 5. We don't go further down. A note says that the children still have to be told.", tag: ["Leave a note", "hit"], at: "note" }, { "0-3": "front", "0-1": "hit" }));
    sum["2-2"] += 5; out.push(f({ note: "On the right only place 2 is inside: 3 becomes 8.", tag: ["Place 2: + 5", "hit"], at: "note" }, { "0-3": "front", "2-3": "front", "0-1": "hit", "2-2": "hit" }));
    sum["2-3"] += 5; sum["0-3"] += 15; out.push(f({ note: "On the way back up, repair the sums: 8 + 4 = 12, then 13 + 12 = 25.", tag: ["Repair the sums", "done"], at: "fix" }, { "2-3": "done", "0-3": "done", "0-1": "hit" }));
    note["0-1"] = 0; sum["0-0"] += 5; sum["1-1"] += 5; out.push(f({ note: "Later somebody asks for place 1. On the way down we meet the note, so now it is passed on: 1 becomes 6 and 2 becomes 7. The note is torn up.", tag: ["Pass the note on", "cur"], at: "push" }, { "0-3": "front", "0-1": "front", "0-0": "cur", "1-1": "cur" }));
    out.push(f({ note: "Place 1 is 7: correct. Work that nobody asks about is never done, so changing a million numbers costs only about 40 boxes.", tag: ["Place 1 = 7", "hit"], at: "push" }, { "1-1": "hit" })); return out;
  },
};

const blocks: Algo = {
  title: "Square-root blocks: whole boxes and loose ends",
  about: "Cut 16 numbers into 4 blocks of 4 and keep the sum of each. A long range is a few whole blocks plus a few loose numbers at its ends.",
  key: [["hit", "whole block"], ["front", "loose numbers"], ["dim", "outside"]],
  code: `
block = [sum of each group of 4]     #@prep
def range_sum(l, r):
    add the loose numbers at both ends   #@loose
    add the whole blocks in between      #@whole
def change(i, x):
    a[i] = x; repair one block sum       #@fix`,
  steps() {
    const a = [3, 1, 4, 1, 5, 9, 2, 6, 5, 3, 5, 8, 9, 7, 9, 3], bl = () => [0, 1, 2, 3].map((b) => a.slice(b * 4, b * 4 + 4).reduce((x, y) => x + y, 0)), out: Step[] = [], L = 2, R = 13;
    const f = (o: F, st: (i: number) => S | undefined, sb: Record<number, S> = {}, v?: number): Step => ({ ...o, grid: { rowH: [0, 1, 2, 3].map((b) => `block ${b}`), colH: ["", "", "", "", "sum"], cells: [0, 1, 2, 3].map((b) => [...a.slice(b * 4, b * 4 + 4), `Σ ${bl()[b]}`]), s: [0, 1, 2, 3].map((b) => [0, 1, 2, 3, 4].map((k) => (k === 4 ? sb[b] : st(b * 4 + k)))) }, vars: v === undefined ? undefined : { sum: v } });
    const inn = (i: number) => i >= L && i <= R; out.push(f({ note: "Places 0 to 15, four in each row. Σ is the sum of a row.", at: "prep" }, () => undefined));
    out.push(f({ note: "We want the sum from place 2 to place 13. That is 12 numbers.", tag: ["Sum of 2 to 13?", "front"], at: "loose", ask: { q: "Which rows can we take whole?", options: ["Rows 1 and 2", "All four"], answer: 0, why: "Rows 0 and 3 are only partly inside." } }, (i) => (inn(i) ? "front" : "dim")));
    const lo = a[2] + a[3] + a[12] + a[13]; out.push(f({ note: `Loose ends: 4 + 1 on the left and 9 + 7 on the right. Together ${lo}.`, tag: ["Loose ends", "front"], at: "loose" }, (i) => (inn(i) && (i < 4 || i > 11) ? "front" : "dim"), {}, lo));
    const t = lo + bl()[1] + bl()[2]; out.push(f({ note: `Whole rows: ${bl()[1]} + ${bl()[2]}, read from their sums. Total ${t}, with 6 additions instead of 12.`, tag: [`Total ${t}`, "hit"], at: "whole" }, (i) => (inn(i) ? (i < 4 || i > 11 ? "front" : undefined) : "dim"), { 1: "hit", 2: "hit" }, t));
    a[5] = 1; out.push(f({ note: "To change a number, repair just the sum of its own row. With a million numbers, both a question and a change take about a thousand steps: slower than a segment tree, but much easier to write.", tag: ["One sum to repair", "done"], at: "fix" }, (i) => (i === 5 ? "cur" : undefined), { 1: "done" })); return out;
  },
};

const swapRemove: Algo = {
  title: "Remove from the middle in one step",
  about: "We need to add, remove and pick a random item, each in one step. A list is good for picking, a table for finding. To remove without a gap, move the last item into the hole.",
  key: [["bad", "to be removed"], ["cur", "last one moves"], ["hit", "random pick"]],
  code: `
def remove(x):
    i = place[x]              #@find
    last = items[-1]
    items[i] = last           #@move
    place[last] = i
    items.pop(); del place[x] #@pop
def pick(): return random.choice(items)  #@pick`,
  steps() {
    let a = ["ant", "bee", "cat", "dog", "eel"]; const f = (o: F, h: Record<number, S> = {}, hot: string[] = []): Step => ({ ...o, rows: [{ label: "items", cells: a, idx: true, hi: h }], hold: [{ kind: "map", name: "place", hint: "where is it?", items: a.map((x, i) => ({ v: `${x}: ${i}`, s: hot.includes(x) ? "cur" as const : undefined })) }] }), out: Step[] = [];
    out.push(f({ note: "A list, and a table that knows the place of every item.", at: "find" })); out.push(f({ note: "Remove \"bee\". The table says: place 1. No searching.", tag: ["bee is at 1", "bad"], at: "find", ask: { q: "How do we close the gap in one step?", options: ["Move everything after it one place left", "Put the last item into the gap"], answer: 1, why: "The order does not matter here, and moving everything would take as many steps as there are items." } }, { 1: "bad" }, ["bee"]));
    out.push({ ...f({ note: "The last item, \"eel\", takes place 1. Correct its entry in the table.", tag: ["eel moves to 1", "cur"], at: "move" }), rows: [{ label: "items", cells: ["ant", "eel", "cat", "dog", "eel"], idx: true, hi: { 1: "cur", 4: "bad" } }], hold: [{ kind: "map", name: "place", hint: "where is it?", items: [{ v: "ant: 0" }, { v: "bee: 1", s: "bad" }, { v: "cat: 2" }, { v: "dog: 3" }, { v: "eel: 1", s: "cur" }] }] });
    a = ["ant", "eel", "cat", "dog"]; out.push(f({ note: "Cut off the end and delete \"bee\" from the table. Done, in the same few steps for five items or five million.", tag: ["No gap", "done"], at: "pop" }));
    out.push(f({ note: "Because there is never a gap, a random place always holds an item, and every item has the same chance.", tag: ["Random pick: 2", "hit"], at: "pick" }, { 2: "hit" })); return out;
  },
};

const setZeroes: Algo = {
  title: "Leave the notes in the grid itself",
  about: "If a box is 0, its whole row and column must become 0. Doing that at once would create new zeros and spoil everything. So first leave a note at the edge: the first box of the row and of the column.",
  key: [["bad", "a real 0"], ["front", "note"], ["dim", "cleared"]],
  code: `
for each box that is 0:
    first box of its row = 0        #@note
    first box of its column = 0
for each inner box:
    if its row note or column note is 0:  #@clear
        box = 0
clear the first row / column if they had a 0  #@edge`,
  steps() {
    const g = [[1, 2, 3, 4], [5, 0, 6, 7], [8, 9, 1, 0], [2, 3, 4, 5]], Z: [number, number][] = [[1, 1], [2, 3]], out: Step[] = []; const nt = new Set<string>(), cl = new Set<string>();
    const f = (o: F, cur?: [number, number]): Step => ({ ...o, grid: { cells: g.map((r) => [...r]), s: g.map((r, i) => r.map((_, j): S | undefined => (cur?.[0] === i && cur[1] === j ? "bad" : nt.has(`${i},${j}`) ? "front" : cl.has(`${i},${j}`) ? "dim" : Z.some(([a, b]) => a === i && b === j) ? "bad" : undefined))), arrows: cur ? [[cur, [cur[0], 0]], [cur, [0, cur[1]]]] : undefined } });
    out.push(f({ note: "Two real zeros. Their rows and columns must be cleared.", at: "note", ask: { q: "What goes wrong if we clear a row as soon as we see a 0?", options: ["The new zeros look like real ones", "Nothing"], answer: 0, why: "They would clear their columns too, and in the end nearly everything is 0." } }));
    for (const [i, j] of Z) { g[i][0] = 0; g[0][j] = 0; nt.add(`${i},0`); nt.add(`0,${j}`); out.push(f({ note: `The 0 in row ${i}, column ${j} leaves two notes: at the start of its row and at the top of its column. Nothing else changes.`, tag: ["Leave notes", "front"], at: "note" }, [i, j])); }
    for (let i = 1; i < 4; i++) for (let j = 1; j < 4; j++) if (!g[i][0] || !g[0][j]) { g[i][j] = 0; cl.add(`${i},${j}`); }
    out.push(f({ note: "Now go through the inner boxes. If the note of the row or of the column says 0, clear the box.", tag: ["Read the notes", "dim"], at: "clear" }));
    out.push(f({ note: "The first row and column had no 0 of their own, so they stay. Whether they had one must be remembered at the very beginning, before notes are written over them. No second grid was needed.", tag: ["Done", "hit"], at: "edge" })); return out;
  },
};

const pathCopy: Algo = {
  title: "Keep every old version, copy only one path",
  about: "Change one number in a tree but keep the old tree as well. Only the boxes on the way from the top to that number are new. Everything else is shared by both versions.",
  key: [["hit", "new version"], ["done", "shared by both"], ["dim", "only in the old version"]],
  code: `
def set(node, i, x):
    if node is a leaf: return Leaf(x)     #@leaf
    if i in left half:                    #@copy
        return Node(set(node.left, i, x), node.right)
    return Node(node.left, set(node.right, i, x))
versions.append(set(versions[-1], i, x))  #@root`,
  steps() {
    const V: Record<string, [number, number, number]> = { r: [230, 30, 10], a: [120, 120, 3], b: [340, 120, 7], a1: [60, 210, 1], a2: [170, 210, 2], b1: [285, 210, 3], b2: [395, 210, 4] }, E: [string, string][] = [["r", "a"], ["r", "b"], ["a", "a1"], ["a", "a2"], ["b", "b1"], ["b", "b2"]], NN: Record<string, [number, number, number]> = { "r2": [470, 30, 15], "b'": [510, 120, 12], "b1'": [510, 210, 8] };
    const f = (o: F, nw: string[], ne: [string, string][], old: Record<string, S> = {}): Step => ({ ...o, graph: { nodes: [...Object.entries(V).map(([id, [x, y, v]]): GNode => ({ id, x, y, label: String(v), s: old[id], sub: id === "r" ? "version 1" : undefined })), ...nw.map((id): GNode => ({ id, x: NN[id][0], y: NN[id][1], label: String(NN[id][2]), s: "hit", sub: id === "r2" ? "version 2" : undefined }))], edges: [...E.map(([a, b]): GEdge => ({ a, b, s: old[a] === "dim" ? "dim" : undefined })), ...ne.map(([a, b]): GEdge => ({ a, b, s: "hit" }))] } });
    return [
      f({ note: "Four numbers below: 1, 2, 3, 4. Each box above is the sum of its two children.", at: "root" }, [], []),
      f({ note: "The third number is to become 8, but we must still be able to look at the old tree.", at: "root", ask: { q: "Which boxes must be new?", options: ["All 7", "Only those from the top to that number"], answer: 1, why: "All the others hold the same sums as before, so both trees can use them." } }, [], [], { r: "cur", b: "cur", b1: "cur" }),
      f({ note: "Make a new leaf with 8. The old 3 stays where it is.", tag: ["New leaf", "hit"], at: "leaf" }, ["b1'"], []),
      f({ note: "Its parent is copied too. The copy points at the new 8 and at the old 4, which it shares.", tag: ["Copy the parent", "hit"], at: "copy" }, ["b1'", "b'"], [["b'", "b1'"], ["b'", "b2"]], { b2: "done" }),
      f({ note: "And the top: its copy points at the new right side and at the whole old left side. 3 new boxes instead of 7.", tag: ["Version 2", "hit"], at: "root" }, ["b1'", "b'", "r2"], [["b'", "b1'"], ["b'", "b2"], ["r2", "b'"], ["r2", "a"]], { b2: "done", a: "done", a1: "done", a2: "done", r: "dim", b: "dim", b1: "dim" }),
      f({ note: "Start at the old top and you see 10, start at the new one and you see 15. With a million numbers, a new version costs about 20 boxes. Git and many editors with undo work in the same way.", tag: ["Both versions live", "hit"], at: "root" }, ["b1'", "b'", "r2"], [["b'", "b1'"], ["b'", "b2"], ["r2", "b'"], ["r2", "a"]], { b2: "done", a: "done", a1: "done", a2: "done" }),
    ];
  },
};

const bitTrie: Algo = {
  title: "Best XOR partner: try to disagree",
  about: "XOR gives a 1 wherever two numbers differ. For the largest result, go through the binary digits from the left and always try to take the opposite one. The first digits are worth the most.",
  key: [["cur", "we are here"], ["hit", "opposite digit"], ["bad", "had to agree"]],
  code: `
node = root
for bit in number, from the left:
    if node has the opposite child:   #@opp
        result bit = 1; go there
    else:                             #@same
        result bit = 0; go to the same child`,
  steps() {
    const A = [3, 9, 5, 8, 2], Q = 5, b = (v: number) => v.toString(2).padStart(4, "0"), pre = new Set<string>([""]); A.forEach((v) => { for (let i = 1; i <= 4; i++) pre.add(b(v).slice(0, i)); }); const out: Step[] = [], xs: Record<string, number> = {}; let leaf = 0; const lay = (p: string): number => { const k = ["0", "1"].map((c) => p + c).filter((c) => pre.has(c)); return (xs[p] = k.length ? k.map(lay).reduce((x, y) => x + y, 0) / k.length : 50 + 95 * leaf++); }; lay("");
    const st: Record<string, S> = {}; const f = (o: F, cur: string, res: string): Step => ({ ...o, graph: { nodes: [...pre].map((p) => ({ id: p || "r", x: xs[p], y: 30 + p.length * 66, label: p ? p[p.length - 1] : "start", s: p === cur ? "cur" : st[p], sub: p.length === 4 ? String(parseInt(p, 2)) : undefined })), edges: [...pre].filter((p) => p).map((p) => ({ a: p.slice(0, -1) || "r", b: p, s: st[p] })) }, rows: [{ label: `${Q}`, cells: [...b(Q)], hi: cur.length < 4 ? { [cur.length]: "cur" } : {} }, { label: "result", cells: Array.from({ length: 4 }, (_, i) => res[i] ?? ""), hi: hi([...res].map((c, i) => [i, c === "1" ? "hit" : "bad"])) }] });
    out.push(f({ note: `The numbers ${A.join(", ")} are stored digit by digit, four digits each. Which of them gives the largest XOR with 5, which is 0101?`, at: "opp" }, "", "")); let p = "", r = "";
    for (let i = 0; i < 4; i++) { const w = b(Q)[i], op = w === "0" ? "1" : "0"; if (i === 0) out.push(f({ note: "The first digit of 5 is 0.", at: "opp", ask: { q: "Which way do we go?", options: ["To 0", "To 1"], answer: 1, why: "A difference here is worth 8, more than all later digits together (4 + 2 + 1 = 7)." } }, p, r)); const ok = pre.has(p + op); p += ok ? op : w; r += ok ? "1" : "0"; st[p] = ok ? "hit" : "bad"; out.push(f({ note: ok ? `Digit ${i + 1} of 5 is ${w}. There is a ${op}: take it. The result gets a 1, worth ${8 >> i}.` : `Digit ${i + 1} of 5 is ${w}. There is no ${op} here, so we have to agree. The result gets a 0.`, tag: [ok ? `Take ${op}: + ${8 >> i}` : "No choice", ok ? "hit" : "bad"], at: ok ? "opp" : "same" }, p, r)); }
    out.push(f({ note: `We have arrived at ${parseInt(p, 2)}. 5 XOR ${parseInt(p, 2)} = ${Q ^ parseInt(p, 2)}, the largest possible. Four steps, however many numbers are stored.`, tag: [`5 ^ ${parseInt(p, 2)} = ${Q ^ parseInt(p, 2)}`, "hit"], at: "opp" }, p, r)); return out;
  },
};

const turn: Algo = {
  title: "Left turn or right turn?",
  about: "Walk from A to B, then on to C. One multiplication tells you whether you turned left or right, with no angles. It is called the cross product.",
  key: [["cur", "the way"], ["hit", "left turn"], ["bad", "right turn"], ["front", "straight on"]],
  code: `
def turn(A, B, C):
    ax, ay = B.x - A.x, B.y - A.y     #@first
    bx, by = C.x - B.x, C.y - B.y     #@second
    z = ax * by - ay * bx             #@cross
    return "left" if z > 0 else "right" if z < 0 else "straight"  #@sign`,
  steps() {
    const A = [1, 1], B = [4, 2], Cs = [[6, 5], [7, 1], [7, 3]], X = (p: number[]) => ({ x: 40 + p[0] * 62, y: 330 - p[1] * 58 }), out: Step[] = [];
    const f = (o: F, C?: number[], s?: S, v?: Step["vars"]): Step => ({ ...o, graph: { nodes: [{ id: "A", ...X(A), label: "A", sub: "1, 1" }, { id: "B", ...X(B), label: "B", sub: "4, 2" }, { id: "D", ...X([7, 3]), label: C === Cs[2] ? "C" : "·", s: C === Cs[2] ? s : "dim", sub: C === Cs[2] ? "7, 3" : undefined }, ...(C && C !== Cs[2] ? [{ id: "C", ...X(C), label: "C", s, sub: C.join(", ") }] : [])], edges: [{ a: "A", b: "B", dir: true, s: "cur" }, { a: "B", b: "D", s: C === Cs[2] ? s : "dim", dir: C === Cs[2] }, ...(C && C !== Cs[2] ? [{ a: "B", b: "C", dir: true, s }] : [])] }, vars: v });
    out.push(f({ note: "From A to B we go 3 to the right and 1 up. The dashed line shows straight on.", at: "first" }, undefined, undefined, { "A to B": "3, 1" }));
    const nm = ["left", "right", "straight on"], tone: S[] = ["hit", "bad", "front"];
    Cs.forEach((C, i) => { const bx = C[0] - B[0], by = C[1] - B[1], z = 3 * by - bx; if (i === 1) out.push(f({ note: `Another C, at ${C.join(", ")}. From B we go ${bx} to the right and ${-by} down.`, at: "second", ask: { q: "Will the number be positive or negative?", options: ["Positive", "Negative"], answer: 1, why: "C lies below the dashed line, on the right-hand side of our way." } }, C, "cur")); out.push(f({ note: `From B to C: ${bx}, ${by}. Then 3 × ${by} − 1 × ${bx} = ${z}. ${z > 0 ? "Positive: we turn left." : z < 0 ? "Negative: we turn right." : "Zero: the three points lie on one line."}`, tag: [`${z}: ${nm[i]}`, tone[i]], at: ["second", "cross", "sign"] }, C, tone[i], { "A to B": "3, 1", "B to C": `${bx}, ${by}`, z })); });
    out.push(f({ note: "Only whole numbers, so no rounding errors. With this one test you can see if two lines cross, if a point lies inside a shape, and find the outline around a cloud of points.", tag: ["One test, many uses", "hit"], at: "sign" })); return out;
  },
};

const halves: Algo = {
  title: "Meet in the middle: two small lists instead of one huge one",
  about: "Which of these 6 numbers add up to 30? All 64 groups would be too many if there were 40 numbers. So split them, list the sums of each half, and look for two sums that fit together.",
  key: [["cur", "two sums"], ["dim", "ruled out"], ["hit", "fits"]],
  code: `
left = sorted(all sums of the first half)    #@list
right = sorted(all sums of the second half)
i, j = 0, len(right) - 1
while left[i] + right[j] != 30:
    if the sum is too small: i += 1          #@up
    else: j -= 1                             #@down`,
  steps() {
    const a = [3, 9, 14], b = [5, 8, 20], T = 30, all = (v: number[]) => Array.from({ length: 8 }, (_, m) => v.reduce((s, x, i) => s + ((m >> i) & 1 ? x : 0), 0)).sort((x, y) => x - y), L = all(a), R = all(b), out: Step[] = []; let i = 0, j = 7;
    const f = (o: F, go = true, s: S = "cur"): Step => ({ ...o, rows: [{ label: "numbers", cells: [...a, "|", ...b], hi: { 3: "dim" } }, { label: "sums left", cells: L, hi: go ? { ...span(0, i - 1, "dim"), [i]: s } : {}, ptr: go ? { i } : {} }, { label: "sums right", cells: R, hi: go ? { ...span(j + 1, 7, "dim"), [j]: s } : {}, ptr: go ? { j } : {} }] });
    out.push(f({ note: "Each half has 3 numbers, so 8 possible sums. Both lists are sorted.", tag: ["8 + 8 instead of 64", "front"], at: "list", ask: { q: "With 40 numbers, how many sums per half?", options: ["About 1 million", "About 1 million million"], answer: 0, why: "2 to the power of 20. All 40 at once would be 2 to the power of 40." } }, false));
    while (L[i] + R[j] !== T) { const s = L[i] + R[j], up = s < T; out.push(f({ note: `${L[i]} + ${R[j]} = ${s}: too ${up ? "small. The left sum must grow" : "big. The right sum must shrink"}.`, tag: [`${s} ${up ? "<" : ">"} ${T}`, "cur"], at: up ? "up" : "down" })); if (up) i++; else j--; }
    const pick = (v: number[], t: number) => { for (let m = 0; m < 8; m++) { const g = v.filter((_, k) => (m >> k) & 1); if (g.reduce((x, y) => x + y, 0) === t) return g; } return []; }; const g = [...pick(a, L[i]), ...pick(b, R[j])];
    out.push(f({ note: `${L[i]} + ${R[j]} = 30. So the group is ${and(g)}.`, tag: [`${g.join(" + ")} = 30`, "hit"], at: "up" }, true, "hit")); return out;
  },
};

const flatten: Algo = {
  title: "Laying a tree flat",
  about: "Walk through the tree and number the nodes as you enter them. Then every subtree becomes one unbroken stretch of the list, and range tools such as Fenwick trees work on trees too.",
  key: [["cur", "entering"], ["front", "still inside"], ["done", "finished"], ["hit", "one subtree"]],
  code: `
def walk(node):
    enter[node] = next number     #@in
    for child in node.children: walk(child)
    leave[node] = last number used  #@out
# subtree of x = list[enter[x] .. leave[x]]  #@use`,
  steps() {
    const T: [string, number, number, string?][] = [["A", 280, 30], ["B", 140, 110, "A"], ["C", 420, 110, "A"], ["D", 70, 190, "B"], ["E", 210, 190, "B"], ["F", 350, 190, "C"], ["G", 490, 190, "C"], ["H", 210, 270, "E"]], ord: string[] = [], lv: Record<string, number> = {}, path: string[] = [], out: Step[] = [], kid = (k: string) => T.filter((x) => x[3] === k).map((x) => x[0]);
    const f = (o: F, cur?: string, win?: string[]): Step => ({ ...o, graph: { nodes: T.map(([id, x, y]) => ({ id, x, y, label: id, s: win?.includes(id) ? "hit" : id === cur ? "cur" : path.includes(id) ? "front" : lv[id] !== undefined ? "done" : undefined, sub: ord.includes(id) ? `${ord.indexOf(id)}${lv[id] !== undefined ? `–${lv[id]}` : ""}` : undefined })), edges: T.filter((x) => x[3]).map((x) => ({ a: x[3]!, b: x[0], s: win?.includes(x[0]) && win.includes(x[3]!) ? "hit" : undefined })) }, rows: [{ label: "list", cells: Array.from({ length: 8 }, (_, i) => ord[i] ?? ""), idx: true, hi: { ...span(ord.length, 7, "dim"), ...(win ? hi(ord.map((x, i) => [i, win.includes(x) ? "hit" : undefined])) : cur ? { [ord.indexOf(cur)]: "cur" as const } : {}) }, range: win ? [ord.indexOf(win[0]), lv[win[0]]] : undefined }] });
    out.push(f({ note: "Eight nodes and an empty list.", at: "in" })); const go = (k: string) => { ord.push(k); path.push(k); out.push(f({ note: `Enter ${k}: it gets number ${ord.length - 1}.`, tag: [`${k} = ${ord.length - 1}`, "cur"], at: "in" }, k)); kid(k).forEach(go); path.pop(); lv[k] = ord.length - 1; }; go("A");
    out[4].ask = { q: "Which nodes stand directly after B in the list?", options: ["C and its children", "Everything below B"], answer: 1, why: "We only leave B when everything below it has been visited." };
    out.push(f({ note: "Under each node: its own number and the last number used below it.", at: "out" }));
    out.push(f({ note: "The subtree of B is B, D, E and H: places 1 to 4, without a gap. \"Sum of everything below B\" has become \"sum of places 1 to 4\".", tag: ["Subtree = stretch", "hit"], at: "use" }, undefined, ["B", "D", "E", "H"])); return out;
  },
};

const glue: Algo = {
  title: "Your own sorting rule: the biggest number by gluing",
  about: "Put 3, 30, 34, 5 and 9 side by side so that the result is as large as possible. Sorting by size fails. The right question for two pieces: which order gives the larger number?",
  key: [["cur", "comparing"], ["hit", "goes first"], ["done", "in place"]],
  code: `
def goes_first(a, b):
    return a + b > b + a       # glued as text   #@cmp
pieces.sort(by goes_first)     #@sort
return "".join(pieces)         #@join`,
  steps() {
    const a = ["3", "30", "34", "5", "9"], out: Step[] = []; const f = (o: F, h: Record<number, S> = {}, v?: Step["vars"]): Step => ({ ...o, rows: [{ cells: [...a], hi: h }], vars: v });
    out.push(f({ note: "Glued as they are: 3303459. We can do better.", at: "cmp", ask: { q: "Is \"3 then 30\" or \"30 then 3\" larger?", options: ["330", "303"], answer: 0, why: "330 is more than 303. So 3 goes before 30, although 30 is the bigger number." } }));
    for (let i = 1; i < a.length; i++) for (let j = i; j > 0; j--) { const x = a[j - 1], y = a[j], sw = y + x > x + y; out.push(f({ note: `${x} and ${y}: ${x + y} or ${y + x}? ${sw ? `${y + x} is larger, so ${y} moves in front.` : `${x + y} is larger, so they stay.`}`, tag: [sw ? `${y} before ${x}` : `${x} before ${y}`, "hit"], at: "cmp" }, { [j - 1]: sw ? "cur" : "hit", [j]: sw ? "hit" : "cur" }, { [x + y]: sw ? "smaller" : "larger", [y + x]: sw ? "larger" : "smaller" })); if (!sw) break; [a[j - 1], a[j]] = [y, x]; }
    out.push(f({ note: `Sorted by our rule: ${a.join(", ")}.`, tag: ["Sorted by the rule", "done"], at: "sort" }, span(0, 4, "done")));
    out.push(f({ note: `Glued: ${a.join("")}. A rule must be consistent: if a goes before b and b before c, then a must go before c. Otherwise sorting gives nonsense or an error.`, tag: [a.join(""), "hit"], at: "join" }, span(0, 4, "hit"))); return out;
  },
};

type TN = { k: number; p: number; l?: TN; r?: TN };
const treap: Algo = {
  title: "Treap: dice keep the tree bushy",
  about: "Each number throws a die when it arrives. The tree is sorted from left to right by number, and from top to bottom by dice: the higher roll stands above. Random rolls make long chains very unlikely.",
  key: [["cur", "just added"], ["done", "in the tree"]],
  code: `
add x at the bottom, like in a search tree   #@add
x.dice = random()
while x.dice > its parent's dice:            #@turn
    turn x up above its parent`,
  steps() {
    const seq: [number, number][] = [[1, 40], [2, 75], [3, 20], [4, 90], [5, 55], [6, 60], [7, 30]], out: Step[] = [], has: [number, number][] = []; const mk = (v: [number, number][]): TN | undefined => { if (!v.length) return; const m = v.reduce((a, b) => (b[1] > a[1] ? b : a)); return { k: m[0], p: m[1], l: mk(v.filter((x) => x[0] < m[0])), r: mk(v.filter((x) => x[0] > m[0])) }; };
    const f = (o: F, cur?: number): Step => { const nodes: GNode[] = [], edges: GEdge[] = []; let dep = 0; const w = (n: TN | undefined, d: number, par?: number) => { if (!n) return; dep = Math.max(dep, d + 1); nodes.push({ id: String(n.k), x: 40 + (n.k - 1) * 90, y: 30 + d * 76, label: String(n.k), sub: `dice ${n.p}`, s: n.k === cur ? "cur" : "done" }); if (par) edges.push({ a: String(par), b: String(n.k) }); w(n.l, d + 1, n.k); w(n.r, d + 1, n.k); }; w(mk([...has].sort((a, b) => a[0] - b[0])), 0); return { ...o, graph: { nodes, edges }, vars: { numbers: has.length, levels: dep } }; };
    seq.forEach(([k, p], i) => { has.push([k, p]); const up = has.filter((x) => x[1] < p).length; out.push(f({ note: i === 0 ? "1 arrives and rolls 40. The numbers come in sorted order, the worst case for a plain search tree: it would become a chain." : p === Math.max(...has.map((x) => x[1])) ? `${k} rolls ${p}, the highest so far, so it is turned all the way to the top. Everything smaller hangs on its left.` : `${k} rolls ${p}. ${up ? "It is turned up until a higher roll stands above it." : "The lowest roll: it stays at the bottom."}`, tag: [`${k} rolls ${p}`, "cur"], at: i ? ["add", "turn"] : "add", ask: k === 3 ? { q: "4 arrives next and rolls 90. Where will it end up?", options: ["At the bottom right", "At the top"], answer: 1, why: "90 beats every other roll." } : undefined }, k)); });
    out.push(f({ note: "Seven numbers in sorted order, but only 4 levels instead of 7. No heights to store, no special cases: luck does the balancing.", tag: ["4 levels, not 7", "hit"], at: "turn" })); return out;
  },
};

const hits: Algo = {
  title: "How many clicks in the last 5 minutes?",
  about: "Keep the times of the clicks in a queue. New ones go in at the back. When somebody asks, throw out everything at the front that is too old. What is left is the answer.",
  key: [["cur", "in the last 5 minutes"], ["bad", "too old"], ["dim", "gone"]],
  code: `
def click(now):
    queue.append(now)                #@in
def count(now):
    while queue and queue[0] <= now - 5:  #@old
        queue.popleft()
    return len(queue)                #@len`,
  steps() {
    const E: [number, boolean][] = [[1, false], [2, false], [4, false], [5, true], [6, false], [7, true], [11, true]], out: Step[] = []; let q: number[] = []; const all: number[] = [];
    const f = (o: F, now: number, bad: number[] = []): Step => ({ ...o, spans: { min: 0, max: 12, lanes: [{ label: "window", items: now ? [{ a: Math.max(0, now - 5), b: now, label: "last 5 minutes", s: "cur" }] : [] }, { label: "clicks", items: all.map((t) => ({ a: t - 0.18, b: t + 0.18, label: "", s: bad.includes(t) ? "bad" as const : q.includes(t) ? "cur" as const : "dim" as const })) }], at: now ? { x: now, label: `now: ${now}` } : undefined }, hold: [{ kind: "queue", name: "queue", hint: "click times", items: [...bad, ...q].map((v) => ({ v, s: bad.includes(v) ? "bad" as const : "cur" as const })) }] });
    out.push(f({ note: "Time runs from left to right, in minutes.", at: "in" }, 0));
    for (const [t, ask] of E) { if (!ask) { q.push(t); all.push(t); out.push(f({ note: `A click at minute ${t}. Put ${t} into the queue.`, tag: [`Click at ${t}`, "cur"], at: "in" }, t)); continue; } if (t === 7) out.push(f({ note: "At minute 7 somebody asks again.", at: "old", ask: { q: "Which clicks no longer count?", options: ["1 and 2", "Only 1", "None"], answer: 0, why: "Everything at minute 2 or before is 5 minutes old or more." } }, t)); const bad = q.filter((x) => x <= t - 5); q = q.filter((x) => x > t - 5); if (bad.length) out.push(f({ note: `At minute ${t}, ${and(bad)} ${bad.length > 1 ? "are" : "is"} too old. The oldest stand at the front, so we stop at the first one that still counts.`, tag: ["Throw out the old", "bad"], at: "old" }, t, bad)); out.push(f({ note: `Answer at minute ${t}: ${q.length}.`, tag: [`${q.length} click${q.length === 1 ? "" : "s"}`, "hit"], at: "len" }, t)); }
    out[out.length - 1].note += " Each click goes in once and out once. With millions of clicks, keep one counter per second instead of every single time."; return out;
  },
};

const nested: Algo = {
  title: "Walking through lists inside lists",
  about: "An iterator hands out one item at a time and remembers where it stopped. For lists inside lists, a stack remembers what is still to come. Open a list only when its first item is needed.",
  key: [["cur", "on top"], ["front", "a list, still closed"], ["hit", "handed out"]],
  code: `
stack = items, first one on top
def next():
    while the top is a list:       #@open
        take it off, put its items back, first on top
    return stack.pop()             #@give`,
  steps() {
    type I = number | I[]; const show = (x: I): string => (Array.isArray(x) ? `[${x.map(show).join(", ")}]` : String(x)), data: I[] = [1, [2, [3, 4]], 5]; let st: I[] = [...data].reverse(); const got: number[] = [], out: Step[] = [];
    const f = (o: F): Step => ({ ...o, hold: [{ kind: "stack", name: "still to come", items: st.map((x, i) => ({ v: show(x), s: Array.isArray(x) ? "front" as const : i === st.length - 1 ? "cur" as const : undefined })) }, { kind: "bag", name: "handed out", items: got.map((v) => ({ v, s: "hit" as const })) }] });
    out.push(f({ note: "The list is [1, [2, [3, 4]], 5]. Its three items go on the stack, the first one on top.", at: "open" })); let a = false;
    while (st.length) { const t = st[st.length - 1]; if (Array.isArray(t)) { if (!a) { a = true; out.push(f({ note: `Somebody calls next(). On top lies a list: ${show(t)}.`, at: "open", ask: { q: "What do we do?", options: ["Hand out the whole list", "Open it and put its items on the stack"], answer: 1, why: "next() promises single numbers." } })); } st = [...st.slice(0, -1), ...[...t].reverse()]; out.push(f({ note: `Open ${show(t)}: its items take its place, the first one on top.`, tag: ["Open the list", "front"], at: "open" })); } else { st = st.slice(0, -1); got.push(t); out.push(f({ note: `On top lies ${t}: hand it out.`, tag: [`next() → ${t}`, "hit"], at: "give" })); } }
    out.push(f({ note: "Nothing is left. We never unpacked more than was needed, so it would also work for a list too long to unpack.", tag: ["1, 2, 3, 4, 5", "hit"], at: "give" })); return out;
  },
};

const timeMap: Algo = {
  title: "What was the price at that moment?",
  about: "Never overwrite a value: write the new one behind it, with its time. The times are sorted all by themselves, so the last entry at or before any moment can be found by binary search.",
  key: [["cur", "looking here"], ["dim", "ruled out"], ["hit", "valid then"]],
  code: `
def set(value, time):
    log.append((time, value))        #@set
def get(time):
    find the last entry with entry.time <= time  #@find
    return its value, or nothing     #@get`,
  steps() {
    const L: [number, string][] = [[1, "€10"], [4, "€12"], [9, "€9"], [12, "€15"], [20, "€11"]], out: Step[] = []; const f = (o: F, n: number, h: Record<number, S> = {}, p?: Record<string, number>, at?: number): Step => ({ ...o, rows: [{ label: "time", cells: L.slice(0, n).map((x) => x[0]), hi: h, ptr: p }, { label: "price", cells: L.slice(0, n).map((x) => x[1]), hi: h }], spans: { min: 0, max: 24, lanes: [{ label: "valid", items: L.slice(0, n).map(([t, v], i) => ({ a: t, b: i + 1 < n ? L[i + 1][0] : 24, label: v, s: h[i] })) }], at: at !== undefined ? { x: at, label: `time ${at}` } : undefined } });
    out.push(f({ note: "At time 1 the price is set to €10.", tag: ["Append", "cur"], at: "set" }, 1, { 0: "cur" })); out.push(f({ note: "It changes four more times. Each change is written behind the others. Nothing is lost.", tag: ["5 entries", "cur"], at: "set" }, 5));
    const T = 11; out.push(f({ note: `What was the price at time ${T}? There is no entry with exactly this time.`, at: "find", ask: { q: "Which entry counts?", options: ["The nearest one, time 12", "The last one before, time 9"], answer: 1, why: "At time 11 nobody knew yet what would happen at 12." } }, 5, {}, undefined, T));
    let lo = 0, h = 5; while (lo < h) { const m = (lo + h) >> 1, ok = L[m][0] <= T; out.push(f({ note: `Look in the middle: time ${L[m][0]}. ${ok ? `Not after ${T}, so it may count, but a later one may be better.` : `After ${T}: too late, and so is everything behind it.`}`, tag: [ok ? "Not too late" : "Too late", ok ? "cur" : "bad"], at: "find" }, 5, { ...span(0, lo - 1, "dim"), ...span(h, 4, "dim"), [m]: ok ? "cur" : "bad" }, { mid: m }, T)); if (ok) lo = m + 1; else h = m; }
    out.push(f({ note: `The last entry that is not too late has time ${L[lo - 1][0]}: the price was ${L[lo - 1][1]}. Before time 1 there would be no answer.`, tag: [L[lo - 1][1], "hit"], at: "get" }, 5, { [lo - 1]: "hit" }, undefined, T)); return out;
  },
};

const indexedHeap: Algo = {
  title: "A heap you can look things up in",
  about: "A plain heap only shows its top. If the time of one task changes, you would have to search for it. So keep a second table that says at which place in the heap each task stands.",
  key: [["cur", "moving"], ["bad", "breaks the rule"], ["hit", "on top"]],
  code: `
def change(task, value):
    i = place[task]             #@find
    heap[i] = value
    while it is smaller than its parent:  #@up
        swap both, and update place  #@place`,
  steps() {
    const h: [string, number][] = [["A", 2], ["B", 5], ["C", 4], ["D", 9], ["E", 7], ["F", 8]], out: Step[] = [], P = [[290, 30], [150, 112], [430, 112], [80, 194], [220, 194], [360, 194]];
    const f = (o: F, st: Record<number, S> = {}): Step => ({ ...o, graph: { nodes: h.map(([n, v], i) => ({ id: n, x: P[i][0], y: P[i][1], label: `${n} ${v}`, s: st[i], sub: `place ${i}` })), edges: h.slice(1).map(([n], i) => ({ a: h[i >> 1][0], b: n })) }, hold: [{ kind: "map", name: "place", hint: "where is it?", items: [...h].map(([n], i): [string, number, S | undefined] => [n, i, st[i]]).sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([n, i, s]) => ({ v: `${n}: ${i}`, s })) }] });
    out.push(f({ note: "Six tasks with their times. The smallest time stands on top.", at: "find" }, { 0: "hit" })); out.push(f({ note: "Task E suddenly becomes urgent: from 7 down to 1.", at: "find", ask: { q: "How do we find E without the table?", options: ["Look through the whole heap", "Go left or right from the top"], answer: 0, why: "A heap is only sorted from top to bottom, not from left to right." } }));
    let i = h.findIndex((x) => x[0] === "E"); h[i] = ["E", 1]; out.push(f({ note: `The table says: E stands at place ${i}. Change it there.`, tag: [`E is at ${i}`, "cur"], at: "find" }, { [i]: "cur" }));
    while (i && h[(i - 1) >> 1][1] > h[i][1]) { const p = (i - 1) >> 1; out.push(f({ note: `${h[i][1]} is smaller than its parent ${h[p][0]} (${h[p][1]}): the rule is broken.`, tag: [`${h[i][1]} < ${h[p][1]}`, "bad"], at: "up" }, { [i]: "cur", [p]: "bad" })); [h[i], h[p]] = [h[p], h[i]]; out.push(f({ note: `Swap E and ${h[i][0]}, and correct both entries in the table.`, tag: ["Swap, update the table", "cur"], at: "place" }, { [p]: "cur", [i]: "front" })); i = p; }
    out.push(f({ note: "E is on top. Dijkstra uses this to shorten distances directly. The simpler way is to push the new value as well and ignore the old one when it comes up.", tag: ["E is next", "hit"], at: "up" }, { 0: "hit" })); return out;
  },
};

const fastPower: Algo = {
  title: "3 to the power of 13 in five multiplications",
  about: "13 is 8 + 4 + 1. So 3¹³ = 3⁸ × 3⁴ × 3¹. Squaring again and again gives 3¹, 3², 3⁴, 3⁸. Take only those that are needed.",
  key: [["cur", "this digit"], ["hit", "multiplied in"], ["dim", "not needed"]],
  code: `
result = 1
while n > 0:
    if n % 2 == 1:
        result = result * x % m   #@take
    x = x * x % m                 #@square
    n = n // 2`,
  steps() {
    const M = 1000, out: Step[] = [], B = [1, 0, 1, 1], P = [1, 2, 4, 8]; let r = 1, x = 3; const pw: (number | string)[] = ["", "", "", ""], used: Record<number, S> = {};
    const f = (o: F, i = -1): Step => ({ ...o, grid: { colH: P.map((p) => `3^${p}`), rowH: ["value", "needed?"], cells: [pw.map((v) => v), B.map((b) => (b ? "yes" : "no"))], s: [P.map((_, k) => (k === i ? "cur" : used[k])), P.map((_, k) => (k === i ? "cur" : used[k]))] }, vars: { result: r } });
    out.push(f({ note: "13 in binary is 1101, read from the right: 1, 0, 1, 1. So we need 3¹, not 3², but 3⁴ and 3⁸. To keep numbers small, we keep only the last three digits.", at: "take" }));
    P.forEach((p, i) => { pw[i] = x; const was = r; if (B[i]) { r = (r * x) % M; used[i] = "hit"; } else used[i] = "dim"; out.push(f({ note: `3^${p} is ${x}${i ? ", the square of the one before" : ""}. ${B[i] ? `Needed: ${was} × ${x} = ${was * x}${was * x >= M ? `, last three digits ${r}` : ""}.` : "Not needed: skip it, but we still need its square."}`, tag: [B[i] ? `× ${x}` : "Skip", B[i] ? "hit" : "dim"], at: B[i] ? ["take", "square"] : "square" }, i)); x = (x * x) % M; });
    out[2].ask = { q: "How often must we square for a power of one billion?", options: ["About 30 times", "About a billion times"], answer: 0, why: "Each squaring doubles the power: 2 to the 30 is about a billion." };
    out.push(f({ note: `3¹³ = 1,594,323, so the last three digits are ${r}. It is safe to cut after every multiplication, because the higher digits never influence the lower ones.`, tag: [`…${r}`, "hit"], at: "take" })); return out;
  },
};

const pascal: Algo = {
  title: "How many ways across the grid?",
  about: "Only right and down. The last step into a box comes from above or from the left, so add the ways to those two. The same numbers answer \"how many ways to choose\".",
  key: [["cur", "filling this box"], ["front", "added together"], ["hit", "answer"]],
  code: `
for r in range(rows):
    for c in range(cols):
        if r == 0 or c == 0: ways[r][c] = 1      #@edge
        else: ways[r][c] = ways[r - 1][c] + ways[r][c - 1]  #@add
# the same as choosing 3 of 6 steps: 6! / (3! * 3!)  #@choose`,
  steps() {
    const N = 4, g: (number | string)[][] = Array.from({ length: N }, (_, r) => Array.from({ length: N }, (_, c) => (r && c ? "" : 1))), out: Step[] = []; const f = (o: F, cur?: [number, number]): Step => ({ ...o, grid: { cells: g.map((r) => [...r]), s: g.map((r, i) => r.map((v, j): S | undefined => (cur?.[0] === i && cur[1] === j ? (o.at === "choose" ? "hit" : "cur") : cur && o.at === "add" && ((i === cur[0] - 1 && j === cur[1]) || (i === cur[0] && j === cur[1] - 1)) ? "front" : v === "" ? "dim" : undefined))), arrows: cur && o.at === "add" ? [[[cur[0] - 1, cur[1]], cur], [[cur[0], cur[1] - 1], cur]] : undefined } });
    out.push(f({ note: "Along the top and the left edge there is only one way: straight on.", at: "edge" }));
    for (let r = 1; r < N; r++) for (let c = 1; c < N; c++) { const u = Number(g[r - 1][c]), l = Number(g[r][c - 1]); g[r][c] = u + l; out.push(f({ note: `${u} ways from above and ${l} from the left: ${u + l}.`, tag: [`${u} + ${l} = ${u + l}`, "cur"], at: "add" }, [r, c])); }
    out[4].ask = { q: "Every way to the last corner has 3 steps right and 3 steps down. What decides the way?", options: ["Which 3 of the 6 steps go right", "How long the way is"], answer: 0, why: "All ways are 6 steps long. So counting ways is the same as choosing 3 out of 6." };
    out.push(f({ note: "20 ways. Choosing 3 of 6 steps gives the same: 6 × 5 × 4 ÷ (3 × 2 × 1) = 20. Turn the grid by 45° and you see Pascal's triangle.", tag: ["20 = 6 choose 3", "hit"], at: "choose" }, [3, 3])); return out;
  },
};

const shuffle: Algo = {
  title: "A fair shuffle",
  about: "Fill the places from the back. For each one, draw at random from the cards that are left, and swap. Every order comes up equally often.",
  key: [["cur", "place to fill"], ["front", "drawn"], ["done", "finished"]],
  code: `
for i in range(n - 1, 0, -1):
    j = random place from 0 to i     #@draw
    a[i], a[j] = a[j], a[i]          #@swap`,
  steps() {
    const a = ["A", "2", "3", "4", "5", "6"], J: Record<number, number> = { 5: 2, 4: 4, 3: 0, 2: 1, 1: 0 }, out: Step[] = []; const f = (o: F, h: Record<number, S>, p?: Record<string, number>): Step => ({ ...o, rows: [{ cells: [...a], idx: true, hi: h, ptr: p }] });
    out.push(f({ note: "Six cards in order.", at: "draw" }, {}));
    for (let i = 5; i > 0; i--) { const j = J[i]; out.push(f({ note: `Place ${i}. Draw one of the ${i + 1} cards at places 0 to ${i}: place ${j}, card ${a[j]}.`, tag: [`Draw ${a[j]}`, "front"], at: "draw", ask: i === 4 ? { q: "May a card stay where it is?", options: ["Yes, that must be possible", "No, it should always move"], answer: 0, why: "Leaving it out would make some orders impossible, and the shuffle unfair." } : undefined }, { ...span(i + 1, 5, "done"), [i]: "cur", [j]: j === i ? "cur" : "front" }, i === j ? { "i, j": i } : { i, j })); [a[i], a[j]] = [a[j], a[i]]; out.push(f({ note: `${j === i ? "It is already there." : "Swap."} Place ${i} is finished and will not be touched again.`, tag: [`Place ${i} done`, "done"], at: "swap" }, span(i, 5, "done"))); }
    out.push(f({ note: "6 × 5 × 4 × 3 × 2 = 720 equally likely ways to draw, and exactly 720 orders. Drawing from all six cards every time looks just as random, but favours some orders.", tag: ["Shuffled", "hit"], at: "swap" }, span(0, 5, "done"))); return out;
  },
};

export const TECHNIQUE_B: Record<string, Algo> = { "count-windows": countWindows, "ring-buffer": ring, "ternary-search": ternary, "copy-list": copyList, "string-build": stringBuild, "z-function": zFn, "suffix-array": suffixes, "lazy-tree": lazy, "sqrt-blocks": blocks, "swap-remove": swapRemove, "set-zeroes": setZeroes, "path-copy": pathCopy, "bit-trie": bitTrie, "turn-test": turn, "meet-middle": halves, "tree-flatten": flatten, "glue-sort": glue, treap, "hit-counter": hits, "nested-iterator": nested, "time-map": timeMap, "indexed-heap": indexedHeap, "fast-power": fastPower, pascal, shuffle };
