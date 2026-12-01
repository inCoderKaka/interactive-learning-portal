=== d-dfs
title: Distributed file system (GFS / HDFS-style)
topic: google-papers
tier: 3
est: 45
extra: true
prompt: Design a distributed file system for a data platform: store petabytes of large files (logs, tables, model data) across thousands of machines, survive disk and machine failures without losing data, and give analytics jobs high read and append throughput.
--- words
- **Chunk / block**: a fixed-size piece of a file (e.g. 64–128 MB) stored on several machines.
- **Metadata server (master / NameNode)**: knows the namespace (directories, files) and where each chunk lives.
- **Chunk server (DataNode)**: stores chunks on local disks.
- **Replication factor**: how many copies of each chunk exist (often 3).
--- flow
1. **0–5**: requirements: file sizes, access patterns (large sequential reads, appends), durability, namespace operations.
2. **5–10**: estimates: 10 PB, 2,000 servers, billions of chunks? (check).
3. **10–20**: metadata server + chunk servers; read and write paths.
4. **20–35**: metadata scaling and availability, replication and recovery, consistency of appends, erasure coding.
5. **35–45**: failures, rebalancing, monitoring.
--- req
**Functional**: create, read, append, delete files; directories; list; snapshots (optional).

**Non-functional**: no data loss on disk/machine/rack failure; high aggregate throughput (GB/s per job); metadata operations fast; scales to petabytes and thousands of nodes.
--- est
- 10 PB / 128 MB chunks ≈ 80 M chunks; × 3 replicas = 240 M chunk replicas.
- Metadata per chunk ~150 B → ~12 GB in memory for chunk locations: fits one large server (why GFS kept metadata in RAM).
- 2,000 servers × 12 disks × 8 TB ≈ 190 PB raw.
--- api
- `open(path) → handle`, `read(handle, offset, len)`, `append(handle, bytes)`, `create/delete/list`
- Client library talks to the metadata server for locations, then directly to chunk servers for data.
--- hl
1. **Metadata server** keeps the namespace and file → chunk list in memory, persisted with an **operation log** and checkpoints, replicated to standbys.
2. **Read**: the client asks for chunk locations of an offset range, caches them, and reads directly from the nearest chunk server.
3. **Write/append**: the metadata server grants a **lease** to one replica (primary); the client pushes data to all replicas in a pipeline; the primary orders the mutation and replicas apply it; ack when all (or a quorum) succeed.
4. Chunk servers send **heartbeats** with their chunk lists; the metadata server detects dead servers and schedules **re-replication** of under-replicated chunks.
5. Rack-aware placement: replicas on different racks.
--- deep
**1. Metadata bottleneck**: keep data off the metadata path (clients talk to chunk servers directly); large chunks keep metadata small; for more scale, shard the namespace across many metadata servers (Colossus-style, metadata in a distributed database).

**2. Availability of metadata**: operation log replicated to standbys (or Raft group); fast failover; clients retry.

**3. Recovery**: on server death, under-replicated chunks are copied from surviving replicas, prioritised by how few copies remain; throttled to protect foreground traffic.

**4. Erasure coding**: for cold data, Reed–Solomon (e.g. 6+3) instead of 3× replication cuts storage overhead from 200% to 50%, at the cost of reconstruction CPU and network.

