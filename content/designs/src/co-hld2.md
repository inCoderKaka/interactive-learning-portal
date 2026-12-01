=== d-online-chess
title: Online chess (real-time games, matchmaking, ratings)
topic: networking
tier: 2
est: 45
extra: true
prompt: Design an online chess platform: players find an opponent of similar rating, play a timed game in real time with moves appearing instantly, can reconnect after a dropped connection, and get rating changes after the game. Millions of games a day.
--- words
- **Matchmaking**: pairing players of similar skill quickly.
- **Elo / Glicko rating**: a number estimating skill that moves up or down after each game.
- **Game clock**: each player's remaining time; it runs only on their turn.
- **Authoritative server**: the server, not the clients, decides whether a move is legal and what the clock says.
--- flow
1. **0–5**: requirements: game types (blitz, rapid), matchmaking, spectating, reconnects, ratings, cheating.
2. **5–10**: estimates: 1 M concurrent games, a move every few seconds per game.
3. **10–20**: matchmaking service, game servers holding live games, WebSockets, storage.
4. **20–35**: authoritative clocks under latency, reconnects, routing a game to one server, ratings after the game.
5. **35–45**: cheating, failures, spectators.
--- req
**Functional**: seek a game by time control; get matched; play moves; resign / draw offers; clocks with increments; reconnect; game history; ratings; spectate.

**Non-functional**: a move reaches the opponent in ~100–200 ms; clocks fair despite network lag; a game survives a client disconnect; no illegal moves.
--- est
- 1 M concurrent games, ~2 M connected players; a move every ~5 s per game → 200 k moves/s.
- A game's state is tiny (board, clocks, move list ~2 KB); one server can hold ~50 k games in memory.
- Finished games: 10 M/day × 2 KB ≈ 20 GB/day.
--- api
- WebSocket: `seek {timeControl}` → `matched {gameId, colour}`; `move {gameId, uci, clientTs}` → `moveAck`, opponent gets `opponentMove {uci, clocks}`
- `GET /games/{id}` (PGN, for history and spectators)
- `POST /games/{id}/resign`, `/draw`
--- hl
1. **Gateway** terminates WebSockets and routes messages by game id.
2. **Matchmaking service** keeps seek pools per time control in rating buckets; pairs players within a rating window that widens with waiting time; creates a game on a **game server** chosen by consistent hashing on game id.
3. **Game server** holds the authoritative state: validates moves with a chess engine library, updates clocks with server time, pushes moves to both players and spectators.
4. On game end: the result goes to a **queue**; a **rating service** updates ratings transactionally; the game is stored in the **game archive**.
5. Live state is also checkpointed (move list) to a fast store so another server can resume a game if one dies.
--- deep
**1. Fair clocks**: the server's clock is authoritative; it measures time between receiving the previous opponent move push and the player's move, minus an estimate of one-way latency (lag compensation, capped) so slow networks aren't punished unfairly; increments added server-side.

**2. Reconnects**: the game continues on the server; the disconnected player's clock keeps running; on reconnect the client fetches full state (moves, clocks) and resubscribes. Abandoned after a timeout → loss.

**3. Routing**: all messages for a game go to the one server holding it (consistent hashing on game id via the gateway). Failover: a replacement server reloads the move list from the checkpoint store and resumes.

**4. Matchmaking**: buckets by rating; widen the window over time; avoid repeat pairings; separate pools per time control and region (latency).

