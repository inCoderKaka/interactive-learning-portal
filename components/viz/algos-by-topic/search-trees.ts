/** Binary search, trees, heaps, tries. */
import { hi, span, type Algo, type GEdge, type GNode, type S, type Step } from "../types.ts";

const lowerBound: Algo = {
  title: "Binary search: throw away half each time",
  about: "The numbers are sorted. Find the first one that is at least 20. One look in the middle rules out half of what is left.",
  key: [["cur", "middle: we look here"], ["bad", "thrown away now"], ["dim", "gone"], ["hit", "answer"]],
  code: `
lo, hi = 0, len(a)
while lo < hi:
    mid = (lo + hi) // 2
    if a[mid] < 20:
        lo = mid + 1    #@right
    else:
        hi = mid        #@left
return lo               #@end`,
  steps() {
    const a = [2, 5, 8, 12, 15, 19, 23, 23, 31, 38, 42, 50], T = 20, out: Step[] = [];
    let lo = 0, h = a.length, n = 0;
    const f = (note: string, tag: Step["tag"], at: string | undefined, mid = -1, ask?: Step["ask"]): Step => ({ note, tag, at, ask, bars: { vals: a, hi: { ...span(0, lo - 1, "dim"), ...span(h, a.length - 1, "dim"), ...(mid >= 0 ? { [mid]: "cur" as const } : {}) }, level: { y: T, label: "20" }, ptr: { lo, ...(h < a.length ? { hi: h } : {}), ...(mid >= 0 ? { mid } : {}) } }, vars: { "still to check": h - lo, looks: n } });
    out.push(f("Bars that reach the dashed line are at least 20. Because the bars only grow, all the short ones are on the left.", undefined, undefined));
    while (lo < h) {
      const mid = (lo + h) >> 1, small = a[mid] < T; n++;
      if (n === 1) out.push(f(`Look in the middle: ${a[mid]}. That is at least 20.`, ["Look in the middle", "cur"], undefined, mid, { q: "What can we rule out?", options: [`${a[mid]} and everything to its right`, `Only what is to the right of ${a[mid]}`], answer: 1, why: `${a[mid]} itself could be the first number that fits. That is why the code says hi = mid and not hi = mid − 1.` }));
      out.push(f(small ? `Look in the middle: ${a[mid]} is less than 20. Everything to its left is smaller still, so none of it can be the answer.` : `Look in the middle: ${a[mid]} is at least 20. It may be the answer, but something further left may also do. Everything to its right is out.`, small ? ["Left part is out", "bad"] : ["Right part is out", "bad"], small ? "right" : "left", mid));
      const b = out[out.length - 1].bars!; b.hi = { ...b.hi, ...(small ? span(lo, mid - 1, "bad") : span(mid + 1, h - 1, "bad")) };
      if (small) lo = mid + 1; else h = mid;
    }
    const last = f(`lo and hi have met at position ${lo}: ${a[lo]} is the first number that is at least 20. ${n} looks for ${a.length} numbers. A million numbers would take 20.`, [`Found in ${n} looks`, "hit"], "end"); last.bars!.hi = { ...span(0, lo - 1, "dim"), ...span(lo + 1, a.length - 1, "dim"), [lo]: "hit" }; last.bars!.ptr = { "answer": lo }; out.push(last);
    return out;
  },
};

const answerSearch: Algo = {
  title: "Search for the answer itself",
  about: "Koko has piles of 3, 6, 7 and 11 bananas and 8 hours. Each hour she eats from one pile only. What is the slowest speed that still works? Too slow fails, faster works: so binary search the speed.",
  key: [["cur", "speed we test"], ["bad", "too slow"], ["done", "fast enough"], ["hit", "slowest that works"]],
  code: `
lo, hi = 1, 11           # speeds
while lo < hi:
    mid = (lo + hi) // 2
    if hours(mid) <= 8:  #@ok
        hi = mid
    else:                #@slow
        lo = mid + 1
return lo                #@end`,
  steps() {
    const piles = [3, 6, 7, 11], H = 8, sp = Array.from({ length: 11 }, (_, i) => i + 1), out: Step[] = [], known: Record<number, S> = {};
    const need = (k: number) => piles.map((p) => Math.ceil(p / k)); let lo = 1, h = 11;
    out.push({ note: "Each box is a speed in bananas per hour. We don't know yet which ones are fast enough, but we know the shape: too slow, too slow, …, fine, fine.", rows: [{ label: "speed", cells: sp, range: [0, 10] }], ask: { q: "If speed 6 is fast enough, what about speed 9?", options: ["We have to test it", "It is fast enough too"], answer: 1, why: "Eating faster never takes longer. That one-way rule is what makes binary search possible." } });
    while (lo < h) {
      const mid = (lo + h) >> 1, hrs = need(mid), t = hrs.reduce((x, y) => x + y, 0), ok = t <= H;
      for (let k = ok ? mid : lo; k <= (ok ? h : mid); k++) known[k - 1] = ok ? "done" : "bad";
      out.push({ tag: ok ? [`${t} hours: fast enough`, "done"] : [`${t} hours: too slow`, "bad"], at: ok ? "ok" : "slow", note: `Try ${mid} per hour. The piles take ${hrs.join(" + ")} = ${t} hours. ${ok ? `That fits into 8. Every faster speed fits too, so only ${lo} to ${mid} are left.` : `That is more than 8. Every slower speed fails too, so ${mid + 1} is the lowest left.`}`,
        rows: [{ label: "speed", cells: sp, hi: { ...known, [mid - 1]: "cur" }, ptr: { lo: lo - 1, hi: h - 1, mid: mid - 1 }, range: ok ? [lo - 1, mid - 1] : [mid, h - 1] }], bars: { vals: hrs, below: piles.map((p) => `pile ${p}`), top: hrs.map((x) => `${x} h`), hi: span(0, 3, ok ? "done" : "bad") } });
      if (ok) h = mid; else lo = mid + 1;
    }
    out.push({ tag: [`Answer: ${lo}`, "hit"], at: "end", note: `Only ${lo} is left: the slowest speed that still works. We never listed the hours for every speed.`, rows: [{ label: "speed", cells: sp, hi: { ...known, [lo - 1]: "hit" }, ptr: { answer: lo - 1 } }] });
    return out;
  },
};