**5. Append consistency**: record appends at least once in GFS's relaxed model (readers skip padding and duplicates with checksums and record ids); stricter systems use a single writer per file.
--- wrap
**Failures**: disk corruption → checksums per block detect, re-fetch from replicas; rack outage → rack-aware placement keeps copies elsewhere; metadata failover → standby. **Monitoring**: under-replicated chunks, metadata latency, disk health. **Rebalancing**: move chunks to new servers gradually.
--- variants
Q: Many small files.
A: Metadata explodes; pack small files into larger container files or use an object store with a key-value metadata layer.
Q: POSIX semantics.
A: Much harder (random writes, locks); usually relaxed for big-data workloads.
Q: Object storage (S3-style) instead.
A: Flat keys, immutable objects, metadata in a distributed KV store.
--- steer
Q: Why large chunks?
A: Less metadata, fewer metadata calls, efficient sequential I/O.
Q: A machine dies.
A: Heartbeats detect it; re-replicate under-replicated chunks, prioritised, throttled.
Q: The metadata server is a single point.
A: Replicated log with standbys; or shard metadata (Colossus).
Q: Storage cost of 3 copies.
A: Erasure coding for cold data.
--- pitfalls
- Sending data through the metadata server
- Small chunks with huge metadata
- No rack-aware placement
- No checksums against silent corruption
--- level
- **L4**: metadata server + data servers with replication.
- **L5**: in-memory metadata with op log, leases and pipelined writes, heartbeats and re-replication, rack awareness, checksums, erasure coding for cold data.
- **L6**: sharded metadata (Colossus), small-file strategies, global tiering and cost.
--- nodes
cli|Client library|client|0|150|Gets locations; reads and writes chunks directly.
meta|Metadata server|service|220|40|Namespace + chunk map in memory; leases.
log|Op log + standby|db|440|40|Replicated metadata log.
cs1|Chunk servers (rack A)|store|220|260|Store chunks; heartbeat.
cs2|Chunk servers (rack B)|store|440|260|Replicas on another rack.
rep|Re-replication manager|worker|640|150|Repairs under-replicated chunks.
--- edges
cli>meta|locations
meta~log|persist
cli>cs1|read / write
cs1~cs2|pipeline replicate
cs1~meta|heartbeat
rep>cs2|copy chunks
meta>rep|repair tasks
--- prereqs
gfs-colossus, quorums, failure-detection
--- paths
- [deep] Keep the metadata server from becoming the bottleneck :: Data path bypasses it; big chunks; shard metadata if needed.
- [deep] Write with replication :: Lease to a primary; pipelined data push; ordered apply.
- [failure] A rack loses power :: Rack-aware replicas; re-replication prioritised.
- [deep] Cut storage cost :: Erasure coding for cold data.
- [variation] Billions of tiny files :: Pack into containers or object store metadata layer.

=== d-embedded-kv
title: Durable single-node key-value store (survives crashes)
topic: databases
tier: 3
est: 45
extra: true
prompt: Design an embeddable key-value store library (like RocksDB or LevelDB) for one machine: put, get, delete and range scans, data must survive process and power crashes, writes must be fast, and the store must handle more data than fits in memory.
--- words
- **Write-ahead log (WAL)**: an append-only file where every change is written first, so it can be replayed after a crash.
- **Memtable**: the in-memory sorted buffer of recent writes.
- **SSTable**: an immutable sorted file on disk.
- **Compaction**: merging SSTables to drop old versions and deletions.
- **fsync**: forcing data from the OS cache onto the disk.
--- flow
1. **0–5**: requirements: API, durability guarantees, data size, read/write mix.
2. **5–10**: estimates: 1 TB on SSD, 100 k writes/s, values 1 KB.
3. **10–20**: LSM design (WAL + memtable + SSTables) vs B-tree; why.
4. **20–35**: crash recovery, read path (bloom filters, caches), compaction strategies, concurrency.
5. **35–45**: testing durability, tuning, failure cases.
--- req
**Functional**: `put(k, v)`, `get(k)`, `delete(k)`, `scan(from, to)`, atomic batch writes, snapshots for consistent reads.

**Non-functional**: acknowledged writes survive crashes (configurable: per-write fsync or group commit); high write throughput; predictable reads; bounded space amplification.
--- est
- 1 TB of data; memtable 64 MB; SSTables 64–256 MB → thousands of files in levels.
- 100 k writes/s × 1 KB = 100 MB/s to the WAL (sequential, fine for SSD).
--- api
- `open(dir, options)`, `put`, `get`, `delete`, `writeBatch([...])`, `iterator(from, to)`, `snapshot()`
--- hl
1. **Write path**: append the record to the **WAL** (fsync per write or batched group commit), then insert into the **memtable** (a skip list sorted by key). Ack.
2. When the memtable is full, freeze it, start a new memtable and WAL, and **flush** the frozen one to a new **SSTable** (sorted keys, index block, bloom filter); then delete the old WAL.
3. **Read path**: memtable → frozen memtable → SSTables newest to oldest (level by level), using each file's **bloom filter** to skip files without the key and an index block to find the data block; a **block cache** keeps hot blocks.
4. **Deletes** write tombstones; **compaction** merges SSTables, keeping the newest version and dropping shadowed values and old tombstones.
5. A **manifest** file records which SSTables form the current version (atomic swaps).
--- deep
**1. Crash recovery**: on open, read the manifest for live SSTables, then replay any WALs newer than the last flush into a memtable. Torn last records are detected by checksums and ignored (they were never acked).

**2. Durability vs speed**: fsync per write is slow; group commit batches many writers' records into one fsync; or allow "sync = false" with a window of possible loss.

**3. LSM vs B-tree**: LSM turns random writes into sequential ones (fast writes, compaction cost, read amplification); B-trees update in place (fast reads, random writes). Write-heavy → LSM.

