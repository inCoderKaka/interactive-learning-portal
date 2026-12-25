/** Step pictures for AI, web and design pages: the same player, fewer loops, more "what happens when". */
import { hi, span, type Algo, type GEdge, type GNode, type S, type Step } from "../types.ts";

type F = { note: string; tag?: Step["tag"]; at?: Step["at"]; ask?: Step["ask"] };
const r2 = (x: number) => Math.round(x * 100) / 100;

const splitData: Algo = {
  title: "Which data may the model see?",
  about: "12 weeks of data. Learn from some weeks, check on others. The check only means something if the model has not seen those weeks, and, for data with dates, if they lie after everything it learned from.",
  key: [["done", "learn from"], ["front", "check on (validation)"], ["hit", "final exam (test)"], ["bad", "leak"]],
  steps() {
    const f = (o: F, rows: [string, (S | undefined)[]][]): Step => ({ ...o, grid: { colH: Array.from({ length: 12 }, (_, i) => String(i + 1)), rowH: rows.map((r) => r[0]), cells: rows.map(([, s]) => s.map((x) => ({ done: "L", front: "C", hit: "T", bad: "!" } as Record<string, string>)[x ?? ""] ?? "")), s: rows.map((r) => r[1]) } });
    const m = (a: string): (S | undefined)[] => [...a].map((c) => ({ L: "done", C: "front", T: "hit", X: "bad", ".": "dim" } as Record<string, S>)[c]);
    return [
      f({ note: "Three jobs, three separate parts. Learn from weeks 1 to 8, compare models on 9 and 10, and open weeks 11 and 12 once, at the very end." }, [["simple", m("LLLLLLLLCCTT")]]),
      f({ note: "Two weeks are a small sample. The result may be luck. So take turns: each part is the check once, and we average the results. That is k-fold cross-validation.", tag: ["Take turns", "front"] }, [["round 1", m("CCLLLLLLLLTT")], ["round 2", m("LLCCLLLLLLTT")], ["round 3", m("LLLLCCLLLLTT")], ["round 4", m("LLLLLLCCLLTT")], ["round 5", m("LLLLLLLLCCTT")]]),
      f({ note: "Now suppose we predict next week's sales. Look at round 1 again.", ask: { q: "What is wrong with learning from weeks 3 to 10 and checking on 1 and 2?", options: ["Too little data", "The model has seen the future"], answer: 1, why: "In real life, week 3 does not exist yet when you predict week 2." } }, [["round 1", m("CCLLLLLLLLTT")]]),
      f({ note: "It learned from later weeks and is asked about earlier ones. Prices, trends and holidays give the answer away. The score looks great and falls apart in real use.", tag: ["Leak from the future", "bad"] }, [["round 1", m("CCXXXXXXXXTT")]]),
      f({ note: "With dates, always check on what comes after. Learn from the past, check on the next weeks, then move on.", tag: ["Rolling forward", "done"] }, [["round 1", m("LLLLCC....TT")], ["round 2", m("LLLLLLCC..TT")], ["round 3", m("LLLLLLLLCCTT")]]),
      f({ note: "If a value needs days to be known, for example whether an order was returned, leave a gap as well. Only at the very end open the last two weeks, once. If you change something afterwards, they are no longer an exam.", tag: ["Now the exam", "hit"] }, [["final", m("LLLLLLLLLLTT")]]),
    ];
  },
};

const maeRmse: Algo = {
  title: "Two ways to add up mistakes",
  about: "A model predicts delivery times. The bars show by how many minutes it was off. MAE is the plain average. RMSE squares each mistake first, so one big mistake weighs far more.",
  key: [["cur", "mistake in minutes"], ["bad", "one very bad day"]],
  steps() {
    const f = (o: F, e: number[], h: Record<number, S>, show = true): Step => { const mae = e.reduce((a, b) => a + b, 0) / e.length, rm = Math.sqrt(e.reduce((a, b) => a + b * b, 0) / e.length); return { ...o, bars: { vals: e, hi: h, below: ["Mo", "Tu", "We", "Th", "Fr"], level: show ? { y: mae, label: `MAE ${r2(mae)}` } : undefined }, vars: show ? { MAE: r2(mae), RMSE: r2(rm) } : undefined }; };
    const a = [1, 2, 1, 2, 1], b = [1, 2, 1, 2, 10], all = span(0, 4, "cur");
    return [
      f({ note: "Five deliveries, off by 1 or 2 minutes." }, a, all, false),
      f({ note: "MAE: (1 + 2 + 1 + 2 + 1) ÷ 5 = 1.4 minutes. RMSE: square, average, take the root: 1.48. Nearly the same, because all mistakes are about the same size.", tag: ["1.4 and 1.48", "cur"] }, a, all),
      f({ note: "On Friday the model is off by 10 minutes.", ask: { q: "Which number jumps more?", options: ["MAE", "RMSE"], answer: 1, why: "10 counts as 10 in one and as 100 in the other." } }, b, { ...all, 4: "bad" }, false),
      f({ note: "MAE rises to 3.2, RMSE to 4.69. 100 of the 110 squared minutes come from Friday alone.", tag: ["3.2 and 4.69", "bad"] }, b, { ...all, 4: "bad" }),
      f({ note: "Which one is right? Ask what a mistake costs. If 10 minutes late is just ten times as annoying as 1, use MAE. If it loses the customer, use RMSE, or count how often you are later than promised.", tag: ["Cost decides", "hit"] }, b, { ...all, 4: "bad" }),
    ];
  },
};

