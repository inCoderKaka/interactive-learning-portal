/** Recursion, choices, dynamic programming, greedy. */
import { hi, span, type Algo, type GEdge, type GNode, type S, type Step } from "../types.ts";

const and = (xs: (string | number)[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

const callStack: Algo = {
  title: "What the computer remembers while a function calls itself",
  about: "Each call waits for the one it started. The waiting calls pile up in memory, and only the top one is working.",
  key: [["cur", "working"], ["front", "waiting"], ["hit", "has its answer"]],
  code: `
def fact(n):
    if n == 1: return 1        #@base
    rest = fact(n - 1)         #@call
    return n * rest            #@back`,
  steps() {
    const out: Step[] = [], st: { n: number; r?: number }[] = [];
    const f = (note: string, tag: Step["tag"], at: string, ask?: Step["ask"]): Step => ({ note, tag, at, ask, hold: [{ kind: "stack", name: "waiting calls", items: st.map((x, i) => ({ v: x.r ? `fact(${x.n}) = ${x.r}` : `fact(${x.n})`, s: x.r ? "hit" as const : i === st.length - 1 ? "cur" as const : "front" as const })) }], rows: [{ label: "n", cells: [5, 4, 3, 2, 1], hi: hi([5, 4, 3, 2, 1].map((n, i) => { const x = st.find((y) => y.n === n); return [i, x?.r ? "hit" : x ? (st[st.length - 1] === x ? "cur" : "front") : st.length && n > st[0].n ? undefined : "dim"]; })) }], vars: { "calls in memory": st.length } });
    for (let n = 5; n >= 1; n--) { st.push({ n }); out.push(n > 1 ? f(`fact(${n}) needs fact(${n - 1}) before it can multiply, so it waits.`, [`fact(${n}) waits`, "front"], "call") : f("fact(1) knows its answer without asking anyone. This is where the calls stop.", ["No more calls", "cur"], "base", { q: "How many calls are in memory now?", options: ["1", "5"], answer: 1, why: "Four are still waiting for their answer. That is why recursion needs memory even without any list." })); }
    let r = 1; while (st.length) { const t = st[st.length - 1]; const was = r; if (t.n > 1) r *= t.n; t.r = r; out.push(f(t.n === 1 ? "It hands back 1 and leaves memory." : `fact(${t.n}) wakes up with ${was} and hands back ${t.n} × ${was} = ${r}.`, [`fact(${t.n}) = ${r}`, "hit"], t.n === 1 ? "base" : "back")); st.pop(); }
    out.push(f("Five calls deep means five places in memory, even though we never made a list. Too deep, and the program stops with a stack overflow: no room left for waiting calls.", ["Depth = memory", "hit"], "back"));
    return out;
  },
};

const mergeSort: Algo = {
  title: "Merge sort: why halving costs n log n",
  about: "Cut the list in half until single numbers are left, then merge the halves back in order. Every floor of the tree handles all 8 numbers once.",
  key: [["front", "cut"], ["cur", "merging now"], ["done", "sorted"]],
  code: `
def sort(a):
    if len(a) == 1: return a      #@base
    left = sort(first half)       #@cut
    right = sort(second half)
    return merge(left, right)     #@merge`,
  steps() {
    const a = [5, 2, 8, 1, 9, 3, 7, 4], out: Step[] = [], val: Record<string, number[]> = {}, st: Record<string, S> = {}; const lv = [1, 2, 4, 8];
    const id = (d: number, i: number) => `${d}.${i}`, W = 620;
    lv.forEach((k, d) => { for (let i = 0; i < k; i++) val[id(d, i)] = a.slice((i * 8) / k, ((i + 1) * 8) / k); });
    const f = (note: string, tag: Step["tag"], at: string, depth: number, ask?: Step["ask"], work?: string): Step => ({ note, tag, at, ask, graph: { nodes: lv.flatMap((k, d) => (d > depth ? [] : Array.from({ length: k }, (_, i): GNode => ({ id: id(d, i), x: ((i + 0.5) / k) * W, y: 30 + d * 72, label: val[id(d, i)].join(" "), s: st[id(d, i)] })))), edges: lv.flatMap((k, d) => (d === 0 || d > depth ? [] : Array.from({ length: k }, (_, i): GEdge => ({ a: id(d - 1, i >> 1), b: id(d, i) })))) }, vars: work ? { "numbers moved so far": work } : undefined });
    out.push(f("Eight numbers in a mess.", undefined, "cut", 0));
    for (let d = 0; d < 3; d++) { for (let i = 0; i < lv[d]; i++) st[id(d, i)] = "front"; out.push(f(`Cut every part in half: ${lv[d + 1]} parts of ${8 / lv[d + 1]}.`, [`${lv[d + 1]} parts`, "front"], "cut", d + 1, d === 2 ? { q: "How often did we cut?", options: ["3 times", "8 times"], answer: 0, why: "8 → 4 → 2 → 1. Doubling the list adds only one more cut. That count is called log n." } : undefined)); }
    for (let i = 0; i < 8; i++) st[id(3, i)] = "done"; out.push(f("A single number is always sorted. Now the real work starts, from the bottom up.", ["Singles are sorted", "done"], "base", 3));
    let moved = 0;
    for (let d = 2; d >= 0; d--) { for (let i = 0; i < lv[d]; i++) { val[id(d, i)] = [...val[id(d, i)]].sort((x, y) => x - y); st[id(d, i)] = "cur"; } moved += 8; out.push(f(`Merge neighbours into sorted parts of ${8 / lv[d]}. Each merge only compares the two fronts. This floor moves all 8 numbers once.`, [`Floor of ${8 / lv[d]}s: 8 moves`, "cur"], "merge", 3, undefined, String(moved))); for (let i = 0; i < lv[d]; i++) st[id(d, i)] = "done"; }
    out.push(f("3 floors with 8 moves each: 24. In general, n numbers on each of log n floors: n log n. Comparing every pair would have taken n × n = 64.", ["8 × 3 = 24 moves", "hit"], "merge", 3, undefined, "24"));
    return out;
  },
};

const subsets: Algo = {
  title: "Every choice: take it or leave it",
  about: "List all subsets of 1, 2, 3. Pick a number, explore everything that follows from that choice, then take the number back and try the next one.",
  key: [["cur", "we are here"], ["front", "on the way"], ["done", "written down"]],
  code: `
def go(start):
    result.append(copy of chosen)     #@save
    for i in range(start, 3):
        chosen.append(nums[i])        #@take
        go(i + 1)
        chosen.pop()                  #@undo`,
  steps() {
    const N = [1, 2, 3], out: Step[] = [], ns: GNode[] = [], es: GEdge[] = [], res: string[] = [], path: string[] = []; const ch: number[] = [];
    const X: Record<string, [number, number]> = { "": [250, 30], "1": [140, 110], "2": [320, 110], "3": [450, 110], "1,2": [70, 190], "1,3": [210, 190], "2,3": [330, 190], "1,2,3": [70, 270] };
    const f = (note: string, tag: Step["tag"], at: string, cur: string, ask?: Step["ask"]): Step => ({ note, tag, at, ask, graph: { nodes: ns.map((n) => ({ ...n, s: n.id === cur ? "cur" : path.includes(n.id) ? "front" : "done" })), edges: es.map((e) => ({ ...e })) }, hold: [{ kind: "stack", name: "chosen", items: ch.map((v) => ({ v, s: "front" as const })) }, { kind: "bag", name: "subsets", items: res.map((v) => ({ v: `{${v}}`, s: "done" as const })) }] });
    const go = (s: number) => {
      const k = ch.join(","); ns.push({ id: k, x: X[k][0], y: X[k][1], label: k ? `{${k}}` : "{ }" }); path.push(k); res.push(k);
      out.push(f(k ? `Take ${ch[ch.length - 1]}. {${k}} is a subset: write it down.` : "Nothing chosen yet. The empty set counts too: write it down.", [`{${k || " "}}`, "cur"], k ? "take" : "save", k, k === "1,2,3" ? { q: "No numbers are left. What now?", options: ["Finished", "Take back the 3 and look for another choice"], answer: 1, why: "Going back one step and trying the next choice is what gives backtracking its name." } : undefined));
      for (let i = s; i < 3; i++) { const nk = [...ch, N[i]].join(","); es.push({ a: k, b: nk, w: `+${N[i]}` }); ch.push(N[i]); go(i + 1); const x = ch.pop()!; out.push(f(`Take back ${x}. We are at {${k || " "}} again, as if ${x} had never been chosen.`, [`Undo ${x}`, "bad"], "undo", k)); }
      path.pop();
    };
    go(0);
    out.push({ ...f("8 subsets: every number doubles the count, because it can be in or out. 2 × 2 × 2 = 8.", ["8 subsets", "hit"], "save", "none") });
    return out;
  },
};

const permutations: Algo = {
  title: "Every order: who sits next?",
  about: "Three friends, three seats. Fill the first seat with anyone, the next with anyone who is still standing. Then undo and try someone else.",
  key: [["cur", "just sat down"], ["done", "full order"], ["front", "on the way"]],
  code: `
def go():
    if all seats are full:        #@save
        result.append(copy of seats); return
    for p in people:
        if p is already seated: continue   #@skip
        seats.append(p); go()     #@take
        seats.pop()               #@undo`,
  steps() {
    const P = ["A", "B", "C"], out: Step[] = [], ns: GNode[] = [{ id: "r", x: 300, y: 30, label: "start" }], es: GEdge[] = [], res: string[] = [], seat: string[] = []; const path = ["r"]; let leaf = 0;
    const f = (note: string, tag: Step["tag"], at: string | string[], cur: string, ask?: Step["ask"]): Step => ({ note, tag, at, ask, graph: { nodes: ns.map((n) => ({ ...n, s: n.id === cur ? "cur" : path.includes(n.id) ? "front" : n.id.length === 3 ? "done" : undefined })), edges: es.map((e) => ({ ...e })) }, rows: [{ label: "seats", cells: [0, 1, 2].map((i) => seat[i] ?? ""), hi: { ...span(0, seat.length - 1, "front"), ...span(seat.length, 2, "dim") } }], hold: [{ kind: "bag", name: "orders", items: res.map((v) => ({ v, s: "done" as const })) }] });
    out.push(f("All three are standing.", undefined, "take", "r"));
    const go = (d: number, id: string) => {
      if (d === 3) { res.push(id); out.push(f(`All seats are full: ${id} is one complete order.`, [id, "hit"], "save", id, id === "ABC" ? { q: "Which order do we reach next?", options: ["BAC", "ACB"], answer: 1, why: "Undo as little as possible: C and B stand up, then C sits down first." } : undefined)); leaf++; return; }
      const free = P.filter((p) => !seat.includes(p));
      free.forEach((p, i) => { const nid = (id === "r" ? "" : id) + p; const x = d === 0 ? 100 + P.indexOf(p) * 200 : d === 1 ? 50 + leaf * 100 : 50 + leaf * 100; ns.push({ id: nid, x, y: 30 + (d + 1) * 78, label: p }); es.push({ a: id, b: nid }); seat.push(p); path.push(nid); if (d < 2) out.push(f(`${p} takes seat ${d + 1}. Still standing: ${and(free.filter((_, k) => k !== i))}.`, [`${p} in seat ${d + 1}`, "cur"], d ? ["skip", "take"] : "take", nid)); go(d + 1, nid); seat.pop(); path.pop(); });
      if (id !== "r" && d === 1) out.push(f(`Every order that starts with ${id} is done. ${id} stands up again.`, [`Undo ${id}`, "bad"], "undo", "r"));
    };
    go(0, "r");
    out.push(f("3 choices for the first seat, 2 for the second, 1 for the last: 3 × 2 × 1 = 6 orders. With 10 friends it is already 3,628,800.", ["6 orders", "hit"], "save", "none"));
    return out;
  },
};

const queens: Algo = {
  title: "Four queens that must not see each other",
  about: "Put one queen in each row. Queens attack along rows, columns and diagonals. If a row has no safe place, the mistake was made earlier: go back and move the queen above.",
  key: [["hit", "queen"], ["bad", "attacked"], ["cur", "trying"]],
  code: `
def place(row):
    if row == 4: return True          #@end
    for col in range(4):
        if safe(row, col):            #@try
            put a queen at (row, col)
            if place(row + 1): return True
            take the queen away       #@undo
    return False                      #@stuck`,
  steps() {
    const N = 4, q: number[] = [], out: Step[] = []; let asked = false; const safe = (r: number, c: number) => q.every((x, i) => x !== c && Math.abs(x - c) !== r - i);
    const f = (note: string, tag: Step["tag"], at: string | string[], ask?: Step["ask"]): Step => ({ note, tag, at, ask, grid: { cells: Array.from({ length: N }, (_, r) => Array.from({ length: N }, (_, c) => (q[r] === c ? "Q" : ""))), s: Array.from({ length: N }, (_, r) => Array.from({ length: N }, (_, c): S | undefined => (q[r] === c ? (r === q.length - 1 ? "hit" : "done") : r >= q.length && !safe(r, c) ? "bad" : undefined))) }, vars: { queens: q.length } });
    out.push(f("An empty board with 4 rows.", undefined, "try"));
    const go = (r: number): boolean => {
      if (r === N) return true; let any = false;
      for (let c = 0; c < N; c++) if (safe(r, c)) { any = true; q.push(c); out.push(f(`Row ${r + 1}: column ${c + 1} is safe. The red boxes below are now attacked.`, [`Queen in row ${r + 1}`, "hit"], "try")); if (go(r + 1)) return true; q.pop(); }
      out.push(f(any ? `Every place in row ${r + 1} led to a dead end. The queen in row ${r} must move.` : `Every box in row ${r + 1} is attacked. No need to look any further down.`, ["Dead end", "bad"], ["stuck", "undo"], asked ? undefined : (asked = true, { q: "What do we do?", options: ["Start all over", "Go back and move the last queen"], answer: 1, why: "Only the last choice is undone. Everything before it may still be right." })));
      return false;
    };
    go(0);
    out.push(f("Four queens, none attacks another. Because we stop at the first conflict, whole parts of the search are never opened. That is called pruning, like cutting a branch off a tree.", ["Solved", "hit"], "end"));
    return out;
  },
};

const gridWord: Algo = {
  title: "Find a word in a grid of letters",
  about: "Spell a word by walking through the grid: move up, down, left or right, one letter at a time, never using a box twice. If the next letter is not around, step back.",
  key: [["cur", "we are here"], ["front", "used on this path"], ["bad", "wrong turn"]],
  code: `
def go(r, c, i):
    if i == len(word): return True     #@end
    if g[r][c] != word[i]: return False
    mark (r, c) as used                #@mark
    found = any neighbour works for i + 1
    unmark (r, c)                      #@undo
    return found`,
  steps() {
    const g = [[..."SEAS"], [..."NACE"], [..."TERS"], [..."DNTS"]], W = [..."SECRET"], out: Step[] = [], path: [number, number][] = [], tried = new Set<string>(); let done = false;
    const f = (note: string, tag: Step["tag"], at: string): Step => ({ note, tag, at, rows: [{ label: "word", cells: W, hi: { ...span(0, path.length - 1, "front"), ...(path.length ? { [path.length - 1]: "cur" as const } : {}) } }], grid: { cells: g, s: g.map((r, i) => r.map((_, j): S | undefined => { const k = path.findIndex(([a, b]) => a === i && b === j); return k >= 0 ? (done ? "hit" : k === path.length - 1 ? "cur" : "front") : tried.has(`${i},${j}`) ? "bad" : undefined; })) } });
    return gridSteps(g, W, out, path, tried, f, () => { done = true; });
  },
};
function gridSteps(g: string[][], W: string[], out: Step[], path: [number, number][], tried: Set<string>, f: (n: string, t: Step["tag"], at: string) => Step, fin: () => void): Step[] {
  out.push(f(`We look for ${W.join("")}. Try every ${W[0]} as a start.`, undefined, "mark"));
  const go = (r: number, c: number, i: number): boolean => {
    path.push([r, c]); out.push(f(i ? `A "${W[i]}" is next door: step onto it and mark it as used.` : `Start at the "${W[0]}" in row ${r + 1}, column ${c + 1}.`, [`${W.slice(0, i + 1).join("")}`, "cur"], "mark"));
    if (i === W.length - 1) return true;
    for (const [x, y] of [[r, c + 1], [r + 1, c], [r, c - 1], [r - 1, c]]) if (g[x]?.[y] === W[i + 1] && !path.some(([a, b]) => a === x && b === y) && go(x, y, i + 1)) return true;
    path.pop(); tried.add(`${r},${c}`); const s = f(`No "${W[i + 1]}" left around this "${W[i]}". Unmark it and step back${path.length ? "" : ": try another start"}.`, ["Step back", "bad"], "undo");
    s.ask = !out.some((x) => x.ask) ? { q: "Why must the box be unmarked?", options: ["Another path may still need it", "To save memory"], answer: 0, why: "It was wrong for this path only." } : undefined; out.push(s); tried.delete(`${r},${c}`); return false;
  };
  for (let r = 0; r < g.length; r++) for (let c = 0; c < g[0].length; c++) if (g[r][c] === W[0] && go(r, c, 0)) { fin(); out.push(f("Found. The marks made sure that no box was used twice.", ["Found", "hit"], "end")); return out; }
  return out;
}

// ───────────── dynamic programming ─────────────
const fibMemo: Algo = {
  title: "Same question twice? Write the answer down",
  about: "fib(5) asks for fib(4) and fib(3), and fib(4) asks for fib(3) again. Without notes the same work is done over and over. With notes, each question is worked out once.",
  key: [["cur", "working"], ["done", "worked out"], ["hit", "read from the notes"], ["bad", "same work again"]],
  code: `
notes = {}
def fib(n):
    if n <= 1: return n
    if n in notes: return notes[n]     #@read
    notes[n] = fib(n - 1) + fib(n - 2)  #@work
    return notes[n]`,
  steps() {
    const out: Step[] = [], F = [0, 1, 1, 2, 3, 5]; type C = { id: string; n: number; x: number; y: number; p?: string };
    const build = (memo: boolean) => { const l: C[] = []; const seen = new Set<number>(); let leaf = 0; const go = (n: number, d: number, p: string | undefined, id: string): number => { const c: C = { id, n, x: 0, y: 30 + d * 66, p }; l.push(c); if (n > 1 && !(memo && seen.has(n))) { const a = go(n - 1, d + 1, id, id + "a"), b = go(n - 2, d + 1, id, id + "b"); c.x = (a + b) / 2; seen.add(n); } else c.x = 30 + 74 * leaf++; return c.x; }; go(5, 0, undefined, "r"); return l; };
    const full = build(false), memo = build(true);
    const f = (cs: C[], st: Record<string, S>, note: string, tag: Step["tag"], at: string | undefined, vars: Step["vars"], notes?: number[], ask?: Step["ask"]): Step => ({ note, tag, at, ask, vars, graph: { nodes: cs.map((c) => ({ id: c.id, x: c.x, y: c.y, label: `f${c.n}`, s: st[c.id] })), edges: cs.filter((c) => c.p).map((c) => ({ a: c.p!, b: c.id })) }, hold: notes ? [{ kind: "map", name: "notes", items: notes.map((n) => ({ v: `f${n} = ${F[n]}`, s: "done" as const })) }] : undefined });
    out.push(f(full, {}, "First without notes. Each box is one call; f5 stands for fib(5).", ["No notes", "front"], undefined, { calls: full.length }));
    out.push(f(full, Object.fromEntries(full.filter((c) => c.n === 3).map((c) => [c.id, "bad"])), "fib(3) is worked out twice from scratch.", ["f3: twice", "bad"], "work", { calls: full.length }));
    out.push(f(full, Object.fromEntries(full.filter((c) => c.n === 2).map((c) => [c.id, "bad"])), "fib(2) even three times. With every step up, the number of calls grows about 1.6 times: fib(50) would need some 40 billion calls.", ["f2: three times", "bad"], "work", { calls: full.length }, undefined, { q: "How many different questions are there really, from fib(0) to fib(5)?", options: ["6", "15"], answer: 0, why: "Only six. Answer each once and write it down." }));
    const st: Record<string, S> = {}, notes: number[] = [], shown: C[] = []; const seen = new Set<number>(); let calls = 0;
    const kid = (id: string) => memo.filter((c) => c.p === id);
    const go = (c: C) => {
      shown.push(c); calls++; const ks = kid(c.id);
      if (!ks.length) { if (c.n > 1) { st[c.id] = "hit"; out.push(f([...shown], { ...st }, `fib(${c.n}) is asked again. The notes already say ${F[c.n]}. No further calls.`, [`Read f${c.n} from the notes`, "hit"], "read", { calls }, [...notes])); } else st[c.id] = "done"; return; }
      st[c.id] = "cur"; for (const k of ks) go(k);
      st[c.id] = "done"; notes.push(c.n); seen.add(c.n); out.push(f([...shown], { ...st }, `fib(${c.n}) = ${F[c.n - 1]} + ${F[c.n - 2]} = ${F[c.n]}. Write it into the notes.`, [`Note f${c.n} = ${F[c.n]}`, "done"], "work", { calls }, [...notes]));
    };
    go(memo[0]);
    out.push(f(memo, st, `With notes: ${memo.length} calls instead of ${full.length}, and the gap explodes as n grows. That is all dynamic programming is: small questions that repeat, each answered once.`, [`${full.length} → ${memo.length} calls`, "hit"], "read", { calls: memo.length }, notes));
    return out;
  },
};

const robber: Algo = {
  title: "House robber: this one or the one before",
  about: "Each house holds some money, but two neighbours in a row set off the alarm. At every house there are only two choices: skip it, or take it and add the best from two houses back.",
  key: [["cur", "this house"], ["front", "answers we use"], ["hit", "taken"]],
  code: `
best = [0, houses[0]]
for i in range(1, n):
    skip = best[-1]                  #@skip
    take = best[-2] + houses[i]      #@take
    best.append(max(skip, take))     #@pick`,
  steps() {
    const a = [2, 7, 9, 3, 1, 8], out: Step[] = [], dp: number[] = []; 
    const f = (i: number, note: string, tag: Step["tag"], at: string | string[], win?: number[], ask?: Step["ask"]): Step => ({ note, tag, at, ask, bars: { vals: a, below: a.map((_, k) => `🏠 ${k}`), hi: win ? hi(a.map((_, k) => [k, win.includes(k) ? "hit" : "dim"])) : i >= 0 ? { [i]: "cur" } : {} }, rows: [{ label: "best up to here", cells: a.map((_, k) => dp[k] ?? ""), hi: win ? span(0, 5, "done") : { ...hi([[i - 1, i > 0 ? "front" : undefined], [i - 2, i > 1 ? "front" : undefined]]), ...(dp[i] !== undefined ? { [i]: "cur" as const } : {}) } }] });
    out.push(f(-1, "Six houses. We want the most money without robbing two neighbours.", undefined, "skip"));
    dp.push(2); out.push(f(0, "Only the first house: take its 2.", ["Best: 2", "cur"], "pick"));
    for (let i = 1; i < a.length; i++) {
      const sk = dp[i - 1], tk = (dp[i - 2] ?? 0) + a[i];
      if (i === 2) out.push(f(i, `House 2 holds ${a[i]}. Best up to house 1: ${dp[1]}. Best up to house 0: ${dp[0]}.`, undefined, ["skip", "take"], undefined, { q: "Skip it or take it?", options: [`Skip: ${sk}`, `Take: ${dp[0]} + ${a[i]} = ${tk}`], answer: tk > sk ? 1 : 0, why: "Taking house 2 means leaving house 1, so we add to the best from two back." }));
      dp.push(Math.max(sk, tk));
      out.push(f(i, `Skip house ${i}: keep ${sk}. Take it: ${a[i]} plus the best up to two houses back (${dp[i - 2] ?? 0}) = ${tk}. ${tk > sk ? "Take it." : "Skip it."}`, tk > sk ? [`Take: ${tk}`, "hit"] : [`Skip: ${sk}`, "front"], "pick"));
    }
    const win: number[] = []; for (let i = 5; i >= 0; ) { if (i === 0 || dp[i] !== dp[i - 1]) { win.unshift(i); i -= 2; } else i--; }
    out.push(f(-1, `Most money: ${dp[5]}, from houses ${and(win)}. Only the last two answers were ever needed, so two variables are enough.`, [`Best: ${dp[5]}`, "hit"], "pick", win));
    return out;
  },
};

const stocks: Algo = {
  title: "Buy, sell, rest a day: three situations",
  about: "Each evening you are in one of three situations: you own the share, you sold it today, or you are free. After selling you must rest one day. Keep the best cash for each situation.",
  key: [["cur", "today"], ["front", "where it came from"], ["hit", "best"]],
  code: `
for price in prices:
    own2  = max(own, free - price)     #@own
    sold2 = own + price                #@sold
    free2 = max(free, sold)            #@free
    own, sold, free = own2, sold2, free2
return max(sold, free)                 #@end`,
  steps() {
    const p = [1, 2, 3, 0, 2], out: Step[] = [], own: number[] = [], sold: (number | string)[] = [], free: number[] = [];
    const pos: Record<string, [number, number, string]> = { own: [90, 50, "own a share"], sold: [360, 50, "sold today"], free: [225, 170, "free"] };
    const f = (i: number, note: string, tag: Step["tag"], at: string | string[], ask?: Step["ask"], end = false): Step => ({ note, tag, at, ask, graph: { nodes: Object.entries(pos).map(([id, [x, y, label]]) => ({ id, x, y, label, s: end ? undefined : "front", sub: i >= 0 ? String(id === "own" ? own[i] : id === "sold" ? sold[i] : free[i]) : undefined })), edges: [{ a: "own", b: "sold", w: "sell", dir: true }, { a: "sold", b: "free", w: "rest", dir: true }, { a: "free", b: "own", w: "buy", dir: true }] }, grid: { colH: p.map((x) => `€${x}`), rowH: ["own", "sold", "free"], cells: [own, sold, free].map((r) => p.map((_, k) => r[k] ?? "")), s: [0, 1, 2].map((r) => p.map((_, k): S | undefined => (k === i ? "cur" : k === i - 1 ? "front" : k > i ? "dim" : undefined))) } });
    out.push(f(-1, "The arrows are the only moves allowed. Staying where you are is always possible, except on \"sold today\", which lasts one day.", undefined, ["own", "sold", "free"]));
    let o = -p[0], s = -Infinity, r = 0; own.push(o); sold.push("–"); free.push(r); out.push(f(0, `Day 0, price ${p[0]}. Buy: cash −${p[0]}. Or stay free with 0. Nothing can have been sold yet.`, ["Day 0", "cur"], ["own", "free"]));
    for (let i = 1; i < p.length; i++) { const o2 = Math.max(o, r - p[i]), s2 = o + p[i], r2 = Math.max(r, s); own.push(o2); sold.push(s2); free.push(r2); out.push(f(i, `Day ${i}, price ${p[i]}. Own: keep ${o} or buy from free (${r} − ${p[i]} = ${r - p[i]}), better is ${o2}. Sold: ${o} + ${p[i]} = ${s2}. Free: stay (${r})${s === -Infinity ? "" : ` or rest after selling (${s})`}, so ${r2}.`, [`Day ${i}`, "cur"], ["own", "sold", "free"], i === 2 ? { q: "Tomorrow the share costs 0. Which number do we buy from?", options: ["From \"sold today\"", "From \"free\""], answer: 1, why: "The day after selling is a rest day, so the only arrow into \"own\" comes from \"free\"." } : undefined)); o = o2; s = s2; r = r2; }
    out.push(f(4, `Best cash at the end: ${Math.max(s, r)}. We never listed all plans, only the best cash per situation.`, [`Best: ${Math.max(s, r)}`, "hit"], "end", undefined, true));
    return out;
  },
};

const table = (g: (number | string)[][], cur: [number, number] | undefined, from: [number, number][], o: { rowH?: string[]; colH?: string[]; way?: Set<string> }): Step["grid"] => ({ cells: g.map((r) => [...r]), rowH: o.rowH, colH: o.colH, s: g.map((r, i) => r.map((v, j): S | undefined => (o.way?.has(`${i},${j}`) ? "hit" : cur && cur[0] === i && cur[1] === j ? "cur" : from.some(([a, b]) => a === i && b === j) ? "front" : v === "" || String(v)[0] === "+" ? "dim" : undefined))), arrows: cur ? from.map((x) => [x, cur]) : undefined });

const gridDp: Algo = {
  title: "The cheapest way across a grid",
  about: "Walk from the top left to the bottom right, only right or down. Each box costs something. You can only come from above or from the left, so the cheaper of those two decides.",
  key: [["cur", "filling this box"], ["front", "the cheaper one we came from"], ["hit", "cheapest way"]],
  code: `
for r in range(rows):
    for c in range(cols):
        best[r][c] = cost[r][c] + min(
            best[r - 1][c],     # from above
            best[r][c - 1])     #@fill
return best[-1][-1]             #@end`,
  steps() {
    const c = [[1, 3, 1, 4], [1, 5, 1, 2], [4, 2, 1, 1]], R = 3, C = 4, d: (number | string)[][] = c.map((r) => r.map((x) => `+${x}`)), out: Step[] = [], from: Record<string, [number, number] | undefined> = {};
    const f = (note: string, tag: Step["tag"], at: string, cur?: [number, number], fr: [number, number][] = [], way?: Set<string>, ask?: Step["ask"]): Step => ({ note, tag, at, ask, grid: table(d, cur, fr, { way }) });
    out.push(f("+3 means that stepping on this box costs 3. We replace each cost by the cheapest total needed to get there.", undefined, "fill"));
    for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) {
      const up = i ? Number(d[i - 1][j]) : Infinity, lf = j ? Number(d[i][j - 1]) : Infinity, m = Math.min(up, lf); const p: [number, number] | undefined = m === Infinity ? undefined : up <= lf ? [i - 1, j] : [i, j - 1];
      if (i === 1 && j === 1) out.push(f(`Next box: cost ${c[i][j]}. Above it stands ${up}, on its left ${lf}.`, undefined, "fill", [i, j], [[0, 1], [1, 0]], undefined, { q: "What is the cheapest total here?", options: [`${c[i][j] + up}`, `${c[i][j] + lf}`], answer: lf < up ? 1 : 0, why: "Come from the cheaper side and add this box's own cost." }));
      d[i][j] = c[i][j] + (p ? m : 0); from[`${i},${j}`] = p;
      out.push(f(p ? `${i && j ? `From above ${up}, from the left ${lf}: the cheaper is ${m}.` : `There is only one way in, ${i ? "from above" : "from the left"}: ${m}.`} Plus this box, ${c[i][j]}: ${d[i][j]}.` : `The start costs ${c[0][0]}.`, [p ? `${m} + ${c[i][j]} = ${d[i][j]}` : "Start", "cur"], "fill", [i, j], p ? [p] : []));
    }
    const way = new Set<string>(); for (let p: [number, number] | undefined = [R - 1, C - 1]; p; p = from[`${p[0]},${p[1]}`]) way.add(`${p[0]},${p[1]}`);
    out.push(f(`The cheapest way costs ${d[R - 1][C - 1]}. Follow the arrows backwards to see it. ${R * C} boxes, one small decision each.`, [`Cheapest: ${d[R - 1][C - 1]}`, "hit"], "end", undefined, [], way));
    return out;
  },
};

const lcs: Algo = {
  title: "The longest thing two words share",
  about: "Find the longest string of letters that appears in both words in the same order, gaps allowed. Each box answers it for the beginnings of both words.",
  key: [["cur", "filling this box"], ["front", "answers we use"], ["hit", "shared letters"]],
  code: `
if a[i] == b[j]:                       #@same
    t[i][j] = t[i - 1][j - 1] + 1
else:                                  #@diff
    t[i][j] = max(t[i - 1][j], t[i][j - 1])`,
  steps() {
    const a = "ABCB", b = "BDCAB", t: (number | string)[][] = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => (i && j ? "" : 0))), out: Step[] = [], H = { rowH: ["–", ...a], colH: ["–", ...b] };
    const f = (note: string, tag: Step["tag"], at: string, cur?: [number, number], fr: [number, number][] = [], ask?: Step["ask"], way?: Set<string>): Step => ({ note, tag, at, ask, grid: table(t, cur, fr, { ...H, way }) });
    out.push(f("The first row and column are 0: a word shares nothing with an empty word.", undefined, "same"));
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
      const eq = a[i - 1] === b[j - 1], u = Number(t[i - 1][j]), l = Number(t[i][j - 1]), d = Number(t[i - 1][j - 1]);
      if (i === 2 && j === 1) out.push(f("Both beginnings end in B.", undefined, "same", [i, j], [], { q: "Which box helps us?", options: ["The one above", "The one diagonally above on the left"], answer: 1, why: "We use up one letter of each word, so we look at both words without it." }));
      t[i][j] = eq ? d + 1 : Math.max(u, l);
      out.push(f(eq ? `${a[i - 1]} and ${b[j - 1]} are the same letter. Add 1 to the answer without these two letters: ${d} + 1 = ${t[i][j]}.` : `${a[i - 1]} and ${b[j - 1]} differ, so one of them must go. Drop one from the first word (above: ${u}) or one from the second (left: ${l}) and keep the better: ${t[i][j]}.`, eq ? [`Same letter: ${d} + 1`, "hit"] : [`Keep the better: ${t[i][j]}`, "front"], eq ? "same" : "diff", [i, j], eq ? [[i - 1, j - 1]] : u >= l ? [[i - 1, j]] : [[i, j - 1]]));
    }
    const way = new Set<string>(); let s = ""; for (let i = a.length, j = b.length; i && j; ) { if (a[i - 1] === b[j - 1]) { way.add(`${i},${j}`); s = a[i - 1] + s; i--; j--; } else if (Number(t[i - 1][j]) >= Number(t[i][j - 1])) i--; else j--; }
    out.push(f(`The last box holds the answer: ${t[a.length][b.length]}. Walk back and collect the letters where both were the same: ${s}.`, [`${s}: length ${s.length}`, "hit"], "same", undefined, [], undefined, way));
    return out;
  },
};

