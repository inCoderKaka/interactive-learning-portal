/** Sorting, text, range structures, bits, numbers, grids. */
import { hi, span, type Algo, type GEdge, type GNode, type S, type Step } from "../types.ts";

const and = (xs: (string | number)[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

const insertion: Algo = {
  title: "Insertion sort: like cards in your hand",
  about: "The left part is always sorted. Take the next card and slide it left past every bigger one.",
  key: [["cur", "the card in hand"], ["done", "sorted part"], ["bad", "bigger: moves right"]],
  code: `
for i in range(1, len(a)):
    card = a[i]                  #@take
    while the one on the left is bigger:  #@slide
        move it one place right
    put the card in the gap      #@put`,
  steps() {
    const a = [5, 2, 7, 1, 6, 3], out: Step[] = []; let moves = 0;
    const f = (note: string, tag: Step["tag"], at: string, h: Record<number, S>, ask?: Step["ask"]): Step => ({ note, tag, at, ask, bars: { vals: [...a], hi: h }, vars: { moves } });
    out.push(f("One card alone is sorted.", undefined, "take", { 0: "done" }));
    for (let i = 1; i < a.length; i++) {
      const x = a[i]; let j = i; out.push(f(`Take the ${x}. The ${i} card${i > 1 ? "s" : ""} on its left ${i > 1 ? "are" : "is"} sorted.`, [`Take ${x}`, "cur"], "take", { ...span(0, i - 1, "done"), [i]: "cur" }, i === 3 ? { q: "How many places will the 1 move?", options: ["1", "3"], answer: 1, why: "All three cards on its left are bigger." } : undefined));
      while (j > 0 && a[j - 1] > x) { a[j] = a[j - 1]; a[j - 1] = x; j--; moves++; }
      out.push(f(j === i ? `The left neighbour ${a[i - 1]} is not bigger. The ${x} stays.` : `${and(a.slice(j + 1, i + 1))} ${i - j > 1 ? "are" : "is"} bigger, so ${i - j > 1 ? "they move" : "it moves"} one place right and the ${x} drops into the gap.`, j === i ? ["Stays", "done"] : [`${i - j} place${i - j > 1 ? "s" : ""} left`, "hit"], j === i ? "put" : "slide", { ...span(0, i, "done"), ...span(j + 1, i, "bad"), [j]: "cur" }));
    }
    out.push(f(`Sorted with ${moves} moves. A nearly sorted list needs hardly any; a list in reverse needs about n × n ÷ 2.`, ["Sorted", "hit"], "put", span(0, 5, "done")));
    return out;
  },
};

const quickselect: Algo = {
  title: "Quickselect: find the 3rd smallest without sorting",
  about: "Pick one number as the pivot. Put smaller numbers on its left and bigger ones on its right. Now the pivot stands exactly where it belongs, and only one side can hold the answer.",
  key: [["cur", "pivot"], ["done", "smaller"], ["front", "bigger"], ["dim", "ruled out"], ["hit", "answer"]],
  code: `
while True:
    p = partition(lo, hi)    #@split
    if p == k: return a[p]   #@found
    if p < k: lo = p + 1     #@right
    else: hi = p - 1         #@left`,
  steps() {
    const a = [7, 2, 9, 4, 1, 8, 5], k = 2, n = a.length, out: Step[] = []; let lo = 0, h = n - 1, asked = false, looked = 0;
    const f = (note: string, tag: Step["tag"], at: string, x: Record<number, S>, ask?: Step["ask"], fl: Record<string, number> = {}): Step => ({ note, tag, at, ask, bars: { vals: [...a], hi: { ...span(0, lo - 1, "dim"), ...span(h + 1, n - 1, "dim"), ...x }, ptr: { "3rd": k, ...fl } }, vars: { "numbers looked at": looked } });
    out.push(f("If the row were sorted, the 3rd smallest would stand at the marked place.", undefined, "split", {}));
    for (;;) {
      const p = a[h]; out.push(f(`Take the last number, ${p}, as the pivot.`, [`Pivot ${p}`, "cur"], "split", { [h]: "cur" }));
      let i = lo; for (let j = lo; j < h; j++) { looked++; if (a[j] < p) { [a[i], a[j]] = [a[j], a[i]]; i++; } } [a[i], a[h]] = [a[h], a[i]];
      const side = { ...span(lo, i - 1, "done"), ...span(i + 1, h, "front"), [i]: "cur" as const };
      if (i === k) { out.push(f(`${p} has landed on the marked place, so it is the 3rd smallest. Neither side was ever fully sorted.`, [`3rd smallest: ${p}`, "hit"], "found", { ...side, [i]: "hit" })); return out; }
      const ask = asked ? undefined : (asked = true, { q: `${p} is now at place ${i}. Where is the 3rd smallest?`, options: ["On the left", "On the right"], answer: i < k ? 1 : 0, why: "The pivot is exactly where it belongs, so the marked place tells us which side to keep." });
      out.push(f(`Smaller numbers went left, bigger ones right. ${p} now stands where it would in the sorted row.`, ["Split", "done"], "split", side, ask));
      if (i < k) lo = i + 1; else h = i - 1;
      out.push(f(`The marked place is on the ${i < k ? "right" : "left"}. Forget the rest.`, ["One side is out", "bad"], i < k ? "right" : "left", {}));
    }
  },
};

const counting: Algo = {
  title: "Counting sort: no comparisons at all",
  about: "If there are only a few different values, just count how often each one appears. Then write them out in order.",
  key: [["cur", "now"], ["done", "written"]],
  code: `
count = [0] * 6
for x in a: count[x] += 1      #@count
for value in range(6):
    write value count[value] times  #@write`,
  steps() {
    const a = [4, 1, 3, 4, 0, 1, 4, 2, 1], c = [0, 0, 0, 0, 0, 0], res: number[] = [], out: Step[] = [];
    const f = (note: string, tag: Step["tag"], at: string, i: number, v?: number, ask?: Step["ask"]): Step => ({ note, tag, at, ask, rows: [{ label: "input", cells: a, hi: { ...span(0, i - 1, "dim"), ...(i < a.length ? { [i]: "cur" as const } : {}) } }, ...(res.length || i >= a.length ? [{ label: "output", cells: a.map((_, k) => res[k] ?? ""), hi: { ...span(0, res.length - 1, "done"), ...span(res.length, a.length - 1, "dim") } }] : [])], bars: { vals: [...c], below: c.map((_, k) => `value ${k}`), hi: v === undefined ? {} : { [v]: "cur" } } });
    a.forEach((x, i) => { c[x]++; out.push(f(`A ${x}: the bar for ${x} grows to ${c[x]}.`, [`${x} + 1`, "cur"], "count", i, x)); });
    out[out.length - 1].ask = { q: "Did we compare any two numbers?", options: ["Yes", "No"], answer: 1, why: "Each number went straight to its own bar. That is how this beats n log n." };
    c.forEach((n, v) => { if (!n) return; for (let k = 0; k < n; k++) res.push(v); out.push(f(`Write ${v} ${n === 1 ? "once" : `${n} times`}.`, [`${n} × ${v}`, "done"], "write", a.length, v)); });
    out.push(f("Sorted in two passes. It only pays when the values lie close together: for phone numbers we would need billions of bars.", ["Sorted", "hit"], "write", a.length));
    return out;
  },
};

const kmp: Algo = {
  title: "KMP: never read a letter twice",
  about: "For every place in the pattern, note how long a beginning of the pattern also ends there. After a mismatch that note says how much is still matched, so the text never has to go back.",
  key: [["done", "the beginning"], ["front", "the same letters again"], ["cur", "comparing"], ["bad", "different"]],
  code: `
k = 0                       # length matched so far
for i in range(1, len(p)):
    while k and p[i] != p[k]:
        k = note[k - 1]     #@back
    if p[i] == p[k]: k += 1  #@same
    note[i] = k             #@note`,
  steps() {
    const p = [..."ababcabab"], n = p.length, t: (number | string)[] = [0, ...Array(n - 1).fill("")], out: Step[] = []; let k = 0, asked = false;
    const f = (i: number, note: string, tag: Step["tag"], at: string, bad = false, ask?: Step["ask"]): Step => ({ note, tag, at: at === "note" && k ? ["same", "note"] : at, ask, rows: [{ label: "pattern", cells: p, idx: true, hi: { ...span(0, k - 1, "done"), ...(i > 0 ? span(i - (at === "note" ? k - 1 : k), i - (at === "note" ? 0 : 1), "front") : {}), ...(i > 0 && at !== "note" ? { [i]: bad ? "bad" as const : "cur" as const, [k]: bad ? "bad" as const : "cur" as const } : {}) }, ptr: i > 0 && at !== "note" ? { k, i } : undefined }, { label: "note", cells: t, hi: { ...span(0, i - 1, "done"), ...(at === "note" ? { [i]: "hit" as const } : {}) } }], vars: { matched: k } });
    out.push(f(0, "The first note is 0: a single letter has no shorter beginning.", undefined, "note"));
    for (let i = 1; i < n; i++) {
      while (k && p[i] !== p[k]) { const ask = asked ? undefined : (asked = true, { q: "Do we have to start again from 0?", options: ["Yes, always", "No, the notes know a shorter match"], answer: 1, why: `The matched part itself ends with a shorter beginning of length ${t[k - 1]}. Try to go on from there.` }); out.push(f(i, `"${p[i]}" and "${p[k]}" differ. ${k} letters had matched.`, ["Different", "bad"], "back", true, ask)); const was = k; k = Number(t[k - 1]); out.push(f(i, `The note for the last matched letter says ${k}. So fall back from ${was} to ${k}. The place i in the text does not move.`, [`${was} → ${k}`, "front"], "back")); }
      const eq = p[i] === p[k]; if (eq) k++; t[i] = k;
      out.push(f(i, eq ? `"${p[i]}" continues the beginning. The last ${k} letter${k > 1 ? "s are" : " is"} the same as the first ${k}. Note ${k}.` : `"${p[i]}" is not the first letter either. Note 0.`, [`Note ${k}`, eq ? "hit" : "dim"], "note"));
    }
    out.push(f(n - 1, "When searching in a text, the same notes are used: on a mismatch slide the pattern forward by what they say. Text and pattern are each read once.", ["Notes are ready", "hit"], "note"));
    return out;
  },
};

const rolling: Algo = {
  title: "Rolling hash: a fingerprint that slides",
  about: "Turn 3 digits into one number. To slide on, take the first digit out, shift, and put the next digit in. Comparing one number is quicker than comparing letters.",
  key: [["cur", "window"], ["bad", "goes out"], ["hit", "comes in / match"]],
  code: `
want = fingerprint(pattern)
have = fingerprint(first 3 digits)       #@first
for each next digit:
    have = (have - out * 100) * 10 + new  #@slide
    have = have % 97                     # keep it small
    if have == want: check the digits    #@check`,
  steps() {
    const t = [..."3141592653"].map(Number), pat = [5, 9, 2], M = 97, H = (x: number[]) => (x[0] * 100 + x[1] * 10 + x[2]) % M, want = H(pat), out: Step[] = []; let have = H(t.slice(0, 3));
    const f = (l: number, note: string, tag: Step["tag"], at: string, extra: Record<number, S> = {}, ask?: Step["ask"]): Step => ({ note, tag, at, ask, rows: [{ label: "text", cells: t, idx: true, range: [l, l + 2], hi: { ...span(l, l + 2, "cur"), ...extra } }, { label: "pattern", cells: pat, hi: {} }], vars: { "window's fingerprint": have, "pattern's fingerprint": want } });
    out.push(f(0, `The pattern 592 gets the fingerprint 592 mod 97 = ${want} (mod means the remainder after dividing). The first window, 314, gets ${have}.`, ["Two fingerprints", "cur"], "first", {}, { q: `${have} is not ${want}. Do we have to compare the digits?`, options: ["Yes", "No"], answer: 1, why: "Different fingerprints mean different digits for sure." }));
    for (let l = 1; l + 2 < t.length; l++) {
      const o = t[l - 1], nw = t[l + 2]; have = H(t.slice(l, l + 3)); const same = have === want, real = t.slice(l, l + 3).join("") === pat.join("");
      out.push(f(l, `Take out the ${o}, shift, put in the ${nw}: ${t.slice(l, l + 3).join("")} mod 97 = ${have}. ${same ? (real ? "The same fingerprint! Compare the digits to be sure: they match." : "The same fingerprint, but the digits differ: a false alarm.") : `Not ${want}, so go on.`}`, same ? [real ? "Match" : "False alarm", real ? "hit" : "bad"] : [`${have} ≠ ${want}`, "cur"], same ? "check" : "slide", same && real ? span(l, l + 2, "hit") : { [l - 1]: "bad", [l + 2]: "hit" })); if (same && real) break;
    }
    out.push(f(4, "Each slide costs the same few steps, whether the window has 3 letters or 3,000. Because two texts can share a fingerprint, a match is always checked once.", ["Found at 4", "hit"], "check", span(4, 6, "hit")));
    return out;
  },
};

const low = (i: number) => i & -i;
const fenwick: Algo = {
  title: "Fenwick tree: totals that are quick to change",
  about: "Each box stores the sum of a small stretch that ends at its position. Any total is made of a few stretches, and any change touches only a few.",
  key: [["cur", "this box"], ["hit", "used"], ["done", "covered"]],
  code: `
def total(i):               # sum of the first i numbers
    s = 0
    while i > 0:
        s += tree[i]; i -= i & -i   #@down
    return s
def add(i, x):
    while i <= n:
        tree[i] += x; i += i & -i   #@up`,
  steps() {
    const a = [3, 2, 5, 1, 4, 6, 2, 7], n = 8, t = Array(n + 1).fill(0), out: Step[] = []; a.forEach((v, i) => { for (let j = i + 1; j <= n; j += low(j)) t[j] += v; });
    const lanes = (st: Record<number, S>) => [8, 4, 2, 1].map((L) => ({ items: Array.from({ length: n }, (_, k) => k + 1).filter((i) => low(i) === L).map((i) => ({ a: i - L, b: i, label: `[${i}] ${t[i]}`, s: st[i] })) }));
    const f = (note: string, tag: Step["tag"], at: string, st: Record<number, S>, cells: Record<number, S> = {}, ask?: Step["ask"], vars?: Step["vars"]): Step => ({ note, tag, at, ask, vars, spans: { min: 0, max: n, lanes: lanes(st) }, rows: [{ label: "numbers 1–8", cells: a, hi: cells }] });
    out.push(f("Eight numbers below. Above them, each bar is one box of the tree: [6] 10 means that box 6 holds the sum of numbers 5 and 6. The length of a bar is the lowest 1 in the box number written in binary.", undefined, "down", {}));
    let i = 7, s = 0; const used: Record<number, S> = {}; const cov: Record<number, S> = {};
    out.push(f("Question: what do the first 7 numbers add up to?", ["Total of the first 7", "front"], "down", {}, span(0, 6, "front"), { q: "How many boxes do we need?", options: ["7", "3"], answer: 1, why: "7 = 4 + 2 + 1: one bar of each length." }));
    while (i > 0) { s += t[i]; used[i] = "hit"; Object.assign(cov, span(i - low(i), i - 1, "done")); const j = i - low(i); out.push(f(`Take box ${i}: it covers ${low(i) === 1 ? `number ${i}` : `numbers ${j + 1} to ${i}`} and holds ${t[i]}. Sum: ${s}. ${j ? `Go on at ${i} − ${low(i)} = ${j}.` : "Nothing is left."}`, [`+ ${t[i]} = ${s}`, "hit"], "down", { ...used }, { ...cov }, undefined, { sum: s })); i = j; }
    const st: Record<number, S> = {}; a[2] += 10; out.push(f("Now number 3 grows by 10. Every bar above it must grow too.", ["Number 3: + 10", "front"], "up", {}, { 2: "cur" }));
    for (let j = 3; j <= n; j += low(j)) { t[j] += 10; st[j] = "cur"; out.push(f(`Box ${j} covers number 3, so it grows to ${t[j]}. ${j + low(j) <= n ? `Next bar above: ${j} + ${low(j)} = ${j + low(j)}.` : "There is no longer bar."}`, [`Box ${j} + 10`, "cur"], "up", { ...st }, { 2: "cur" })); }
    out.push(f("Three boxes for a question, three for a change. With a million numbers it is about 20, instead of up to a million.", ["About log n boxes", "hit"], "up", {}));
    return out;
  },
};

const segment: Algo = {
  title: "Segment tree: ask only the boxes that fit",
  about: "Every box knows the sum of its stretch. To get the sum from 1 to 5, take boxes that lie completely inside, ignore those completely outside, and split the rest.",
  key: [["hit", "completely inside: take"], ["front", "partly inside: split"], ["bad", "outside: ignore"]],
  code: `
def ask(box):
    if box is completely outside: return 0      #@out
    if box is completely inside: return box.sum  #@in
    return ask(box.left) + ask(box.right)       #@split`,
  steps() {
    const a = [2, 1, 5, 3, 4, 6, 7, 2], L = 1, R = 5, out: Step[] = [], st: Record<string, S> = {}, W = 620; type B = { id: string; l: number; r: number; d: number; s: number }; const bs: B[] = [];
    const mk = (l: number, r: number, d: number) => { bs.push({ id: `${l}-${r}`, l, r, d, s: a.slice(l, r + 1).reduce((x, y) => x + y, 0) }); if (l < r) { const m = (l + r) >> 1; mk(l, m, d + 1); mk(m + 1, r, d + 1); } }; mk(0, 7, 0); let sum = 0;
    const f = (note: string, tag: Step["tag"], at: string, ask?: Step["ask"]): Step => ({ note, tag, at, ask, graph: { nodes: bs.map((b): GNode => ({ id: b.id, x: ((b.l + b.r + 1) / 2 / 8) * W, y: 30 + b.d * 74, label: String(b.s), s: st[b.id], sub: b.l === b.r ? `at ${b.l}` : b.id.replace("-", " to ") })), edges: bs.filter((b) => b.l < b.r).flatMap((b): GEdge[] => { const m = (b.l + b.r) >> 1; return [{ a: b.id, b: `${b.l}-${m}` }, { a: b.id, b: `${m + 1}-${b.r}` }]; }) }, vars: { sum } });
    out.push(f("The bottom row holds the numbers. Each box above is the sum of its two children. We want the sum from place 1 to 5.", undefined, "split"));
    const go = (l: number, r: number) => {
      const id = `${l}-${r}`, b = bs.find((x) => x.id === id)!, name = l === r ? `Place ${l}` : `Places ${l} to ${r}`;
      if (r < L || l > R) { st[id] = "bad"; out.push(f(`${name}: completely outside. Ignore it and everything below.`, ["Outside: ignore", "bad"], "out")); return; }
      if (l >= L && r <= R) { st[id] = "hit"; sum += b.s; out.push(f(`${name}: completely inside. Take its sum, ${b.s}, without looking below.`, [`Take ${b.s}`, "hit"], "in")); return; }
      st[id] = "front"; out.push(f(`${name}: partly inside. Ask both children.`, ["Split", "front"], "split", id === "0-3" ? { q: "Which of its children can be taken whole?", options: ["0 to 1", "2 to 3"], answer: 1, why: "2 to 3 lies completely between 1 and 5. 0 to 1 sticks out." } : undefined)); const m = (l + r) >> 1; go(l, m); go(m + 1, r);
    };
    go(0, 7);
    out.push(f(`The sum from 1 to 5 is ${sum}. Only a few boxes on each floor are ever opened. Changing one number means repairing the boxes on its way up: also one per floor.`, [`Sum: ${sum}`, "hit"], "in"));
    return out;
  },
};

const sparse: Algo = {
  title: "Sparse table: the smallest number in any range",
  about: "Prepare the minimum of every stretch of length 1, 2, 4. Any range can then be covered by two of them. They may overlap: counting a number twice does not change a minimum.",
  key: [["front", "first stretch"], ["done", "second stretch"], ["hit", "in both"]],
  code: `
low[0] = a
for j in 1, 2:                       # stretches of 2, 4
    low[j][i] = min(low[j - 1][i],
                    low[j - 1][i + 2 ** (j - 1)])  #@build
def smallest(l, r):
    j = longest power of two that fits             #@ask
    return min(low[j][l], low[j][r - 2 ** j + 1])  #@two`,
  steps() {
    const a = [7, 3, 8, 5, 9, 2, 6, 4], T: number[][] = [a], out: Step[] = [], name = ["length 1", "length 2", "length 4"]; const rows = (h: Record<number, Record<number, S>> = {}) => T.map((r, j) => ({ label: name[j], cells: Array.from({ length: 8 }, (_, i) => r[i] ?? ""), idx: j === T.length - 1, hi: { ...span(r.length, 7, "dim"), ...h[j] } }));
    out.push({ note: "Stretches of length 1 are the numbers themselves.", at: "build", rows: rows() });
    for (let j = 1; j <= 2; j++) { const p = T[j - 1], h = 1 << (j - 1); T.push(Array.from({ length: 8 - (1 << j) + 1 }, (_, i) => Math.min(p[i], p[i + h]))); out.push({ tag: [`All stretches of ${1 << j}`, "front"], at: "build", note: `A stretch of ${1 << j} is two stretches of ${h} side by side. The first one: min(${p[0]}, ${p[h]}) = ${T[j][0]}.`, rows: rows({ [j - 1]: { 0: "front", [h]: "done" }, [j]: { 0: "hit" } }) }); }
    const l = 1, r = 6, x = T[2][l], y = T[2][r - 3];
    out.push({ tag: ["Smallest from 1 to 6?", "front"], at: "ask", note: "The range has 6 numbers. The longest prepared stretch that fits has length 4.", rows: [{ label: "numbers", cells: a, idx: true, hi: span(l, r, "cur"), range: [l, r] }], ask: { q: "Two stretches of 4 cover 8 places, but we only have 6. Is that a problem?", options: ["Yes, two numbers count twice", "No, not for a minimum"], answer: 1, why: "The smallest number stays the smallest, however often you look at it. For a sum it would be wrong." } });
    out.push({ tag: [`min(${x}, ${y}) = ${Math.min(x, y)}`, "hit"], at: "two", note: `One stretch starts at 1 (smallest: ${x}), the other ends at 6 (smallest: ${y}). The answer is ${Math.min(x, y)}. Two looks, for a range of any size.`, spans: { min: 0, max: 8, lanes: [{ label: "first", items: [{ a: 1, b: 5, label: `smallest ${x}`, s: "front" }] }, { label: "second", items: [{ a: 3, b: 7, label: `smallest ${y}`, s: "done" }] }] }, rows: [{ label: "numbers", cells: a, idx: true, hi: { ...span(1, 2, "front"), ...span(3, 4, "hit"), ...span(5, 6, "done") }, range: [l, r] }] });
    out.push({ tag: ["Prepare once, ask often", "hit"], at: "two", note: "Preparing costs about n × log n steps, once. The price: if a number changes, the table has to be built again.", rows: rows() });
    return out;
  },
};

const xor: Algo = {
  title: "XOR: pairs cancel out",
  about: "Every number appears twice except one. XOR flips a bit (a 0 or 1) wherever the other number has a 1. Flipping the same bits twice brings you back, so pairs vanish.",
  key: [["cur", "bits that flip"], ["hit", "the lonely number"]],
  code: `
x = 0
for n in nums:
    x ^= n        #@flip
return x          #@end`,
  steps() {
    const a = [4, 1, 2, 1, 2], out: Step[] = []; let x = 0; const b = (v: number) => [...v.toString(2).padStart(3, "0")];
    out.push({ note: "x starts at 0: three switches, all off. Above: the numbers. Below: the same numbers in binary, with places worth 4, 2 and 1.", at: "flip", rows: [{ label: "numbers", cells: a }], grid: { colH: ["4", "2", "1"], rowH: ["x"], cells: [b(x)] } });
    a.forEach((n, i) => { const was = x; x ^= n; const f = b(n).map((c) => (c === "1" ? "cur" as const : undefined)); const back = a.slice(0, i).includes(n); out.push({ tag: [back ? `The second ${n} cancels the first` : `Flip with ${n}`, back ? "done" : "cur"], at: "flip", note: `${n} is ${b(n).join("")} in binary. Wherever it has a 1, flip that switch: ${b(was).join("")} becomes ${b(x).join("")}.${back ? ` This undoes what the first ${n} did.` : ""}`, rows: [{ label: "numbers", cells: a, hi: { ...span(0, i - 1, "dim"), [i]: "cur" } }], grid: { colH: ["4", "2", "1"], rowH: ["x before", `${n}`, "x after"], cells: [b(was), b(n), b(x)], s: [f, f, f] }, vars: { x }, ask: i === 2 ? { q: "Next comes the second 1. What happens to the last switch?", options: ["It goes off again", "It stays on"], answer: 0, why: "The first 1 switched it on, the second one flips it back." } : undefined }); });
    out.push({ tag: [`Only ${x} is left`, "hit"], at: "end", note: `Both 1s and both 2s have cancelled. What is left is ${x}, the number that appears once. No list of seen numbers was needed, and the order does not matter.`, rows: [{ label: "numbers", cells: a, hi: hi(a.map((n, i) => [i, n === x ? "hit" : "dim"])) }], grid: { colH: ["4", "2", "1"], rowH: ["x"], cells: [b(x)], s: [["hit", undefined, undefined]] }, vars: { x } });
    return out;
  },
};

const sieve: Algo = {
  title: "Finding primes by crossing out",
  about: "A prime can only be divided by 1 and itself. Take the next number that is not crossed out: it is prime. Then cross out everything it divides.",
  key: [["hit", "prime"], ["bad", "crossed out now"], ["dim", "crossed out before"]],
  code: `
for p in range(2, n + 1):
    if p * p > n: break           #@stop
    if p is not crossed out:      #@prime
        for m in range(p * p, n + 1, p):
            cross out m           #@cross`,
  steps() {
    const N = 40, x: Record<number, number> = {}, out: Step[] = []; const P = new Set<number>();
    const f = (note: string, tag: Step["tag"], at: string | string[], now = new Set<number>(), all = false, ask?: Step["ask"]): Step => ({ note, tag, at, ask, grid: { cells: Array.from({ length: 4 }, (_, r) => Array.from({ length: 10 }, (_, c) => r * 10 + c + 1)), s: Array.from({ length: 4 }, (_, r) => Array.from({ length: 10 }, (_, c): S | undefined => { const v = r * 10 + c + 1; return v === 1 ? "dim" : now.has(v) ? "bad" : x[v] ? "dim" : P.has(v) || all ? "hit" : undefined; })) } });
    out.push(f("The numbers 1 to 40. 1 does not count as a prime.", undefined, "prime"));
    for (let p = 2; p * p <= N; p++) { if (x[p]) continue; P.add(p); const now = new Set<number>(); for (let m = p * p; m <= N; m += p) if (!x[m]) { now.add(m); } out.push(f(`${p} is not crossed out, so it is prime. Cross out its multiples, starting at ${p} × ${p} = ${p * p}: ${p > 2 ? "smaller ones are gone already, because they also have a smaller divisor." : "4, 6, 8 and so on."}`, [`${p} is prime`, "hit"], ["prime", "cross"], now, false, p === 5 ? { q: "Next would be 7. After 7 × 7 = 49, do we have anything left to do?", options: ["Yes, go on to 40", "No, we can stop"], answer: 1, why: "49 is bigger than 40. Whatever is left has no divisor that we have not tried." } : undefined)); now.forEach((m) => (x[m] = p)); }
    const pr = Array.from({ length: N - 1 }, (_, i) => i + 2).filter((v) => !x[v]);
    out.push(f(`Everything that is left is prime: ${pr.length} numbers. We only had to cross out for 2, 3 and 5.`, [`${pr.length} primes`, "hit"], "stop", new Set(), true));
    return out;
  },
};

const spiral: Algo = {
  title: "Reading a grid in a spiral",
  about: "Keep four walls: top, right, bottom, left. Read along one wall, then move that wall inwards.",
  key: [["cur", "reading now"], ["done", "read"]],
  code: `
while top <= bottom and left <= right:
    read the top row;       top += 1     #@top
    read the right column;  right -= 1   #@right
    read the bottom row;    bottom -= 1  #@bottom
    read the left column;   left += 1    #@left`,
  steps() {
    const R = 4, C = 5, g = Array.from({ length: R }, (_, r) => Array.from({ length: C }, (_, c) => r * C + c + 1)), out: Step[] = [], seen = new Set<string>(), res: number[] = []; let t = 0, b = R - 1, l = 0, r = C - 1;
    const f = (note: string, tag: Step["tag"], at: string, now: [number, number][] = [], ask?: Step["ask"]): Step => ({ note, tag, at, ask, grid: { cells: g, s: g.map((x, i) => x.map((_, j): S | undefined => (now.some(([p, q]) => p === i && q === j) ? "cur" : seen.has(`${i},${j}`) ? "done" : undefined))) }, vars: { top: t, bottom: b, left: l, right: r }, hold: [{ kind: "bag", name: "read so far", items: res.map((v) => ({ v })) }] });
    out.push(f("The walls start at the edges of the grid.", undefined, "top"));
    const run = (cs: [number, number][], n: string, at: string, mv: () => void, wall: string) => { if (!cs.length) return; cs.forEach(([p, q]) => res.push(g[p][q])); mv(); out.push(f(`Read ${n}: ${cs.map(([p, q]) => g[p][q]).join(", ")}. Then the ${wall} wall moves in.`, [`${{ top: "→", right: "↓", bottom: "←", left: "↑" }[at]} ${n.replace(/^the |,.*/g, "")}`, "cur"], at, cs, at === "right" && t === 1 ? { q: "The bottom row comes next. Which way?", options: ["Left to right", "Right to left"], answer: 1, why: "We stand in the bottom right corner, so we walk back to the left." } : undefined)); cs.forEach(([p, q]) => seen.add(`${p},${q}`)); };
    const seq = (a: number, z: number) => { const s: number[] = []; if (a <= z) for (let i = a; i <= z; i++) s.push(i); return s; };
    while (t <= b && l <= r) { run(seq(l, r).map((c) => [t, c]), "the top row", "top", () => t++, "top"); run(seq(t, b).map((x) => [x, r]), "the right column", "right", () => r--, "right"); if (t <= b) run(seq(l, r).reverse().map((c) => [b, c]), "the bottom row, backwards", "bottom", () => b--, "bottom"); if (l <= r) run(seq(t, b).reverse().map((x) => [x, l]), "the left column, upwards", "left", () => l++, "left"); }
    out.push(f("The walls have met: everything has been read once. Before the bottom row and the left column, check that the walls have not crossed, or a middle row would be read twice.", ["Done", "hit"], "top"));
    return out;
  },
};

const rotate: Algo = {
  title: "Turning a picture by 90° without a copy",
  about: "Two easy moves make one hard one: first mirror along the diagonal, then turn every row round.",
  key: [["cur", "swapping"], ["front", "the diagonal stays"], ["hit", "result"]],
  code: `
for r in range(n):
    for c in range(r + 1, n):
        swap a[r][c], a[c][r]    #@flip
for row in a:
    row.reverse()                #@rev`,
  steps() {
    const n = 4, g = Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => r * n + c + 1)), out: Step[] = []; const top = new Set(g[0]);
    const f = (note: string, tag: Step["tag"], at: string, st: (r: number, c: number) => S | undefined, ask?: Step["ask"]): Step => ({ note, tag, at, ask, grid: { cells: g.map((r) => [...r]), s: g.map((r, i) => r.map((_, j) => st(i, j))) } });
    out.push(f("Watch the top row, 1 2 3 4. After the turn it must stand on the right, from top to bottom.", undefined, "flip", (r) => (r === 0 ? "hit" : undefined), { q: "Where does the 1 end up?", options: ["Bottom left", "Top right"], answer: 1, why: "Turning to the right moves the top left corner to the top right." }));
    for (let r = 0; r < n - 1; r++) { for (let c = r + 1; c < n; c++) [g[r][c], g[c][r]] = [g[c][r], g[r][c]]; out.push(f(`Swap the rest of row ${r + 1} with the rest of column ${r + 1}. The diagonal stays where it is.`, [`Row ${r + 1} ⇄ column ${r + 1}`, "cur"], "flip", (i, j) => (i === j ? "front" : (i === r && j > r) || (j === r && i > r) ? "cur" : undefined))); }
    out.push(f("Mirrored along the diagonal: rows have become columns. 1 2 3 4 now runs down the left side, but it belongs on the right.", ["Mirrored", "front"], "flip", (i, j) => (top.has(g[i][j]) ? "hit" : undefined)));
    g.forEach((r) => r.reverse());
    out.push(f("Turn every row round. 1 2 3 4 now runs down the right side: the picture has turned by 90°. For a left turn, reverse the columns instead.", ["Turned by 90°", "hit"], "rev", (i, j) => (top.has(g[i][j]) ? "hit" : undefined)));
    return out;
  },
};