const trainLoop: Algo = {
  title: "One lap of the training loop",
  about: "The smallest model there is: prediction = w × 2. The right answer is 6, so w should become 3. Follow one lap, then see what happens if you forget to clear the old gradient.",
  key: [["cur", "just computed"], ["front", "used for it"], ["bad", "wrong"], ["hit", "better"]],
  code: `
pred = model(x)            #@forward
loss = (pred - y) ** 2     #@loss
opt.zero_grad()            #@zero
loss.backward()            #@back
opt.step()                 #@step`,
  steps() {
    const C = ["w", "prediction", "loss", "gradient"], f = (o: F, rows: [string, (number | string)[], (S | undefined)[]][]): Step => ({ ...o, grid: { colH: C, rowH: rows.map((r) => r[0]), cells: rows.map((r) => r[1]), s: rows.map((r) => r[2]) } }), _ = undefined;
    const L1: [string, (number | string)[], (S | undefined)[]] = ["lap 1", [1, 2, 16, -16], [_, _, _, _]];
    return [
      f({ note: "Forward: w is 1, so the prediction is 1 × 2 = 2. It should be 6.", tag: ["Predict", "cur"], at: "forward" }, [["lap 1", [1, 2, "", ""], ["front", "cur", _, _]]]),
      f({ note: "Loss: how wrong are we? (2 − 6)² = 16.", tag: ["Measure", "cur"], at: "loss" }, [["lap 1", [1, 2, 16, ""], [_, "front", "cur", _]]]),
      f({ note: "Clear the old gradient, then go backwards: how does the loss change if w grows a little? 2 × (2 − 6) × 2 = −16. Negative: a larger w makes the loss smaller.", tag: ["Backward", "cur"], at: ["zero", "back"] }, [["lap 1", [1, 2, 16, -16], [_, "front", "front", "cur"]]]),
      f({ note: "Step: move w a small bit against the gradient. 1 − 0.05 × (−16) = 1.8. The 0.05 is the learning rate.", tag: ["w = 1.8", "hit"], at: "step" }, [L1, ["lap 2", [1.8, "", "", ""], ["hit", _, _, _]]]),
      f({ note: "Lap 2: prediction 3.6, loss 5.76. Already much better.", tag: ["16 → 5.76", "hit"], at: ["forward", "loss"] }, [L1, ["lap 2", [1.8, 3.6, 5.76, ""], [_, "cur", "hit", _]]]),
      f({ note: "backward() does not replace the old gradient, it adds to it.", at: "zero", ask: { q: "What if zero_grad() is missing in lap 2?", options: ["Nothing changes", "The old −16 is added to the new −9.6"], answer: 1, why: "The step would then be almost three times too large." } }, [L1, ["lap 2", [1.8, 3.6, 5.76, ""], [_, _, _, "cur"]]]),
      f({ note: "Forgotten: the gradient is −25.6 and w jumps to 3.08, past the goal of 3. With many weights, training swings wildly or never settles.", tag: ["Too far: 3.08", "bad"], at: "step" }, [L1, ["lap 2", [1.8, 3.6, 5.76, -25.6], [_, _, _, "bad"]], ["lap 3", [3.08, "", "", ""], ["bad", _, _, _]]]),
      f({ note: "Cleared: the gradient is −9.6 and w becomes 2.28, a calm step towards 3. Every model, however large, trains with these five lines.", tag: ["w = 2.28", "hit"], at: ["zero", "back", "step"] }, [L1, ["lap 2", [1.8, 3.6, 5.76, -9.6], [_, _, _, "cur"]], ["lap 3", [2.28, "", "", ""], ["hit", _, _, _]]]),
    ];
  },
};

