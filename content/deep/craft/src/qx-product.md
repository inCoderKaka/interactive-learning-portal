=== stripe-questions
blurb: What Stripe asks, and recent experiences: the bug bash (about 200 lines with several planted bugs), the integration round against real API docs, practical coding, and payment-shaped system design (webhook delivery, idempotent payments, rate limiting, recurring billing, running balances).
signals: You have a Stripe interview | You've never done a bug-bash round | You need payment-flavoured design practice
prereq: stripe-guide

--- lesson
:::words
- **Bug bash**: a round where you get unfamiliar code with several planted bugs and must find and fix them.
- **Integration round**: building a small feature against an API using its documentation, as you would at work.
- **Idempotency**: doing the same request twice has the same effect as once (no double charge).
- **Webhook**: an HTTP call a service makes to *your* server when something happens (a payment succeeded).
:::

## The problem in plain words

Stripe tests whether you can do the actual job: read and fix real code, build against an API from docs, and design reliable money-moving systems. LeetCode tags are almost empty for Stripe, and that's expected; its rounds aren't LeetCode-shaped.

:::eli5
A plumbing company's test: fix this leaking house (bug bash), connect this new sink using the manual (integration), then plan the pipes for a hotel (design).
:::

## Questions

| Round | Reported | Practise here |
|---|---|---|
| Bug bash (~1 h) | About 200 lines with 5–7 planted bugs; one candidate's bug was a missing "is this path a directory?" check | [Facing each round](/learn/coding-round) |
| Integration | A repo in your language plus API docs (sometimes Stripe's own); Googling allowed; retries and idempotency matter | [Resilient client](/design/d-lld-resilient-client) |
| System design | Webhook delivery with retries, dedup and failure logging; detect and enforce API rate limits; idempotent payment processing; a recurring-payments scheduler; running balance per vendor with invoice notifications | [Webhooks](/design/d-webhooks), [payments](/design/d-payment), [rate limiter](/design/d-rate-limiter), [subscriptions](/design/d-subscriptions), [wallet and ledger](/design/d-wallet-ledger) |

## Recent experiences

| When | What happened | Source |
|---|---|---|
| 2025–26 | Bug bash: one hour, find the bugs in given code; integration round allows Googling | [IGotAnOffer](https://igotanoffer.com/en/advice/stripe-software-engineer-interview) |
| 2025–26 | Webhook delivery and rate-limiting design questions collected from candidates | [interviewing.io](https://interviewing.io/stripe-interview-questions) |
| 2026 | An 8-round experience including recurring payments and running balances | [LinkJob](https://www.linkjob.ai/interview-questions/stripe-interview-questions/) |

Evidence is mostly prep sites and guides; Stripe asks candidates not to share specifics. New-grad loops are reported to skip full system design.

--- revise
? What is Stripe's bug bash? :: About an hour on ~200 lines of unfamiliar code with 5–7 planted bugs.
? What does the integration round allow that others don't? :: Googling and reading API docs, like real work.
? Three Stripe design questions? :: Webhook delivery, idempotent payments, rate limiting.
? Why are Stripe's LeetCode tags nearly empty? :: Its rounds are practical, not LeetCode-shaped.

--- notes
## Rounds
Bug bash (~1 h, ~200 lines, 5–7 bugs).
Integration: repo + API docs, Googling OK, retries/idempotency.
Practical coding; system design (not for new grads).
## Design
Webhooks: retries, dedup, failure logging.
Rate limiting; idempotent payments.
Recurring payments scheduler.
Running balance per vendor + invoices.
## Do
Debug unfamiliar code daily for a week.
Build against a public API with retries + idempotency keys.
## Remember
Idempotency: the same request twice has the same effect as once (no double charge).
Webhook: an HTTP call a service makes to your server when something happens.
LeetCode tags are nearly empty: the rounds are practical, not LeetCode-shaped.

--- doubts
Q: How do I practise a bug bash?
A: Take small open-source projects, introduce bugs (or ask a friend to), and practise reading tests and code to find them, narrating your hypotheses.

Q: What makes payment design "Stripe-level"?
A: Idempotency keys on every write, a double-entry ledger, exactly-once effects via dedup, reconciliation with banks, and clear failure states.

--- exercises
[design] Outline webhook delivery in five minutes.
A: Events go to a durable queue; delivery workers POST to the merchant's URL with a signature; on failure, retry with exponential backoff and jitter for up to ~3 days; record every attempt; merchants dedupe by event id; a dashboard shows failures and allows manual retry; slow endpoints don't block others (per-endpoint queues or concurrency limits).

--- pitfalls
- Only practising LeetCode for Stripe
- Forgetting idempotency in any payment design
- Not reading the docs carefully in the integration round

--- quiz
Q: What does Stripe's integration round let you do?
- Nothing but whiteboard
- *Use API docs and Google, as at work
- Skip coding
- Bring a teammate
W: It tests real-work skills.

Q: Which design is most Stripe-shaped?
- A photo filter app
- *Webhook delivery with retries and deduplication
- A chess engine
- A compiler
W: Reliable delivery of payment events.

--- sources
- article :: Stripe software engineer interview :: IGotAnOffer :: https://igotanoffer.com/en/advice/stripe-software-engineer-interview
- article :: Stripe interview process and questions :: interviewing.io :: https://interviewing.io/stripe-interview-questions
- article :: How Stripe's bug bash and API rounds decide the offer :: techinterview.org :: https://www.techinterview.org/post/3233476020/stripe-bug-bash-api-design-interview/

=== databricks-questions
blurb: What Databricks asks, and what's known about recent loops: hard coding, a systems-programming round (multithreading, caching), and infrastructure design (distributed file system, durable key-value store, sliding-window rate limiter, order writes plus queue publishing, metrics ingestion).
signals: You have a Databricks interview | You were told about a "system programming" round | You need infrastructure design practice
prereq: databricks-guide

--- lesson
:::words
- **Systems programming round**: coding with threads, locks and caches, often in pseudocode, single- and multi-threaded.
- **Write-ahead log (WAL)**: writing each change to an append-only log before applying it, so a crash can be recovered.
- **Transactional outbox**: writing a business change and an "event to publish" in the same database transaction, then publishing events from that table.
:::

## The problem in plain words

Databricks builds data infrastructure, and its design questions are infrastructure questions. Expect to reason about durability, concurrency and distributed storage more than about social feeds.

:::eli5
A company that builds warehouses asks you how to stop boxes getting lost when the lights go out, not how to decorate the shop.
:::

## Questions

| Round | Reported (prep-site aggregates) | Practise here |
|---|---|---|
| Coding | Hard LeetCode-style problems | Coding tab below |
| Systems programming | Multithreading, synchronisation, caching; producer–consumer with a thread pool | [Task scheduler and thread pool](/design/d-lld-task-scheduler-lld) |
| System design | Distributed file system; durable single-node key-value store that survives crashes; distributed sliding-window rate limiter; bookstore orders written to a database and published to a queue; metrics ingestion | [Distributed file system](/design/d-dfs), [durable KV store](/design/d-embedded-kv), [rate limiter](/design/d-rate-limiter), [order management](/design/d-order-management), [metrics](/design/d-metrics) |

## Recent experiences

Public first-hand reports with specific questions are few; the list above comes from prep-site aggregates of candidate reports (Aced, PracHub). Aced notes system design is given mainly at L4 and above, in CoderPad's drawing tool.

--- revise
? What is Databricks' systems programming round? :: Coding with threads, locks and caches, often in pseudocode.
? Four Databricks design prompts? :: Distributed file system, durable KV store, sliding-window rate limiter, orders + queue publishing.
? How do you publish an event and write an order without losing either? :: The transactional outbox.
? How does a durable KV store survive crashes? :: A write-ahead log plus periodic snapshots or SSTables.

--- notes
## Coding
Hard LC-style.
## Systems programming
Threads, sync, caching; producer–consumer thread pool.
## Design
DFS; durable single-node KV (WAL); sliding-window rate limiter.
Bookstore: DB write + SQS publish → outbox.
Metrics ingestion + aggregation.
## Notes
SD mainly L4+; CoderPad Draw.
## Do
WAL + LSM basics; outbox pattern; thread-pool code.
## Remember
WAL: write each change to an append-only log before applying it, so a crash can be recovered.
Durable KV: WAL plus periodic snapshots or SSTables.
Transactional outbox: business change + "event to publish" in one DB transaction; publish from that table.
Systems programming round: threads, locks and caches, often in pseudocode, single- and multi-threaded.
Hard LeetCode-style coding; system design mainly from L4 up.

--- doubts
Q: Why not write to the database and then publish to the queue?
A: The process can crash between the two, losing the event, or publish before the database commit fails. The outbox puts both in one transaction; a relay publishes from the outbox table.

Q: How much Spark do I need?
A: For general SWE roles, little; know distributed data processing ideas. For data-platform teams, more.

--- exercises
[design] Sketch a crash-safe single-node KV store.
A: Every put appends (key, value) to a WAL and fsyncs (or group-commits); updates go to an in-memory sorted table; when full, flush it to an immutable sorted file (SSTable) and start a new WAL; reads check memory then files newest-first (with bloom filters); background compaction merges files; on restart, replay the WAL.

--- pitfalls
- Social-media designs for an infrastructure company
- Ignoring fsync and crash points

--- quiz
Q: Which pattern reliably writes an order and publishes its event?
- Two-phase commit across DB and queue
- *Transactional outbox
- Publish first, then write
- Write and hope
W: One transaction, then a relay.

Q: A durable KV store survives a crash mainly because of…
- A cache
- *A write-ahead log replayed on restart
- More RAM
- Load balancing
W: Log first, apply second.

--- sources
- article :: Databricks system design interview :: Aced :: https://www.aced.io/blog/databricks-system-design-interview
- article :: Databricks system design questions :: PracHub :: https://prachub.com/companies/databricks/categories/system-design

=== airbnb-questions
blurb: What Airbnb asks, and recent experiences: practical coding (query-string parser, Excel sum formula, key-value store with expiry, accounts merge, job scheduling), system design (reservations, waitlists, chat, job scheduler, notifications, customer support), core-values interviews and ML search ranking.
signals: You have an Airbnb interview | You need Airbnb's system design questions | You have a core-values round
prereq: airbnb-guide

--- lesson
:::words
- **Core values interview**: Airbnb's behavioural rounds, scored against its values by people outside the team.
- **Double booking**: two guests holding the same home for the same nights, the classic reservation bug.
:::

## The problem in plain words

Airbnb's coding is practical (parsers, formulas, stores) and its design questions are about its own product: reservations, waitlists, messaging hosts and guests, support. Core-values rounds can decide the outcome.

:::eli5
A hotel group asks you to fix their booking form and plan how no room gets sold twice.
:::

## Questions

| Round | Reported (Hello Interview, G8 and G9) | Practise here |
|---|---|---|
| Coding | URL query-string parser; Design Excel sum formula; payment management; accounts merge; key-value store with expiration; maximum candies from boxes; job scheduling profit | [Query string parser](/problem/c-query-string-parser), [Excel sum formula](/problem/p-631), [KV with TTL](/problem/c-kv-ttl) |
| System design | Reservation system; booking waitlist; chat; job scheduler; notifications; customer support platform | [Stay booking](/design/d-stay-booking), [waitlist](/design/d-waitlist), [support platform](/design/d-support-platform), [chat](/design/d-chat) |
| ML | Search ranking | [Search ranking](/design/d-ml-search-ranking) |
| Core values | Values interviews with non-team interviewers | [Behavioural](/learn/behavioral) |

## Recent experiences

Hello Interview's G8 and G9 lists (built from candidate reports) are the most specific recent source; first-hand dated posts with question names are few. Mock it as: two practical coding rounds, one design on reservations, two values rounds.

--- revise
? Three Airbnb coding questions? :: URL query-string parser, Excel sum formula, KV store with expiration.
? Three Airbnb design questions? :: Reservation system, booking waitlist, customer support platform.
? What Airbnb round is scored by people outside the team? :: The core values interview.
? The classic reservation bug to prevent? :: Double booking the same nights.

--- notes
## Coding
Query string parser; Excel sum formula (LC 631); payment mgmt.
Accounts merge (721); KV + TTL; candies from boxes (1298); job scheduling (1235).
## Design
Reservations; waitlist; chat; job scheduler; notifications; support platform.
## ML
Search ranking.
## Values
Core values rounds; outside interviewers.
## Do
Parsers + small stores in code; reservation consistency; values stories.
## Remember
Core values interview: scored against Airbnb's values by people outside the team.
Double booking (two guests, same nights) is the classic reservation bug to prevent.
KV store with expiration (TTL) has been asked as a coding question.
Design Excel sum formula (LC 631): cells referencing ranges, recomputed on change.
Search ranking for ML candidates.
Waitlist design: who gets the slot when a booking is cancelled, and how they're told.

--- doubts
Q: How do I prevent double booking?
A: Make a (home, night) the unit: a unique constraint or conditional insert per night in one transaction, or a short hold with expiry while payment completes; never check-then-write without a lock or constraint.

Q: How important is the core values round?
A: Very; candidates report it can decide the outcome. Prepare stories on hospitality, ownership and belonging.

--- exercises
[design] Design the booking waitlist in five minutes.
A: Guests join a waitlist per (home, date range) with a timestamp; when a booking cancels, find waitlisted requests overlapping the freed nights, offer to the first in order with a short hold (e.g. 1 hour), move on if it expires; notify via the notification service; store the queue in a database with an index on home and date.

--- pitfalls
- Treating Airbnb coding as pure LeetCode
- Check-then-write reservations
- Thin values stories

--- quiz
Q: Which is an Airbnb-reported coding question?
- *URL query-string parser
- N-Queens only
- Compiler design
- Matrix exponentiation
W: Practical parsing problems.

Q: The surest way to stop double bookings is…
- A cache
- *A per-night unique constraint or conditional write in one transaction
- A cron job
- Asking users nicely
W: Make the database enforce it.

--- sources
- article :: Airbnb G8 interview guide :: Hello Interview :: https://www.hellointerview.com/guides/airbnb/g8
- article :: Airbnb G9 interview guide :: Hello Interview :: https://www.hellointerview.com/guides/airbnb/g9

=== coinbase-questions
blurb: What Coinbase asks, and recent experiences: Coinbase's own description (a design round on a real-world service, such as a Twitter feed), a Staff report of a low-latency financial system, an SDE II prompt to show millions of records in a UI, and wallet, exchange and brokerage prompts from prep sites.
signals: You have a Coinbase interview | You don't know crypto and worry about it | You need finance-flavoured design
prereq: coinbase-guide

--- lesson
:::words
- **Custody**: holding customers' crypto keys safely.
- **Hot / cold wallet**: keys online for quick withdrawals vs keys offline for safety.
- **Cursor pagination**: paging through results with a pointer to the last item seen, instead of page numbers.
:::

## The problem in plain words

Coinbase says its design round asks for the architecture of a real-world service and gives a Twitter feed as an example. Candidates say you don't need crypto knowledge: domain details can be abstracted away. Finance flavour (low latency, ledgers, wallets) shows up in prompts anyway.

:::eli5
A bank's IT test that asks you to design a busy noticeboard; the bank part is just the setting.
:::

## Questions

| Round | Reported | Practise here |
|---|---|---|
| System design (official example) | Design a Twitter feed | [News feed](/design/d-news-feed) |
| System design (candidates) | A low-latency, large-scale financial system (Staff, Oct 2025); fetch millions of database records and show them in a UI (SDE II) | [Order gateway](/design/d-order-gateway), [browsing millions of records](/design/d-big-table-viewer) |
| Prep-site prompts | Crypto wallet; Robinhood-like trading platform; stock exchange | [Wallet and ledger](/design/d-wallet-ledger), [brokerage](/design/d-brokerage), [exchange](/design/d-stock-exchange) |

## Recent experiences

| When | Level | What happened | Source |
|---|---|---|---|
| Oct 2025 | Staff SWE | A low-latency, large-scale financial system; "you don't need to know anything about crypto" | [Glassdoor](https://www.glassdoor.co.in/Interview/Coinbase-Interview-E779622-RVW95945035.htm) |
| — | SDE II | Fetch millions of records from a database and show them on a UI | [Glassdoor](https://www.glassdoor.com/Interview/Coinbase-Interview-E779622-RVW95021417.htm) |

--- revise
? Coinbase's own example design question? :: Design a Twitter feed.
? Do you need crypto knowledge for Coinbase design? :: No; domain details can be abstracted.
? A Staff design reported in Oct 2025? :: A low-latency, large-scale financial system.
? An SDE II prompt reported? :: Show millions of database records in a UI.

--- notes
## Official
Design a real-world service (e.g. Twitter feed).
## Candidates
Staff Oct 2025: low-latency financial system, crypto abstracted.
SDE II: millions of records → UI (pagination, streaming, export).
## Prep sites
Crypto wallet; Robinhood-like platform; stock exchange.
## Do
Ledger + idempotency; cursor pagination; one exchange design.
## Remember
Custody = holding customers' crypto keys safely.
Hot wallet keys online (fast withdrawals); cold wallet keys offline (safety).
Cursor pagination: page with a pointer to the last item seen, not page numbers.
Millions of records in a UI: paginate, stream, or export, never load all.
Staff (Oct 2025): "you don't need to know anything about crypto".
Ledger + idempotency underpin every money flow.
Prep-site prompts: crypto wallet, Robinhood-like platform, stock exchange.

--- doubts
Q: How do I show millions of records in a UI?
A: Never load them all: server-side filtering and sorting with indexes, cursor pagination, a virtualised list in the browser, and an async export job for "download all".

Q: Should I study blockchains?
A: Not for general SWE loops. Know ledgers, idempotency and key security at a high level.

--- exercises
[design] Outline a crypto wallet service in five minutes.
A: Per-user balances in a double-entry ledger; deposits detected by watching chains and credited after enough confirmations; withdrawals queued, risk-checked and signed by a key service (most funds in cold storage, a small hot wallet); idempotency keys on every API call; reconciliation of ledger vs on-chain balances.

--- pitfalls
- Panicking about crypto details
- Loading everything into the UI

--- quiz
Q: What example does Coinbase give for its design round?
- *A Twitter feed
- A blockchain
- A compiler
- A game engine
W: A real-world service.

Q: Best way to page through millions of records?
- Offset pagination from page 1 every time
- *Cursor pagination with server-side filters and indexes
- Load all in memory
- Email a CSV for each page
W: Stable and fast at depth.

--- sources
- article :: How Coinbase interviews for engineering roles :: Coinbase :: https://www.coinbase.com/blog/how-coinbase-interviews-for-engineering-roles
- article :: Coinbase Staff interview review :: Glassdoor :: https://www.glassdoor.co.in/Interview/Coinbase-Interview-E779622-RVW95945035.htm
- article :: Coinbase software engineer interview guide :: Exponent :: https://www.tryexponent.com/guides/coinbase-software-engineer-interview

=== snowflake-questions
blurb: What Snowflake asks, and recent experiences: coding-heavy loops (two problems per 60-minute round, graphs and trees, hard intern OAs), trade-off follow-ups, a concurrency data-structure question, system design onsite, and a short online AI interview reported in 2026.
signals: You have a Snowflake interview | You were told rounds have two coding questions | You're a Snowflake intern candidate
prereq: snowflake-guide

--- lesson
:::words
- **Trade-off follow-up**: after you solve it, "why this and not that?" and "what if memory were tight?"
:::

## The problem in plain words

Snowflake reports describe coding-heavy loops: two problems in 60 minutes, expected to be written, tested and explained fully, with follow-ups on alternatives. Graphs and trees come up often.

:::eli5
A maths olympiad round: two problems, full working shown, and the examiner asks why you didn't use the other method.
:::

## Questions

| Round | Reported (Glassdoor) | Practise here |
|---|---|---|
| Coding | Two problems per 60 minutes; graph mediums; tree questions; hard DP/backtracking in an intern OA | Coding tab below; [graphs](/learn/bfs), [trees](/learn/tree-dfs-returns) |
| Concurrency | "A good data structure for concurrency" (intern) | [Concurrency](/learn/concurrency) |
| Onsite | Coding, system design, behavioural | [Distributed KV store](/design/d-kv-store) |

## Recent experiences

| When | Place | What happened | Source |
|---|---|---|---|
| 2025–26 | Menlo Park | Two CoderPad coding rounds, then onsite: coding, system design, behavioural | [Glassdoor](https://www.glassdoor.com/Interview/Snowflake-Interview-E928471-RVW98877839.htm) |
| 2025 | India | Two coding questions per 60-minute round; write, test, explain | [Glassdoor](https://www.glassdoor.co.in/Interview/Snowflake-Interview-E928471-RVW100153466.htm) |
| Jun 2026 | Menlo Park | An online AI interview of about 25 minutes | [Glassdoor](https://www.glassdoor.co.uk/Interview/Snowflake-Interview-E928471-RVW104833855.htm) |

--- revise
? How many coding problems per Snowflake round? :: Two in about 60 minutes.
? Which topics recur in Snowflake coding? :: Graphs and trees.
? What follow-ups do Snowflake interviewers press? :: Alternatives and trade-offs: the "why".
? A 2026 format change reported at Snowflake? :: A short online AI interview (~25 minutes).

--- notes
## Coding
2 problems / 60 min; write, test, explain.
Graph mediums (Berlin); trees (Bellevue).
Intern OA: 3 hard DP/backtracking.
## Follow-ups
Alternatives, trade-offs, "why".
## Other
Concurrency DS question (intern).
Onsite: coding + SD + behavioural.
Jun 2026: ~25-min online AI interview.
## Do
Pairs of problems timed; test your code aloud.
## Remember
Trade-off follow-up: "why this and not that?", "what if memory were tight?".
Topics recur: graphs and trees.
Onsite: coding, system design, behavioural (after two CoderPad coding rounds).
Intern questions included "a good data structure for concurrency".

--- doubts
Q: What is the online AI interview?
A: A 2026 report describes an automated online interview of about 25 minutes. Details are thin; ask the recruiter what it covers.

Q: How should I test code in the round?
A: Walk through one normal case and two edge cases by hand, and say the expected output before tracing.

--- exercises
[plan] Practise Snowflake-style rounds for a week.
A: Daily: two graph or tree problems in 60 minutes, with hand-tests and a spoken comparison with one alternative approach.

--- pitfalls
- Solving without testing
- No answer to "why not the other approach?"

--- quiz
Q: A typical Snowflake coding round has…
- One easy problem
- *Two problems in about 60 minutes
- A take-home
- No coding
W: Write, test and explain both.

Q: Which topics recur in Snowflake coding reports?
- *Graphs and trees
- CSS
- SQL syntax only
- Regex
W: Practise traversals.

--- sources
- article :: Snowflake interview review (Menlo Park) :: Glassdoor :: https://www.glassdoor.com/Interview/Snowflake-Interview-E928471-RVW98877839.htm
- article :: Snowflake interview review (India) :: Glassdoor :: https://www.glassdoor.co.in/Interview/Snowflake-Interview-E928471-RVW100153466.htm

=== rubrik-questions
blurb: What Rubrik asks, and recent experiences: system design on degrees of connection between users and a distributed checkout, LLD of a paging memory unit with concurrency, a thread-safe parking lot, readers–writers system coding, and the LeetCode company-tag list.
signals: You have a Rubrik interview | You were told to expect concurrency | You're an L4 or G5 candidate
prereq: rubrik-guide

--- lesson
:::words
- **Degrees of connection**: how many hops apart two people are in a social graph (1st, 2nd, 3rd).
- **Page fault**: the CPU asks for memory that isn't loaded, so it's fetched from slower storage.
- **Readers–writers problem**: many readers can share data at once, but a writer needs it alone.
:::

## The problem in plain words

Rubrik builds data-security and backup systems, and its interviews lean on concurrency and systems thinking even in LLD.

:::eli5
A bank vault company asks how two guards can check the same ledger without one erasing what the other writes.
:::

## Questions

| Round | Reported | Practise here |
|---|---|---|
| System design | LinkedIn-style connections: how many degrees apart are two users (L4, 2025); a distributed checkout (SDE-2) | [Social graph](/design/d-social-graph), [order management](/design/d-order-management) |
| LLD | A logical memory unit: the CPU requests pages, misses fall back to physical memory, with concurrency (G5); a thread-safe parking lot | [Virtual memory](/design/d-lld-virtual-memory), [parking lot](/design/d-lld-parking-lot) |
| System coding | Many readers and writers on a shared resource | [KV store with transactions](/design/d-lld-kv-transactions), [concurrency practice](/learn/concurrency-practice) |

## Recent experiences

| When | Level | What happened | Outcome | Source |
|---|---|---|---|---|
| 2025 | SWE (2.5 years) | Loop write-up | Rejected | [LeetCode](https://leetcode.com/discuss/post/6608208/) |
| 2025 | L4 | System design: degrees of connection between two users | Reported | [LeetCode](https://leetcode.com/discuss/post/6730864/) |
| 2025 | G5 | LLD: a paging memory unit with concurrency | Reported | [LeetCode](https://leetcode.com/discuss/interview-experience/6794886) |
| 2025–26 | Senior SDE | Onsite with system coding challenges (readers–writers) | Reported | [1point3acres](https://www.1point3acres.com/interview/thread/1097042) |

--- revise
? A Rubrik L4 system design question? :: Degrees of connection between two users (LinkedIn connections).
? A Rubrik G5 LLD question? :: A paging memory unit with concurrency.
? A Rubrik system-coding question? :: Readers and writers on a shared resource.
? What theme runs through Rubrik interviews? :: Concurrency and systems thinking.

--- notes
## Design
Degrees of connection (L4 2025): bidirectional BFS, precomputed 1st/2nd degree.
Distributed checkout (SDE-2).
## LLD
Paging memory unit + concurrency (G5).
Thread-safe parking lot.
## System coding
Readers–writers.
## Do
RW locks; LRU page replacement; bidirectional BFS.
## Remember
Degrees of connection = hops apart in a social graph (1st, 2nd, 3rd).
Page fault: requested memory isn't loaded, so it's fetched from slower storage.
Readers–writers: many readers share at once; a writer needs it alone.
Theme across rounds: concurrency and systems thinking.
Thread-safe parking lot: an LLD classic with locks added.
Distributed checkout (SDE-2): consistency across inventory, payment, order.

--- doubts
Q: How do you find degrees of connection fast?
A: Bidirectional BFS from both users meets in the middle, exploring far fewer nodes; cap at 3 degrees; for hot users, precompute and cache their 1st- and 2nd-degree sets.

Q: Readers–writers: which variant?
A: Ask whether writers may starve. A fair read–write lock (or writer preference) avoids starvation.

--- exercises
[design] Sketch the paging memory unit.
A: `MemoryUnit.read(page)`: look up a page table (map page → frame); on a miss, load from backing storage into a free frame or evict one (LRU via a linked hash map); per-page locks or a striped lock so concurrent readers of different pages don't block; a condition variable so threads waiting for the same page load wait for one fetch.

--- pitfalls
- Single-threaded LLD at a concurrency-heavy company
- Plain BFS over a billion-edge graph

--- quiz
Q: Fastest exact way to find degrees of connection between two users?
- DFS from one user
- *Bidirectional BFS from both, meeting in the middle
- Sort all users
- Random walks
W: Explores far fewer nodes.

Q: A Rubrik G5 LLD question asked about…
- A chess game
- *A paging memory unit with concurrency
- A to-do list
- A calculator
W: Systems-flavoured LLD.

--- sources
- article :: Rubrik L4 interview 2025 :: LeetCode Discuss :: https://leetcode.com/discuss/post/6730864/
- article :: Rubrik G5 interview :: LeetCode Discuss :: https://leetcode.com/discuss/interview-experience/6794886
- article :: Rubrik senior SDE onsite :: 1point3acres :: https://www.1point3acres.com/interview/thread/1097042

=== rippling-questions
blurb: Rippling, Glean, Google DeepMind (Bangalore), Postman and DoorDash: what Rippling asks (roll-up aggregation of events, metrics monitoring, log aggregation, GROUP BY-style LLD), what little is public for the others, and their LeetCode company-tag lists.
signals: You have a Rippling interview | You're looking at Glean, DeepMind Bangalore, Postman or DoorDash
prereq: rippling-guide

--- lesson
:::words
- **Roll-up**: summarising detailed events into coarser totals (per minute → per hour → per day).
- **Enrichment**: adding information to an event as it flows (a user's team, a country from an IP).
:::

## The problem in plain words

Rippling's reports point to data-shaped design: aggregation, monitoring and logs. The other companies on this page have thin public records; use their coding tags and general preparation.

:::eli5
An accounting company asks how you'd total up thousands of receipts every minute, every hour and every day.
:::

## Questions

| Company | Reported | Practise here |
|---|---|---|
| Rippling | HLD: roll-up aggregation for events; metrics monitoring for an internal dashboard; log aggregation with enrichment. LLD screen: GROUP BY-style operations | [Ad-click aggregation](/design/d-ad-click), [metrics](/design/d-metrics), [log aggregation](/design/d-log-aggregation) |
| Glean | Search and retrieval (its product); coding tags below | [Enterprise RAG](/design/d-ai-docs-assistant) |
| Google DeepMind (Bangalore) | Research-engineer depth; coding tags below | [ML rounds](/learn/ml-rounds) |
| Postman, DoorDash | Coding tags below | — |

## Recent experiences

| When | Company | What happened | Source |
|---|---|---|---|
| 2025 | Rippling | HLD roll-up aggregation; LLD screen on GROUP BY operations | [Roundz](https://roundz.substack.com/p/interview-experience-154-rippling-sde) |
| 2026 | Rippling, SDE 2 (L6) | Loop write-up | [LeetCode](https://leetcode.com/discuss/post/8367124/rippling-sde-2-l6-2026-by-anonymous_user-sks8/) |
| 2025–26 | Rippling | On-site system design: metrics monitoring and log aggregation | [1point3acres](https://www.1point3acres.com/interview/thread/1158885) |
| 2025 | Rippling and others | One candidate's rejections at several companies, including Rippling | [LeetCode](https://leetcode.com/discuss/post/7423270/kotakatlassianripplingmotivepaypay-japan-9vmh/) |

--- revise
? Three Rippling system design questions? :: Roll-up aggregation of events, metrics monitoring, log aggregation with enrichment.
? A Rippling LLD screen topic? :: GROUP BY-style operations.
? What is a roll-up? :: Summarising events into coarser time buckets.
? What should you rely on for Glean or Postman? :: Coding tags, the recruiter and general preparation.

--- notes
## Rippling
HLD: roll-up aggregation; metrics monitoring; log aggregation + enrichment.
LLD screen: GROUP BY ops.
Selective Bengaluru loop (OA, LC medium–hard, OOP, DSA, HM).
## Others
Glean: search/retrieval; DeepMind BLR: research engineering.
Postman, DoorDash: coding tags.
## Do
Stream aggregation with windows; implement group-by in code.
## Remember
Roll-up: detailed events summarised into coarser totals (per minute → hour → day).
Enrichment: adding information as events flow (a user's team, a country from an IP).
Bengaluru loop is selective: OA, LC medium–hard, OOP, DSA, HM.
Glean's product is search and retrieval: expect that flavour.
DeepMind Bangalore: research-engineering depth.
Postman, DoorDash: rely on coding tags and the recruiter.

--- doubts
Q: How do I implement GROUP BY in an LLD round?
A: Take rows as maps, group into a hash map from the key tuple to accumulators (count, sum, min, max), then project; make aggregators a strategy interface so new ones plug in.

Q: How is roll-up aggregation different from a metrics system?
A: The same family: stream events into fine buckets, then roll fine buckets into coarser ones and expire old fine data.

--- exercises
[design] Outline event roll-ups.
A: Events stream into a log; a stream processor aggregates per key per minute (tumbling windows, late events within a grace period); minute rows go to a time-series store; a job rolls minutes into hours and days and deletes old minutes; dashboards query the coarsest level that answers the question.

--- pitfalls
- Recomputing totals from raw events on every query
- No plan for late events

--- quiz
Q: Which design was reported in a Rippling HLD round?
- *A roll-up aggregation system for events
- A chess engine
- A ride-hailing app
- A compiler
W: Data-shaped design.

Q: GROUP BY in code is best done with…
- Nested loops over all pairs
- *A hash map from the group key to accumulators
- Sorting strings
- Recursion only
W: One pass, then project.

--- sources
- article :: Rippling SDE interview :: Roundz :: https://roundz.substack.com/p/interview-experience-154-rippling-sde
- article :: Rippling SDE 2 (L6) 2026 :: LeetCode Discuss :: https://leetcode.com/discuss/post/8367124/rippling-sde-2-l6-2026-by-anonymous_user-sks8/
- article :: Rippling on-site system design :: 1point3acres :: https://www.1point3acres.com/interview/thread/1158885

=== openai-questions
blurb: What OpenAI asks: practical coding (serialise a key-value store, credit tracking with expiring grants, a follow graph with snapshots and recommendations, an in-memory SQL-like database) and system design (payments, online chess, GitHub Actions, Slack, ChatGPT), with the evidence limits stated.
signals: You have an OpenAI interview | You need OpenAI's coding questions | You're preparing ChatGPT-style design
prereq: openai-guide

--- lesson
:::words
- **Progressive coding question**: one problem with several parts, each adding a requirement; you're scored on how far and how cleanly you get.
- **CI/CD**: continuous integration and delivery: building and testing every change automatically, then shipping it.
:::

## The problem in plain words

OpenAI's coding rounds are practical, multi-part problems that look like real infrastructure tasks: storing balances, snapshots, a mini database. Design questions mix classics with OpenAI's own products.

:::eli5
A workshop test: build a small working tool, then they ask for one feature, then another, to see how your design holds up.
:::

## Questions (Hello Interview, L4 and L5)

| Round | Reported | Practise here |
|---|---|---|
| Coding | KV store serialise / deserialise; disease spread on a flower grid; credit tracking for token balances; follow graph with snapshots and recommendations; an N-ary tree problem; in-memory database with SQL-like operations (L5) | [KV serialise](/problem/c-kv-serialize), [credit tracker](/problem/c-credit-tracker), [follow graph](/problem/c-follow-graph-snapshots), [mini SQL](/problem/c-mini-sql) |
| System design | Payment system; online chess; GitHub Actions; Slack; ChatGPT | [Payments](/design/d-payment), [online chess](/design/d-online-chess), [CI/CD](/design/d-ci-cd), [chat](/design/d-chat), [chat assistant](/design/d-gen-chat-assistant) |
| Behavioural | Why OpenAI; failures; influencing peers; at L5, model-release criteria and AI safety | [Behavioural](/learn/behavioral) |

## Recent experiences

The question list comes from Hello Interview's aggregates of candidate reports; dated first-hand posts with question names are rare because candidates are asked not to share. Treat the list as the best available guide.

--- revise
? Four OpenAI coding questions? :: KV serialise/deserialise, credit tracking with expiring grants, follow graph with snapshots, in-memory SQL-like database.
? Five OpenAI system design questions? :: Payment system, online chess, GitHub Actions, Slack, ChatGPT.
? What makes OpenAI coding rounds distinctive? :: Multi-part practical problems, each part adding a requirement.
? A senior-only behavioural topic at OpenAI? :: Model-release criteria and AI safety.

--- notes
## Coding (multi-part)
KV serialise/deserialise; flower-grid disease spread.
Credit tracking (expiring grants); follow graph + snapshots + recs.
N-ary tree; mini SQL database (L5).
## Design
Payments; online chess; GitHub Actions; Slack; ChatGPT.
## Behavioural
Why OpenAI; failure; influence; safety (L5).
## Do
Code each problem in parts with tests; keep design extensible.
## Remember
Progressive coding: one problem, several parts, each adding a requirement; scored on how far and how cleanly you get.
CI/CD: build and test every change automatically, then ship it (GitHub Actions design).
Credit tracking: token balances with grants that expire; order of use matters.
Senior behavioural: model-release criteria and AI safety.
Mini SQL database (L5): parse, filter, join, in memory.
Follow graph with snapshots: answer "who followed whom at time t".

--- doubts
Q: How do I handle a four-part coding question?
A: Write part 1 cleanly with small functions and tests; leave seams (interfaces, clear data structures) so later parts extend rather than rewrite. Finishing three parts well beats four messy ones.

Q: Do I need ML knowledge for an OpenAI SWE role?
A: Not deep ML, but understand how LLM products work (tokens, latency, rate limits) for ChatGPT-style design.

--- exercises
[plan] Do the credit tracker in parts.
A: Part 1: grant and balance at a time. Part 2: subtract with soonest-expiry-first. Part 3: out-of-order calls (replay events). Part 4: many users and concurrency (per-user locks, idempotency). Time each part at 15 minutes.

--- pitfalls
- Rewriting from scratch at each new part
- Ignoring tests in practical rounds

--- quiz
Q: OpenAI coding rounds are best described as…
- Puzzle sprints
- *Multi-part practical problems that grow requirements
- Pure SQL
- Take-home only
W: Design for extension.

Q: Which is an OpenAI-reported system design question?
- *Design GitHub Actions
- Design a parking lot
- Design an elevator
- Design a vending machine
W: Plus payments, chess, Slack and ChatGPT.

--- sources
- article :: OpenAI L4 interview guide :: Hello Interview :: https://www.hellointerview.com/guides/openai/l4
- article :: OpenAI L5 interview guide :: Hello Interview :: https://www.hellointerview.com/guides/openai/l5

=== anthropic-questions
blurb: What Anthropic asks: practical coding (image transform pipeline, multithreaded web crawler, finding duplicate files, an in-memory SQL-like database) and system design (chat, distributing large model files, batched model runs, a prompt playground, analytics for an AI chat app), plus values conversations.
signals: You have an Anthropic interview | You need Anthropic's design questions | You're preparing for a values conversation
prereq: anthropic-guide

--- lesson
:::words
- **Batch inference**: running a model over many inputs offline (cheaper, slower) instead of one request at a time.
- **Prompt playground**: a web tool where users try prompts against models and compare outputs.
- **Model weights distribution**: copying very large model files (hundreds of gigabytes) to many machines quickly.
:::

## The problem in plain words

Anthropic's coding is practical and often concurrent (a multithreaded crawler, a pipeline), and its senior design questions are about running AI products: shipping model files, batch runs, playgrounds and analytics.

:::eli5
An airline's engineering test asks how to refuel a hundred planes at once, not how to design a generic car park.
:::

## Questions (Hello Interview, SWE and Senior)

| Round | Reported | Practise here |
|---|---|---|
| Coding | Image transform pipeline with scaling; multithreaded web crawler; find duplicated files; in-memory SQL-like database (senior) | [Multithreaded crawler](/problem/p-1242), [duplicate files](/problem/p-609), [mini SQL](/problem/c-mini-sql), [crawler LLD](/design/d-lld-web-crawler-mt) |
| System design | Chat; large model file distribution; batched model runs; a prompt playground; analytics for an AI chat app | [Chat](/design/d-chat), [model distribution](/design/d-model-distribution), [batch inference](/design/d-gen-batch-inference), [prompt playground](/design/d-gen-prompt-playground), [chat analytics](/design/d-gen-chat-analytics) |
| Values | Conflict, feedback, changing someone's mind, changing your own mind | [Behavioural](/learn/behavioral) |

## Recent experiences

As with OpenAI, the list is from Hello Interview's aggregates; dated first-hand posts with question names are rare. The [Anthropic guide](/learn/anthropic-guide) covers the loop shape and AI-tool rules.

--- revise
? Three Anthropic coding questions? :: Image transform pipeline, multithreaded web crawler, find duplicate files.
? Three Anthropic senior design questions? :: Large model file distribution, batched model runs, a prompt playground.
? What theme runs through Anthropic coding? :: Practical problems, often with concurrency.
? A values question type at Anthropic? :: Changing your mind about something important.

--- notes
## Coding
Image transform pipeline + scaling; multithreaded crawler (LC 1242).
Duplicate files (LC 609); mini SQL database (senior).
## Design
Chat; model file distribution; batched model runs.
Prompt playground; AI chat analytics dashboard.
## Values
Conflict; feedback; changing minds.
## Do
Concurrency practice; one AI-infra design; values stories.
## Remember
Coding is practical, often with concurrency.
Batch inference: run a model over many inputs offline (cheaper, slower).
Prompt playground: try prompts against models and compare outputs.
Model weights distribution: copy hundreds of GB to many machines quickly (peer-to-peer, chunking, checksums).
Values questions: conflict, feedback, changing someone's mind, changing your own mind.
Multithreaded crawler (LC 1242): concurrent set to claim URLs, count in-flight to know when done.

--- doubts
Q: How do you distribute a 500 GB model to 1,000 machines fast?
A: Not from one server: chunk the files, use peer-to-peer or tree fan-out (each machine that has a chunk serves it to others), verify chunk hashes, and stage on local disks before loading.

Q: What's different about batch inference design?
A: Throughput over latency: queue jobs, pack requests into large batches per model, use spare capacity at low priority, checkpoint progress, and return results asynchronously.

--- exercises
[design] Outline a prompt playground in five minutes.
A: A web app where users write prompts and settings, run them against several models side by side, and save versions; an API gateway with per-user rate limits and quotas calls model servers with streaming responses; runs are stored for history and sharing; evaluation features compare outputs; secrets (API keys) never reach the browser.

--- pitfalls
- No concurrency practice
- Generic designs that ignore model size and GPU cost

--- quiz
Q: Which is an Anthropic-reported senior design question?
- *Distributing large model files
- A parking lot
- A vending machine
- A calculator
W: AI-infrastructure flavoured.

Q: Fastest way to copy a huge file to many machines?
- One server sends to each in turn
- *Peer-to-peer or tree fan-out of verified chunks
- Email
- Copy by hand
W: Every machine becomes a source.

--- sources
- article :: Anthropic SWE interview guide :: Hello Interview :: https://www.hellointerview.com/guides/anthropic/swe
- article :: Anthropic senior SWE interview guide :: Hello Interview :: https://www.hellointerview.com/guides/anthropic/senior
