=== d-lld-ratings
title: Ratings and reviews service (low-level design)
topic: lld-quality
tier: 1
est: 45
extra: true
prompt: Design a ratings and reviews module for products or merchants: users rate 1–5 and optionally write a review, one rating per user per item (editable), show the average and the star distribution instantly, sort reviews by helpfulness or recency, and flag abusive reviews.
--- words
- **Running aggregate**: keeping sum and count up to date instead of recomputing from all ratings.
- **Star distribution**: how many 1-star, 2-star… ratings an item has.
- **Helpfulness**: votes other users give a review.
--- flow
1. **0–5**: clarify: who can rate (verified buyers?), edits, moderation, sorting.
2. **5–15**: model: Rating, Review, ItemRatingSummary, RatingService, ReviewSorter, ModerationPolicy.
3. **15–35**: code add/edit rating with summary updates, review listing.
4. **35–45**: concurrency, Bayesian average, extensions, tests.
--- req
**Use cases**: rate an item (1–5) once; edit or delete own rating; write a review; read summary (average, count, distribution); list reviews sorted (most helpful, newest, highest, lowest); vote helpful; report abuse (hide after threshold).
--- model
- `Rating` (userId, itemId, stars, updatedAt), `Review` (id, rating ref, text, helpfulVotes, status).
- `ItemRatingSummary` (itemId, count, sum, histogram[5]).
- `RatingRepository`, `ReviewRepository` interfaces.
- `EligibilityPolicy` (verified purchase), `ModerationPolicy` (report thresholds, banned words).
- `ReviewSorter` strategies.
- `RatingService` facade.
--- patterns
- **Strategy** for sorting, eligibility and moderation; **observer** to update summaries and search indexes; repository interfaces.
--- code
```java
final class ItemRatingSummary {
  private long count, sum; private final long[] hist = new long[6];
  synchronized void apply(Integer oldStars, Integer newStars) {
    if (oldStars != null) { count--; sum -= oldStars; hist[oldStars]--; }
    if (newStars != null) { count++; sum += newStars; hist[newStars]++; }
  }
  synchronized double average() { return count == 0 ? 0 : (double) sum / count; }
  synchronized double bayesian(double prior, int weight) { return (prior * weight + sum) / (weight + count); }
}
final class RatingService {
  void rate(String user, String item, int stars) {
    if (stars < 1 || stars > 5) throw new IllegalArgumentException();
    if (!eligibility.canRate(user, item)) throw new NotEligible();
    Optional<Rating> old = ratings.find(user, item);
    ratings.save(new Rating(user, item, stars, clock.now()));
    summaries.get(item).apply(old.map(Rating::stars).orElse(null), stars);
  }
  void delete(String user, String item) {
    ratings.find(user, item).ifPresent(r -> { ratings.delete(user, item); summaries.get(item).apply(r.stars(), null); });
  }
}
```
--- ext
**Ranking items by rating**: a raw average favours items with one 5-star rating; use a Bayesian average (prior mean with a weight) for sorting lists.

**Concurrency**: summary updates synchronized per item (or atomic counters); the rating upsert and summary update must be consistent (same transaction in a database).

**Moderation**: auto-hide when reports exceed a threshold; review queue.

**Tests**: first rating, edit changes histogram correctly, delete, averages, Bayesian ordering, eligibility.
--- variants
Q: Ratings with dimensions (food, delivery, packaging).
A: Summary per dimension; overall as a weighted combination.
Q: Millions of ratings per item.
A: Counters sharded and summed; summary cached.
Q: Verified-purchase badge.
A: Eligibility strategy checks orders; badge on review.
--- steer
Q: How do you keep the average fast?
A: Running sum, count and histogram updated on each change.
Q: A user edits their rating from 2 to 5.
A: Remove old contribution, add new.
Q: Sort items by rating fairly.
A: Bayesian average with a prior.
--- pitfalls
- Recomputing averages from all ratings on each read
- Allowing multiple ratings per user per item
- Forgetting to subtract the old rating on edit
- Sorting by raw average with tiny counts
--- level
- **L4**: store ratings; compute average.
- **L5**: running aggregates with histogram, upsert with correct deltas, Bayesian ranking, strategies for eligibility/sort/moderation, tests.
- **L6**: fraud detection on reviews, sharded counters at scale.
--- boxes
RatingService:class|ratings;summaries;eligibility|rate();delete();summary(item)
ItemRatingSummary:class|count;sum;hist|apply(old, new);average();bayesian()
Rating:class|userId;itemId;stars;updatedAt|
Review:class|id;text;helpfulVotes;status|vote();report()
EligibilityPolicy:interface||canRate(user, item)
ReviewSorter:interface||sort(reviews)
--- rels
RatingService>ItemRatingSummary:uses
RatingService>EligibilityPolicy:uses
RatingService>Rating:has
Review>Rating:uses
RatingService>ReviewSorter:uses
--- prereqs
encapsulation, strategy-template, atomics-cas
--- paths
- [deep] Fast averages :: Running sum/count/histogram with deltas.
- [deep] Edits and deletes :: Subtract old contribution, add new.
- [deep] Fair item ranking :: Bayesian average.
- [failure] Concurrent ratings on one item :: Synchronised or atomic summary updates.
- [variation] Multi-dimension ratings :: Summary per dimension.