const agentGraph: Algo = {
  title: "An agent as a map with a save point after every stop",
  about: "The agent writes a refund mail. Each box is one step and each arrow a rule. After every step the notes are saved, so the run can stop, wait or crash without starting again.",
  key: [["cur", "working"], ["done", "finished and saved"], ["front", "waiting for a person"], ["bad", "sent back"]],
  steps() {
    const N: [string, number, number, string][] = [["look", 60, 60, "look up"], ["draft", 210, 60, "write"], ["check", 370, 60, "check"], ["ask", 370, 190, "approval"], ["send", 540, 190, "send"]], E: [string, string, string?][] = [["look", "draft"], ["draft", "check"], ["check", "draft", "not good"], ["check", "ask", "good"], ["ask", "send", "yes"]];
    const f = (o: F, st: Record<string, S>, on: string, saved: string[], tries: number): Step => ({ ...o, graph: { nodes: N.map(([id, x, y, label]): GNode => ({ id, x, y, label, s: st[id] })), edges: E.filter(([a, b]) => !(a === "check" && b === "draft") || on === "check>draft").filter(([a, b]) => !(a === "draft" && b === "check") || on !== "check>draft").map(([a, b, w]): GEdge => ({ a, b, dir: true, w, s: on === `${a}>${b}` ? (on === "check>draft" ? "bad" : "cur") : undefined })) }, hold: [{ kind: "bag", name: "saved notes", items: saved.map((v) => ({ v })) }], vars: { "drafts so far": tries } });
    return [
      f({ note: "Step 1: look up the order. The result goes into the notes, and the notes are saved.", tag: ["Look up", "cur"] }, { look: "cur" }, "", ["order 7: €40"], 0),
      f({ note: "Step 2: write a first draft.", tag: ["Draft 1", "cur"] }, { look: "done", draft: "cur" }, "look>draft", ["order 7: €40", "draft 1"], 1),
      f({ note: "Step 3: a second model call checks it. The amount is missing: back to writing.", tag: ["Not good yet", "bad"] }, { look: "done", draft: "cur", check: "bad" }, "check>draft", ["order 7: €40", "draft 1", "amount missing"], 1),
      f({ note: "Draft 2 has the amount and passes the check. The number of tries is counted.", tag: ["Good", "done"], ask: { q: "Why count the tries?", options: ["For statistics", "So that two model calls cannot send each other back for ever"], answer: 1, why: "After, say, three drafts a rule hands the case to a person." } }, { look: "done", draft: "done", check: "cur" }, "draft>check", ["order 7: €40", "draft 2"], 2),
      f({ note: "Sending money needs a person's yes. The program stops here completely. It uses nothing while it waits, whether for a minute or a weekend.", tag: ["Waiting", "front"] }, { look: "done", draft: "done", check: "done", ask: "front" }, "check>ask", ["order 7: €40", "draft 2", "waiting"], 2),
      f({ note: "On Monday the yes arrives. Load the notes and go on from here. Looking up and writing are not paid for again. The same would happen after a crash.", tag: ["Continue from the notes", "cur"] }, { look: "done", draft: "done", check: "done", ask: "done", send: "cur" }, "ask>send", ["order 7: €40", "draft 2", "approved"], 2),
      f({ note: "Sent, with the run's own number attached, so that a repeated \"send\" does not send twice. Every stop is written down, and you can see later why the agent did what it did.", tag: ["Done", "hit"] }, { look: "done", draft: "done", check: "done", ask: "done", send: "hit" }, "", ["order 7: €40", "draft 2", "approved", "sent"], 2),
    ];
  },
};