**4. Compaction strategies**: levelled (low space and read amplification, more write amplification) vs size-tiered (cheaper writes, more space); background threads with rate limits.

**5. Concurrency**: single writer queue for WAL order; readers use immutable SSTables and a reference-counted version (no locks on reads).
--- wrap
**Testing**: crash tests that kill the process at random points and verify every acked write survives; fault injection for torn writes and full disks. **Monitoring**: write stalls, compaction debt, read amplification.
--- variants
Q: Make it distributed.
A: Partition keys across nodes, replicate each partition with Raft; each node runs this engine.
Q: Transactions across keys.
A: Write batches for atomicity; MVCC with sequence numbers for snapshot isolation.
Q: Time-series data.
A: Keys by (series, time); TTL compaction drops old data.
--- steer
Q: How do you survive a crash?
A: WAL before memtable; replay on open; checksums for torn records.
Q: Why not update files in place?
A: Random writes are slow; LSM writes sequentially and merges later.
Q: Reads touch many files.
A: Bloom filters per SSTable, block cache, compaction to limit levels.
Q: How do deletes work?
A: Tombstones removed during compaction.
--- pitfalls
- Acknowledging before the WAL write is durable (when promised)
- Mutating SSTables in place
- No checksums in the WAL
- Unbounded compaction debt causing write stalls
--- level
- **L4**: append log + in-memory index, snapshot to disk.
- **L5**: WAL + memtable + SSTables, manifest, recovery, bloom filters, compaction strategies, group commit.
- **L6**: write/read/space amplification trade-offs, crash-test methodology, MVCC and distributed layering.
--- nodes
app|Application|client|0|150|put / get / scan.
wal|Write-ahead log|store|200|40|Append + fsync (group commit).
mem|Memtable (skip list)|cache|200|260|Recent sorted writes.
sst|SSTables (levels)|store|430|150|Immutable sorted files with bloom filters.
man|Manifest|store|430|20|Current set of SSTables.
comp|Compaction threads|worker|640|150|Merge files; drop shadowed data.
bc|Block cache|cache|430|290|Hot data blocks.
--- edges
app>wal|append
app>mem|insert
mem~sst|flush
app>sst|read
sst~bc|cache blocks
comp>sst|merge
comp>man|new version
--- prereqs
btree-lsm, acid-wal
--- paths
- [deep] Survive a power cut :: WAL first; fsync or group commit; replay; checksums.
- [deep] Make reads fast :: Bloom filters, block cache, levelled compaction.
- [deep] Choose LSM or B-tree :: Write-heavy → LSM; read-heavy with in-place updates → B-tree.
- [failure] Compaction falls behind :: Write stalls; rate limits; more threads; tuning.
- [variation] Distribute it :: Partition + Raft replicas, each using this engine.

=== d-fantasy-sports
title: Fantasy sports platform (Dream11-style)
topic: stream-processing
tier: 3
est: 45
extra: true
prompt: Design a fantasy sports platform: users create teams of real players and join paid contests; at the deadline (match start) team edits lock; during the match, points update live from match events and leaderboards for millions of contests update in near real time; winnings are paid at the end. A big cricket match brings 20 million users at once.
--- words
- **Contest**: a competition with an entry fee, a size (2 to 2 million teams) and prizes.
- **Lineup lock**: the moment (match start) after which teams can't change.
- **Points**: computed from real events (a run, a wicket) per player, summed per team.
- **Lineup announcement**: the real playing XI, published ~30 minutes before the match; users get notified to adjust teams.
--- flow
1. **0–5**: requirements: team creation, contests, deadline, live points, leaderboards, payouts, notifications.
2. **5–10**: estimates: 20 M users, 50 M teams, 1 M contests for one match.
3. **10–20**: services: teams, contests, wallet, scoring, leaderboards, notifications.
4. **20–35**: the pre-deadline spike, the lineup notification to millions, live scoring fan-out to millions of leaderboards, payout correctness.
5. **35–45**: failures, fairness, monitoring.
--- req
**Functional**: create up to N teams per match; join contests (pay from wallet); lock at deadline; notify users when lineups are announced (T−30 min); live points per team and rank in each contest; final results and payouts.

