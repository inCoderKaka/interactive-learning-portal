/** Arrays, pointers and windows. Every `steps()` runs the real algorithm, so pictures and captions cannot drift from the code. */
import { hi, span, type Algo, type Step } from "../types.ts";

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const s1 = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

const doubling: Algo = {
  title: "An array that grows by doubling",
  about: "An array is a fixed block of memory. When it is full, a bigger block is made and every item is copied over. Watch how rarely that happens.",
  key: [["cur", "just added"], ["front", "copied to the new block"], ["dim", "free space"]],
  code: `
def append(x):
    if size == capacity:            #@full
        new = [None] * (capacity * 2)  #@new
        copy every item to new      #@copy
        data = new
    data[size] = x                  #@write
    size += 1`,
  steps() {
    const out: Step[] = [];
    let cap = 1, size = 0, copies = 0;
    const cells = () => range(cap).map((i) => (i < size ? i + 1 : ""));
    const vars = () => ({ items: size, "room for": cap, "copies so far": copies, "copies per item": size ? (copies / size).toFixed(2) : "0" });
    out.push({ note: "The array has room for one item. Nothing is stored yet.", rows: [{ label: "memory", cells: cells(), hi: span(0, cap - 1, "dim") }], vars: vars() });
    for (let x = 1; x <= 9; x++) {
      if (size === cap) {
        const old = cap;
        out.push({ tag: ["Full: no room", "bad"], at: "full", note: `We want to add ${x}, but all ${s1(old, "place")} are taken. A block of memory cannot be stretched, so we need a new one.`, rows: [{ label: "memory", cells: cells(), hi: span(0, cap - 1, "bad") }], vars: vars(),
          ask: x === 5 ? { q: "How big should the new block be?", options: ["One place bigger", "Twice as big"], answer: 1, why: "One place bigger would mean copying everything again on the very next add. Doubling buys many cheap adds." } : undefined });
        cap *= 2; copies += size;
        out.push({ tag: [`Copy ${s1(size, "item")}`, "front"], at: ["new", "copy"], note: `Make a block twice as big (${cap} places) and copy ${s1(size, "item")} across. This is the slow step.`, rows: [{ label: "memory", cells: cells(), hi: { ...span(0, size - 1, "front"), ...span(size, cap - 1, "dim") } }], vars: vars() });
      }
      size++;
      out.push({ tag: ["Quick add", "cur"], at: "write", note: `Put ${x} in the next free place. One step, no copying.`, rows: [{ label: "memory", cells: cells(), hi: { [size - 1]: "cur", ...span(size, cap - 1, "dim") } }], vars: vars() });
    }
    out.push({ tag: ["Cheap on average", "hit"], note: `${size} adds needed ${copies} copies in total: fewer than two for each item. A slow add is always paid for by the many quick ones before it. That is what "amortised O(1)" means: constant time on average over a run of adds.`, rows: [{ label: "memory", cells: cells(), hi: { ...span(0, size - 1, "done"), ...span(size, cap - 1, "dim") } }], vars: vars() });
    return out;
  },
};