const edit: Algo = {
  title: "How many changes turn one word into another?",
  about: "Turn \"horse\" into \"ros\" by adding, deleting or replacing letters. Each box answers it for the beginnings of both words.",
  key: [["cur", "filling this box"], ["front", "the cheapest way in"], ["hit", "the changes made"]],
  code: `
if a[i] == b[j]:                      #@same
    t[i][j] = t[i - 1][j - 1]
else:
    t[i][j] = 1 + min(                #@diff
        t[i - 1][j],      # delete
        t[i][j - 1],      # add
        t[i - 1][j - 1])  # replace`,
  steps() {
    const a = "horse", b = "ros", t: (number | string)[][] = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => (!i ? j : !j ? i : ""))), out: Step[] = [], H = { rowH: ["–", ...a], colH: ["–", ...b] };
    const f = (note: string, tag: Step["tag"], at: string, cur?: [number, number], fr: [number, number][] = [], ask?: Step["ask"], way?: Set<string>): Step => ({ note, tag, at, ask, grid: table(t, cur, fr, { ...H, way }) });
    const pick = (i: number, j: number): [string, [number, number]] => { const o: [string, [number, number]][] = [["replace", [i - 1, j - 1]], ["delete", [i - 1, j]], ["add", [i, j - 1]]]; return o.reduce((m, x) => (Number(t[x[1][0]][x[1][1]]) < Number(t[m[1][0]][m[1][1]]) ? x : m)); };
    out.push(f("The edges are easy: to make 3 letters out of nothing, add 3. To make nothing out of 5 letters, delete 5.", undefined, "same"));
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
      const x = a[i - 1], y = b[j - 1], eq = x === y;
      if (i === 2 && j === 2) out.push(f("Both beginnings end in o.", undefined, "same", [i, j], [], { q: "What does that cost?", options: ["Nothing extra", "One replacement"], answer: 0, why: "The letters already match, so take over the answer without them." }));
      if (eq) { t[i][j] = t[i - 1][j - 1]; out.push(f(`${x} and ${y} are the same. Nothing to change: take over ${t[i][j]} from the diagonal.`, ["Same letter: free", "hit"], "same", [i, j], [[i - 1, j - 1]])); }
      else { const [w, p] = pick(i, j); t[i][j] = 1 + Number(t[p[0]][p[1]]); out.push(f(`${x} is not ${y}. Replace (${t[i - 1][j - 1]}), delete ${x} (${t[i - 1][j]}) or add ${y} (${t[i][j - 1]}): cheapest is ${w}, plus 1 = ${t[i][j]}.`, [`${w[0].toUpperCase()}${w.slice(1)}: ${t[i][j]}`, "front"], "diff", [i, j], [p])); }
    }
    const way = new Set<string>(), ops: string[] = []; for (let i = a.length, j = b.length; i || j; ) { if (i && j && a[i - 1] === b[j - 1]) { i--; j--; continue; } if (!i || !j) { way.add(`${i},${j}`); if (i) ops.unshift(`delete ${a[--i]}`); else ops.unshift(`add ${b[--j]}`); continue; } const [w, p] = pick(i, j); way.add(`${i},${j}`); ops.unshift(w === "replace" ? `replace ${a[i - 1]} with ${b[j - 1]}` : w === "delete" ? `delete ${a[i - 1]}` : `add ${b[j - 1]}`); [i, j] = p; }
    out.push(f(`${t[a.length][b.length]} changes: ${ops.join(", ")}.`, [`${t[a.length][b.length]} changes`, "hit"], "diff", undefined, [], undefined, way));
    return out;
  },
};