=== d-lld-pendency
title: Pendency system (open counts by hierarchical tags)
topic: lld-quality
tier: 2
est: 60
extra: true
prompt: Build a pendency tracking system: entities (payments, tickets, deliveries) are tracked with an ordered list of hierarchical tags such as [India, Karnataka, Bangalore]; when tracking starts or stops, counts update; at any time, return how many entities are pending for any tag prefix, like [India] or [India, Karnataka].
--- words
- **Pendency**: items that are open (being tracked) right now.
- **Tag hierarchy**: tags in order from general to specific.
- **Prefix count**: the number of open items whose tag list starts with a given prefix.
--- flow
1. **0–10**: clarify: operations, tag depth, update frequency, concurrency.
2. **10–20**: model: a trie of tags with counts; entity map.
3. **20–45**: code startTracking, stopTracking, getCounts; handle duplicates and unknown ids.
4. **45–60**: concurrency, extensions (time windows), tests.
--- req
**Use cases**: `startTracking(id, tags)`; `stopTracking(id)`; `getCounts(tagPrefix)` → number of tracked entities whose tags start with that prefix.

**Rules**: starting an already tracked id is an error (or update); stopping unknown ids is an error; counts always consistent.
--- model
- `TagNode` (count, children map tag → TagNode).
- `PendencyTracker` (root TagNode, map id → tags).
- Optional `PendencyListener` for metrics.
--- patterns
- **Trie / composite** structure for hierarchical counts; **facade** API; observer for extensions.
--- code
```java
final class PendencyTracker {
  private static final class Node { int count; final Map<String, Node> kids = new HashMap<>(); }
  private final Node root = new Node(); private final Map<String, List<String>> tracked = new HashMap<>();
  synchronized void startTracking(String id, List<String> tags) {
    if (tracked.putIfAbsent(id, List.copyOf(tags)) != null) throw new AlreadyTracked(id);
    Node n = root; n.count++;
    for (String t : tags) { n = n.kids.computeIfAbsent(t, k -> new Node()); n.count++; }
  }
  synchronized void stopTracking(String id) {
    List<String> tags = tracked.remove(id);
    if (tags == null) throw new UnknownId(id);
    Node n = root; n.count--;
    for (String t : tags) { n = n.kids.get(t); n.count--; }
  }
  synchronized int getCounts(List<String> prefix) {
    Node n = root;
    for (String t : prefix) { n = n.kids.get(t); if (n == null) return 0; }
    return n.count;
  }
}
// startTracking("1", [UPI, Karnataka, Bangalore]); getCounts([UPI]) == 1
```
--- ext
**Pruning**: remove trie nodes whose count drops to zero to save memory.

**Concurrency**: a single lock is simplest; for high throughput, per-top-level-tag locks or atomic counters along the path (but keep start/stop paths consistent).

**Time windows**: "pending for more than 1 hour": store start times; bucketed counts.