const letterCount: Algo = {
  title: "Are they anagrams? Count the letters",
  about: "Two words are anagrams if they use the same letters the same number of times. Count up with the first word, down with the second.",
  key: [["cur", "letter being counted"], ["bad", "not zero"], ["done", "back to zero"]],
  code: `
count = {}
for c in "listen":
    count[c] += 1     #@up
for c in "silent":
    count[c] -= 1     #@down
return all counts are 0  #@end`,
  steps() {
    const a = [..."listen"], b = [..."silent"], ks = [...new Set(a)], c: Record<string, number> = Object.fromEntries(ks.map((k) => [k, 0])), out: Step[] = [];
    const f = (note: string, tag: Step["tag"], at: string, i: number, j: number, k?: string): Step => ({ note, tag, at,
      rows: [{ label: "word 1", cells: a, hi: i >= 0 ? { ...span(0, i - 1, "dim"), [i]: "cur" } : span(0, 5, "dim") }, { label: "word 2", cells: b, hi: j >= 0 ? { ...span(0, j - 1, "dim"), [j]: "cur" } : j === -2 ? span(0, 5, "dim") : {} }],
      bars: { vals: ks.map((q) => c[q]), below: ks, hi: hi(ks.map((q, z) => [z, q === k ? "cur" : c[q] ? "bad" : i < 0 ? "done" : undefined])), level: { y: 1.15, label: "" } } });
    out.push({ ...f("Keep one counter for every letter. All start at 0.", ["Start at zero"], "up", -1, -1), rows: [{ label: "word 1", cells: a }, { label: "word 2", cells: b }] });
    a.forEach((x, i) => { c[x]++; out.push(f(`Word 1 has a "${x}": its counter goes up to ${c[x]}.`, [`${x} + 1`, "cur"], "up", i, -1, x)); });
    b.forEach((x, j) => { c[x]--; out.push(f(`Word 2 has a "${x}": its counter goes down to ${c[x]}.`, [`${x} − 1`, "cur"], "down", -1, j, x)); });
    out.push(f("Every counter is back at 0, so both words used exactly the same letters. Two passes over the words, no sorting needed.", ["All zero: anagrams", "hit"], "end", -1, -2));
    out.forEach((s) => { if (s.bars) delete s.bars.level; });
    return out;
  },
};

const rangeSum: Algo = {
  title: "Prefix sums: any range in one subtraction",
  about: "Write down the running total once. After that, the sum of any stretch is one total minus another.",
  key: [["cur", "being added"], ["hit", "the stretch we want"], ["front", "total to take"], ["bad", "total to remove"]],
  code: `
total = [0]
for x in nums:
    total.append(total[-1] + x)  #@build

def range_sum(l, r):
    return total[r + 1] - total[l]  #@query`,
  steps() {
    const a = [3, 1, 4, 2, 5, 2], P = [0], out: Step[] = [];
    out.push({ note: "Start the list of totals with 0: the sum of no numbers at all.", rows: [{ label: "nums", cells: a, idx: true }, { label: "total", cells: P }] });
    a.forEach((x, i) => { P.push(P[i] + x); out.push({ tag: [`${P[i]} + ${x} = ${P[i + 1]}`, "cur"], at: "build", note: `Add nums[${i}] to the last total. total[${i + 1}] is the sum of the first ${s1(i + 1, "number")}.`, rows: [{ label: "nums", cells: a, hi: { ...span(0, i - 1, "dim"), [i]: "cur" }, idx: true }, { label: "total", cells: [...P], hi: { [i + 1]: "cur" }, idx: true }] }); });
    for (const [l, r] of [[2, 4], [1, 5]]) {
      const base = { rows: [{ label: "nums", cells: a, hi: span(l, r, "hit"), idx: true, range: [l, r] as [number, number] }, { label: "total", cells: P, hi: { [r + 1]: "front" as const, [l]: "bad" as const }, idx: true }], at: "query" };
      out.push({ ...base, tag: [`Sum from ${l} to ${r}?`, "front"], note: `We want nums[${l}] to nums[${r}]. total[${r + 1}] = ${P[r + 1]} counts everything up to there, but also the part before ${l}, which adds up to total[${l}] = ${P[l]}.`, ask: l === 2 ? { q: "So the answer is…", options: [`${P[r + 1]} − ${P[l]}`, `${P[r + 1]} − ${P[r]}`, `${P[r + 1]} + ${P[l]}`], answer: 0, why: "Take the total up to the end and remove what came before the start." } : undefined });
      out.push({ ...base, tag: [`${P[r + 1]} − ${P[l]} = ${P[r + 1] - P[l]}`, "hit"], note: `Subtract: ${P[r + 1] - P[l]}. Check: ${a.slice(l, r + 1).join(" + ")} = ${P[r + 1] - P[l]}. One subtraction, however long the stretch is.` });
    }
    return out;
  },
};

