/** Graphs. Every step comes from running the real algorithm on the example. */
import { hi, span, type Algo, type GEdge, type GNode, type S, type Step } from "../types.ts";

type P = Record<string, [number, number]>;
const nodesOf = (pos: P, st: Record<string, S | undefined> = {}, sub: Record<string, string | undefined> = {}, label: (id: string) => string = (x) => x): GNode[] => Object.entries(pos).map(([id, [x, y]]) => ({ id, x, y, label: label(id), s: st[id], sub: sub[id] }));
const key = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);
const and = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

const store: Algo = {
  title: "One graph, two ways to write it down",
  about: "A list of neighbours stores only the links that exist. A grid (matrix) has one box for every possible pair, linked or not.",
  key: [["cur", "node we ask about"], ["hit", "its links"]],
  code: `
# list of neighbours: small when links are few
adj = {"A": ["B", "C"], "B": ["A", "D"], ...}
for nb in adj[x]: ...      #@list
# grid: instant answer to "are x and y linked?"
if grid[x][y] == 1: ...    #@grid`,
  steps() {
    const pos: P = { A: [50, 50], B: [190, 40], C: [70, 170], D: [220, 160], E: [350, 90] }, E: [string, string][] = [["A", "B"], ["A", "C"], ["B", "D"], ["C", "D"], ["D", "E"]], V = Object.keys(pos), nb = (v: string) => V.filter((u) => E.some(([a, b]) => (a === v && b === u) || (b === v && a === u)));
    const f = (note: string, tag: Step["tag"], at: string | undefined, x?: string, ask?: Step["ask"]): Step => ({ note, tag, at, ask, graph: { nodes: nodesOf(pos, x ? { [x]: "cur", ...Object.fromEntries(nb(x).map((n) => [n, "hit"])) } : {}), edges: E.map(([a, b]) => ({ a, b, s: x === a || x === b ? "hit" : undefined })) },
      grid: { rowH: V, colH: V, cells: V.map((a) => V.map((b) => (nb(a).includes(b) ? 1 : 0))), s: V.map((a) => V.map((b) => (a === x ? (nb(a).includes(b) ? "hit" : "cur") : nb(a).includes(b) ? "done" : "dim"))) },
      hold: V.map((v) => ({ kind: "map" as const, name: `${v} →`, items: nb(v).map((n) => ({ v: n, s: v === x ? "hit" as const : undefined })) })) });
    return [f("Five nodes, five links. Below the picture: the grid. Under the text: the lists of neighbours.", undefined, undefined),
      f("Who are D's neighbours? In the list you read exactly 3 names. In the grid you must read D's whole row, 5 boxes, to find the three 1s.", ["Neighbours of D", "cur"], "list", "D", { q: "A social network has a million people with 200 friends each. Which one fits in memory?", options: ["The lists", "The grid"], answer: 0, why: "The lists hold 200 million entries. The grid would need a million times a million boxes, nearly all of them 0." }),
      f("Are A and E linked? In the grid you look at one box: row A, column E holds 0, so no. In the list you have to read through A's neighbours.", ["A and E: not linked", "bad"], "grid", "A"),
      f("Most real graphs have few links per node, so lists are the usual choice. Take the grid when the graph is small or nearly every pair is linked.", ["Usually: lists", "hit"], "list")];
  },
};

const bfsGrid: Algo = {
  title: "Breadth-first search: spreading like a wave",
  about: "Rotten oranges make their neighbours rotten, one step per minute. All rotten ones start at the same time, so the wave starts from several places at once.",
  key: [["cur", "front of the wave"], ["done", "already rotten"], ["dim", "empty box"]],
  code: `
queue = all rotten oranges     #@start
while queue:
    for each cell in this wave:   #@wave
        for each fresh neighbour:
            mark it rotten       #@mark
            queue.append(neighbour)
    minute += 1`,
  steps() {
    const g = ["R..F.", "FF.FF", ".FFF.", "FF.FR"].map((r) => [...r]), out: Step[] = [], d: number[][] = g.map((r) => r.map((c) => (c === "R" ? 0 : -1)));
    let fr: [number, number][] = []; g.forEach((r, i) => r.forEach((c, j) => c === "R" && fr.push([i, j])));
    const f = (note: string, tag: Step["tag"], at: string | string[], w: [number, number][], m: number, ask?: Step["ask"]): Step => ({ note, tag, at, ask, grid: { cells: g.map((r, i) => r.map((c, j) => (c === "." ? "" : d[i][j] >= 0 ? d[i][j] : "🍊"))), s: g.map((r, i) => r.map((c, j) => (c === "." ? "dim" : w.some(([a, b]) => a === i && b === j) ? "cur" : d[i][j] >= 0 ? "done" : undefined))) }, vars: { minute: m, "in the queue": w.length } });
    out.push(f("Two oranges are rotten at minute 0. Both go into the queue. The number in a box is the minute it went rotten.", ["Two starting points", "cur"], "start", fr, 0));
    for (let m = 1; ; m++) {
      const nx: [number, number][] = [];
      for (const [r, c] of fr) for (const [x, y] of [[r, c + 1], [r + 1, c], [r, c - 1], [r - 1, c]]) if (g[x]?.[y] === "F" && d[x][y] < 0) { d[x][y] = m; nx.push([x, y]); }
      if (!nx.length) { const left = g.flat().filter((c, i) => c === "F" && d.flat()[i] < 0).length; out.push(f(left ? "The wave has died out, but some oranges are still fresh: no way leads to them." : `The wave has nowhere left to go. All oranges are rotten after ${m - 1} minutes. Because the wave moves one step at a time, each number is the shortest way there.`, [left ? "Some stay fresh" : `${m - 1} minutes`, "hit"], "wave", [], m - 1)); break; }
      out.push(f(`Minute ${m}: ${nx.length} more ${nx.length > 1 ? "oranges go" : "orange goes"} rotten. Each is marked the moment it joins the queue, so nobody joins twice.`, [`Minute ${m}`, "cur"], ["wave", "mark"], nx, m, m === 2 ? { q: "Could an orange marked with 2 still get a smaller number later?", options: ["Yes", "No"], answer: 1, why: "Everything that can be reached in 1 minute was reached in the wave before." } : undefined));
      fr = nx;
    }
    return out;
  },
};