const paging: Algo = {
  title: "Page 2 of a list that keeps changing",
  about: "A feed, newest first, three posts per page. While you read page 1, somebody posts something new. \"Skip the first 3\" and \"continue after post 47\" now give different answers.",
  key: [["cur", "page 1"], ["hit", "page 2"], ["bad", "seen twice"], ["front", "new"]],
  code: `
# by position
SELECT ... ORDER BY id DESC LIMIT 3 OFFSET 3        #@off
# by cursor: the last post you have seen
SELECT ... WHERE id < 47 ORDER BY id DESC LIMIT 3   #@cur`,
  steps() {
    const a = [49, 48, 47, 46, 45, 44, 43], b = [50, ...a], f = (o: F, c: number[], h: Record<number, S>, range?: [number, number]): Step => ({ ...o, rows: [{ label: "feed", cells: c, hi: h, range }] });
    return [
      f({ note: "You open the feed: posts 49, 48 and 47.", tag: ["Page 1", "cur"], at: "off" }, a, span(0, 2, "cur"), [0, 2]),
      f({ note: "While you read, post 50 appears at the top. Everything moves one place back.", tag: ["A new post", "front"], at: "off", ask: { q: "Page 2 is \"skip 3, take 3\". What do you get?", options: ["46, 45, 44", "47, 46, 45"], answer: 1, why: "The first three are now 50, 49 and 48. Post 47 has slipped onto page 2." } }, b, { 0: "front", ...span(1, 3, "cur") }),
      f({ note: "Skip 3, take 3: post 47 comes a second time. If a post had been deleted instead, you would have missed one without noticing.", tag: ["47 twice", "bad"], at: "off" }, b, { ...span(0, 2, "dim"), 3: "bad", 4: "hit", 5: "hit" }, [3, 5]),
      f({ note: "With a cursor, page 1 ends with a bookmark: \"after 47\". Page 2 asks for posts older than 47: 46, 45, 44. What happens at the top no longer matters.", tag: ["Continue after 47", "hit"], at: "cur" }, b, { 0: "front", ...span(1, 3, "cur"), ...span(4, 6, "hit") }, [4, 6]),
      f({ note: "It is faster too. To skip 100,000 posts, the database has to walk past all of them. To continue after 47, the index leads straight there.", tag: ["Jump, don't count", "hit"], at: "cur" }, b, { ...span(0, 3, "dim"), ...span(4, 6, "hit") }, [4, 6]),
    ];
  },
};

const downsample: Algo = {
  title: "Old data with less detail, but keep the peaks",
  about: "A server's load, measured every 10 seconds. After a week nobody needs every point, so 6 points become one. What you keep about those 6 decides which questions you can still answer.",
  key: [["bad", "the peak"], ["cur", "one minute"], ["done", "kept"]],
  steps() {
    const v = [20, 22, 21, 23, 20, 22, 21, 20, 95, 24, 21, 23, 22, 21, 20, 22, 23, 21], g = [0, 1, 2].map((k) => v.slice(k * 6, k * 6 + 6)), av = g.map((x) => Math.round(x.reduce((a, b) => a + b, 0) / 6)), mx = g.map((x) => Math.max(...x)), mn = g.map((x) => Math.min(...x));
    const f = (o: F, vals: number[], h: Record<number, S>, below: string[]): Step => ({ ...o, bars: { vals, hi: h, below } }), raw = v.map((_, i) => (i % 6 ? "" : `min ${i / 6 + 1}`));
    return [
      f({ note: "Three minutes, 18 points. In the second minute the load jumped to 95 for a moment.", tag: ["A short peak", "bad"] }, v, { 8: "bad" }, raw),
      f({ note: "Put each minute together: 6 points become 1.", tag: ["6 → 1", "cur"], ask: { q: "If we keep only the average, what do we see for minute 2?", options: ["95", `About ${av[1]}`], answer: 1, why: `(21 + 20 + 95 + 24 + 21 + 23) ÷ 6 = ${av[1]}. The peak is almost gone.` } }, v, { ...span(0, 5, "cur"), ...span(12, 17, "cur") }, raw),
      f({ note: `Only averages: ${av.join(", ")}. Minute 2 looks a little busy. That the server was nearly full cannot be seen any more, and it cannot be brought back.`, tag: ["The peak is lost", "bad"] }, av, span(0, 2, "cur"), ["min 1", "min 2", "min 3"]),
      f({ note: "So keep the smallest, the largest, the sum and the count of each minute. Here are the largest: the 95 is still there.", tag: ["Keep the maximum", "done"] }, mx, { 0: "done", 1: "bad", 2: "done" }, ["min 1", "min 2", "min 3"]),
      { note: `From sum and count you can still work out exact averages for an hour or a day. Averages of averages would be wrong if the minutes have different numbers of points. Usual plan: every point for a few days, minutes for weeks, hours for years.`, tag: ["Four numbers instead of six points", "hit"], grid: { rowH: ["min", "max", "sum", "count"], colH: ["min 1", "min 2", "min 3"], cells: [mn, mx, g.map((x) => x.reduce((a, b) => a + b, 0)), [6, 6, 6]], s: [[], [undefined, "bad", undefined], [], []].map((r) => (r.length ? r : ["done", "done", "done"])) as (S | undefined)[][] } },
    ];
  },
};