const prefixSum: Algo = {
  title: "Count stretches that add up to k",
  about: "Count the stretches of the array that sum to 3. If the running total is now T, a stretch ending here works when an earlier running total was T − 3.",
  key: [["cur", "now"], ["hit", "a stretch ends here"], ["dim", "already read"]],
  code: `
seen = {0: 1}
total = count = 0
for x in nums:
    total += x              #@add
    count += seen[total - k]  #@look
    seen[total] += 1        #@save`,
  steps() {
    const a = [1, 2, 1, -1, 3, -2, 2], k = 3, out: Step[] = [], seen = new Map<number, number>([[0, 1]]);
    let pre = 0, ans = 0;
    const hold = (hot?: number): Step["hold"] => [{ kind: "map", name: "totals seen", hint: "total × times", items: [...seen].map(([p, c]) => ({ v: `${p} × ${c}`, s: p === hot ? "hit" : undefined })) }];
    out.push({ note: "Remember every running total we have seen. Before reading anything the total is 0, so 0 has been seen once.", rows: [{ label: "nums", cells: a, idx: true }], hold: hold(), vars: { total: 0, count: 0 } });
    a.forEach((x, i) => {
      pre += x;
      const need = pre - k, got = seen.get(need) ?? 0;
      ans += got;
      out.push({ tag: got ? [`Found ${s1(got, "stretch").replace("stretchs", "stretches")}`, "hit"] : ["No match", "cur"], at: ["add", "look", "save"], note: `Running total: ${pre}. A stretch ending here sums to 3 if some earlier total was ${pre} − 3 = ${need}. ${got ? `We have seen ${need} ${got === 1 ? "once" : got === 2 ? "twice" : `${got} times`}, so ${got === 1 ? "one stretch ends" : `${got} stretches end`} here.` : `We have never seen ${need}.`}`,
        rows: [{ label: "nums", cells: a, hi: { ...span(0, i - 1, "dim"), [i]: got ? "hit" : "cur" }, idx: true }], hold: hold(need), vars: { total: pre, "looking for": need, count: ans } });
      seen.set(pre, (seen.get(pre) ?? 0) + 1);
    });
    out.push({ tag: [`${ans} stretches`, "hit"], note: `Done in one pass: ${ans} stretches add up to 3. It works with negative numbers too, where a sliding window would not.`, rows: [{ label: "nums", cells: a, hi: span(0, 6, "done"), idx: true }], hold: hold(), vars: { count: ans } });
    return out;
  },
};

const kadane: Algo = {
  title: "Kadane: the best stretch so far",
  about: "Find the stretch with the largest sum. At each number there is one choice: carry on with the stretch behind you, or drop it and start fresh here.",
  key: [["cur", "current stretch"], ["bad", "dropped: it only hurts"], ["done", "best stretch"]],
  code: `
best = here = nums[0]
for x in nums[1:]:
    here = max(x, here + x)   #@pick
    best = max(best, here)    #@best`,
  steps() {
    const a = [-2, 1, -3, 4, -1, 2, 1, -5, 4], out: Step[] = [];
    let here = a[0], st = 0, best = a[0], bl = 0, br = 0;
    out.push({ note: "Bars above the line are positive, bars below are negative. Start with the first number.", bars: { vals: a, hi: { 0: "cur" } }, vars: { "sum of this stretch": here, best } });
    for (let i = 1; i < a.length; i++) {
      const x = a[i], was = here, fresh = x > here + x;
      const ask = i === 3 ? { q: `The stretch behind sums to ${was}. Next number: ${x}. What now?`, options: ["Carry on: add it", "Start fresh here"], answer: fresh ? 1 : 0, why: "A negative sum behind you can only make the total smaller." } : undefined;
      if (ask) out.push({ note: `Next number: ${x}. The stretch so far sums to ${was}.`, ask, bars: { vals: a, hi: { ...span(st, i - 1, "cur") }, ptr: { x: i } }, vars: { "sum of this stretch": was, best }, at: "pick" });
      here = fresh ? x : here + x; const old = st; if (fresh) st = i;
      const better = here > best; if (better) { best = here; bl = st; br = i; }
      out.push({ tag: fresh ? ["Drop it, start fresh", "bad"] : better ? ["New best", "hit"] : ["Carry on", "cur"], at: better ? ["pick", "best"] : "pick", note: fresh ? `Behind us: ${was}. Adding a negative sum to ${x} makes it worse, so we drop it and start again at ${x}.` : `Behind us: ${was}. It is not negative, so keep it: ${was} ${x < 0 ? "−" : "+"} ${Math.abs(x)} = ${here}.${better ? " The best so far." : ""}`,
        bars: { vals: a, hi: { ...(fresh ? span(old, i - 1, "bad") : {}), ...span(st, i, "cur") } }, vars: { "sum of this stretch": here, best } });
    }
    out.push({ tag: [`Best sum: ${best}`, "hit"], note: `The best stretch is ${a.slice(bl, br + 1).join(", ")} with sum ${best}. One pass, two numbers of memory.`, bars: { vals: a, hi: span(bl, br, "done") }, vars: { best } });
    return out;
  },
};

