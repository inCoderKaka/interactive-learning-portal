=== d-flash-sale
title: Flash sale backend (Big Billion Days-style)
topic: rate-limiting-concept
tier: 3
est: 45
extra: true
prompt: Design the backend for a flash sale: 10,000 units of a phone go on sale at 12:00 at a big discount, 5 million users try to buy in the first minute, and the system must sell exactly 10,000 (no overselling), stay up for the rest of the site, and be fair.
--- words
- **Overselling**: selling more units than exist.
- **Inventory token**: a pre-created "right to buy one unit" handed out to users.
- **Virtual waiting room**: a queue page that lets users in at a controlled rate.
- **Load shedding**: rejecting excess requests early to protect the system.
--- flow
1. **0–5**: requirements: units, users, fairness, payment window, rest of the site unaffected.
2. **5–10**: estimates: 5 M users in 60 s → ~100 k requests/s at the buy button.
3. **10–20**: separate sale path; waiting room; inventory as tokens in memory.
4. **20–35**: atomic decrement without a database hot row, payment timeouts returning stock, bots, fairness.
5. **35–45**: failures, observability, after-sale reconciliation.
--- req
**Functional**: show the sale; at start time, users click buy; a winner gets a reserved unit and a few minutes to pay; unpaid units return to the pool; others see "sold out" quickly.

**Non-functional**: never oversell; the rest of the site stays healthy; respond fast even to losers; fair (first come, first served, or a lottery); resistant to bots.
--- est
- 5 M users, ~100 k buy requests/s at peak, bursts higher with retries.
- 10 k units: the decisive state is tiny; the problem is contention on it, not size.
--- api
- `GET /sale/{id}` (static, CDN-cached countdown and status)
- `POST /sale/{id}/enter` → queue ticket (waiting room)
- `POST /sale/{id}/buy {ticket}` → reservation (with expiry) or sold out
- `POST /orders {reservationId, payment}`
--- hl
1. Sale page and countdown served from a **CDN**; status ("sold out") pushed to the CDN when it changes.
2. A **waiting room** at the edge issues signed queue tickets and admits users at a rate the backend can handle (a few thousand per second).
3. **Inventory** lives in memory as a counter (Redis `DECR`) or a pre-generated list of 10 k **tokens** (`LPOP`): atomic, no database row lock.
4. A successful pop creates a **reservation** (token, user, expiry 10 minutes) written asynchronously to the database and starts the normal checkout.
5. A **sweeper** returns tokens from expired reservations to the pool.
6. Rate limits per user/device and bot detection at the edge; the sale path is isolated (separate services and capacity) so the main site is unaffected.
--- deep
**1. No overselling without a hot DB row**: `UPDATE stock SET n = n − 1 WHERE n > 0` on one row serialises 100 k requests: too slow. An in-memory atomic counter or token list handles hundreds of thousands of ops per second; the database records reservations after the fact. If Redis fails, freeze the sale rather than oversell.

**2. Return of unpaid units**: reservations expire; the sweeper pushes tokens back; the "sold out" status can flip back to available.

**3. Fairness**: first come, first served by queue ticket order, or a lottery among everyone who entered in the first N seconds (fairer against bots and network latency).

**4. Protecting everything else**: early rejection at the edge (waiting room, rate limits), separate capacity for the sale path, circuit breakers so payment slowness doesn't cascade.