**Tests**: counts at each level; stop restores counts; duplicate start; unknown stop; prefix not present returns 0.
--- variants
Q: Tags in any order (sets, not paths).
A: Count every subset, or index by each tag and intersect: much costlier; clarify first.
Q: Distributed counts across servers.
A: Shard by top-level tag; or counters in a shared store with atomic increments.
Q: Count by start time windows.
A: Per-node time buckets.
--- steer
Q: How do you answer prefix counts fast?
A: A trie where each node holds the count of tracked items passing through it.
Q: Stop tracking.
A: Decrement along the stored path.
Q: Thread safety.
A: One lock, or atomic counters with consistent paths.
--- pitfalls
- Scanning all entities for each count query
- Not storing each entity's tags (can't decrement on stop)
- Leaking zero-count nodes forever
- Racing start and stop for the same id
--- level
- **L4**: map of id → tags; count by scanning.
- **L5**: counting trie, O(depth) operations, validation, pruning, thread safety, tests.
- **L6**: distributed counters, windowed pendency, monitoring use cases.
--- boxes
PendencyTracker:class|root;tracked|startTracking(id, tags);stopTracking(id);getCounts(prefix)
TagNode:class|count;children|
PendencyListener:interface||onChange(prefix, count)
--- rels
PendencyTracker>TagNode:has
TagNode>TagNode:has:children
PendencyTracker>PendencyListener:uses
--- prereqs
composite-bridge-flyweight, ood-core-code, locks
--- paths
- [deep] Prefix counts in O(depth) :: Counting trie along tag paths.
- [deep] Stop tracking :: Store tags per id; decrement along path.
- [failure] Duplicate start or unknown stop :: Validate and reject.
- [deep] Concurrency :: Single lock or atomic counters on consistent paths.
- [variation] Unordered tag sets :: Much costlier; clarify requirements.

=== d-lld-order-matching
title: Stock broker order matching engine (machine coding)
topic: patterns-behavioral
tier: 2
est: 90
extra: true
prompt: Build an order matching engine for a stock broker in code: users place buy and sell limit orders (and market orders) for stocks; orders match by price-time priority with partial fills; users can cancel and modify; trades are recorded; the order book can be printed. Make it thread-safe for concurrent order entry.
--- words
- **Order book**: all open buy orders (bids) and sell orders (asks) for one stock.
- **Price-time priority**: better price first; at equal price, earlier order first.
- **Partial fill**: an order filled in pieces.
- **Market order**: buy or sell at the best available price now.
--- flow
1. **0–10**: requirements: order types, matching rules, cancel/modify, outputs, concurrency.
2. **10–25**: model: Order, OrderBook (per symbol), Trade, MatchingEngine, listeners.
3. **25–70**: code matching with partial fills, cancel, modify (cancel + new), market orders.
4. **70–90**: thread safety, demo, tests.
--- req
**Use cases**: place limit order (user, symbol, side, price, qty); place market order; match immediately against the opposite side; leftover limit quantity rests in the book; cancel an open order; modify (price or qty); list trades; show the book.

**Rules**: trade price = resting order's price; never match a user's buy against their own sell (optional rule); quantities and prices are integers (paise).
--- model
- `Order` (id, userId, symbol, side, type, price, qty, remaining, timestamp, status).
- `OrderBook` per symbol: bids = TreeMap<price desc, Deque<Order>>, asks = TreeMap<price asc, Deque<Order>>, index id → order.
- `Trade` (buyId, sellId, price, qty, time).
- `MatchingEngine` (books by symbol; per-book lock or single-threaded queue per symbol).
- `TradeListener` (observer) for notifications and ledger updates.
--- patterns
- **Strategy** for order types (limit vs market matching rules); **observer** for trades; **command** queue per symbol for single-threaded deterministic matching.
--- code
```java
final class OrderBook {
  private final TreeMap<Long, Deque<Order>> bids = new TreeMap<>(Comparator.reverseOrder());
  private final TreeMap<Long, Deque<Order>> asks = new TreeMap<>();
  private final Map<String, Order> byId = new HashMap<>();
  List<Trade> submit(Order o) {
    List<Trade> trades = new ArrayList<>();
    TreeMap<Long, Deque<Order>> opp = o.side() == Side.BUY ? asks : bids;
    while (o.remaining() > 0 && !opp.isEmpty()) {
      Map.Entry<Long, Deque<Order>> best = opp.firstEntry();
      if (o.type() == Type.LIMIT && !crosses(o, best.getKey())) break;
      Deque<Order> q = best.getValue(); Order rest = q.peekFirst();
      long qty = Math.min(o.remaining(), rest.remaining());
      o.fill(qty); rest.fill(qty);
      trades.add(new Trade(o.side() == Side.BUY ? o.id() : rest.id(), o.side() == Side.BUY ? rest.id() : o.id(), best.getKey(), qty));
      if (rest.remaining() == 0) { q.pollFirst(); byId.remove(rest.id()); if (q.isEmpty()) opp.pollFirstEntry(); }
    }
    if (o.remaining() > 0 && o.type() == Type.LIMIT) {
      (o.side() == Side.BUY ? bids : asks).computeIfAbsent(o.price(), p -> new ArrayDeque<>()).addLast(o); byId.put(o.id(), o);
    }
    return trades;
  }
  private boolean crosses(Order o, long bestOpp) { return o.side() == Side.BUY ? o.price() >= bestOpp : o.price() <= bestOpp; }
  boolean cancel(String id) {
    Order o = byId.remove(id); if (o == null) return false;
    TreeMap<Long, Deque<Order>> side = o.side() == Side.BUY ? bids : asks;
    Deque<Order> q = side.get(o.price()); q.remove(o); if (q.isEmpty()) side.remove(o.price());
    o.cancel(); return true;
  }
}
```
--- ext
**Thread safety**: one lock per order book, or a single-threaded event loop per symbol consuming a queue (deterministic, easy to reason about).