const knapsack: Algo = {
  title: "Packing a rucksack that holds 7 kg",
  about: "Each thing can go in once. For every item and every weight limit, compare two numbers: the best without it, and its value plus the best of the room that is left.",
  key: [["cur", "filling this box"], ["front", "without / with the item"], ["hit", "packed"]],
  code: `
for item, (kg, value) in enumerate(items):
    for w in range(8):
        skip = t[item - 1][w]            #@skip
        take = value + t[item - 1][w - kg]  #@take
        t[item][w] = max(skip, take)     # take only if it fits`,
  steps() {
    const it: [string, number, number][] = [["📷", 3, 5], ["📚", 4, 6], ["🎧", 1, 2], ["💻", 5, 9]], W = 7, t: (number | string)[][] = [Array(W + 1).fill(0), ...it.map(() => Array(W + 1).fill(""))], out: Step[] = [], H = { rowH: ["nothing", ...it.map(([n, k, v]) => `${n} ${k} kg, €${v}`)], colH: Array.from({ length: W + 1 }, (_, i) => `${i} kg`) };
    const f = (note: string, tag: Step["tag"], at: string, cur?: [number, number], fr: [number, number][] = [], ask?: Step["ask"], way?: Set<string>): Step => ({ note, tag, at, ask, grid: table(t, cur, fr, { ...H, way }) });
    out.push(f("Rows: the things we may use so far. Columns: how much the rucksack may hold. With no things the value is 0.", undefined, "skip"));
    it.forEach(([n, kg, v], x) => {
      const i = x + 1; for (let w = 0; w < kg; w++) t[i][w] = t[i - 1][w];
      if (kg > 1) out.push(f(`${n} weighs ${kg} kg. In a smaller rucksack it does not fit, so copy the row above.`, ["Does not fit", "bad"], "skip", [i, kg - 1], [[i - 1, kg - 1]]));
      for (let w = kg; w <= W; w++) { const sk = Number(t[i - 1][w]), rest = Number(t[i - 1][w - kg]), tk = v + rest;
        if (i === 2 && w === 7) out.push(f(`7 kg of room. Without ${n}: ${sk}. With it, ${w - kg} kg of room is left.`, undefined, "take", [i, w], [[i - 1, w], [i - 1, w - kg]], { q: `What is the best with ${n}?`, options: [`${v}`, `${v} + ${rest} = ${tk}`], answer: 1, why: "The room that is left can still be packed as well as possible. The row above knows how." }));
        t[i][w] = Math.max(sk, tk); if (w === kg || w === W || i === 4) out.push(f(`Limit ${w} kg. Without ${n}: ${sk}. With it: €${v} plus the best for the remaining ${w - kg} kg (${rest}) = ${tk}. ${tk > sk ? "Take it." : "Leave it."}`, tk > sk ? [`Take: ${tk}`, "hit"] : [`Leave: ${sk}`, "front"], tk > sk ? "take" : "skip", [i, w], [tk > sk ? [i - 1, w - kg] : [i - 1, w]])); }
    });
    const way = new Set<string>(), got: string[] = []; for (let i = it.length, w = W; i; i--) if (t[i][w] !== t[i - 1][w]) { way.add(`${i},${w}`); got.unshift(it[i - 1][0]); w -= it[i - 1][1]; }
    out.push(f(`Best value: €${t[4][W]}, with ${got.join(" and ")}. Always looking at the row above makes sure that nothing is packed twice.`, [`Best: €${t[4][W]}`, "hit"], "take", undefined, [], undefined, way));
    return out;
  },
};

