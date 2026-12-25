/** Stacks, queues, linked lists, caches. */
import { hi, type Algo, type GEdge, type GNode, type S, type Step } from "../types.ts";

const brackets: Algo = {
  title: "Matching brackets with a stack",
  about: "The bracket opened last must be closed first. A stack remembers things in exactly that order: you only ever touch the top.",
  key: [["cur", "reading"], ["front", "open, waiting"], ["done", "matched"]],
  code: `
for c in s:
    if c is an opening bracket:
        stack.append(c)          #@push
    else:
        if stack.pop() != its partner:  #@pop
            return False
return stack is empty            #@end`,
  steps() {
    const s = [..."{[()]()}"], st: number[] = [], done = new Set<number>(), out: Step[] = [], P: Record<string, string> = { ")": "(", "]": "[", "}": "{" };
    const f = (note: string, tag: Step["tag"], at: string, i: number, ask?: Step["ask"]): Step => ({ note, tag, at, ask, rows: [{ cells: s, hi: { ...hi([...done].map((j) => [j, "done"])), ...hi(st.map((j) => [j, "front"])), ...(i >= 0 ? { [i]: "cur" as const } : {}) } }], hold: [{ kind: "stack", name: "stack", hint: "open brackets", items: st.map((j) => ({ v: s[j], s: "front" as const })) }] });
    out.push(f("Read from left to right. Put every opening bracket on the stack.", undefined, "push", -1));
    s.forEach((c, i) => {
      if (!P[c]) { st.push(i); out.push(f(`"${c}" opens. Put it on top of the stack: it must be closed before the ones below it.`, [`Push ${c}`, "front"], "push", i)); }
      else {
        if (i === 4) out.push(f(`"${c}" closes something.`, undefined, "pop", i, { q: "Which bracket does it have to match?", options: ["The first one opened", "The one on top of the stack"], answer: 1, why: "The top is the most recent bracket that is still open." }));
        const j = st.pop()!; done.add(j); done.add(i);
        out.push(f(`"${c}" closes. The top of the stack is "${s[j]}", its partner. Take it off.`, [`${s[j]} ${c} match`, "hit"], "pop", i));
      }
    });
    out.push(f("The text is finished and the stack is empty: every bracket found its partner. If something were left over, a bracket was never closed.", ["Balanced", "hit"], "end", -1));
    return out;
  },
};

const monoStack: Algo = {
  title: "How many days until it gets warmer?",
  about: "Days that are still waiting for a warmer day sit on a stack. A warm day answers everyone on top who is colder.",
  key: [["cur", "today"], ["front", "still waiting"], ["hit", "just got its answer"], ["done", "answered"]],
  code: `
for day, t in enumerate(temps):
    while stack and temps[stack[-1]] < t:  #@pop
        old = stack.pop()
        wait[old] = day - old              #@ans
    stack.append(day)                      #@push`,
  steps() {
    const a = [73, 74, 75, 71, 69, 72, 76, 73], out: Step[] = [], st: number[] = [], res: (number | string)[] = a.map(() => "?");
    let asked = false;
    const f = (note: string, tag: Step["tag"], at: string | string[], i: number, hot?: number, ask?: Step["ask"]): Step => ({ note, tag, at, ask,
      bars: { vals: a, base: 62, top: res.map((r) => (r === "?" ? "" : `+${r}`)), hi: { ...hi(a.map((_, j) => [j, res[j] !== "?" ? "done" : undefined])), ...hi(st.map((j) => [j, "front"])), ...(i >= 0 ? { [i]: "cur" as const } : {}), ...(hot !== undefined ? { [hot]: "hit" as const } : {}) } },
      hold: [{ kind: "stack", name: "waiting", hint: "coldest on top", items: st.map((j) => ({ v: `${a[j]}°`, s: "front" as const })) }] });
    out.push(f("Each bar is one day's temperature. The number above it will be the days it had to wait.", undefined, "push", -1));
    a.forEach((x, i) => {
      if (st.length && a[st[st.length - 1]] < x && i === 5 && !asked) { asked = true; out.push(f(`Day ${i} is ${x}°. On the stack from the top: ${[...st].reverse().map((j) => `${a[j]}°`).join(", ")}.`, undefined, "pop", i, undefined, { q: `Who gets an answer from ${x}°?`, options: ["Only the top one", "69° and 71°, but not 75°", "Everyone"], answer: 1, why: "Take colder days off the top until one is warmer. Everything below that one is warmer still." })); }
      while (st.length && a[st[st.length - 1]] < x) { const j = st.pop()!; res[j] = i - j; out.push(f(`${x}° is warmer than ${a[j]}°, so day ${j} has its answer: it waited ${i - j} day${i - j > 1 ? "s" : ""}. Take it off the stack.`, [`Day ${j} waited ${i - j}`, "hit"], ["pop", "ans"], i, j)); }
      st.push(i);
      out.push(f(`Day ${i} (${x}°) now waits for its own warmer day. Everyone below it on the stack is at least as warm.`, [`Day ${i} waits`, "front"], "push", i));
    });
    st.forEach((j) => (res[j] = 0)); const left = [...st]; st.length = 0;
    out.push(f(`Days ${left.join(" and ")} never saw a warmer day, so their answer is 0. Every day goes on the stack once and comes off once: one pass.`, ["All answered", "hit"], "push", -1));
    return out;
  },
};