const rotated: Algo = {
  title: "Binary search in a rotated array",
  about: "A sorted array was cut and the two pieces swapped. Whatever the middle is, at least one side of it is still properly sorted, and there you can tell at a glance whether the target is inside.",
  key: [["cur", "middle"], ["done", "the sorted side"], ["dim", "ruled out"], ["hit", "found"]],
  code: `
while lo <= hi:
    mid = (lo + hi) // 2
    if a[mid] == target: return mid     #@hit
    if a[lo] <= a[mid]:   # left side sorted
        if a[lo] <= target < a[mid]: hi = mid - 1  #@LL
        else: lo = mid + 1              #@LR
    else:                 # right side sorted
        if a[mid] < target <= a[hi]: lo = mid + 1  #@RR
        else: hi = mid - 1              #@RL`,
  steps() {
    const a = [15, 18, 22, 27, 31, 3, 6, 9, 12], T = 6, out: Step[] = []; let lo = 0, h = a.length - 1, n = 0;
    out.push({ note: "The bars climb, fall off a cliff and climb again. We look for 6.", bars: { vals: a, ptr: { lo, hi: h } }, vars: { target: T } });
    while (lo <= h) {
      const m = (lo + h) >> 1; n++;
      const base = { ...span(0, lo - 1, "dim"), ...span(h + 1, a.length - 1, "dim") };
      if (a[m] === T) { out.push({ tag: ["Found", "hit"], at: "hit", note: `The middle is ${T}: found at position ${m} after ${n} looks.`, bars: { vals: a, hi: { ...base, [m]: "hit" }, ptr: { mid: m } }, vars: { target: T } }); break; }
      const L = a[lo] <= a[m], [x, y] = L ? [a[lo], a[m]] : [a[m], a[h]], inside = L ? a[lo] <= T && T < a[m] : a[m] < T && T <= a[h];
      if (n === 1) out.push({ tag: ["Look in the middle", "cur"], note: `The middle is ${a[m]}. The left end is ${a[lo]}, the right end is ${a[h]}.`, bars: { vals: a, hi: { [m]: "cur" }, ptr: { lo, mid: m, hi: h } }, vars: { target: T }, ask: { q: "Which side of the middle is sorted for sure?", options: ["Left", "Right", "Neither"], answer: L ? 0 : 1, why: L ? `It climbs from ${a[lo]} to ${a[m]}, so the cliff cannot be inside.` : `It climbs from ${a[m]} to ${a[h]}, so the cliff cannot be inside.` } });
      out.push({ tag: [L ? "Left side is sorted" : "Right side is sorted", "done"], at: L ? (inside ? "LL" : "LR") : inside ? "RR" : "RL", note: `The middle is ${a[m]}. The ${L ? "left" : "right"} side climbs from ${x} to ${y} without a cliff, so it is sorted. ${T} is ${inside ? "" : "not "}between ${x} and ${y}: search the ${inside === L ? "left" : "right"} side.`,
        bars: { vals: a, hi: { ...base, ...(L ? span(lo, m - 1, "done") : span(m + 1, h, "done")), [m]: "cur" }, ptr: { lo, mid: m, hi: h } }, vars: { target: T } });
      if (inside === L) h = m - 1; else lo = m + 1;
    }
    return out;
  },
};

const staircase: Algo = {
  title: "Search a sorted grid from the corner",
  about: "Rows grow to the right, columns grow downwards. Start top right: smaller numbers are to the left, bigger ones below. Each look removes a whole row or column.",
  key: [["cur", "we look here"], ["dim", "ruled out"], ["hit", "found"]],
  code: `
r, c = 0, cols - 1
while r < rows and c >= 0:
    if g[r][c] == target: return True  #@hit
    if g[r][c] > target: c -= 1        #@left
    else: r += 1                       #@down`,
  steps() {
    const g = [[1, 4, 7, 11, 15], [2, 5, 8, 12, 19], [3, 6, 9, 16, 22], [10, 13, 14, 17, 24], [18, 21, 23, 26, 30]], T = 14, out: Step[] = []; let r = 0, c = 4;
    const f = (note: string, tag: Step["tag"], at: string | undefined, s?: S, ask?: Step["ask"]): Step => ({ note, tag, at, ask, grid: { cells: g, s: g.map((x, i) => x.map((_, j) => (i === r && j === c ? s : i < r || j > c ? "dim" : undefined))) }, vars: { target: T } });
    out.push(f(`We look for ${T}. Start in the top right corner.`, undefined, undefined, "cur"));
    for (;;) {
      const v = g[r][c];
      if (v === T) { out.push(f("Found. At most one step per row and column: 9 steps at worst instead of 25.", ["Found", "hit"], "hit", "hit")); break; }
      const L = v > T;
      if (r === 0 && c === 3) out.push(f(`Now we stand on ${v}, and we look for ${T}.`, undefined, undefined, "cur", { q: `${v} is smaller than ${T}. Where next?`, options: ["Left", "Down", "Both are possible"], answer: 1, why: "Only downwards do the numbers get bigger." }));
      out.push(f(L ? `${v} is too big. Everything below it in this column is bigger still, so the whole column is out. Go left.` : `${v} is too small. Everything to its left in this row is smaller still, so the whole row is out. Go down.`, L ? ["Column is out", "bad"] : ["Row is out", "bad"], L ? "left" : "down", "cur"));
      if (L) c--; else r++;
    }
    return out;
  },
};

// ───────────── trees ─────────────
type T = { id: string; x: number; y: number; v: number | string; kids: string[] };
const tree = (rows: [string, number, number, number | string, string?][]): Record<string, T> => {
  const t: Record<string, T> = {};
  for (const [id, x, y, v, p] of rows) { t[id] = { id, x, y, v, kids: [] }; if (p) t[p].kids.push(id); }
  return t;
};
const draw = (t: Record<string, T>, st: Record<string, S | undefined> = {}, sub: Record<string, string | undefined> = {}, es: Record<string, S | undefined> = {}) => ({
  nodes: Object.values(t).map((n): GNode => ({ id: n.id, x: n.x, y: n.y, label: String(n.v), s: st[n.id], sub: sub[n.id] })),
  edges: Object.values(t).flatMap((n) => n.kids.map((k): GEdge => ({ a: n.id, b: k, s: es[k] }))),
});
const SEVEN = (v: (number | string)[]) => tree([["a", 300, 30, v[0]], ["b", 170, 110, v[1], "a"], ["c", 430, 110, v[2], "a"], ["d", 100, 190, v[3], "b"], ["e", 240, 190, v[4], "b"], ["f", 360, 190, v[5], "c"], ["g", 500, 190, v[6], "c"]]);