const coins: Algo = {
  title: "Paying 11 with as few coins as possible",
  about: "Coins of 1, 4 and 5. To reach an amount, the last coin was one of the three. So look back 1, 4 and 5 places and take the best of them, plus one coin.",
  key: [["cur", "this amount"], ["hit", "best last coin"], ["dim", "other coins"]],
  code: `
coins = [1, 4, 5]
need = [0] + [infinity] * 11
for amount in range(1, 12):
    for c in coins:                     #@try
        if c <= amount:
            need[amount] = min(need[amount],
                               need[amount - c] + 1)  #@best`,
  steps() {
    const C = [1, 4, 5], N = 11, d: number[] = [0], last: number[] = [0], out: Step[] = []; const cells = () => Array.from({ length: N + 1 }, (_, i) => d[i] ?? "");
    out.push({ note: "Below each box: the amount. In the box: the fewest coins. For 0 we need no coins.", at: "try", hops: { n: N + 1, cells: cells(), hi: { 0: "done" }, hops: [] } });
    for (let a = 1; a <= N; a++) {
      const o = C.filter((c) => c <= a).map((c) => [c, d[a - c] + 1] as const), [bc, bn] = o.reduce((m, x) => (x[1] < m[1] ? x : m));
      if (a === 8) out.push({ note: "Amount 8. A greedy shopper takes the biggest coin first: 5, then 1, 1, 1. That is 4 coins.", at: "try", hops: { n: N + 1, cells: cells(), hi: { ...span(0, a - 1, "done"), [a]: "cur" }, hops: C.map((c) => ({ a: a - c, b: a, label: `+${c}`, s: "dim" as const })) }, ask: { q: "Is there a better way?", options: ["Yes, with 2 coins", "No"], answer: 0, why: "4 + 4. Looking at every possible last coin finds it; always taking the biggest does not." } });
      d[a] = bn; last[a] = bc;
      out.push({ tag: [`${a}: ${bn} coin${bn > 1 ? "s" : ""}`, "hit"], at: "best", note: `Amount ${a}. ${o.map(([c, n]) => `Last coin ${c}: ${n}`).join(". ")}. Best: ${bn}.`, hops: { n: N + 1, cells: cells(), hi: { ...span(0, a - 1, "done"), [a]: "cur" }, hops: o.map(([c]) => ({ a: a - c, b: a, label: `+${c}`, s: c === bc ? "hit" as const : "dim" as const })) } });
    }
    const hops: { a: number; b: number; label: string; s: S }[] = [], used: number[] = []; for (let a = N; a; a -= last[a]) { hops.unshift({ a: a - last[a], b: a, label: `+${last[a]}`, s: "hit" }); used.push(last[a]); }
    out.push({ tag: [`11 = ${used.sort((x, y) => y - x).join(" + ")}`, "hit"], at: "best", note: `Follow the best last coins back from 11: ${used.join(" + ")}, so ${d[N]} coins. A coin may be used many times, because we look back into the same row.`, hops: { n: N + 1, cells: cells(), hi: { ...span(0, N, "done"), [N]: "hit" }, hops } });
    return out;
  },
};