const twoPointers: Algo = {
  title: "Two pointers closing in: which walls hold the most water?",
  about: "Pick two walls. The water is as high as the shorter wall and as wide as the gap. Start with the widest gap and always move the shorter wall inwards.",
  key: [["cur", "chosen walls"], ["bad", "shorter wall: it moves"], ["dim", "ruled out"]],
  code: `
l, r = 0, len(h) - 1
while l < r:
    water = min(h[l], h[r]) * (r - l)  #@area
    best = max(best, water)
    if h[l] < h[r]: l += 1   #@left
    else: r -= 1             #@right`,
  steps() {
    const h = [1, 8, 6, 2, 5, 4, 8, 3, 7], out: Step[] = [];
    let l = 0, r = 8, best = 0, bl = 0, br = 8;
    while (l < r) {
      const low = Math.min(h[l], h[r]), area = low * (r - l), better = area > best, left = h[l] < h[r];
      if (l === 1 && r === 8) out.push({ note: `The walls are ${h[l]} and ${h[r]}. One of them has to move inwards.`, at: ["left", "right"], bars: { vals: h, hi: { ...span(0, l - 1, "dim"), [l]: "cur", [r]: "cur" }, ptr: { l, r }, box: [{ from: l, to: r, h: low, mid: true, label: `${area}` }] }, vars: { best }, ask: { q: "Which wall should move?", options: ["The left one (8)", "The right one (7)"], answer: 1, why: "The shorter wall sets the water level. Keeping it and narrowing the gap can only lose water." } });
      if (better) { best = area; bl = l; br = r; }
      out.push({ tag: better ? [`New best: ${area}`, "hit"] : [`Only ${area}`, "cur"], at: ["area", left ? "left" : "right"], note: `Height ${low} (the shorter wall) × width ${r - l} = ${area}. Now move the ${left ? "left" : "right"} wall: it is ${h[l] === h[r] ? "no taller than the other" : "the shorter one"}, and with a narrower gap it can never hold more than this.`,
        bars: { vals: h, hi: { ...span(0, l - 1, "dim"), ...span(r + 1, 8, "dim"), [l]: left ? "bad" : "cur", [r]: left ? "cur" : "bad" }, ptr: { l, r }, box: [{ from: l, to: r, h: low, mid: true, label: `${area}` }] }, vars: { best } });
      if (left) l++; else r--;
    }
    out.push({ tag: [`Best: ${best}`, "hit"], note: `The pointers met. Best: ${best}, between the walls at ${bl} and ${br}. Each step ruled out one wall, so ${h.length - 1} steps were enough instead of trying all 36 pairs.`, bars: { vals: h, hi: { [bl]: "done", [br]: "done" }, box: [{ from: bl, to: br, h: Math.min(h[bl], h[br]), mid: true, label: `${best}` }] }, vars: { best } });
    return out;
  },
};

