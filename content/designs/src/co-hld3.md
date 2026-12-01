=== d-device-sync
title: Cross-device sync (settings, clipboard and keychain across a user's devices)
topic: multi-region
tier: 3
est: 45
extra: true
prompt: Design a service that keeps a user's settings, passwords (keychain) and clipboard in sync across their phone, tablet and laptop, and moves everything to a new device when they set it up. Data must stay private (end-to-end encrypted) and work offline.
--- words
- **End-to-end encryption (E2EE)**: data is encrypted on the device; the server stores only ciphertext it can't read.
- **Device key**: a key pair generated on each device; the private half never leaves it.
- **Conflict**: two devices change the same item while offline.
- **CRDT / last-writer-wins**: ways to merge conflicting changes automatically.
--- flow
1. **0–5**: requirements: what syncs (settings, passwords, clipboard), latency, offline, new-device setup, privacy.
2. **5–10**: estimates: 1 B users × 3 devices; small items; frequent clipboard updates.
3. **10–20**: sync model: change log per user, versions, push notifications to devices.
4. **20–35**: E2EE key management across devices, conflict resolution, new-device bootstrap, clipboard's nearby path.
5. **35–45**: account recovery, failures, monitoring.
--- req
**Functional**: sync settings and passwords across devices; set up a new device and receive everything; universal clipboard between nearby devices; works offline and merges later; remove a lost device.

**Non-functional**: the server can't read the data; changes appear on other devices within seconds when online; never lose an update silently.
--- est
- 1 B users × ~3 devices; each user's synced data ~1 MB (settings, a few hundred passwords).
- Changes: maybe 10 per user per day → ~120 k/s globally; small payloads.
- Clipboard: device-to-device, often never touching the server.
--- api
- `POST /sync/{zone}/changes {baseVersion, encryptedRecords[]}` → new version or conflict
- `GET /sync/{zone}/changes?since=version`
- Push: "zone changed" (no content) to wake devices
- `POST /devices` (register public key), `DELETE /devices/{id}`
--- hl
1. Each user's data is split into **zones** (settings, keychain). Each record is encrypted on the device with a zone key; the server stores ciphertext records with **versions** in a per-user change log, partitioned by user.
2. Devices push changes with the version they last saw; the server appends and bumps the version (or reports a conflict if a newer version exists).
3. The server sends a silent **push** ("zone changed"); devices pull changes since their version.
4. **Keys**: zone keys are wrapped (encrypted) with each trusted device's public key; a new device gets the keys only after approval from an existing device (or a recovery secret), so the server never holds plaintext keys.
5. **Universal clipboard**: devices on the same account discover each other nearby (Bluetooth presence) and transfer content directly peer to peer, encrypted, expiring in minutes.
--- deep
**1. Conflicts**: settings are per-key last-writer-wins with a hybrid logical clock; passwords keep both versions when both changed and ask the user (or merge fields); lists use CRDT-style sets. The client decides, since the server can't read data.

**2. New device setup**: the new device generates a key pair; an existing device (approved by the user with a code or by scanning) wraps the zone keys for it; then the new device downloads the change log or a compacted snapshot.

**3. Lost device**: remove its public key and **rotate** zone keys (re-encrypt with a new key wrapped for remaining devices) so the lost device can't read future data.

**4. Recovery without any device**: a recovery key or escrow with hardware security modules and strict limits; this is a privacy versus usability trade-off to discuss.

**5. Efficiency**: compact the change log into snapshots; delta sync since last version; pushes carry no data.
--- wrap
**Failures**: push lost → devices also poll occasionally; server region down → change log replicated across regions; device offline for weeks → snapshot + recent changes. **Monitoring**: sync lag, conflict rates, failed key wraps.
--- variants
Q: Sync without E2EE (server can read).
A: Server-side merging and search become possible; privacy is weaker.
Q: Move all apps' data to a new phone.
A: Bulk backup/restore from encrypted backups plus a direct device-to-device transfer for speed.
Q: Shared password folders with family.
A: Folder keys wrapped for each member's devices; membership changes rotate keys.
--- steer
Q: How can the server sync data it can't read?
A: It stores versioned ciphertext records; devices encrypt, decrypt and merge.
Q: How does a new device get the keys?
A: An existing trusted device wraps zone keys with the new device's public key after user approval.
Q: Two devices edit the same setting offline.
A: Client-side merge: last-writer-wins with logical clocks, or keep both for passwords.
Q: The user loses their phone.
A: Revoke its key and rotate zone keys.
--- pitfalls
- Server-side merging that requires plaintext
- Sending keys to the server
- No key rotation on device removal
- Pushing content instead of change notifications
--- level
- **L4**: per-user change log with versions, push then pull, last-writer-wins.
- **L5**: E2EE zones with per-device key wrapping, client-side conflict resolution, new-device approval, key rotation, compaction.
- **L6**: account recovery trade-offs, peer-to-peer clipboard, multi-region replication of logs.
--- nodes
phone|Phone|client|0|80|Encrypts records; merges conflicts.
laptop|Laptop|client|0|240|Same account; nearby clipboard peer.
sync|Sync service|service|220|160|Versioned append of ciphertext changes.
log|Per-user change log|db|440|160|Ciphertext records with versions; snapshots.
keys|Device key directory|db|440|40|Public keys and wrapped zone keys.
push|Push notifications|ext|440|290|"Zone changed" wake-ups.
--- edges
phone>sync|push changes
laptop>sync|pull since version
sync>log|append
sync>keys|wrapped keys
sync~push|changed
push~laptop|wake
phone~laptop|clipboard (nearby, encrypted)
--- prereqs
encryption, conflict-resolution
--- paths
- [deep] Sync data the server can't read :: Versioned ciphertext change log; devices merge.
- [deep] Set up a new device :: Approval by a trusted device that wraps keys for it; snapshot download.
  - The user lost every device :: Recovery key or escrow; privacy trade-off.
- [deep] Resolve offline conflicts :: Last-writer-wins with logical clocks; keep both for passwords.
- [failure] A device is stolen :: Revoke key, rotate zone keys.
- [variation] Universal clipboard :: Nearby discovery, direct encrypted transfer, short expiry.

=== d-brokerage
title: Stock brokerage app (Robinhood / Zerodha / Groww-style)
topic: transactions
tier: 3
est: 45
extra: true
prompt: Design a retail stock brokerage: users see live prices, place buy and sell orders that are routed to the exchange, see order status and holdings update instantly, and the system survives the market-open rush when millions of users act in the same minute.
--- words
- **Order**: an instruction to buy or sell a quantity at market price or a limit price.
- **Exchange**: the venue (NSE, NYSE) that matches orders; the broker only routes them.
- **Order management system (OMS)**: the broker's system that validates, tracks and routes orders.
- **Risk check / margin**: making sure the user has the money or shares before sending the order.
--- flow
1. **0–5**: requirements: market data, order types, status updates, portfolio, market-open spike.
2. **5–10**: estimates: 10 M users, 2 M concurrent at open, 50 k orders/s burst.
3. **10–20**: market data fan-out, OMS with risk checks, exchange gateway, portfolio service.
4. **20–35**: the open-bell spike, exactly-once order handling, real-time status, ledger of funds and holdings.
5. **35–45**: failures (exchange disconnect), regulations (audit), monitoring.
--- req
**Functional**: live quotes and charts; place market/limit orders; cancel/modify; order status (open, partial, filled, rejected); holdings and P&L; funds (add/withdraw).

**Non-functional**: never place an order twice or lose one; risk checks before routing; order acknowledgement within ~100 ms; handle 10× spikes at market open; full audit trail.
--- est
- 2 M concurrent users at open, each subscribed to ~20 symbols → market data fan-out of millions of updates per second (coalesced to ~4/s per symbol per client).
- Orders: average 2 k/s, open-bell bursts 50 k/s.
- Order and trade records are small; regulatory retention for years.
--- api
- WebSocket: `subscribe(symbols)` → ticks
- `POST /orders {symbol, side, qty, type, limitPrice, idempotencyKey}` → orderId, status ACCEPTED/REJECTED
- `DELETE /orders/{id}`; `GET /orders`, `GET /holdings`, push `orderUpdate`
--- hl
1. **Market data**: exchange feeds → normaliser → in-memory latest quotes → pub/sub per symbol → WebSocket gateways (coalesced updates).
2. **Order API** validates and dedupes by idempotency key, writes the order (state NEW) to the **order store**, then the **risk service** reserves funds or shares in the **ledger** (blocking margin).
3. The **OMS** routes accepted orders to the **exchange gateway** (persistent FIX-style sessions), tracks exchange acks, fills and rejections, and updates order state.
4. **Fills** update holdings and funds in the ledger (double entry) and push `orderUpdate` to the user.
5. Everything is appended to an **audit log** for regulators.
--- deep
**1. Market-open spike**: autoscaling is too slow for a 60-second spike: pre-scale before open, admission control (queue orders with fair limits), keep the order path minimal (validate, reserve, enqueue) and do everything else asynchronously.

**2. Exactly-once orders**: idempotency keys at the API; a unique client order id sent to the exchange so retries after timeouts don't duplicate; reconcile order state with exchange drop copies.

**3. Funds and holdings**: a ledger with reservations: buying blocks cash, selling blocks shares; fills convert reservations into movements; cancellations release them. Never compute balances from scratch on the hot path.

**4. Status in real time**: OMS events → pub/sub per user → gateway pushes; clients reconcile by fetching order state on reconnect.

**5. Exchange disconnects**: sessions reconnect with sequence numbers to replay missed messages; new orders queue or are rejected with a clear status; never assume an unknown order failed.
--- wrap
**Failures**: OMS node dies → state in the order store; exchange session replay; market data gap → snapshot recovery. **Monitoring**: order latency to exchange ack, rejection reasons, ledger reconciliation breaks. **Compliance**: immutable audit, best-execution reporting.
--- variants
Q: Options and margin trading.
A: More complex risk (margin requirements, Greeks), real-time margin calls and auto square-off.
Q: Crypto exchange instead of broker.
A: You run the matching engine yourself (see the stock exchange design) plus custody of assets.
Q: GTT / stop-loss orders held by the broker.
A: A trigger service watches prices and submits orders when conditions hit.
--- steer
Q: Millions of users press buy at 9:15.
A: Pre-scale, admission control with fair queues, minimal synchronous path.
Q: The exchange ack times out.
A: Don't resend blindly: query by client order id; reconcile.
Q: How do you make sure users can't overspend?
A: Reserve funds or shares in a ledger before routing; release on cancel or reject.
Q: How do users see fills instantly?
A: OMS events to per-user pub/sub, pushed via gateways.
--- pitfalls
- Resending orders on timeouts without idempotency
- Computing balances from history on the hot path
- Relying on autoscaling for a 60-second spike
- Pushing every tick to every client
--- level
- **L4**: order API, store, exchange integration, holdings table.
- **L5**: idempotent orders with client order ids, ledger reservations, OMS state machine, market-data coalescing, open-bell admission control, audit.
- **L6**: exchange session recovery, regulatory reporting, derivatives risk, multi-exchange smart routing.
--- nodes
user|Trading app|client|0|150|Quotes, orders, portfolio.
gw|WebSocket gateways|edge|190|40|Coalesced quotes and order updates.
md|Market data service|service|420|40|Feeds → latest quotes → pub/sub.
api|Order API|service|190|260|Validates, dedupes, admission control.
risk|Risk + ledger|db|420|260|Reserves funds and shares; double entry.
oms|OMS|service|420|150|Order state machine; routing.
exg|Exchange gateway|ext|620|150|Persistent sessions with sequence numbers.
audit|Audit log|store|620|290|Immutable records for regulators.
--- edges
user>gw|subscribe
md~gw|ticks
user>api|place order
api>risk|reserve
api>oms|accepted order
oms>exg|route
exg~oms|acks, fills
oms~audit|events
oms~gw|order updates
--- prereqs
realtime-push, delivery-semantics, load-shedding
--- paths
- [deep] Survive the market-open spike :: Pre-scaling, admission control, minimal synchronous path.
- [deep] Never place an order twice :: Idempotency keys; unique client order ids; reconciliation.
  - Exchange ack times out :: Query by client order id before any retry.
- [deep] Keep funds and holdings right :: Ledger reservations converted on fills, released on cancel.
- [failure] Exchange session drops :: Reconnect with sequence numbers; replay; reconcile.
- [variation] Stop-loss orders :: Trigger service watching prices.

=== d-order-management
title: E-commerce order management (checkout to delivery, across services)
topic: transactions
tier: 2
est: 45
extra: true
prompt: Design the order management system for a large e-commerce site: checkout creates an order, reserves inventory, takes payment, and hands off to fulfilment, across separate services and databases. Orders must never be half-done, events must reach other services reliably, and operations wants the top-selling items in near real time.
--- words
- **Saga**: a multi-step business process across services where each step has a compensating action (undo).
- **Transactional outbox**: writing an event into the same database transaction as the business change, then publishing it.
- **Order state machine**: CREATED → RESERVED → PAID → FULFILLING → SHIPPED → DELIVERED (or CANCELLED).
--- flow
1. **0–5**: requirements: checkout steps, failure handling, cancellations, notifications, analytics (top items).
2. **5–10**: estimates: 10 M orders/day, peak 2 k orders/s on sale days.
3. **10–20**: order service, inventory, payment, fulfilment; events.
4. **20–35**: saga orchestration vs choreography, outbox for reliable events, idempotency, top-k analytics.
5. **35–45**: rebalancing partitions on growth, failures, monitoring.
--- req
**Functional**: create order from cart; reserve stock; charge payment; confirm; hand to fulfilment; cancel and refund; order history; real-time "top K selling items in the last hour".

**Non-functional**: no lost or duplicate orders; consistent outcome across services (eventually); every state change emits an event exactly once (effectively); peak-day scale.
--- est
- 10 M orders/day ≈ 115/s average, 2 k/s at peak; each order ~3 KB with items.
- Events: ~10 per order → 100 M/day.
- Top-k: counts per item over sliding windows from the event stream.
--- api
- `POST /orders {cartId, addressId, paymentMethod, idempotencyKey}` → orderId, status
- `GET /orders/{id}`; `POST /orders/{id}/cancel`
- Events: `OrderCreated`, `StockReserved`, `PaymentCaptured`, `OrderConfirmed`, `OrderCancelled`...
--- hl
1. **Order service** writes the order (CREATED) and an `OrderCreated` event into its database in one transaction (**outbox**). A relay publishes outbox rows to the **event log**.
2. An **orchestrator** (saga) drives the steps: reserve inventory → authorise/capture payment → confirm → send to fulfilment. Each step is a command with an idempotency key; each has a compensation (release stock, refund).
3. **Inventory** and **payment** services own their databases and emit their own events through their outboxes.
4. Order state updates follow events; customers get notifications.
5. A **stream processor** consumes `OrderConfirmed` to keep per-item counts in sliding windows and a **top-k** structure for dashboards.
--- deep
**1. Why not a distributed transaction**: two-phase commit across services couples availability and locks resources; sagas accept temporary inconsistency with explicit compensations.

**2. Orchestration vs choreography**: an orchestrator makes the flow visible and easy to change (recommended for orders); choreography (services react to each other's events) avoids a central brain but gets hard to follow.

**3. Outbox and idempotency**: the outbox guarantees an event is published iff the change committed; consumers dedupe by event id (at-least-once delivery). Payment calls carry idempotency keys.

**4. Timeouts and stuck orders**: each step has a deadline; the orchestrator retries, then compensates; a sweeper finds orders stuck in intermediate states.

**5. Top-k**: count per item per minute in the stream processor, maintain sums over the last 60 minutes, and a heap of top k; or a count-min sketch for many items. Partition by item id.

**6. Growth and rebalancing**: partition orders by order id (or customer id); use many virtual partitions so adding nodes moves partitions, not rows; consistent hashing.
--- wrap
**Failures**: payment declined → release stock, cancel; inventory service down → retry then fail the order with a clear message; relay down → outbox rows wait, nothing lost. **Monitoring**: saga step latencies, stuck orders, compensation rate, outbox lag.
--- variants
Q: Split shipments from several warehouses.
A: An order has shipments; fulfilment per shipment; partial cancellations.
Q: Cash on delivery.
A: Payment step moves after delivery; risk checks on COD eligibility.
Q: Flash sale on one item.
A: See the flash-sale design: pre-allocated stock tokens and queues.
--- steer
Q: How do you keep inventory and payment consistent without 2PC?
A: A saga with compensations, driven by an orchestrator.
Q: How do you publish an event only if the order was saved?
A: Transactional outbox plus a relay; consumers dedupe.
Q: An order is stuck in RESERVED for an hour.
A: Step deadlines, retries, compensation, a sweeper.
Q: Show top-selling items live.
A: Stream processing with windowed counts and a top-k heap.
--- pitfalls
- Two-phase commit across microservices
- Publishing events outside the database transaction
- Non-idempotent payment calls
- No handling for stuck intermediate states
--- level
- **L4**: order table, calls to inventory and payment, basic rollback.
- **L5**: orchestrated saga with compensations, outbox, idempotent consumers, state machine with deadlines, windowed top-k.
- **L6**: partition rebalancing strategy, multi-warehouse fulfilment, cross-team event contracts.
--- nodes
cust|Customer|client|0|150|Checks out.
ord|Order service + outbox|service|190|150|Order rows and outbox in one DB.
orc|Saga orchestrator|service|420|150|Drives steps; compensates.
inv|Inventory service|service|420|20|Reserve / release stock.
pay|Payment service|service|420|290|Authorise / capture / refund.
log|Event log|queue|190|300|Outbox relay publishes here.
ful|Fulfilment|ext|620|150|Pick, pack, ship.
topk|Top-K stream job|worker|620|300|Windowed counts per item.
--- edges
cust>ord|create order
ord~log|outbox relay
log~orc|OrderCreated
orc>inv|reserve
orc>pay|charge
orc>ful|hand off
log~topk|OrderConfirmed
--- prereqs
sagas-outbox, stream-windows, rebalancing
--- paths
- [deep] Keep services consistent :: Orchestrated saga with compensations; no 2PC.
- [deep] Publish events reliably :: Transactional outbox; at-least-once; idempotent consumers.
- [failure] An order is stuck :: Deadlines, retries, compensation, sweeper.
- [deep] Top-selling items in the last hour :: Windowed counts in a stream processor; top-k heap.
- [deep] The order DB must grow :: Many virtual partitions; move partitions with consistent hashing.

=== d-splitwise-hld
title: Expense sharing at scale (Splitwise, the system design)
topic: transactions
tier: 2
est: 45
extra: true
prompt: Design Splitwise as a distributed system for 50 million users: create groups, add expenses split in different ways, show each person's balances instantly, simplify debts, settle up with payments, and send reminders. (The class design is a separate question; this one is about the backend at scale.)
--- words
- **Balance**: how much a user owes or is owed overall, or within a group.
- **Debt simplification**: reducing the number of payments needed to settle a group.
- **Ledger**: an append-only list of financial entries.
--- flow
1. **0–5**: requirements: groups, expenses, split types, balances, simplify, settle, currencies, history.
2. **5–10**: estimates: 50 M users, 5 M expenses/day.
3. **10–20**: data model (expenses as ledger entries), balance materialisation, APIs.
4. **20–35**: consistency of balances under concurrent edits, sharding by group, simplification, settlements via payments.
5. **35–45**: notifications, multi-currency, failures.
--- req
**Functional**: groups and friends; add/edit/delete expense with splits (equal, exact, percent, shares); per-group and overall balances; simplify debts; record settlements (cash or in-app payment); activity feed; reminders.

**Non-functional**: balances always add up to zero per group; edits never lose money; reads fast (balances on open); offline adds sync later.
--- est
- 50 M users, 10 M groups; 5 M expenses/day ≈ 60/s, peaks of hundreds/s.
- Each expense ~1 KB with splits; ~5 GB/day.
- Balance reads dominate: 50 k/s.
--- api
- `POST /groups/{g}/expenses {payer, amount, currency, split, idempotencyKey}`; `PUT`/`DELETE` (versioned)
- `GET /groups/{g}/balances`, `GET /users/{u}/balances`
- `POST /groups/{g}/settlements {from, to, amount}`; `GET /groups/{g}/simplified`
--- hl
1. **Expense service** writes each expense and its split lines as **ledger entries** (+ for the payer, − for each debtor) in the group's partition (shard by group id), in one transaction with an updated **materialised balance table** per (group, user pair) or per (group, user).
2. Edits are versioned: an edit writes reversing entries and new entries, so history stays auditable.
3. **Overall balances** per user across groups are maintained asynchronously from group events (a user's total across groups), cached.
4. **Simplification** computed on demand per group from net balances (cheap: group sizes are small).
5. **Settlements** create ledger entries; in-app payments go through a payment provider with idempotency; **notifications** and reminders via a notification service.
--- deep
**1. Ledger, not mutable balances only**: entries make every balance explainable and edits reversible; the materialised balance is a cache updated in the same transaction, so it's never wrong.

**2. Concurrency**: two members edit the same expense → optimistic version check; concurrent new expenses in a group are fine (appends); balances updated in the same transaction keep the sum zero.

**3. Sharding**: by group id: all of a group's expenses and balances together; friends (non-group) expenses use a pseudo-group per pair. Cross-group totals are eventually consistent.

**4. Debt simplification**: compute net balance per member; greedily match the largest creditor with the largest debtor until all zero: at most n − 1 payments (the true minimum is NP-hard; greedy is what users accept).

**5. Multi-currency**: store original currency per entry; balances per currency; convert only when settling, at the time of settlement.
--- wrap
**Failures**: payment provider timeout → settlement pending, reconciled by webhook; duplicate submissions → idempotency keys; offline clients → queued operations with client ids. **Monitoring**: zero-sum checks per group (alarm if non-zero), settlement failures.
--- variants
Q: Recurring expenses (rent every month).
A: A scheduler creates expenses on schedule with idempotency per period.
Q: Receipts with item-level splits.
A: OCR to items; users assign items; splits computed per item plus tax and tip.
Q: Groups with 1,000 members (a club).
A: Simplification and balances still per member; pagination of activity; heavier recompute done asynchronously.
--- steer
Q: How do you keep balances correct when expenses are edited?
A: Reversing plus new ledger entries and balance updates in one transaction, with a version check.
Q: How do you shard?
A: By group id; cross-group totals asynchronously.
Q: Simplify debts.
A: Net balances, greedy largest-creditor/largest-debtor matching.
Q: Different currencies.
A: Balances per currency; convert at settlement time.
--- pitfalls
- Storing only mutable balances with no ledger
- Updating balances outside the expense transaction
- Converting currencies at entry time
- Claiming greedy simplification is always minimal
--- level
- **L4**: expenses and splits tables, compute balances by query.
- **L5**: ledger entries with materialised balances in one transaction, versioned edits, shard by group, greedy simplification, idempotent settlements.
- **L6**: multi-currency policy, zero-sum invariants monitoring, payment reconciliation.
--- nodes
app|Mobile / web|client|0|150|Groups, expenses, settle up.
exp|Expense service|service|200|150|Ledger entries + balances in one txn.
db|Group ledger DB (by group)|db|420|150|Entries, materialised balances.
agg|User totals (async)|worker|420|290|Cross-group balances per user.
cache|Balance cache|cache|420|20|Fast reads on open.
pay|Payments|ext|620|150|Settlements with idempotency.
notif|Notifications|ext|620|290|Activity and reminders.
--- edges
app>exp|add / edit expense
exp>db|entries + balances
db~agg|group events
agg~cache|user totals
app>cache|balances
exp>pay|settle
exp~notif|activity
--- prereqs
data-modeling, isolation-anomalies, partition-schemes
--- paths
- [deep] Keep balances right through edits :: Ledger entries + materialised balances in one transaction; versions.
- [deep] Simplify debts :: Net balances; greedy matching; at most n − 1 payments.
- [deep] Shard the data :: By group; pseudo-groups for friend expenses; async totals.
- [failure] Payment provider times out during settle-up :: Pending state; webhook reconciliation; idempotency.
- [variation] Multiple currencies :: Per-currency balances; convert at settlement.

=== d-price-alerts
title: Real-time price and trading-signal alerts
topic: stream-processing
tier: 2
est: 45
extra: true
prompt: Design a service where traders and investors set alert rules ("tell me when RELIANCE crosses ₹3,000", "when the 5-minute volume spikes 3×") and get notified within a second of the condition becoming true, for 10 million rules on 50,000 instruments.
--- words
- **Tick**: one price update for an instrument.
- **Alert rule**: a condition on an instrument (price above, percentage move, volume spike).
- **Crossing**: the price moving from one side of a threshold to the other.
- **Windowed condition**: a rule over a time window (5-minute average).
--- flow
1. **0–5**: requirements: rule types, latency, delivery channels, once vs repeating alerts.
2. **5–10**: estimates: 50 k instruments, 500 k ticks/s at peak, 10 M rules.
3. **10–20**: market data stream, partitioned rule evaluation, notification.
4. **20–35**: indexing threshold rules for fast matching, windowed rules, dedupe and fire-once semantics.
5. **35–45**: failures (gaps in data), backtesting rules, monitoring.
--- req
**Functional**: create, edit and delete rules: price above/below, percentage change, volume spike, moving-average cross; one-shot or repeating; channels: push, SMS, email, webhook.

**Non-functional**: alert within ~1 s of the triggering tick; never fire twice for one crossing; scale with ticks and rules.
--- est
- 500 k ticks/s peak; 10 M rules (200 per instrument on average, but skewed: popular stocks have 100 k rules).
- Evaluating every rule on every tick would be 10¹² checks/s: impossible, so index rules.
--- api
- `POST /rules {instrument, type, params, repeat, channel}` → ruleId
- `DELETE /rules/{id}`; `GET /rules`
- Outbound: push / SMS / webhook `{ruleId, instrument, price, time}`
--- hl
1. **Market data** arrives in a log partitioned by instrument.
2. **Rule evaluators** are partitioned by instrument too: each holds the rules for its instruments in memory, indexed by type.
3. Threshold rules live in two **sorted structures** per instrument (above-thresholds ascending, below-thresholds descending). On a tick, only rules between the previous price and the new price can have crossed: a range query returns exactly those.
4. Windowed rules use per-instrument rolling aggregates (volume per second buckets, moving averages) updated per tick.
5. Fired alerts go to a **notification queue** with dedupe keys; one-shot rules are disabled; repeating rules re-arm when the price moves back.
6. A **rule store** (database) is the source of truth; evaluators load their partition on start and receive rule changes as events.
--- deep
**1. Indexing thresholds**: on tick p (previous p0 < p), fire all "above" rules with threshold in (p0, p]: one range query in a sorted map: O(log n + fired). Symmetric for falls.

**2. Hot instruments**: an index or a popular stock with 100 k rules is still fine with sorted ranges; split very hot instruments by rule-id hash across evaluators that all receive its ticks.

**3. Exactly one alert per crossing**: track per rule its state (armed/fired) in the evaluator and persist via the log; notification dedupe key = (rule, crossing sequence).

**4. Windows**: per-second buckets in a ring buffer; volume spike = last 5 minutes vs average of previous hour.

**5. Data gaps**: on reconnect, use a snapshot; avoid firing on stale or erroneous ticks (sanity filters for spikes).
--- wrap
**Failures**: evaluator crash → reload rules and recent state from log/checkpoint; notification provider down → retries with dedupe. **Monitoring**: tick-to-alert latency, fired counts, rule load per partition.
--- variants
Q: Custom formula alerts (RSI < 30 and price above 200-day average).
A: Compile formulas into incremental indicators per instrument; evaluate when inputs change.
Q: Backtest a rule.
A: Run the same evaluator over historical ticks.
Q: News-based alerts.
A: A separate NLP pipeline tagging instruments, feeding events into the same notifier.
--- steer
Q: Can you check every rule on every tick?
A: No: index threshold rules in sorted maps and only touch those crossed.
Q: How do you avoid duplicate alerts?
A: Armed/fired state per rule; dedupe keys per crossing.
Q: One stock has 100 k rules.
A: Sorted ranges keep it cheap; split by rule hash if needed.
Q: The feed glitches with a bad price.
A: Sanity filters; confirmations for extreme moves.
--- pitfalls
- Scanning all rules per tick
- Firing repeatedly while the price stays above the threshold
- Ignoring bad ticks and gaps
- Evaluators that don't share the instrument partitioning of the feed
--- level
- **L4**: rules in a DB, a job checking rules on new prices.
- **L5**: instrument-partitioned evaluators, sorted threshold indexes with range queries, windowed aggregates, armed/fired states, dedupe.
- **L6**: formula compilation, backtesting, latency budgets end to end.
--- nodes
feed|Market data feed|ext|0|150|Ticks partitioned by instrument.
log|Tick log|queue|190|150|Ordered per instrument.
eval|Rule evaluators (by instrument)|service|420|150|Sorted thresholds; rolling windows; rule states.
rules|Rule store|db|420|290|Source of truth; change events.
user|Users|client|0|290|Create rules.
api|Rules API|service|190|290|CRUD for rules.
nq|Notification queue|queue|620|150|Dedupe keys.
send|Push / SMS / webhooks|ext|620|290|Deliver alerts.
--- edges
feed~log|ticks
log~eval|consume
user>api|rules
api>rules|store
rules~eval|rule changes
eval~nq|fired
nq~send|deliver
--- prereqs
stateful-streams, sketches
--- paths
- [deep] Match rules fast :: Sorted threshold maps; range query between old and new price.
- [deep] Fire exactly once per crossing :: Armed/fired state; re-arm on move back; dedupe keys.
- [deep] Volume-spike rules :: Per-second buckets in ring buffers; compare windows.
- [failure] An evaluator crashes :: Reload rules and state from checkpoint and log.
- [failure] A bad tick arrives :: Sanity filters; confirm extreme moves.

=== d-trade-feed
title: Reliable trade-message feed with replay
topic: messaging
tier: 3
est: 45
extra: true
prompt: Design how trade messages travel from the systems that produce them (order gateways, matching engines) to the systems that consume them (risk, settlement, reporting) without loss, in order, with replay for consumers that crash or join late, and with clear delivery guarantees.
--- words
- **Sequence number**: an increasing number on every message so gaps and duplicates are detectable.
- **Replay**: re-reading past messages from a point.
- **At-least-once / exactly-once**: a message may be delivered more than once / its effect happens once.
- **Gap detection**: noticing a missing sequence number.
--- flow
1. **0–5**: requirements: message types, ordering scope, latency, retention, consumers.
2. **5–10**: estimates: 1 M messages/s at peak, a few hundred bytes each.
3. **10–20**: durable sequenced log, partitioning, producers and consumers.
4. **20–35**: ordering guarantees, replay and gap recovery, effectively-once processing, low latency.
5. **35–45**: failures, retention, monitoring.
--- req
**Functional**: producers publish trade events; consumers subscribe from a sequence number; replay from any point within retention; snapshots for late joiners; per-instrument (or per-account) ordering.

**Non-functional**: no loss once acknowledged; strict order within a partition; low latency (single-digit ms, or microseconds in HFT variants); auditable.
--- est
- 1 M msgs/s × 300 B = 300 MB/s ≈ 26 TB/day; retention 7 days hot, archived for years.
--- api
- `publish(partitionKey, msg) → seq` (acked after replication)
- `subscribe(partition, fromSeq)` → stream; `snapshot(partition)` for state
- Consumers commit offsets / processed sequence numbers.
--- hl
1. A **sequenced, replicated log** (Kafka-style or a custom sequencer): partitions keyed by instrument or account; within a partition every message gets the next sequence number; acked after writing to a quorum of replicas.
2. **Producers** use idempotent publishing (producer id + sequence) so retries don't duplicate.
3. **Consumers** read in order, track their last processed sequence, and on restart resume from it. Processing is **idempotent** (dedupe by sequence) or transactional (store results and offset together).
4. **Gap recovery**: consumers detect missing sequence numbers and request retransmission from the log.
5. **Snapshots**: periodic state snapshots per partition (e.g. positions) so a late joiner loads the snapshot then replays only the tail.
6. Old segments move to **archive** storage for audit.
--- deep
**1. Ordering scope**: global order across everything is a bottleneck; order per partition (instrument or account) is what consumers need. Choose the key so related messages share a partition.

**2. Durability vs latency**: ack after replicating to a quorum (safe, ~ms); HFT-style systems use a single sequencer with multicast distribution plus retransmission servers for microsecond latency, trading some simplicity.

**3. Effectively-once**: at-least-once delivery + idempotent consumers (store last applied sequence with the state in one transaction). True end-to-end exactly-once requires this coupling.

**4. Replay**: retention by time or size; consumers can rewind to rebuild state after a bug fix; replays must not trigger side effects twice (a separate replay mode).

**5. Backpressure**: slow consumers fall behind without affecting producers (log decouples them); alert on lag.
--- wrap
**Failures**: broker failure → leader election, no acked loss; consumer crash → resume from committed sequence; producer crash → idempotent retry. **Monitoring**: end-to-end latency, consumer lag, gaps detected, replication health. **Audit**: immutable archive with checksums.
--- variants
Q: Ultra-low-latency market data distribution.
A: UDP multicast from a sequencer with gap-fill retransmission servers and snapshot channels.
Q: Cross-data-centre consumers.
A: Mirror the log asynchronously; consumers in the other region accept lag.
Q: Schema changes in trade messages.
A: Versioned schemas in a registry; backward-compatible evolution.
--- steer
Q: Do you need global ordering?
A: No, per-partition ordering keyed by instrument or account.
Q: How do consumers avoid double-processing on restart?
A: Store the last applied sequence with the state atomically; dedupe.
Q: A consumer joins late.
A: Load a snapshot, then replay from its sequence.
Q: How do you detect a lost message?
A: Gaps in sequence numbers; request retransmission.
--- pitfalls
- Global ordering on one partition
- Acking before replication
- Non-idempotent consumers with at-least-once delivery
- Replays that re-send emails or payments
--- level
- **L4**: a queue between producers and consumers with acknowledgements.
- **L5**: partitioned sequenced log, replication-before-ack, idempotent producers and consumers, gap detection, snapshots + replay.
- **L6**: sequencer/multicast designs for microsecond latency, cross-region mirroring, replay modes and audit.
--- nodes
prod|Producers (gateways, engines)|client|0|150|Publish with producer id + sequence.
seq|Sequencer / partition leaders|service|200|150|Assign sequence per partition.
rep|Replicas|store|200|290|Quorum before ack.
log|Partitioned log|queue|420|150|Ordered, retained, replayable.
snap|Snapshot service|worker|420|20|State per partition for late joiners.
cons|Consumers (risk, settlement)|service|620|150|Idempotent, track last sequence.
arch|Archive|store|620|290|Immutable long-term audit.
--- edges
prod>seq|publish
seq>rep|replicate
seq~log|append
log~cons|stream from seq
log~snap|build snapshots
snap~cons|bootstrap
log~arch|old segments
--- prereqs
kafka-internals, delivery-semantics, clocks-ordering
--- paths
- [deep] Keep order without a global bottleneck :: Per-partition sequence numbers keyed by instrument or account.
- [deep] Never lose an acknowledged message :: Ack after quorum replication; leader election.
- [deep] Effectively-once processing :: At-least-once + idempotent consumers storing sequence with state.
- [failure] A consumer crashes for an hour :: Resume from committed sequence; catch up; alert on lag.
- [variation] Microsecond market data :: Sequencer + UDP multicast + retransmission servers.