**Non-functional**: the last 10 minutes before deadline handle the peak; no joins after lock; leaderboards update every few seconds; payouts exactly once and auditable.
--- est
- 20 M users, 50 M teams, 100 M contest entries for one match.
- Joins: peak 200 k/s in the last minutes.
- Points updates: a ball every ~30 s changes points for 22 players; each change affects many teams: recompute team scores (50 M) incrementally.
--- api
- `POST /teams {matchId, players[11], captain}`; `POST /contests/{id}/join {teamId}`
- `GET /contests/{id}/leaderboard?cursor`, `GET /contests/{id}/rank?teamId`
- Push: lineup announced, points updates
--- hl
1. **Team service** stores teams; **contest service** handles joins with wallet debits (atomic, idempotent) and contest capacity counters.
2. At **lock**, the contest service rejects joins/edits (server time) and snapshots entries for scoring.
3. **Lineup notifications**: when the playing XI is published, a scheduler fans out pushes to all users with teams for that match through a queue and many workers.
4. **Scoring**: match events → **points engine** computes player points → team score = sum of its players' points (captain ×2), updated incrementally: on a player's change, add the delta to every team containing that player (index player → teams).
5. **Leaderboards**: per contest, a sorted structure of team scores; big contests use sharded sorted sets; small contests computed on read.
6. **Settlement**: after the match, final ranks per contest, prizes computed, wallet credits idempotently, audit.
--- deep
**1. Deadline spike**: pre-scale; keep the join path minimal (wallet debit + entry insert); queue non-critical work; contest capacity via atomic counters.

**2. Incremental scoring**: 50 M teams × every event would be heavy; instead maintain player → teams index; a player's point delta adds to each containing team (popular players are in most teams: batch updates per event). Or compute team scores lazily per leaderboard read from player points (sum of 11 lookups) for small contests.

**3. Leaderboards**: mega contests (2 M teams) need sorted sets sharded with approximate ranks for the long tail; small contests (2–10 teams) don't need structures.

**4. Notifications**: 20 M pushes in a few minutes: partition recipient lists, many workers, rate limits per push provider, dedupe.

**5. Payouts**: idempotent per (contest, team); ledger entries; reconcile totals with prize pools.
--- wrap
**Failures**: points feed delayed → show "points updating"; scoring bug → recompute from events (event log replay); wallet issues → no join without debit. **Monitoring**: join latency at deadline, points lag, payout reconciliation.
--- variants
Q: Live substitutions allowed during the match.
A: Team versions with timestamps; points counted per version window.
Q: Private contests among friends.
A: Same engine; small contests computed on read.
Q: Other sports with continuous events (football).
A: Event-driven points with different rules.
--- steer
Q: Millions join in the last 5 minutes.
A: Pre-scale; minimal path; atomic wallet debit and capacity counters; server-side lock.
Q: How do points reach 50 M teams?
A: Player→teams index with batched deltas, or lazy sums for small contests.
Q: Notify everyone 30 minutes before the match.
A: Partitioned fan-out through queues and many workers; provider rate limits.
Q: Pay winners exactly once.
A: Idempotent ledger credits per (contest, team); reconciliation.
--- pitfalls
- Recomputing all team scores from scratch per ball
- Trusting client clocks for the lock
- One leaderboard design for 2-team and 2-million-team contests
- Non-idempotent payouts
--- level
- **L4**: teams, contests, points table, leaderboard query.
- **L5**: deadline spike handling, incremental scoring with indexes, contest-size-aware leaderboards, mass notification fan-out, idempotent settlement.
- **L6**: event replay and correction policies, fraud (multi-accounting), cost at peak.
--- nodes
user|Users|client|0|150|Teams, joins, live ranks.
api|Team + contest API|service|200|150|Joins with wallet debit; lock at deadline.
wallet|Wallet ledger|db|200|290|Atomic debits and payouts.
feed|Match event feed|ext|420|20|Balls, wickets, goals.
pts|Points engine|worker|420|150|Player points; team deltas.
lb|Leaderboards|cache|620|150|Sorted sets per contest (sharded for mega).
notif|Notification fan-out|queue|200|20|Lineup alerts to millions.
settle|Settlement|worker|620|290|Final ranks; idempotent payouts.
--- edges
user>api|create / join
api>wallet|debit
feed~pts|events
pts~lb|score updates
user>lb|rank
notif>user|lineup announced
settle>wallet|credits
lb~settle|final ranks
--- prereqs
stateful-streams, hot-keys, delivery-semantics
--- paths
- [deep] Survive the deadline rush :: Pre-scale, minimal join path, atomic debits and counters, server lock.
- [deep] Update 50 M team scores live :: Player→teams index with batched deltas; lazy for small contests.
- [deep] Notify 20 M users at T−30 :: Partitioned queues, many workers, rate limits.
- [failure] Points feed sends a wrong event :: Correction events; replay; recompute.
- [deep] Pay winners exactly once :: Idempotent ledger credits; reconcile prize pools.