const dfsEdges: Algo = {
  title: "Depth-first search and how it finds a circle",
  about: "Follow one road as far as it goes, then turn back. If a road leads to a node you are still in the middle of, you have walked in a circle.",
  key: [["cur", "we are here"], ["front", "on the path, not finished"], ["done", "finished"], ["bad", "closes a circle"]],
  code: `
def visit(u):
    state[u] = "on path"           #@in
    for v in next_nodes[u]:
        if state[v] == "new": visit(v)   #@go
        elif state[v] == "on path":      #@back
            found a circle
        # finished: nothing to do        #@skip
    state[u] = "finished"          #@out`,
  steps() {
    const pos: P = { A: [50, 60], B: [220, 40], C: [390, 60], D: [120, 200], E: [290, 200], F: [500, 170] }, E: [string, string][] = [["A", "B"], ["B", "C"], ["C", "E"], ["C", "F"], ["A", "D"], ["D", "E"], ["E", "B"]], out: Step[] = [];
    const st: Record<string, "g" | "b"> = {}, ek: Record<string, S> = {}, path: string[] = []; let asked = false;
    const f = (note: string, tag: Step["tag"], at: string | undefined, cur?: string, ask?: Step["ask"]): Step => ({ note, tag, at, ask, graph: { nodes: nodesOf(pos, Object.fromEntries(Object.keys(pos).map((v) => [v, v === cur ? "cur" : st[v] === "g" ? "front" : st[v] === "b" ? "done" : undefined]))), edges: E.map(([a, b]): GEdge => ({ a, b, dir: true, s: ek[a + b] })) }, hold: [{ kind: "stack", name: "path", hint: "where we came from", items: path.map((v) => ({ v, s: "front" as const })) }] });
    out.push(f("Every arrow is a one-way road. We start at A.", undefined, undefined));
    const go = (u: string) => {
      st[u] = "g"; path.push(u); out.push(f(`Walk to ${u}. It is now on our path.`, [`Into ${u}`, "cur"], "in", u));
      for (const [a, v] of E.filter(([x]) => x === u)) {
        if (!st[v]) { ek[a + v] = "done"; go(v); out.push(f(`Back at ${u}. Is there another road?`, [`Back at ${u}`, "front"], "go", u)); }
        else if (st[v] === "g") { if (!asked) { asked = true; out.push(f(`From ${u} a road leads to ${v}.`, undefined, "back", u, { q: `${v} is still on our path. What does that mean?`, options: ["Nothing, we have been there", "We have found a circle"], answer: 1, why: `We came from ${v} to ${u}, and now a road leads back to ${v}.` })); } ek[a + v] = "bad"; out.push(f(`${v} is still on our path. We walked from ${v} to ${u}, and this road goes back: a circle.`, ["A circle!", "bad"], "back", u)); }
        else { ek[a + v] = "dim"; out.push(f(`${v} is finished already. Everything behind it is known, and it is not on our path: no circle here.`, [`${v} is finished`, "done"], "skip", u)); }
      }
      st[u] = "b"; path.pop(); out.push(f(`No roads left from ${u}: finished.`, [`${u} finished`, "done"], "out", u));
    };
    go("A");
    out.push(f("Every node was entered once and every road looked at once. One red road is enough to know that there is a circle.", ["Circle: B, C, E", "hit"], undefined));
    return out;
  },
};

const bipartite: Algo = {
  title: "Two teams: can the graph be split?",
  about: "Linked nodes must be on different teams. Give the first one a team, its neighbours the other team, and so on. If two linked nodes end up on the same team, it cannot work.",
  key: [["done", "team teal"], ["front", "team amber"], ["cur", "checking"], ["bad", "same team: impossible"]],
  code: `
team[start] = teal; queue = [start]
while queue:
    u = queue.popleft()           #@pop
    for v in neighbours[u]:
        if v has no team:         #@give
            team[v] = the other team
        elif team[v] == team[u]:  #@clash
            return False`,
  steps() {
    const pos: P = { A: [50, 60], B: [200, 40], C: [350, 60], D: [350, 200], E: [200, 220], F: [50, 200] }, E: [string, string][] = [["A", "B"], ["B", "C"], ["C", "D"], ["D", "E"], ["E", "F"], ["F", "A"]], out: Step[] = [];
    for (const extra of [undefined, ["F", "B"] as [string, string]]) {
      const Es = extra ? [...E, extra] : E, t: Record<string, S> = { A: "done" }; let q = ["A"]; const seen = new Set<string>(); let clash: [string, string] | undefined;
      const f = (note: string, tag: Step["tag"], at: string | undefined, cur?: string, ask?: Step["ask"]): Step => ({ note, tag, at, ask, graph: { nodes: nodesOf(pos, clash ? { ...t, [clash[0]]: "bad", [clash[1]]: "bad" } : t, cur ? { [cur]: "now" } : {}), edges: Es.map(([a, b]): GEdge => ({ a, b, s: clash && key(a, b) === key(...clash) ? "bad" : seen.has(key(a, b)) ? "cur" : undefined })) }, hold: [{ kind: "queue", name: "queue", items: q.map((v) => ({ v, s: t[v] })) }] });
      out.push(extra ? f("The same graph with one more link: F to B. Start again.", ["One more link", "front"], undefined) : f("Six nodes in a ring. Put A on the teal team.", ["A is teal", "done"], undefined));
      while (q.length && !clash) {
        const u = q[0]; q = q.slice(1); const got: string[] = [];
        for (const [a, b] of Es.filter((e) => e.includes(u))) { const v = a === u ? b : a; seen.add(key(a, b)); if (!t[v]) { t[v] = t[u] === "done" ? "front" : "done"; q.push(v); got.push(v); } else if (t[v] === t[u]) { clash = [u, v]; break; } }
        if (clash) out.push(f(`${clash[0]} and ${clash[1]} are linked but on the same team. No other choice was possible on the way here, so it cannot be done.`, ["Same team: impossible", "bad"], "clash", u));
        else if (!extra || got.length) out.push(f(got.length ? `${u} is ${t[u] === "done" ? "teal" : "amber"}, so ${and(got)} must be ${t[u] === "done" ? "amber" : "teal"}.` : `All neighbours of ${u} are on the other team. Fine.`, got.length ? [`${and(got)}: ${t[got[0]] === "done" ? "teal" : "amber"}`, t[got[0]]] : [`${u} is fine`, "hit"], got.length ? "give" : "pop", u));
      }
      if (!extra) out.push(f("Every link joins a teal and an amber node: two teams are possible.", ["It works", "hit"], undefined, undefined, { q: "We add a link from B to F. Both are amber. What now?", options: ["Repaint F", "It is impossible"], answer: 1, why: "A, B and F would all be linked to each other. Three nodes cannot share two teams. A ring with an odd number of nodes always breaks it." }));
    }
    return out;
  },
};