const treeOrders: Algo = {
  title: "One walk, three orders",
  about: "The walk round a tree is always the same: down the left side, then the right side. The three orders differ only in when you write the node down: on the way in, in between, or on the way out.",
  key: [["cur", "we are here"], ["front", "on the path"], ["done", "finished"]],
  code: `
def walk(node):
    if node is None: return
    pre.append(node)     #@pre
    walk(node.left)
    mid.append(node)     #@in
    walk(node.right)
    post.append(node)    #@post`,
  steps() {
    const t = SEVEN(["D", "B", "F", "A", "C", "E", "G"]), out: Step[] = [], P: string[] = [], I: string[] = [], O: string[] = [], path: string[] = [], done = new Set<string>();
    const f = (note: string, tag: Step["tag"], at: string | undefined, cur?: string, row = -1, ask?: Step["ask"]): Step => ({ note, tag, at, ask, graph: draw(t, Object.fromEntries(Object.keys(t).map((k) => [k, k === cur ? "cur" : path.includes(k) ? "front" : done.has(k) ? "done" : undefined]))),
      rows: ([["pre: going in", P], ["in: between", I], ["post: going out", O]] as [string, string[]][]).map(([label, l], i) => ({ label, cells: Array.from({ length: 7 }, (_, k) => l[k] ?? ""), hi: { ...span(l.length, 6, "dim"), ...(i === row ? { [l.length - 1]: "hit" as const } : {}) } })) });
    out.push(f("We start at the top, D, and pass every node three times.", undefined, undefined));
    let n = 0;
    const go = (k: string) => {
      const x = t[k], v = String(x.v); path.push(k);
      P.push(v); out.push(f(`We enter ${v} for the first time: write it into the first list, then go left.`, [`Into ${v}`, "cur"], "pre", k, 0));
      if (x.kids[0]) go(x.kids[0]);
      I.push(v); out.push(f(`The left side of ${v} is finished${x.kids[0] ? "" : " (there is none)"}: write it into the middle list, then go right.`, [`${v}: left side done`, "cur"], "in", k, 1, n++ === 1 ? { q: "In which order do the letters appear in the middle list?", options: ["A B C D …, from left to right", "D B F …, from top to bottom"], answer: 0, why: "Everything left of a node is written before it, everything right of it after it. In a search tree that means sorted." } : undefined));
      if (x.kids[1]) go(x.kids[1]);
      O.push(v); path.pop(); done.add(k); out.push(f(`Both sides of ${v} are finished: write it into the last list and go back up.`, [`Out of ${v}`, "done"], "post", k, 2));
    };
    go("a");
    out.push(f("Pre: a parent comes before its children (good for copying a tree). In: left to right (sorted, in a search tree). Post: children come before their parent (good for sizes, heights and deleting).", ["Same walk, three lists", "hit"], undefined));
    return out;
  },
};

const treeDfs: Algo = {
  title: "Give one thing to your parent, keep another for the answer",
  about: "Find the path with the largest sum in a tree. A path may bend at one node, but what a node passes up must be a straight branch.",
  key: [["cur", "working here"], ["done", "finished"], ["hit", "best path"]],
  code: `
def branch(node):
    if node is None: return 0
    left = max(0, branch(node.left))    #@kids
    right = max(0, branch(node.right))
    best = max(best, left + node.val + right)  #@bend
    return node.val + max(left, right)  #@up`,
  steps() {
    const t = SEVEN([-10, 9, 20, 4, -3, 15, 7]), out: Step[] = [], up: Record<string, number> = {}; let best = -Infinity, bestAt = "";
    const f = (note: string, tag: Step["tag"], at: string | string[], cur?: string, win?: string[], ask?: Step["ask"]): Step => ({ note, tag, at, ask, graph: draw(t, Object.fromEntries(Object.keys(t).map((k) => [k, win?.includes(k) ? "hit" : k === cur ? "cur" : k in up ? "done" : undefined])), Object.fromEntries(Object.entries(up).map(([k, g]) => [k, `gives ${Math.max(0, g)}`]))), vars: { best: best === -Infinity ? "none yet" : best } });
    out.push(f("Children first, then the parent. A branch with a negative sum would only hurt, so it counts as 0: we simply don't take it.", undefined, "kids"));
    const go = (k: string): number => {
      const n = t[k], v = Number(n.v), [l, r] = [0, 1].map((i) => (n.kids[i] ? Math.max(0, go(n.kids[i])) : 0)), bend = l + v + r, better = bend > best;
      if (better) { best = bend; bestAt = k; }
      const ask = k === "c" ? { q: `Node 20 gets 15 from the left and 7 from the right. What may it give to its parent?`, options: ["42, both branches", "35, one branch"], answer: 1, why: "A path that goes on upwards can only use one side. Both sides together would be a fork, not a path." } : undefined;
      if (ask) out.push(f("Node 20 has heard from both children.", ["15 and 7 arrive", "front"], "kids", k, undefined, ask));
      up[k] = v + Math.max(l, r);
      out.push(f(`${n.kids.length ? `A path that bends at ${v}: ${l} + ${v} + ${r} = ${bend}.` : `${v} has no children, so the path is just ${v}.`}${better ? " The best so far." : ""} Upwards it gives ${v} + ${Math.max(l, r)} = ${up[k]}${up[k] < 0 ? ", which counts as 0" : ""}.`, better ? [`New best: ${best}`, "hit"] : [`Gives ${Math.max(0, up[k])}`, "done"], ["bend", "up"], k));
      return up[k];
    };
    go("a");
    out.push(f(`The best path is 15 → 20 → 7 with sum ${best}. The root itself was not on it, which is why the answer is kept apart from what is passed up.`, [`Answer: ${best}`, "hit"], "bend", undefined, [bestAt, ...t[bestAt].kids]));
    return out;
  },
};

const treeBfs: Algo = {
  title: "Level by level with a queue",
  about: "A queue hands nodes back in the order they came. So parents are served before their children, and the tree is read floor by floor.",
  key: [["cur", "being served"], ["front", "waiting in the queue"], ["done", "served"]],
  code: `
queue = [root]
while queue:
    for _ in range(len(queue)):   #@level
        node = queue.popleft()    #@pop
        row.append(node)
        queue += node's children  #@kids`,
  steps() {
    const t = SEVEN([3, 9, 20, 5, 6, 15, 7]), out: Step[] = [], done = new Set<string>(); let q = ["a"]; const lv: string[][] = [];
    const f = (note: string, tag: Step["tag"], at: string | string[], cur?: string, ask?: Step["ask"]): Step => ({ note, tag, at, ask, graph: draw(t, Object.fromEntries(Object.keys(t).map((k) => [k, k === cur ? "cur" : q.includes(k) ? "front" : done.has(k) ? "done" : undefined]))), hold: [{ kind: "queue", name: "queue", items: q.map((k) => ({ v: t[k].v, s: "front" as const })) }, { kind: "bag", name: "levels", items: lv.map((l) => ({ v: `[${l.join(", ")}]`, s: "done" as const })) }] });
    out.push(f("Put the root into the queue.", undefined, "level"));
    while (q.length) {
      const n = q.length; lv.push([]);
      out.push(f(`There ${n > 1 ? `are ${n} nodes` : "is 1 node"} in the queue: exactly one floor of the tree. Serve just ${n > 1 ? "these" : "this one"} before looking at anything new.`, [`Level ${lv.length}: ${n} node${n > 1 ? "s" : ""}`, "front"], "level", undefined, lv.length === 2 ? { q: "Why count them before serving?", options: ["To know where this level ends", "To save memory"], answer: 0, why: "Children join the back of the queue while we work. The count keeps the two floors apart." } : undefined));
      for (let i = 0; i < n; i++) { const k = q[0]; q = [...q.slice(1), ...t[k].kids]; done.add(k); lv[lv.length - 1].push(String(t[k].v)); out.push(f(`Serve ${t[k].v}. ${t[k].kids.length ? `Its children ${t[k].kids.map((x) => t[x].v).join(" and ")} join the back of the queue.` : "It has no children."}`, [`Serve ${t[k].v}`, "cur"], ["pop", "kids"], k)); }
    }
    out.push(f("The queue is empty: the whole tree has been read floor by floor.", [`${lv.length} levels`, "hit"], "level"));
    return out;
  },
};