**5. Bots**: CAPTCHA at entry, one ticket per account and device, purchase limits, verified accounts only.
--- wrap
**Failures**: Redis primary dies → replica promotion could lose the last decrements → use a replicated atomic store with sync replication or reconcile against reservations and stop selling if inconsistent. **Monitoring**: tokens left, admission rate, error rates. **After the sale**: reconcile tokens, reservations and orders.
--- variants
Q: Many SKUs on sale at once.
A: A counter per SKU; shard counters across nodes by SKU.
Q: Ticket sale with seat choice.
A: Seat holds with expiry instead of tokens (see ticketing).
Q: A lottery instead of first come.
A: Collect entries for a window, draw winners, notify with payment windows.
--- steer
Q: Why not decrement stock in the database?
A: One hot row serialises everything; use an in-memory atomic counter/token list and record reservations asynchronously.
Q: 5 million users hit at once.
A: CDN for the page, a waiting room admitting at a safe rate, early rejection.
Q: A buyer doesn't pay.
A: Reservation expires; token returns to the pool.
Q: Bots grab everything.
A: CAPTCHA, per-account limits, verified accounts, lottery.
--- pitfalls
- A single database row for stock under 100 k requests/s
- Letting the sale traffic take down the main site
- No expiry on reservations
- Ignoring bots and fairness
--- level
- **L4**: stock counter, decrement with a condition, order flow.
- **L5**: waiting room, in-memory atomic tokens, async reservations with expiry, isolated sale path, rate limits and bot defences.
- **L6**: fairness policy (lottery), failure semantics of the counter store, reconciliation, capacity planning with the business.
--- nodes
users|Shoppers|client|0|150|Countdown, buy button.
cdn|CDN|edge|190|40|Static sale page and status.
wr|Waiting room + rate limits|edge|190|260|Signed tickets; admits at a safe rate.
sale|Sale service|service|420|260|Pops tokens; creates reservations.
redis|Inventory tokens (in memory)|cache|420|150|Atomic pop / decrement.
db|Reservations + orders DB|db|620|260|Written asynchronously.
sweep|Expiry sweeper|worker|620|150|Returns tokens from unpaid reservations.
pay|Checkout and payments|ext|620|40|Normal checkout path.
--- edges
users>cdn|sale page
users>wr|enter / buy
wr>sale|admitted requests
sale>redis|pop token
sale~db|reservation
sweep>redis|return token
sale>pay|checkout
--- prereqs
cdn, redis-memcached, load-shedding
--- paths
- [deep] Never oversell :: In-memory atomic tokens; reservations recorded async; freeze on doubt.
- [deep] Absorb 5 million users :: CDN page, waiting room with signed tickets, admission rate.
- [deep] Unpaid reservations :: Expiry; sweeper returns tokens.
- [failure] The inventory store fails over :: Possible lost decrements; reconcile with reservations; stop selling if inconsistent.
- [variation] Lottery instead of first come :: Entry window, random draw, payment windows.

=== d-quick-commerce
title: Quick commerce (10-minute grocery delivery, Zepto / Blinkit-style)
topic: storage-search
tier: 3
est: 45
extra: true
prompt: Design a quick-commerce app that delivers groceries in 10 minutes from small dark stores: show only items in stock at the store serving the user's location, take orders, pick and pack in a couple of minutes, assign a nearby rider, and track the delivery live.
--- words
- **Dark store**: a small warehouse, closed to the public, serving a radius of 2–3 km.
- **Serviceability**: whether an address is covered by a store right now (and with what promise).
- **Picker / packer**: staff who collect items in the store.
- **Rider assignment**: choosing which delivery partner takes an order.
--- flow
1. **0–5**: requirements: catalogue per store, ordering, 10-minute promise, rider assignment, tracking, substitutions.
2. **5–10**: estimates: 500 stores, 1 M orders/day, peaks at evenings.
3. **10–20**: location → store mapping, per-store inventory, order pipeline, rider dispatch, tracking.
4. **20–35**: real-time inventory accuracy, reserving stock at checkout, dispatch optimisation, peak surges.
5. **35–45**: failures, ETA promises, monitoring.
--- req
**Functional**: detect serviceable store for the user's location; browse that store's in-stock catalogue; cart and checkout; order picking app for staff; rider assignment and live tracking; substitutions and refunds for missing items.