const moveZeroes: Algo = {
  title: "Reader and writer: move zeroes to the end",
  about: "Two pointers walk the same way. The reader looks at every number. The writer marks the place where the next non-zero belongs.",
  key: [["cur", "reader"], ["done", "finished part"], ["front", "zeroes in between"]],
  code: `
write = 0
for read in range(len(a)):
    if a[read] != 0:            #@check
        a[write], a[read] = a[read], a[write]  #@swap
        write += 1`,
  steps() {
    const a = [0, 1, 0, 3, 12, 0, 5], out: Step[] = [];
    let w = 0;
    const f = (note: string, tag: Step["tag"], at: string, r: number): Step => ({ note, tag, at, rows: [{ cells: [...a], hi: { ...span(0, w - 1, "done"), ...span(w, r - 1, "front"), ...(r < a.length ? { [r]: "cur" as const } : {}) }, ptr: r < a.length ? { write: w, read: r } : { write: w }, idx: true }] });
    out.push(f("Everything left of the writer is finished. At the start that is nothing.", undefined, "check", 0));
    for (let r = 0; r < a.length; r++) {
      if (a[r] === 0) out.push(f("The reader sees a 0. Skip it: the writer stays where it is.", ["Zero: skip", "front"], "check", r));
      else {
        const x = a[r], same = w === r;
        out.push(f(`The reader sees ${x}. It belongs at the writer's place, ${w}.`, [`Keep ${x}`, "cur"], "check", r));
        [a[w], a[r]] = [a[r], a[w]]; w++;
        out.push(f(same ? "It is already in place." : `Swap them. ${x} moves forward and the 0 moves back. The writer takes one step.`, ["Swapped", "done"], "swap", r));
      }
    }
    out.push(f("The reader has reached the end. All zeroes are at the back, the others kept their order, and no second array was needed.", ["Done", "hit"], "check", a.length));
    return out;
  },
};

const mergeTwo: Algo = {
  title: "Merge two sorted lists",
  about: "Both lists are sorted, so the smallest number left is always at the front of one of them. Compare the two fronts and take the smaller.",
  key: [["cur", "the two fronts"], ["hit", "taken"], ["dim", "used up"]],
  code: `
while i < len(a) and j < len(b):
    if a[i] <= b[j]:        #@cmp
        out.append(a[i]); i += 1  #@a
    else:
        out.append(b[j]); j += 1  #@b
out += a[i:] + b[j:]        #@rest`,
  steps() {
    const a = [1, 4, 6, 9], b = [2, 3, 7, 8, 10], res: number[] = [], out: Step[] = [];
    let i = 0, j = 0;
    const f = (note: string, tag: Step["tag"], at: string | string[], last = false, win?: "a" | "b"): Step => ({ note, tag, at, rows: [
      { label: "a", cells: a, hi: { ...span(0, i - 1, "dim"), ...(i < a.length ? { [i]: win === "a" ? "hit" as const : "cur" as const } : {}) }, ptr: i < a.length ? { i } : {} },
      { label: "b", cells: b, hi: { ...span(0, j - 1, "dim"), ...(j < b.length ? { [j]: win === "b" ? "hit" as const : "cur" as const } : {}) }, ptr: j < b.length ? { j } : {} },
      { label: "result", cells: [...a, ...b].map((_, k) => res[k] ?? ""), hi: { ...span(0, res.length - 1, "done"), ...span(res.length, 8, "dim"), ...(last ? { [res.length - 1]: "hit" as const } : {}) } }] });
    out.push(f("Point at the front of each list.", undefined, "cmp"));
    while (i < a.length && j < b.length) {
      const x = a[i], y = b[j], A = x <= y;
      out.push(f(`Compare ${x} and ${y}. ${Math.min(x, y)} is smaller, and nothing later in either list can be smaller still.`, [`${Math.min(x, y)} wins`, "hit"], ["cmp", A ? "a" : "b"], false, A ? "a" : "b"));
      res.push(A ? x : y); if (A) i++; else j++;
    }
    const rest = [...a.slice(i), ...b.slice(j)];
    out.push(f("One list is empty. What is left in the other is already sorted, so it can be copied straight over.", ["One side is empty", "front"], "rest"));
    res.push(...rest); i = a.length; j = b.length;
    out.push(f("Merged. Each number was looked at once, so the work grows with the total length.", ["Merged", "hit"], "rest"));
    return out;
  },
};