const subsetSum: Algo = {
  title: "Can the pile be split into two equal halves?",
  about: "Numbers 1, 5, 5, 11 add up to 22. Is there a group that makes 11? Keep a list of all sums we can reach; each new number adds itself to every sum we already have.",
  key: [["done", "can be reached"], ["hit", "new"], ["dim", "not yet"]],
  code: `
reach = {0}
for x in [1, 5, 5, 11]:
    for s in range(11, x - 1, -1):    # from high to low
        if s - x in reach:            #@add
            reach.add(s)
return 11 in reach                    #@end`,
  steps() {
    const a = [1, 5, 5, 11], T = 11, r = new Set([0]), out: Step[] = [];
    const f = (note: string, tag: Step["tag"], at: string, i: number, hops: [number, number][] = [], ask?: Step["ask"]): Step => ({ note, tag, at, ask, rows: [{ label: "numbers", cells: a, hi: { ...span(0, i - 1, "dim"), ...(i >= 0 && i < a.length ? { [i]: "cur" as const } : {}) } }], hops: { n: T + 1, hi: hi(Array.from({ length: T + 1 }, (_, s) => [s, hops.some(([, b]) => b === s) ? "hit" : r.has(s) ? "done" : "dim"])), hops: hops.map(([p, q]) => ({ a: p, b: q, label: `+${a[i]}`, s: "hit" as const })) } });
    out.push(f("Sums from 0 to 11. With no numbers we can only make 0.", undefined, "add", -1));
    a.forEach((x, i) => {
      if (i === 2) out.push(f("So far we can make 0, 1, 5 and 6. Next comes the second 5.", undefined, "add", i, [], { q: "Which new sums appear?", options: ["10 and 11", "Only 10", "5 and 6"], answer: 0, why: "5 + 5 = 10 and 6 + 5 = 11. 0 + 5 and 1 + 5 were there already." }));
      const nw: [number, number][] = [...r].filter((s) => s + x <= T && !r.has(s + x)).map((s) => [s, s + x]); nw.forEach(([, s]) => r.add(s));
      out.push(f(nw.length ? `Use ${x}: add it to every sum we could already make. New: ${and(nw.map(([, s]) => s))}.` : `${x} brings nothing new up to 11.`, [nw.length ? `+${x}: ${nw.length} new` : `+${x}: nothing new`, nw.length ? "hit" : "dim"], "add", i, nw));
    });
    out.push(f("11 can be reached (1 + 5 + 5), so the pile splits into two halves of 11. Going from high to low makes sure that a number is not used twice in the same round.", ["Yes: 1 + 5 + 5 = 11", "hit"], "end", a.length));
    return out;
  },
};