=== d-log-aggregation
title: Log aggregation and search (with real-time enrichment)
topic: reliability
tier: 2
est: 45
extra: true
prompt: Design a log aggregation system for a company with 10,000 services: collect logs from every host, enrich them (service, team, region, user tier), make them searchable within seconds, alert on patterns, and keep them for 30 days hot and a year cold at reasonable cost.
--- words
- **Log agent**: a small program on each host that ships log lines.
- **Enrichment**: adding fields to an event as it flows (team from a service registry).
- **Inverted index**: a word → documents map that makes text search fast.
- **Hot / cold storage**: fast expensive storage for recent data, cheap storage for old data.
--- flow
1. **0–5**: requirements: volume, latency to search, retention, alerting, access control.
2. **5–10**: estimates: 50 TB/day.
3. **10–20**: agents → buffer (log) → processors → index + object storage.
4. **20–35**: backpressure and spikes, indexing cost vs search speed, enrichment, multi-tenant access.
5. **35–45**: cost controls (sampling, tiers), failures, monitoring of the monitoring.
--- req
**Functional**: collect structured and plain logs; enrichment; search by time, service, level, text; live tail; alerts on patterns; dashboards; retention tiers; per-team access.

**Non-functional**: searchable within ~10 s; ingestion survives spikes (10× during incidents); no loss of error logs; cost proportional to value.
--- est
- 50 TB/day ≈ 600 MB/s average, spikes 5 GB/s during incidents.
- Indexing everything costs ~1–1.5× raw size; 30 days hot = 1.5–2 PB indexed: expensive → index fewer fields, compress.
--- api
- Agents: `POST /ingest` (batched, compressed) or a log protocol
- `GET /search?query&from&to&service` ; `GET /tail?filter` (stream)
- `POST /alerts {query, threshold, window}`
--- hl
1. **Agents** tail files/stdout, batch, compress and ship to **ingest gateways** (with local disk buffering when the network is down).
2. Gateways write to a **durable log** (Kafka) partitioned by service — the shock absorber.
3. **Processors** parse, drop or sample noisy debug logs, **enrich** with metadata from a service registry cache, redact secrets/PII, and route.
4. **Index cluster** stores recent data (time-partitioned indices per day per tenant; index only selected fields plus full text with compression).
5. Everything is also written to **object storage** in columnar compressed files for cold queries and long retention.
6. **Alerting** runs streaming queries on the processed log stream.
--- deep
**1. Spikes and backpressure**: the log absorbs bursts; processors scale on lag; agents buffer locally; under extreme pressure, sample DEBUG/INFO but never drop ERROR.

**2. Cost of indexing**: index fewer fields; use time-based indices so deleting old data is dropping whole indices; tiered storage (hot SSD, warm HDD, cold object storage with query-on-demand).

**3. Enrichment**: stateful lookups against cached reference data (service → team, IP → region) inside processors; refresh caches from the registry.

**4. Multi-tenancy and access**: indices per tenant/team or document-level permissions; quotas per team to stop one service flooding the cluster.