const DAG: P = { shirt: [60, 50], socks: [60, 190], trousers: [230, 120], jacket: [430, 50], shoes: [430, 190], out: [590, 120] };
const DE: [string, string][] = [["shirt", "jacket"], ["shirt", "trousers"], ["socks", "shoes"], ["trousers", "shoes"], ["trousers", "jacket"], ["jacket", "out"], ["shoes", "out"]];
const topo: Algo = {
  title: "What can I do next? Putting tasks in order",
  about: "An arrow means \"must come before\". Count the arrows into each task. A task with none can be done now; doing it removes its arrows.",
  key: [["front", "ready"], ["cur", "doing it"], ["done", "done"]],
  code: `
ready = all tasks with 0 arrows in   #@start
while ready:
    task = ready.popleft()           #@take
    order.append(task)
    for nxt in tasks after it:
        waits[nxt] -= 1              #@cut
        if waits[nxt] == 0: ready.append(nxt)`,
  steps() {
    const w: Record<string, number> = Object.fromEntries(Object.keys(DAG).map((v) => [v, 0])), order: string[] = [], cut = new Set<string>(), out: Step[] = []; DE.forEach(([, b]) => w[b]++);
    let q = Object.keys(DAG).filter((v) => !w[v]);
    const f = (note: string, tag: Step["tag"], at: string | string[], cur?: string, ask?: Step["ask"]): Step => ({ note, tag, at, ask, graph: { nodes: nodesOf(DAG, Object.fromEntries(Object.keys(DAG).map((v) => [v, v === cur ? "cur" : order.includes(v) ? "done" : q.includes(v) ? "front" : undefined])), Object.fromEntries(Object.keys(DAG).map((v) => [v, order.includes(v) ? undefined : w[v] ? `waits for ${w[v]}` : "ready"]))), edges: DE.map(([a, b]) => ({ a, b, dir: true, s: cut.has(a + b) ? "dim" : undefined })) }, hold: [{ kind: "queue", name: "ready", items: q.map((v) => ({ v, s: "front" as const })) }, { kind: "bag", name: "order", items: order.map((v) => ({ v, s: "done" as const })) }] });
    out.push(f("Getting dressed. Shirt and socks wait for nothing, so both are ready.", ["2 are ready", "front"], "start"));
    while (q.length) {
      const u = q[0]; q = q.slice(1); order.push(u); const freed: string[] = [];
      DE.forEach(([a, b]) => { if (a === u) { cut.add(a + b); if (!--w[b]) freed.push(b); } }); q = [...q, ...freed];
      out.push(f(`Do "${u}" and remove its arrows.${freed.length ? ` ${and(freed.map((x) => `"${x}"`))} ${freed.length > 1 ? "wait" : "waits"} for nothing any more: ready.` : ""}`, [`Do: ${u}`, "cur"], ["take", "cut"], u, u === "socks" ? { q: "Socks are done. Are the shoes ready now?", options: ["Yes", "No"], answer: 1, why: "They still wait for the trousers." } : undefined));
    }
    out.push(f("All tasks are done, and no arrow points backwards in this order. If some tasks had never become ready, they would be waiting for each other: a circle.", ["A valid order", "hit"], "take"));
    return out;
  },
};

const dfsTopo: Algo = {
  title: "The same order, found from the back",
  about: "Walk into a task and first finish everything that must come after it. The task that finishes first belongs at the end. So write tasks down when they finish, from right to left.",
  key: [["cur", "we are here"], ["front", "started, not finished"], ["done", "written down"]],
  code: `
def visit(task):
    for nxt in tasks after it:
        if nxt is new: visit(nxt)   #@go
    order.insert(0, task)           #@write
for task in tasks:
    if task is new: visit(task)     #@start`,
  steps() {
    const st: Record<string, "g" | "b"> = {}, ord: string[] = [], out: Step[] = [];
    const f = (note: string, tag: Step["tag"], at: string, cur?: string, ask?: Step["ask"]): Step => ({ note, tag, at, ask, graph: { nodes: nodesOf(DAG, Object.fromEntries(Object.keys(DAG).map((v) => [v, v === cur ? "cur" : st[v] === "g" ? "front" : st[v] === "b" ? "done" : undefined]))), edges: DE.map(([a, b]) => ({ a, b, dir: true, s: st[a] === "b" ? "dim" : undefined })) }, rows: [{ label: "order", cells: Array.from({ length: 6 }, (_, i) => ord[i - (6 - ord.length)] ?? ""), hi: { ...span(0, 5 - ord.length, "dim"), ...(at === "write" && ord.length ? { [6 - ord.length]: "hit" as const } : {}) } }] });
    out.push(f("Six places, filled from the right.", undefined, "start"));
    const go = (u: string) => {
      st[u] = "g"; const nx = DE.filter(([a]) => a === u).map(([, b]) => b), neu = nx.filter((v) => !st[v]);
      out.push(f(neu.length ? `Start "${u}". "${neu[0]}" must come after it, so go there first.` : nx.length ? `Start "${u}". Everything after it is written down already.` : `Start "${u}". Nothing comes after it.`, [`Into ${u}`, "cur"], "go", u, u === "out" ? { q: "Where does \"out\" belong in the order?", options: ["First", "Last"], answer: 1, why: "Nothing comes after it, so it is safe to put it at the very end." } : undefined));
      for (const v of nx) if (!st[v]) go(v);
      st[u] = "b"; ord.unshift(u); out.push(f(`"${u}" is finished: everything that must come after it is already on its right. Write it in front of them.`, [`Write ${u}`, "hit"], "write", u));
    };
    for (const v of Object.keys(DAG)) if (!st[v]) go(v);
    out.push(f("Read from left to right: a valid order. If we ever walked into a task that was started but not finished, there would be a circle and no order at all.", ["A valid order", "hit"], "write"));
    return out;
  },
};

const unionFind: Algo = {
  title: "Union-find: who belongs together?",
  about: "Every group has a boss. To see if two people are in the same group, follow the arrows up to the boss. To join two groups, one boss gets the other as their boss.",
  key: [["front", "boss"], ["cur", "being joined"], ["bad", "same group already"]],
  code: `
def find(x):                # who is x's boss?
    while boss[x] != x: x = boss[x]   #@find
    return x
def union(a, b):
    a, b = find(a), find(b)
    if a == b: return False   #@same
    boss[smaller] = bigger    #@join`,
  steps() {
    const n = 7, p = Array.from({ length: n }, (_, i) => i), sz = Array(n).fill(1), out: Step[] = [], top = (x: number): number => (p[x] === x ? x : top(p[x]));
    const lay = (): GNode[] => { const ns: GNode[] = []; let x = 40; const put = (u: number, d: number): number => { const k = p.map((_, i) => i).filter((i) => p[i] === u && i !== u), xs = k.map((q) => put(q, d + 1)), mx = xs.length ? (xs[0] + xs[xs.length - 1]) / 2 : (x += 74) - 74; ns.push({ id: String(u), x: mx, y: 30 + d * 78, label: String(u), s: p[u] === u ? "front" : undefined, sub: p[u] === u ? `group of ${sz[u]}` : undefined }); return mx; }; p.forEach((q, i) => { if (q === i) { put(i, 0); x += 22; } }); return ns; };
    const f = (note: string, tag: Step["tag"], at: string | undefined, hot: number[] = [], s: S = "cur", ask?: Step["ask"]): Step => ({ note, tag, at, ask, graph: { nodes: lay().map((x) => (hot.includes(+x.id) ? { ...x, s } : x)), edges: p.map((q, i) => ({ a: String(i), b: String(q), dir: true })).filter((e) => e.a !== e.b) }, vars: { groups: p.filter((q, i) => q === i).length } });
    out.push(f("Seven people, seven groups. Everyone is their own boss.", undefined, undefined));
    for (const [a, b] of [[0, 1], [2, 3], [1, 3], [4, 5], [5, 6], [3, 0], [6, 2]]) {
      const A = top(a), B = top(b);
      if (a === 3 && b === 0) out.push(f("Next: join 3 and 0.", undefined, "find", [3, 0], "cur", { q: "What happens?", options: ["The groups are joined", "Nothing, they are together already"], answer: 1, why: "Follow the arrows: both end at the same boss." }));
      if (A === B) { out.push(f(`${a} and ${b} both lead up to ${A}. They are in the same group already, so a link between them would close a circle.`, ["Same boss", "bad"], "same", [a, b], "bad")); continue; }
      const [big, small] = sz[A] >= sz[B] ? [A, B] : [B, A]; p[small] = big; sz[big] += sz[small];
      out.push(f(`Join ${a} and ${b}. Their bosses are ${A} and ${B}. ${small} gets ${big} as boss${sz[small] < sz[big] - sz[small] ? ": the smaller group goes under the bigger one, so the arrows stay short" : ""}.`, [`${small} → ${big}`, "cur"], "join", [small, big]));
    }
    for (let i = 0; i < n; i++) p[i] = top(i);
    out.push(f("One more trick: when you have found the boss, point everyone you passed straight at them. Next time it is one step. With both tricks a question costs almost nothing, even among millions.", ["Short cuts", "hit"], "find"));
    return out;
  },
};