const lambdaKappa: Algo = {
  title: "Two paths or one? Lambda and Kappa",
  about: "We count orders and want the number now, but also exactly right. Lambda has a careful night job and a quick live job. Kappa has one live job and can replay the whole log.",
  key: [["cur", "running"], ["done", "exact result"], ["front", "quick, may be off"], ["hit", "what you see"]],
  steps() {
    const P: Record<string, [number, number, string]> = { log: [70, 110, "all events"], batch: [260, 40, "night job"], speed: [260, 180, "live job"], b: [430, 40, "to yesterday"], s: [430, 180, "today"], v: [600, 110, "answer"] }, LE: [string, string][] = [["log", "batch"], ["log", "speed"], ["batch", "b"], ["speed", "s"], ["b", "v"], ["s", "v"]];
    const K: Record<string, [number, number, string]> = { log: [70, 110, "all events"], j1: [260, 40, "live job v1"], j2: [260, 180, "live job v2"], t1: [430, 40, "table v1"], t2: [430, 180, "table v2"], v: [600, 110, "answer"] }, KE: [string, string][] = [["log", "j1"], ["j1", "t1"], ["t1", "v"]], K2: [string, string][] = [["log", "j2"], ["j2", "t2"]];
    const f = (o: F, D: typeof P, E: [string, string][], st: Record<string, S>, hide: string[] = []): Step => ({ ...o, graph: { nodes: Object.entries(D).filter(([id]) => !hide.includes(id)).map(([id, [x, y, label]]) => ({ id, x, y, label, s: st[id] })), edges: E.map(([a, b]) => ({ a, b, dir: true, s: st[b] && st[a] ? (st[b] === "hit" ? "hit" : "cur") : undefined })) } });
    return [
      f({ note: "Lambda. Every order is written into a log that is never changed. From there two paths start.", tag: ["Lambda", "cur"] }, P, LE, { log: "cur" }),
      f({ note: "Every night a job counts all orders from the very beginning. Slow, but exact.", tag: ["Careful path", "done"] }, P, LE, { log: "cur", batch: "cur", b: "done" }),
      f({ note: "During the day a live job counts what is new. Quick, but it may miss orders that arrive late.", tag: ["Quick path", "front"] }, P, LE, { log: "cur", speed: "cur", s: "front" }),
      f({ note: "The answer joins both: yesterday from the night job, today from the live job. Tonight the exact count replaces the quick one.", tag: ["Join both", "hit"], ask: { q: "What becomes painful after a year?", options: ["The log is too long", "The same rule is written twice, in two programs"], answer: 1, why: "Every change has to be made in both, and one day they no longer agree." } }, P, LE, { b: "done", s: "front", v: "hit" }),
      f({ note: "Kappa keeps only the live path. That works if the live job is exact itself, for example if it can wait for late orders.", tag: ["Kappa", "cur"] }, K, KE, { log: "cur", j1: "cur", t1: "done", v: "hit" }, ["j2", "t2"]),
      f({ note: "The rule has a mistake? Start a corrected second job from the very beginning of the log. It writes into its own table while the old one goes on answering.", tag: ["Replay the log", "cur"] }, K, [...KE, ...K2], { log: "cur", j2: "cur", t2: "cur" }),
      f({ note: "When it has caught up, switch the answer to the new table and delete the old one. One program instead of two. The price: the log must be kept long enough, and replaying needs extra power for a while.", tag: ["Switch over", "hit"] }, K, [["log", "j2"], ["j2", "t2"], ["t2", "v"]], { log: "cur", j2: "cur", t2: "done", v: "hit" }, ["j1", "t1"]),
    ];
  },
};