**5. Live tail**: subscribe to the processed stream with filters; don't query the index for tail.
--- wrap
**Failures**: index cluster overloaded → ingestion continues into the log and object storage; catch up later. **Monitoring the monitoring**: ingestion lag, dropped lines by level, per-team volume. **At 10×**: more partitions, more aggressive sampling, cold-first architectures.
--- variants
Q: Metrics instead of logs.
A: Time-series databases with downsampling (see metrics design).
Q: Traces.
A: Span collection with sampling (head/tail-based) and trace-id indexing.
Q: Search a year of logs.
A: Query object storage directly with columnar formats and partition pruning (slower, cheaper).
--- steer
Q: An incident triples log volume.
A: Durable log absorbs; processors scale; sample low levels; keep errors.
Q: Indexing everything is too expensive.
A: Index selected fields, time-based indices, tiered storage.
Q: Add team and region to every line.
A: Enrichment in processors with cached registry data.
Q: One team floods the system.
A: Per-team quotas and isolation.
--- pitfalls
- Agents writing directly to the index
- Indexing every field forever
- Dropping error logs under pressure
- No per-tenant quotas
--- level
- **L4**: agents, central store, search.
- **L5**: durable log buffer, processors with enrichment and redaction, time-partitioned indices, tiered storage, sampling policy, alerting on streams.
- **L6**: cost governance, cold query engines, observability strategy across logs, metrics and traces.
--- nodes
hosts|Hosts (agents)|client|0|150|Tail, batch, buffer, ship.
gw|Ingest gateways|edge|190|150|Accept batches; quotas.
log|Durable log|queue|380|150|Absorbs spikes; partitioned by service.
proc|Processors|worker|380|20|Parse, enrich, redact, sample.
idx|Search index (hot)|store|580|20|Time-partitioned indices.
obj|Object storage (cold)|store|580|290|Columnar compressed archive.
alert|Streaming alerts|worker|380|290|Pattern and threshold rules.
ui|Search UI / tail|client|580|150|Queries and live tail.
--- edges
hosts>gw|ship logs
gw~log|append
log~proc|consume
proc>idx|index
proc>obj|archive
log~alert|stream
ui>idx|search
ui>obj|cold query
--- prereqs
queue-vs-log, inverted-index, observability
--- paths
- [deep] Survive a log storm :: Durable log buffer, scaling processors, sampling low levels only.
- [deep] Make search affordable :: Selected fields, time-based indices, tiers.
- [deep] Enrich every line :: Cached registry lookups in processors.
- [failure] The index cluster is overloaded :: Keep ingesting to log and object storage; catch up.
- [variation] Query last year's logs :: Columnar files in object storage with pruning.

=== d-order-gateway
title: Low-latency order gateway and pricing path (trading firm)
topic: reliability
tier: 3
est: 45
extra: true
prompt: Design the latency-critical path of a trading firm: market data arrives from several exchanges, strategies compute prices, and orders go out through a gateway with risk checks, all within tens of microseconds; the system spans exchanges on different continents.
--- words
- **Tick-to-trade latency**: time from a market-data update arriving to the order leaving.
- **Co-location**: placing servers in the exchange's data centre.
- **Kernel bypass**: reading the network card from user space (no OS network stack) to save microseconds.
- **Pre-trade risk check**: limits checked before an order leaves (position, order size, price bands).
--- flow
1. **0–5**: requirements: venues, latency budget, risk rules, recovery, monitoring.
2. **5–10**: latency budget breakdown in microseconds.
3. **10–20**: per-venue pipeline: feed handler → book → strategy → risk → order gateway, co-located.
4. **20–35**: microsecond techniques (pinning, lock-free queues, no allocation), cross-continent coordination, deterministic risk.
5. **35–45**: failures, kill switches, monitoring and replay.
--- req
**Functional**: consume market data from several exchanges; maintain order books; strategies decide quotes/orders; risk checks; send, modify and cancel orders; handle fills; global position view.

**Non-functional**: tick-to-trade in single-digit to tens of microseconds per venue; deterministic behaviour; never exceed risk limits; instant kill switch; full audit.
--- est
- Market data: millions of messages/s at open across venues.
- Budget per venue (example): NIC → parse 1 µs, book update 1 µs, strategy 2–5 µs, risk 1 µs, encode + send 1 µs.
- Cross-continent: ~30–70 ms one way: decisions must be local.
--- api
- Internal only: feed handler → book updates (shared-memory ring buffer) → strategy → `order(intent)` → risk → exchange protocol (binary order entry over TCP).
--- hl
1. **Per venue, co-located**: a feed handler (kernel bypass, UDP multicast, sequence gap recovery), an in-memory **order book**, strategy threads, an inline **risk check**, and the **order gateway** speaking the exchange's binary protocol.
2. Components communicate through **lock-free single-producer single-consumer ring buffers** in shared memory; each hot thread **pinned** to its own core; no allocation or syscalls on the hot path.
3. **Global layer** (not on the hot path): positions and P&L aggregated across venues; risk limits pushed to each venue's local risk with budgets per venue (so local checks need no remote calls).
4. **Journal**: every input and output written asynchronously to a journal for replay and audit.
5. **Kill switch**: per venue and global, cancels all orders and blocks new ones instantly.
--- deep
**1. Microseconds**: kernel bypass NICs; busy-polling threads pinned to isolated cores; cache-friendly data layouts (arrays, not pointers); pre-allocated memory; avoid false sharing; branch-predictable code; measure with hardware timestamps.

**2. Risk without remote calls**: split global limits into per-venue budgets; local risk checks are a few comparisons; a central service rebalances budgets slowly.

**3. Cross-continent**: decisions stay at each venue; only aggregated state crosses oceans (positions, budget updates) over the fastest links (microwave/fibre), asynchronously.