const WG: P = { S: [50, 130], A: [210, 50], B: [210, 210], C: [390, 50], D: [390, 210], T: [550, 130] }, WE: [string, string, number][] = [["S", "A", 4], ["S", "B", 1], ["B", "A", 2], ["A", "C", 5], ["B", "D", 7], ["C", "D", 1], ["C", "T", 3], ["D", "T", 2]];
const far = (x: number) => (x === Infinity ? "?" : String(x));
const dijkstra: Algo = {
  title: "Dijkstra: always go to the nearest place next",
  about: "Find the shortest way from S to everywhere. The nearest place we have not visited is certain: any other way to it would first have to go through somewhere farther.",
  key: [["cur", "visiting"], ["done", "distance is final"], ["front", "known, may improve"]],
  code: `
while heap:
    d, u = heappop(heap)          #@pop
    if d > dist[u]: continue      #@old
    for v, w in roads[u]:
        if d + w < dist[v]:       #@relax
            dist[v] = d + w
            heappush(heap, (dist[v], v))`,
  steps() {
    const out: Step[] = [], dist: Record<string, number> = Object.fromEntries(Object.keys(WG).map((v) => [v, Infinity])), done = new Set<string>(), par: Record<string, string> = {}; dist.S = 0; let pq: [number, string][] = [[0, "S"]], asked = false;
    const f = (note: string, tag: Step["tag"], at: string | undefined, cur?: string, road?: string, ask?: Step["ask"], win?: Set<string>): Step => ({ note, tag, at, ask, graph: { nodes: nodesOf(WG, Object.fromEntries(Object.keys(WG).map((v) => [v, v === cur ? "cur" : done.has(v) ? "done" : dist[v] < Infinity ? "front" : undefined])), Object.fromEntries(Object.keys(WG).map((v) => [v, far(dist[v])]))), edges: WE.map(([a, b, w]) => ({ a, b, w, dir: true, s: win ? (win.has(a + b) ? "hit" : undefined) : a + b === road ? "cur" : done.has(b) && par[b] === a ? "done" : undefined })) }, hold: [{ kind: "bag", name: "heap", hint: "nearest first", items: [...pq].sort((x, y) => x[0] - y[0]).map(([d, v]) => ({ v: `${v} ${d}`, s: "front" as const })) }] });
    out.push(f("The number under each place is the shortest way found so far. Only S is known: 0.", undefined, undefined));
    while (pq.length) {
      pq = [...pq].sort((x, y) => x[0] - y[0]); const [d, u] = pq[0];
      if (!asked && u === "A") { asked = true; out.push(f("Which place do we visit next?", undefined, "pop", undefined, undefined, { q: "Choose", options: ["A, 3 away", "D, 8 away"], answer: 0, why: "Nothing nearer than 3 is left, so no detour can ever reach A in less." })); }
      pq = pq.slice(1);
      if (d > dist[u]) { out.push(f(`The heap still holds an old note: ${u} at ${d}. We have found a shorter way (${dist[u]}) since, so ignore it.`, ["Old note: ignore", "bad"], "old")); continue; }
      done.add(u); out.push(f(`${u} is the nearest place not visited yet: ${d}. That is now final.`, [`${u} is final: ${d}`, "done"], "pop", u));
      for (const [a, b, w] of WE) if (a === u && d + w < dist[b]) { const old = dist[b]; dist[b] = d + w; par[b] = u; pq = [...pq, [dist[b], b]]; out.push(f(`From ${u} to ${b}: ${d} + ${w} = ${d + w}. ${old === Infinity ? "The first way we have found." : `Shorter than ${old}, so write it down.`}`, [old === Infinity ? `${b}: ${d + w}` : `${b}: ${old} → ${d + w}`, "cur"], "relax", u, a + b)); }
    }
    const win = new Set<string>(); for (let v = "T"; par[v]; v = par[v]) win.add(par[v] + v);
    out.push(f(`The shortest way to T is ${dist.T}. It only works when no road has a negative length: then "nearest" could turn out wrong later.`, [`S to T: ${dist.T}`, "hit"], undefined, undefined, undefined, undefined, win));
    return out;
  },
};

const bellmanFord: Algo = {
  title: "Bellman–Ford: try every road, again and again",
  about: "Some roads give time back (negative length), so \"nearest first\" no longer works. Instead try every road, round after round, until nothing gets better.",
  key: [["cur", "road being tried"], ["hit", "just got better"], ["done", "known"]],
  code: `
for round in range(len(nodes) - 1):
    for a, b, w in roads:
        if dist[a] + w < dist[b]:   #@relax
            dist[b] = dist[a] + w
    if nothing changed: break       #@stop`,
  steps() {
    const E: [string, string, number][] = [["C", "T", 2], ["D", "C", -3], ["D", "T", 6], ["A", "C", 3], ["B", "D", 4], ["B", "A", -2], ["S", "A", 4], ["S", "B", 5]], V = Object.keys(WG), dist: Record<string, number> = Object.fromEntries(V.map((v) => [v, Infinity])), out: Step[] = []; dist.S = 0; let asked = false;
    const f = (note: string, tag: Step["tag"], at: string | undefined, r: number, cur?: [string, string], ask?: Step["ask"]): Step => ({ note, tag, at, ask, graph: { nodes: nodesOf(WG, Object.fromEntries(V.map((v) => [v, cur?.[1] === v ? "hit" : dist[v] < Infinity ? "done" : undefined])), Object.fromEntries(V.map((v) => [v, far(dist[v])]))), edges: E.map(([a, b, w]) => ({ a, b, w, dir: true, s: cur?.[0] === a && cur[1] === b ? "cur" : undefined })) }, vars: { round: r || "–" } });
    out.push(f("Two roads have a negative length: B to A and D to C. The number under a place is the shortest way found so far.", undefined, undefined, 0));
    for (let r = 1; r < V.length; r++) {
      let ch = 0;
      for (const [a, b, w] of E) if (dist[a] + w < dist[b]) { const old = dist[b]; dist[b] = dist[a] + w; ch++; const ask = r === 2 && !asked ? (asked = true, { q: `Why did ${b} not get this number in round 1?`, options: [`We tried this road before ${a} was known`, "We made a mistake"], answer: 0, why: "Good news travels at least one road per round. That is why several rounds are needed." }) : undefined; out.push(f(`From ${a} to ${b}: ${dist[a]} ${w < 0 ? "−" : "+"} ${Math.abs(w)} = ${dist[b]}. ${old === Infinity ? `The first way to ${b}.` : `Better than ${old}.`}`, [old === Infinity ? `${b}: ${dist[b]}` : `${b}: ${old} → ${dist[b]}`, "hit"], "relax", r, [a, b], ask)); }
      if (!ch) { out.push(f(`Round ${r}: no road makes anything shorter. The numbers are final, so stop early.`, ["Nothing changed", "done"], "stop", r)); break; }
    }
    out.push(f("After as many rounds as there are places minus one, nothing can improve any more. If something still did, there would be a circle that gives time back for ever: no shortest way exists.", [`S to T: ${dist.T}`, "hit"], "stop", V.length - 1));
    return out;
  },
};