const treeBuild: Algo = {
  title: "Rebuild a tree from two lists",
  about: "The first list (parents first) says who is the root. The second list (left to right) says who belongs on its left and who on its right.",
  key: [["cur", "root of this part"], ["done", "left side"], ["front", "right side"]],
  code: `
def build(part):          # part of the middle list
    if part is empty: return None
    root = next name in pre           #@root
    split part at root into L and R   #@split
    root.left = build(L)
    root.right = build(R)
    return root`,
  steps() {
    const pre = [..."DBACFEG"], ino = [..."ABCDEFG"], P: Record<string, [number, number]> = { D: [300, 30], B: [170, 110], F: [430, 110], A: [100, 190], C: [240, 190], E: [360, 190], G: [500, 190] }, out: Step[] = [], nodes: string[] = [], edges: GEdge[] = []; let pi = 0;
    const f = (note: string, tag: Step["tag"], at: string | undefined, l = 0, r = 6, root?: string, ask?: Step["ask"]): Step => { const m = root ? ino.indexOf(root) : -1; return { note, tag, at, ask, rows: [{ label: "parents first", cells: pre, hi: { ...span(0, pi - (root ? 2 : 1), "dim"), ...(root ? { [pi - 1]: "cur" as const } : {}) } }, { label: "left to right", cells: ino, range: [l, r], hi: { ...span(0, l - 1, "dim"), ...span(r + 1, 6, "dim"), ...(root ? { ...span(l, m - 1, "done"), ...span(m + 1, r, "front"), [m]: "cur" as const } : {}) } }],
      graph: { nodes: nodes.map((n) => ({ id: n, x: P[n][0], y: P[n][1], label: n, s: n === root ? "cur" : undefined })), edges: [...edges] } }; };
    out.push(f("Two lists of the same tree. Neither is enough alone, but together they fix every node.", undefined, undefined));
    const go = (l: number, r: number, par?: string) => {
      if (l > r) return;
      const x = pre[pi++], m = ino.indexOf(x); nodes.push(x); if (par) edges.push({ a: par, b: x });
      const names = (a: number, b: number) => (a > b ? "nobody" : ino.slice(a, b + 1).join(", "));
      out.push(f(l === r ? `Only ${x} is left in this part: a node without children.` : `The next name in the first list is ${x}: the root of this part. In the second list, left of ${x}: ${names(l, m - 1)}. Right of it: ${names(m + 1, r)}.`, [`${x} is the root`, "cur"], l === r ? "root" : "split", l, r, x, x === "D" ? { q: "Who comes next as a root?", options: ["B, the next in the first list", "A, the first in the second list"], answer: 0, why: "The first list always names the root of the left part next." } : undefined));
      go(l, m - 1, x); go(m + 1, r, x);
    };
    go(0, 6);
    out.push(f("The tree is back. If you look names up in a table instead of searching the second list, each node costs one step.", ["Rebuilt", "hit"], undefined));
    return out;
  },
};

const bstOps: Algo = {
  title: "Search tree: smaller left, bigger right",
  about: "At every node one comparison tells you which side to take. Searching, adding and removing all follow a single path down.",
  key: [["cur", "comparing"], ["done", "path taken"], ["hit", "result"], ["bad", "removed"]],
  code: `
while node:
    if x == node.val: return node   #@eq
    if x < node.val: node = node.left   #@l
    else: node = node.right         #@r
# not there: this is where x belongs   #@add`,
  steps() {
    const t = tree([["8", 300, 30, 8], ["3", 170, 110, 3, "8"], ["12", 430, 110, 12, "8"], ["1", 90, 190, 1, "3"], ["6", 240, 190, 6, "3"], ["10", 350, 190, 10, "12"], ["14", 510, 190, 14, "12"]]), out: Step[] = [];
    const f = (note: string, tag: Step["tag"], at: string | undefined, st: Record<string, S> = {}, ask?: Step["ask"]): Step => ({ note, tag, at, ask, graph: draw(t, st) });
    const find = (x: number, what: string, askAt?: string) => {
      let k: string | undefined = "8", from = ""; const seen: Record<string, S> = {};
      while (k) {
        const n: T = t[k], v = Number(n.v);
        if (v === x) { out.push(f(`${x} equals ${v}: found.`, ["Found", "hit"], "eq", { ...seen, [k]: "hit" })); return k; }
        out.push(f(`${what} ${x}. ${x} is ${x < v ? "smaller" : "bigger"} than ${v}, so go ${x < v ? "left" : "right"}.`, [`${x} ${x < v ? "<" : ">"} ${v}`, "cur"], x < v ? "l" : "r", { ...seen, [k]: "cur" }, askAt === k ? { q: `${x} is not in the tree yet. Where will it go?`, options: ["Under 6, on the right", "Under 8, in the middle"], answer: 0, why: "Follow the comparisons until you fall out of the tree. That free place is where it belongs." } : undefined));
        seen[k] = "done"; from = k; k = n.kids.find((q) => (x < v ? Number(q) < v : Number(q) > v));
      }
      return from;
    };
    out.push(f("Everything on the left of a node is smaller, everything on the right is bigger. That holds for every node.", undefined, undefined));
    find(10, "Search for");
    const p = find(7, "Add", "8")!; t["7"] = { id: "7", x: 300, y: 270, v: 7, kids: [] }; t[p].kids.push("7");
    out.push(f("6 has no right child, so 7 goes there. New nodes always arrive at the bottom.", ["7 added", "hit"], "add", { "7": "hit" }));
    out.push(f("Now remove 3. It has two children, so simply cutting it out would leave a hole.", ["Remove 3", "bad"], undefined, { "3": "bad" }, { q: "Which number can take 3's place?", options: ["The next bigger one: 6", "The root: 8", "Any of them"], answer: 0, why: "It must be bigger than everything on the left and smaller than everything on the right. The smallest number of the right side fits." }));
    t["3"].v = 6; delete t["6"]; t["3"].kids = ["1", "7"]; t["7"].x = 240; t["7"].y = 190;
    out.push(f("6, the smallest number on 3's right side, moves up. Its own child 7 moves up one place. The order still holds everywhere.", ["6 takes its place", "hit"], undefined, { "3": "hit" }));
    out.push(f("Every operation walks one path from top to bottom. In a bushy tree that is short; in a tree that has become a chain it is as slow as a list.", ["Cost = height", "hit"], undefined));
    return out;
  },
};