**4. Determinism and replay**: the journal lets you replay exactly what the strategy saw to debug or certify changes.

**5. Recovery**: feed gaps → retransmission or snapshot; gateway disconnects → resend with sequence numbers; on any doubt, cancel all and stop (fail safe).
--- wrap
**Monitoring**: latency histograms per stage (p50/p99/p99.9), fill ratios, rejects, gap counts. **Deploys**: canaries on one venue; strict change control. **Failures**: hardware failover to warm standbys.
--- variants
Q: A retail broker's order path (milliseconds are fine).
A: Normal services and queues; reliability over microseconds (see brokerage).
Q: Crypto exchanges via WebSocket APIs.
A: Higher, variable latency; rate limits; still local decisions.
Q: Options pricing engine.
A: Heavier maths per update: precompute surfaces, update incrementally, throttle per instrument.
--- steer
Q: Where does the time go?
A: Stage-by-stage budget; kernel bypass, pinned cores, lock-free queues, no allocation.
Q: How do you check global risk in microseconds?
A: Per-venue budgets of global limits; local checks; slow central rebalancing.
Q: Exchanges are on two continents.
A: Local decisions per venue; async aggregate state across.
Q: Something looks wrong.
A: Kill switch: cancel all, block new orders.
--- pitfalls
- Remote calls on the hot path
- Allocations, locks or logging inline
- Global ordering across continents on the trading path
- No kill switch
--- level
- **L4**: feed → strategy → order pipeline with risk checks.
- **L5**: co-located per-venue pipelines, lock-free rings, pinned threads, local risk budgets, journal and replay, recovery and kill switch.
- **L6**: hardware choices (FPGA, NIC timestamping), global risk policy, latency measurement methodology.
--- nodes
exch|Exchange feeds|ext|0|40|UDP multicast market data.
fh|Feed handler (kernel bypass)|service|190|40|Parse, gap recovery.
book|Order books|cache|380|40|In-memory per instrument.
strat|Strategy threads (pinned)|service|380|170|Decide orders.
risk|Local risk check|service|190|170|Per-venue budgets.
gw|Order gateway|edge|0|170|Binary order entry to exchange.
jour|Journal|store|380|300|Async record of all I/O.
glob|Global positions + budgets|service|620|170|Aggregates across venues; rebalances.
--- edges
exch~fh|ticks
fh>book|updates (ring buffer)
book>strat|book state
strat>risk|order intent
risk>gw|send
gw~strat|fills
strat~jour|journal
risk~glob|positions
glob~risk|budgets
--- prereqs
tcp-udp, atomics-cas, slos
--- paths
- [deep] Hit tens of microseconds :: Kernel bypass, pinned cores, lock-free rings, preallocation.
- [deep] Global risk without remote calls :: Per-venue budgets; local checks.
- [deep] Two continents :: Local decisions; async aggregates.
- [failure] Feed gap at a volatile moment :: Retransmit/snapshot; pause strategy; fail safe.
- [failure] A strategy goes wild :: Kill switch cancels all and blocks new orders.

=== d-social-graph
title: Social graph: degrees of connection (LinkedIn-style)
topic: partitioning
tier: 3
est: 45
extra: true
prompt: Design the service behind "1st, 2nd, 3rd degree" labels on a professional network with 1 billion members and 50 billion connections: given any two members, show their connection degree (up to 3) and a few mutual connections, within 100 ms, for every profile view and search result.
--- words
- **Degree**: hops between two people (1st = direct connection, 2nd = a connection of a connection).
- **Bidirectional BFS**: searching outward from both people and stopping when the searches meet.
- **Adjacency list**: for each member, the list of their connections.
- **Fan-out**: how many neighbours a node has (some have 30,000).
--- flow
1. **0–5**: requirements: degrees up to 3, mutual connections, latency, freshness.
2. **5–10**: estimates: 1 B nodes, 50 B edges, 100 k degree queries/s.
3. **10–20**: graph storage (adjacency lists), partitioned in memory.
4. **20–35**: computing degree fast (bidirectional BFS, precomputed 2nd-degree sets, bloom filters), partitioning and cross-partition calls, high-degree nodes.
5. **35–45**: freshness, failures, caching.
--- req
**Functional**: degree(a, b) ∈ {1, 2, 3, 3+}; up to N mutual connections; batch degree for search result pages (100 people).