const floydWarshall: Algo = {
  title: "Floyd–Warshall: is it shorter via k?",
  about: "The table holds the shortest way between every pair. Allow one more stopover at a time, and ask for each pair whether going through it is shorter.",
  key: [["front", "ways to and from the stopover"], ["hit", "got shorter"]],
  code: `
for k in range(n):              #@k
    for i in range(n):
        for j in range(n):
            if d[i][k] + d[k][j] < d[i][j]:
                d[i][j] = d[i][k] + d[k][j]  #@better`,
  steps() {
    const I = Infinity, N = ["A", "B", "C", "D"], d = [[0, 3, I, 7], [8, 0, 2, I], [5, I, 0, 1], [2, I, I, 0]], out: Step[] = [], pos: P = { A: [50, 40], B: [230, 40], C: [230, 170], D: [50, 170] };
    const E: [string, string, number][] = N.flatMap((a, i) => N.flatMap((b, j): [string, string, number][] => (i !== j && d[i][j] < I ? [[a, b, d[i][j]]] : [])));
    const f = (note: string, tag: Step["tag"], at: string | string[] | undefined, k: number, up: [number, number][] = [], ask?: Step["ask"]): Step => ({ note, tag, at, ask, graph: { nodes: nodesOf(pos, k >= 0 ? { [N[k]]: "front" } : {}), edges: E.map(([a, b, w]) => ({ a, b, w, dir: true, s: k >= 0 && (a === N[k] || b === N[k]) ? "front" : undefined })) }, grid: { rowH: N.map((x) => `${x} →`), colH: N, cells: d.map((r) => r.map((x) => (x === I ? "?" : x))), s: d.map((r, i) => r.map((_, j) => (up.some(([a, b]) => a === i && b === j) ? "hit" : k >= 0 && (i === k || j === k) ? "front" : i === j ? "dim" : undefined))) } });
    out.push(f("Row A, column D: the way from A to D. At first only direct roads count. A question mark means there is none.", undefined, undefined, -1));
    for (let k = 0; k < 4; k++) {
      const up: [number, number][] = [], say: string[] = [];
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if (d[i][k] + d[k][j] < d[i][j]) { d[i][j] = d[i][k] + d[k][j]; up.push([i, j]); say.push(`${N[i]} to ${N[j]}: ${d[i][k]} + ${d[k][j]} = ${d[i][j]}`); }
      out.push(f(up.length ? `Now ${N[k]} may be a stopover. Shorter: ${say.join("; ")}.` : `Now ${N[k]} may be a stopover too. No pair gets shorter.`, [`Via ${N[k]}: ${up.length} shorter`, up.length ? "hit" : "front"], ["k", "better"], k, up, k === 1 ? { q: "A to C now goes via B. When C becomes the stopover, does A to D profit from that?", options: ["Yes: A to C already includes the detour via B", "No, we would have to start again"], answer: 0, why: "Each round builds on the ones before, so ways with many stopovers come together by themselves." } : undefined));
    }
    out.push(f("Every pair has its shortest way after three short loops. Good for small graphs where you need all pairs.", ["All pairs", "hit"], undefined, -1));
    return out;
  },
};

const MP: P = { A: [60, 60], B: [250, 40], C: [440, 60], D: [130, 180], E: [330, 180], F: [200, 300], G: [460, 290] }, ME: [string, string, number][] = [["A", "B", 7], ["A", "D", 5], ["B", "C", 8], ["B", "D", 9], ["B", "E", 7], ["C", "E", 5], ["D", "E", 15], ["D", "F", 6], ["E", "F", 8], ["E", "G", 9], ["F", "G", 11]];
const kruskal: Algo = {
  title: "Kruskal: cheapest road first",
  about: "Connect all towns with as little road as possible. Go through the roads from cheap to dear and build each one, unless its two ends are already connected.",
  key: [["cur", "deciding"], ["done", "built"], ["dim", "not needed"]],
  code: `
roads.sort()                      # cheapest first
for cost, a, b in roads:
    if find(a) != find(b):        #@build
        union(a, b)
        build the road
    # else: it would close a circle  #@skip`,
  steps() {
    const out: Step[] = [], p: Record<string, string> = Object.fromEntries(Object.keys(MP).map((v) => [v, v])), top = (x: string): string => (p[x] === x ? x : top(p[x])), so = [...ME].sort((a, b) => a[2] - b[2] || (a[0] + a[1]).localeCompare(b[0] + b[1])), st: Record<string, S> = {}; let tot = 0, n = 0;
    const groups = () => { const m: Record<string, string> = {}; for (const v of Object.keys(MP)) m[top(v)] = (m[top(v)] ?? "") + v; return Object.values(m); };
    const f = (note: string, tag: Step["tag"], at: string | undefined, i = -1, ask?: Step["ask"]): Step => ({ note, tag, at, ask, graph: { nodes: nodesOf(MP), edges: ME.map(([a, b, w]) => ({ a, b, w, s: i >= 0 && so[i][0] === a && so[i][1] === b ? "cur" : st[a + b] })) }, hold: [{ kind: "bag", name: "roads", hint: "cheapest first", items: so.map(([a, b, w], k) => ({ v: `${a}${b} ${w}`, s: k === i ? "cur" as const : st[a + b] })) }, { kind: "bag", name: "connected groups", items: groups().map((v) => ({ v })) }], vars: { cost: tot } });
    out.push(f("Seven towns. The number on a road is what it costs to build.", undefined, undefined));
    for (let i = 0; i < so.length && n < 6; i++) {
      const [a, b, w] = so[i], same = top(a) === top(b);
      if (i === 4) out.push(f(`Next: ${a}–${b} for ${w}.`, undefined, undefined, i, { q: "Build it?", options: ["Yes", "No"], answer: same ? 1 : 0, why: same ? "Its ends are already connected." : `${a} and ${b} are in different groups.` }));
      if (same) { st[a + b] = "dim"; out.push(f(`${a} and ${b} are already connected by cheaper roads. This one would only close a circle, so skip it.`, [`${a}–${b}: not needed`, "bad"], "skip", i)); }
      else { p[top(a)] = top(b); st[a + b] = "done"; tot += w; n++; out.push(f(`${a} and ${b} are not connected yet, and this is the cheapest road left. Build it.`, [`Build ${a}–${b}`, "done"], "build")); }
    }
    out.push(f(`Six roads connect seven towns for ${tot}. No other choice is cheaper.`, [`Total cost ${tot}`, "hit"], undefined));
    return out;
  },
};
const prim: Algo = {
  title: "Prim: grow one network",
  about: "The same task, another way: start in one town and keep adding the cheapest road that leads to a town outside the network.",
  key: [["done", "in the network"], ["front", "roads leading out"], ["cur", "cheapest one"]],
  code: `
network = {"A"}
while some town is outside:
    road = cheapest road leading out   #@pick
    build it
    add the new town to the network    #@add`,
  steps() {
    const out: Step[] = [], inn = new Set(["A"]), tr = new Set<string>(); let tot = 0;
    const lead = () => ME.filter(([a, b]) => inn.has(a) !== inn.has(b)).sort((x, y) => x[2] - y[2]);
    const f = (note: string, tag: Step["tag"], at: string | undefined, cur?: string, ask?: Step["ask"]): Step => ({ note, tag, at, ask, graph: { nodes: nodesOf(MP, Object.fromEntries([...inn].map((v) => [v, "done"]))), edges: ME.map(([a, b, w]) => ({ a, b, w, s: a + b === cur ? "cur" : tr.has(a + b) ? "done" : inn.has(a) !== inn.has(b) ? "front" : inn.has(a) ? "dim" : undefined })) }, hold: [{ kind: "bag", name: "roads leading out", hint: "cheapest first", items: lead().map(([a, b, w]) => ({ v: `${a}${b} ${w}`, s: a + b === cur ? "cur" as const : "front" as const })) }], vars: { cost: tot } });
    out.push(f("Start in A. The amber roads lead out of the network.", undefined, undefined));
    while (inn.size < 7) {
      const [a, b, w] = lead()[0], v = inn.has(a) ? b : a;
      out.push(f(`The cheapest road leading out is ${a}–${b} for ${w}. Some road must cross from inside to outside, and none is cheaper.`, [`Cheapest: ${a}–${b}`, "cur"], "pick", a + b, inn.size === 3 ? { q: "Which town joins?", options: [...new Set([v, "G", "C"])].slice(0, 2), answer: 0, why: "It is the one at the far end of the cheapest road." } : undefined));
      inn.add(v); tr.add(a + b); tot += w; out.push(f(`${v} joins. Its own roads now lead out too.`, [`${v} joins`, "done"], "add"));
    }
    out.push(f(`All towns are connected for ${tot}, the same cost as with Kruskal.`, [`Total cost ${tot}`, "hit"], undefined));
    return out;
  },
};