**Modify**: cancel and re-add (loses time priority) unless only reducing quantity (keeps priority).

**Market orders with no liquidity**: fill what's available, cancel the rest (or reject).

**Demo**: a sequence of orders showing partial fills across price levels.

**Tests**: price priority; time priority at equal prices; partial fills; cancel; market order sweep; no self-match rule.
--- variants
Q: Stop-loss orders.
A: Held aside; trigger to market/limit when last trade price crosses the stop.
Q: Many symbols, high throughput.
A: One book and thread per symbol; partition symbols across cores.
Q: Persist and recover.
A: Journal every input; replay to rebuild books.
--- steer
Q: Which data structure for the book?
A: Sorted maps by price with FIFO queues per level, plus an id index.
Q: Partial fills?
A: Fill min(qty) repeatedly until done or no cross; rest the remainder.
Q: Concurrent orders on one stock.
A: Lock per book or a single-threaded queue per symbol.
Q: Cancel in O(log n)?
A: Id index → price level → remove from its queue.
--- pitfalls
- Scanning all orders to find the best price
- Ignoring time priority at equal prices
- Unsynchronised book updates
- Trades at the incoming order's price instead of the resting price
--- level
- **L4**: lists of buy and sell orders; match by looping.
- **L5**: price-level sorted maps with FIFO queues, partial fills, cancel via index, market orders, per-symbol concurrency, trade observers, demo and tests.
- **L6**: journaling and replay, stop orders, low-latency data structures (arrays by price tick).
--- boxes
MatchingEngine:class|books|submit(order);cancel(id)
OrderBook:class|bids;asks;byId|submit(order);cancel(id);print()
Order:class|id;side;type;price;qty;remaining;ts|fill(q);cancel()
Trade:class|buyId;sellId;price;qty|
TradeListener:interface||onTrade(t)
--- rels
MatchingEngine>OrderBook:has
OrderBook>Order:has
OrderBook>Trade:uses
MatchingEngine>TradeListener:uses
--- prereqs
strategy-template, observer-pattern, locks
--- paths
- [deep] Book data structure :: Sorted price levels with FIFO queues; id index.
- [deep] Partial fills :: Loop min(remaining) while prices cross; rest the remainder.
- [deep] Concurrency :: Per-symbol lock or single-threaded queue.
- [failure] Market order with thin liquidity :: Fill available; cancel the rest.
- [variation] Stop-loss orders :: Trigger on last trade price.

