/** One picture each for the technique pages: dynamic programming, backtracking, graphs and greedy. */
import { hi, span, type Algo, type GEdge, type GNode, type S, type Step } from "../types.ts";

const and = (xs: (string | number)[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
type F = { note: string; tag?: Step["tag"]; at?: Step["at"]; ask?: Step["ask"] };

const wordBreak: Algo = {
  title: "Can the text be cut into known words?",
  about: "Words we know: cat, cats, and, sand, dog. Mark every place in \"catsanddog\" where a cut works. A cut works if a known word ends there and starts at an earlier cut that works.",
  key: [["done", "a cut works here"], ["cur", "checking"], ["hit", "a word fits"]],
  code: `
ok = [True] + [False] * n
for end in range(1, n + 1):
    for start in range(end):
        if ok[start] and s[start:end] in words:  #@fit
            ok[end] = True
return ok[n]                                    #@end`,
  steps() {
    const s = "catsanddog", W = ["cat", "cats", "and", "sand", "dog"], n = s.length, ok = [true, ...Array(n).fill(false)], out: Step[] = [], from: [number, number][] = [];
    const f = (o: F, e: number, hops: [number, number][]): Step => ({ ...o, hops: { n: n + 1, cells: Array.from({ length: n + 1 }, (_, i) => (i ? s[i - 1] : "|")), hi: { ...hi(ok.map((x, i) => [i, x ? "done" : undefined])), ...(e >= 0 ? { [e]: hops.length ? "hit" as const : "cur" as const } : {}) }, hops: hops.map(([a, b]) => ({ a, b, label: s.slice(a, b), s: "hit" as const })) } });
    out.push(f({ note: "Before the first letter a cut always works: nothing is left to explain.", at: "fit" }, -1, []));
    for (let e = 1; e <= n; e++) {
      const h = W.filter((w) => e >= w.length && s.slice(e - w.length, e) === w).map((w): [number, number] => [e - w.length, e]), good = h.filter(([a]) => ok[a]); if (!h.length) continue;
      if (e === 7) out.push(f({ note: "At place 7, two known words end: \"and\" and \"sand\".", at: "fit", ask: { q: "Which of them starts at a cut that works?", options: ["Only \"and\"", "Only \"sand\"", "Both"], answer: 2, why: "\"and\" starts after \"cats\", \"sand\" starts after \"cat\". Both cuts work." } }, e, []));
      ok[e] = good.length > 0; from.push(...good);
      out.push(f({ note: `${and(good.map(([a]) => `"${s.slice(a, e)}"`))} ${good.length > 1 ? "end" : "ends"} here and ${good.length > 1 ? "start" : "starts"} at a cut that works. So a cut works at ${e} too.`, tag: [`Cut after ${s.slice(0, e)}`, "hit"], at: "fit" }, e, good));
    }
    out.push(f({ note: "The last place works, so the whole text can be cut into words: cats and dog, or cat sand dog. Each place was settled once, and later places just look back at it.", tag: ["Yes", "hit"], at: "end" }, n, from));
    return out;
  },
};

const coinWays: Algo = {
  title: "In how many ways can you pay 6?",
  about: "Coins of 1, 2 and 5. Bring in one kind of coin at a time. The new number of ways is the ways without this coin (already there) plus the ways after paying one of them.",
  key: [["cur", "filling this box"], ["front", "added together"], ["hit", "answer"]],
  code: `
ways = [1] + [0] * 6
for coin in [1, 2, 5]:            # coin outside: order does not count
    for total in range(coin, 7):
        ways[total] += ways[total - coin]  #@add
return ways[6]                    #@end`,
  steps() {
    const C = [1, 2, 5], T = 6, t: (number | string)[][] = [[1, 0, 0, 0, 0, 0, 0], ...C.map(() => Array(T + 1).fill(""))], out: Step[] = [];
    const f = (o: F, cur?: [number, number], fr: [number, number][] = []): Step => ({ ...o, grid: { rowH: ["no coins", "with 1", "and 2", "and 5"], colH: Array.from({ length: T + 1 }, (_, i) => String(i)), cells: t.map((r) => [...r]), s: t.map((r, i) => r.map((v, j): S | undefined => (cur?.[0] === i && cur[1] === j ? (o.at === "end" ? "hit" : "cur") : fr.some(([a, b]) => a === i && b === j) ? "front" : v === "" ? "dim" : undefined))), arrows: cur ? fr.map((x) => [x, cur]) : undefined } });
    out.push(f({ note: "There is exactly one way to pay 0: give nothing.", at: "add" }));
    C.forEach((c, x) => {
      const i = x + 1; for (let j = 0; j < c; j++) t[i][j] = t[i - 1][j];
      if (c === 1) { for (let j = 1; j <= T; j++) t[i][j] = 1; out.push(f({ note: "With 1s only, every amount can be paid in exactly one way.", tag: ["Coin 1", "cur"], at: "add" })); return; }
      for (let j = c; j <= T; j++) { const up = Number(t[i - 1][j]), l = Number(t[i][j - c]); if (c === 2 && j === 4) out.push(f({ note: `Amount 4. Without 2s: ${up} way. Paying one 2 leaves 2, and 2 can be paid in ${l} ways.`, at: "add", ask: { q: "How many ways for 4?", options: ["2", "3"], answer: 1, why: "1 + 2 = 3: 1+1+1+1, 1+1+2, 2+2." } }, [i, j], [[i - 1, j], [i, j - c]])); t[i][j] = up + l; out.push(f({ note: `Amount ${j}: ${up} without a ${c}, plus ${l} for the ${j - c} that is left after paying one ${c}. Together ${t[i][j]}.`, tag: [`${up} + ${l} = ${t[i][j]}`, "cur"], at: "add" }, [i, j], [[i - 1, j], [i, j - c]])); }
    });
    out.push(f({ note: `${t[3][6]} ways. Because each coin is brought in only once, 1+2 and 2+1 count as the same way. Swap the two loops and they would count twice.`, tag: [`${t[3][6]} ways`, "hit"], at: "end" }, [3, 6]));
    return out;
  },
};

const maskDp: Algo = {
  title: "Three people, three jobs: remember who is busy",
  about: "Give each person one job as cheaply as possible. It does not matter who took which job so far, only which jobs are taken. Write that as switches: 101 means jobs A and C are gone.",
  key: [["cur", "working here"], ["done", "cheapest known"], ["hit", "cheapest way"]],
  code: `
best[000] = 0
for taken in every pattern:       # 000, 001, ...
    person = number of 1s in taken
    for job not in taken:
        new = taken with job switched on
        best[new] = min(best[new], best[taken] + cost[person][job])  #@try`,
  steps() {
    const c = [[9, 2, 7], [6, 4, 3], [5, 8, 1]], P = ["Ana", "Ben", "Cy"], J = "ABC", out: Step[] = [], best: (number | undefined)[] = [0], par: Record<number, number> = {}, name = (m: number) => [0, 1, 2].map((j) => ((m >> j) & 1)).join(""), cnt = (m: number) => name(m).split("1").length - 1;
    const X: Record<number, number> = { 0: 60, 1: 220, 2: 220, 4: 220, 3: 390, 5: 390, 6: 390, 7: 550 }, Y: Record<number, number> = { 0: 130, 1: 40, 2: 130, 4: 220, 3: 40, 5: 130, 6: 220, 7: 130 };
    const f = (o: F, cur = -1, win = new Set<number>()): Step => ({ ...o, graph: { nodes: [0, 1, 2, 3, 4, 5, 6, 7].map((m) => ({ id: String(m), x: X[m], y: Y[m], label: name(m), s: win.has(m) ? "hit" : m === cur ? "cur" : best[m] !== undefined ? "done" : undefined, sub: best[m] !== undefined ? `€${best[m]}` : undefined })), edges: [0, 1, 2, 3, 4, 5, 6].flatMap((m) => [0, 1, 2].filter((j) => !((m >> j) & 1)).map((j): GEdge => ({ a: String(m), b: String(m | (1 << j)), dir: true, w: m === cur ? `${J[j]} €${c[cnt(m)][j]}` : undefined, s: m === cur ? "cur" : win.has(m) && win.has(m | (1 << j)) ? "hit" : "dim" }))) }, grid: { rowH: P, colH: [...J], cells: c, s: c.map((r, i) => r.map((_, j) => (cur >= 0 && i === cnt(cur) ? ((cur >> j) & 1 ? "dim" as const : "cur" as const) : undefined))) } });
    out.push(f({ note: "The prices are in the table. 000 means no job is taken: that costs nothing.", at: "try" }));
    for (let m = 0; m < 7; m++) { const p = cnt(m); [0, 1, 2].forEach((j) => { if ((m >> j) & 1) return; const q = m | (1 << j), v = best[m]! + c[p][j]; if (best[q] === undefined || v < best[q]!) { best[q] = v; par[q] = m; } }); out.push(f({ note: `${name(m)}: ${p ? `${p} job${p > 1 ? "s are" : " is"} taken for €${best[m]}` : "nothing taken"}. ${P[p]} is next and may take ${and([0, 1, 2].filter((j) => !((m >> j) & 1)).map((j) => J[j]))}. Keep the cheaper price wherever two arrows meet.`, tag: [`${P[p]} chooses`, "cur"], at: "try", ask: m === 2 ? { q: "110 can be reached as A then B, or B then A. What do we keep?", options: ["Both ways", "Only the cheaper one"], answer: 1, why: "For whoever comes next, both look exactly the same." } : undefined }, m)); }
    const win = new Set([7]); for (let m = 7; m; m = par[m]) win.add(par[m]);
    out.push(f({ note: `Cheapest: €${best[7]}. 8 patterns instead of 6 orders sounds like no gain, but with 15 people it is 32,768 patterns against more than a million million orders.`, tag: [`€${best[7]}`, "hit"], at: "try" }, -1, win));
    return out;
  },
};

const takeStones: Algo = {
  title: "Who wins? Colour the piles",
  about: "Two players take 1, 2 or 3 stones in turn. Whoever takes the last one wins. A pile is lost if every move hands the other player a winning pile, and won if at least one move hands over a lost one.",
  key: [["done", "you win"], ["bad", "you lose"], ["hit", "the winning move"], ["cur", "looking at"]],
  code: `
win[0] = False            # no stones left: you have lost
for pile in range(1, 11):
    win[pile] = any(not win[pile - k]   #@look
                    for k in (1, 2, 3))`,
  steps() {
    const N = 10, w: boolean[] = [false], out: Step[] = []; const f = (o: F, i: number, hops: NonNullable<Step["hops"]>["hops"] = []): Step => ({ ...o, hops: { n: N + 1, hi: { ...hi(w.map((x, k) => [k, x ? "done" : "bad"])), ...(w[i] === undefined && i >= 0 ? { [i]: "cur" as const } : {}) }, hops } });
    out.push(f({ note: "It is your turn and no stones are left: the other player took the last one. Pile 0 is lost.", tag: ["0 is lost", "bad"], at: "look" }, -1));
    for (let i = 1; i <= N; i++) {
      const to = [1, 2, 3].filter((k) => k <= i), good = to.filter((k) => !w[i - k]);
      if (i === 4) out.push(f({ note: "Pile 4. You can leave 3, 2 or 1.", at: "look", ask: { q: "Is pile 4 won or lost?", options: ["Won", "Lost"], answer: 1, why: "All three are winning piles, and it will be the other player's turn." } }, 4, to.map((k) => ({ a: i, b: i - k, s: "dim" as const }))));
      w[i] = good.length > 0; out.push(f({ note: w[i] ? `Pile ${i}: take ${good[0]} and leave ${i - good[0]}, a lost pile for the other player. You win.` : `Pile ${i}: whatever you take, you leave ${and(to.map((k) => i - k))}. All of these are won for the other player. You lose.`, tag: w[i] ? [`${i}: take ${good[0]}`, "done"] : [`${i} is lost`, "bad"], at: "look" }, i, to.map((k) => ({ a: i, b: i - k, label: `−${k}`, s: good.includes(k) ? "hit" as const : "dim" as const }))));
    }
    out.push(f({ note: "A pattern appears: every multiple of 4 is lost. From any other pile, take just enough to leave a multiple of 4. Working out small cases first often reveals such a rule.", tag: ["Leave a multiple of 4", "hit"], at: "look" }, -1));
    return out;
  },
};

const digitDp: Algo = {
  title: "Count numbers digit by digit",
  about: "How many numbers from 0 to 325 contain no 4? Write the number from the left. As soon as a digit is smaller than the limit's digit, the rest is free, and free places can be counted at once.",
  key: [["cur", "still at the limit"], ["done", "free: counted at once"], ["hit", "total"]],
  code: `
for place, limit in enumerate("325"):
    for digit below limit:        #@free
        if digit != 4:
            total += 9 ** places_left
    # digit == limit: stay at the limit  #@tight
total += 1                        # 325 itself  #@end`,
  steps() {
    const L = [3, 2, 5], out: Step[] = [], ns: GNode[] = [{ id: "s", x: 60, y: 30, label: "start", s: "cur" }], es: GEdge[] = []; let tot = 0;
    const f = (o: F): Step => ({ ...o, graph: { nodes: ns.map((n) => ({ ...n })), edges: es.map((e) => ({ ...e })) }, vars: { "counted so far": tot } });
    out.push(f({ note: "Nothing written yet. A free place has 9 choices: 0 to 9 without the 4.", at: "tight" }));
    let par = "s", pre = "";
    L.forEach((d, i) => {
      const left = 2 - i, ch = Array.from({ length: d }, (_, k) => k).filter((k) => k !== 4), add = ch.length * 9 ** left, y = 120 + i * 90, rng = `${pre}${ch[0]}${left ? "_".repeat(left) : ""}…${pre}${ch[ch.length - 1]}${left ? "_".repeat(left) : ""}`;
      if (i === 1) out.push(f({ note: "We are at the limit: the number starts with 3. The second digit may be 0, 1 or 2.", at: "tight", ask: { q: "After 30_ or 31_, how many choices has the last place?", options: ["6, because of the 5 in 325", "9, it is free now"], answer: 1, why: "309 and 319 are both below 325, whatever the last digit is." } }));
      tot += add; ns.push({ id: `f${i}`, x: 250 + i * 30, y, label: rng, s: "done", sub: `${ch.length} × ${9 ** left} = ${add}` }); es.push({ a: par, b: `f${i}`, s: "done" });
      pre += d; ns.push({ id: `t${i}`, x: 60, y, label: pre + "_".repeat(left), s: "cur" }); es.push({ a: par, b: `t${i}`, s: "cur" }); par = `t${i}`;
      out.push(f({ note: `Place ${i + 1}, limit ${d}. A smaller digit (${ch.join(", ")}) sets the rest free: ${ch.length} × ${9 ** left} = ${add} numbers in one go. Digit ${d} itself keeps us at the limit.`, tag: [`+ ${add}`, "done"], at: ["free", "tight"] }));
    });
    tot++; ns[ns.length - 1].s = "hit"; out.push(f({ note: `325 itself has no 4 either: one more. Together ${tot}. We looked at 3 places, not at 326 numbers. That is why this works for limits with 18 digits.`, tag: [`${tot} numbers`, "hit"], at: "end" }));
    return out;
  },
};

const palPartition: Algo = {
  title: "Cut a word so that every piece is a mirror word",
  about: "A palindrome reads the same both ways. Cut one off the front of \"aabb\", then solve what is left. If the front piece is no palindrome, that whole branch is closed at once.",
  key: [["cur", "we are here"], ["front", "on the way"], ["bad", "not a palindrome"], ["done", "a full answer"]],
  code: `
def go(start):
    if start == len(s):               #@save
        result.append(copy of pieces); return
    for end in range(start + 1, len(s) + 1):
        if s[start:end] is a palindrome:  #@cut
            pieces.append(s[start:end])
            go(end); pieces.pop()
        # else: do not go further     #@bad`,
  steps() {
    const s = "aabb", out: Step[] = [], ns: GNode[] = [{ id: "r", x: 0, y: 30, label: "aabb" }], es: GEdge[] = [], res: string[] = [], path = ["r"], pc: string[] = []; const bad = new Set<string>(), full = new Set<string>(); const pal = (w: string) => w === [...w].reverse().join("");
    // positions come from the whole tree, so nodes do not move while it grows
    const xs: Record<string, number> = {}; let leaf = 0; const lay = (id: string, st: number): number => { const k: number[] = []; for (let e = st + 1; e <= s.length; e++) { const cid = `${id}/${s.slice(st, e)}`; k.push(pal(s.slice(st, e)) ? lay(cid, e) : (xs[cid] = 40 + 78 * leaf++)); } return (xs[id] = k.length ? k.reduce((a, b) => a + b, 0) / k.length : 40 + 78 * leaf++); }; lay("r", 0); ns[0].x = xs.r;
    const f = (o: F, cur: string): Step => ({ ...o, graph: { nodes: ns.map((n) => ({ ...n, s: n.id === cur && !bad.has(cur) ? "cur" : bad.has(n.id) ? "bad" : full.has(n.id) ? "done" : path.includes(n.id) ? "front" : undefined })), edges: es.map((e) => ({ ...e })) }, hold: [{ kind: "bag", name: "answers", items: res.map((v) => ({ v, s: "done" as const })) }] });
    out.push(f({ note: "Every branch cuts a front piece off what is left.", at: "cut" }, "r"));
    const go = (id: string, st: number) => {
      if (st === s.length) { full.add(id); res.push(pc.join("|")); out.push(f({ note: `Nothing is left: ${pc.join(" | ")} is a complete answer.`, tag: [pc.join(" | "), "done"], at: "save" }, id)); return; }
      for (let e = st + 1; e <= s.length; e++) { const w = s.slice(st, e), cid = `${id}/${w}`; ns.push({ id: cid, x: xs[cid], y: 30 + cid.split("/").slice(1).length * 78, label: w }); es.push({ a: id, b: cid }); if (!pal(w)) { bad.add(cid); out.push(f({ note: `"${w}" is not the same backwards. Close this branch, whatever might follow.`, tag: [`${w}: no`, "bad"], at: "bad", ask: bad.size === 1 ? { q: "How much work do we save?", options: ["One step", "Everything below this branch"], answer: 1, why: "No way of cutting the rest can repair a wrong first piece." } : undefined }, cid)); continue; } path.push(cid); pc.push(w); if (e < s.length) out.push(f({ note: `"${w}" is a palindrome. Left to cut: "${s.slice(e)}".`, tag: [`Cut off ${w}`, "cur"], at: "cut" }, cid)); go(cid, e); path.pop(); pc.pop(); }
    };
    go("r", 0);
    out.push(f({ note: `${res.length} ways to cut the word.`, tag: [`${res.length} answers`, "hit"], at: "save" }, "none"));
    return out;
  },
};

const jugs: Algo = {
  title: "Two jugs: the node is a situation",
  about: "One jug holds 3 litres, the other 2. How do you measure exactly 1? A node is not a place here but a situation: \"3·0\" means the big jug is full and the small one empty. One pour leads to the next node, and BFS finds the shortest list of pours.",
  key: [["cur", "found now"], ["done", "seen before"], ["hit", "shortest way"]],
  code: `
queue = [(0, 0)]; seen = {(0, 0)}
while queue:
    now = queue.popleft()
    if 1 in now: return the way here     #@goal
    for nxt in every fill, empty or pour:  #@next
        if nxt not in seen:
            seen.add(nxt); queue.append(nxt)`,
  steps() {
    const A = 3, B = 2, out: Step[] = [], key = (a: number, b: number) => `${a}·${b}`, lv: string[][] = [["0·0"]], par: Record<string, [string, string]> = {}, seen = new Set(["0·0"]); let goal = "";
    const moves = (k: string): [string, string][] => { const [a, b] = k.split("·").map(Number), p = Math.min(a, B - b), q = Math.min(b, A - a); return [[key(A, b), "fill big"], [key(a, B), "fill small"], [key(0, b), "empty big"], [key(a, 0), "empty small"], [key(a - p, b + p), "big → small"], [key(a + q, b - q), "small → big"]]; };
    while (!goal) { const nx: string[] = []; for (const k of lv[lv.length - 1]) for (const [m, w] of moves(k)) if (!seen.has(m)) { seen.add(m); par[m] = [k, w]; nx.push(m); if (!goal && m.split("·").includes("1")) goal = m; } lv.push(nx); }
    const f = (o: F, d: number, win?: Set<string>): Step => ({ ...o, graph: { nodes: lv.slice(0, d + 1).flatMap((l, i) => l.map((k, j): GNode => ({ id: k, x: 60 + i * 175, y: 120 + (j - (l.length - 1) / 2) * 80, label: k, s: win ? (win.has(k) ? "hit" : undefined) : i === d ? "cur" : "done" }))), edges: lv.slice(1, d + 1).flatMap((l) => l.map((k): GEdge => ({ a: par[k][0], b: k, dir: true, w: par[k][1], s: win ? (win.has(k) ? "hit" : "dim") : undefined }))) }, vars: { pours: d } });
    out.push(f({ note: "Both jugs are empty.", at: "next" }, 0));
    for (let d = 1; d < lv.length; d++) out.push(f({ note: `After ${d} pour${d > 1 ? "s" : ""} these situations are new: ${and(lv[d])}. Situations we have seen before are left out.`, tag: [`${d} pour${d > 1 ? "s" : ""}`, "cur"], at: "next", ask: d === 1 ? { q: "From 3·0, which pour gives something useful?", options: ["Empty the big jug", "Pour big into small"], answer: 1, why: "It leaves 1 litre in the big jug. Emptying it only takes us back to the start." } : undefined }, d));
    const win = new Set([goal]), way: string[] = []; for (let k = goal; par[k]; k = par[k][0]) { way.unshift(par[k][1]); win.add(par[k][0]); }
    out.push(f({ note: `1 litre after ${way.length} pours: ${way.join(", then ")}. If a puzzle asks for the fewest moves, make each situation a node and let BFS run.`, tag: [way.join(", "), "hit"], at: "goal" }, lv.length - 1, win));
    out.splice(1, 0, f({ note: "Six moves are always possible: fill, empty or pour, for either jug. BFS tries all of them from every situation, nearest first.", at: "next" }, 0));
    return out;
  },
};

const project: Algo = {
  title: "When is the project finished?",
  about: "Each task takes some days and must wait for others. It can start when the last of those is done. So its end is the latest end before it, plus its own days.",
  key: [["cur", "planning now"], ["done", "planned"], ["hit", "the chain that decides"]],
  code: `
for task in a valid order:           # topological order
    start[task] = max(end[p] for p before task)  #@start
    end[task] = start[task] + days[task]         #@end
project = max(end)                               #@all`,
  steps() {
    const D: Record<string, number> = { plan: 2, walls: 4, wiring: 3, roof: 3, paint: 2 }, E: [string, string][] = [["plan", "walls"], ["plan", "wiring"], ["walls", "roof"], ["walls", "paint"], ["wiring", "paint"], ["roof", "paint"]], P: Record<string, [number, number]> = { plan: [60, 100], walls: [210, 70], wiring: [280, 175], roof: [370, 25], paint: [520, 105] }, end: Record<string, number> = {}, st: Record<string, number> = {}, why: Record<string, string> = {}, out: Step[] = [], T = Object.keys(D);
    const f = (o: F, cur?: string, win?: Set<string>): Step => ({ ...o, graph: { nodes: T.map((t) => ({ id: t, x: P[t][0], y: P[t][1], label: t, sub: `${D[t]} days`, s: win ? (win.has(t) ? "hit" : undefined) : t === cur ? "cur" : end[t] ? "done" : undefined })), edges: E.map(([a, b]) => ({ a, b, dir: true, s: win ? (win.has(a) && win.has(b) && why[b] === a ? "hit" : undefined) : b === cur ? "cur" : undefined })) }, spans: { min: 0, max: 12, lanes: T.map((t) => ({ label: t, items: end[t] ? [{ a: st[t], b: end[t], label: `${st[t]}–${end[t]}`, s: win ? (win.has(t) ? "hit" as const : "dim" as const) : t === cur ? "cur" as const : "done" as const }] : [] })) } });
    out.push(f({ note: "Building a small house. The arrows say what must be done first.", at: "start" }));
    for (const t of T) { const b = E.filter(([, y]) => y === t).map(([x]) => x), last = b.reduce((m, x) => (!m || end[x] > end[m] ? x : m), ""); if (t === "paint") out.push(f({ note: `Painting waits for the walls (day ${end.walls}), the wiring (day ${end.wiring}) and the roof (day ${end.roof}).`, at: "start", ask: { q: "When can painting start?", options: [`Day ${end.wiring}`, `Day ${end.walls}`, `Day ${end.roof}`], answer: 2, why: "It has to wait for the slowest of them." } }, t)); st[t] = last ? end[last] : 0; end[t] = st[t] + D[t]; why[t] = last; out.push(f({ note: last ? `"${t}" waits for ${and(b)}. The last of them ends on day ${st[t]}. ${st[t]} + ${D[t]} days = day ${end[t]}.` : `"${t}" waits for nothing: day 0 to ${end[t]}.`, tag: [`${t} ends on day ${end[t]}`, "cur"], at: ["start", "end"] }, t)); }
    const win = new Set<string>(); for (let t = "paint"; t; t = why[t]) win.add(t);
    out.push(f({ note: `Finished on day ${end.paint}. The marked chain decides that: any delay there delays everything. The wiring has ${st.paint - end.wiring} days to spare. In a graph without circles, one pass in the right order answers "longest", "shortest" and "how many ways".`, tag: [`${end.paint} days`, "hit"], at: "all" }, undefined, win));
    return out;
  },
};

const alien: Algo = {
  title: "Finding the alphabet of an unknown language",
  about: "These words are sorted in an unknown alphabet. Compare each word with the next: the first letters that differ tell you which letter comes first. Then put the letters in an order that respects every arrow.",
  key: [["cur", "first difference"], ["done", "same letters"], ["hit", "placed"]],
  code: `
for a, b in neighbouring words:
    find the first place where they differ  #@diff
    add the arrow a[i] -> b[i]
order = topological sort of the letters     #@topo`,
  steps() {
    const W = ["wrt", "wrf", "er", "ett", "rftt"], L = ["w", "e", "r", "t", "f"], P: Record<string, [number, number]> = { w: [60, 60], e: [180, 60], r: [300, 60], t: [420, 60], f: [540, 60] }, E: [string, string][] = [], out: Step[] = [];
    const f = (o: F, i = -1, d = -1, placed: string[] = []): Step => ({ ...o, graph: { nodes: L.map((l) => ({ id: l, x: P[l][0], y: P[l][1], label: l, s: placed.includes(l) ? "hit" : i >= 0 && (l === W[i][d] || l === W[i + 1][d]) ? "cur" : undefined })), edges: E.map(([a, b]) => ({ a, b, dir: true, s: i >= 0 && a === W[i][d] && b === W[i + 1][d] ? "cur" : placed.includes(a) ? "dim" : undefined })) }, grid: { cells: W.map((w) => Array.from({ length: 4 }, (_, k) => w[k] ?? "")), rowH: W.map((_, k) => `word ${k + 1}`), s: W.map((w, r) => Array.from({ length: 4 }, (_, k): S | undefined => (!w[k] ? "dim" : i >= 0 && (r === i || r === i + 1) ? (k < d ? "done" : k === d ? "cur" : undefined) : undefined))) }, hold: placed.length ? [{ kind: "bag", name: "alphabet", items: placed.map((v) => ({ v, s: "hit" as const })) }] : undefined });
    out.push(f({ note: "Five words, in dictionary order.", at: "diff", ask: { q: "wrt comes before wrf. What does that tell us?", options: ["w comes before r", "t comes before f"], answer: 1, why: "w and r are the same in both words. The first difference decides, just as in our own dictionaries." } }));
    for (let i = 0; i + 1 < W.length; i++) { const d = [...W[i]].findIndex((c, k) => c !== W[i + 1][k]); E.push([W[i][d], W[i + 1][d]]); out.push(f({ note: `"${W[i]}" and "${W[i + 1]}" first differ at letter ${d + 1}: ${W[i][d]} against ${W[i + 1][d]}. So ${W[i][d]} comes before ${W[i + 1][d]}. Letters after that say nothing.`, tag: [`${W[i][d]} before ${W[i + 1][d]}`, "cur"], at: "diff" }, i, d)); }
    const placed: string[] = [], left = new Set(L); while (left.size) { const c = [...left].find((x) => !E.some(([a, b]) => b === x && left.has(a)))!; left.delete(c); placed.push(c); }
    out.push(f({ note: `Now take letters with no arrow left pointing at them, one after another: ${placed.join(", ")}. If at some point every letter had an arrow pointing at it, the words would contradict each other.`, tag: [placed.join(" "), "hit"], at: "topo" }, -1, -1, placed));
    return out;
  },
};

const rates: Algo = {
  title: "Union-find that also knows how much",
  about: "Known: 1 a = 2 b, 1 b = 3 c, 1 d = 4 c. How many d is 1 a? Everyone stores how much they are worth in units of their boss. Two values can be compared as soon as they have the same boss.",
  key: [["front", "boss"], ["cur", "new fact"], ["hit", "answer"]],
  code: `
def find(x):                    # boss, and worth in boss units
    follow the arrows and multiply the numbers  #@find
def add(a, b, k):               # 1 a = k b
    link boss(a) to boss(b) with the number that fits  #@link
def ask(a, b):
    return worth(a) / worth(b)  # only if same boss  #@ask`,
  steps() {
    const out: Step[] = [], P: Record<string, [number, number]> = { a: [70, 150], b: [230, 150], c: [390, 60], d: [550, 150] };
    const f = (o: F, e: [string, string, string, S?][], st: Record<string, S>, sub: Record<string, string> = {}): Step => ({ ...o, graph: { nodes: Object.keys(P).map((k) => ({ id: k, x: P[k][0], y: P[k][1], label: k, s: st[k], sub: sub[k] })), edges: e.map(([a, b, w, s]) => ({ a, b, w, dir: true, s })) } });
    return [
      f({ note: "Four units, each its own boss, each worth 1 of itself.", at: "find" }, [], { a: "front", b: "front", c: "front", d: "front" }),
      f({ note: "1 a = 2 b. Let b be the boss of a, and write the 2 on the arrow.", tag: ["1 a = 2 b", "cur"], at: "link" }, [["a", "b", "× 2", "cur"]], { b: "front", a: "cur", c: "front", d: "front" }),
      f({ note: "1 b = 3 c. Now c is the boss of b.", tag: ["1 b = 3 c", "cur"], at: "link", ask: { q: "How many c is 1 a?", options: ["5", "6"], answer: 1, why: "Follow the arrows and multiply: 2 × 3. Adding would mix up the units." } }, [["a", "b", "× 2"], ["b", "c", "× 3", "cur"]], { c: "front", b: "cur", d: "front" }),
      f({ note: "Follow the arrows from a: × 2, then × 3. So 1 a = 6 c. Store that directly, so that the next question takes one step.", tag: ["1 a = 6 c", "hit"], at: "find" }, [["a", "c", "× 6", "hit"], ["b", "c", "× 3"]], { c: "front", a: "hit", d: "front" }),
      f({ note: "1 d = 4 c. d joins the same boss.", tag: ["1 d = 4 c", "cur"], at: "link" }, [["a", "c", "× 6"], ["b", "c", "× 3"], ["d", "c", "× 4", "cur"]], { c: "front", d: "cur" }),
      f({ note: "How many d is 1 a? Both are known in c: a is worth 6 c, d is worth 4 c. So 1 a = 6 ÷ 4 = 1.5 d. We never had to be told that. If two units had different bosses, there would be no answer yet.", tag: ["6 ÷ 4 = 1.5", "hit"], at: "ask" }, [["a", "c", "× 6", "hit"], ["b", "c", "× 3"], ["d", "c", "× 4", "hit"]], { c: "front", a: "hit", d: "hit" }, { a: "6 c", d: "4 c", b: "3 c" }),
    ];
  },
};

const flights: Algo = {
  title: "Cheapest flight with at most one stop",
  about: "The cheapest way to a city may use too many stops. So \"in B\" is not enough: \"in B with 1 flight used\" is a different node. Draw the map once for every number of flights.",
  key: [["cur", "visiting"], ["done", "price is final"], ["hit", "best allowed way"]],
  code: `
heap = [(0, "A", 0)]             # price, city, flights used
while heap:
    price, city, used = heappop(heap)       #@pop
    if city == "D": return price            #@goal
    if used == 2: continue                  # no flights left
    for nxt, cost in flights[city]:         #@fly
        heappush(heap, (price + cost, nxt, used + 1))`,
  steps() {
    const C = ["A", "B", "C", "D"], E: [string, string, number][] = [["A", "B", 1], ["A", "C", 5], ["B", "C", 1], ["C", "D", 1], ["B", "D", 7]], X = (u: number) => 80 + u * 230, Y: Record<string, number> = { A: 40, B: 110, C: 180, D: 250 }, out: Step[] = [], dist: Record<string, number> = { A0: 0 }, par: Record<string, string> = {}, done = new Set<string>(); let pq: [number, string, number][] = [[0, "A", 0]];
    const f = (o: F, cur?: string, win?: Set<string>): Step => ({ ...o, graph: { nodes: [0, 1, 2].flatMap((u) => C.map((c): GNode => ({ id: c + u, x: X(u), y: Y[c], label: c, sub: dist[c + u] !== undefined ? `€${dist[c + u]}` : undefined, s: win?.has(c + u) ? "hit" : c + u === cur ? "cur" : done.has(c + u) ? "done" : dist[c + u] === undefined ? "dim" : undefined }))), edges: [0, 1].flatMap((u) => E.map(([a, b, w]): GEdge => ({ a: a + u, b: b + (u + 1), dir: true, w: a + u === cur ? w : undefined, s: win?.has(b + (u + 1)) && par[b + (u + 1)] === a + u && win.has(a + u) ? "hit" : a + u === cur ? "cur" : "dim" }))) }, hold: [{ kind: "bag", name: "heap", hint: "cheapest first", items: pq.map(([p, c, u]) => ({ v: `€${p} ${c}, ${u} used` })) }] });
    out.push(f({ note: "Left: 0 flights used. Middle: 1 flight. Right: 2 flights, which is one stop. Every flight leads one column to the right, so there is no way to use too many.", at: "pop", ask: { q: "Without a limit, A → B → C → D costs only 3. Why not take it?", options: ["It needs 3 flights", "It is not a real way"], answer: 0, why: "There is no fourth column, so that way simply does not exist in this drawing." } }));
    while (pq.length) { pq = [...pq].sort((a, b) => a[0] - b[0] || a[2] - b[2]); const [p, c, u] = pq.shift()!, k = c + u; if (done.has(k)) continue; done.add(k); if (c === "D") { const w = new Set<string>(); for (let x = k; x; x = par[x]) w.add(x); out.push(f({ note: `D is the cheapest entry in the heap: €${p}. Way: ${[...w].reverse().map((x) => x[0]).join(" → ")}.`, tag: [`€${p}`, "hit"], at: "goal" }, undefined, w)); break; } if (u < 2) for (const [a, b, w] of E) if (a === c) { const q = b + (u + 1); if (dist[q] === undefined || p + w < dist[q]) { dist[q] = p + w; par[q] = k; pq.push([p + w, b, u + 1]); } } out.push(f({ note: u < 2 ? `Cheapest entry: ${c} for €${p} with ${u} flight${u === 1 ? "" : "s"} used. Look at its flights.` : `${c} for €${p}, but both flights are used up. Nothing leads on from here.`, tag: [`${c}, ${u} used`, u < 2 ? "cur" : "bad"], at: ["pop", "fly"] }, k)); }
    return out;
  },
};

const huffman: Algo = {
  title: "Huffman: short codes for common letters",
  about: "Letters that appear often should get short codes. Again and again, take the two rarest things and tie them together. What is tied together early ends up deep in the tree, with a long code.",
  key: [["cur", "the two rarest"], ["hit", "tied together"], ["done", "a letter"]],
  code: `
heap = [(count, letter) for each letter]
while len(heap) > 1:
    a = heappop(heap); b = heappop(heap)   #@pop
    heappush(heap, (a.count + b.count, tie(a, b)))  #@tie
# left = 0, right = 1: read each code from the top  #@read`,
  steps() {
    type N = { id: string; c: number; l?: N; r?: N }; const cnt: [string, number][] = [["f", 2], ["e", 3], ["d", 5], ["c", 6], ["a", 14]], out: Step[] = []; let h: N[] = cnt.map(([id, c]) => ({ id, c }));
    const dep = (n: N): number => (n.l ? 1 + Math.max(dep(n.l), dep(n.r!)) : 0);
    const f = (o: F, hot: string[] = [], s: S = "cur", codes?: Record<string, string>): Step => { const nodes: GNode[] = [], edges: GEdge[] = []; let x = 40; const put = (n: N, d: number): number => { let me: number; if (n.l) { const a = put(n.l, d + 1), b = put(n.r!, d + 1); me = (a + b) / 2; } else { me = x; x += 92; } nodes.push({ id: n.id, x: me, y: 30 + d * 72, label: n.l ? String(n.c) : `${n.id} ${n.c}`, s: hot.includes(n.id) ? s : n.l ? undefined : "done", sub: codes?.[n.id] }); if (n.l) { edges.push({ a: n.id, b: n.l.id, w: codes ? 0 : undefined }, { a: n.id, b: n.r!.id, w: codes ? 1 : undefined }); } return me; }; for (const n of h) put(n, 0); return { ...o, graph: { nodes, edges }, hold: [{ kind: "bag", name: "heap", hint: "rarest first", items: h.map((n) => ({ v: n.l ? `${n.c}` : `${n.id} ${n.c}`, s: hot.includes(n.id) ? s : undefined })) }] }; };
    out.push(f({ note: "A text with 30 letters: 14 times a, 6 times c, 5 times d, 3 times e and 2 times f.", at: "pop" })); let k = 0;
    while (h.length > 1) { h.sort((a, b) => a.c - b.c || dep(a) - dep(b)); const [a, b] = h; out.push(f({ note: `The two rarest: ${a.c} and ${b.c}.`, tag: [`${a.c} and ${b.c}`, "cur"], at: "pop", ask: k === 1 ? { q: "Why always the two rarest?", options: ["They will sit deepest and get the longest codes", "It keeps the tree small"], answer: 0, why: "Every time something is tied, all letters inside get one more digit. That should happen to the rare ones." } : undefined }, [a.id, b.id])); const n: N = { id: `n${k++}`, c: a.c + b.c, l: a, r: b }; h = [n, ...h.slice(2)]; out.push(f({ note: `Tie them together. The pair counts as one thing that appears ${n.c} times.`, tag: [`${a.c} + ${b.c} = ${n.c}`, "hit"], at: "tie" }, [n.id], "hit")); }
    const code: Record<string, string> = {}; const w = (n: N, p: string) => { if (!n.l) code[n.id] = p; else { w(n.l, p + "0"); w(n.r!, p + "1"); } }; w(h[0], ""); const bits = cnt.reduce((s, [l, c]) => s + c * code[l].length, 0);
    out.push(f({ note: `Read the codes from the top: left is 0, right is 1. The common a needs ${code.a.length} digit, the rare f needs ${code.f.length}. Together ${bits} digits instead of 90 with three for every letter. No code is the beginning of another, so no separators are needed.`, tag: [`90 → ${bits} digits`, "hit"], at: "read" }, [], "hit", code));
    return out;
  },
};

const skyline: Algo = {
  title: "Drawing the skyline",
  about: "Walk from left to right past overlapping buildings. At any place, the skyline is as high as the tallest building you are standing in front of. A heap keeps that building on top.",
  key: [["front", "in front of us"], ["hit", "the tallest"], ["dim", "behind or ahead"], ["done", "skyline drawn"]],
  code: `
for x in every left and right edge, sorted:
    push buildings that start at x      #@push
    pop the top while it has ended      #@pop
    height = top of the heap, or 0
    if height changed: draw a corner    #@corner`,
  steps() {
    const B: [string, number, number, number][] = [["A", 1, 5, 6], ["B", 2, 4, 9], ["C", 3, 8, 4], ["D", 10, 12, 5]], N = 13, xs = [...new Set(B.flatMap(([, l, r]) => [l, r]))].sort((a, b) => a - b), out: Step[] = [], sky: number[] = Array(N).fill(0), cor: string[] = []; let was = 0;
    const f = (o: F, x: number, act: typeof B): Step => ({ ...o, spans: { min: 0, max: N, lanes: B.map((b) => ({ label: `${b[0]}, ${b[3]} high`, items: [{ a: b[1], b: b[2], label: b[0], s: act[0] === b ? "hit" as const : act.includes(b) ? "front" as const : "dim" as const }] })), at: x >= 0 ? { x, label: `x = ${x}` } : undefined }, bars: { vals: [...sky], hi: span(0, N - 1, "done"), base: 0, level: undefined }, hold: [{ kind: "bag", name: "heap", hint: "tallest first", items: act.map((b, i) => ({ v: `${b[0]} ${b[3]}`, s: i ? "front" as const : "hit" as const })) }, { kind: "bag", name: "corners", items: cor.map((v) => ({ v, s: "done" as const })) }] });
    out.push(f({ note: "Four buildings, seen from above. The skyline below is still empty. It can only change where a building starts or ends.", at: "push" }, -1, []));
    xs.forEach((x, i) => { const act = B.filter(([, l, r]) => l <= x && x < r).sort((a, b) => b[3] - a[3]), h = act[0]?.[3] ?? 0, st = B.filter((b) => b[1] === x), en = B.filter((b) => b[2] === x); if (x === 3) out.push(f({ note: "At 3, building C begins. It is 4 high.", at: "push", ask: { q: "Does the skyline change?", options: ["Yes, down to 4", "No"], answer: 1, why: "B is 9 high and still in front of us. C is hidden behind it." } }, 2, B.filter(([, l, r]) => l <= 2 && 2 < r).sort((a, b) => b[3] - a[3]))); for (let k = x; k < (xs[i + 1] ?? N); k++) sky[k] = h; const ch = h !== was; if (ch) cor.push(`${x}→${h}`); out.push(f({ note: `${st.length ? `${and(st.map((b) => b[0]))} starts. ` : ""}${en.length ? `${and(en.map((b) => b[0]))} ends. ` : ""}${act.length ? `Tallest in front of us: ${act[0][0]}, ${h} high.` : "Nothing in front of us: height 0."} ${ch ? "The height changed, so draw a corner." : "The height stays the same: no corner."}`, tag: [ch ? `Corner: ${was} → ${h}` : "No change", ch ? "hit" : "dim"], at: [st.length ? "push" : "pop", ...(ch ? ["corner"] : [])] }, x, act)); was = h; });
    return out;
  },
};

export const TECHNIQUE_A: Record<string, Algo> = { "word-break": wordBreak, "coin-ways": coinWays, "mask-dp": maskDp, "take-stones": takeStones, "digit-dp": digitDp, "pal-partition": palPartition, jugs, project, "alien-order": alien, rates, flights, huffman, skyline };