const renderRace: Algo = {
  title: "Who builds the page, and when do you see it?",
  about: "The same product page, opened on a phone. Compare when you see something and when the buttons work. The times are made up but typical, in tenths of a second.",
  key: [["dim", "white screen"], ["front", "you see it, buttons are dead"], ["hit", "you can use it"]],
  steps() {
    const L: [string, NonNullable<Step["spans"]>["lanes"][number]["items"]][] = [
      ["browser (CSR)", [{ a: 0, b: 12, label: "white", s: "dim" }, { a: 12, b: 20, label: "use it", s: "hit" }]],
      ["server (SSR)", [{ a: 0, b: 6, label: "white", s: "dim" }, { a: 6, b: 13, label: "see it", s: "front" }, { a: 13, b: 20, label: "use it", s: "hit" }]],
      ["ready (SSG)", [{ a: 0, b: 3, label: "", s: "dim" }, { a: 3, b: 10, label: "see it", s: "front" }, { a: 10, b: 20, label: "use it", s: "hit" }]],
      ["in pieces", [{ a: 0, b: 3, label: "", s: "dim" }, { a: 3, b: 7, label: "top", s: "front" }, { a: 7, b: 11, label: "rest", s: "front" }, { a: 11, b: 20, label: "use it", s: "hit" }]],
    ];
    const f = (o: F, n: number): Step => ({ ...o, spans: { min: 0, max: 20, lanes: L.map(([label, items], i) => ({ label, items: i < n ? items : [] })) } });
    return [
      f({ note: "Four ways to build the same page. Time runs to the right.", ask: { q: "Where can a finished page wait so that it arrives fastest?", options: ["On a server that builds it for each visitor", "As a ready file on a machine near you"], answer: 1, why: "Nothing has to be computed any more, and the way is short." } }, 0),
      f({ note: "Client-side rendering (CSR): the server sends an empty page and a program. Your phone loads the program, fetches the data and draws. For a long time you see nothing, then everything at once.", tag: ["Your phone builds it", "cur"] }, 1),
      f({ note: "Server-side rendering (SSR): the server fetches the data and sends a finished page. You see it early. But the buttons work only once the program has been loaded and attached to the page: that is called hydration.", tag: ["The server builds it", "cur"] }, 2),
      f({ note: "Static (SSG): the page was built long ago and lies on a machine near you. Fastest of all, but as old as the last build. With ISR it is rebuilt in the background every few minutes.", tag: ["Built in advance", "cur"] }, 3),
      f({ note: "Streaming: the server sends the top of the page at once and slow parts, such as reviews, when they are ready. You see something as early as with a ready page, and it is fresh.", tag: ["In pieces", "cur"] }, 4),
      f({ note: "So: a help page is built in advance. A product page that must be found and up to date comes from the server, in pieces. A dashboard behind a login can be built in the browser. The orange stretch in between is what annoys people: send less program code to make it shorter.", tag: ["It depends on the page", "hit"] }, 4),
    ];
  },
};

const virtualList: Algo = {
  title: "10,000 messages, but only a few exist",
  about: "The screen shows 4 rows. Drawing all 10,000 makes the browser slow. So draw only those in the window, plus one spare above and below, and reuse the rows while scrolling.",
  key: [["hit", "on the screen"], ["front", "spare rows"], ["dim", "not drawn, just empty space"]],
  code: `
first = floor(scrolled / row_height) - 1   #@first
last  = first + rows_on_screen + 1
draw rows first..last, pushed down by first * row_height  #@draw`,
  steps() {
    const N = 13, f = (o: F, a: number, all = false): Step => ({ ...o, rows: [{ label: "messages", cells: Array.from({ length: N }, (_, i) => i + 1), hi: Object.fromEntries(Array.from({ length: N }, (_, i) => [i, i >= a && i < a + 4 ? "hit" : all || i === a - 1 || i === a + 4 ? "front" : "dim"])) as Record<number, S>, range: [a, a + 3] }], vars: { "rows drawn": all ? "10,000" : a ? 6 : 5, "scrolled to": a + 1 } });
    return [
      f({ note: "The simple way: draw every message. The frame is the screen. 9,996 rows are drawn that nobody sees, and the browser has to measure and store all of them.", tag: ["All 10,000", "bad"], at: "draw" }, 0, true),
      f({ note: "Better: draw only the 4 rows on the screen and one spare below.", tag: ["5 rows", "hit"], at: ["first", "draw"], ask: { q: "How does the scroll bar know how long the list is?", options: ["It cannot know", "An empty box is as high as 10,000 rows"], answer: 1, why: "10,000 × row height is easy to work out. The rows themselves need not exist." } }, 0),
      f({ note: "Scroll down three rows. The same few rows are filled with new messages and pushed down.", tag: ["Scroll", "cur"], at: ["first", "draw"] }, 3),
      f({ note: "Further down it is still 6 rows. The spare ones are there so that no white gap appears when you scroll fast.", tag: ["Always 6", "hit"], at: ["first", "draw"] }, 8),
      f({ note: "10,000 messages feel like 10. The price: the browser's own search on the page finds only drawn rows, screen readers need help with the real count, and rows of different heights must be measured.", tag: ["Fast, with a price", "hit"], at: "draw" }, 8),
    ];
  },
};