const bstSorted: Algo = {
  title: "Left, me, right: numbers come out sorted",
  about: "Walk a search tree in that order and the numbers appear from small to large. Stop at the 4th and you have the 4th smallest. A number that is smaller than the one before means the tree is broken.",
  key: [["cur", "written now"], ["front", "waiting on the stack"], ["done", "written"]],
  code: `
while node or stack:
    while node:               #@left
        stack.append(node); node = node.left
    node = stack.pop()        #@pop
    count += 1
    if count == 4: return node  #@kth
    node = node.right         #@right`,
  steps() {
    const t = tree([["8", 300, 30, 8], ["3", 170, 110, 3, "8"], ["12", 430, 110, 12, "8"], ["1", 90, 190, 1, "3"], ["6", 240, 190, 6, "3"], ["10", 350, 190, 10, "12"], ["14", 510, 190, 14, "12"]]), out: Step[] = [], st: string[] = [], res: string[] = [];
    const f = (note: string, tag: Step["tag"], at: string | string[], cur?: string, last: S = "cur", ask?: Step["ask"]): Step => ({ note, tag, at, ask, graph: draw(t, Object.fromEntries(Object.keys(t).map((k) => [k, k === cur ? last : st.includes(k) ? "front" : res.includes(k) ? "done" : undefined]))), hold: [{ kind: "stack", name: "stack", hint: "come back to these", items: st.map((v) => ({ v, s: "front" as const })) }, { kind: "bag", name: "written", items: res.map((v) => ({ v, s: "done" as const })) }] });
    let node: string | undefined = "8";
    out.push(f("The smallest number is as far left as you can go.", undefined, "left", "8"));
    for (;;) {
      if (node) { const way: string[] = []; while (node) { st.push(node); way.push(node); node = t[node].kids.find((q) => Number(q) < Number(way[way.length - 1])); } out.push(f(`Go left as far as possible: ${way.join(", ")}. Remember ${way.length > 1 ? "them" : "it"} on the stack, because we must come back.`, ["All the way left", "front"], "left")); }
      const k: string = st.pop()!; res.push(k);
      if (res.length === 4) { out.push(f(`${k} is the 4th number: that is the answer. We never looked at 10, 12 and 14.`, [`4th smallest: ${k}`, "hit"], "kth", k, "hit")); break; }
      out.push(f(`Take ${k} off the stack and write it down. Everything smaller is already written.`, [`Write ${k}`, "cur"], ["pop", "right"], k, "cur", k === "1" ? { q: "What comes next?", options: ["3", "6", "8"], answer: 0, why: "1 has no right side, so we go back to the last one we remembered." } : undefined));
      node = t[k].kids.find((q) => Number(q) > Number(k));
    }
    return out;
  },
};

const binaryLifting: Algo = {
  title: "Lowest common ancestor by jumping",
  about: "Every node knows who stands 1, 2 and 4 levels above it. First bring both nodes to the same level, then jump both up as far as possible without landing on the same node.",
  key: [["cur", "u"], ["front", "v"], ["hit", "answer"]],
  code: `
lift u to the level of v       #@lift
for jump in (4, 2, 1):
    if up[u][jump] != up[v][jump]:  #@jump
        u, v = up[u][jump], up[v][jump]
return parent(u)               #@end`,
  steps() {
    const par: Record<string, string | null> = { "1": null, "2": "1", "3": "1", "4": "2", "5": "2", "6": "3", "7": "4", "8": "4", "9": "7", "10": "5", "11": "9" };
    const pos: Record<string, [number, number]> = { "1": [320, 30], "2": [190, 92], "3": [450, 92], "4": [120, 154], "5": [260, 154], "6": [450, 154], "7": [70, 216], "8": [170, 216], "9": [70, 278], "10": [260, 216], "11": [70, 340] };
    const depth = (v: string): number => (par[v] ? 1 + depth(par[v]!) : 0), anc = (v: string, j: number): string | null => { let x: string | null = v; for (let i = 0; i < j && x; i++) x = par[x]; return x; };
    const out: Step[] = []; let u = "11", v = "10";
    const f = (note: string, tag: Step["tag"], at: string | undefined, m: Record<string, [S, string?]>, ask?: Step["ask"]): Step => ({ note, tag, at, ask, graph: { nodes: Object.entries(pos).map(([id, [x, y]]): GNode => ({ id, x, y, label: id, s: m[id]?.[0], sub: m[id]?.[1] })), edges: Object.entries(par).filter(([, p]) => p).map(([a, p]) => ({ a: p!, b: a })) }, rows: [{ label: "levels up", cells: ["1", "2", "4"] }, { label: `from ${u}`, cells: [1, 2, 4].map((j) => anc(u, j) ?? "–") }, { label: `from ${v}`, cells: [1, 2, 4].map((j) => anc(v, j) ?? "–") }] });
    const uv = (): Record<string, [S, string?]> => ({ [u]: ["cur", "u"], [v]: ["front", "v"] });
    out.push(f("Which node is above both 11 and 10, as low as possible? The table was prepared once for every node.", undefined, undefined, uv()));
    const d = depth(u) - depth(v);
    out.push(f(`11 is on level ${depth(u)} and 10 on level ${depth(v)}. Two nodes on different levels cannot be compared, so lift 11 first.`, [`${d} levels apart`, "front"], "lift", uv(), { q: `How do we go up ${d} levels?`, options: [`One jump of ${d}`, `${d} single steps`, "A jump of 4 and back"], answer: 0, why: "Any distance can be put together from jumps of 1, 2, 4, 8 and so on, so it never takes many." }));
    for (const j of [4, 2, 1]) if (d & j) { u = anc(u, j)!; out.push(f(`Jump ${j} levels up: u is now ${u}. Both are on the same level.`, [`u jumps to ${u}`, "cur"], "lift", uv())); }
    for (const j of [4, 2, 1]) {
      const a = anc(u, j), b = anc(v, j);
      if (a && b && a !== b) { u = a; v = b; out.push(f(`${j} up, they stand on different nodes (${a} and ${b}), so the common one is higher still. Jump.`, ["Still apart: jump", "cur"], "jump", uv())); }
      else out.push(f(a ? `${j} up, both would stand on ${a}. That is a common ancestor, but perhaps not the lowest. Don't jump.` : `${j} up is above the top of the tree. Don't jump.`, [a ? "Would meet: don't jump" : "Too far", "bad"], "jump", uv()));
    }
    const l = u === v ? u : par[u]!;
    out.push(f(`u and v now stand directly below the answer: ${l}. A few jumps, even in a very deep tree.`, [`Answer: ${l}`, "hit"], "end", { ...uv(), [l]: ["hit"] }));
    return out;
  },
};