const lis: Algo = {
  title: "The longest climb, by laying cards on piles",
  about: "Lay each card on the first pile whose top is not smaller. If there is none, start a new pile on the right. The number of piles is the length of the longest climb.",
  key: [["cur", "this card"], ["hit", "new top"], ["done", "top of a pile"]],
  code: `
tops = []
for x in nums:
    i = first pile whose top >= x   # binary search
    if no such pile: tops.append(x)  #@new
    else: tops[i] = x                #@put
return len(tops)                     #@end`,
  steps() {
    const a = [10, 9, 2, 5, 3, 7, 11, 8], piles: number[][] = [], out: Step[] = [];
    const f = (note: string, tag: Step["tag"], at: string, i: number, hot?: number, ask?: Step["ask"]): Step => ({ note, tag, at, ask, bars: { vals: a, hi: { ...span(0, i - 1, "dim"), ...(i < a.length && i >= 0 ? { [i]: "cur" as const } : {}) } }, hold: piles.map((p, k) => ({ kind: "stack" as const, name: `pile ${k + 1}`, items: p.map((v, z) => ({ v, s: z === p.length - 1 ? (k === hot ? "hit" as const : "done" as const) : "dim" as const })) })) });
    out.push(f("Find the longest climb from left to right. Numbers may be left out, but the order stays.", undefined, "new", -1));
    a.forEach((x, i) => {
      const k = piles.findIndex((p) => p[p.length - 1] >= x);
      if (i === 5) out.push(f(`Next card: 7. The tops are ${and(piles.map((p) => p[p.length - 1]))}.`, undefined, "new", i, undefined, { q: "Where does it go?", options: ["On pile 1", "On pile 2", "On a new pile"], answer: 2, why: "Both tops are smaller than 7, so 7 can continue a climb of length 2. That makes length 3." }));
      if (k < 0) { piles.push([x]); out.push(f(`${x} is bigger than every top, so it starts pile ${piles.length}: there is now a climb of length ${piles.length}.`, [`New pile: length ${piles.length}`, "hit"], "new", i, piles.length - 1)); }
      else { const o = piles[k][piles[k].length - 1]; piles[k].push(x); out.push(f(`${x} goes on ${o}. A climb of length ${k + 1} can now end in ${x} instead of ${o}. A lower end is easier to continue.`, [`${x} on ${o}`, "hit"], "put", i, k)); }
    });
    out.push(f(`${piles.length} piles, so the longest climb has ${piles.length} numbers, for example 2, 3, 7, 8. Careful: the tops show the length, not always the climb itself.`, [`Length ${piles.length}`, "hit"], "end", a.length));
    return out;
  },
};

const palindrome: Algo = {
  title: "The longest palindrome: grow from the middle",
  about: "A palindrome reads the same both ways, so it is a mirror around its middle. Try every letter and every gap as the middle, and grow while both sides match.",
  key: [["cur", "middle"], ["done", "mirror so far"], ["bad", "do not match"], ["hit", "longest"]],
  code: `
for mid in every letter and every gap:   #@mid
    l, r = the two sides of mid
    while s[l] == s[r]:                  #@grow
        l -= 1; r += 1
    remember the longest                 #@stop`,
  steps() {
    const s = [..."banaxabbax"], n = s.length, out: Step[] = []; let bl = 0, br = 0; let asked = false;
    const f = (note: string, tag: Step["tag"], at: string, h: Record<number, S>, rng?: [number, number], ask?: Step["ask"]): Step => ({ note, tag, at, ask, rows: [{ cells: s, hi: h, range: rng, idx: true }], vars: { longest: s.slice(bl, br + 1).join("") } });
    out.push(f("Ten letters have 10 letter middles and 9 gap middles.", undefined, "mid", {}));
    for (let c = 0; c < 2 * n - 1; c++) {
      let l = c >> 1, r = (c + 1) >> 1; const odd = l === r, m = hi([[l, "cur"], [r, "cur"]]); if (s[l] !== s[r]) continue;
      const L0 = l, R0 = r; let k = 0; while (l - 1 >= 0 && r + 1 < n && s[l - 1] === s[r + 1]) { l--; r++; k++; }
      if (r - l < 2) { continue; }
      if (!asked && !odd) { asked = true; out.push(f("Now the middle is a gap, between two b's.", ["Middle: a gap", "cur"], "mid", m, undefined, { q: "Why do gaps count as middles?", options: ["Palindromes with an even length have no middle letter", "They are faster"], answer: 0, why: "abba has its mirror between the two b's." })); }
      else out.push(f(odd ? `Middle: the "${s[L0]}" at ${L0}. A single letter is always a palindrome.` : `Middle: the gap between ${L0} and ${R0}.`, [odd ? `Middle: ${s[L0]}` : "Middle: a gap", "cur"], "mid", m));
      for (let g = 1; g <= k; g++) out.push(f(`Both neighbours are "${s[L0 - g]}": the mirror grows to "${s.slice(L0 - g, R0 + g + 1).join("")}".`, ["Both sides match", "done"], "grow", { ...span(L0 - g, R0 + g, "done"), ...m }, [L0 - g, R0 + g]));
      const better = r - l > br - bl; if (better) { bl = l; br = r; }
      out.push(f(l === 0 || r === n - 1 ? `We have reached the edge. Length ${r - l + 1}.${better ? " The longest so far." : ""}` : `"${s[l - 1]}" and "${s[r + 1]}" differ, so this mirror ends here with length ${r - l + 1}.${better ? " The longest so far." : ""}`, better ? [`New longest: ${r - l + 1}`, "hit"] : ["Stop", "bad"], "stop", { ...span(l, r, "done"), ...hi([[l - 1, l > 0 ? "bad" : undefined], [r + 1, r < n - 1 ? "bad" : undefined]]) }, [l, r]));
    }
    out.push(f(`The longest palindrome is "${s.slice(bl, br + 1).join("")}". Middles whose neighbours do not match were skipped here: they stop at once.`, [s.slice(bl, br + 1).join(""), "hit"], "stop", span(bl, br, "hit"), [bl, br]));
    return out;
  },
};

