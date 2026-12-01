=== d-denylist
title: Distributed denylist (block bad IPs and accounts everywhere, fast)
topic: security
tier: 3
est: 45
extra: true
prompt: Design a system that lets security teams block an IP address, IP range or account, and enforces the block on every request across thousands of servers in many regions within seconds, without slowing requests down.
--- words
- **Denylist**: a list of things (IPs, ranges, accounts) whose requests must be refused.
- **CIDR range**: a block of IP addresses written like 203.0.113.0/24 (all 256 addresses starting 203.0.113).
- **Propagation delay**: how long a new block takes to reach every server.
- **Bloom filter**: a compact structure that answers "definitely not in the set" or "maybe in the set".
- **Fail open / fail closed**: when the check can't run, allow traffic (open) or block it (closed).
--- flow
1. **0–5, requirements**: what is blocked (single IP, ranges, accounts), how fast it must apply, who adds entries, expiry, audit.
2. **5–10, estimates**: millions of entries, millions of requests per second, a lookup budget of well under a millisecond.
3. **10–20, design**: control plane (admin API, store, versioning) and data plane (an in-memory copy on every server or edge proxy).
4. **20–35, deep dives**: fast range lookups (a trie of IP prefixes), pushing updates in seconds, consistency of versions, memory size.
5. **35–45, wrap**: failure modes (fail open vs closed), abuse of the admin API, monitoring false blocks.
--- req
**Functional**
- Add or remove an entry: IP, CIDR range (IPv4 and IPv6) or account id, with a reason, an owner and an optional expiry.
- Every request is checked; blocked requests get a 403 (or are dropped at the edge).
- Search and audit: who blocked what, when and why; undo.

**Non-functional**
- **Fast**: the check adds microseconds, not milliseconds.
- **Fresh**: a new block applies everywhere within ~10 seconds (emergencies) .
- **Available**: the check keeps working when the central service is down.
- **Safe**: a bad entry (blocking 0.0.0.0/0) must not take down the site.
--- est
- **Entries**: ~10 million IPs and ranges plus a few million accounts. As raw keys: IPv4 ~4 bytes, IPv6 ~16 bytes, plus metadata → a few hundred MB if stored naively; a prefix trie or sorted range table is ~100–300 MB.
- **Checks**: every request, say 5 million requests per second globally, so the lookup must be local, never a network call.
- **Updates**: a few per second normally, bursts of thousands during an attack.
--- api
- `POST /denylist {type: ip|cidr|account, value, reason, ttl}` → entry id, version
- `DELETE /denylist/{id}`; `GET /denylist?value=...` (does anything cover this IP?)
- Data plane library: `isBlocked(ip, accountId) → bool` (local, in memory)
- Distribution: `GET /snapshot?version=N` and a stream of deltas after version N
--- hl
**Control plane**: an admin service validates entries (rejects absurdly wide ranges without a second approver), writes them to a strongly consistent store with a monotonically increasing **version**, and appends each change to a change log.

**Distribution**: a publisher turns the store into a compact **snapshot** (a prefix trie or sorted range array) every few minutes and streams **deltas** (add/remove with version) through a pub/sub system to every region.

**Data plane**: each edge proxy or server keeps the snapshot in memory, applies deltas in version order, and checks every request locally: account id in a hash set, IP in the prefix trie (longest-prefix match). It reports its current version so lagging nodes are visible.
--- deep
**1. Fast IP and range lookups**: a binary trie over IP bits (or a compressed radix trie) answers "is this address inside any blocked prefix?" in at most 32 (IPv4) or 128 (IPv6) steps, effectively constant time. Alternative: sort non-overlapping ranges and binary-search. A Bloom filter in front helps only for exact keys, not ranges.

**2. Seconds-level propagation**: push, don't poll. Deltas go out over a pub/sub topic per region; each node acknowledges its version. Nodes that miss deltas (version gap) fetch the next snapshot plus later deltas. Emergencies get a priority channel.

**3. Consistency**: versions make every node's state "snapshot N plus deltas up to M". Applying in order makes state deterministic; a node never mixes versions.

**4. Safety**: guardrails in the control plane (maximum range size, rate limits on changes, two-person approval for wide blocks, automatic expiry), and canary rollout of large changes to a few nodes first. **Fail open** for the denylist itself (a stale list is better than blocking everyone) but keep the last good snapshot on disk.

**5. Memory**: a few hundred MB per node is acceptable for edge proxies; very small devices can hold a Bloom filter for accounts and ask a regional cache on "maybe".
--- wrap
**Failures**: control plane down → nodes keep their last snapshot; pub/sub delay → snapshot catch-up; a poison entry → automatic rollback by version.

**Monitoring**: propagation lag per region, block rate per entry (a sudden spike may mean an over-wide block), false-positive reports, node versions.