const BP: P = { "0": [60, 60], "1": [190, 130], "2": [60, 200], "3": [330, 130], "4": [460, 130], "5": [395, 240], "6": [560, 50], "7": [590, 170] }, BE: [string, string][] = [["0", "1"], ["1", "2"], ["2", "0"], ["1", "3"], ["3", "4"], ["4", "5"], ["5", "3"], ["4", "6"], ["6", "7"]];
const tarjan: Algo = {
  title: "Bridges: links nothing can replace",
  about: "Number the nodes in the order you reach them. For each node also note the lowest number you can get back to from it or from anything below it, without using the link you came by. If a child cannot get back to you or above, your link to it is a bridge.",
  key: [["cur", "we are here"], ["front", "on the path"], ["done", "finished"], ["bad", "bridge"]],
  code: `
def visit(u, parent):
    order[u] = low[u] = next number     #@in
    for v in neighbours[u] except parent:
        if v is new:
            visit(v, u)
            low[u] = min(low[u], low[v])  #@up
            if low[v] > order[u]: bridge  #@bridge
        else:
            low[u] = min(low[u], order[v])  #@loop`,
  steps() {
    const out: Step[] = [], nb: Record<string, string[]> = {}, ord: Record<string, number> = {}, low: Record<string, number> = {}, st: Record<string, S> = {}, es: Record<string, S> = {}, br: string[] = []; for (const [a, b] of BE) { (nb[a] ??= []).push(b); (nb[b] ??= []).push(a); } let t = 1, asked = false;
    const f = (note: string, tag: Step["tag"], at: string | string[] | undefined, ask?: Step["ask"]): Step => ({ note, tag, at, ask, graph: { nodes: nodesOf(BP, st, Object.fromEntries(Object.keys(ord).map((v) => [v, `${ord[v]} · low ${low[v]}`]))), edges: BE.map(([a, b]) => ({ a, b, s: es[key(a, b)] })) }, vars: { bridges: br.join(", ") || "none yet" } });
    out.push(f("Which single link would split this network if it broke? Under each node: its number, and the lowest number it can get back to.", undefined, undefined));
    const go = (u: string, par?: string) => {
      ord[u] = low[u] = t++; st[u] = "cur"; out.push(f(`Reach ${u}. It gets number ${ord[u]}, and so far it can only get back to itself.`, [`${u} is number ${ord[u]}`, "cur"], "in"));
      for (const v of nb[u]) {
        if (v === par) continue;
        if (ord[v] === undefined) {
          es[key(u, v)] = "done"; st[u] = "front"; go(v, u); st[u] = "cur"; const was = low[u]; low[u] = Math.min(low[u], low[v]);
          if (low[v] > ord[u]) { if (!asked) { asked = true; out.push(f(`Back at ${u} (number ${ord[u]}). From ${v} and everything below it, the lowest number we can get back to is ${low[v]}.`, undefined, "bridge", { q: `Is the link ${u}–${v} a bridge?`, options: ["Yes", "No"], answer: 0, why: `Nothing below ${v} has another way back to ${u} or above. Cut this link and ${v} is cut off.` })); } es[key(u, v)] = "bad"; br.push(`${u}–${v}`); out.push(f(`${v} cannot get back to ${u} or above on any other way (${low[v]} is more than ${ord[u]}). So ${u}–${v} is a bridge.`, [`Bridge: ${u}–${v}`, "bad"], "bridge")); }
          else out.push(f(`Back at ${u}. ${v} can get back to number ${low[v]}${low[u] < was ? `, so ${u} can too` : ""}: there is another way round, no bridge here.`, ["Another way round", "done"], "up"));
        } else if (ord[v] < ord[u]) { low[u] = Math.min(low[u], ord[v]); es[key(u, v)] ??= "front"; out.push(f(`${u} is also linked to ${v}, which we passed earlier (number ${ord[v]}). So from ${u} we can get back to ${ord[v]}: a loop.`, [`A loop back to ${v}`, "front"], "loop")); }
      }
      st[u] = "done";
    };
    go("0");
    out.push(f(`One walk found all bridges: ${br.join(", ")}. Links that lie on a loop are never bridges.`, [`${br.length} bridges`, "bad"], undefined));
    return out;
  },
};