**Non-functional**: < 100 ms p99; reflects new connections within minutes; 100 k queries/s (batched).
--- est
- 50 B edges stored both ways = 100 B entries × 8 B ids = 800 GB of adjacency: fits in memory across ~50 servers with replication.
- Average degree 100, but heavy tail up to 30 k.
- 2nd-degree set average ~100 × 100 = 10 k (much more for well-connected people).
--- api
- `GET /degree?from=a&to=b` → degree, mutual sample
- `POST /degree/batch {from: a, to: [b1…b100]}`
--- hl
1. **Graph store**: adjacency lists in memory, partitioned by member id across a cluster, replicated; updates (new connections) streamed from the source-of-truth database.
2. **Degree service**:
   - 1st: is b in a's list (hash set or sorted list) → O(1).
   - 2nd: intersect a's connections with b's connections (both fetched; intersect sorted lists) → mutuals.
   - 3rd: is any of b's connections in a's 2nd-degree set? Use a precomputed/cached **2nd-degree set** of the viewer (or a bloom filter of it) and probe b's neighbours.
3. **Batch queries** (search pages): compute the viewer's 1st and 2nd-degree sets once, then classify 100 targets.
4. **Caches** for viewers' 2nd-degree sets (recently active users), refreshed on change.
--- deep
**1. Bidirectional BFS**: expanding both sides to depth 1 or 2 and meeting in the middle touches ~2 × 100² nodes instead of 100³: the core trick.

**2. Partitioning**: adjacency lists sharded by member; fetching neighbours of neighbours means many cross-shard calls: batch requests per shard, parallelise, keep replicas close.

**3. Supernodes**: members with 30 k connections make 2nd-degree sets huge: cap exploration (sample), precompute their sets offline, or treat them specially.

**4. Bloom filters**: a viewer's 2nd-degree set as a bloom filter (a few MB) answers "is X in my 2nd degree?" with rare false positives (acceptable for a label, verify for mutuals).

**5. Freshness**: new connections update adjacency within seconds; cached 2nd-degree sets invalidated for both members (and lazily for their connections).
--- wrap
**Failures**: a shard is down → answer "3+" or omit the label (graceful); slow shard → timeout and partial answer. **Monitoring**: latency, cache hit rate, supernode handling.
--- variants
Q: Shortest path to a person (how am I connected?).
A: Bidirectional BFS returning the path; cap at 3.
Q: People you may know.
A: Rank 2nd-degree candidates by mutual counts and features (see PYMK ML design).
Q: Followers graph (directed, celebrities).
A: Separate in/out lists; very skewed degrees.
--- steer
Q: How do you find 2nd degree fast?
A: Intersect sorted neighbour lists; mutuals fall out.
Q: 3rd degree?
A: Viewer's 2nd-degree set (cached or bloom filter) probed with the target's neighbours.
Q: A member with 30,000 connections.
A: Precompute or sample; special handling for supernodes.
Q: Search page needs 100 degrees.
A: Compute the viewer's sets once, classify all targets.
--- pitfalls
- Plain BFS from one side to depth 3
- Storing the graph only in a relational DB with joins
- Ignoring supernodes
- Per-target recomputation for batch pages
--- level
- **L4**: adjacency lists, BFS up to 2.
- **L5**: in-memory partitioned graph, intersections, bidirectional search, cached 2nd-degree sets and bloom filters, batch queries, supernode handling.
- **L6**: graph partitioning to reduce cross-shard traffic, freshness pipeline, cost at billions of edges.
--- nodes
web|Profile / search pages|client|0|150|Need degree labels.
deg|Degree service|service|200|150|Intersections, bidirectional search, batching.
cache|2nd-degree cache (sets / blooms)|cache|420|40|Per active viewer.
g1|Graph shard A|store|420|180|Adjacency lists in memory.
g2|Graph shard B|store|420|300|Adjacency lists in memory.
db|Connections DB|db|640|240|Source of truth.
cdc|Update stream|queue|640|120|New connections.
--- edges
web>deg|degree(s)
deg>cache|2nd-degree set
deg>g1|neighbours
deg>g2|neighbours
db~cdc|changes
cdc~g1|update
cdc~g2|update
cdc~cache|invalidate
--- prereqs
partition-schemes, sketches, redis-memcached
--- paths
- [deep] Compute 2nd degree and mutuals :: Intersect sorted neighbour lists.
- [deep] Compute 3rd degree fast :: Viewer's cached 2nd-degree set or bloom filter; probe target's neighbours.
- [deep] A supernode with 30 k connections :: Precompute, sample, special-case.
- [deep] 100 degrees for a search page :: Compute viewer sets once; classify targets.
- [failure] A graph shard is slow :: Timeout; show partial labels gracefully.