const dutchFlag: Algo = {
  title: "Sort 0s, 1s and 2s in one pass",
  about: "Three pointers split the array into four parts: finished 0s, finished 1s, not looked at yet, finished 2s. Every step shrinks the unknown part.",
  key: [["done", "0s"], ["front", "1s"], ["cur", "looking at"], ["bad", "2s"]],
  code: `
while mid <= hi:
    if a[mid] == 0:      #@zero
        swap a[lo], a[mid]; lo += 1; mid += 1
    elif a[mid] == 1:    #@one
        mid += 1
    else:                #@two
        swap a[mid], a[hi]; hi -= 1`,
  steps() {
    const a = [2, 0, 2, 1, 1, 0, 2, 0], out: Step[] = [];
    let lo = 0, mid = 0, h = 7, asked = false;
    const f = (note: string, tag?: Step["tag"], at?: string, ask?: Step["ask"]): Step => ({ note, tag, at, ask, rows: [{ cells: [...a], hi: { ...span(0, lo - 1, "done"), ...span(lo, mid - 1, "front"), ...span(h + 1, 7, "bad"), ...(mid <= h ? { [mid]: "cur" as const } : {}) }, ptr: { lo, mid, hi: h }, idx: true }], vars: { "still unknown": Math.max(0, h - mid + 1) } });
    out.push(f("Nothing is sorted yet: the whole array is unknown."));
    while (mid <= h) {
      if (a[mid] === 0) { out.push(f("A 0. Swap it to the end of the 0s at lo, then move lo and mid on.", ["0 goes left", "done"], "zero")); [a[lo], a[mid]] = [a[mid], a[lo]]; lo++; mid++; }
      else if (a[mid] === 1) { out.push(f("A 1. It is already in the right part, so just move on.", ["1 stays", "front"], "one")); mid++; }
      else {
        out.push(f("A 2. Swap it with the number at hi and shrink hi.", ["2 goes right", "bad"], "two", asked ? undefined : { q: "After this swap, does mid move on?", options: ["Yes", "No"], answer: 1, why: "The number that comes back from hi has not been looked at yet. mid must check it first." }));
        asked = true; [a[mid], a[h]] = [a[h], a[mid]]; h--;
      }
    }
    out.push(f("Nothing unknown is left, so the array is sorted. Each step removed one unknown number: one pass.", ["Sorted", "hit"]));
    return out;
  },
};

