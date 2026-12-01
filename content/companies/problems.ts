// Coding problems reported at companies that the portal had no page for (session 11). Two kinds:
//  - company-specific problems that are not on LeetCode (ids "c-..."), written here in our own words from the reported
//    title and idea; the exact wording you get will differ, which is the point of the clarifying questions;
//  - LeetCode problems companies were reported to ask that had no page here (ids "p-<number>"): the statement is not
//    copied, the page links to LeetCode, and the approaches are ours.
// Outside the plan (like the video-backed extra pages) until started. Listed in company banks and on topic pages'
// collapsed "Company questions" section.
import type { Problem } from "@/lib/types";

const P = (p: Omit<Problem, "tier" | "company"> & { tier?: 1 | 2 | 3 }): Problem => ({ tier: 3, company: true, ...p });
const LC = (lc: number, slug: string) => ({ lc, url: `https://leetcode.com/problems/${slug}/` });

export const COMPANY_PROBLEMS: Problem[] = [
  P({
    id: "c-http-route-matching", topic: "tries", sub: "trie-search", title: "HTTP route matching for a web framework", diff: "M",
    statement: "A web framework registers routes such as /users/:id/posts, /static/* and /health, each with a handler. Given a request path, return the handler of the best matching route and the values of its parameters (id = 42). Literal segments beat parameters, parameters beat wildcards. Design the data structure and the match function.",
    clarify: ["Is a wildcard allowed only at the end, or anywhere?", "If two routes match equally well, which wins: the first registered or an error at registration?", "Are trailing slashes and empty segments significant?", "Is matching case-sensitive?", "How many routes, and how many lookups per second (is a linear scan acceptable)?", "Do I need to support HTTP methods too (GET vs POST on the same path)?"],
    hints: ["Split paths on '/'. The routes form a tree of segments.", "Each trie node can have literal children (a map), one parameter child and one wildcard child.", "Matching is a depth-first search that tries literal first, then parameter, then wildcard, and backtracks.", "Detect conflicting routes (two different parameter names at the same position) at registration time."],
    approaches: [
      { name: "Linear scan over compiled patterns", idea: "Turn each route into a list of segment matchers; for a request, test every route and keep the most specific match (score literal > param > wildcard per position). Simple and fine for tens of routes.", time: "O(R · S) per lookup", space: "O(R · S)" },
      { name: "Segment trie with ordered backtracking", idea: "Insert each route segment by segment into a trie; a node stores literal children in a hash map plus at most one ':param' child (remembering its name) and one '*' child. Match with DFS in priority order literal → param → wildcard; collect parameter values on the way and undo them when backtracking. The first full match in this order is the most specific.", time: "O(S) typical, worst case exponential only with pathological param/wildcard mixes; bounded by the trie size", space: "O(total segments)" },
    ],
    twists: ["Add HTTP methods: store a handler map per method at the terminal node and return 405 when the path matches but the method doesn't.", "Support regex constraints on parameters (:id(\\d+)).", "Reject ambiguous registrations up front."],
    followUps: ["How do you make lookups lock-free while routes can be added at runtime? (Build a new immutable trie and swap a pointer.)", "What changes if routes number in the hundreds of thousands (an API gateway)?"],
  }),
  P({
    id: "c-template-substitution", topic: "graph-traversal", sub: "cycle-detection", title: "String template substitution with nested variables and cycle detection", diff: "M",
    statement: "You get a map of variables whose values may reference other variables, e.g. {name: \"${first} ${last}\", first: \"Ada\", last: \"Lovelace\", greeting: \"Hello ${name}\"}, and a template string. Expand every ${var} fully. Report an error if a variable is missing or if the references form a cycle (a → b → a).",
    clarify: ["What syntax marks a variable, and can it be escaped?", "Is a missing variable an error, left as is, or replaced by empty?", "Can values contain the delimiter characters literally?", "How deep can nesting go, and how large are values (is recursion depth a concern)?", "Should a cycle error name the cycle?"],
    hints: ["Treat variables as nodes and references as edges: expansion is a depth-first traversal.", "Memoise each fully expanded variable so shared sub-variables are expanded once.", "Use three colours (unvisited, in progress, done): meeting an in-progress variable means a cycle."],
    approaches: [
      { name: "Repeated replacement until stable", idea: "Replace all ${x} occurrences again and again until nothing changes, aborting after N passes as a crude cycle guard. Easy but slow, and the cycle detection is a heuristic.", time: "O(passes · total length)", space: "O(total length)" },
      { name: "DFS with memoisation and colours", idea: "expand(v): if done[v] return memo[v]; if inProgress[v] raise cycle (with the stack as the path); mark in progress; scan v's value left to right, appending literal text and expand(ref) for each reference; store memo[v]; mark done. Expanding the template is the same scan.", time: "O(total length of all expanded values)", space: "O(variables + output)" },
    ],
    twists: ["Values reference each other through a function call like ${upper(name)}.", "Expand lazily for a template that uses only a few of a million variables.", "Return all cycles, not just the first."],
    followUps: ["Iterative version to avoid stack overflow on very deep chains.", "How would you test it? (Empty template, adjacent variables, escaped delimiters, self-reference, long chains.)"],
  }),
  P({
    id: "c-car-rental-assignment", topic: "heap", sub: "heap-scheduling", title: "Car rental optimisation: fewest cars for a set of bookings", diff: "M",
    statement: "A rental agency has a list of bookings, each with a pick-up time and a return time. Assign each booking to a car so that no car is double-booked, using as few cars as possible, and return the assignment (booking → car id).",
    clarify: ["Can a car be handed out at the exact moment it is returned (are intervals half-open)?", "Is there a cleaning or transfer gap between bookings?", "Do cars sit at different locations?", "Are bookings known up front (offline) or arriving over time (online)?", "Does the answer need specific car ids or just the count?"],
    hints: ["The minimum number of cars equals the maximum number of bookings that overlap at any moment.", "Sort bookings by pick-up time.", "Keep busy cars in a min-heap by return time; free cars in a pool."],
    approaches: [
      { name: "Sweep for the count only", idea: "Turn bookings into +1 at pick-up and −1 at return, sort events (returns before pick-ups at equal times if half-open) and track the running maximum. Gives the count, not the assignment.", time: "O(n log n)", space: "O(n)" },
      { name: "Sort + min-heap of return times", idea: "Sort by pick-up. For each booking, pop every car whose return time ≤ this pick-up into a free list; reuse a free car (smallest id for determinism) or open a new one; push (return time, car) onto the heap. The number of cars opened is optimal (the meeting-rooms argument).", time: "O(n log n)", space: "O(n)" },
    ],
    twists: ["Add a minimum gap g between bookings: compare return + g ≤ pick-up.", "Cars have types and bookings ask for a type: run the algorithm per type.", "Bookings arrive online: the greedy still works if they arrive in pick-up order."],
    followUps: ["Prove the greedy is optimal.", "What if cars are at different branches and moving a car costs money? (Becomes a min-cost flow.)"],
  }),
  P({
    id: "c-count-tree-islands", topic: "trees", sub: "tree-dfs-returns", title: "Count islands in a binary tree", diff: "M",
    statement: "Each node of a binary tree holds 0 or 1. An island is a maximal group of 1-nodes connected through parent–child edges. Return how many islands the tree has.",
    clarify: ["Are only parent–child edges connections (not siblings)?", "Can the tree be empty, or very deep (recursion limits)?", "Should I also return island sizes?"],
    hints: ["A 1-node starts a new island exactly when its parent is not 1 (or it is the root).", "So one traversal with the parent's value is enough."],
    approaches: [
      { name: "Flood fill from every unvisited 1", idea: "Treat the tree as a graph with parent pointers; for every unvisited 1-node run a DFS over 1-neighbours (children and parent) and count. Works, but needs parent links or a visited set.", time: "O(n)", space: "O(n)" },
      { name: "Count island roots in one pass", idea: "Traverse with the parent's value: count a node when node.val = 1 and parentVal ≠ 1. Each island has exactly one topmost node, so this counts islands.", time: "O(n)", space: "O(height)" },
    ],
    twists: ["Return the largest island's size (post-order sum of 1-children when the node is 1).", "The tree is an n-ary tree.", "Values are colours and islands are same-colour groups."],
    followUps: ["Iterative version for a degenerate (linked-list-shaped) tree.", "Why does counting topmost nodes not miss or double-count anything?"],
  }),
  P({
    id: "c-kv-serialize", topic: "strings", sub: "string-basics", title: "Serialise and deserialise a key-value store", diff: "M",
    statement: "Write serialize(map) that turns a map from strings to strings into a single string, and deserialize(s) that turns it back into the same map. Keys and values may contain any characters, including whatever separators you pick.",
    clarify: ["Any characters at all, including newlines and non-ASCII? (Then think in bytes.)", "Must the format be human-readable?", "Is the map small enough to hold in memory, or should this stream?", "Does key order need to be preserved?"],
    hints: ["Separators fail because they can appear inside the data.", "Either escape the separator and the escape character, or prefix each field with its length.", "Length-prefixing never needs to scan the content."],
    approaches: [
      { name: "Escaping", idea: "Pick ':' between key and value and ',' between pairs; escape ':', ',' and the escape character '\\' inside data. Decode with a small state machine. Readable, but every character must be examined.", time: "O(total length)", space: "O(total length)" },
      { name: "Length-prefixed fields", idea: "Write each key and value as <length>#<bytes>, e.g. 3#cat5#tiger. To decode, read digits up to '#', then take exactly that many characters. No escaping, unambiguous for any content.", time: "O(total length)", space: "O(total length)" },
    ],
    twists: ["Values become nested maps or lists (recursive length-prefixed encoding, or a type tag per field).", "The file is huge: stream entries and support reading one key without loading everything (add an index).", "Add a version number and a checksum."],
    followUps: ["How do you count length with multi-byte Unicode? (Encode as UTF-8 bytes and count bytes.)", "Compare with JSON and Protocol Buffers."],
  }),
  P({
    id: "c-credit-tracker", topic: "heap", sub: "heap-scheduling", title: "Credit tracking: user balances with expiring grants", diff: "H",
    statement: "Build a service that tracks usage credits (for example GPU or token credits) per user. grant(user, id, amount, startTime, expiryTime) adds credits valid in [start, expiry). subtract(user, amount, time) spends credits at a time, always using the grant that expires soonest first. balance(user, time) returns the credits available at that time. Calls can arrive out of time order.",
    clarify: ["Can subtract be called with a time earlier than calls already processed?", "What happens if a user tries to spend more than they have: fail, or go negative?", "Are grant ids unique, and can a grant be revoked?", "How many users, grants per user, and calls per second?"],
    hints: ["If calls are in time order, a min-heap of active grants by expiry gives 'soonest expiry first'.", "Out-of-order calls break incremental state: store the events and replay them for a query.", "Replaying a user's events sorted by time is simple and correct; optimise later."],
    approaches: [
      { name: "Event log + replay per query", idea: "Keep each user's grants and subtractions as events. For balance(t): take events with time ≤ t, sort by time (grants before subtractions at equal times), replay with a min-heap of (expiry, remaining) dropping expired grants and spending from the top. Correct even with out-of-order calls.", time: "O(k log k) per query for k events", space: "O(k)" },
      { name: "Incremental state when calls are ordered", idea: "If times only move forward, keep the heap live: on each call, pop expired grants, then apply. Each grant is pushed and popped once.", time: "O(log k) amortised per call", space: "O(k)" },
    ],
    twists: ["Revoke a grant after some of it was spent.", "Many users: shard by user; each user's log is independent.", "Snapshots: checkpoint replay state every N events so queries replay only from the last checkpoint."],
    followUps: ["How would this run as a real service with concurrent subtracts? (Per-user serialisation, idempotency keys for retries.)", "How do you test tie-breaking at exactly the expiry time?"],
  }),
  P({
    id: "c-follow-graph-snapshots", topic: "design-ds", sub: "time-versioned", title: "Follow graph with snapshots and recommendations", diff: "H",
    statement: "Implement a social follow graph: follow(a, b), unfollow(a, b), isFollowing(a, b). Add snapshot(), which returns an id, and isFollowing(a, b, snapshotId) to answer as of that snapshot. Finally recommend(a, k): the k accounts a does not follow that are followed by the most of the accounts a follows.",
    clarify: ["How many snapshots, and how many edges change between them?", "Are snapshots read often or rarely?", "Ties in recommendations: by id, or by recency?", "Should recommend exclude a itself and accounts a blocked?"],
    hints: ["Copying the whole graph per snapshot is the brute force; most edges don't change between snapshots.", "Store each edge's history: a sorted list of (snapshotId, isFollowing) changes; binary-search it (like a time-based key-value store).", "Recommendations are friends-of-friends counting plus a top-k heap."],
    approaches: [
      { name: "Full copy per snapshot", idea: "Snapshot copies every adjacency set. Queries are O(1) but memory is O(E) per snapshot.", time: "O(E) per snapshot, O(1) per query", space: "O(E · snapshots)" },
      { name: "Versioned edges", idea: "Keep a global snapshot counter. Each change appends (currentSnapshot, state) to that edge's history (overwriting if the last entry has the same snapshot). Historical queries binary-search the history for the last entry with id ≤ the asked snapshot. Current state is the last entry.", time: "O(1) change, O(log h) historical query", space: "O(changes)" },
      { name: "Recommendations", idea: "For each followee f of a, for each g that f follows, count g if g ≠ a and a doesn't follow g. Keep the top k with a size-k min-heap.", time: "O(sum of followees' out-degrees · log k)", space: "O(candidates)" },
    ],
    twists: ["Recommend as of a snapshot.", "Celebrities with millions of followers make the counting explode: sample, cap fan-out, or precompute offline.", "Weight recommendations by how recently the follows happened."],
    followUps: ["How would this look as a distributed service? (Shard by user; the friends-of-friends step becomes a fan-out query or an offline job.)"],
  }),
  P({
    id: "c-mini-sql", topic: "design-ds", sub: "iterators", title: "In-memory database with SQL-like operations", diff: "H",
    statement: "Build an in-memory table store. createTable(name, columns); insert(name, row); select(name, columns, where, orderBy) where 'where' is a list of conditions (column, operator, value) joined by AND, and orderBy is a list of (column, ascending). Return the matching rows with only the requested columns. Later parts often add indexes, OR, and joins.",
    clarify: ["Which operators: =, !=, <, >, and string comparisons?", "Types: are values typed per column or mixed?", "How should NULL / missing values sort?", "Is it single-threaded?", "How big can tables get (is a full scan acceptable for now)?"],
    hints: ["Start with the simplest correct version: rows as maps, filter with all conditions, sort with a multi-key comparator, then project.", "Keep parsing (if any) separate from execution.", "Indexes: a sorted structure per indexed column turns range conditions into a binary search."],
    approaches: [
      { name: "Scan, filter, sort, project", idea: "Store rows as dictionaries in insertion order. select: filter rows where every condition holds, sort with a comparator that walks the orderBy list (reversing for descending), then project the requested columns. Clean, testable, and what the first part usually wants.", time: "O(n log n) per query", space: "O(n)" },
      { name: "With indexes", idea: "createIndex(table, column) keeps a hash map (equality) or a sorted list / tree (ranges) from value to row ids. The planner picks the most selective indexed condition to get candidate ids, then applies the rest as filters.", time: "O(log n + matches) for an indexed range", space: "O(n) per index" },
    ],
    twists: ["Add OR and parentheses (parse into an expression tree, evaluate per row).", "Add an inner join on two tables (hash join on the join column).", "Add transactions with rollback (an undo log)."],
    followUps: ["How would you test it (a table of cases per operator, ties in ordering, empty results)?", "What would you change for a million rows?"],
  }),
  P({
    id: "c-query-string-parser", topic: "strings", sub: "string-basics", title: "URL query string parser", diff: "M",
    statement: "Parse the query part of a URL, like a=1&b=hello%20world&tags=x&tags=y&flag&user[name]=ada, into a structured result: decode percent-escapes and '+', group repeated keys into lists, treat a key without '=' as present with an empty value, and (as an extension) turn bracketed keys into nested objects.",
    clarify: ["Should '+' mean a space (form encoding) or a literal plus?", "Repeated keys: always a list, or a list only when repeated?", "What about malformed escapes like %zz: error or keep literally?", "Is the input the whole URL or only the part after '?', and should a '#fragment' be ignored?"],
    hints: ["Split on '&' first, then each part on the first '=' only (values may contain '=').", "Decode after splitting, not before (an encoded %26 must not split a pair).", "Bracket nesting: split 'user[name][first]' into a path of keys and walk/create objects."],
    approaches: [
      { name: "Split and decode", idea: "Strip everything up to '?' and after '#'. Split on '&', skip empties; split each pair on the first '='; percent-decode key and value (and '+' to space if form-encoded); append to a list per key. Return single values or lists per the agreed rule.", time: "O(length)", space: "O(length)" },
      { name: "Nested keys", idea: "Parse 'a[b][c]' into ['a','b','c'] and insert the value along that path, creating objects; 'a[]' appends to a list. Report conflicts (a key used both as a scalar and an object).", time: "O(length)", space: "O(length)" },
    ],
    twists: ["Also write the inverse: build a query string from the structure (encode reserved characters).", "Preserve the original order of parameters.", "Handle a 10 MB query string without quadratic string building."],
    followUps: ["Which characters must be escaped and why?", "Write the tests you would add for edge cases."],
  }),
  P({
    id: "c-kv-ttl", topic: "design-ds", sub: "lru-lfu", title: "In-memory key-value store with expiration", diff: "M",
    statement: "Implement set(key, value, ttlSeconds), get(key) and delete(key) for an in-memory store where each key expires ttl seconds after it was set. Expired keys must never be returned. Discuss how expired keys get cleaned up so memory doesn't grow forever.",
    clarify: ["Is a ttl optional (keys that never expire)?", "Does set on an existing key reset its ttl?", "Is the clock injectable for tests?", "Single-threaded or concurrent?", "Is there a memory limit (then add eviction)?"],
    hints: ["Store the absolute expiry time with each value; get checks it (lazy expiry).", "Lazy expiry alone leaks keys that are never read again: add active cleanup.", "A min-heap of (expiry, key) lets a cleaner pop everything already expired; skip stale heap entries whose key was overwritten."],
    approaches: [
      { name: "Lazy expiry only", idea: "map[key] = (value, expiresAt). get returns null and deletes the key if now ≥ expiresAt. Simple and correct, but unread expired keys stay in memory.", time: "O(1)", space: "O(keys ever set)" },
      { name: "Lazy + heap-driven cleanup", idea: "Also push (expiresAt, key, version) onto a min-heap. A cleanup step (on each call, or a timer) pops entries while the top has expired and removes the key only if its version still matches (a later set changes the version).", time: "O(log n) set, O(1) get, amortised cleanup", space: "O(live keys + stale heap entries)" },
      { name: "Sampling (what Redis does)", idea: "Periodically sample a few keys with a ttl, delete the expired ones, and repeat while many in the sample were expired. Bounded work per cycle with no extra structure.", time: "O(sample) per cycle", space: "O(keys)" },
    ],
    twists: ["Add a maximum size with LRU eviction on top (combine with an LRU list).", "Make it thread-safe (a lock, or striped locks by key hash).", "Persist across restarts."],
    followUps: ["How do you test expiry without sleeping? (Inject a clock.)", "Why does Redis combine lazy and active expiry?"],
  }),
  P({
    id: "c-lazy-heap", topic: "heap", sub: "heap-internals", title: "Heap with lazy deletion (and a queue from scratch)", diff: "M",
    statement: "Support add(x), remove(x) (remove one occurrence of any value, not just the top), getMin() and getMax(), all fast. A common warm-up beforehand is implementing a fixed-capacity queue from scratch with a circular array.",
    clarify: ["Are duplicates allowed, and does remove delete one copy?", "What should getMin return on an empty structure?", "How many operations, and is memory tight?", "Do I need both min and max, or only one?"],
    hints: ["A binary heap can't delete an arbitrary element cheaply, but it can ignore it later.", "Keep a count of pending deletions per value; when a deleted value reaches the top, pop it then.", "For min and max, keep two heaps sharing one deletion map, or use a balanced tree / sorted multiset."],
    approaches: [
      { name: "Two heaps + lazy deletion", idea: "Push each value onto a min-heap and a max-heap; keep live counts. remove(x) just decrements x's live count (and a per-heap pending count). getMin/getMax first pop tops whose pending count is positive. Each value is popped at most once per heap.", time: "O(log n) amortised", space: "O(n)" },
      { name: "Sorted multiset", idea: "A balanced BST with counts (TreeMap / SortedList) gives first, last and delete directly.", time: "O(log n)", space: "O(n)" },
      { name: "Circular-array queue", idea: "Array of capacity c, head index and size; enqueue writes at (head + size) mod c, dequeue reads at head and advances it. Grow by copying into a twice-larger array in order.", time: "O(1) amortised", space: "O(c)" },
    ],
    twists: ["Sliding-window median uses exactly this lazy-deletion trick.", "Make the queue thread-safe and blocking (a bounded buffer with condition variables).", "Memory must stay bounded: rebuild a heap when stale entries exceed half its size."],
    followUps: ["Why is lazy deletion amortised O(log n)?", "When would you prefer the sorted multiset?"],
  }),
  P({
    id: "p-359", ...LC(359, "logger-rate-limiter"), topic: "design-ds", sub: "stream-counters", title: "Logger Rate Limiter", diff: "E", premium: true,
    statement: "A logger receives messages with timestamps (seconds, non-decreasing). Print a message only if the same message wasn't printed in the last 10 seconds; return whether each message should print. (LeetCode Premium; reported at Google, often with follow-ups on memory and on a sliding ±10 s window.)",
    clarify: ["Are timestamps non-decreasing?", "Is the window exactly 10 seconds, and does a message at t + 10 print?", "How many distinct messages (memory)?", "Can calls be concurrent?"],
    hints: ["Remember the last time each message printed.", "Memory grows with distinct messages: clean up entries older than 10 s.", "A queue of (time, message) in arrival order lets you expire old entries cheaply."],
    approaches: [
      { name: "Hash map of last print time", idea: "shouldPrint(t, m): if m not in map or t − map[m] ≥ 10, set map[m] = t and return true; else false.", time: "O(1)", space: "O(distinct messages)" },
      { name: "Map + queue for bounded memory", idea: "Also push (t, m) on print; before each call pop entries older than t − 10 and delete them from the map (if the map still holds that time). Memory holds only the last 10 seconds.", time: "O(1) amortised", space: "O(messages in 10 s)" },
    ],
    twists: ["Timestamps can arrive slightly out of order.", "A message must not print if it appeared (printed or not) in the last 10 s.", "Many servers: the state must be shared (a distributed rate limiter)."],
    followUps: ["What changes if the window is ±10 s around each message (look ahead)? (Buffer messages for 10 s before deciding.)"],
  }),
  P({
    id: "p-2475", ...LC(2475, "number-of-unequal-triplets-in-array"), topic: "arrays-hashing", sub: "counting-patterns", title: "Number of Unequal Triplets in Array", diff: "E",
    statement: "Count the index triplets i < j < k whose three values are pairwise different. (Reported in Google L4 lists; the follow-up is doing it faster than checking every triplet.)",
    clarify: ["How large is the array (is O(n³) fine)?", "Value range?", "Return count only?"],
    hints: ["Order of indices doesn't matter for 'pairwise different' once you count by value groups.", "Group equal values: a triplet takes one element from three different groups.", "Process groups one by one with counts of elements before and after."],
    approaches: [
      { name: "Three loops", idea: "Check every i < j < k.", time: "O(n³)", space: "O(1)" },
      { name: "Counting by groups", idea: "Count each value's frequency. Walk the groups keeping left = elements in earlier groups; for a group of size c, right = n − left − c, add left · c · right, then left += c. Every unequal triplet is counted once, at its middle group.", time: "O(n)", space: "O(distinct values)" },
    ],
    twists: ["Count triplets where exactly two are equal.", "Generalise to quadruples (DP over groups: number of ways to pick k groups)."],
    followUps: ["Prove each triplet is counted exactly once."],
  }),
  P({
    id: "p-755", ...LC(755, "pour-water"), topic: "arrays-hashing", sub: "dynamic-arrays", title: "Pour Water", diff: "M", premium: true,
    statement: "Terrain heights are given per column. Drop V units of water one at a time at column K; each unit moves left if it can eventually fall lower, else right, else stays at K, following the precise movement rules in the LeetCode statement. Return the final heights. (LeetCode Premium; reported in Google L4 lists.)",
    clarify: ["Does water at the edges fall off the world or stay?", "Exact tie rules: which lower spot does a droplet choose?", "How large are V and the array (is simulation per droplet fine)?"],
    hints: ["Simulate one droplet at a time.", "Scan left while the next column is not higher; remember the lowest position seen (the first one when equal, closest to K, per the rules).", "If the left scan found a strictly lower spot, put the water there; otherwise scan right; otherwise stay at K."],
    approaches: [
      { name: "Per-droplet simulation", idea: "For each unit: walk left from K while h[i−1] ≤ h[i], tracking the best index where height strictly decreases; if found, increment it. Otherwise do the same to the right. Otherwise increment h[K].", time: "O(V · n)", space: "O(1)" },
    ],
    twists: ["Water can fall off the edges.", "Many drop points.", "Return the water amount per column, not total heights."],
    followUps: ["Can you avoid rescanning from K for every droplet? (Usually not needed at interview sizes; discuss caching the last landing spot.)"],
  }),
  P({
    id: "p-1242", ...LC(1242, "web-crawler-multithreaded"), topic: "graph-traversal", sub: "bfs", title: "Web Crawler Multithreaded", diff: "M", premium: true,
    statement: "Starting from a URL, crawl every page on the same hostname using an HtmlParser.getUrls(url) interface that is slow, returning all URLs found. Use multiple threads. (LeetCode Premium; reported at Anthropic, where interviews often go further into real concurrency trade-offs.)",
    clarify: ["What counts as the same host (subdomains? scheme?)", "Is getUrls thread-safe, and can it fail or time out?", "Is there a limit on threads or on pages?", "Must the result order be deterministic?"],
    hints: ["It is BFS over a graph whose edges are slow to discover.", "The visited set must be thread-safe, and 'check then add' must be one atomic step.", "Know when to stop: track in-flight work, not just an empty queue."],
    approaches: [
      { name: "Thread pool + concurrent visited set", idea: "Submit the start URL to an executor. Each task fetches links, filters by host, and for each link does visited.add(link) atomically (a concurrent set or a lock); if it was new, submit a task. Wait until the count of pending tasks reaches zero (a counter or futures list), then return visited.", time: "O(pages + links) work, wall time ≈ depth × fetch latency / parallelism", space: "O(pages)" },
      { name: "Level-by-level BFS with parallel fetch", idea: "Fetch all URLs of the current frontier in parallel (invokeAll), merge new same-host links into the next frontier, repeat. Simpler to reason about; slower because each level waits for its slowest page.", time: "Same work; levels act as barriers", space: "O(pages)" },
    ],
    twists: ["Politeness: at most k requests per host at a time and a delay between them.", "Retries with backoff and a timeout per fetch.", "Async I/O instead of threads (asyncio)."],
    followUps: ["How do you make this a distributed crawler? (See the web crawler system design.)", "Why can 'if not visited: add' race, and how do you fix it?"],
  }),
  P({
    id: "p-609", ...LC(609, "find-duplicate-file-in-system"), topic: "arrays-hashing", sub: "hash-tables", title: "Find Duplicate File in System", diff: "M",
    statement: "Given directory listings with file names and contents, group the paths of files that have identical content. (Reported at Anthropic; the real-world follow-ups matter more than the parsing: huge files, a real file system, hashing.)",
    clarify: ["Are contents given inline or must files be read from disk?", "How large are files and how many are there?", "Is a hash collision acceptable or must duplicates be verified byte by byte?", "Symlinks and hard links?"],
    hints: ["Map content → list of paths.", "For real files: group by size first, then by a hash of the first block, then a full hash, then compare bytes.", "Read files in chunks, never whole."],
    approaches: [
      { name: "Hash map from content", idea: "Parse each listing into (path, content); append path to map[content]; return groups with more than one path.", time: "O(total input)", space: "O(total input)" },
      { name: "Size → partial hash → full hash (real file system)", idea: "Walk the tree; bucket by file size (cheap, from metadata); within a bucket, hash the first 4 KB; within matching partial hashes, compute a full streaming hash (e.g. SHA-256); optionally confirm with a byte comparison.", time: "O(bytes read), usually far less than all bytes", space: "O(files)" },
    ],
    twists: ["Files are 10 GB each.", "Millions of files across machines (map-reduce by size, then hash).", "Files change while you scan."],
    followUps: ["Which hash would you use and why? What is the chance of a collision?"],
  }),
  P({
    id: "p-631", ...LC(631, "design-excel-sum-formula"), topic: "design-ds", sub: "iterators", title: "Design Excel Sum Formula", diff: "H", premium: true,
    statement: "Build a small spreadsheet: set a cell's value, get a cell's value, and set a cell to the sum of a list of cells and ranges; cells that depend on others update when those change. (LeetCode Premium; reported at Airbnb. See also the spreadsheet low-level design question.)",
    clarify: ["Can formulas reference cells that contain formulas (chains)?", "Do I recompute on read or on write?", "Can cycles happen, and what then?", "How big is the sheet and how often are reads vs writes?"],
    hints: ["Store, per cell, either a value or a formula (a map from referenced cell to count, since ranges can repeat a cell).", "Recompute on read recursively is simplest; caching needs invalidation.", "Push model: keep reverse edges (who depends on me) and update dependants in topological order."],
    approaches: [
      { name: "Recompute on read", idea: "get(cell): if it has a formula, return the sum of get() over its references (with multiplicity); else its value. set clears the formula. Simple; reads cost the size of the dependency tree.", time: "O(dependency tree) per get", space: "O(cells + references)" },
      { name: "Cached values with dependency propagation", idea: "Keep cached values and reverse edges. On set or formula change, update the cell and propagate the change through dependants in topological order (or by delta: a dependant's value changes by count × delta).", time: "O(affected cells) per write, O(1) per read", space: "O(cells + edges)" },
    ],
    twists: ["Detect and reject cycles.", "Add other functions (AVG, MAX) where deltas don't work.", "Undo/redo."],
    followUps: ["Which model would you pick for a read-heavy sheet? For a write-heavy one?"],
  }),
];