const histogram: Algo = {
  title: "The largest rectangle inside the bars",
  about: "A bar can stretch left and right until it meets a shorter bar. Keep rising bars on a stack; the first shorter bar tells the taller ones how far they got.",
  key: [["cur", "new bar"], ["front", "still stretching"], ["bad", "ends here"], ["done", "best so far"]],
  code: `
for i, h in enumerate(bars + [0]):
    while stack and bars[stack[-1]] > h:  #@pop
        top = bars[stack.pop()]
        left = stack[-1] + 1 if stack else 0
        best = max(best, top * (i - left))  #@area
    stack.append(i)                       #@push`,
  steps() {
    const a = [2, 1, 5, 6, 2, 3], out: Step[] = [], st: number[] = [];
    let best = 0, bb: [number, number, number] = [0, 0, 0];
    const f = (note: string, tag: Step["tag"], at: string | string[], i: number, box?: [number, number, number, string], ask?: Step["ask"]): Step => ({ note, tag, at, ask, bars: { vals: a, hi: { ...hi(st.map((j) => [j, "front"])), ...(i < a.length && i >= 0 ? { [i]: "cur" as const } : {}) }, box: box ? [{ from: box[0], to: box[1], h: box[2], label: box[3], s: "bad" }] : undefined }, hold: [{ kind: "stack", name: "stack", hint: "rising bars", items: st.map((j) => ({ v: a[j], s: "front" as const })) }], vars: { best } });
    out.push(f("For each bar, ask: how wide is the widest rectangle that is exactly this tall?", undefined, "push", -1));
    for (let i = 0; i <= a.length; i++) {
      const h = i < a.length ? a[i] : 0;
      while (st.length && a[st[st.length - 1]] > h) {
        const t = st.pop()!, l = st.length ? st[st.length - 1] + 1 : 0, area = a[t] * (i - l), better = area > best;
        if (better) { best = area; bb = [l, i - 1, a[t]]; }
        out.push(f(`${i < a.length ? `The new bar (${h}) is shorter` : "The bars have ended"}, so the bar of height ${a[t]} cannot stretch further. It reaches from ${l} to ${i - 1}: ${a[t]} high × ${i - l} wide = ${area}.${better ? " A new best." : ""}`, better ? [`New best: ${area}`, "hit"] : [`Only ${area}`, "bad"], ["pop", "area"], i, [l, i - 1, a[t], `${a[t]} × ${i - l} = ${area}`]));
      }
      if (i < a.length) { st.push(i); out.push(f(`Bar ${h} joins the stack. All bars below it on the stack are no taller, so they can all still stretch to the right.`, [`${h} may still grow`, "front"], "push", i, undefined, i === 3 ? { q: "The next bar is only 2 high. Which bars must stop here?", options: ["5 and 6", "Only 6", "All of them"], answer: 0, why: "Both are taller than 2. The bar of height 1 can run underneath and carry on." } : undefined)); }
    }
    const last = f(`Best rectangle: ${best}. Every bar goes on the stack once and comes off once: one pass.`, [`Largest: ${best}`, "hit"], "area", -1);
    last.bars!.box = [{ from: bb[0], to: bb[1], h: bb[2], label: String(best), s: "done" }]; out.push(last);
    return out;
  },
};