const fixedWindow: Algo = {
  title: "Fixed window: biggest sum of any 3 in a row",
  about: "Neighbouring windows share almost all their numbers. So don't add them up again: put the new number in, take the old one out.",
  key: [["cur", "in the window"], ["hit", "comes in"], ["bad", "goes out"], ["done", "best window"]],
  code: `
total = sum(a[:3])            #@first
best = total
for r in range(3, len(a)):
    total += a[r] - a[r - 3]  #@slide
    best = max(best, total)   #@best`,
  steps() {
    const a = [2, 1, 5, 1, 3, 2, 8, 1], k = 3, out: Step[] = [];
    let t = 8, best = 8, bi = 0;
    out.push({ tag: ["2 + 1 + 5 = 8", "cur"], at: "first", note: "Add up the first three numbers. This is the only time we add a whole window.", bars: { vals: a, hi: span(0, 2, "cur"), box: [{ from: 0, to: 2 }] }, vars: { sum: t, best } });
    for (let r = k; r < a.length; r++) {
      const was = t; t += a[r] - a[r - k]; const better = t > best; if (better) { best = t; bi = r - k + 1; }
      out.push({ tag: [`${was} − ${a[r - k]} + ${a[r]} = ${t}`, better ? "hit" : "cur"], at: better ? ["slide", "best"] : "slide", note: `Slide one place. ${a[r - k]} goes out on the left and ${a[r]} comes in on the right. The middle two stay, so we don't touch them.${better ? " A new best." : ""}`,
        bars: { vals: a, hi: { ...span(r - k + 1, r - 1, "cur"), [r - k]: "bad", [r]: "hit" }, box: [{ from: r - k + 1, to: r }] }, vars: { sum: t, best } });
    }
    out.push({ tag: [`Best: ${best}`, "hit"], note: `The best three in a row are ${a.slice(bi, bi + 3).join(", ")}. Each slide costs two operations, whether the window holds 3 numbers or 3,000.`, bars: { vals: a, hi: span(bi, bi + 2, "done"), box: [{ from: bi, to: bi + 2, s: "done" }] }, vars: { best } });
    return out;
  },
};

const slidingWindow: Algo = {
  title: "Stretchy window: longest part without a repeat",
  about: "The right side always moves on by one. When a letter appears twice in the window, the left side moves until the repeat is gone.",
  key: [["cur", "in the window"], ["bad", "the repeated letter"], ["dim", "left behind"]],
  code: `
l = best = 0
for r, c in enumerate(s):
    window.add(c)              #@grow
    while c is in window twice:  #@dup
        window.remove(s[l]); l += 1  #@shrink
    best = max(best, r - l + 1)  #@best`,
  steps() {
    const s = [..."abcabdbe"], out: Step[] = [], cnt: Record<string, number> = {};
    let l = 0, best = 0, bl = 0, asked = false;
    for (let r = 0; r < s.length; r++) {
      const c = s[r]; cnt[c] = (cnt[c] ?? 0) + 1;
      if (cnt[c] > 1) {
        const first = s.indexOf(c, l);
        out.push({ tag: [`"${c}" again!`, "bad"], at: ["grow", "dup"], note: `"${c}" comes in, but the window already holds one. The window breaks the rule.`, rows: [{ cells: s, hi: { ...span(0, l - 1, "dim"), ...span(l, r, "cur"), [r]: "bad", [first]: "bad" }, ptr: { l, r }, range: [l, r], idx: true }], vars: { best },
          ask: asked ? undefined : { q: "How do we repair it?", options: ["Start a new window from scratch", "Move the left side past the first copy"], answer: 1, why: "Everything after the first copy is still free of repeats, so we keep it." } });
        asked = true;
        while (cnt[c] > 1) { cnt[s[l]]--; l++; }
        out.push({ tag: ["Shrink from the left", "front"], at: "shrink", note: `Move the left side to ${l}, just past the first "${c}". The window is fine again: "${s.slice(l, r + 1).join("")}".`, rows: [{ cells: s, hi: { ...span(0, l - 1, "dim"), ...span(l, r, "cur") }, ptr: { l, r }, range: [l, r], idx: true }], vars: { best } });
      } else {
        const len = r - l + 1, better = len > best; if (better) { best = len; bl = l; }
        out.push({ tag: better ? [`New best: ${len}`, "hit"] : [`Length ${len}`, "cur"], at: ["grow", "best"], note: `"${c}" comes in. No repeats in "${s.slice(l, r + 1).join("")}", length ${len}.`, rows: [{ cells: s, hi: { ...span(0, l - 1, "dim"), ...span(l, r, "cur") }, ptr: { l, r }, range: [l, r], idx: true }], vars: { best } });
      }
    }
    out.push({ tag: [`Longest: ${best}`, "hit"], note: `The longest part without a repeat has ${best} letters: "${s.slice(bl, bl + best).join("")}". Each letter enters once and leaves at most once, so it is still one pass.`, rows: [{ cells: s, hi: span(bl, bl + best - 1, "done"), range: [bl, bl + best - 1], idx: true }], vars: { best } });
    return out;
  },
};