const zeroOne: Algo = {
  title: "0–1 search: free steps jump the queue",
  about: "Moving along an open box is free, breaking a wall costs 1. Free moves go to the front of the queue, moves that cost 1 go to the back. So the queue stays sorted without a heap.",
  key: [["cur", "now"], ["done", "cost is final"], ["front", "in the queue"], ["bad", "wall"]],
  code: `
cell = queue.popleft()               #@pop
for nb in neighbours:
    if cost[cell] + step < cost[nb]:
        cost[nb] = cost[cell] + step
        if step == 0: queue.appendleft(nb)  #@front
        else: queue.append(nb)              #@back`,
  steps() {
    const m = ["..#.", "##..", "..#."].map((r) => [...r]), R = 3, C = 4, d = m.map((r) => r.map(() => Infinity)), done = new Set<string>(), out: Step[] = []; d[0][0] = 0; let q: [number, number][] = [[0, 0]]; let asked = false; const nm = ([r, c]: [number, number]) => `${"ABC"[r]}${c + 1}`;
    const f = (note: string, tag: Step["tag"], at: string | string[], cur?: [number, number], ask?: Step["ask"]): Step => ({ note, tag, at, ask, grid: { rowH: ["A", "B", "C"], colH: ["1", "2", "3", "4"], cells: m.map((r, i) => r.map((x, j) => (d[i][j] < Infinity ? d[i][j] : x === "#" ? "▦" : ""))), s: m.map((r, i) => r.map((x, j): S | undefined => (cur && cur[0] === i && cur[1] === j ? "cur" : done.has(`${i},${j}`) ? "done" : q.some(([a, b]) => a === i && b === j) ? "front" : x === "#" ? "bad" : undefined))) }, hold: [{ kind: "queue", name: "queue", hint: "cheapest first", items: q.map((p) => ({ v: `${nm(p)}: ${d[p[0]][p[1]]}`, s: "front" as const })) }] });
    out.push(f("Go from A1 to C4 and break as few walls (▦) as possible. The number in a box is the walls broken so far.", undefined, "pop"));
    while (q.length) {
      const p = q[0]; q = q.slice(1); const [r, c] = p; if (done.has(`${r},${c}`)) continue; done.add(`${r},${c}`); const fr: string[] = [], bk: string[] = [];
      for (const [x, y] of [[r, c + 1], [r + 1, c], [r, c - 1], [r - 1, c]]) if (m[x]?.[y]) { const w = m[x][y] === "#" ? 1 : 0; if (d[r][c] + w < d[x][y]) { d[x][y] = d[r][c] + w; const z: [number, number] = [x, y]; q = q.filter(([a, b]) => a !== x || b !== y); if (w) { q = [...q, z]; bk.push(nm(z)); } else { q = [z, ...q]; fr.push(nm(z)); } } }
      const ask = !asked && bk.length ? (asked = true, { q: "Why do walls go to the back?", options: ["Everything that costs less must be served first", "Walls are bigger"], answer: 0, why: "All boxes with the current cost come before those that cost one more." }) : undefined;
      out.push(f(`${nm(p)} is final with ${d[r][c]}.${fr.length ? ` Free: ${and(fr)}, to the front.` : ""}${bk.length ? ` Costs 1: ${and(bk)}, to the back.` : ""}${!fr.length && !bk.length ? " Nothing gets cheaper from here." : ""}`, fr.length ? [`${fr.join(", ")} to the front`, "hit"] : bk.length ? [`${bk.join(", ")} to the back`, "front"] : [`${nm(p)} is final`, "done"], fr.length && bk.length ? ["front", "back"] : fr.length ? "front" : bk.length ? "back" : "pop", p, ask)); if (r === R - 1 && c === C - 1) break;
    }
    out.push(f(`C4 costs ${d[2][3]}: that many walls must be broken. Like Dijkstra, but each box goes in at one end or the other, with no sorting.`, [`${d[2][3]} wall${d[2][3] > 1 ? "s" : ""}`, "hit"], "pop"));
    return out;
  },
};

export const NUMBER_ALGOS: Record<string, Algo> = { "insertion-sort": insertion, quickselect, "counting-sort": counting, kmp, "rolling-hash": rolling, fenwick, "segment-tree": segment, "sparse-table": sparse, "xor-single": xor, sieve, spiral, "rotate-image": rotate, "zero-one-bfs": zeroOne };