const minStack: Algo = {
  title: "A stack that always knows its smallest number",
  about: "Next to every number, write down the smallest number at or below it. When the top goes, the right answer for the rest is already there.",
  key: [["cur", "on top"], ["hit", "the minimum"]],
  code: `
def push(x):
    low = min(x, lows[-1]) if lows else x
    stack.append(x); lows.append(low)  #@push
def pop():
    stack.pop(); lows.pop()            #@pop
def get_min():
    return lows[-1]                    #@min`,
  steps() {
    const st: number[] = [], lo: number[] = [], out: Step[] = [];
    const f = (note: string, tag: Step["tag"], at: string, ask?: Step["ask"]): Step => ({ note, tag, at, ask, hold: [{ kind: "stack", name: "numbers", items: st.map((v, i) => ({ v, s: i === st.length - 1 ? "cur" as const : undefined })) }, { kind: "stack", name: "smallest so far", items: lo.map((v, i) => ({ v, s: i === lo.length - 1 ? "hit" as const : undefined })) }] });
    out.push(f("Two stacks that grow and shrink together.", undefined, "push"));
    for (const x of [5, 3, 7, 2]) { st.push(x); lo.push(Math.min(x, lo[lo.length - 1] ?? Infinity)); out.push(f(`Push ${x}. The smallest number from here down is ${lo[lo.length - 1]}, so write that beside it.`, [`Push ${x}, smallest ${lo[lo.length - 1]}`, "cur"], "push")); }
    out.push(f("The smallest number is on top of the second stack. No searching.", [`Minimum: ${lo[lo.length - 1]}`, "hit"], "min", { q: "Now 2 is taken off. What is the smallest number then?", options: ["7", "5", "3"], answer: 2, why: "Beside 7 we wrote 3, the smallest at or below it." }));
    for (let i = 0; i < 2; i++) { const x = st.pop()!; lo.pop(); out.push(f(`Take ${x} off both stacks. The note beside the new top says ${lo[lo.length - 1]}: still correct, because it was written before ${x} arrived.`, [`Pop ${x}, smallest ${lo[lo.length - 1]}`, "cur"], "pop")); }
    out.push(f("Push, pop and minimum all take one step. The price is one extra number per item.", ["All in O(1)", "hit"], "min"));
    return out;
  },
};

const queueStacks: Algo = {
  title: "A queue made from two stacks",
  about: "A stack turns the order round. Pour it into a second stack and the order turns round again: the oldest item is on top.",
  key: [["cur", "just arrived"], ["front", "ready to leave"], ["hit", "leaves now"]],
  code: `
def push(x):
    inbox.append(x)              #@push
def pop():
    if not outbox:               #@pour
        while inbox:
            outbox.append(inbox.pop())
    return outbox.pop()          #@pop`,
  steps() {
    const a: string[] = [], b: string[] = [], out: Step[] = [], served: string[] = [];
    const f = (note: string, tag: Step["tag"], at: string, ask?: Step["ask"]): Step => ({ note, tag, at, ask, hold: [{ kind: "stack", name: "inbox", items: a.map((v) => ({ v })) }, { kind: "stack", name: "outbox", items: b.map((v) => ({ v, s: "front" as const })) }, { kind: "bag", name: "served, in order", items: served.map((v) => ({ v, s: "done" as const })) }] });
    const push = (x: string) => { a.push(x); out.push(f(`${x} arrives and goes into the inbox.`, [`${x} arrives`, "cur"], "push")); };
    const pop = (ask?: Step["ask"]) => {
      if (!b.length) {
        out.push(f(`Someone must leave: it should be ${a[0]}, who came first. But ${a[0]} is at the bottom of the inbox.`, ["Oldest is at the bottom", "bad"], "pour", ask));
        while (a.length) b.push(a.pop()!);
        out.push(f("Pour the whole inbox into the outbox, one by one. The order flips and the oldest is now on top.", ["Pour it over", "front"], "pour"));
      }
      const x = b.pop()!; served.push(x); out.push(f(`Take ${x} from the top of the outbox: first in, first out.`, [`${x} leaves`, "hit"], "pop"));
    };
    out.push(f("Both stacks are empty.", undefined, "push"));
    push("Ana"); push("Ben"); push("Cy");
    pop({ q: "How can we reach the bottom person?", options: ["Take the others out into a second stack", "It is impossible with stacks"], answer: 0, why: "Moving everything across turns the order round." });
    push("Dee"); pop(); pop(); pop();
    out.push(f("Each person moves at most twice: in, across, and out. So a pour now and then still means a small constant cost per person.", ["First in, first out", "hit"], "pop"));
    return out;
  },
};