const CP: P = { "0": [60, 60], "1": [190, 30], "2": [190, 150], "3": [330, 90], "4": [460, 30], "5": [460, 160], "6": [590, 90], "7": [590, 210] }, CE: [string, string][] = [["0", "1"], ["1", "2"], ["2", "0"], ["2", "3"], ["3", "4"], ["4", "5"], ["5", "3"], ["5", "6"], ["6", "7"], ["7", "6"]];
const kosaraju: Algo = {
  title: "Groups where everyone can reach everyone",
  about: "Two walks. The first writes nodes down as they finish. The second turns all arrows round and starts from the last one written: whatever it reaches is one group.",
  key: [["cur", "this walk"], ["done", "finished / in a group"], ["front", "on the path"]],
  code: `
for u in nodes: if new: walk(u)    # writes u when it finishes #@one
turn every arrow round             #@turn
for u in reversed(finished):       #@two
    if u has no group:
        everything u reaches = one group`,
  steps() {
    const out: Step[] = [], nx: Record<string, string[]> = {}, pv: Record<string, string[]> = {}; for (const [a, b] of CE) { (nx[a] ??= []).push(b); (pv[b] ??= []).push(a); }
    const st: Record<string, S> = {}, fin: string[] = [], grp: Record<string, number> = {}; let rev = false;
    const f = (note: string, tag: Step["tag"], at: string | undefined, ask?: Step["ask"]): Step => ({ note, tag, at, ask, graph: { nodes: nodesOf(CP, st, Object.fromEntries(Object.entries(grp).map(([v, g]) => [v, `group ${g}`]))), edges: CE.map(([a, b]): GEdge => ({ a: rev ? b : a, b: rev ? a : b, dir: true, s: grp[a] && grp[a] === grp[b] ? "done" : undefined })) }, rows: [{ label: "finished", cells: Array.from({ length: 8 }, (_, i) => fin[i] ?? ""), hi: hi(Array.from({ length: 8 }, (_, i) => [i, !fin[i] ? "dim" : grp[fin[i]] ? "done" : undefined])) }] });
    out.push(f("From 0 you can get to 1, 2 and back: these three belong together. From 2 you can go on to 3, but never come back.", undefined, undefined));
    const one = (u: string) => { st[u] = "front"; for (const v of nx[u] ?? []) if (!st[v]) one(v); st[u] = "done"; fin.push(u); };
    for (const v of Object.keys(CP)) if (!st[v]) { one(v); out.push(f(`First walk from ${v}. A node is written down when all its roads have been tried, so nodes deep in the graph come first and ${v} comes last.`, ["Walk 1", "done"], "one")); }
    for (const v of Object.keys(CP)) delete st[v]; rev = true;
    out.push(f("Turn every arrow round. Inside a group everyone can still reach everyone, but the roads between the groups now lead the other way.", ["Arrows turned round", "front"], "turn", { q: "Start from 0, the last one written. How far can we get now?", options: ["Only to its own group", "Everywhere"], answer: 0, why: "The way out of the group, 2 → 3, now points inwards." }));
    let g = 0; const two = (u: string, m: string[]) => { grp[u] = g; m.push(u); for (const v of pv[u] ?? []) if (!grp[v]) two(v, m); };
    for (const s of [...fin].reverse()) if (!grp[s]) { g++; const m: string[] = []; two(s, m); for (const v of m) st[v] = "cur"; out.push(f(`From ${s} we reach ${m.length > 1 ? and(m.map(String)) : "only itself"}, then we are stuck. That is group ${g}.`, [`Group ${g}: ${m.join(", ")}`, "cur"], "two")); for (const v of m) st[v] = "done"; }
    out.push(f(`${g} groups with two walks. Seen as one node each, the groups form a graph without circles.`, [`${g} groups`, "hit"], undefined));
    return out;
  },
};

const hierholzer: Algo = {
  title: "Use every ticket exactly once",
  about: "Five flight tickets, each used once, starting at JFK. Just fly on. When you are stuck, that airport is the end of the trip: write it down, go back one stop and fly the rest from there.",
  key: [["cur", "we are here"], ["dim", "ticket used"], ["done", "written down"]],
  code: `
stack = ["JFK"]
while stack:
    if stack[-1] has a ticket left:
        use it; stack.append(next airport)  #@fly
    else:
        route.append(stack.pop())           #@stuck
return route reversed                       #@end`,
  steps() {
    const pos: P = { JFK: [80, 150], A: [240, 50], C: [400, 50], D: [540, 150], B: [240, 260] }, E: [string, string][] = [["JFK", "A"], ["A", "C"], ["C", "D"], ["JFK", "B"], ["B", "JFK"]], nx: Record<string, string[]> = {}; for (const [a, b] of E) (nx[a] ??= []).push(b); for (const k in nx) nx[k].sort();
    const used = new Set<string>(), st = ["JFK"], res: string[] = [], out: Step[] = []; let asked = false;
    const f = (note: string, tag: Step["tag"], at: string | undefined, cur?: string, ask?: Step["ask"]): Step => ({ note, tag, at, ask, graph: { nodes: nodesOf(pos, { ...Object.fromEntries(res.map((v) => [v, "done"])), ...(st.length ? { [st[st.length - 1]]: "cur" } : {}) }), edges: E.map(([a, b]) => ({ a, b, dir: true, s: a + b === cur ? "cur" : used.has(a + b) ? "dim" : undefined })) }, hold: [{ kind: "stack", name: "trip", items: st.map((v) => ({ v })) }, { kind: "bag", name: "route, back to front", items: res.map((v) => ({ v, s: "done" as const })) }], vars: { "tickets left": E.length - used.size } });
    out.push(f("If there is a choice, take the airport that comes first in the alphabet.", undefined, undefined));
    while (st.length) {
      const u = st[st.length - 1];
      if (nx[u]?.length) { const v = nx[u].shift()!; used.add(u + v); st.push(v); out.push(f(`Fly from ${u} to ${v} and tear up the ticket.`, [`${u} → ${v}`, "cur"], "fly", u + v)); }
      else { const ask = !asked && u === "D" ? { q: "Stuck at D, but two tickets are left. What now?", options: ["D is the end of the trip: write it down and go back", "Start again from JFK"], answer: 0, why: "Every way to use all tickets must end at D. The unused round trip can still be fitted in before it." } : undefined; if (ask) { asked = true; out.push(f("No tickets left at D.", ["Stuck", "bad"], "stuck", undefined, ask)); } res.push(st.pop()!); out.push(f(`No tickets are left at ${u}, so it goes at the end of what is still open in the route. Go back one stop.`, [`Write ${u}`, "done"], "stuck")); }
    }
    out.push(f(`Read it backwards: ${[...res].reverse().join(" → ")}. The round trip via B has been fitted in at the right place.`, ["All tickets used", "hit"], "end"));
    return out;
  },
};