**5. Cheating**: engine-assistance detection offline (move-match rates against engines, timing patterns) with review; server-side legality prevents illegal moves.
--- wrap
**Failures**: game server dies → resume from checkpoint on another; gateway dies → clients reconnect elsewhere. **Monitoring**: move latency, match wait time, abandonment rate. **At 10×**: more game servers; matchmaking sharded by time control and region.
--- variants
Q: Correspondence chess (days per move).
A: No live connection; store moves in a database; notify by push.
Q: Tournaments with 10,000 players.
A: Pairing service per round (Swiss system) creating many games at once; standings updated after each round.
Q: Spectators for a world championship game.
A: Fan-out moves via pub/sub and CDN-cached state; delayed broadcast.
--- steer
Q: Who decides if the clock ran out?
A: The server, with lag compensation; clients only display.
Q: A player's Wi-Fi drops mid-game.
A: Game continues; clock runs; reconnect fetches full state; timeout to abandonment.
Q: How do messages for one game find the right server?
A: Consistent hashing on game id at the gateway.
Q: How do you match players quickly and fairly?
A: Rating buckets per time control; window widens with waiting time.
--- pitfalls
- Trusting client clocks or client-side legality
- No plan for a game server crash mid-game
- Global single matchmaking queue without rating buckets
- Polling instead of a persistent connection
--- level
- **L4**: WebSockets, game state on a server, matchmaking by rating, store results.
- **L5**: authoritative clocks with lag compensation, game routing by consistent hashing, checkpoints for failover, reconnect flow, async ratings.
- **L6**: tournament scale, anti-cheat pipeline, regional placement for latency.
--- nodes
player|Players|client|0|150|Play through a WebSocket.
gw|WebSocket gateway|edge|190|150|Routes messages by game id.
mm|Matchmaking|service|190|20|Rating buckets per time control.
gs|Game servers|service|420|150|Authoritative board and clocks.
ck|Live game checkpoints|cache|420|290|Move lists for failover.
q|Game results|queue|620|150|Finished games.
rate|Rating service|service|620|20|Updates ratings.
arch|Game archive|db|620|290|PGN history.
--- edges
player>gw|moves, seeks
gw>mm|seek
mm>gs|create game
gw>gs|route by game id
gs~ck|checkpoint
gs~q|result
q~rate|rate
q~arch|store
--- prereqs
realtime-push, consistent-hashing
--- paths
- [deep] Keep the clocks fair :: Server-authoritative time with capped lag compensation; increments server-side.
- [failure] A player disconnects :: Game continues; reconnect fetches state; abandonment timeout.
- [failure] The game server crashes :: Another server resumes from checkpointed move list.
- [deep] Route all moves of a game to one server :: Consistent hashing on game id.
- [variation] A tournament of 10,000 players :: Swiss pairing per round; batch game creation.

=== d-presence
title: Presence service (who is online, at scale)
topic: networking
tier: 2
est: 45
extra: true
prompt: Design a presence service for a messaging and collaboration product with 200 million users: show whether each contact is online, away or offline, and "last seen", updating within seconds, across phones, laptops and browser tabs.
--- words
- **Presence**: whether a user is online, idle or offline right now.
- **Heartbeat**: a small periodic message a client sends to say "still here".
- **TTL**: time-to-live; data that disappears unless refreshed.
- **Fan-out**: notifying everyone who cares when one user's status changes.
--- flow
1. **0–5**: clarify: states, multi-device rules, who sees whose presence, privacy settings.
2. **5–10**: estimates: 200 M users, 50 M online, heartbeats every 30 s.
3. **10–20**: heartbeat ingestion, presence store with TTL, subscription and fan-out.
4. **20–35**: multi-device aggregation, avoiding flapping, scaling fan-out for users with huge contact lists.
5. **35–45**: failures, privacy, cost.
--- req
**Functional**: online/away/offline per user; last-seen time; status across devices (online if any device is active); subscribe to contacts' presence; privacy (hide last seen).

**Non-functional**: changes visible within ~5–10 s; cheap heartbeats; eventual consistency is fine; scales to 50 M concurrent users.
--- est
- 50 M online × 1 heartbeat / 30 s ≈ 1.7 M heartbeats/s.
- Presence record ~50 B per device → a few GB in memory.
- Status changes: maybe 200 k/s; each fans out to ~50 online subscribers → ~10 M notifications/s (needs batching and only-online delivery).
--- api
- Client → gateway: `heartbeat {deviceId, activeState}` over the existing chat connection
- `GET /presence?users=...` (batch, on opening a contact list)
- Push: `presenceChanged {userId, state, lastSeen}` to subscribers
--- hl
1. Clients already hold a persistent connection to a **connection gateway** (for chat); heartbeats ride on it.
2. A **presence service** (sharded by user id) keeps per-device entries in an in-memory store with TTL (e.g. 60 s). User status = most active device. Missing heartbeats → TTL expiry → offline, with last seen recorded.
3. On a real status change (not every heartbeat), publish an event to a **pub/sub** keyed by user.
4. Gateways subscribe on behalf of their connected users to the presence topics of those users' **currently visible** contacts, and push changes.
5. Last-seen persisted to a database lazily.
--- deep
**1. Only fan out to who's looking**: subscribe to presence of contacts on screen (open chat list, open conversation), not all 500 contacts; unsubscribe when the view closes. This cuts fan-out by orders of magnitude.

**2. Flapping**: mobile networks drop often; debounce: mark offline only after the TTL expires; mark away after inactivity; coalesce rapid changes.