const chain = (vals: string[], x0 = 40, y = 60, gap = 92): GNode[] => vals.map((v, i) => ({ id: v, x: x0 + i * gap, y, label: v }));

const listInsert: Algo = {
  title: "Insert and delete in a linked list",
  about: "Each node only knows the next one. To add or remove a node you change arrows; nothing else has to move.",
  key: [["cur", "node being changed"], ["hit", "new arrow"], ["bad", "removed"]],
  code: `
# insert X after B
X.next = B.next      #@a
B.next = X           #@b
# delete C, which comes after X
X.next = C.next      #@c`,
  steps() {
    const base = chain(["A", "B", "C", "D"], 40, 60, 130), X = { id: "X", x: 235, y: 150, label: "X", s: "cur" as S };
    const f = (note: string, tag: Step["tag"], at: string | undefined, nodes: GNode[], edges: GEdge[], ask?: Step["ask"]): Step => ({ note, tag, at, ask, graph: { nodes, edges } });
    const e = (a: string, b: string, s?: S): GEdge => ({ a, b, dir: true, s }), mark = (m: Record<string, S>) => base.map((n) => ({ ...n, s: m[n.id] }));
    return [
      f("Four nodes. To find C you must walk from A: there are no positions to jump to, as in an array.", undefined, undefined, base, [e("A", "B"), e("B", "C"), e("C", "D")]),
      f("We want X between B and C.", ["New node X", "cur"], undefined, [...mark({ B: "cur" }), X], [e("A", "B"), e("B", "C"), e("C", "D")], { q: "Which arrow must be set first?", options: ["B → X", "X → C"], answer: 1, why: "If B lets go of C first, nobody points at C any more and the rest of the list is lost." }),
      f("First point X at C. C now has two arrows coming in, and nothing is lost.", ["1. X → C", "hit"], "a", [...mark({ B: "cur" }), X], [e("A", "B"), e("B", "C"), e("X", "C", "hit"), e("C", "D")]),
      f("Then point B at X. X is now part of the list. Two arrows changed, however long the list is.", ["2. B → X", "hit"], "b", [...mark({ B: "cur" }), X], [e("A", "B"), e("B", "X", "hit"), e("X", "C"), e("C", "D")]),
      f("To delete C, let the node before it point past it.", ["Remove C", "bad"], "c", [...mark({ C: "bad" }), X], [e("A", "B"), e("B", "X"), e("X", "C", "dim"), e("C", "D", "dim"), e("X", "D", "hit")]),
      f("Nothing points at C any more, so it is gone. Changing arrows is quick; finding the right place is the slow part, because you have to walk there.", ["C is gone", "hit"], "c", [...mark({}).filter((n) => n.id !== "C"), { ...X, s: undefined }], [e("A", "B"), e("B", "X"), e("X", "D")]),
    ];
  },
};