const edmonds: Algo = {
  title: "Maximum flow: how much water gets through?",
  about: "Pipes with a limit lead from S to T. Find a way that still has room, send as much as its narrowest pipe allows, and repeat until no way is left.",
  key: [["cur", "way found"], ["done", "carries water"], ["bad", "full"], ["front", "still reachable from S"]],
  code: `
while True:
    path = shortest way with room (BFS)  #@find
    if no path: break                    #@cut
    room = narrowest pipe on the path
    send room along the path             #@send
    total += room`,
  steps() {
    const pos: P = { S: [50, 160], A: [200, 60], C: [200, 260], B: [390, 60], D: [390, 260], T: [550, 160] }, E: [string, string, number][] = [["S", "A", 10], ["S", "C", 10], ["A", "B", 4], ["A", "C", 2], ["A", "D", 8], ["C", "D", 9], ["D", "B", 6], ["B", "T", 10], ["D", "T", 10]];
    const cap: Record<string, number> = {}, fl: Record<string, number> = {}, nb: Record<string, Set<string>> = {}; for (const [a, b, c] of E) { cap[a + b] = c; fl[a + b] = 0; (nb[a] ??= new Set()).add(b); (nb[b] ??= new Set()).add(a); }
    const room = (u: string, v: string) => (cap[u + v] ?? 0) - (fl[u + v] ?? 0) + (fl[v + u] ?? 0), out: Step[] = []; let tot = 0;
    const f = (note: string, tag: Step["tag"], at: string | undefined, on = new Set<string>(), ask?: Step["ask"], side?: Set<string>): Step => ({ note, tag, at, ask, graph: { nodes: nodesOf(pos, side ? Object.fromEntries([...side].map((v) => [v, "front"])) : {}), edges: E.map(([a, b, c]) => ({ a, b, dir: true, w: `${fl[a + b]} of ${c}`, s: on.has(a + b) || on.has(b + a) ? "cur" : fl[a + b] === c ? "bad" : fl[a + b] ? "done" : undefined })) }, vars: { "total flow": tot } });
    out.push(f("\"0 of 10\" means: nothing flows yet, 10 would fit.", undefined, undefined));
    for (let r = 1; ; r++) {
      const pv: Record<string, string> = {}, q = ["S"], seen = new Set(["S"]); while (q.length && !seen.has("T")) { const u = q.shift()!; for (const v of nb[u]) if (!seen.has(v) && room(u, v) > 0) { seen.add(v); pv[v] = u; q.push(v); } }
      if (!seen.has("T")) { out.push(f(`No way with room is left. Total: ${tot}. The full pipes leading out of the amber part are the bottleneck: together they carry exactly ${tot}, so more is impossible.`, [`Maximum: ${tot}`, "hit"], "cut", new Set(), undefined, seen)); break; }
      const path = ["T"]; while (path[0] !== "S") path.unshift(pv[path[0]]); let b = Infinity; for (let i = 0; i + 1 < path.length; i++) b = Math.min(b, room(path[i], path[i + 1]));
      const on = new Set(path.slice(1).map((v, i) => path[i] + v)), back = path.slice(1).some((v, i) => !cap[path[i] + v]);
      if (r === 1) out.push(f(`The first way with room: ${path.join(" → ")}.`, [path.join(" → "), "cur"], "find", on, { q: "How much can we send along it?", options: ["4", "10", "24"], answer: ["4", "10", "24"].indexOf(String(b)), why: "The narrowest pipe on the way sets the limit." }));
      out.push(f(`A way with room: ${path.join(" → ")}. Its narrowest place has room for ${b}.${back ? " One pipe is used against its direction: that takes back water sent earlier and leads it elsewhere." : ""}`, [path.join(" → "), "cur"], "find", on));
      for (let i = 0; i + 1 < path.length; i++) { const u = path[i], v = path[i + 1], x = Math.min(b, fl[v + u] ?? 0); if (x) fl[v + u] -= x; if (b - x) fl[u + v] += b - x; }
      tot += b; const full = path.slice(1).map((v, i) => path[i] + v).filter((e) => cap[e] && fl[e] === cap[e]); out.push(f(`Send ${b}.${full.length ? ` ${and(full.map((e) => `${e[0]} to ${e[1]}`))} ${full.length > 1 ? "are" : "is"} full now.` : ""}`, [`+${b}`, "done"], "send"));
    }
    return out;
  },
};

const aStar: Algo = {
  title: "A*: search with a sense of direction",
  about: "Dijkstra spreads in every direction. A* adds a guess to every cell: how far it still is to the goal in a straight line. It always continues where \"walked so far + guess\" is smallest.",
  key: [["cur", "looking here"], ["done", "looked at"], ["front", "seen, not looked at"], ["hit", "shortest way"], ["bad", "wall"]],
  code: `
heap = [(guess(start), start)]
while heap:
    cell = pop the smallest walked + guess  #@pop
    if cell == goal: return
    for nb in free neighbours:
        walked[nb] = walked[cell] + 1       #@near
        push walked[nb] + guess(nb)`,
  steps() {
    const m = ["..........", "....#.....", ".S..#...G.", "....#.....", ".........."].map((r) => [...r]), R = 5, C = 10, S0: [number, number] = [2, 1], G: [number, number] = [2, 8], out: Step[] = []; const looked: number[] = [];
    for (const smart of [false, true]) {
      const h = (r: number, c: number) => (smart ? Math.abs(r - G[0]) + Math.abs(c - G[1]) : 0), g: Record<string, number> = { "2,1": 0 }, pv: Record<string, string> = {}, done = new Set<string>(); const open: [number, number, number, number][] = [[h(...S0), 0, ...S0]];
      const f = (note: string, tag: Step["tag"], at: string | undefined, way = new Set<string>(), cur?: string, ask?: Step["ask"]): Step => ({ note, tag, at, ask, grid: { cells: m.map((r, i) => r.map((c, j) => { const k = `${i},${j}`; return c === "S" || c === "G" ? c : c === "#" ? "" : g[k] !== undefined ? g[k] + h(i, j) : ""; })), s: m.map((r, i) => r.map((c, j) => { const k = `${i},${j}`; return c === "#" ? "bad" : way.has(k) ? "hit" : k === cur ? "cur" : done.has(k) ? "done" : g[k] !== undefined ? "front" : undefined; })) }, vars: { "cells looked at": done.size } });
      out.push(f(smart ? "Now A*. The number in a cell is steps walked + guess to the goal. Start from S again." : "First without a guess (Dijkstra). The number in a cell is the steps walked from S. G is the goal, red is a wall.", [smart ? "With a guess" : "Without a guess", "front"], undefined, new Set(), undefined, smart ? { q: "Will it look at more or fewer cells?", options: ["Fewer", "More", "The same"], answer: 0, why: "Cells that lead away from the goal get a big number and are never picked." } : undefined));
      for (let n = 0; open.length; n++) {
        open.sort((x, y) => x[0] - y[0] || y[1] - x[1]); const [, d, r, c] = open.shift()!, k = `${r},${c}`; if (done.has(k)) { n--; continue; } done.add(k);
        if (r === G[0] && c === G[1]) { looked.push(done.size); const way = new Set<string>(); for (let x: string | undefined = k; x; x = pv[x]) way.add(x); out.push(f(`Goal reached: ${d} steps. ${smart ? `A* looked at ${done.size} cells, Dijkstra at ${looked[0]}. Same shortest way, much less searching. The guess must never be too high, or the way found may not be the shortest.` : `It looked at ${done.size} cells, many of them behind the start.`}`, [`${d} steps, ${done.size} cells`, "hit"], "pop", way)); break; }
        for (const [x, y] of [[r, c + 1], [r - 1, c], [r + 1, c], [r, c - 1]]) if (x >= 0 && y >= 0 && x < R && y < C && m[x][y] !== "#" && (g[`${x},${y}`] === undefined || d + 1 < g[`${x},${y}`])) { g[`${x},${y}`] = d + 1; pv[`${x},${y}`] = k; open.push([d + 1 + h(x, y), d + 1, x, y]); }
        const each = smart ? 3 : 8; if (n % each === each - 1) out.push(f(smart ? "Cells that bring us closer keep a small number, so they are picked first." : "It goes the same distance in every direction, like a wave.", [smart ? "Towards the goal" : "In every direction", "cur"], ["pop", "near"][n % 2], new Set(), k));
      }
    }
    return out;
  },
};

export const GRAPH_ALGOS: Record<string, Algo> = { "graph-store": store, "bfs-grid": bfsGrid, "dfs-edges": dfsEdges, bipartite, topo, "dfs-topo": dfsTopo, "union-find": unionFind, dijkstra, "bellman-ford": bellmanFord, "floyd-warshall": floydWarshall, kruskal, prim, "tarjan-bridges": tarjan, kosaraju, hierholzer, "edmonds-karp": edmonds, "a-star": aStar };