type AN = { k: number; l?: AN; r?: AN; h: number };
const avl: Algo = {
  title: "A search tree that keeps itself flat",
  about: "After adding a number, check the way back up. If one side of a node has become 2 levels taller than the other, turn that part. The order of the numbers stays the same.",
  key: [["cur", "just added"], ["bad", "leaning too far"], ["done", "turned"]],
  code: `
add x at the bottom           #@add
for node on the way back up:
    if heights differ by 2:   #@bad
        if the inner side is heavy:
            turn the child first  #@double
        turn node             #@turn`,
  steps() {
    const h = (n?: AN) => n?.h ?? 0, fix = (n: AN) => { n.h = 1 + Math.max(h(n.l), h(n.r)); return n; };
    const rotR = (y: AN) => { const x = y.l!; y.l = x.r; x.r = y; fix(y); return fix(x); }, rotL = (x: AN) => { const y = x.r!; x.r = y.l; y.l = x; fix(x); return fix(y); };
    const out: Step[] = []; let root: AN | undefined;
    const lay = (n: AN | undefined, d: number, lo: number, hx: number, ns: GNode[], es: GEdge[], st: Record<number, S>, p?: number) => { if (!n) return; const x = (lo + hx) / 2; ns.push({ id: String(n.k), x, y: 30 + d * 72, label: String(n.k), s: st[n.k], sub: `height ${n.h}` }); if (p !== undefined) es.push({ a: String(p), b: String(n.k) }); lay(n.l, d + 1, lo, x, ns, es, st, n.k); lay(n.r, d + 1, x, hx, ns, es, st, n.k); };
    const f = (note: string, tag: Step["tag"], at: string | string[], st: Record<number, S> = {}, ask?: Step["ask"]): Step => { const nodes: GNode[] = [], edges: GEdge[] = []; lay(root, 0, 0, 620, nodes, edges, st); return { note, tag, at, ask, graph: { nodes, edges } }; };
    const put = (n: AN | undefined, k: number): AN => { if (!n) return { k, h: 1 }; if (k < n.k) n.l = put(n.l, k); else n.r = put(n.r, k); return fix(n); };
    /** Turns the lowest node that leans too far; says what it did. */
    const mend = (n: AN): [AN, string | null, number] => {
      if (n.l) { const [x, w, b] = mend(n.l); n.l = x; if (w) return [fix(n), w, b]; } if (n.r) { const [x, w, b] = mend(n.r); n.r = x; if (w) return [fix(n), w, b]; }
      const b = h(n.l) - h(n.r);
      if (b > 1) { if (h(n.l!.r) > h(n.l!.l)) { const c = n.l!.k; n.l = rotL(n.l!); return [rotR(n), `double:${c}`, n.k]; } return [rotR(n), "single", n.k]; }
      if (b < -1) { if (h(n.r!.l) > h(n.r!.r)) { const c = n.r!.k; n.r = rotR(n.r!); return [rotL(n), `double:${c}`, n.k]; } return [rotL(n), "single", n.k]; }
      return [fix(n), null, 0];
    };
    const lean = (n?: AN): number | null => (!n ? null : lean(n.l) ?? lean(n.r) ?? (Math.abs(h(n.l) - h(n.r)) > 1 ? n.k : null));
    for (const k of [10, 20, 30, 25, 28, 5, 4]) {
      root = put(root, k); const bad = lean(root);
      if (bad === null) { out.push(f(`Add ${k}. No node leans by more than one level.`, [`Add ${k}: fine`, "cur"], "add", { [k]: "cur" })); continue; }
      out.push(f(`Add ${k}. Now ${bad} leans: one side is 2 levels taller than the other.`, [`${bad} leans too far`, "bad"], "bad", { [k]: "cur", [bad]: "bad" }, k === 30 ? { q: "Which number should be on top of 10, 20 and 30?", options: ["10", "20", "30"], answer: 1, why: "The middle one: then one goes left and one goes right." } : undefined));
      const [r, w] = mend(root); root = r; const dbl = w!.startsWith("double");
      out.push(f(dbl ? `The weight is on the inner side, so one turn would only move the problem. Turn ${w!.slice(7)} first, then ${bad}. ${k} ends up on top of this part.` : `Turn ${bad}: its child moves up and ${bad} moves down beside it.`, [dbl ? "Two turns" : "One turn", "done"], dbl ? ["double", "turn"] : "turn", { [bad]: "done", ...(dbl ? { [Number(w!.slice(7))]: "done" as const } : {}) }));
    }
    out.push(f("7 numbers on 3 levels. A plain search tree could have become a long chain here.", ["Flat", "hit"], "turn"));
    return out;
  },
};

const trieViz: Algo = {
  title: "A trie: words that share their beginnings",
  about: "Each step down is one letter. Words that start the same share the same path, so looking up a word takes one step per letter, however many words there are.",
  key: [["cur", "path of this word"], ["done", "a word ends here"], ["hit", "new letter"]],
  code: `
node = root
for c in word:
    if c not in node.kids:      #@new
        node.kids[c] = Node()
    node = node.kids[c]         #@walk
node.is_word = True             #@end`,
  steps() {
    type N = { id: string; ch: string; kids: Map<string, N>; end: boolean; d: number }; let ids = 0;
    const root: N = { id: "r", ch: "", kids: new Map(), end: false, d: 0 }, out: Step[] = [], fresh = new Set<string>();
    const all = () => { const l: N[] = []; const w = (n: N) => { l.push(n); [...n.kids.values()].forEach(w); }; w(root); return l; };
    const f = (note: string, tag: Step["tag"], at: string | string[] | undefined, path: string[] = [], ask?: Step["ask"]): Step => {
      const xs = new Map<string, number>(); let leaf = 0; const place = (n: N): number => { const k = [...n.kids.values()], x = k.length ? k.map(place).reduce((a, b) => a + b, 0) / k.length : 40 + 105 * leaf++; xs.set(n.id, x); return x; }; place(root);
      return { note, tag, at, ask, graph: { nodes: all().map((n): GNode => ({ id: n.id, x: xs.get(n.id)!, y: 30 + n.d * 70, label: n.d ? n.ch : "start", s: fresh.has(n.id) ? "hit" : path.includes(n.id) ? "cur" : n.end ? "done" : undefined, sub: n.end ? "word" : undefined })), edges: all().flatMap((n) => [...n.kids.values()].map((c): GEdge => ({ a: n.id, b: c.id, s: path.includes(c.id) ? "cur" : undefined }))) } };
    };
    out.push(f("An empty trie has only a starting point.", undefined, undefined));
    for (const w of ["car", "cat", "cart", "dog", "do"]) {
      let n = root, made = 0; const path = ["r"]; fresh.clear();
      if (w === "do") out.push(f("Next word: do.", undefined, undefined, [], { q: "How many new letters does \"do\" need, after \"dog\"?", options: ["0", "1", "2"], answer: 0, why: "d and o are already there. We only mark that a word ends at o." }));
      for (const c of w) { if (!n.kids.has(c)) { const x: N = { id: `n${ids++}`, ch: c, kids: new Map(), end: false, d: n.d + 1 }; n.kids.set(c, x); fresh.add(x.id); made++; } n = n.kids.get(c)!; path.push(n.id); }
      n.end = true;
      out.push(f(made === w.length ? `Add "${w}". No word starts like this yet, so every letter is new.` : made ? `Add "${w}". "${w.slice(0, w.length - made)}" is already there; only "${w.slice(-made)}" is new.` : `Add "${w}". All letters are there. Just mark that a word ends here.`, [`${w}: ${made} new letter${made === 1 ? "" : "s"}`, "hit"], made ? ["new", "walk", "end"] : ["walk", "end"], path));
    }
    fresh.clear();
    const ca = ["r", ...[..."ca"].map((_, i, s) => { let n = root; for (let k = 0; k <= i; k++) n = n.kids.get(s[k])!; return n.id; })];
    out.push(f("Is \"ca\" a word? The path exists, but no word ends there: no. Does any word start with \"ca\"? Yes: the path exists.", ["Path, but no word", "front"], "walk", ca));
    return out;
  },
};