**Non-functional**: catalogue shows only what's really in stock; checkout fast; order to doorstep in ~10 minutes; survive evening peaks (3× average).
--- est
- 500 stores × ~5 k SKUs = 2.5 M (store, SKU) stock rows.
- 1 M orders/day, peak ~50 orders/s nationally, ~2 per minute per busy store.
- Rider location pings every 3–5 s from ~20 k active riders → ~5 k updates/s.
--- api
- `GET /serviceability?lat&lng` → storeId, promised minutes
- `GET /stores/{id}/catalogue?category` (in-stock only)
- `POST /orders {storeId, items, address, idempotencyKey}`
- Rider app: `POST /riders/{id}/location`; customer: WebSocket tracking
--- hl
1. **Serviceability**: geo polygons per store (with current capacity) → which store serves this point; cached at the edge by geohash.
2. **Catalogue service** joins the global product catalogue with **per-store stock** (an in-memory or fast KV view updated by the store's inventory events).
3. **Order service**: on checkout, **reserve** each item's stock at that store atomically (conditional decrement per (store, SKU)); create the order; payment.
4. **Store operations**: the order appears on picker tablets with an optimised pick path; packing confirms items (substitutions if missing).
5. **Dispatch** assigns the nearest available rider (often waiting at the store) considering batching of nearby orders; tracking via rider location pings → pub/sub → customer WebSocket.
--- deep
**1. Stock accuracy**: the promise fails if the app shows items the store doesn't have. Every pick, receive and damage writes an inventory event; per-store stock is updated immediately; periodic cycle counts correct drift; keep a small safety buffer for fast movers.

**2. Reservation at checkout**: conditional decrements per item at that store in one transaction (or ordered per store partition); release on payment failure or cancellation.

**3. Serviceability as a control knob**: when a store is overloaded (orders queueing, riders short), shrink its radius or raise the promised time, instead of breaking promises.

**4. Dispatch**: riders wait at stores; assign by readiness time; batch two orders going the same direction if it doesn't break the promise.

**5. Peaks**: per-store order queue limits, surge fees, and pre-positioning riders using demand forecasts.
--- wrap
**Failures**: store's inventory system offline → stop taking orders for that store; payment slow → hold stock briefly; rider app offline → reassign after a timeout. **Monitoring**: promise-met rate, pick time, stock-out at pick, rider idle time.
--- variants
Q: Scheduled deliveries (tomorrow morning).
A: Larger warehouses; slot capacity planning; no 10-minute promise.
Q: Restaurant food delivery.
A: Restaurants prepare food (variable times); dispatch timed to food readiness.
Q: Pharmacy items needing prescriptions.
A: Upload and verification step before picking.
--- steer
Q: How do you only show in-stock items?
A: Per-store stock view updated by inventory events; serviceability decides the store.
Q: Two customers buy the last packet of milk.
A: Conditional decrement at checkout; the second gets "out of stock".
Q: A store is overwhelmed at 8 pm.
A: Shrink its serviceable area or raise the promise; surge and rider pre-positioning.
Q: Live tracking.
A: Rider pings → pub/sub → customer WebSocket.
--- pitfalls
- A single national catalogue without per-store stock
- No stock reservation at checkout
- Fixed promises regardless of store load
- Polling for tracking
--- level
- **L4**: store lookup, catalogue, orders, rider assignment.
- **L5**: event-driven per-store stock, atomic reservations, serviceability as capacity control, dispatch with readiness and batching, live tracking.
- **L6**: demand forecasting for rider positioning and replenishment, promise-time economics.
--- nodes
cust|Customer app|client|0|150|Browse, order, track.
svc|Serviceability (geo)|service|190|40|Location → store + promise.
cat|Catalogue + store stock|service|190|150|In-stock items per store.
stock|Per-store stock KV|cache|420|150|Updated by inventory events.
ord|Order service|service|190|290|Reserves stock, creates orders.
store|Dark-store ops (pickers)|client|420|290|Pick, pack, substitutions.
disp|Dispatch + tracking|service|620|200|Assign riders; location pub/sub.
rider|Rider app|client|620|40|Location pings.
--- edges
cust>svc|where am I served?
cust>cat|browse
cat>stock|stock levels
cust>ord|checkout
ord>stock|reserve
ord>store|new order
store~stock|inventory events
ord>disp|ready for pickup
rider>disp|location
disp~cust|live tracking
--- prereqs
geo-indexes, event-patterns, realtime-push
--- paths
- [deep] Show only what's really in stock :: Per-store stock from inventory events; buffers; cycle counts.
- [deep] Reserve stock at checkout :: Conditional decrements per item at the store.
- [deep] Keep the 10-minute promise at peak :: Serviceability radius and promise as capacity control.
- [deep] Assign riders :: Riders at stores; readiness time; batching.
- [failure] A store's systems go offline :: Stop serving that store's area.

=== d-webhooks
title: Webhook delivery platform (Stripe-style)
topic: messaging
tier: 2
est: 45
extra: true
prompt: Design the system that delivers webhooks: when events happen (a payment succeeded, a refund failed), call each subscribed merchant's HTTPS endpoint with the event, retry for days when endpoints fail, never let one slow merchant delay others, and let merchants verify and replay events.
--- words
- **Webhook**: an HTTP POST you send to a customer's URL when something happens.
- **Signature**: an HMAC of the payload with a shared secret, so receivers know it came from you.
- **Exponential backoff with jitter**: waiting longer after each failure, with randomness so retries don't line up.
- **Dead letter**: an event that exhausted retries.
--- flow
1. **0–5**: requirements: event types, subscriptions, ordering, retries, security, replay.
2. **5–10**: estimates: 1 B events/day, 10 M endpoints.
3. **10–20**: event log → fan-out to subscriptions → delivery queues → workers.
4. **20–35**: isolation of slow endpoints, retry schedules, idempotency for receivers, ordering trade-offs.
5. **35–45**: replay tools, monitoring, abuse (SSRF).
--- req
**Functional**: merchants register endpoints and event types; events delivered as signed POSTs; automatic retries for ~3 days; dashboard of attempts; manual replay; disable failing endpoints with notice.

**Non-functional**: at-least-once delivery; low latency when endpoints are healthy (seconds); one merchant's outage can't affect others; secure (signatures, no calls into private networks).
--- est
- 1 B events/day ≈ 12 k/s average, peaks 50 k/s; each to ~1.5 endpoints → ~75 k deliveries/s at peak.
- Failing endpoints create retry volume; attempts logged (~500 B each) → hundreds of GB/day with retention.
--- api
- `POST /webhook_endpoints {url, events[]}` → secret
- Delivery: `POST {url}` with headers `Signature: t=...,v1=HMAC(secret, t.body)`, body `{id, type, created, data}`
- `POST /events/{id}/resend`; `GET /webhook_endpoints/{id}/attempts`
--- hl
1. Producing services write events to an **event log** (durable).
2. A **fan-out service** matches each event to subscribed endpoints and creates **delivery tasks** in per-endpoint (or per-merchant) queues.
3. **Delivery workers** pull tasks, sign, POST with a timeout (e.g. 10 s), record the attempt; on 2xx mark delivered; otherwise schedule a retry with exponential backoff and jitter in a **delay queue**.
4. Endpoints failing for days are **disabled** with email notice; events stay available for replay via API and dashboard.
5. An **attempt store** keeps history for the dashboard.
--- deep
**1. Isolation**: per-endpoint queues with a concurrency cap each; a slow endpoint only fills its own queue. Workers are shared but take from many queues fairly; circuit breaking per endpoint (stop for a while after many failures).

**2. Retries**: schedule 1 m, 5 m, 30 m, 2 h, … up to ~3 days with jitter; persistent delay queue (time-bucketed tables or a delay-queue service).

**3. Ordering**: guaranteeing order per merchant would make one stuck event block all later ones; most platforms don't guarantee order and tell receivers to use event timestamps and fetch the latest object state.

**4. Receivers' idempotency**: at-least-once delivery means duplicates; each event has a unique id the receiver dedupes on.

**5. Security**: HMAC signatures with timestamps (reject old ones to stop replays), secret rotation with two valid secrets, block private IP ranges and re-check DNS at connect time (SSRF protection).
--- wrap
**Failures**: worker crash mid-delivery → task lease expires → retried (duplicates possible, by design); fan-out lag → event log buffers. **Monitoring**: delivery latency for healthy endpoints, success rate, retry queue size, disabled endpoints.
--- variants
Q: Guaranteed order per object.
A: Per-object sequencing; deliver the next only after the previous succeeds (head-of-line blocking accepted).
Q: Thin events (no payload).
A: Send ids only; receivers fetch current state via API (avoids stale data and leaks).
Q: Customer-hosted event streaming instead of webhooks.
A: Offer a pull API or managed queue subscription.
--- steer
Q: A merchant's endpoint is down for a day.
A: Its own queue retries with backoff; others unaffected; disable after days, replay later.
Q: Do you guarantee order?
A: Usually not; receivers use timestamps and fetch state; per-object ordering if required.
Q: How do receivers know a webhook is genuine?
A: HMAC signature with timestamp; reject stale.
Q: Duplicates?
A: At-least-once; event ids for receiver dedupe.
--- pitfalls
- One shared queue where slow endpoints block everyone
- Unbounded immediate retries
- Unsigned payloads
- Calling URLs that resolve to internal networks
--- level
- **L4**: queue of deliveries, workers with retries.
- **L5**: per-endpoint isolation and concurrency caps, persistent backoff schedule, signatures, attempt history, replay, SSRF protection.
- **L6**: ordering trade-offs per product, thin events, operating at billions per day with cost controls.
--- nodes
src|Producing services|client|0|150|Payments, refunds…
log|Event log|queue|190|150|Durable events.
fan|Fan-out|service|190|20|Event → subscribed endpoints.
dq|Per-endpoint queues|queue|420|150|Isolation and caps.
wrk|Delivery workers|worker|420|290|Sign, POST, record, schedule retry.
delay|Retry delay queue|queue|620|290|Backoff with jitter.
att|Attempt store|db|620|150|Dashboard history; replay.
merch|Merchant endpoints|ext|620|20|Receive signed POSTs.
--- edges
src~log|events
log~fan|consume
fan~dq|delivery tasks
dq~wrk|pull
wrk>merch|POST
wrk>att|attempt
wrk~delay|retry later
delay~dq|due
--- prereqs
retries-dlq, delivery-semantics, authn
--- paths
- [deep] Isolate slow endpoints :: Per-endpoint queues, concurrency caps, circuit breaking.
- [deep] Retry for days :: Persistent delay queue with exponential backoff and jitter; disable and notify.
- [deep] Prove authenticity :: HMAC with timestamp; secret rotation.
- [failure] A worker crashes mid-delivery :: Lease expiry, retry, duplicates by design, event ids.
- [variation] Ordered delivery per object :: Sequence per object; head-of-line blocking.

=== d-subscriptions
title: Subscription billing (recurring payments)
topic: transactions
tier: 2
est: 45
extra: true
prompt: Design a subscription billing system on top of a payments platform: merchants define plans (monthly, yearly, with trials), customers subscribe, and the system charges them on schedule, retries failed payments, handles upgrades mid-cycle, and notifies everyone.
--- words
- **Billing cycle**: the period a charge covers (1 Dec – 31 Dec).
- **Proration**: charging or crediting part of a cycle when a plan changes mid-way.
- **Dunning**: the process of retrying failed payments and reminding customers.
- **Mandate / tokenised card**: stored permission to charge later (e.g. e-mandates in India).
--- flow
1. **0–5**: requirements: plans, trials, cycles, retries, plan changes, cancellations, invoices.
2. **5–10**: estimates: 50 M active subscriptions; peaks on the 1st of the month.
3. **10–20**: data model; billing scheduler; invoice generation; charging via the payment platform.
4. **20–35**: exactly-once charging per cycle, spreading the 1st-of-month spike, dunning, proration.
5. **35–45**: time zones and calendars, failures, reporting.
--- req
**Functional**: plans with price, interval, trial; subscribe with a payment method; recurring invoices and charges; retries and reminders on failure; upgrade/downgrade with proration; pause, cancel; webhooks to merchants.

**Non-functional**: never charge twice for a cycle; charges happen on time (within hours); spikes at month start handled; auditable invoices.
--- est
- 50 M subscriptions; if 40% renew on the 1st → 20 M charges in a day ≈ 230/s average, but merchants want them early → spread to avoid a 10× spike.
- Invoices: ~2 KB each → 40 GB/month.
--- api
- `POST /plans {amount, currency, interval, trialDays}`
- `POST /subscriptions {customer, plan, paymentMethod}`; `PATCH` (plan change), `POST /cancel`
- Webhooks: `invoice.created`, `invoice.paid`, `invoice.payment_failed`, `subscription.canceled`
--- hl
1. **Subscription store**: subscription (status, plan, current period start/end, next billing time), partitioned by merchant or subscription id.
2. **Billing scheduler**: scans subscriptions due in the next window (index on next billing time, bucketed by hour), creates an **invoice** per (subscription, period) with a unique key, and enqueues a charge.
3. **Charge workers** call the payment platform with an **idempotency key = invoice id**; record the result.
4. **Dunning**: failed charges are retried on a schedule (e.g. day 1, 3, 5, 7) with customer reminders; after the last failure, the subscription goes past due or is cancelled per merchant rules.
5. Events go out as webhooks and notifications.
--- deep
**1. Exactly one charge per cycle**: a unique invoice per (subscription, period); the charge uses the invoice id as the idempotency key; state transitions on the invoice are conditional (OPEN → PAID once).

**2. The 1st-of-month spike**: spread charges across the day (jitter within the allowed window), scale workers ahead, rate-limit per payment network, prioritise high-value merchants' preferences.

**3. Proration**: on an upgrade on day 10 of 30: credit unused time on the old plan (20/30 of its price), charge 20/30 of the new plan now, or apply at the next invoice per merchant settings.

**4. Calendars**: anchor dates (31st → last day of shorter months), time zones of the customer, leap years: compute next period with a calendar library, store the anchor.

**5. Mandates**: some markets require pre-debit notifications (e.g. 24 hours before) and mandate limits; build the notification step into the scheduler.
--- wrap
**Failures**: scheduler crash → re-scan is safe thanks to unique invoices; payment platform down → retries; webhook failures → webhook platform retries. **Monitoring**: charges due vs done per hour, failure reasons, involuntary churn.
--- variants
Q: Usage-based billing (pay per API call).
A: Meter events aggregated per period; invoice at period end from usage totals.
Q: Annual plans with monthly instalments.
A: Contract plus instalment schedule.
Q: Free trial without a card.
A: Trial ends → require a payment method; reminders before trial end.
--- steer
Q: How do you make sure a customer is charged once per month?
A: Unique invoice per period; invoice id as idempotency key; conditional state.
Q: 20 million renewals on the 1st.
A: Spread with jitter in the allowed window, pre-scale, rate-limit per network.
Q: The card fails.
A: Dunning schedule with reminders; past-due rules.
Q: Upgrade mid-month.
A: Proration credit and charge.
--- pitfalls
- Charging on a cron without unique invoices
- Running all renewals at 00:00
- Ignoring month-end anchor dates
- No dunning flow
--- level
- **L4**: plans and subscriptions tables; a cron that charges due subscriptions.
- **L5**: due-time index with bucketed scheduling, unique invoices + idempotent charges, dunning, proration, webhook events.
- **L6**: market-specific mandates, usage billing, revenue recognition and reporting.
--- nodes
merch|Merchants|client|0|40|Plans and webhooks.
cust|Customers|client|0|260|Subscribe; update cards.
api|Billing API|service|190|150|Plans, subscriptions, changes.
db|Subscriptions + invoices|db|420|150|Next billing time index; unique invoices.
sched|Billing scheduler|worker|420|20|Creates invoices for due subscriptions.
chg|Charge workers|worker|420|290|Idempotent charges; dunning retries.
pay|Payment platform|ext|620|290|Card / mandate charges.
hook|Webhooks + notifications|ext|620|40|Events to merchants and customers.
--- edges
merch>api|plans
cust>api|subscribe
api>db|store
sched>db|due subscriptions
sched~chg|charge invoice
chg>pay|charge (idempotency key)
chg>db|result
chg~hook|events
--- prereqs
delivery-semantics, timers-scheduling
--- paths
- [deep] Charge exactly once per cycle :: Unique invoice per period; invoice id as idempotency key.
- [deep] Month-start spike :: Spread with jitter; pre-scale; rate-limit per network.
- [deep] Failed payments :: Dunning schedule, reminders, past-due policy.
- [deep] Upgrade mid-cycle :: Proration credit + charge.
- [variation] Usage-based billing :: Meter events, aggregate per period.

=== d-wallet-ledger
title: Digital wallet and ledger (balances that never go wrong)
topic: transactions
tier: 3
est: 45
extra: true
prompt: Design a digital wallet (like a payments app or a fantasy-gaming wallet): users add money, pay, receive refunds and transfer to others; balances must always be correct, every movement explainable, and the system must handle millions of transactions a day with spikes.
--- words
- **Double-entry bookkeeping**: every movement is recorded twice, a debit from one account and a credit to another, so the books always balance.
- **Ledger**: the append-only list of those entries.
- **Hold (authorisation)**: money reserved but not yet moved.
- **Reconciliation**: checking your ledger against banks' and partners' records.
--- flow
1. **0–5**: requirements: add money, pay, refund, transfer, holds, limits, statements.
2. **5–10**: estimates: 50 M wallets, 20 M transactions/day, spikes 5 k/s.
3. **10–20**: accounts and entries model; transaction API; balance materialisation.
4. **20–35**: atomicity across two accounts, idempotency, hot accounts, consistency with external rails.
5. **35–45**: reconciliation, failures, audit and compliance.
--- req
**Functional**: create wallets; top up from bank or card; pay merchants; P2P transfers; refunds; holds (authorise then capture); statements; limits (KYC tiers).

**Non-functional**: balances never negative unless allowed; no money created or lost; every request idempotent; auditable forever; high availability with strong consistency per account.
--- est
- 20 M transactions/day ≈ 230/s average, peaks 5 k/s (matches start, sales).
- Each transaction → 2+ entries (~200 B) → ~10 GB/day; kept for years.
- Hot accounts (the platform's fee account, a big merchant) get thousands of credits per second.
--- api
- `POST /transfers {from, to, amount, currency, idempotencyKey}` → transfer id, status
- `POST /holds {account, amount}` → holdId; `POST /holds/{id}/capture|release`
- `GET /accounts/{id}/balance`, `GET /accounts/{id}/entries?cursor`
--- hl
1. **Accounts table**: id, owner, currency, type (user, merchant, system), cached balance, version.
2. **Ledger service**: each transfer writes a **transaction** row and its **entries** (debit + credit, summing to zero) and updates the two account balances **in one database transaction**, with a condition (balance ≥ amount for debits) and the idempotency key unique.
3. External money movement (bank top-ups, payouts) goes through **system accounts** (e.g. "bank clearing"): a top-up is a credit to the user and a debit to clearing; confirmation from the bank settles it.
4. **Reconciliation jobs** compare ledger totals with bank and gateway settlement files daily.
5. Events (transfer completed) go out through an outbox for notifications and analytics.
--- deep
**1. Atomicity**: both entries and both balance updates in one transaction on one database. If accounts are sharded, either co-locate by design or use a two-step transfer through an intermediate "in transit" account with sagas (debit A → transit, then transit → B), each step atomic and idempotent.

**2. Idempotency**: the client's key is stored with the transaction (unique constraint); a retry returns the original result.

**3. Hot accounts**: one row taking thousands of credits per second becomes a lock bottleneck: split it into N sub-accounts (credit a random one), and sum for the balance; or buffer credits and apply in batches (credits can't make the balance go negative, so they're safe to batch).

**4. Holds**: a hold reduces available balance without moving money; capture converts it to a transfer; release frees it; expiry for abandoned holds.

**5. Immutability**: never update or delete entries; corrections are new reversing entries.
--- wrap
**Failures**: bank confirms a top-up late → pending until settled; transfer partially done across shards → saga compensation; database failover → synchronous replication for no loss. **Monitoring**: sum of all entries = 0 check, reconciliation breaks, latency, declines.
--- variants
Q: Multi-currency wallets.
A: One account per currency; FX conversions as transfers through FX system accounts with rates recorded.
Q: Cashback and rewards points.
A: Separate account types with expiry lots.
Q: Crypto wallet.
A: Ledger plus on-chain deposits/withdrawals via custody; confirmations before credit.
--- steer
Q: How do you move money between two users safely?
A: Double-entry entries and both balance updates in one conditional transaction, idempotency key unique.
Q: Accounts live on different shards.
A: Saga via an in-transit account; each step atomic and idempotent.
Q: The platform's fee account is a hot spot.
A: Split into sub-accounts or batch credits.
Q: How do you know the ledger is right?
A: Zero-sum invariant checks and daily reconciliation with banks.
--- pitfalls
- Updating a balance column without entries
- Non-idempotent transfer API
- Deleting or editing entries to fix mistakes
- A single hot row for the busiest account
--- level
- **L4**: accounts and transactions tables, balance updates in a transaction.
- **L5**: double-entry ledger, conditional atomic updates, idempotency, holds, system accounts for external rails, hot-account splitting, reconciliation.
- **L6**: cross-shard sagas, multi-currency and FX, regulatory audit and compliance.
--- nodes
app|Wallet app|client|0|150|Top up, pay, transfer.
api|Transfer API|service|190|150|Validates, idempotency.
led|Ledger service|service|420|150|Entries + balances in one txn.
db|Accounts + entries DB|db|420|290|Append-only entries; cached balances.
bank|Banks / gateways|ext|620|40|Top-ups and payouts.
rec|Reconciliation|worker|620|290|Ledger vs settlement files.
out|Outbox events|queue|620|150|Notifications, analytics.
--- edges
app>api|transfer
api>led|post transaction
led>db|entries + balances
api>bank|top-up / payout
bank~led|settlement
db~rec|daily totals
bank~rec|settlement files
led~out|transfer done
--- prereqs
acid-wal, sagas-outbox, hot-keys
--- paths
- [deep] Move money atomically :: Double entries + both balances in one conditional transaction.
  - Accounts on different shards :: Saga through an in-transit account.
- [deep] Make retries safe :: Unique idempotency key stored with the transaction.
- [deep] A hot merchant account :: Sub-accounts or batched credits.
- [failure] A bank top-up confirmation is late :: Pending state via clearing account; settle later.
- [deep] Prove the books are right :: Zero-sum checks; daily reconciliation.

=== d-support-platform
title: Customer support platform (tickets, routing, SLAs)
topic: messaging
tier: 2
est: 45
extra: true
prompt: Design a customer support platform for a large marketplace: customers raise issues from the app (chat, email, call-back), issues are routed to the right agent team, agents see context about the order, SLAs are tracked, and simple issues are resolved automatically.
--- words
- **Ticket**: one customer issue with its conversation and status.
- **Routing**: choosing which queue or agent handles a ticket.
- **SLA**: a promised response or resolution time (e.g. first reply in 1 hour).
- **Deflection**: solving an issue automatically (a bot or a self-serve flow) so no agent is needed.
--- flow
1. **0–5**: requirements: channels, ticket lifecycle, routing, SLAs, automation, agent tools, reporting.
2. **5–10**: estimates: 1 M tickets/day, 20 k agents.
3. **10–20**: ticket service, conversation store, routing engine, agent workspace, automation.
4. **20–35**: extensible issue types (schema), skill-based routing, SLA timers, real-time agent updates.
5. **35–45**: failures, analytics, privacy.
--- req
**Functional**: create a ticket from app, email or call; categorise (issue type, order, priority); route to a team by skills, language and load; agent workspace with customer and order context; macros and automation (refund under ₹500 automatically); SLA tracking and escalation; satisfaction survey.

**Non-functional**: no lost messages; new ticket types added without schema migrations; agents see updates in real time; SLA timers accurate.
--- est
- 1 M tickets/day ≈ 12/s; messages ~10 per ticket → 120/s; peaks during sales 5×.
- 20 k agents online at peak; real-time updates to their workspaces.
--- api
- `POST /tickets {channel, type, orderId, message}`; `POST /tickets/{id}/messages`
- `POST /tickets/{id}/assign|resolve|escalate`
- Agent workspace: WebSocket for new assignments and messages
--- hl
1. **Intake** normalises channels (in-app chat, email parsing, call-back requests) into tickets and messages.
2. **Ticket service** stores tickets with a core schema plus **type-specific attributes** (JSON validated against a per-type schema registry), so new issue types need no migration (the extensibility a Flipkart interviewer probed).
3. **Classifier / automation**: rules and an ML model predict type and priority; deterministic workflows resolve simple cases (refund eligible items) through internal APIs; otherwise route.
4. **Routing engine**: queues per skill (category × language × tier); assignment by availability and load (agents set capacity); priority ordering by SLA deadline.
5. **SLA timers** in a timer service fire escalations; dashboards track breaches.
6. **Agent workspace** shows the ticket with context fetched from order and customer services; real-time updates via WebSockets.
--- deep
**1. Extensible schema**: core columns (id, customer, status, type, priority, timestamps) + an attributes document validated by the type's schema version; indexes on the few attributes used for routing. New type = new schema entry and routing rule, no table change.

**2. Routing**: skill-based queues; pick the eligible agent with free capacity, longest idle first; urgent tickets jump by SLA deadline; overflow to backup teams.

**3. SLAs**: timers per ticket (first response, resolution) paused when waiting on the customer; escalation on breach; business hours calendars per team.

**4. Automation safely**: workflows with limits (refund caps), audit, and handoff to humans when unsure.

**5. Context without coupling**: the workspace calls order, payment and delivery services through a backend-for-frontend with caching; tickets store only references.
--- wrap
**Failures**: routing engine down → tickets queue unassigned, agents pull from queues manually; email intake backlog → durable inbox. **Monitoring**: queue sizes, first-response times, SLA breaches, deflection rate, CSAT.
--- variants
Q: Voice support with IVR.
A: Telephony integration; call queues with the same skill routing; recordings and transcripts attached to tickets.
Q: Seller (B2B) support with account managers.
A: Dedicated queues per account; higher SLAs.
Q: Fully AI-first support.
A: An LLM agent with tool access and guardrails resolves first; humans handle escalations (see the support-agent AI design).
--- steer
Q: How do you add a new issue type without a migration?
A: Core schema + validated type-specific attributes from a schema registry.
Q: Who gets the ticket?
A: Skill-based queues; capacity-aware assignment; SLA-deadline priority.
Q: An SLA is about to breach.
A: Timer service escalates; priority boost; supervisor alert.
Q: Can bots resolve some tickets?
A: Deterministic workflows with limits and audit; handoff when unsure.
--- pitfalls
- A column per issue-specific field
- Round-robin routing ignoring skills and load
- SLA timers that don't pause when waiting on the customer
- Copying order data into tickets
--- level
- **L4**: tickets and messages tables, team queues, assignment.
- **L5**: extensible typed attributes, skill and capacity routing, SLA timers with calendars, automation with guardrails, real-time workspace.
- **L6**: AI-first deflection with evaluation, workforce planning from forecasts, cross-team escalation design.
--- nodes
cust|Customers|client|0|150|Chat, email, call-back.
intake|Channel intake|service|190|150|Normalises channels into tickets.
tix|Ticket service|service|420|150|Core fields + typed attributes.
db|Tickets + messages DB|db|420|290|Schema registry for types.
auto|Classifier + automation|worker|190|20|Type, priority, self-resolution.
route|Routing engine|service|620|150|Skill queues; capacity; SLA priority.
sla|SLA timers|queue|620|290|Escalations on breach.
agent|Agent workspace|client|620|20|Real-time tickets with context.
--- edges
cust>intake|issue
intake>tix|create
tix>db|store
tix~auto|classify
auto>tix|resolve or tag
tix>route|unassigned
route>agent|assign
tix~sla|start timers
sla~route|escalate
--- prereqs
data-modeling, event-patterns, timers-scheduling
--- paths
- [deep] Add new issue types without migrations :: Core schema + typed attributes validated by a registry.
- [deep] Route to the right agent :: Skill queues, capacity, SLA-deadline priority, overflow.
- [deep] Track SLAs :: Timers paused when waiting on the customer; business-hours calendars.
- [deep] Resolve simple issues automatically :: Deterministic workflows with caps and audit.
- [failure] The routing engine is down :: Agents pull from queues; tickets never lost.