=== d-lld-shell
title: A Unix shell (commands, pipes and redirection)
topic: concurrency
tier: 3
est: 45
extra: true
prompt: Design a simple Unix shell (like a tiny zsh or bash): read a line, parse commands with arguments, pipes (|), redirection (>, <, >>) and background jobs (&), run built-ins like cd and exit in the shell itself, and run other programs as child processes using system calls.
--- words
- **fork / exec**: create a copy of the current process / replace a process with a new program.
- **pipe**: a one-way channel connecting one process's output to another's input.
- **dup2**: make a file descriptor (like standard output) point to another one (a pipe or a file).
- **Built-in**: a command the shell runs itself (cd changes the shell's own directory).
--- flow
1. **0–5**: clarify: features (pipes, redirection, background, history, signals).
2. **5–15**: model: Lexer, Parser → Pipeline of Commands with redirections; Executor; Builtins; JobTable.
3. **15–35**: execution with fork/exec/pipe/dup2/wait; built-ins; background jobs.
4. **35–45**: signals (Ctrl-C), errors, extensions, tests.
--- req
**Use cases**: run `ls -l`; `cd dir`; `exit`; `cat a | grep x | wc -l`; `sort < in > out`; `cmd >> log`; `sleep 10 &` with job listing; errors for unknown commands.
--- model
- `Lexer` (tokens: words, quotes, |, <, >, >>, &).
- `Parser` → `Pipeline` (list of `Command`(argv, redirections), background flag).
- `Executor` interface; `ProcessExecutor` (system calls) and a fake for tests.
- `Builtin` interface (`cd`, `exit`, `jobs`, `export`) in a registry (command pattern).
- `JobTable` (background jobs, pids, status).
--- patterns
- **Interpreter**-style parse into a tree; **command** for built-ins; **strategy/adapter** for the executor (real vs fake); **observer** for job status (SIGCHLD).
--- code
This one is in C rather than Java: the question is about system calls (`fork`, `pipe`, `dup2`, `exec`), which Java hides behind `ProcessBuilder`.

```c
// Executing a parsed pipeline: cmds[0] | cmds[1] | ... | cmds[n-1]
void run_pipeline(Command *cmds, int n, bool background) {
  int in_fd = STDIN_FILENO; pid_t pids[n];
  for (int i = 0; i < n; i++) {
    int fds[2];
    if (i < n - 1) pipe(fds);                       // fds[0] read end, fds[1] write end
    pid_t pid = fork();
    if (pid == 0) {                                 // child
      if (in_fd != STDIN_FILENO) { dup2(in_fd, STDIN_FILENO); close(in_fd); }
      if (i < n - 1) { dup2(fds[1], STDOUT_FILENO); close(fds[0]); close(fds[1]); }
      apply_redirections(&cmds[i]);                 // open() files, dup2 onto 0/1
      execvp(cmds[i].argv[0], cmds[i].argv);
      perror("exec"); _exit(127);
    }
    pids[i] = pid;
    if (in_fd != STDIN_FILENO) close(in_fd);        // parent closes ends it no longer needs
    if (i < n - 1) { close(fds[1]); in_fd = fds[0]; }
  }
  if (background) jobs_add(pids, n);
  else for (int i = 0; i < n; i++) waitpid(pids[i], NULL, 0);
}
```
--- ext
**Built-ins in the parent**: `cd` must change the shell's own working directory, so it can't run in a child (except inside a pipeline, where it has no lasting effect).

**Signals**: the shell ignores SIGINT; children get default handling so Ctrl-C stops the foreground job only; process groups for jobs.

**Errors**: close every unused pipe end, or readers never see end-of-file and hang.

**Tests**: parser tests (quotes, redirections); executor with a fake recording calls; integration tests running real commands.
--- variants
Q: Command history and up-arrow.
A: A history list and a line editor; persistent history file.
Q: Environment variables and $VAR expansion.
A: Expansion phase between lexing and parsing.
Q: Scripts with if/while.
A: A real grammar and AST interpreter.
--- steer
Q: Why can't cd be a normal program?
A: A child's directory change doesn't affect the parent shell; built-ins run in the shell.
Q: How do pipes work?
A: pipe() then dup2 in each child; close unused ends.
Q: Ctrl-C should stop the job, not the shell.
A: Shell ignores SIGINT; children in their own process group get it.
Q: Background jobs.
A: Don't wait; track pids; reap with SIGCHLD.
--- pitfalls
- Running cd in a child process
- Leaving pipe ends open (hangs)
- Shell dying on Ctrl-C
- Zombie processes from never-reaped background jobs
--- level
- **L4**: read-parse-execute loop with fork/exec/wait.
- **L5**: pipelines with dup2, redirections, built-ins via command registry, background jobs and reaping, signals, testable executor abstraction.
- **L6**: job control (fg/bg, process groups, terminals), scripting language, robustness.
--- boxes
Shell:class|builtins;executor;jobs|loop()
Lexer:class||tokens(line)
Parser:class||parse(tokens)
Pipeline:class|commands;background|
Command:class|argv;redirections|
Executor:interface||run(pipeline)
Builtin:interface||run(args, shell)
JobTable:class|jobs|add(pids);reap()
--- rels
Shell>Lexer:uses
Shell>Parser:uses
Parser>Pipeline:uses
Pipeline>Command:has
Shell>Executor:uses
Shell>Builtin:uses
Shell>JobTable:has
--- prereqs
threads-basics, command-memento, adapter-facade
--- paths
- [deep] Run a pipeline :: pipe + fork + dup2 + exec; close unused ends; wait.
- [deep] Built-ins :: Run in the shell process via a command registry.
- [failure] The pipeline hangs :: Unclosed write ends; close them.
- [deep] Ctrl-C and background jobs :: Process groups; ignore SIGINT in shell; reap with SIGCHLD.
- [variation] Variables and scripting :: Expansion phase; AST interpreter.

=== d-lld-air-traffic
title: Air traffic control system (low-level design)
topic: concurrency-practice
tier: 3
est: 45
extra: true
prompt: Design the core of an airport's air traffic control software: aircraft request landing and take-off, the system assigns runways and time slots with safe separation, handles emergencies with priority, and notifies pilots and controllers. Many requests arrive concurrently.
--- words
- **Runway slot**: a time window in which one aircraft uses a runway.
- **Separation**: the minimum time gap between aircraft on the same runway (depends on aircraft size, wake turbulence).
- **Holding pattern**: an aircraft circling while it waits to land.
- **Mediator**: a central object that coordinates many participants so they don't talk to each other directly.
--- flow
1. **0–5**: clarify: runways, request types, priorities, separation rules, concurrency, failures.
2. **5–15**: model: Aircraft, Runway, Slot, Request, ControlTower (mediator), SchedulingPolicy.
3. **15–35**: code: request handling, slot allocation respecting separation, emergency priority, notifications.
4. **35–45**: concurrency, runway closure, tests.
--- req
**Use cases**: aircraft requests landing or take-off with an earliest time; the tower assigns runway + slot or a holding instruction; emergencies preempt (fuel, medical); runway closures reassign slots; controllers see the schedule; pilots get instructions.

**Rules**: no two aircraft on a runway within separation; landings usually preferred over take-offs; emergencies first.
--- model
- `Aircraft` (callsign, category: LIGHT/MEDIUM/HEAVY, state: EN_ROUTE / HOLDING / LANDING / ON_GROUND / TAKING_OFF / DEPARTED).
- `Runway` (id, open flag, schedule: sorted slots).
- `Request` (aircraft, type LAND/TAKEOFF, earliest time, priority).
- `SeparationRule` strategy (by leader/follower categories).
- `SchedulingPolicy` (priority queue ordering: emergency > landing > take-off, then earliest time).
- `ControlTower` (mediator) processes requests, assigns slots, notifies through `Channel` (radio/datalink adapters).
--- patterns
- **Mediator** (tower) between aircraft and runways; **state** for aircraft; **strategy** for separation and priority; **observer** for displays; **command** for instructions.
--- code
```java
final class Runway {
  final String id; private boolean open = true;
  private final TreeMap<Instant, Slot> schedule = new TreeMap<>();
  synchronized Optional<Slot> earliestFeasible(Aircraft a, Instant from, SeparationRule sep) {
    Instant t = from;
    while (true) {
      Map.Entry<Instant, Slot> prev = schedule.floorEntry(t), next = schedule.ceilingEntry(t);
      if (prev != null) t = max(t, prev.getValue().end().plus(sep.after(prev.getValue().aircraft(), a)));
      if (next == null || !t.plus(sep.after(a, next.getValue().aircraft())).isAfter(next.getKey()))
        return Optional.of(new Slot(this, a, t, t.plus(a.occupancyTime())));
      t = next.getValue().end();                         // jump past the conflicting slot and retry
    }
  }
  synchronized void book(Slot s) { if (!open) throw new RunwayClosed(id); schedule.put(s.start(), s); }
}
final class ControlTower {
  private final PriorityBlockingQueue<Request> queue = new PriorityBlockingQueue<>(64, policy.comparator());
  void submit(Request r) { queue.add(r); }
  void loop() throws InterruptedException {             // single scheduler thread: no slot races
    while (true) {
      Request r = queue.take();
      Optional<Slot> best = runways.stream().filter(Runway::isOpen)
        .map(rw -> rw.earliestFeasible(r.aircraft(), r.earliest(), separation)).flatMap(Optional::stream)
        .min(Comparator.comparing(Slot::start));
      if (best.isPresent()) { best.get().runway().book(best.get()); channel.send(r.aircraft(), Instruction.cleared(best.get())); }
      else channel.send(r.aircraft(), Instruction.hold());
    }
  }
}
```
--- ext
**Emergencies**: highest priority; may bump already scheduled slots: reschedule the bumped aircraft (re-enqueue) and notify them.

**Runway closure**: mark closed; re-enqueue all its future slots for reassignment.

**Concurrency**: requests arrive on many threads; a single scheduling thread (or a lock over all runway schedules) avoids double-booking; displays read snapshots.

**Tests**: separation by category pairs; emergency preemption; closure reassignment; no overlapping slots under concurrent submissions.
--- variants
Q: Multiple airports sharing airspace.
A: A higher-level flow controller assigning arrival times (metering).
Q: Weather reduces capacity.
A: Separation strategy with weather factor; recompute schedule.
Q: Ground movement (taxiways, gates).
A: Another resource scheduler for gates and taxi routes.
--- steer
Q: Who coordinates aircraft and runways?
A: The tower as a mediator; aircraft never talk to each other.
Q: How do you keep separation?
A: Separation strategy by categories when finding feasible slots.
Q: An emergency comes in.
A: Top priority; preempt and reschedule others.
Q: Concurrent requests.
A: Single scheduler thread consuming a priority queue.
--- pitfalls
- Aircraft objects coordinating with each other directly
- Fixed separation regardless of aircraft size
- Double-booking slots from concurrent threads
- No reassignment when a runway closes
--- level
- **L4**: runways, aircraft, assign the next free slot.
- **L5**: mediator tower, separation and priority strategies, feasible-slot search, single-threaded scheduler, emergency preemption, closure handling, tests.
- **L6**: metering across airports, weather-aware capacity, safety certification concerns.
--- boxes
ControlTower:class|queue;runways;policy;separation|submit(req);loop()
Runway:class|id;open;schedule|earliestFeasible(a, from, sep);book(slot);close()
Aircraft:class|callsign;category;state|occupancyTime()
Request:class|aircraft;type;earliest;priority|
SeparationRule:interface||after(leader, follower)
SchedulingPolicy:interface||comparator()
Channel:interface||send(aircraft, instruction)
--- rels
ControlTower>Runway:has
ControlTower>SeparationRule:uses
ControlTower>SchedulingPolicy:uses
ControlTower>Channel:uses
Request>Aircraft:uses
--- prereqs
mediator-null-object, state-pattern, concurrent-collections
--- paths
- [deep] Coordinate safely :: Tower as mediator; single scheduler thread.
- [deep] Separation :: Strategy by aircraft categories; feasible-slot search.
- [deep] Emergencies :: Highest priority; preempt and reschedule others.
- [failure] A runway closes :: Re-enqueue its slots; reassign; notify.
- [variation] Weather :: Separation factor; recompute.

=== d-lld-virtual-memory
title: Paging memory unit with a cache (concurrent LLD)
topic: concurrency-practice
tier: 3
est: 45
extra: true
prompt: Design a logical memory unit: the CPU (many threads) requests pages by number; if a page is in the fast memory (a fixed number of frames), return it; on a miss, load it from slower physical storage into a frame, evicting another page if needed (LRU), writing it back if it was modified. Make it correct and efficient under concurrency.
--- words
- **Page / frame**: a fixed-size block of memory / a slot in fast memory that can hold one page.
- **Page fault (miss)**: the requested page isn't in fast memory.
- **Dirty page**: a page modified since it was loaded; must be written back before eviction.
- **Eviction policy**: which page to remove when frames are full (LRU = least recently used).
--- flow
1. **0–5**: clarify: number of frames, read/write API, eviction policy, concurrency expectations.
2. **5–15**: model: MemoryUnit, PageTable, Frame, EvictionPolicy, BackingStore.
3. **15–35**: code read/write with miss handling and eviction; then concurrency.
4. **35–45**: avoiding duplicate loads, pinning, tests.
--- req
**Use cases**: `read(page)` returns data; `write(page, data)` marks dirty; misses load from backing store; when full, evict per policy (write back dirty pages); statistics (hits, misses).

**Rules**: a page is loaded at most once at a time even if many threads miss on it simultaneously; an evicted page in use by a reader must not be overwritten mid-read.
--- model
- `Frame` (index, pageNo, data, dirty, pinCount).
- `PageTable` (pageNo → frame).
- `EvictionPolicy` interface: `LruPolicy` (linked hash map), `ClockPolicy`.
- `BackingStore` interface (`load`, `store`).
- `MemoryUnit` facade with locks and in-flight load tracking (`Map<Integer, CompletableFuture<Frame>>`).
--- patterns
- **Strategy** for eviction; **proxy**-like cache in front of the backing store; futures for de-duplicating concurrent loads (single-flight); pin counts like reference counting.
--- code
```java
final class MemoryUnit {
  private final Map<Integer, Frame> table = new HashMap<>();
  private final Map<Integer, CompletableFuture<Frame>> loading = new HashMap<>();
  private final EvictionPolicy policy; private final BackingStore store; private final Deque<Frame> free;
  byte[] read(int page) {
    Frame f = acquire(page);
    try { return f.data().clone(); } finally { release(f); }
  }
  private Frame acquire(int page) {
    CompletableFuture<Frame> wait;
    synchronized (this) {
      Frame f = table.get(page);
      if (f != null) { f.pin(); policy.touch(page); return f; }           // hit
      wait = loading.get(page);
      if (wait == null) { wait = new CompletableFuture<>(); loading.put(page, wait); startLoad(page, wait); }
    }
    Frame f = wait.join();                                                // other threads wait for the same load
    synchronized (this) { f.pin(); policy.touch(page); return f; }
  }
  private void startLoad(int page, CompletableFuture<Frame> fut) {        // called holding the lock
    Frame f = free.isEmpty() ? evictOne() : free.pop();
    executor.submit(() -> {                                               // slow I/O outside the lock
      byte[] data = store.load(page);
      synchronized (this) { f.assign(page, data); table.put(page, f); loading.remove(page); }
      fut.complete(f);
    });
  }
  private Frame evictOne() {                                              // holding the lock
    int victim = policy.victim(p -> table.get(p).pinCount() == 0);        // never evict pinned frames
    Frame f = table.remove(victim);
    if (f.dirty()) store.store(victim, f.data());                         // simple: write back synchronously
    return f;
  }
  private synchronized void release(Frame f) { f.unpin(); }
}
```
--- ext
**Write-back outside the lock**: move dirty write-back to a background writer with the frame marked "evicting" so readers don't use it.

**Finer locking**: striped locks by page, or a lock per frame plus a global table lock for structure changes.

**Policies**: LRU via linked hash map; CLOCK approximation cheaper under concurrency; LFU variants.

**Tests**: hit/miss counts; eviction order; dirty write-back; 50 threads missing on the same page cause exactly one load; pinned pages not evicted.
--- variants
Q: Database buffer pool.
A: Same design (pages from disk, pin counts, dirty write-back, LRU-K or CLOCK).
Q: Read-ahead (prefetch next pages).
A: On sequential access patterns, load the next pages asynchronously.
Q: Memory-mapped files.
A: The OS does this; discuss page faults and the page cache.
--- steer
Q: 50 threads miss on the same page.
A: Single-flight: one load in flight, others wait on its future.
Q: Which page to evict?
A: Policy strategy (LRU); skip pinned frames.
Q: Evicting a modified page.
A: Write back dirty pages first.
Q: Don't block everyone during slow I/O.
A: Do loads outside the global lock; mark frames in transition.
--- pitfalls
- Loading the same page several times concurrently
- Doing disk I/O while holding a global lock
- Evicting a frame someone is reading
- Forgetting dirty write-back
--- level
- **L4**: map of pages with LRU eviction, single-threaded.
- **L5**: frames and page table, eviction strategy, dirty write-back, single-flight loads with futures, pin counts, I/O outside locks, concurrency tests.
- **L6**: striped locking, CLOCK and read-ahead, buffer-pool designs in databases.
--- boxes
MemoryUnit:class|table;loading;policy;store;free|read(page);write(page, data)
Frame:class|index;pageNo;data;dirty;pinCount|pin();unpin();assign(p, d)
EvictionPolicy:interface||touch(page);victim(filter)
LruPolicy:class|order|touch(page);victim(filter)
BackingStore:interface||load(page);store(page, data)
--- rels
MemoryUnit>Frame:has
MemoryUnit>EvictionPolicy:uses
LruPolicy>EvictionPolicy:implements
MemoryUnit>BackingStore:uses
--- prereqs
locks, condition-variables, concurrent-collections
--- paths
- [deep] Concurrent misses on one page :: Single-flight futures; one load.
- [deep] Eviction :: LRU strategy; skip pinned; write back dirty.
- [failure] A reader holds a page being evicted :: Pin counts prevent it.
- [deep] Don't stall on I/O :: Load outside the lock; frames in transition.
- [variation] Database buffer pool :: Same design with LRU-K/CLOCK.