**At 10×**: more entries → compressed tries and sharding by IP space across edge tiers.
--- variants
Q: Rate-limit instead of block.
A: Entries carry an action (block, throttle, captcha); the data plane applies the action; throttling needs counters (see the rate limiter).
Q: Allowlists that override blocks.
A: Check the allowlist first; precedence rules are versioned with the data.
Q: Blocks driven automatically by an abuse model.
A: The model writes entries with short TTLs and confidence; human review for long blocks; strict rate limits on automated additions.
--- steer
Q: Why not call a central denylist service on each request?
A: Millions of requests per second and a tight latency budget: the check must be local, in memory.
Q: How do you match IP ranges quickly?
A: Longest-prefix match in a binary or radix trie (or binary search over sorted ranges).
Q: A block must apply worldwide in 10 seconds.
A: Push deltas through pub/sub with versions; snapshot catch-up for gaps; monitor lag.
Q: Someone blocks 0.0.0.0/0 by mistake.
A: Guardrails (size limits, approvals), canary rollout, instant rollback by version, fail open.
--- pitfalls
- A network call to a central service on every request
- Linear scans over ranges
- No versioning, so nodes drift
- No guardrails against over-wide blocks
--- level
- **L4**: central store plus local cache with periodic refresh; hash set for exact IPs.
- **L5**: prefix trie for ranges, versioned snapshots plus pushed deltas, propagation monitoring, fail-open policy, guardrails.
- **L6**: multi-tier edge distribution, automated abuse integration with TTLs, canarying of risky changes, cost of memory at every node.
--- nodes
admin|Security console|client|0|40|Security engineers add and remove entries.
ctl|Denylist admin API|service|190|40|Validates entries, enforces guardrails, assigns versions.
db|Entry store (versioned)|db|400|40|Source of truth with change log.
pub|Snapshot + delta publisher|worker|400|180|Builds compact tries; streams versioned deltas.
bus|Regional pub/sub|queue|190|180|Pushes deltas to every node in seconds.
edge|Edge proxies (local trie)|edge|190|310|Check every request in memory; report their version.
user|Client requests|client|0|310|Normal traffic hitting the edge.
mon|Lag and block-rate monitor|worker|620|180|Alerts on lagging nodes and suspicious block spikes.
--- edges
admin>ctl|add / remove
ctl>db|versioned write
db~pub|change log
pub~bus|deltas + snapshots
bus~edge|push
user>edge|request
edge~mon|version, block counts
--- prereqs
cache-patterns, abuse-ddos
--- paths
- [deep] Make the check fast :: Local in-memory lookup: hash set for accounts, prefix trie (longest-prefix match) for IPs and ranges.
  - IPv6 ranges too :: Radix trie over 128 bits; same constant-time bound.
- [deep] Apply a new block everywhere in seconds :: Push versioned deltas via pub/sub; snapshot catch-up on gaps; monitor lag.
- [failure] Someone blocks the whole internet :: Guardrails (size limits, approvals, rate limits), canary rollout, rollback by version.
- [failure] The control plane is down :: Nodes keep the last good snapshot; fail open; persist snapshot locally.
- [variation] Throttle instead of block :: Action per entry; counters at the edge; captcha option.

=== d-leaderboard
title: Online game leaderboard (top players in real time)
topic: storage-search
tier: 2
est: 45
extra: true
prompt: Design a leaderboard for an online game with 50 million players: scores update in real time, anyone can see the global top 100, their own rank, and the players just above and below them, plus daily and weekly boards.
--- words
- **Rank**: a player's position when everyone is sorted by score.
- **Sorted set**: a structure that keeps members ordered by score with fast rank lookups (Redis ZSET).
- **Sharding**: splitting data across machines.
- **Approximate rank**: an estimate ("top 3%") instead of an exact position, cheaper at huge scale.
--- flow
1. **0–5**: clarify: score updates (absolute or increments), ties, which boards (global, friends, daily), exact or approximate rank.
2. **5–10**: estimates: 50 M players, peak 100 k score updates per second, many more reads.
3. **10–20**: single sorted set design; APIs; persistence.
4. **20–35**: scaling past one node: sharding by score ranges vs by player; exact rank cost; time-windowed boards.
5. **35–45**: failures, cheating, friends boards.
--- req
**Functional**: submit score; top N; my rank and score; neighbours (k above and below); daily, weekly, all-time boards; friends board.