const monoDeque: Algo = {
  title: "The biggest number in every window",
  about: "Keep a line of numbers that could still become the maximum. A new number pushes out every smaller one in front of it, so the first in line is always the biggest.",
  key: [["cur", "just came in"], ["front", "waiting in line"], ["hit", "the maximum"], ["bad", "sent home"]],
  code: `
for r, x in enumerate(a):
    while line and a[line[-1]] <= x:  #@push
        line.pop()
    line.append(r)                    #@add
    if line[0] <= r - 3:              #@old
        line.popleft()
    if r >= 2: out.append(a[line[0]])  #@max`,
  steps() {
    const a = [4, 3, 1, 2, 5, 3, 6], k = 3, out: Step[] = [], dq: number[] = [], res: number[] = [];
    let asked = false;
    const f = (note: string, tag: Step["tag"], at: string | string[], i: number, gone: number[] = [], top = false, ask?: Step["ask"]): Step => ({ note, tag, at, ask,
      rows: [{ cells: a, hi: { ...hi(dq.map((j) => [j, "front"])), ...(i >= 0 ? { [i]: "cur" as const } : {}), ...hi(gone.map((j) => [j, "bad"])), ...(top ? { [dq[0]]: "hit" as const } : {}) }, range: i >= 0 ? [Math.max(0, i - k + 1), i] : undefined, idx: true }],
      hold: [{ kind: "queue", name: "line", hint: "biggest first", items: dq.map((j, z) => ({ v: a[j], s: z === 0 && top ? "hit" : undefined })) }, { kind: "bag", name: "answers", items: res.map((v) => ({ v, s: "done" as const })) }] });
    out.push(f("The window covers 3 numbers. The line is empty.", undefined, "push", -1));
    a.forEach((x, i) => {
      const gone: number[] = [];
      while (dq.length && a[dq[dq.length - 1]] <= x) gone.push(dq.pop()!);
      const names = gone.map((j) => a[j]).join(" and ");
      dq.push(i);
      out.push(f(gone.length ? `${x} arrives. ${names} ${gone.length > 1 ? "are" : "is"} smaller and will leave the window earlier, so ${gone.length > 1 ? "they" : "it"} can never be the maximum again. Send ${gone.length > 1 ? "them" : "it"} home.` : `${x} arrives. Everyone in front is bigger, so ${x} waits behind them: it may be the maximum later.`, gone.length ? [`${x} pushes out ${names}`, "bad"] : [`${x} joins the line`, "cur"], ["push", "add"], i, gone, false,
        gone.length >= 2 && !asked ? (asked = true, { q: `Why may we forget ${names} for good?`, options: ["The window is full", `${x} is bigger and stays longer`, "They are small"], answer: 1, why: "Any later window that still holds them also holds the bigger, newer number." }) : undefined));
      if (dq[0] <= i - k) { const e = dq.shift()!; out.push(f(`The window has moved past position ${e}, so ${a[e]} leaves the front of the line.`, [`${a[e]} is too old`, "bad"], "old", i, [e])); }
      if (i >= k - 1) { res.push(a[dq[0]]); out.push(f(`The first in line is the biggest of this window: ${a[dq[0]]}.`, [`Maximum: ${a[dq[0]]}`, "hit"], "max", i, [], true)); }
    });
    out.push(f("Every number joins the line once and leaves once, so the work is one pass however wide the window is.", ["One pass", "hit"], "max", -1));
    return out;
  },
};

export const ARRAY_ALGOS: Record<string, Algo> = { "array-doubling": doubling, "letter-count": letterCount, "range-sum": rangeSum, "prefix-sum": prefixSum, kadane, "two-pointers": twoPointers, "move-zeroes": moveZeroes, "merge-two": mergeTwo, "dutch-flag": dutchFlag, "fixed-window": fixedWindow, "sliding-window": slidingWindow, "mono-deque": monoDeque };