// ───────────── heaps ─────────────
const slot = (i: number): [number, number] => { const d = Math.floor(Math.log2(i + 1)), k = i + 1 - (1 << d); return [((k + 0.5) / (1 << d)) * 560 + 20, 30 + d * 76]; };
const heapGraph = (h: number[], st: Record<number, S | undefined> = {}) => ({ nodes: h.map((v, i): GNode => ({ id: String(i), x: slot(i)[0], y: slot(i)[1], label: String(v), s: st[i] })), edges: h.slice(1).map((_, i): GEdge => ({ a: String(i >> 1), b: String(i + 1) })) });

const heapOps: Algo = {
  title: "A heap: the smallest is always on top",
  about: "One rule: a parent is never bigger than its children. The tree is only a way of looking at it; in memory it is a plain list. The children of position i are at 2i + 1 and 2i + 2.",
  key: [["cur", "moving"], ["bad", "breaks the rule"], ["hit", "on top"]],
  code: `
def push(x):
    a.append(x)                  #@add
    while x < its parent:        #@up
        swap x with its parent
def pop():
    top = a[0]; a[0] = a.pop()   #@take
    while a child is smaller:    #@down
        swap with the smaller child`,
  steps() {
    const h = [2, 5, 3, 9, 6, 8], out: Step[] = [];
    const f = (note: string, tag: Step["tag"], at: string | undefined, st: Record<number, S | undefined> = {}, ask?: Step["ask"]): Step => ({ note, tag, at, ask, graph: heapGraph(h, st), rows: [{ label: "in memory", cells: Array.from({ length: 7 }, (_, i) => h[i] ?? ""), hi: hi([...Object.entries(st).map(([i, s]) => [+i, s] as [number, S]), ...Array.from({ length: 7 - h.length }, (_, k) => [h.length + k, "dim"] as [number, S])]), idx: true }] });
    out.push(f("The smallest number, 2, is on top. The rest is only roughly ordered: that is why a heap is cheaper to keep than a sorted list.", undefined, undefined, { 0: "hit" }));
    h.push(1); let i = 6;
    out.push(f("Add 1. It goes into the next free place at the end.", ["Add at the end", "cur"], "add", { 6: "cur" }));
    while (i > 0) { const p = (i - 1) >> 1; if (h[p] <= h[i]) break; out.push(f(`${h[i]} is smaller than its parent ${h[p]}: the rule is broken.`, [`${h[i]} < ${h[p]}`, "bad"], "up", { [i]: "cur", [p]: "bad" })); [h[i], h[p]] = [h[p], h[i]]; i = p; out.push(f(`Swap them. ${h[i]} climbs one level.`, ["Climb", "cur"], "up", { [i]: "cur" })); }
    out.push(f("1 is on top. It climbed 2 levels: never more than the height of the tree.", ["New smallest", "hit"], "up", { 0: "hit" }, { q: "Now we take the 1 away. Who fills the hole first?", options: ["The last one in the list", "The smaller child"], answer: 0, why: "Moving the last one keeps the list without gaps. Then it sinks to where it belongs." }));
    const last = h.pop()!; h[0] = last; i = 0;
    out.push(f(`Take 1 away and put the last number, ${last}, on top.`, ["Last one to the top", "front"], "take", { 0: "cur" }));
    for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < h.length && h[l] < h[m]) m = l; if (r < h.length && h[r] < h[m]) m = r; if (m === i) break; out.push(f(`${h[i]} is bigger than ${h[m]}, the smaller of its children.`, [`${h[i]} > ${h[m]}`, "bad"], "down", { [i]: "cur", [m]: "bad" })); [h[i], h[m]] = [h[m], h[i]]; i = m; out.push(f(`Swap. ${h[i]} sinks one level. We take the smaller child so that the new parent fits above both.`, ["Sink", "cur"], "down", { [i]: "cur" })); }
    out.push(f("The rule holds again. Adding and taking both follow one path, so they cost about log n steps.", ["Smallest on top", "hit"], "down", { 0: "hit" }));
    return out;
  },
};

const topK: Algo = {
  title: "The 3 largest of a stream",
  about: "Keep only 3 numbers, with the smallest of them at the door. A new number must beat the one at the door to get in.",
  key: [["cur", "new number"], ["front", "at the door"], ["hit", "gets in"], ["bad", "stays out"]],
  code: `
for x in stream:
    if len(heap) < 3:
        heappush(heap, x)        #@push
    elif x > heap[0]:
        heapreplace(heap, x)     #@swap
    # else: ignore x             #@skip
return heap[0]                   #@end`,
  steps() {
    const a = [5, 2, 9, 1, 7, 6, 8], out: Step[] = [], h: number[] = [];
    const sift = () => { h.sort((x, y) => x - y); };
    const f = (note: string, tag: Step["tag"], at: string, i: number, s: S = "cur", ask?: Step["ask"]): Step => ({ note, tag, at, ask, rows: [{ label: "stream", cells: a, hi: { ...span(0, i - 1, "dim"), ...(i < a.length ? { [i]: s } : {}) } }], graph: heapGraph([...h], h.length === 3 ? { 0: "front" } : {}) });
    a.forEach((x, i) => {
      if (h.length < 3) { h.push(x); sift(); out.push(f(`There is still room, so ${x} gets in.`, [`${x} gets in`, "hit"], "push", i, "hit")); }
      else if (x > h[0]) { const old = h[0]; out.push(f(`${x} arrives. At the door stands ${old}, the smallest of our three.`, [`${x} against ${old}`, "cur"], "swap", i, "cur", i === 4 ? { q: "What happens?", options: ["7 replaces 2", "7 replaces 9", "Nothing"], answer: 0, why: "7 beats the smallest of the three, so the smallest has to go." } : undefined)); h[0] = x; sift(); out.push(f(`${x} is bigger, so ${old} leaves and ${x} gets in. Now ${h[0]} stands at the door.`, [`${old} out, ${x} in`, "hit"], "swap", i, "hit")); }
      else out.push(f(`${x} is not bigger than ${h[0]} at the door. Three bigger numbers are already inside, so ${x} can never be in the top 3.`, [`${x} stays out`, "bad"], "skip", i, "bad"));
    });
    out.push(f(`The three largest are ${[...h].sort((p, q) => q - p).join(", ")}, and the one at the door, ${h[0]}, is the 3rd largest. Only 3 numbers of memory, however long the stream.`, [`3rd largest: ${h[0]}`, "hit"], "end", a.length));
    return out;
  },
};