**Non-functional**: updates visible within a second or two; top-N reads in a few milliseconds; tens of thousands of updates per second; boards survive node failures.
--- est
- 50 M players × (id 8 B + score 8 B + overhead ~50 B) ≈ 3–4 GB in a sorted set: fits one large in-memory node, but leaves no headroom for spikes, many boards and replicas.
- Writes: 100 k/s peak; reads: top-100 is hot and cacheable; my-rank queries maybe 50 k/s.
--- api
- `POST /scores {playerId, delta | score, gameId, ts}`
- `GET /boards/{board}/top?n=100`
- `GET /boards/{board}/players/{id}` → score, rank, neighbours
- `GET /boards/{board}/friends/{id}`
--- hl
1. Game servers send score events to an **ingest service** (validates, dedupes by event id) which writes to a durable **event log** and updates the **leaderboard store**: in-memory sorted sets (Redis ZSET) keyed per board (global, daily-2026-12-01, weekly-W48).
2. **Reads**: top-N served from a tiny cache refreshed every second; rank and neighbours via `ZREVRANK` and `ZREVRANGE` around the player.
3. **Persistence**: the event log plus periodic snapshots of the sorted sets in a database rebuild boards after failures.
4. Time-windowed boards are separate sorted sets with expiry; an all-time board is never reset.
--- deep
**1. Past one node**: shard by **player id** (each shard has a sorted set of its players): updates are easy, top-N = merge each shard's top-N (cheap), but exact rank needs counting players above the score on every shard (a scatter-gather of `ZCOUNT`). Shard by **score range**: rank is easy (sum of counts in higher ranges + local rank), but a player moving between ranges means a move between shards, and hot ranges skew load.

**2. Exact vs approximate rank**: for the top few thousand, exact ranks; for everyone else, a histogram of score buckets gives "rank ≈ 1,204,000 (top 3%)" in O(buckets). Players rarely care about the exact millionth place.

**3. Ties**: break by earliest time reaching the score: store score as (score, −timestamp) packed into one sortable number.

**4. Windows**: daily and weekly boards as separate keys; a new key per period; old keys expire. Avoid deleting millions of members at midnight.

**5. Friends**: fetch the friend list (hundreds), batch-read their scores, sort in memory.
--- wrap
**Failures**: a sorted-set node dies → replica takes over; rebuild from snapshot + event log replay. **Cheating**: validate scores server-side (game servers, not clients), rate-limit, flag outliers. **Monitoring**: update lag, read latency, shard balance.
--- variants
Q: 1 billion players.
A: Shard by player id, exact rank only for the top tier, histogram-based approximate rank for the rest.
Q: Leaderboard per tournament with 10 k players.
A: A single sorted set per tournament; trivial.
Q: Scores can decrease.
A: Sorted sets handle updates either way; increments become absolute writes.
--- steer
Q: Why not ORDER BY score in SQL for each request?
A: Sorting 50 M rows per request is far too slow; keep a structure that's always sorted.
Q: How do you get a player's rank?
A: ZREVRANK in a sorted set (log n); across shards, sum counts above the score.
Q: Midnight resets of daily boards.
A: New key per day; old ones expire; no mass delete.
Q: How do you handle ties?
A: Encode tie-breaking (earlier time wins) into the sort key.
--- pitfalls
- Sorting a database table on every read
- Mass deleting at period boundaries
- Trusting client-submitted scores
- Promising exact rank for 50 M players on every request without considering cost
--- level
- **L4**: Redis sorted set, top-N and rank APIs, separate daily board.
- **L5**: sharding trade-offs (by player vs by score), approximate rank via histograms, tie-breaking keys, rebuild from event log.
- **L6**: billion-player design, anti-cheat pipeline, cost of exactness as a product decision.
--- nodes
game|Game servers|client|0|150|Report validated score events.
ing|Score ingest|service|190|150|Validates, dedupes by event id, writes log and boards.
log|Score event log|queue|190|300|Durable history for replay and anti-cheat.
zset|Leaderboard store (sorted sets)|cache|420|150|One sorted set per board and period; replicated.
topc|Top-N cache|cache|420|20|Refreshed every second for the hottest read.
api|Leaderboard API|service|620|90|Top-N, rank, neighbours, friends boards.
snap|Snapshots|db|420|300|Periodic copies to rebuild after failures.
--- edges
game>ing|score event
ing>zset|ZADD / ZINCRBY
ing~log|append
zset~topc|refresh
api>topc|top N
api>zset|rank, neighbours
zset~snap|snapshot
--- prereqs
redis-memcached, partition-schemes, hot-keys
--- paths
- [deep] Get a player's rank fast :: Sorted set with ZREVRANK; log n per query.
  - Sharded by player id :: Sum counts above the score on every shard; or approximate with a histogram.
- [deep] Daily and weekly boards :: New sorted set per period, expiring; never mass-delete.
- [deep] Ties :: Encode (score, earliest time) into one sortable key.
- [failure] A leaderboard node dies :: Replica promotion; rebuild from snapshot plus event-log replay.
- [variation] One billion players :: Exact rank for top tier; histogram ranks for the rest.