const mediator: Algo = {
  title: "Everyone calls everyone, or one switchboard",
  about: "Five aeroplanes want to land. If each pilot talks to each other pilot, there are 10 lines. With a tower there are 5. In code, the tower is called a mediator.",
  key: [["cur", "talking"], ["hit", "the mediator"], ["front", "new"]],
  steps() {
    const pt = (k: number, n: number, R = 120) => ({ x: 300 + R * 1.7 * Math.sin((2 * Math.PI * k) / n), y: 140 - R * Math.cos((2 * Math.PI * k) / n) }), nm = "ABCDEF";
    const f = (o: F, n: number, hub: boolean, hot: (a: string, b: string) => boolean, nw = false): Step => { const ns: GNode[] = Array.from({ length: n }, (_, k) => ({ id: nm[k], ...pt(k, n), label: nm[k], s: nw && k === n - 1 ? "front" : undefined })), es: GEdge[] = []; if (hub) { ns.push({ id: "T", x: 300, y: 140, label: "tower", s: "hit" }); for (let k = 0; k < n; k++) es.push({ a: nm[k], b: "T", s: hot(nm[k], "T") ? "cur" : nw && k === n - 1 ? "front" : undefined }); } else for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) es.push({ a: nm[a], b: nm[b], s: nw && b === n - 1 ? "front" : hot(nm[a], nm[b]) ? "cur" : undefined }); return { ...o, graph: { nodes: ns, edges: es }, vars: { lines: es.length } }; };
    const no = () => false;
    return [
      f({ note: "Five planes, each one connected with each other one: 10 lines.", tag: ["10 lines", "cur"] }, 5, false, no),
      f({ note: "A wants to land and has to ask B, C, D and E. Every plane must know all the others and all the rules about who goes first.", tag: ["A asks everyone", "cur"], ask: { q: "A sixth plane arrives. How many new lines?", options: ["1", "5"], answer: 1, why: "It has to know everyone, and everyone has to know it." } }, 5, false, (a) => a === "A"),
      f({ note: "Now 15 lines, and all five old planes had to be changed.", tag: ["+ 5", "front"] }, 6, false, no, true),
      f({ note: "With a tower, every plane knows only the tower. The rules about who goes first stand in one place.", tag: ["5 lines", "hit"] }, 5, true, no),
      f({ note: "A asks the tower. The tower knows that C is on the runway and answers: wait.", tag: ["Ask the tower", "cur"] }, 5, true, (a) => a === "A" || a === "C"),
      f({ note: "A sixth plane: one new line, and nobody else notices. The danger: all the rules collect in the tower. If it grows too big, split it by task.", tag: ["+ 1", "front"] }, 6, true, no, true),
    ];
  },
};

const money: Algo = {
  title: "Why money is counted in cents",
  about: "Computers store numbers like 0.1 in binary, where 0.1 never ends, so it is cut off. The mistake is tiny, but it adds up, and comparisons fail. Whole cents are always exact.",
  key: [["bad", "slightly wrong"], ["hit", "exact"], ["cur", "adding"]],
  steps() {
    const f = (o: F, a: (string | number)[][], s: (S | undefined)[][]): Step => ({ ...o, grid: { rowH: ["as euros", "as cents"], colH: ["1st", "2nd", "3rd", "total"], cells: a, s } }), _ = undefined, E = ["0.1", "0.1", "0.1"];
    return [
      f({ note: "Three sweets for €0.10 each.", ask: { q: "Is 0.1 + 0.1 + 0.1 == 0.3 on a computer?", options: ["Yes", "No"], answer: 1, why: "It is 0.30000000000000004 in Java, Python and JavaScript alike." } }, [[...E, ""], [10, 10, 10, ""]], [[_, _, _, "cur"], [_, _, _, "cur"]]),
      f({ note: "The total is a tiny bit more than 0.3. A check such as \"paid == price\" says no, and the customer cannot leave.", tag: ["0.30000000000000004", "bad"] }, [[...E, "0.3…04"], [10, 10, 10, ""]], [[_, _, _, "bad"], [_, _, _, _]]),
      f({ note: "In whole cents: 10 + 10 + 10 = 30. Exactly. Only for display do we write €0.30.", tag: ["30 cents", "hit"] }, [[...E, "0.3…04"], [10, 10, 10, 30]], [[_, _, _, "bad"], [_, _, _, "hit"]]),
      { note: "Dividing needs a rule of its own. €1.00 for three people: 33 + 33 + 33 = 99.", tag: ["One cent is missing", "bad"], ask: { q: "Who gets the last cent?", options: ["Nobody, it is only a cent", "The first person: 34, 33, 33"], answer: 1, why: "Money must not vanish. Hand out what is left over, one cent at a time." }, rows: [{ label: "cents", cells: [33, 33, 33], hi: span(0, 2, "cur") }] },
      { note: "34 + 33 + 33 = 100. Put such rules into a type of its own, for example Money(amount in cents, currency). Then nobody can add euros to dollars by mistake.", tag: ["Nothing is lost", "hit"], rows: [{ label: "cents", cells: [34, 33, 33], hi: { ...hi([[1, "cur"], [2, "cur"]]), 0: "hit" } }] },
    ];
  },
};