const balloons: Algo = {
  title: "Bursting balloons: decide who goes last",
  about: "Bursting a balloon earns its number times its two neighbours. Asking who goes first is hopeless, because the neighbours change. Ask who goes last: then its neighbours are the two walls of the part.",
  key: [["cur", "goes last"], ["front", "walls of this part"], ["done", "already solved"]],
  code: `
for size in 1, 2, 3, ...:                 # small parts first
    for each part between walls l and r:
        for last in the part:             #@last
            coins = v[l] * v[last] * v[r]
            coins += best(l, last) + best(last, r)
        best(l, r) = the largest coins    #@best`,
  steps() {
    const a = [1, 3, 1, 5, 8, 1], n = a.length, d = a.map(() => a.map(() => 0)), ch = a.map(() => a.map(() => 0)), out: Step[] = [];
    const show = () => ({ cells: a.map((_, i) => a.map((_, j): number | string => (j <= i + 1 ? "" : d[i][j] || ""))).slice(0, n - 2).map((r) => r.slice(2)), rowH: a.slice(0, n - 2).map((_, i) => `wall ${i} to`), colH: a.slice(2).map((_, j) => `wall ${j + 2}`) });
    const f = (note: string, tag: Step["tag"], at: string, l = -1, r = -1, k = -1, ask?: Step["ask"]): Step => { const g = show(); return { note, tag, at, ask, rows: [{ label: "balloons", cells: a, idx: true, hi: { 0: "dim", [n - 1]: "dim", ...hi([[l, l >= 0 ? "front" : undefined], [r, r >= 0 ? "front" : undefined], [k, k >= 0 ? "cur" : undefined]]) }, range: l >= 0 ? [l, r] : undefined }], grid: { ...g, s: g.cells.map((row, i) => row.map((v, j): S | undefined => (i === l && j + 2 === r ? "cur" : k >= 0 && ((i === l && j + 2 === k) || (i === k && j + 2 === r)) ? "front" : v === "" ? "dim" : "done"))) } }; };
    out.push(f("Balloons 3, 1, 5, 8. The grey 1s on both ends are walls that never burst. The table holds the best coins for the part between two walls.", undefined, "last"));
    for (let len = 2; len < n; len++) for (let l = 0; l + len < n; l++) {
      const r = l + len, o: [number, number][] = []; for (let k = l + 1; k < r; k++) o.push([k, a[l] * a[k] * a[r] + d[l][k] + d[k][r]]); const [k, v] = o.reduce((m, x) => (x[1] > m[1] ? x : m)); d[l][r] = v; ch[l][r] = k;
      if (len === 3 && l === 0) out.push(f("Between walls 0 and 3 are the balloons 3 and 1. The small parts are solved.", undefined, "last", l, r, -1, { q: "If the 1 (position 2) bursts last, who are its neighbours then?", options: ["3 and 5", "The walls 1 and 5"], answer: 1, why: "The 3 is gone by then. That is the whole trick." }));
      out.push(f(len === 2 ? `Only one balloon is between the walls: ${a[l]} × ${a[k]} × ${a[r]} = ${v}.` : `Try each as the last one: ${o.map(([q, x]) => `${a[q]} gives ${x}`).join(", ")}. Best: ${a[k]} last, ${a[l]} × ${a[k]} × ${a[r]} plus the two solved parts beside it = ${v}.`, [`${a[k]} goes last: ${v}`, "hit"], "best", l, r, k));
    }
    const ord: number[] = []; const w = (l: number, r: number) => { if (r - l < 2) return; const k = ch[l][r]; w(l, k); w(k, r); ord.push(a[k]); }; w(0, n - 1);
    out.push(f(`Best total: ${d[0][n - 1]} coins, by bursting ${ord.join(", then ")}.`, [`${d[0][n - 1]} coins`, "hit"], "best"));
    return out;
  },
};

const treeRob: Algo = {
  title: "Two answers from every node",
  about: "Choose nodes with the largest sum, but never a parent together with its child. Every node reports two numbers to its parent: the best with me, and the best without me.",
  key: [["cur", "working here"], ["done", "has reported"], ["hit", "chosen"]],
  code: `
def report(node):
    l_with, l_without = report(node.left)     #@ask
    r_with, r_without = report(node.right)
    with_me = node.val + l_without + r_without  #@with
    without = (max(l_with, l_without) +
               max(r_with, r_without))          #@without
    return with_me, without`,
  steps() {
    const N: [string, number, number, number, string?][] = [["a", 300, 30, 3], ["b", 170, 110, 4, "a"], ["c", 430, 110, 5, "a"], ["d", 100, 190, 1, "b"], ["e", 240, 190, 3, "b"], ["g", 500, 190, 1, "c"]], v = Object.fromEntries(N.map((x) => [x[0], x[3]])), kid = (k: string) => N.filter((x) => x[4] === k).map((x) => x[0]), R: Record<string, [number, number]> = {}, out: Step[] = [];
    const f = (note: string, tag: Step["tag"], at: string | string[], cur?: string, win?: Set<string>, ask?: Step["ask"]): Step => ({ note, tag, at, ask, graph: { nodes: N.map(([id, x, y, l]) => ({ id, x, y, label: String(l), s: win ? (win.has(id) ? "hit" : undefined) : id === cur ? "cur" : R[id] ? "done" : undefined, sub: R[id] ? `with ${R[id][0]}, without ${R[id][1]}` : undefined })), edges: N.filter((x) => x[4]).map((x) => ({ a: x[4]!, b: x[0] })) } });
    out.push(f("Children report before their parents.", undefined, "ask"));
    const go = (k: string) => {
      const ks = kid(k); ks.forEach(go); const w = v[k] + ks.reduce((s, x) => s + R[x][1], 0), o = ks.reduce((s, x) => s + Math.max(...R[x]), 0);
      if (k === "b") out.push(f("Node 4 has two children: 1 and 3.", undefined, "ask", k, undefined, { q: "If we take the 4, what do the children add?", options: ["1 + 3", "0"], answer: 1, why: "Parent and child may not both be taken, so the children count as \"without\"." }));
      R[k] = [w, o]; out.push(f(ks.length ? `With ${v[k]}: the children must stay out, ${[v[k], ...ks.map((x) => R[x][1])].join(" + ")} = ${w}. Without ${v[k]}: each child does what is best for it, ${ks.map((x) => Math.max(...R[x])).join(" + ")} = ${o}.` : `${v[k]} has no children. With it: ${w}. Without it: 0.`, [`with ${w}, without ${o}`, "cur"], ["with", "without"], k));
    };
    go("a");
    const win = new Set<string>(), pick = (k: string, may: boolean) => { const t = may && R[k][0] >= R[k][1]; if (t) win.add(k); kid(k).forEach((x) => pick(x, !t)); }; pick("a", true);
    out.push(f(`The root reports ${R.a[0]} and ${R.a[1]}, so the best is ${Math.max(...R.a)}. Chosen: ${and([...win].map((k) => v[k]))}.`, [`Best: ${Math.max(...R.a)}`, "hit"], "without", undefined, win));
    return out;
  },
};

// ───────────── greedy and intervals ─────────────
const jump: Algo = {
  title: "Jump game: how far can I get?",
  about: "Each number is the longest jump allowed from there. You do not need to choose a path. Just remember the farthest place anyone so far can reach.",
  key: [["cur", "standing here"], ["done", "can be reached"], ["bad", "out of reach"]],
  code: `
far = 0
for i, jump in enumerate(a):
    if i > far: return False     #@stuck
    far = max(far, i + jump)     #@far
return True                      #@end`,
  steps() {
    const out: Step[] = [];
    for (const a of [[2, 3, 1, 1, 4, 0], [3, 2, 1, 0, 4, 2]]) {
      let far = 0; const first = a[0] === 2;
      out.push({ note: first ? "Can we get from the first box to the last?" : "A second row. Can we get to the end here?", at: "far", hops: { n: 6, cells: a, hi: { 0: "cur" }, hops: [] }, vars: { "farthest reach": 0 } });
      for (let i = 0; i < 6; i++) {
        if (i > far) { out.push({ tag: ["Out of reach", "bad"], at: "stuck", note: `Box ${i} is beyond ${far}. No box so far jumps that far, so the end cannot be reached.`, hops: { n: 6, cells: a, hi: { ...span(0, far, "done"), ...span(far + 1, 5, "bad") }, hops: [] }, vars: { "farthest reach": far } }); break; }
        const was = far; far = Math.max(far, i + a[i]);
        out.push({ tag: far > was ? [`Reach: ${Math.min(far, 5)}`, "hit"] : ["No farther", "dim"], at: "far", note: `Box ${i} allows ${a[i] ? `jumps of up to ${a[i]}, as far as ${i + a[i]}` : "no jump at all"}. ${far > was ? "That is farther than before." : `We can already reach ${was}.`}`, hops: { n: 6, cells: a, hi: { ...span(0, Math.min(far, 5), "done"), ...span(far + 1, 5, "dim"), [i]: "cur" }, hops: Array.from({ length: Math.min(a[i], 5 - i) }, (_, k) => ({ a: i, b: i + k + 1, s: far > was && i + k + 1 === Math.min(far, 5) ? "hit" as const : "dim" as const })) }, vars: { "farthest reach": far },
          ask: !first && i === 2 ? { q: "Will we get past box 3, which holds a 0?", options: ["Yes", "No"], answer: 1, why: "Boxes 0, 1 and 2 all reach exactly box 3 and no farther." } : undefined });
        if (far >= 5) { out.push({ tag: ["The end is in reach", "hit"], at: "end", note: "The last box is within reach, so the answer is yes. We never had to try out paths.", hops: { n: 6, cells: a, hi: span(0, 5, "done"), hops: [] }, vars: { "farthest reach": far } }); break; }
      }
    }
    return out;
  },
};