=== d-price-tracker
title: Price-drop tracker (CamelCamelCamel-style alerts)
topic: stream-processing
tier: 2
est: 45
extra: true
prompt: Design a service where users paste a product link from a shopping site, see its price history, and get notified when the price drops below a target they set. Millions of products, tens of millions of alerts.
--- words
- **Crawler / fetcher**: a job that downloads product pages (or calls an API) to read the current price.
- **Price history**: the series of (time, price) points for a product.
- **Alert rule**: "tell me when product P is below ₹X".
- **Polling budget**: how many fetches per second you can afford without being blocked.
--- flow
1. **0–5**: requirements: which sites, how often prices refresh, alert channels, history charts.
2. **5–10**: estimates: 10 M tracked products, 50 M alerts; fetch budget.
3. **10–20**: product registry, scheduler, fetchers, price store, alert matcher, notifier.
4. **20–35**: fetch scheduling by popularity, matching alerts efficiently, avoiding duplicate notifications.
5. **35–45**: blocking by sites, failures, product-architecture details (API and data model, as in Meta's product round).
--- req
**Functional**: add a product by URL; set a target price; view price history chart; get an email or push notification when the price drops below the target; manage alerts.

**Non-functional**: popular products refreshed at least hourly; notifications within minutes of a detected drop; each alert fires once per drop; polite crawling.
--- est
- 10 M products; if each is fetched every 6 hours on average → ~460 fetches/s; popular products hourly, long-tail daily.
- History: 10 M products × 4 points/day × 16 B ≈ 640 MB/day → time-series store with downsampling.
- Alerts: 50 M rules; drops trigger maybe 100 k notifications/day.
--- api
- `POST /products {url}` → productId (normalised: one product per canonical URL)
- `GET /products/{id}/history?from&to`
- `POST /alerts {productId, targetPrice, channel}`; `DELETE /alerts/{id}`
- Internal: `PriceObserved {productId, price, currency, ts}`
--- hl
1. **Product registry** canonicalises URLs (strip tracking parameters) so users share one product.
2. **Scheduler** decides when each product is due, using priority (number of alerts, recent volatility, views).
3. **Fetchers** (per-site adapters: official APIs where possible, else page parsing) fetch, parse price, and emit `PriceObserved` events to a queue; per-site rate limits.
4. **Price store**: a time-series table (product, time) with downsampling for old data; latest price cached.
5. **Alert matcher**: alerts indexed by product, sorted by target price. On a new lower price, select alerts with target ≥ price that haven't fired for this drop.
6. **Notifier** sends emails or pushes with dedupe.
--- deep
**1. Scheduling under a budget**: a priority queue keyed by next-due time; refresh interval shrinks with more alerts and recent changes and grows for stale products. Total fetch rate is capped per site.

**2. Matching alerts fast**: per product, alerts sorted by target price; a drop to p fires all alerts with target ≥ p in one range scan. Store per alert the last price it fired at to avoid repeats; re-arm when the price rises above target.

**3. Duplicate products**: canonical URL plus the site's product id; merge if two URLs map to the same id.

**4. Being blocked**: respect robots rules and partner APIs (affiliate APIs give prices legally and reliably); spread fetches; back off on errors.

**5. Product architecture view**: tables `product(id, site, site_product_id, url, title)`, `price_point(product_id, ts, price)`, `alert(id, user_id, product_id, target, last_fired_price, status)`; client polls history; push notifications via the platform's push service.
--- wrap
**Failures**: a site changes its page layout → parser errors spike → alert on parse-failure rate per site and fall back to the API. **Monitoring**: freshness per priority tier, notifications sent, parse errors. **At 10×**: shard by site and product; more fetchers.
--- variants
Q: Prices in many currencies.
A: Store currency per observation; alerts in the product's currency; convert only for display.
Q: Users want "any seller" alerts on a marketplace.
A: Track offers per seller; product price = min across offers.
Q: Real-time drops (lightning deals).
A: Subscribe to partner price-change feeds where available instead of polling.
--- steer
Q: How often do you fetch each product?
A: Priority scheduling by alert count and volatility under a per-site budget.
Q: Which alerts fire on a price drop?
A: Per-product alerts sorted by target; range scan for target ≥ new price; fire-once state.
Q: The site blocks you.
A: Use partner APIs, rate limits, backoff, and spread fetches.
Q: Two users add the same product with different links.
A: Canonicalise URLs and map to the site's product id.
--- pitfalls
- Fetching every product at the same rate
- Re-notifying on every fetch below target
- Ignoring site rate limits and terms
- Storing full history forever at full resolution
--- level
- **L4**: fetch on a schedule, store prices, check alerts per product.
- **L5**: priority scheduling under budgets, sorted alert matching with fire-once state, canonical products, downsampled history, parser-failure monitoring.
- **L6**: partner integrations, legal and politeness constraints, cost per tracked product.
--- nodes
user|Web / app|client|0|150|Adds products, sets alerts, views history.
api|Tracker API|service|190|150|Products, alerts, history.
sched|Fetch scheduler|worker|190|20|Priority queue of due products under site budgets.
fetch|Site fetchers|worker|400|20|Per-site adapters (APIs or parsers).
q|Price events|queue|400|150|PriceObserved events.
ts|Price history store|db|620|150|Time series with downsampling; latest price cache.
match|Alert matcher|service|400|290|Per-product sorted alerts; fire-once.
notify|Notifier|ext|620|290|Email and push with dedupe.
--- edges
user>api|add, alerts
sched>fetch|due products
fetch~q|price observed
q~ts|store
q~match|new price
match>notify|send alert
api>ts|history
--- prereqs
api-design, time-series, queue-vs-log
--- paths
- [deep] Decide how often to fetch each product :: Priority queue by alerts and volatility, per-site budget.
- [deep] Match alerts on a price drop :: Sorted targets per product; range scan; fire-once with re-arm.
- [failure] A site changes its page layout :: Parse-failure alerts per site; fall back to APIs.
- [deep] Show the price history chart :: Time-series store, downsampling, cached latest.
- [variation] Lightning deals need real-time alerts :: Partner change feeds instead of polling.

=== d-live-auction
title: Live auctions inside a social app (Instagram-style)
topic: transactions
tier: 3
est: 45
extra: true
prompt: Design live auctions inside a social app: a seller lists an item with an end time, viewers place bids, everyone sees the current highest bid update live, and the highest valid bid at the end wins. Popular auctions get thousands of bids in the last minute.
--- words
- **Bid**: an offer of a price; valid only if higher than the current highest by at least the minimum increment.
- **Sniping**: bidding in the last second so others can't respond.
- **Soft close**: extending the end time when a bid arrives near the end.
- **Fan-out**: pushing each new highest bid to every viewer.
--- flow
1. **0–5**: clarify: auction rules (increments, reserve price, soft close), who can bid, payments, scale.
2. **5–10**: estimates: 1 M concurrent auctions, hot ones with 100 k viewers and 1 k bids/s near the end.
3. **10–20**: APIs and data model; auction service; real-time updates.
4. **20–35**: correctness of concurrent bids on one auction, end-time handling, live fan-out at scale.
5. **35–45**: payment at the end, failures, fraud.
--- req
**Functional**: create auction (item, start price, increment, end time, optional reserve); place bid; see live highest bid and time left; outbid notifications; winner determination and checkout.

**Non-functional**: bids on one auction are strictly ordered and never lost; viewers see updates within ~1 s; the end is fair (same rules for everyone).
--- est
- 1 M live auctions, mostly quiet; hot auctions: 1 k bids/s and 100 k viewers.
- Bid record ~100 B; 100 M bids/day ≈ 10 GB/day.
- Fan-out: 1 k updates/s × 100 k viewers is too much → coalesce to a few updates per second per viewer.
--- api
- `POST /auctions {...}` → id
- `POST /auctions/{id}/bids {amount, idempotencyKey}` → accepted (new highest) | rejected (too low, ended)
- `GET /auctions/{id}` → state; WebSocket `subscribe(auctionId)` → highest bid, bidder handle, end time
--- hl
1. **Auction service** owns each auction's state (highest bid, bidder, end time) and processes bids **one at a time per auction**: route all bids for an auction to the same partition (by auction id) where a single owner applies them in order.
2. Each accepted bid is written to a **bid log** (append-only) and the auction row updated with a conditional write (`amount > current + increment`).
3. Accepted bids publish events to a **real-time gateway** that keeps WebSocket connections and pushes coalesced updates to viewers of that auction.
4. A **closer** fires at end time (timer wheel / delayed queue), freezes the auction, declares the winner and triggers **payment and order** creation.
--- deep
**1. Concurrent bids**: compare-and-set on the auction row (`UPDATE ... SET amount = ? WHERE id = ? AND amount < ? - increment AND status = 'LIVE'`) or a single-threaded owner per auction partition. Both give a strict order; the owner model scales better for hot auctions (no retries).

**2. The end time**: the server's clock decides; bids with server receive time ≥ end are rejected. **Soft close** (extend by 30 s if a bid arrives in the last 30 s) removes the sniping advantage and is fairer under network delay.

**3. Live fan-out**: viewers subscribe through gateways; updates are coalesced (latest highest bid every 200–500 ms); hot auctions spread across many gateway nodes via pub/sub topics per auction.

**4. Payment**: the winner gets a time-limited checkout; if they don't pay, offer to the next highest bidder (bid log keeps the order). Optionally pre-authorise a card when bidding above a threshold.

**5. Fraud and shill bidding**: limits per account, seller can't bid on own items, anomaly detection on bid patterns.
--- wrap
**Failures**: auction owner node dies → another takes the partition, rebuilds state from the bid log; gateway dies → clients reconnect and fetch current state. **Monitoring**: bid latency, rejected-bid reasons, fan-out lag.
--- variants
Q: Sealed-bid auctions.
A: Bids hidden until the end; store encrypted or just not exposed; highest wins at close; no live fan-out of amounts.
Q: Proxy (automatic) bidding up to a maximum.
A: Store each bidder's maximum; on a new bid, the system raises the leader's bid by the increment up to their maximum.
Q: Millions watch one celebrity auction.
A: Multi-tier fan-out (regional edges), sampled updates, CDN-served state snapshots.
--- steer
Q: Two bids for the same amount arrive at once.
A: Single owner per auction (or CAS): the first applied wins; the second is rejected as not higher.
Q: How do you stop sniping?
A: Soft close: extend the end when late bids arrive.
Q: 100 k viewers want live updates.
A: WebSockets via gateways; pub/sub per auction; coalesce updates.
Q: The winner doesn't pay.
A: Timed checkout; fall back to the next bidder from the bid log.
--- pitfalls
- Read-then-write bids without a condition or single owner
- Trusting client clocks for the end time
- Pushing every bid to every viewer without coalescing
- No plan for unpaid winners
--- level
- **L4**: auction table, bid API with a conditional update, polling for updates.
- **L5**: per-auction ordering (partitioned owner or CAS), bid log, soft close, WebSocket fan-out with coalescing, closer with payment hand-off.
- **L6**: celebrity-scale fan-out, proxy bidding, fraud controls, recovery of owners from logs.
--- nodes
viewer|Viewers / bidders|client|0|150|Watch live, place bids.
rt|Real-time gateways|edge|190|40|WebSocket connections; coalesced pushes.
api|Bid API|service|190|260|Validates, routes by auction id.
own|Auction owners (partitioned)|service|420|260|Apply bids in order per auction.
db|Auction state + bid log|db|620|260|Conditional writes; append-only bids.
ps|Pub/sub per auction|queue|420|40|Accepted-bid events to gateways.
close|Closer (timers)|worker|620|120|Ends auctions; picks winner.
pay|Checkout and payments|ext|620|20|Winner pays within a time limit.
--- edges
viewer>api|place bid
api>own|route by auction
own>db|apply + append
own~ps|accepted bid
ps~rt|update
rt>viewer|push
close>db|freeze
close>pay|winner checkout
--- prereqs
realtime-push, isolation-anomalies, timers-scheduling
--- paths
- [deep] Two bids arrive at the same moment :: Single owner per auction partition or compare-and-set; strict order.
- [deep] Handle the last seconds fairly :: Server clock; soft close extends the end.
- [deep] Push updates to 100 k viewers :: Gateways, pub/sub per auction, coalesced updates.
  - A celebrity auction with millions :: Regional fan-out tiers; sampled updates.
- [failure] The auction owner crashes mid-auction :: Rebuild from the bid log on a new owner.
- [failure] The winner never pays :: Timed checkout; next highest bidder.

=== d-lockers
title: Amazon Lockers (self-service package pickup)
topic: transactions
tier: 2
est: 45
extra: true
prompt: Design the system behind Amazon Lockers: at checkout customers pick a locker location, the system reserves a compartment of the right size, the driver drops the package and the customer gets a pickup code, and uncollected packages are returned after a few days.
--- words
- **Locker location**: a bank of compartments of different sizes at one site.
- **Compartment**: one door; small, medium or large.
- **Reservation**: holding a compartment for an expected package for a time window.
- **Pickup code**: a one-time code that opens the right door.
--- flow
1. **0–5**: requirements: sizes, reservation timing, codes, expiry and returns, returns drop-off by customers.
2. **5–10**: estimates: 50 k locations × 50 compartments, millions of packages a day.
3. **10–20**: services: availability, reservation, delivery, pickup; the locker hardware API.
4. **20–35**: assigning compartments under uncertainty (packages arrive late, sizes vary), concurrency, codes and security.
5. **35–45**: offline lockers, expiry and return flow, monitoring.
--- req
**Functional**: show nearby locations with availability for a package size and date; reserve at checkout; driver scans and drops (door opens); customer gets a code and a deadline (e.g. 3 days); pickup with code; expiry → return to sender; customer returns via locker.

**Non-functional**: never assign one compartment to two packages; pickups work even when the locker's network is down; codes are secure and single-use.
--- est
- 50 k locations × 50 compartments = 2.5 M compartments.
- 2 M packages/day to lockers; peak checkout availability checks maybe 20 k/s.
- State per compartment is tiny; the whole fleet fits in a modest database, partitioned by location.
--- api
- `GET /locations?lat&lng&size&date` → locations with expected availability
- `POST /reservations {locationId, size, orderId, window}` → reservationId
- Driver app: `POST /deliveries {reservationId, packageId}` → compartment to open
- Locker: `POST /pickup {locationId, code}` → open compartment N
--- hl
1. **Availability service** keeps, per location and day, counts of free compartments by size, projecting from reservations and expected pickups. Shown at checkout (cached, slightly stale is fine).
2. **Reservation service** creates a reservation against a location and size for a delivery window (not a specific door yet), decrementing capacity transactionally.
3. **Delivery**: when the driver arrives, the location's controller assigns a **specific free compartment** of that size (or larger), opens it, and confirms. The package's state becomes "ready for pickup" and the customer gets a code.
4. **Pickup**: the customer enters the code at the locker; the controller validates locally and opens the door; events sync to the cloud.
5. **Expiry job** marks uncollected packages for return and schedules a driver pickup.
--- deep
**1. Reserve capacity, assign doors late**: reserving a count per size at checkout and picking the actual door at drop-off handles late deliveries, early pickups and broken doors. Overbooking slightly (like airlines) improves utilisation if historical no-show rates allow; fallback: a nearby location or home delivery.

**2. No double assignment**: per-location state is owned by one controller (the locker's local computer) plus a cloud record; door assignment is a local atomic operation; the cloud uses conditional updates on capacity per (location, size, day).

**3. Offline lockers**: each locker caches valid codes for its packages (hashed), so pickups work offline; events queue locally and sync later. Code validation never needs the network.

**4. Codes**: random 6–8 digit one-time codes bound to location and package, rate-limited attempts at the keypad, expiry at the deadline, plus barcode in the app.

**5. Sizes**: if no matching size is free at drop-off, use a larger compartment (cost: less capacity) or reroute.
--- wrap
**Failures**: door jams → mark broken, reassign; driver can't find space → reroute to nearest location with capacity; network down → local operation and later sync. **Monitoring**: utilisation per location, failed drops, expired packages, door faults.
--- variants
Q: Customers return items through lockers.
A: A reverse flow: reserve a compartment for a drop-off code; driver collects returns on the next visit.
Q: Lockers inside a partner's shop with opening hours.
A: Availability windows per location; pickups only in hours.
Q: Temperature-controlled lockers for groceries.
A: Compartment types with temperature; strict short pickup windows.
--- steer
Q: Do you assign the exact door at checkout?
A: No: reserve capacity per size, assign the door at drop-off.
Q: The locker loses network.
A: Local controller validates cached hashed codes and opens doors; syncs later.
Q: Two drivers drop at the same location at once.
A: The local controller assigns doors atomically; the cloud tracks capacity with conditional updates.
Q: Nobody collects the package.
A: Deadline, reminders, then return-to-sender pickup.
--- pitfalls
- Binding a specific door at checkout
- Requiring the cloud to open a door
- Guessable or reusable codes
- No reverse (return) flow
--- level
- **L4**: locations, compartments, reservations table, codes.
- **L5**: capacity reservation vs late door assignment, local controller with offline codes, conditional capacity updates, expiry and return jobs.
- **L6**: overbooking with no-show data, fleet utilisation optimisation, hardware fault handling at scale.
--- nodes
shopper|Checkout|client|0|40|Picks a locker location.
avail|Availability service|service|190|40|Free capacity per location, size, day.
resv|Reservation service|service|400|40|Reserves capacity transactionally.
db|Locker and package DB|db|620|120|Locations, compartments, reservations, packages.
driver|Driver app|client|0|260|Scans and drops packages.
ctrl|Locker controller (on site)|edge|400|260|Assigns doors, validates codes offline, syncs events.
cust|Customer at locker|client|190|320|Enters the pickup code.
exp|Expiry and return job|worker|620|300|Returns uncollected packages.
--- edges
shopper>avail|nearby lockers
shopper>resv|reserve
resv>db|capacity update
driver>ctrl|drop package
cust>ctrl|pickup code
ctrl~db|sync events
exp>db|expired packages
--- prereqs
data-modeling, distributed-locks, delivery-semantics
--- paths
- [deep] When do you pick the exact compartment? :: Reserve capacity per size at checkout; assign the door at drop-off.
  - Overbooking :: Use no-show rates; fallback to nearby locations.
- [failure] The locker is offline :: Local controller with cached hashed codes; queue events.
- [deep] Make pickup codes safe :: Random one-time codes per package and location; attempt limits; expiry.
- [deep] Two drivers at once :: Local atomic assignment; conditional capacity updates in the cloud.
- [variation] Customer returns through lockers :: Reverse drop-off code flow.

=== d-parking-reservation
title: Parking lot reservations and rentals at scale
topic: transactions
tier: 2
est: 45
extra: true
prompt: Design a system for a parking company with 5,000 garages: drivers search for a garage near a destination, reserve a spot for a time window, pay, enter and exit with their plate recognised at the gate, and pay for overstays. Garages also take drive-up customers.
--- words
- **Inventory by time slot**: how many spots of each type are free in each 15-minute slot.
- **ANPR**: automatic number plate recognition at the gate camera.
- **Overstay**: staying past the reserved window.
--- flow
1. **0–5**: requirements: search, reserve, pay, gate entry/exit, drive-ups, overstays, cancellations.
2. **5–10**: estimates: 5,000 garages × 300 spots; peaks around events.
3. **10–20**: search, availability, reservation, payments, gate integration.
4. **20–35**: preventing overbooking across time windows, drive-ups sharing capacity, gates working offline.
5. **35–45**: pricing, failures, monitoring.
--- req
**Functional**: search garages near a place and time; see price; reserve a spot type (car, EV, motorbike) for [start, end]; pay; gate opens by plate or QR; exit with overstay charges; cancel with refund rules; drive-ups pay on exit.

**Non-functional**: never more reservations than spots in any time slot; gates respond in under a second, even offline; peak-event bursts.
--- est
- 5,000 garages × 300 spots = 1.5 M spots; slots of 15 minutes → 96 per day per spot type.
- Reservations: 500 k/day; search 5 k/s at peak; gate events 20 k/s at rush hour.
--- api
- `GET /garages?lat&lng&start&end&type` → garages with price and availability
- `POST /reservations {garageId, type, start, end, plate, idempotencyKey}`
- Gate: `POST /gate/entry {garageId, plate|qr}`, `POST /gate/exit {...}` → allow + charge
--- hl
1. **Search** uses a geo index over garages plus cached availability summaries.
2. **Inventory service** stores per garage, per spot type, per 15-minute slot: capacity, reserved count and a buffer held back for drive-ups.
3. **Reservation** increments reserved counts for every slot in the window in **one transaction** (all or nothing) with a check `reserved < capacity − buffer`.
4. **Payments** charge at booking (or pre-authorise) with idempotency.
5. **Gate controllers** at each garage hold today's expected plates and QR codes; ANPR matches the plate; entry and exit events sync to the cloud; exit computes overstay.
--- deep
**1. Overbooking across windows**: a reservation from 9:00–11:00 touches 8 slots; updating all 8 counts in a single transaction with conditions prevents any slot from exceeding capacity. Partition by garage so the transaction stays on one shard.

**2. Spot-level vs count-level**: assign counts, not specific spots, for most garages (drivers park anywhere in the right zone); assign specific spots only where needed (EV chargers).

**3. Drive-ups**: keep a buffer per slot for drive-ups; adjust the buffer from history; occupancy sensors or gate counts reconcile actual usage.

**4. Gates offline**: the controller caches upcoming reservations and allows entry for matched plates; exits are charged later from logs; manual override with audit.

**5. Pricing**: dynamic by demand and events; price is locked at reservation time.
--- wrap
**Failures**: payment fails after hold → release slots by timeout; ANPR misread → QR fallback; garage full due to overstays → notify incoming reservations, offer a nearby garage. **Monitoring**: occupancy vs reserved, gate latency, no-show rates.
--- variants
Q: Monthly passes.
A: Recurring capacity reservations per weekday slot; validated at the gate.
Q: Valet parking.
A: Specific spot assignment and key tracking; staff app.
Q: Street parking zones without gates.
A: Payment by plate and enforcement officers checking plates; no gate flow.
--- steer
Q: How do you prevent overbooking for overlapping windows?
A: Per-slot counters updated in one conditional transaction for all slots in the window.
Q: Why not assign a specific spot to every reservation?
A: Counts are simpler and robust to early arrivals and late departures; specific spots only where required.
Q: The gate loses network.
A: Cached reservations at the controller; offline decisions; later sync and charging.
Q: Drive-ups and reservations share spots.
A: Hold a per-slot buffer for drive-ups based on history.
--- pitfalls
- Checking only the start slot of a window
- Specific-spot assignment everywhere
- Gates that need the cloud to open
- No buffer for drive-up customers
--- level
- **L4**: garages, spots, reservation table with overlap checks.
- **L5**: slot counters with atomic multi-slot updates, partition by garage, gate controllers offline, drive-up buffer, idempotent payments.
- **L6**: dynamic pricing and buffers from data, event-day surge handling, fleet-wide optimisation.
--- nodes
driver|Driver app|client|0|150|Search, reserve, pay.
search|Search (geo)|service|190|40|Nearby garages with cached availability.
inv|Inventory service|service|190|260|Per-slot counters per garage and type.
db|Inventory + reservations DB|db|400|260|Partitioned by garage; conditional multi-slot updates.
pay|Payments|ext|400|150|Idempotent charges and refunds.
gate|Gate controllers (ANPR)|edge|620|260|Cached reservations; open gates offline.
sync|Event sync|queue|620|120|Entry and exit events to the cloud.
--- edges
driver>search|find garages
driver>inv|reserve
inv>db|update slots
inv>pay|charge
db~gate|today's reservations
gate~sync|entry / exit
sync~db|reconcile
--- prereqs
geo-indexes, data-modeling, distributed-locks
--- paths
- [deep] Prevent overbooking for a 2-hour reservation :: Update every 15-minute slot's counter in one conditional transaction.
- [deep] Share spots with drive-ups :: Per-slot buffer from history; reconcile with gate counts.
- [failure] The gate loses connectivity :: Cached reservations, local decisions, later sync and charging.
- [failure] Payment fails after slots are held :: Hold with timeout; release automatically.
- [variation] Monthly passes :: Recurring slot reservations per weekday.