const copyDepth: Algo = {
  title: "Copying an object: is the list inside copied too?",
  about: "A copied pizza order should be independent. But an object only holds an arrow to its list of toppings. Copy just the arrow, and both orders share one list.",
  key: [["cur", "original"], ["hit", "copy"], ["bad", "changed by accident"], ["done", "separate list"]],
  code: `
copy = Order(o.name, o.toppings)        # arrow copied  #@shallow
copy.toppings.append("ham")                            #@add
copy = Order(o.name, list(o.toppings))  # list copied   #@deep`,
  steps() {
    const f = (o: F, n: GNode[], e: GEdge[]): Step => ({ ...o, graph: { nodes: n, edges: e } });
    const A = (s: S = "cur"): GNode => ({ id: "a", x: 80, y: 50, label: "Ana's order", s }), B = (s: S = "hit"): GNode => ({ id: "b", x: 80, y: 180, label: "Ben's order", s }), L = (t: string, y: number, s?: S, id = "l"): GNode => ({ id, x: 430, y, label: t, s });
    return [
      f({ note: "Ana's order holds a name and an arrow to a list of toppings.", at: "shallow" }, [A(), L("cheese, olives", 50, "cur")], [{ a: "a", b: "l", dir: true, w: "toppings" }]),
      f({ note: "Ben wants the same. We copy the order: the name and the arrow. This is a shallow copy.", tag: ["Shallow copy", "hit"], at: "shallow", ask: { q: "Ben adds ham. What is on Ana's pizza?", options: ["Cheese and olives", "Cheese, olives and ham"], answer: 1, why: "There is only one list. Both arrows lead to it." } }, [A(), B(), L("cheese, olives", 115)], [{ a: "a", b: "l", dir: true, w: "toppings" }, { a: "b", b: "l", dir: true, w: "toppings", s: "hit" }]),
      f({ note: "Ben adds ham, and Ana, who eats no meat, gets it too.", tag: ["Ana's order changed", "bad"], at: "add" }, [A("bad"), B(), L("cheese, olives, ham", 115, "bad")], [{ a: "a", b: "l", dir: true, w: "toppings", s: "bad" }, { a: "b", b: "l", dir: true, w: "toppings", s: "hit" }]),
      f({ note: "A deep copy makes a new list as well. Now each order has its own.", tag: ["Deep copy", "done"], at: "deep" }, [A(), B(), L("cheese, olives", 50, "cur"), L("cheese, olives", 180, "done", "m")], [{ a: "a", b: "l", dir: true, w: "toppings" }, { a: "b", b: "m", dir: true, w: "toppings", s: "hit" }]),
      f({ note: "Ben adds ham to his own list, and Ana's stays as it was. The easiest way out: make the list unchangeable. Then sharing it does no harm, and nothing has to be copied.", tag: ["Independent", "hit"], at: ["deep", "add"] }, [A(), B(), L("cheese, olives", 50, "cur"), L("cheese, olives, ham", 180, "done", "m")], [{ a: "a", b: "l", dir: true, w: "toppings" }, { a: "b", b: "m", dir: true, w: "toppings", s: "hit" }]),
    ];
  },
};

export const SYSTEM_ALGOS: Record<string, Algo> = { "split-data": splitData, "mae-rmse": maeRmse, "train-loop": trainLoop, "agent-graph": agentGraph, "paging-cursor": paging, downsample, "lambda-kappa": lambdaKappa, "render-race": renderRace, "virtual-list": virtualList, "mediator-hub": mediator, "money-cents": money, "copy-depth": copyDepth };