const linkedReverse: Algo = {
  title: "Turn a linked list round",
  about: "Walk along the list and flip one arrow at a time. Before flipping, remember where the rest of the list starts.",
  key: [["front", "prev: already turned"], ["cur", "cur: flipping now"], ["done", "finished"]],
  code: `
prev, cur = None, head
while cur:
    nxt = cur.next      #@save
    cur.next = prev     #@flip
    prev, cur = cur, nxt  #@move
return prev             #@end`,
  steps() {
    const n = 5, out: Step[] = [], name = (i: number) => String(i + 1);
    const f = (note: string, tag: Step["tag"], at: string, flipped: number, cur: number, hot?: number, ask?: Step["ask"]): Step => ({ note, tag, at: at === "flip" ? ["flip", "move"] : at, ask, graph: {
      nodes: Array.from({ length: n }, (_, i): GNode => ({ id: name(i), x: 40 + i * 110, y: 60, label: name(i), s: i === cur ? "cur" : i === cur - 1 ? "front" : i < cur ? "done" : undefined, sub: i === cur ? "cur" : i === cur - 1 ? "prev" : i === cur + 1 && hot !== undefined ? "next" : undefined })),
      edges: Array.from({ length: n - 1 }, (_, i): GEdge => (i < flipped ? { a: name(i + 1), b: name(i), dir: true, s: i === hot ? "hit" : "done" } : { a: name(i), b: name(i + 1), dir: true, s: (at === "flip" && i === cur) || (at === "save" && i === cur - 1) ? "dim" : undefined })) } });
    out.push(f("All arrows point right. prev is empty and cur is the first node.", undefined, "save", 0, 0));
    for (let i = 0; i < n; i++) {
      out.push(f(`cur is ${i + 1}. Remember what comes next: ${i + 1 < n ? i + 2 : "nothing, this is the last node"}.`, ["Remember next", "cur"], "save", Math.max(0, i - 1), i, -1, i === 1 ? { q: "What happens if we flip the arrow without remembering next?", options: ["Nothing", "We lose the rest of the list"], answer: 1, why: "The arrow we overwrite is the only way to the remaining nodes." } : undefined));
      out.push(f(i ? `Flip the arrow: ${i + 1} now points back at ${i}. Then both pointers move one node on.` : "The first node now points at nothing: it will be the end. Then both pointers move on.", [i ? `${i + 1} → ${i}` : "1 becomes the end", "hit"], "flip", i, i, i - 1));
    }
    out.push(f("cur has run off the end, so prev is the new first node. One walk, three pointers, no second list.", ["Reversed", "hit"], "end", n - 1, n));
    return out;
  },
};

const floydCycle: Algo = {
  title: "The tortoise and the hare",
  about: "Does a list run in a circle? Send a slow walker (1 step) and a fast one (2 steps). In a circle the fast one catches the slow one.",
  key: [["cur", "slow"], ["front", "fast"], ["hit", "they meet"]],
  code: `
slow = fast = head
while True:
    slow = slow.next         #@run
    fast = fast.next.next
    if slow is fast: break   #@meet
p = head
while p is not slow:         #@find
    p, slow = p.next, slow.next
return p                     #@end`,
  steps() {
    const n = 9, entry = 3, next = (i: number) => (i === n - 1 ? entry : i + 1), out: Step[] = [];
    const pos = (i: number): [number, number] => { if (i < entry) return [40 + i * 95, 150]; const t = ((i - entry) / (n - entry)) * 2 * Math.PI; return [445 + 125 * Math.cos(Math.PI + t), 150 + 105 * Math.sin(Math.PI + t)]; };
    const edges: GEdge[] = Array.from({ length: n }, (_, i) => ({ a: String(i), b: String(next(i)), dir: true }));
    const f = (note: string, tag: Step["tag"], at: string, m: Record<number, [S, string]>, ask?: Step["ask"]): Step => ({ note, tag, at, ask, graph: { nodes: Array.from({ length: n }, (_, i): GNode => ({ id: String(i), x: pos(i)[0], y: pos(i)[1], label: String(i), s: m[i]?.[0], sub: m[i]?.[1] })), edges } });
    let s = 0, q = 0, step = 0;
    out.push(f("The last node points back to node 3. Without a map you cannot see that: you can only follow arrows.", undefined, "run", { 0: ["cur", "both"] }));
    do {
      s = next(s); q = next(next(q)); step++;
      out.push(f(s === q ? `Slow and fast stand on the same node, ${s}. That can only happen in a circle.` : `Slow walks 1 step to ${s}. Fast walks 2 steps to ${q}.`, s === q ? ["They meet: a circle", "hit"] : [`Step ${step}`, "cur"], s === q ? "meet" : "run", s === q ? { [s]: ["hit", "both"] } : { [s]: ["cur", "slow"], [q]: ["front", "fast"] },
        step === 3 ? { q: "Once both are in the circle, the gap between them…", options: ["gets 1 smaller each step", "gets bigger", "stays the same"], answer: 0, why: "Fast gains exactly one node per step, so it cannot jump over slow." } : undefined));
    } while (s !== q);
    let p = 0, m = s;
    out.push(f(`Now find where the circle starts. Put a walker P at the very beginning and leave slow where it is, on ${m}. Both now walk 1 step at a time.`, ["Where does it begin?", "front"], "find", { [p]: ["front", "P"], [m]: ["cur", "slow"] }, { q: "Where will they meet?", options: ["At node 6", "At node 3, the start of the circle", "Never"], answer: 1, why: "From the head to the circle is as far as from the meeting point round to the circle's start (give or take whole laps)." }));
    while (p !== m) { p = next(p); m = next(m); out.push(p === m ? f(`They meet on node ${p}: that is where the circle starts.`, [`Circle starts at ${p}`, "hit"], "end", { [p]: ["hit", "start"] }) : f(`One step each: P on ${p}, slow on ${m}.`, ["Same speed", "cur"], "find", { [p]: ["front", "P"], [m]: ["cur", "slow"] })); }
    return out;
  },
};