**3. Multi-device**: per-device records; aggregate = max(active > idle > offline); last seen = latest heartbeat across devices.

**4. Huge contact lists / channels**: for channels with 100 k members, show counts or presence only for visible members, polled periodically instead of push.

**5. Privacy**: check settings at read time (who may see last seen); never leak presence to blocked users.
--- wrap
**Failures**: presence shard down → users appear offline briefly; rebuild from fresh heartbeats within one TTL. Gateway dies → its users time out to offline; reconnect elsewhere. **Monitoring**: heartbeat rate, event rate, fan-out lag, stale-state complaints.
--- variants
Q: Typing indicators.
A: Same pipe, shorter TTL (5 s), only to the conversation's participants, never stored.
Q: "Active now" in a social app with billions.
A: Approximate, sampled presence; batch reads; no push.
Q: Enterprise status (in a meeting, do not disturb).
A: Manual and calendar-driven states override activity; same storage.
--- steer
Q: How do you detect that a user went offline?
A: Heartbeats refresh a TTL; expiry means offline (after a grace period).
Q: A user has 5,000 contacts.
A: Push only to subscribers currently viewing; batch-read on open.
Q: Phone and laptop disagree.
A: Per-device states, aggregated to the most active.
Q: Status flickers on bad networks.
A: Debounce with TTL and grace periods; coalesce changes.
--- pitfalls
- Writing every heartbeat to a database
- Fanning out every change to every contact
- No debounce, so status flickers
- Ignoring privacy settings
--- level
- **L4**: heartbeats, TTL store, push to contacts.
- **L5**: change-only events, view-based subscriptions, multi-device aggregation, debounce, sharded in-memory store.
- **L6**: cost model of fan-out, approximate presence at huge scale, privacy design.
--- nodes
dev|Devices|client|0|150|Phones, laptops, tabs.
gw|Connection gateways|edge|190|150|Persistent connections; subscriptions for visible contacts.
pres|Presence service (sharded)|service|420|150|Per-device TTL entries; aggregates status.
mem|In-memory TTL store|cache|420|290|Device heartbeats with expiry.
ps|Presence pub/sub|queue|420|20|Status-change events per user.
db|Last-seen store|db|620|290|Persisted lazily.
--- edges
dev>gw|heartbeat
gw>pres|heartbeat
pres>mem|refresh TTL
pres~ps|status change
ps~gw|changes for watched users
gw>dev|push
pres~db|last seen
--- prereqs
realtime-push, redis-memcached, partition-schemes
--- paths
- [deep] Detect offline users :: TTL refreshed by heartbeats; grace period; last seen.
- [deep] Who receives presence updates? :: Only subscribers viewing the contact; batch read on open.
  - A channel with 100 k members :: Counts or periodic polling, no push.
- [deep] Several devices per user :: Per-device entries; aggregate to most active.
- [failure] A presence shard restarts :: State rebuilt from heartbeats within one TTL.
- [variation] Typing indicators :: Short TTL, conversation-only, never stored.

=== d-ci-cd
title: CI/CD platform (GitHub Actions-style)
topic: reliability
tier: 3
est: 45
extra: true
prompt: Design a hosted CI/CD system like GitHub Actions: when code is pushed, run user-defined workflows (build, test, deploy) as jobs on isolated runners, stream logs live, store artifacts, and report status back to the pull request. Millions of jobs a day from many customers.
--- words
- **Workflow**: a file in the repository describing jobs and when they run (on push, on pull request).
- **Job / step**: a job runs on one machine; steps are commands inside it.
- **Runner**: a machine (often a fresh VM or container) that executes a job.
- **Artifact**: a file a job produces (a build, a test report) kept for later jobs or download.
--- flow
1. **0–5**: requirements: triggers, job graphs (dependencies), matrix builds, secrets, logs, artifacts, status checks.
2. **5–10**: estimates: 10 M jobs/day, peaks after office hours start.
3. **10–20**: webhook intake → workflow parser → scheduler → runner fleet → logs and artifacts.
4. **20–35**: isolation and security (untrusted code), scheduling fairness across tenants, autoscaling runners, live logs.
5. **35–45**: retries, caching, failures, cost.
--- req
**Functional**: trigger on events; parse workflows into a DAG of jobs; run jobs on chosen runner types (Linux, Windows, GPU); secrets injection; live logs; artifacts and caches; status back to the pull request; cancel and rerun.

