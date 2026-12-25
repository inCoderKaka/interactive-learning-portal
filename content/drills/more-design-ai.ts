import type { Drill } from "@/lib/types";
import { blank, bug, guess, match, odd, order, pick, tf } from "@/lib/drills";

/**
 * More drills for the harder HLD, LLD and AI chapters (req4 #20). Plain words first: each `why` says what the term
 * means as well as why the answer holds, so the drill teaches on a miss. Added on top of design.ts and ai.ts.
 */
export const moreDesignAiDrills: Record<string, Drill[]> = {
  estimation: [
    guess("100 million daily active users each make 10 requests a day. Average requests per second?", { min: 100, max: 1e6, answer: 11574, tol: 1, log: true }, "10⁹ requests ÷ 86,400 seconds ≈ 11,600 per second. Peak is usually 2–3× the average."),
    guess("Store 1 KB per user for 500 million users. About how much storage, in GB?", { min: 10, max: 1e6, answer: 500, tol: 1, log: true }, "5 × 10⁸ × 10³ bytes = 5 × 10¹¹ bytes = 500 GB, before replication (×3 is common)."),
    match("Match the rough number to what it measures.", [["~86,400", "Seconds in a day"], ["~2.6 million", "Seconds in a month"], ["~1 billion", "2³⁰, about a GiB"], ["~0.5 ms", "Round trip inside one data centre"]]),
    tf("For capacity planning, you should size for the average load.", false, "Size for peak (often 2–3× average, more for spiky products), plus headroom for a lost machine or zone."),
    order("Put a back-of-the-envelope estimate in order.", ["State the assumptions (users, actions per user)", "Work out average requests per second", "Multiply for peak", "Estimate storage per item × items × retention", "Round and sanity-check against known systems"], "Saying assumptions out loud is half the marks: the interviewer can correct a number without derailing you."),
  ],
  caching: [
    match("Match the caching pattern to how writes work.", [["Cache-aside", "App reads the cache, on a miss loads the database and fills the cache"], ["Write-through", "Every write goes to the cache and the database together"], ["Write-back", "Write to the cache now, flush to the database later"], ["Write-around", "Writes skip the cache; it fills only on reads"]]),
    pick("A celebrity's profile key expires and 50,000 requests miss at once, all hitting the database. The name and the fix?", ["Cache penetration; a Bloom filter", "*Cache stampede (thundering herd)", "Hot partition; more shards", "Cache poisoning; signing"], "Cache stampede (thundering herd); let one request refill while others wait, or refresh early. A stampede is many misses for the same key at the same moment. Request coalescing (a 'single flight' lock) or refreshing before expiry stops it."),
    tf("With cache-aside, the safer order on an update is: write the database, then delete the cache entry.", true, "Deleting (not updating) the entry means the next read loads fresh data. Updating the cache can race with a concurrent read and leave stale data behind."),
    blank("A CDN is a cache that lives close to ___, so static files travel a shorter distance.", ["*users, at edge locations", "the database", "the load balancer, in front of it", "the origin's disk"], "Edge servers in many cities answer from their copy; only misses go back to the origin."),
    odd("Three are cache eviction policies. Which is not?", ["LRU (least recently used)", "LFU (least frequently used)", "TTL expiry", "*Read-your-writes"], "Read-your-writes is a consistency guarantee: after you write, your own reads see it."),
  ],
  databases: [
    pick("A query filters by country and sorts by created_at. Which index helps most?", ["Two separate indexes, one per column", "*An index on (country, created_at)", "An index on created_at only", "A hash index on country"], "A composite index on (country, created_at). The composite index jumps to one country, and the rows are already in date order inside it: no separate sort step."),
    match("Match the store to its sweet spot.", [["Relational (PostgreSQL)", "Joins and transactions across tables"], ["Wide-column (Cassandra)", "Huge write volume, queries known up front"], ["Document (MongoDB)", "Self-contained records with nested fields"], ["Key-value (Redis)", "Fast lookups by key, often in memory"]]),
    tf("An LSM-tree storage engine (used by RocksDB and Cassandra) is usually faster at writes than a B-tree, and pays for it on reads.", true, "LSM-trees append writes and merge files in the background (compaction). Reads may check several files; Bloom filters help skip most of them."),
    blank("Normalisation removes duplicated data; denormalisation copies data on purpose to make ___ cheaper.", ["*reads", "writes", "backups", "schema changes"], "A denormalised read avoids joins, but every copy must be kept in step on writes."),
    odd("Three of these add an index's cost. Which does not?", ["Slower inserts", "More storage", "Slower updates of the indexed column", "*Slower lookups by the indexed column"], "Lookups are what the index speeds up; writes and storage are what you pay."),
  ],
  replication: [
    match("Match the replication setup to its trade-off.", [["Single leader", "Simple; writes limited by one node"], ["Multi-leader", "Writes in many regions; conflicts to resolve"], ["Leaderless (quorums)", "No failover step; reads and writes go to several replicas"], ["Synchronous follower", "No data loss on failover; slower writes"]]),
    pick("With N = 3 replicas, which read and write quorums guarantee a read sees the latest write?", ["W = 1, R = 1", "*W = 2, R = 2", "W = 1, R = 2", "W = 3, R = 0"], "R + W > N makes every read set overlap every write set in at least one replica. 2 + 2 = 4 > 3."),
    tf("Replication lag can make a user's own just-saved comment vanish when the next read goes to a follower.", true, "Read-your-writes fixes it: read from the leader for a short time after a write, or route by the user's last-write timestamp."),
    blank("If an old leader comes back after failover and still accepts writes, there are two leaders: this is called ___.", ["*split brain", "hot standby", "write skew", "fan-out"], "Fencing tokens or terms (epoch numbers) let storage reject the stale leader's writes."),
    order("Leader failover: put the steps in order.", ["Followers stop hearing heartbeats from the leader", "After a timeout, the leader is declared dead", "A new leader is chosen (most up-to-date follower)", "Clients and followers are redirected to it", "The old leader, if it returns, must step down"], "Too short a timeout causes needless failovers under load; too long means more downtime."),
  ],
  partitioning: [
    pick("Why consistent hashing instead of hash(key) % N?", ["It's much faster to compute than a modulo, which matters when there are millions of lookups per second", "*Adding or removing a node moves only about 1/N of the keys, not almost all of them", "It balances the load perfectly among all nodes, without the need for virtual nodes or any extra work", "It sorts the keys"], "With % N, changing N reshuffles nearly every key. On a hash ring, a new node takes keys only from its neighbour; virtual nodes even out the load."),
    match("Match the partitioning choice to its problem.", [["Range partitioning by timestamp", "All new writes hit the newest partition (hot spot)"], ["Hash partitioning", "Range scans must ask every partition"], ["Partition by user id", "One celebrity user can overload a partition"], ["Secondary index by document", "Queries on the indexed field scatter to all partitions"]]),
    tf("Adding a random suffix to a hot key (key#1 … key#10) spreads its writes, at the cost of reading all suffixes back.", true, "Key salting trades read fan-out for write spreading. Use it only for the few keys that are known to be hot."),
    blank("Virtual nodes give each physical machine ___ positions on the hash ring, which smooths the load.", ["*many", "exactly one", "no", "two"], "More positions mean each machine owns many small arcs, so load evens out and a failed node's load spreads across many others."),
    guess("A table holds 10 TB and each shard should stay under 500 GB. Minimum number of shards?", { min: 2, max: 200, answer: 20, tol: 4 }, "10,000 GB ÷ 500 GB = 20, and you'd plan more for growth and rebalancing headroom."),
  ],
  transactions: [
    match("Match the anomaly to what goes wrong.", [["Dirty read", "Reading another transaction's uncommitted write"], ["Non-repeatable read", "Same row read twice gives different values"], ["Phantom", "A re-run query returns new rows"], ["Write skew", "Two transactions each check a rule, then both write, breaking it together"]]),
    pick("Two on-call doctors each check 'at least one other doctor is on call' and both go off call. Which isolation level prevents it?", ["Read committed", "Snapshot isolation", "*Serializable", "Read uncommitted"], "That's write skew: each transaction read a snapshot where the rule held. Only serializable isolation (or an explicit lock on the rows checked) stops it."),
    order("Two-phase commit: put the steps in order.", ["The coordinator asks every participant to prepare", "Each participant makes the change durable and votes yes or no", "If all vote yes, the coordinator records commit", "The coordinator tells everyone to commit (or abort)", "Participants commit and release their locks"], "The weak spot: if the coordinator dies after 'prepare', participants wait with locks held."),
    tf("A saga replaces one distributed transaction with local steps plus compensating actions that undo earlier steps on failure.", true, "Sagas are eventually consistent: other services may briefly see a half-done state, so compensations must be safe to run."),
    blank("An idempotency key lets a client safely ___ a request: the server sees the same key and returns the first result instead of doing the work twice.", ["*retry", "cancel", "encrypt", "batch"], "Essential for payments: a timeout doesn't tell you whether the first attempt succeeded."),
  ],
  messaging: [
    match("Match the delivery guarantee to its meaning.", [["At most once", "May lose messages, never duplicates"], ["At least once", "Never loses, may duplicate"], ["Effectively once", "At least once + idempotent processing"], ["Ordered per key", "Messages with the same key keep their order"]]),
    pick("Kafka keeps order within…", ["the whole topic", "*a single partition", "a consumer group", "a broker"], "Messages with the same key go to the same partition, so per-key order holds. Across partitions there is no order."),
    tf("In a Kafka consumer group, two consumers can read the same partition at the same time.", false, "Each partition is assigned to one consumer in the group. More consumers than partitions means some sit idle."),
    blank("Messages that keep failing are moved to a ___ so they don't block the queue and can be inspected later.", ["*dead-letter queue", "priority queue", "ring buffer", "write-ahead log"], "Set a maximum number of retries, back off between them, then park the message."),
    order("The transactional outbox pattern: put the steps in order.", ["In one database transaction, write the business row and an 'outbox' event row", "Commit the transaction", "A relay process reads new outbox rows", "It publishes them to the message broker", "It marks them as sent"], "This avoids the dual-write problem: a crash can no longer save the row without the event, or the reverse."),
  ],
  "stream-processing": [
    match("Match the window to its shape.", [["Tumbling", "Fixed size, no overlap (every 5 minutes)"], ["Sliding (hopping)", "Fixed size, overlapping (5 min every 1 min)"], ["Session", "Grows while events keep coming; closes after a gap"], ["Global", "One window for all time, with custom triggers"]]),
    pick("Events can arrive late. What lets a stream processor decide a window is complete?", ["The processing-time clock", "*A watermark", "Checkpoints", "Partition count"], "A watermark: an estimate that no events older than time T are still coming. Watermarks trade lateness for completeness. Events later than the watermark go to a side output or update the result."),
    tf("Event time (when it happened) and processing time (when it was seen) can differ by minutes or hours.", true, "Phones offline, retries and backlogs all delay events. Windows by event time give correct counts; processing time is simpler but wrong under delay."),
    blank("Batch processing works on a bounded dataset; stream processing works on an ___ one.", ["*unbounded", "indexed", "encrypted", "sorted"], "Streams never end, so results are emitted continuously, per window."),
  ],
  "rate-limiting-concept": [
    match("Match the algorithm to its behaviour.", [["Token bucket", "Allows bursts up to the bucket size, then a steady rate"], ["Leaky bucket", "Smooths output to a constant rate"], ["Fixed window counter", "Simple; a burst at the window edge can double the rate"], ["Sliding window log", "Exact, but stores a timestamp per request"]]),
    guess("Token bucket: capacity 10, refill 2 tokens per second, empty at t = 0. How many requests can pass at t = 3 s?", { min: 0, max: 20, answer: 6, tol: 0.5 }, "3 seconds × 2 tokens per second = 6 tokens, below the cap of 10."),
    tf("A rate limiter shared by many servers usually keeps its counters in a central store such as Redis, updated atomically.", true, "A Lua script or atomic increment avoids races between 'read the count' and 'write the count'."),
    pick("What should a rejected request receive?", ["200 OK with an error message in the body, so that old clients don't break", "*429 Too Many Requests, ideally with a Retry-After header", "500 Internal Server Error, so that the client tries again right away", "Silence"], "429 tells well-behaved clients to back off; Retry-After tells them how long."),
  ],
  "multi-region": [
    match("Match the conflict strategy to how it works.", [["Last writer wins", "Keep the write with the highest timestamp; others are lost"], ["CRDT", "A data type whose merges always converge (counters, sets)"], ["Application merge", "Keep both versions; the app or user resolves"], ["Single home region per record", "Avoid conflicts by sending a record's writes to one region"]]),
    tf("Last writer wins with wall-clock timestamps can silently drop a write that really happened later.", true, "Clocks drift between machines, so 'later' by timestamp may be earlier in reality. Hybrid logical clocks reduce, but don't remove, the risk."),
    match("Match the disaster recovery term to its meaning.", [["RPO", "How much recent data you can afford to lose"], ["RTO", "How long you can afford to be down"], ["Active-active", "Every region serves traffic"], ["Active-passive", "A standby region takes over on failure"]]),
    guess("Round trip between the US east coast and Europe: about how many milliseconds?", { min: 5, max: 1000, answer: 80, tol: 0.6, log: true }, "About 70–90 ms. That's why synchronous cross-region writes add a noticeable delay to every request."),
  ],
  reliability: [
    pick("A downstream service is failing. What stops your service from piling up timed-out calls to it?", ["More retries", "*A circuit breaker", "A bigger thread pool", "Longer timeouts"], "A circuit breaker: after enough failures, fail fast for a while, then test with a few calls. Closed → open (fail fast) → half-open (try a few) → closed again if they succeed."),
    blank("Retries should use exponential backoff with ___, so thousands of clients don't retry in lockstep.", ["*random jitter", "fixed delays", "no delay", "the same seed"], "Synchronized retries create waves of load that keep a struggling service down."),
    match("Match the term to its meaning.", [["SLI", "What you measure (e.g. % of requests under 300 ms)"], ["SLO", "The target for it (99.9% over 30 days)"], ["SLA", "A contract with a penalty if missed"], ["Error budget", "The failures the SLO still allows"]]),
    guess("99.9% availability allows about how many minutes of downtime in a 30-day month?", { min: 1, max: 1000, answer: 43, tol: 0.3, log: true }, "0.1% of 43,200 minutes ≈ 43 minutes. Each extra nine divides it by ten."),
  ],
  "lld-framework": [
    order("An LLD interview: put the steps in order.", ["Clarify requirements and what's out of scope", "Name the core entities and their relationships", "Define the public API (classes and method signatures)", "Walk through one main flow against the design", "Discuss extensions, concurrency and testing"], "Code only after the entities and API are agreed; reworking a class diagram is cheap, reworking code isn't."),
    tf("In an LLD round, a class per noun in the problem statement is a good final design.", false, "Nouns are a starting list. Merge ones without behaviour, and add the ones that hide change (strategies, policies) even if the problem never names them."),
  ],
  concurrency: [
    bug("A lazy singleton in Java. Which line is the bug?", `
class Config {
  private static Config instance;
  static Config get() {
    if (instance == null) {
      instance = new Config();
    }
    return instance;
  }
}`, 4, "Two threads can both see null and both create an instance. Make get() synchronized, use double-checked locking with a volatile field, or the holder-class idiom."),
    match("Match the problem to its tool.", [["Only one thread may run this block", "Mutex (lock)"], ["At most N threads may use a pool", "Semaphore with N permits"], ["Wait until a condition becomes true", "Condition variable (wait / notify)"], ["Wait for N tasks to finish", "Count-down latch"]]),
    tf("Deadlock needs all four: mutual exclusion, hold and wait, no preemption, and circular wait.", true, "Break any one to prevent it. The usual fix is a global lock order, which removes circular wait."),
    blank("Two threads incrementing a shared counter without a lock can lose updates because count++ is a read, an add and a ___.", ["*write", "lock", "print", "sleep"], "Both read 5, both write 6. Use an atomic increment or a lock."),
    pick("A producer is faster than the consumer. Which structure gives back-pressure automatically?", ["An unbounded list", "*A bounded blocking queue", "A hash map", "A single shared variable"], "When the queue is full, put() blocks the producer until the consumer catches up."),
  ],
  "concurrency-practice": [
    pick("Design a thread-safe rate limiter per user. A sensible lock granularity?", ["One global lock", "*One lock", "No locks; races are fine", "A lock per request"], "One lock (or atomic state) per user bucket. A global lock serialises every user; per-user state keeps unrelated users from waiting on each other."),
    tf("A read-write lock helps when reads vastly outnumber writes.", true, "Many readers can hold it together; a writer gets it alone. With frequent writes it can be slower than a plain mutex."),
    match("Match the bug to its description.", [["Race condition", "The result depends on thread timing"], ["Deadlock", "Threads wait on each other forever"], ["Livelock", "Threads keep reacting to each other, none progresses"], ["Starvation", "A thread never gets the resource"]]),
    blank("Making objects ___ (no state changes after construction) removes most thread-safety worries.", ["*immutable", "static", "abstract", "serialisable"], "Immutable objects can be shared freely; 'changes' create new objects."),
    order("Producer-consumer with a bounded buffer: put the consumer's steps in order.", ["Acquire the lock", "While the buffer is empty, wait on the 'not empty' condition", "Take an item", "Signal 'not full' to wake a producer", "Release the lock"], "Use while, not if: a woken thread must re-check the condition (spurious wake-ups, other consumers)."),
  ],
  "ai-neural-nets": [
    order("One training step of a neural network: put it in order.", ["Forward pass: compute predictions", "Compute the loss against the labels", "Backward pass: compute gradients of the loss", "Optimizer step: update the weights", "Zero the gradients before the next batch"], "In PyTorch, forgetting to zero the gradients adds this batch's gradients to the last one's."),
    match("Match the problem to the usual fix.", [["Vanishing gradients in deep nets", "ReLU activations, residual connections, normalisation"], ["Exploding gradients", "Gradient clipping"], ["Overfitting", "More data, dropout, weight decay, early stopping"], ["Loss stuck from the start", "Check the learning rate and the data pipeline"]]),
    tf("A learning rate that is too high can make the loss go up or bounce around instead of falling.", true, "Each step overshoots the valley. Warm-up and schedules (cosine decay) are standard."),
    blank("Dropout randomly switches off neurons during ___ only, so the network can't lean on any single one.", ["*training", "inference", "evaluation", "export"], "At inference all neurons are used (with scaling), so outputs are deterministic."),
  ],
  "ai-metrics": [
    pick("A fraud model flags 100 transactions; 20 are really fraud. Out of 50 frauds in total, what are precision and recall?", ["Precision 40%, recall 20%", "*Precision 20%, recall 40%", "Both 20%", "Precision 50%, recall 20%"], "Precision = right flags / all flags = 20 / 100. Recall = frauds caught / all frauds = 20 / 50."),
    tf("With 1% positives, a model that always says 'negative' scores 99% accuracy.", true, "That's why accuracy misleads on imbalanced data. Look at precision, recall, F1 or precision-recall AUC."),
    match("Match the situation to the metric to favour.", [["Missing a cancer case is very costly", "Recall"], ["A false alarm wakes someone at 3 a.m.", "Precision"], ["Ranking results, top matters most", "NDCG or MRR"], ["Balanced view of precision and recall", "F1 score"]]),
    guess("Precision 0.5 and recall 1.0. What's F1, to two decimals?", { min: 0, max: 1, answer: 0.67, tol: 0.03 }, "F1 = 2PR / (P + R) = 2 × 0.5 × 1 / 1.5 ≈ 0.67. The harmonic mean is pulled toward the weaker number."),
  ],
  "ai-transformers": [
    order("Inside one self-attention head: put the steps in order.", ["Project each token into a query, a key and a value", "Score each query against every key (dot products)", "Divide by √(key size) and apply softmax", "Take the weighted sum of the values", "Combine heads and project the output"], "Scaling keeps the scores from growing with the key size, which would make softmax too peaked."),
    tf("Plain self-attention's cost grows with the square of the sequence length.", true, "Every token attends to every other: n² scores per layer. That's why long context is expensive and why tricks like FlashAttention matter."),
    match("Match the part to its job.", [["Positional encoding", "Tells the model where each token sits"], ["Causal mask", "Stops a token from seeing later tokens"], ["Feed-forward block", "Transforms each token on its own after attention"], ["Residual connection", "Adds the input back, keeping gradients flowing"]]),
    blank("Multi-head attention lets the model attend to ___ kinds of relationships at once.", ["*several", "exactly one", "only positional", "no"], "Each head has its own projections, so one head may track syntax and another coreference."),
    odd("Three of these are decoder-only language models. Which is encoder-only?", ["GPT-4", "Llama", "Gemini", "*BERT"], "BERT reads the whole sentence in both directions and is used for understanding tasks; decoder-only models generate left to right."),
  ],
  "ai-inference": [
    pick("Why does generating the first token take longer than each later token?", ["The model warms up", "*The prompt is processed in full first", "Network latency", "Sampling is slower at the start"], "The prompt is processed in full first (prefill); later tokens reuse the KV cache and add one token each (decode). Prefill is compute-heavy over the whole prompt; decode is memory-bandwidth-bound, one token at a time."),
    guess("A 7-billion-parameter model in 16-bit weights needs about how many GB just for the weights?", { min: 1, max: 100, answer: 14, tol: 0.3, log: true }, "7 × 10⁹ × 2 bytes = 14 GB. 4-bit quantisation brings it to about 3.5 GB."),
    match("Match the technique to what it improves.", [["KV cache", "Avoids recomputing attention for past tokens"], ["Continuous batching", "Keeps the GPU busy by adding requests mid-flight"], ["Quantisation", "Less memory per weight, faster loads"], ["Speculative decoding", "A small model drafts tokens, the big one verifies several at once"]]),
    tf("The KV cache grows with sequence length, so long contexts can run out of GPU memory even when the weights fit.", true, "Its size ≈ 2 × layers × heads × head size × tokens × bytes. Paged attention (vLLM) manages it in blocks."),
  ],
  "ai-vector-search": [
    match("Match the index to how it searches.", [["Flat (brute force)", "Compares against every vector: exact, slow at scale"], ["HNSW", "Walks a layered graph of near neighbours"], ["IVF", "Searches only the closest clusters"], ["Product quantisation", "Compresses vectors into short codes"]]),
    tf("Approximate nearest neighbour search trades a little recall for a large speed-up.", true, "You tune it (e.g. HNSW's ef, IVF's nprobe) to hit a recall target such as 95% at your latency budget."),
    blank("For normalised embeddings, ranking by cosine similarity gives the same order as ranking by ___.", ["*dot product", "Manhattan distance", "string length", "random order"], "When every vector has length 1, cosine similarity equals the dot product."),
    pick("Filters like 'only documents from this tenant' plus vector search. A common pitfall?", ["Filters are applied before the search at no cost, so there's no pitfall as long as each document has a tenant ID", "*Filtering after the top-k search can leave too few results; filter during the search or over-fetch", "Filters make each of the scores higher, so that documents of other tenants seem to be less relevant than they are", "Vectors can't be filtered"], "Post-filtering 10 results down to 2 starves the answer. Pre-filtering or filtered HNSW avoids it."),
  ],
  "ai-rag": [
    order("A RAG request: put the steps in order.", ["Rewrite or embed the user's question", "Retrieve candidate chunks (vector and keyword search)", "Rerank the candidates", "Put the best chunks in the prompt with instructions to cite them", "Generate the answer and check its citations"], "Most RAG failures are retrieval failures: measure retrieval (recall@k) before blaming the model."),
    match("Match the failure to its fix.", [["Right document, wrong chunk boundary", "Better chunking, overlap, or bigger parent chunks"], ["Exact product codes are missed", "Add keyword (BM25) search: hybrid retrieval"], ["Too many loosely related chunks", "A reranker and a smaller top-k"], ["The model ignores the context", "Instruct to answer only from sources; ask for citations"]]),
    tf("Putting more retrieved chunks into the prompt always improves answers.", false, "Irrelevant chunks distract the model and cost tokens; facts in the middle of a long context are used less ('lost in the middle')."),
    blank("A ___ re-scores each (question, chunk) pair together, which is slower than embeddings but more accurate.", ["*cross-encoder reranker", "tokenizer", "vector index with more probes", "load balancer"], "Embeddings compare two separate vectors; a cross-encoder reads both texts at once."),
  ],
};