const lru: Algo = {
  title: "LRU cache: who gets thrown out?",
  about: "The cache has room for 3. A list keeps the people in order of last use, and a lookup table jumps straight to anyone's node. When it is full, the one at the back goes.",
  key: [["hit", "just used"], ["bad", "thrown out"], ["front", "next to go"]],
  code: `
def get(key):
    node = table[key]        #@find
    move node to the front   #@front
def put(key):
    if len(table) == 3:      #@full
        drop the node at the back
    add a new node at the front  #@add`,
  steps() {
    let order: string[] = []; const out: Step[] = [];
    const f = (note: string, tag: Step["tag"], at: string | string[], hot?: string, bad?: string, ask?: Step["ask"]): Step => {
      const show = bad ? [...order, bad] : order, keys = [...show].sort();
      const nodes: GNode[] = [...keys.map((k, i): GNode => ({ id: `k${k}`, x: 130 + i * 100, y: 30, label: k, s: k === hot ? "hit" : k === bad ? "bad" : undefined })), ...show.map((k, i): GNode => ({ id: `n${k}`, x: 130 + i * 100, y: 150, label: k, s: k === hot ? "hit" : k === bad ? "bad" : i === 2 ? "front" : undefined, sub: i === 0 ? "newest" : i === show.length - 1 ? "oldest" : undefined })), { id: "t1", x: 40, y: 30, label: "table", s: "dim" }, { id: "t2", x: 40, y: 150, label: "list", s: "dim" }];
      return { note, tag, at, ask, graph: { nodes, edges: [...show.map((k): GEdge => ({ a: `k${k}`, b: `n${k}`, dir: true, s: k === hot ? "hit" : k === bad ? "bad" : undefined })), ...show.slice(1).map((k, i): GEdge => ({ a: `n${show[i]}`, b: `n${k}`, s: k === bad ? "bad" : undefined }))] } };
    };
    const put = (k: string, ask?: Step["ask"]) => {
      if (order.length === 3) { const bad = order[2]; if (ask) out.push(f(`${k} wants to come in, but all 3 places are taken.`, ["Full", "bad"], "full", undefined, undefined, ask)); order = order.slice(0, 2); out.push(f(`${bad} has not been used for the longest time, so ${bad} goes. It is at the back of the list: no search needed.`, [`${bad} is thrown out`, "bad"], "full", undefined, bad)); }
      order = [k, ...order]; out.push(f(`${k} goes to the front, and the table gets an arrow to its node.`, [`Add ${k}`, "hit"], "add", k));
    };
    out.push({ note: "The cache starts empty, with room for three.", hold: [{ kind: "bag", name: "cache", items: [] }] });
    put("A"); put("B"); put("C");
    order = ["A", "C", "B"]; out.push(f("Someone asks for A. The table finds its node in one step, and the node moves to the front, because A is now the most recently used.", ["Use A", "hit"], ["find", "front"], "A"));
    put("D", { q: "Who has to go?", options: ["A, it came first", "B, unused for longest", "C, it came last"], answer: 1, why: "What counts is the last use. A was used a moment ago." });
    order = ["C", "D", "A"]; out.push(f("Someone asks for C: it moves to the front.", ["Use C", "hit"], ["find", "front"], "C"));
    put("E");
    out.push(f("Finding, moving and throwing out all take one step. The table finds, the list remembers the order. Neither could do it alone.", ["All in O(1)", "hit"], "add"));
    return out;
  },
};