**Non-functional**: jobs start within seconds of a push (queue time); strong isolation between customers; fairness (one customer can't starve others); durable logs.
--- est
- 10 M jobs/day ≈ 115 jobs/s average, peaks 1,000/s; average job 5 minutes → ~50 k concurrent jobs at peak, so ~50 k runner VMs.
- Logs: ~1 MB per job → 10 TB/day; artifacts much more → object storage with retention.
--- api
- Webhook in: `push / pull_request` events
- `POST /repos/{r}/workflows/{w}/runs` (manual), `POST /runs/{id}/cancel`, `/rerun`
- Runner protocol: `poll → job assignment`, `stream logs`, `upload artifact`, `report step result`
--- hl
1. **Event intake** receives repository webhooks and enqueues them.
2. **Workflow service** reads the workflow file at that commit, expands matrices, and builds a **job DAG**; stores run state in a database.
3. **Scheduler** pushes ready jobs (dependencies done) into per-tenant queues; a fair-share dispatcher assigns jobs to idle runners by label (os, size, gpu).
4. **Runner fleet**: ephemeral VMs (or micro-VMs) from warm pools; each runs one job, then is destroyed. An agent on the VM pulls the job, fetches secrets just in time, runs steps, streams logs, uploads artifacts.
5. **Log service** appends streamed lines to a live buffer (for the UI) and object storage (archive). **Artifacts and caches** go to object storage.
6. **Status reporter** updates the commit or pull request check.
--- deep
**1. Isolation**: customer code is untrusted: one job per fresh VM (micro-VMs like Firecracker boot in under a second), no shared disks, network egress controls, secrets scoped per job and masked in logs.

**2. Fairness and autoscaling**: per-tenant concurrency limits and weighted fair queues; warm pools sized from forecasts; scale out on queue depth; spot instances for cheap capacity with retry on preemption.

**3. The DAG**: jobs become ready when dependencies succeed; matrix builds fan out; `needs` failures skip dependants; reruns create a new attempt of failed jobs only.

**4. Live logs**: the runner streams chunks to a log service; the UI tails via WebSocket or SSE; chunks are also written to object storage for later.

**5. Caching**: dependency caches keyed by a hash of lock files, stored in object storage close to runners; huge speedups.
--- wrap
**Failures**: runner dies → job retried on another runner (steps should be idempotent); scheduler down → queue retains jobs; webhook loss → periodic reconciliation with the repository. **Monitoring**: queue time per tenant, runner boot time, job failure causes. **Cost**: idle warm pools vs queue time trade-off.
--- variants
Q: Self-hosted runners.
A: Customers register their own machines; they poll for jobs over outbound HTTPS; scheduler matches by labels.
Q: Deployment environments with approvals.
A: A job waits on an approval gate; environment-scoped secrets.
Q: Monorepos with path filters.
A: Evaluate changed paths per workflow to skip unaffected jobs.
--- steer
Q: How do you run untrusted code safely?
A: One fresh VM or micro-VM per job, destroyed after; scoped secrets; egress controls.
Q: One customer pushes 10,000 jobs.
A: Per-tenant limits and fair queues.
Q: Users want logs live.
A: Stream chunks to a log service; tail via WebSocket; archive to object storage.
Q: Jobs wait too long to start.
A: Warm pools from forecasts; autoscale on queue depth.
--- pitfalls
- Running jobs from different customers on shared machines
- One global FIFO queue
- Storing logs only at the end of the job
- Long-lived secrets on runners
--- level
- **L4**: queue of jobs, workers that run them, logs to storage.
- **L5**: DAG scheduling, ephemeral isolated runners, fair-share queues, live log streaming, caching, retries.
- **L6**: warm-pool economics, spot capacity, supply-chain security (signed artifacts, provenance).
--- nodes
repo|Code host|ext|0|150|Sends push and PR webhooks; receives status checks.
intake|Event intake|service|190|40|Receives webhooks; enqueues.
wf|Workflow service|service|190|150|Parses files into job DAGs; run state.
db|Runs DB|db|190|290|Runs, jobs, attempts.
sched|Fair scheduler|service|420|150|Per-tenant queues; assigns jobs by label.
run|Ephemeral runners|worker|620|150|One micro-VM per job.
logs|Log service|service|620|290|Live tail + archive.
obj|Artifacts and caches|store|420|290|Object storage with retention.
--- edges
repo>intake|webhook
intake>wf|event
wf>db|DAG
wf>sched|ready jobs
sched>run|assign
run~logs|stream
run>obj|artifacts
wf>repo|status check
--- prereqs
queue-vs-log, multi-tenancy, safe-deploys
--- paths
- [deep] Run untrusted code safely :: Fresh micro-VM per job; scoped, masked secrets; egress rules.
- [deep] Schedule fairly across customers :: Per-tenant limits; weighted fair queues; label matching.
  - Jobs wait minutes at 9 am :: Forecast-sized warm pools; autoscaling on queue depth.
- [deep] Stream logs live :: Chunked streaming to a log service; WebSocket tail; archive.
- [failure] A runner dies mid-job :: Retry on a new runner; idempotent steps.
- [variation] Self-hosted runners :: Outbound polling agents matched by labels.

=== d-model-distribution
title: Distributing large model files to thousands of GPU machines
topic: storage-search
tier: 3
est: 45
extra: true
prompt: Design a system that ships new model weights (hundreds of gigabytes each) from training storage to thousands of GPU inference machines across several data centres, quickly and reliably, so a new model version can roll out in minutes, not hours.
--- words
- **Model weights**: the learned numbers of a model, stored as large files (shards).
- **Fan-out**: one source sending to many destinations.
- **Peer-to-peer (P2P) distribution**: machines that already have a piece send it to others (like BitTorrent).
- **Checksum**: a hash used to verify a file arrived intact.
--- flow
1. **0–5**: requirements: sizes, number of machines, regions, how fast, rollback.
2. **5–10**: estimates: 500 GB × 2,000 machines = 1 PB of transfer per rollout.
3. **10–20**: why a single source fails; chunking; P2P or tree fan-out; regional caches.
4. **20–35**: verification, partial failures, loading into GPU memory, staged rollout.
5. **35–45**: rollback, monitoring, cost.
--- req
**Functional**: publish a model version; distribute to target machines; verify integrity; machines load and switch to the new version; roll back to the previous one.

**Non-functional**: full rollout in ~10–15 minutes; no corrupted weights in service; doesn't saturate cross-region links; works when some machines fail.
--- est
- 500 GB per version × 2,000 machines = 1 PB moved.
- A single source at 100 Gbit/s (~12 GB/s) would need ~23 hours; P2P lets every machine upload too: with 2,000 machines at 25 Gbit/s each, aggregate bandwidth is ~6 TB/s → minutes.
- Cross-region: send one copy per region (a few × 500 GB), then fan out inside the region.
--- api
- `POST /models/{name}/versions {manifest}` (list of shards with sizes and hashes)
- `POST /rollouts {model, version, targets, stages}`
- Agent on each machine: `GET /manifest`, P2P chunk exchange, `report {version, status}`
--- hl
1. Training writes weights to **object storage** and a **manifest** (shard names, sizes, SHA-256 hashes).
2. A **distribution controller** plans the rollout: one transfer per region into a **regional cache** (object storage or a cache cluster), then in-region fan-out.
3. Each GPU machine runs an **agent** that downloads chunks (e.g. 64 MB) from the regional cache *and from peers* that already have them (a tracker tells agents who has which chunks), verifying each chunk's hash.
4. When all shards are on local NVMe and verified, the agent reports ready; the **rollout controller** switches traffic in stages (canary → 10% → all), keeping the previous version on disk for rollback.
--- deep
**1. Why P2P / tree fan-out**: a central source's bandwidth is the bottleneck; with chunking, a machine that has chunk k serves it to others while downloading the rest, so total bandwidth grows with the fleet. A tree (each machine forwards to a few others) is a simpler alternative with predictable load.

**2. Rack and network awareness**: prefer peers in the same rack, then the same cluster, to avoid saturating spine links; cap per-machine upload so serving traffic isn't hurt.

**3. Integrity**: per-chunk hashes from a signed manifest; a bad chunk is re-fetched from another peer; never load unverified weights.

**4. Loading fast**: stream from local NVMe into GPU memory; for zero-downtime switch, load the new version on part of the fleet while the rest serves (memory permitting), then shift traffic.

**5. Stragglers and failures**: slow machines get chunks from several peers; failed machines are retried or excluded; the rollout proceeds on a quorum.
--- wrap
**Rollback**: keep the previous version locally; switching back is a pointer flip. **Monitoring**: per-region progress, aggregate throughput, hash failures, load time. **Cost**: cross-region egress is the expensive part: send one copy per region.
--- variants
Q: Edge devices on slow networks.
A: Delta updates (only changed tensors), compression, resumable downloads, staggered rollout.
Q: Hundreds of fine-tuned variants sharing a base model.
A: Ship the base once; ship small adapter weights (LoRA) per variant.
Q: Training checkpoints every hour.
A: Same machinery in reverse: many writers to object storage with parallel multipart uploads.
--- steer
Q: Why not just let every machine download from object storage?
A: The storage's egress and cross-region links become the bottleneck; fan out regionally and peer-to-peer.
Q: How do you know a 500 GB file isn't corrupted?
A: Per-chunk hashes in a signed manifest; verify before loading.
Q: Switch to the new version without downtime.
A: Staged rollout; load before switching; keep the old version for rollback.
Q: Don't hurt live inference traffic while copying.
A: Cap upload bandwidth, prefer in-rack peers, schedule bulk transfer on separate network classes.
--- pitfalls
- A single source for all machines
- No integrity checks per chunk
- Rolling out to 100% at once
- Ignoring cross-region egress cost
--- level
- **L4**: copy from object storage with parallel downloads and checksums.
- **L5**: regional caches, chunked P2P or tree fan-out with a tracker, rack awareness, verified manifests, staged rollout with rollback.
- **L6**: bandwidth and egress cost modelling, adapter-based variants, delta updates, fleet-wide scheduling with serving traffic.
--- nodes
train|Training output|store|0|150|Weights + signed manifest in object storage.
ctl|Distribution controller|service|190|40|Plans region copies and stages.
reg|Regional caches|store|190|260|One copy per region.
trk|Chunk tracker|service|420|40|Which peer has which chunks.
gpu|GPU machines (agents)|worker|420|260|Download chunks from cache and peers; verify; load.
roll|Rollout controller|service|620|150|Canary → staged → all; rollback.
lb|Inference traffic|edge|620|290|Shifted to ready machines.
--- edges
train~reg|one copy per region
ctl>reg|plan
gpu>reg|fetch chunks
gpu>trk|announce / find peers
gpu>roll|ready
roll>lb|shift traffic
--- prereqs
object-storage, safe-deploys
--- paths
- [deep] Make the rollout take minutes :: Chunking plus P2P or tree fan-out; regional copies first.
  - Don't saturate the network :: Rack-aware peers; upload caps; bulk traffic class.
- [deep] Guarantee integrity :: Signed manifest with per-chunk hashes; refetch bad chunks.
- [deep] Switch versions safely :: Load first, staged traffic shift, previous version kept for rollback.
- [failure] 5% of machines fail mid-transfer :: Retry from other peers; proceed on quorum; exclude broken nodes.
- [variation] Many fine-tuned variants :: Ship the base once, adapters per variant.

=== d-stay-booking
title: Reservation system for home stays (Airbnb-style)
topic: transactions
tier: 2
est: 45
extra: true
prompt: Design the reservation system for a home-stay marketplace: guests search by place and dates, see available homes, and book; hosts manage calendars and prices; no home is ever booked twice for the same night, even during peak demand.
--- words
- **Availability calendar**: per home, which nights are free, blocked or booked.
- **Hold**: temporarily reserving nights while the guest pays.
- **Instant book vs request to book**: confirmed immediately vs the host must accept.
--- flow
1. **0–5**: requirements: search, calendars, booking flows (instant, request), payments, cancellations.
2. **5–10**: estimates: 7 M listings, search 50 k/s at peak, bookings 100/s.
3. **10–20**: search index separate from the booking source of truth.
4. **20–35**: preventing double booking, holds with expiry, payments, host calendar sync with other sites.
5. **35–45**: failures, consistency between search and bookings.
--- req
**Functional**: search by location, dates, guests, price; listing page with calendar; instant book or request; payment; cancellation policies; host calendar and price management; sync with external calendars (iCal).

**Non-functional**: never double-book a night; search fast (~200 ms) and may be slightly stale; booking strongly consistent.
--- est
- 7 M listings × 365 nights → 2.5 B (listing, night) cells; most are simple flags.
- Search 50 k/s at peak; bookings ~100/s; calendar edits ~1 k/s.
--- api
- `GET /search?bbox|place&checkin&checkout&guests&price`
- `POST /reservations {listingId, checkin, checkout, guests, idempotencyKey}` → hold + payment intent
- `POST /reservations/{id}/confirm`, `/cancel`; host: `PUT /listings/{id}/calendar`
--- hl
1. **Search service**: an index (geo + filters) of listings with an **availability summary** (bitsets of free nights) updated asynchronously from booking events. Results may be slightly stale.
2. **Booking service** (source of truth, partitioned by listing): a `night(listing_id, date, status, reservation_id)` table. Booking inserts or updates all nights of the stay **in one transaction** with a uniqueness / status check.
3. **Hold**: nights are marked HELD with an expiry (10 minutes) while payment completes; a sweeper releases expired holds.
4. **Payments** with idempotency keys; on success, nights become BOOKED and events update search, notifications and the host.
5. **Calendar sync** imports external calendars periodically and blocks nights.
--- deep
**1. No double booking**: the database enforces it: a unique key on (listing, date) for active reservations, or conditional updates `WHERE status = 'FREE'` for every night in one transaction; if any night fails, the whole booking fails. Partition by listing so the transaction is local.

**2. Search vs truth**: search can show a home that was just booked; the booking step re-checks and returns a friendly "no longer available". Event-driven updates keep staleness to seconds.

**3. Request to book**: hold nights for up to 24 hours while the host decides; expiry releases them.

**4. External calendars**: iCal imports are eventually consistent; conflicts (a booking elsewhere) are resolved by cancelling with apology rules; this is why instant book relies on hosts keeping calendars accurate.

**5. Peak demand**: hot listings during events get many concurrent attempts; the per-listing conditional update serialises them cheaply.
--- wrap
**Failures**: payment timeout → hold expires → nights released; search index lag → booking-time recheck. **Monitoring**: booking conflicts, hold expiry rate, search staleness. **At 10×**: more partitions by listing; search index shards by region.
--- variants
Q: Hotels with many identical rooms.
A: Count-based inventory per room type per night (decrement with a condition) instead of per-unit nights.
Q: Long-term monthly stays.
A: Same model; discounts and different cancellation rules.
Q: Experiences (tours) with capacity per time slot.
A: Slot-based counters with conditional decrements.
--- steer
Q: How do you guarantee no double booking?
A: One transaction over all nights with a uniqueness or status condition, partitioned by listing.
Q: Search shows a home that's already booked.
A: Search is eventually consistent; recheck at booking.
Q: The guest takes 10 minutes to pay.
A: Hold nights with expiry; release automatically.
Q: The host also lists on another site.
A: Calendar sync; conflicts handled by policy.
--- pitfalls
- Checking availability then booking without a transaction
- Using the search index as the source of truth
- Holds without expiry
- Ignoring external calendars
--- level
- **L4**: listings and bookings tables, overlap check in a transaction.
- **L5**: per-night rows with conditional updates, holds with expiry, separate eventually consistent search, idempotent payments, calendar sync.
- **L6**: hotel-style inventory, marketplace dynamics, conflict policies, global partitioning.
--- nodes
guest|Guest app|client|0|150|Search and book.
search|Search service|service|190|40|Geo + filters + availability bitsets.
idx|Search index|store|400|40|Updated from booking events.
book|Booking service|service|190|260|Holds and confirms nights.
db|Nights table (by listing)|db|400|260|Conditional updates; source of truth.
pay|Payments|ext|620|260|Idempotent charges.
ev|Booking events|queue|620|120|Update search, notify hosts.
host|Host tools / iCal sync|client|0|300|Calendars and prices.
--- edges
guest>search|search
search>idx|query
guest>book|reserve
book>db|hold nights
book>pay|charge
book~ev|booked
ev~idx|update availability
host>book|calendar edits
--- prereqs
geo-indexes, isolation-anomalies, delivery-semantics
--- paths
- [deep] Never double-book a night :: All nights in one conditional transaction; partition by listing.
- [deep] Guest is paying :: Hold with expiry; sweeper releases.
- [deep] Keep search fast but correct enough :: Event-driven availability bitsets; recheck at booking.
- [failure] Payment provider times out :: Idempotent retry; hold expiry releases nights.
- [variation] Hotels with identical rooms :: Count-based inventory per type per night.

=== d-waitlist
title: Booking waitlist (get notified and offered a cancelled slot)
topic: messaging
tier: 2
est: 45
extra: true
prompt: Design a waitlist for a booking platform: when a home, table or class is full, users join a waitlist for specific dates; when a booking is cancelled, the freed slot is offered to waitlisted users in a fair order, with a short time to accept.
--- words
- **Waitlist entry**: a user's request for a resource and a date range, with a join time.
- **Offer**: a time-limited hold on a freed slot given to one waitlisted user.
- **Fairness**: who gets offered first (first come, first served, or a priority).
--- flow
1. **0–5**: requirements: what can be waitlisted, ordering, offer window, partial matches.
2. **5–10**: estimates: 10 M entries; cancellations 50/s.
3. **10–20**: entries store, cancellation events, matcher, offers with expiry, notifications.
4. **20–35**: matching overlapping date ranges, one offer at a time vs many, race with direct bookings.
5. **35–45**: failures and abuse.
--- req
**Functional**: join/leave waitlist for (resource, dates, party size); on a cancellation, offer to the next eligible user with a hold (e.g. 30 minutes); accept → booking; decline or expire → next user; status visible.

**Non-functional**: fair, deterministic ordering; no slot lost or double-offered; offers sent within a minute of cancellation.
--- est
- 10 M active entries; cancellations 50/s; each may match dozens of entries.
- Notifications: a few hundred per second.
--- api
- `POST /waitlist {resourceId, start, end, party}`; `DELETE /waitlist/{id}`
- `POST /offers/{id}/accept`, `/decline`
- Internal event: `SlotFreed {resourceId, start, end}`
--- hl
1. **Waitlist store** indexes entries by resource, then by date, with join time.
2. Booking service emits **SlotFreed** events on cancellations.
3. **Matcher** consumes events, finds eligible entries (date range covered by the freed slot, party size fits), ordered by join time, and creates an **offer** for the first: the slot is HELD in the booking system for that user with an expiry.
4. **Notifier** sends push/email/SMS. Accept → normal booking path on the held slot. Decline or expiry (a timer) → next eligible entry.
--- deep
**1. Matching ranges**: index entries per resource by start date; scan entries whose range is inside the freed range (or allow partial if the user opted in). Sort by join time; skip entries offered recently.

**2. Holding the slot**: the matcher must hold the slot so direct bookers can't grab it during the offer; holds use the same conditional updates as bookings.

**3. One offer or many**: one at a time is fair but slow for popular items; offering to the first k and giving it to the first acceptor is faster but less fair. Make it a policy per product.

**4. Timers**: offer expiry via a delay queue or timer service; idempotent handling of expire vs accept races (state machine: OFFERED → ACCEPTED | EXPIRED, conditional transitions).

**5. Abuse**: limits on entries per user, require a payment method, drop entries of users who never accept.
--- wrap
**Failures**: matcher crash → events replay from the log (idempotent offer creation keyed by slot); notifier failure → retries; expired holds released by sweeper. **Monitoring**: time from cancellation to offer, acceptance rate, slots lost.
--- variants
Q: Restaurant tables for tonight.
A: Short offer windows (5 minutes), SMS, party-size matching.
Q: Popular concert tickets.
A: Lottery instead of first come; offer to many.
Q: Class with capacity 20.
A: Counters; any freed seat goes to the next entry.
--- steer
Q: Someone books the freed slot directly during the offer.
A: The matcher holds the slot; only the offered user can book it.
Q: Accept and expiry happen at the same moment.
A: Conditional state transitions; one wins.
Q: Offer one user or many?
A: Policy: one for fairness, k for speed.
Q: The matcher crashes.
A: Replay events; idempotent offers.
--- pitfalls
- Notifying without holding the slot
- Non-deterministic ordering
- Accept/expire races without a state machine
- Unlimited waitlist entries per user
--- level
- **L4**: waitlist table, notify on cancellation.
- **L5**: event-driven matcher, holds with expiry, offer state machine, delay-queue timers, idempotent replay.
- **L6**: fairness policies by product, abuse controls, metrics-driven offer windows.
--- nodes
user|Guests|client|0|150|Join waitlists; accept offers.
api|Waitlist API|service|190|150|Entries and offers.
wl|Waitlist store|db|190|290|Entries by resource and date.
book|Booking service|service|420|40|Cancellations; holds; bookings.
ev|SlotFreed events|queue|420|150|From cancellations.
match|Matcher|worker|420|290|Finds next eligible entry; creates offers.
tmr|Offer timers|queue|620|290|Expiry → next entry.
notif|Notifier|ext|620|150|Push, email, SMS.
--- edges
user>api|join / accept
api>wl|store
book~ev|slot freed
ev~match|consume
match>wl|eligible entries
match>book|hold slot
match>notif|offer
match~tmr|schedule expiry
--- prereqs
event-patterns, retries-dlq, timers-scheduling
--- paths
- [deep] Who gets the freed slot? :: Eligible entries by join time; one or k offers by policy.
- [deep] Stop others taking it during the offer :: Hold in the booking system with expiry.
- [failure] Accept and expiry race :: Conditional state machine transitions.
- [failure] The matcher crashes :: Replay events; idempotent offers keyed by slot.
- [variation] Concert tickets :: Lottery, many offers, payment required.