const activity: Algo = {
  title: "As many meetings as possible in one room",
  about: "Meetings must not overlap. Always take the one that ends first: it leaves the most time for all the others.",
  key: [["hit", "taken"], ["bad", "overlaps: left out"], ["cur", "looking at"]],
  code: `
meetings.sort(key=end)            #@sort
free_from = 0
for start, end in meetings:
    if start >= free_from:        #@take
        take it
        free_from = end
    # else: it overlaps, skip     #@skip`,
  steps() {
    const m: [number, number][] = ([[0, 6], [1, 4], [3, 5], [5, 7], [3, 8], [6, 10], [8, 11]] as [number, number][]).sort((a, b) => a[1] - b[1]), st: (S | undefined)[] = [], out: Step[] = []; let free = 0, n = 0;
    const f = (note: string, tag: Step["tag"], at: string, i = -1, ask?: Step["ask"]): Step => ({ note, tag, at, ask, spans: { min: 0, max: 12, lanes: m.map(([a, b], k) => ({ items: [{ a, b, label: `${a}–${b}`, s: k === i && !st[k] ? "cur" as const : st[k] }] })), at: { x: free, label: `free from ${free}` } }, vars: { taken: n } });
    out.push(f("The meetings are sorted by when they end, earliest at the top.", undefined, "sort", -1, { q: "Why not take the shortest meeting first?", options: ["It can lie across two others and block both", "Sorting by length is slower"], answer: 0, why: "One short meeting in the wrong place can cost two good ones. The earliest end never does." }));
    m.forEach(([a, b], i) => { if (a >= free) { st[i] = "hit"; n++; const was = free; free = b; out.push(f(`${a}–${b} starts at ${a}, and the room is free from ${was}. Take it. The room is now busy until ${b}.`, [`Take ${a}–${b}`, "hit"], "take", i)); } else { st[i] = "bad"; out.push(f(`${a}–${b} starts at ${a}, but the room is busy until ${free}. Leave it out.`, [`${a}–${b} overlaps`, "bad"], "skip", i)); } });
    out.push(f(`${n} meetings fit. If any better plan existed, we could swap its first meeting for ours, which ends no later, and lose nothing.`, [`${n} meetings`, "hit"], "take"));
    return out;
  },
};

const intervals: Algo = {
  title: "Merge ranges that overlap",
  about: "Sort the ranges by their start. Then a new range can only touch the last one in the result: either it overlaps and stretches it, or it begins a new one.",
  key: [["cur", "looking at"], ["done", "result"], ["hit", "just changed"]],
  code: `
ranges.sort()                     # by start
for start, end in ranges:
    if result and start <= result[-1].end:   #@join
        result[-1].end = max(result[-1].end, end)
    else:                                    #@new
        result.append([start, end])`,
  steps() {
    const v: [number, number][] = [[1, 4], [2, 6], [5, 7], [9, 11], [10, 13], [11, 12], [15, 17]], res: [number, number][] = [], out: Step[] = [];
    const f = (note: string, tag: Step["tag"], at: string, i: number, ask?: Step["ask"], hot = false): Step => ({ note, tag, at, ask, spans: { min: 0, max: 18, lanes: [...v.map(([a, b], k) => ({ items: [{ a, b, label: `${a}–${b}`, s: k === i ? "cur" as const : k < i ? "dim" as const : undefined }] })), { label: "result", items: res.map(([a, b], k) => ({ a, b, label: `${a}–${b}`, s: hot && k === res.length - 1 ? "hit" as const : "done" as const })) }] } });
    out.push(f("Seven ranges, sorted by where they start.", undefined, "new", -1));
    v.forEach(([a, b], i) => {
      const l = res[res.length - 1];
      if (i === 5) out.push(f(`Next: ${a}–${b}. The last range in the result is ${l[0]}–${l[1]}.`, undefined, "join", i, { q: "Where does the joined range end?", options: ["12", "13"], answer: 1, why: "The new one lies completely inside. That is why the code takes the larger end, not simply the new one." }));
      if (l && a <= l[1]) { const e = l[1]; l[1] = Math.max(e, b); out.push(f(`${a}–${b} starts before ${e}, where the last result ends: they overlap. ${l[1] > e ? `Stretch the result to ${l[1]}.` : `It lies inside, so nothing changes.`}`, ["Overlap: join", "hit"], "join", i, undefined, true)); }
      else { res.push([a, b]); out.push(f(l ? `${a}–${b} starts after ${l[1]}: a gap. Begin a new range. Nothing later can touch the old one, because later ranges start even later.` : `The first range goes straight into the result.`, [l ? "Gap: new range" : "First one", "done"], "new", i, undefined, true)); }
    });
    out.push(f(`${v.length} ranges became ${res.length}. After sorting, one pass was enough.`, [`${res.length} ranges`, "hit"], "join", v.length));
    return out;
  },
};

const sweep: Algo = {
  title: "Sweep line: how many at the same time?",
  about: "Turn every visit into two events: +1 when it starts, −1 when it ends. Move a line from left to right and keep count.",
  key: [["front", "inside now"], ["done", "over"], ["hit", "busiest"]],
  code: `
events = [(start, +1), (end, -1) for each visit]
events.sort()          # at the same time, ends come first
for time, change in events:
    inside += change              #@move
    most = max(most, inside)      #@best`,
  steps() {
    const v: [string, number, number][] = [["Ana", 1, 5], ["Ben", 2, 8], ["Cy", 4, 6], ["Dee", 5, 9], ["Eve", 7, 11]], ev = v.flatMap(([n, a, b]): [number, number, string][] => [[a, 1, n], [b, -1, n]]).sort((x, y) => x[0] - y[0] || x[1] - y[1]), out: Step[] = []; let c = 0, best = 0; const inn = new Set<string>(), over = new Set<string>();
    const f = (note: string, tag: Step["tag"], at: string | string[], i: number, ask?: Step["ask"]): Step => ({ note, tag, at, ask, spans: { min: 0, max: 12, lanes: v.map(([n, a, b]) => ({ label: n, items: [{ a, b, label: `${a}–${b}`, s: inn.has(n) ? "front" as const : over.has(n) ? "done" as const : undefined }] })), at: { x: i < 0 ? 0 : ev[i][0], label: `inside: ${c}` } }, rows: [{ label: "events", cells: ev.map(([t, d]) => `${t}${d > 0 ? "+" : "−"}`), hi: { ...span(0, i - 1, "dim"), ...(i >= 0 ? { [i]: "cur" as const } : {}) } }], vars: { most: best } });
    out.push(f("Five visitors. Below: all arrivals (+) and departures (−), sorted by time.", undefined, "move", -1));
    ev.forEach(([t, d, n], i) => { if (d > 0) inn.add(n); else { inn.delete(n); over.add(n); } c += d; const b = c > best; best = Math.max(best, c); out.push(f(`At ${t}, ${n} ${d > 0 ? "arrives" : "leaves"}: ${c} inside.${b ? " More than ever before." : ""}`, [`${d > 0 ? "+1" : "−1"} → ${c}`, b ? "hit" : d > 0 ? "front" : "done"], b ? ["move", "best"] : "move", i, i === 3 ? { q: "At 5, Ana leaves and Dee arrives. Which comes first?", options: ["Ana leaves", "Dee arrives"], answer: 0, why: "Someone who leaves at 5 is not there with someone who comes at 5. The wrong order would count one too many." } : undefined)); });
    out.push(f(`Never more than ${best} at once. We only looked at ${ev.length} moments, not at every minute.`, [`Most: ${best}`, "hit"], "best", ev.length - 1));
    return out;
  },
};

export const CHOICE_ALGOS: Record<string, Algo> = { "call-stack": callStack, "merge-sort": mergeSort, subsets, permutations, queens, "grid-word": gridWord, "fib-memo": fibMemo, "house-robber": robber, "stock-states": stocks, "grid-dp": gridDp, "dp-lcs": lcs, "edit-distance": edit, knapsack, "coin-change": coins, "subset-sum": subsetSum, lis, palindrome, "interval-dp": balloons, "tree-rob": treeRob, "jump-game": jump, activity, intervals, "sweep-line": sweep };