const skipList: Algo = {
  title: "Skip list: motorway, main road, street",
  about: "A sorted list with express lanes above it. Drive along the top lane until the next exit would be too far, then go down one lane.",
  key: [["cur", "we are here"], ["bad", "too far"], ["done", "the way we came"], ["hit", "found"]],
  code: `
node = start of the top lane
while node:
    if node.next.value <= target:
        node = node.next     #@right
    else:
        node = node.down     #@down
return node.value == target  #@end`,
  steps() {
    const L = [[3, 6, 9, 12, 17, 19, 21, 25], [6, 12, 19, 25], [12, 25]], T = 21, out: Step[] = [], X = (v: number) => 95 + L[0].indexOf(v) * 68, Y = (l: number) => 30 + (2 - l) * 66;
    const seen: string[] = ["2:0"], hops = new Set<string>();
    const id = (l: number, v: number) => `${l}:${v}`;
    let l = 2, v = 0;
    const f = (note: string, tag: Step["tag"], at: string, bad?: string, found = false, ask?: Step["ask"]): Step => ({ note, tag, at, ask, graph: {
      nodes: L.flatMap((row, k): GNode[] => [{ id: id(k, 0), x: 30, y: Y(k), label: "go", s: k === l && v === 0 ? "cur" : seen.includes(id(k, 0)) ? "done" : undefined }, ...row.map((x): GNode => ({ id: id(k, x), x: X(x), y: Y(k), label: String(x), s: id(k, x) === bad ? "bad" : k === l && x === v ? (found ? "hit" : "cur") : seen.includes(id(k, x)) ? "done" : undefined }))]),
      edges: L.flatMap((row, k) => [0, ...row].flatMap((x, i, all): GEdge[] => [...(i + 1 < all.length ? [{ a: id(k, x), b: id(k, all[i + 1]), dir: true, s: hops.has(`${id(k, x)}>${id(k, all[i + 1])}`) ? "done" as const : undefined }] : []), ...(k > 0 ? [{ a: id(k, x), b: id(k - 1, x), s: hops.has(`${id(k, x)}>${id(k - 1, x)}`) ? "done" as const : "dim" as const }] : [])])) }, vars: { target: T } });
    out.push(f(`Look for ${T}. The bottom lane has every number, the lanes above only some of them. Start at the top.`, undefined, "right"));
    let steps = 0;
    for (;;) {
      const row = [0, ...L[l]], nx = row[row.indexOf(v) + 1];
      if (nx !== undefined && nx <= T) { const from = id(l, v); v = nx; hops.add(`${from}>${id(l, v)}`); seen.push(id(l, v)); steps++; out.push(f(v === T ? `${v} is what we are looking for.` : `${v} is not past ${T}, so drive there.`, v === T ? ["Found", "hit"] : [`On to ${v}`, "cur"], v === T ? "end" : "right", undefined, v === T)); if (v === T) break; }
      else {
        out.push(f(nx ? `The next stop is ${nx}: too far.` : "This lane ends here.", ["Too far", "bad"], "down", nx ? id(l, nx) : undefined, false, l === 2 ? { q: "What now?", options: ["Go back to the start", "Go down one lane"], answer: 1, why: `We know ${T} lies between ${v} and ${nx}. A lower lane has more stops in that gap.` } : undefined));
        if (l === 0) break;
        const from = id(l, v); l--; hops.add(`${from}>${id(l, v)}`); seen.push(id(l, v)); steps++; out.push(f(`Go down one lane at ${v || "the start"}.`, ["Down a lane", "front"], "down"));
      }
    }
    out.push(f(`${steps} moves instead of 7 on the bottom lane. With a million numbers it is about 40 instead of a million. New numbers toss a coin to decide how many lanes they get, so no rebuilding is needed.`, [`${steps} moves`, "hit"], "end", undefined, true));
    return out;
  },
};

export const STACK_LIST_ALGOS: Record<string, Algo> = { brackets, "mono-stack": monoStack, histogram, "min-stack": minStack, "queue-stacks": queueStacks, "list-insert": listInsert, "linked-reverse": linkedReverse, "floyd-cycle": floydCycle, "lru-cache": lru, "skip-list": skipList };