const twoHeaps: Algo = {
  title: "The median of a stream",
  about: "Split the numbers into a lower half and an upper half. The median is always at the border: the biggest of the lower half or the smallest of the upper half.",
  key: [["cur", "new number"], ["done", "lower half"], ["front", "upper half"], ["hit", "at the border"]],
  code: `
def add(x):
    put x into its half              #@add
    if the halves differ by 2:       #@move
        move one number across the border
def median():
    if sizes are equal:              #@mid
        return average of both border numbers
    return border number of the bigger half`,
  steps() {
    const lo: number[] = [], up: number[] = [], out: Step[] = [];
    const f = (note: string, tag: Step["tag"], at: string | string[], x?: number, ask?: Step["ask"]): Step => { const L = [...lo].sort((a, b) => a - b), U = [...up].sort((a, b) => a - b), eq = L.length === U.length; return { note, tag, at, ask, hold: [{ kind: "bag", name: "lower half", hint: "biggest at the border", items: L.map((v, i) => ({ v, s: v === x ? "cur" as const : i === L.length - 1 && (eq || L.length > U.length) ? "hit" as const : "done" as const })) }, { kind: "bag", name: "upper half", hint: "smallest at the border", items: U.map((v, i) => ({ v, s: v === x ? "cur" as const : i === 0 && (eq || U.length > L.length) ? "hit" as const : "front" as const })) }], rows: [{ label: "in order", cells: [...L, ...U].length ? [...L, ...U] : ["–"], hi: { ...span(0, L.length - 1, "done"), ...span(L.length, L.length + U.length - 1, "front") } }] }; };
    const med = () => { const a = Math.max(...lo), b = Math.min(...up); return lo.length === up.length ? (a + b) / 2 : lo.length > up.length ? a : b; };
    [5, 15, 1, 3, 8, 7].forEach((x, i) => {
      const toLow = !lo.length || x <= Math.max(...lo); (toLow ? lo : up).push(x);
      const over = Math.abs(lo.length - up.length) > 1;
      out.push(f(`${x} arrives. It is ${!i ? "the first number" : toLow ? `not bigger than ${Math.max(...lo.filter((v) => v !== x), -Infinity) === -Infinity ? x : Math.max(...lo.filter((v) => v !== x))}, the top of the lower half` : "bigger than everything in the lower half"}, so it goes into the ${toLow ? "lower" : "upper"} half.${over ? " Now one half has 2 more than the other." : ""}`, [`${x} goes ${toLow ? "low" : "high"}`, "cur"], "add", x, over && i === 3 ? { q: "Which number should change sides?", options: ["The smallest one, 1", "The one at the border"], answer: 1, why: "Only the number at the border can move without mixing up the halves." } : undefined));
      if (over) { const m = lo.length > up.length ? Math.max(...lo) : Math.min(...up); if (lo.length > up.length) { lo.splice(lo.indexOf(m), 1); up.push(m); } else { up.splice(up.indexOf(m), 1); lo.push(m); } out.push(f(`Move ${m}, the number at the border, to the other half. The sizes match again.`, [`${m} changes sides`, "front"], "move")); }
      out.push(f(lo.length === up.length ? `Both halves are equal, so the median is halfway between ${Math.max(...lo)} and ${Math.min(...up)}: ${med()}.` : `The ${lo.length > up.length ? "lower" : "upper"} half has one more, so its border number is the median: ${med()}.`, [`Median: ${med()}`, "hit"], "mid"));
    });
    out.push(f("Each half is a heap: it only has to know its number at the border. So each new number costs about log n steps, and the median is ready at once.", ["Two heaps", "hit"], "mid"));
    return out;
  },
};

const rooms: Algo = {
  title: "How many meeting rooms?",
  about: "Take the meetings in order of their start. Keep the end times of the running ones; the earliest end is the room that frees up first.",
  key: [["cur", "starts now"], ["front", "still running"], ["done", "over"]],
  code: `
meetings.sort()                 # by start
for start, end in meetings:
    if ends and ends[0] <= start:  #@free
        heappop(ends)           # reuse that room
    heappush(ends, end)         #@take
rooms = the largest size of ends   #@end`,
  steps() {
    const m: [number, number][] = [[0, 6], [1, 3], [2, 8], [4, 7], [6, 10], [8, 11]], out: Step[] = [], lanes: [number, number, number][][] = []; let ends: [number, number][] = [], most = 0;
    const f = (note: string, tag: Step["tag"], at: string | string[], i: number, ask?: Step["ask"]): Step => ({ note, tag, at, ask, spans: { min: 0, max: 12, lanes: Array.from({ length: 3 }, (_, k) => ({ label: `room ${k + 1}`, items: (lanes[k] ?? []).map(([a, b, n]) => ({ a, b, label: `${a}–${b}`, s: n === i ? "cur" as const : i < m.length && b > m[i][0] ? "front" as const : "done" as const })) })), at: i < m.length && i >= 0 ? { x: m[i][0], label: `${m[i][0]} o'clock` } : undefined }, hold: [{ kind: "bag", name: "end times", hint: "earliest first", items: ends.map(([e]) => ({ v: e, s: "front" as const })) }], vars: { "rooms needed": most } });
    m.forEach(([a, b], i) => {
      const free = ends.length && ends[0][0] <= a; const room = free ? ends[0][1] : lanes.length;
      const was = ends[0]?.[0];
      if (i === 3) out.push(f(`At ${a} o'clock the next meeting starts. The earliest end time is ${was}.`, undefined, "free", i, { q: "Do we need another room?", options: ["Yes", "No, a room is free"], answer: 1, why: `The meeting that ended at ${was} left its room.` }));
      if (free) ends = ends.slice(1); if (!lanes[room]) lanes[room] = []; lanes[room].push([a, b, i]); ends = [...ends, [b, room] as [number, number]].sort((x, y) => x[0] - y[0]); most = Math.max(most, ends.length);
      out.push(f(free ? `The meeting that ended at ${was} is over, so ${a}–${b} takes room ${room + 1}.` : i ? `The earliest running meeting ends at ${was}, after ${a}. Nobody is out yet, so ${a}–${b} needs a new room.` : `The first meeting, ${a}–${b}, takes room 1.`, free ? [`Room ${room + 1} is free`, "done"] : ["New room", "bad"], free ? ["free", "take"] : "take", i));
    });
    out.push(f(`At the busiest moment ${most} meetings ran at once, so ${most} rooms are enough.`, [`${most} rooms`, "hit"], "end", m.length));
    return out;
  },
};

export const SEARCH_TREE_ALGOS: Record<string, Algo> = { "lower-bound": lowerBound, "binary-search": answerSearch, "rotated-search": rotated, staircase, "tree-orders": treeOrders, "tree-dfs": treeDfs, "tree-bfs": treeBfs, "tree-build": treeBuild, "bst-ops": bstOps, "bst-sorted": bstSorted, "binary-lifting": binaryLifting, "avl-rotation": avl, trie: trieViz, "heap-ops": heapOps, heap: topK, "two-heaps": twoHeaps, "meeting-rooms": rooms };
