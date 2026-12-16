=== nvidia-questions
blurb: What Nvidia asks, and recent experiences: team-dependent loops with C++, OS and computer-architecture depth, system design such as a real-time predictor for GPU server failures, Linux troubleshooting, and the LeetCode company-tag list.
signals: You have an Nvidia interview | Your team is systems, drivers or AI infrastructure | You were asked about CPU pipelines or memory hierarchy
prereq: nvidia-guide

--- lesson
:::words
- **Memory hierarchy**: registers, caches, RAM and disk, each larger and slower than the one before.
- **Pipeline (CPU)**: overlapping the steps of many instructions (fetch, decode, execute…) so the CPU finishes about one per cycle.
- **Predictive maintenance**: using signals (temperatures, error counts) to predict hardware failures before they happen.
:::

## The problem in plain words

Nvidia interviews depend heavily on the team: a driver team asks about C, memory and concurrency; an AI infrastructure team asks about GPUs and distributed training; a platform team asks standard system design. Every reported loop expects you to know how computers actually run your code.

:::eli5
A racing team hires mechanics who know engines, not just drivers who know the track.
:::

## Questions

| Round | Reported | Practise here |
|---|---|---|
| Coding | LeetCode-style DSA plus OS questions (New Delhi reports) | Coding tab below |
| Fundamentals | 5-stage CPU pipeline and memory hierarchy (Santa Clara, Feb 2025); troubleshooting a Linux server that stops responding | [Concurrency](/learn/concurrency) |
| System design | A real-time predictor for GPU server failures (final round, Taipei, Apr 2025); an Uber-style system | [Hardware failure prediction](/design/d-ml-hw-failure), [ride hailing](/design/d-ride-hailing) |

## Recent experiences

| When | Place | What happened | Source |
|---|---|---|---|
| Apr 2025 | Taipei | About three months end to end; final round was system design: a real-time GPU server failure predictor | [Glassdoor](https://www.glassdoor.com/Interview/NVIDIA-Interview-E7633-RVW95747873.htm) |
| Feb 2025 | Santa Clara | Asked about the 5-stage processor pipeline and the memory hierarchy | [Glassdoor](https://www.glassdoor.co.uk/Interview/NVIDIA-Interview-E7633-RVW86356692.htm) |
| 2025 | New Delhi | Two interviewers, DSA plus OS questions | [Glassdoor](https://www.glassdoor.co.in/Interview/NVIDIA-Interview-E7633-RVW35683438.htm) |

**Pattern:** fundamentals (OS, architecture) appear in almost every report; system design depends on the team. interviewing.io advises learning CPU and GPU architecture for the team you're joining.

--- revise
? What do Nvidia interviews depend on most? :: The team: drivers, AI infrastructure and platform teams ask different things.
? A system design asked in Nvidia's final round in 2025? :: A real-time predictor for GPU server failures.
? Architecture topics reported at Nvidia? :: The 5-stage CPU pipeline and the memory hierarchy.
? A practical troubleshooting question reported? :: A Linux server that suddenly stops responding.

--- notes
## Shape
Team-dependent; 2–4 steps; ~1 h system design for some teams.
## Coding
DSA + OS (New Delhi).
## Fundamentals
5-stage pipeline; memory hierarchy (Santa Clara Feb 2025).
Linux server unresponsive: CPU, memory, disk, network, logs.
## Design
GPU server failure predictor (Taipei Apr 2025, final round).
Uber-style system.
## Advice
Learn CPU/GPU architecture for the team (interviewing.io).
## Do
Revise caches, pipelines, virtual memory.
Practise a "server is slow" troubleshooting story.
## Remember
Memory hierarchy: registers → caches → RAM → disk, each larger and slower.
CPU pipeline: overlap fetch, decode, execute… so about one instruction finishes per cycle.
Predictive maintenance: signals (temperatures, error counts) predict hardware failures before they happen.
Taipei (Apr 2025): about three months end to end.

--- doubts
Q: Do I need CUDA for an Nvidia SWE role?
A: Only for teams that write GPU code. For others, knowing how GPUs differ from CPUs (many simple cores, memory bandwidth) is enough.

Q: How do I answer "a Linux server stopped responding"?
A: Work top-down: can you reach it (network)? Load and CPU (top), memory and swap (free, OOM killer in dmesg), disk full or slow (df, iostat), stuck processes, recent changes and logs. Say what you'd check first and why.

--- exercises
[design] In 5 minutes, outline a GPU server failure predictor.
A: Collect telemetry per GPU (temperatures, ECC error counts, power, fan speed, XID errors) into a time-series store; label past failures; train a model on windows of recent signals to predict failure in the next N hours; score in a streaming job; alert or drain the node above a threshold; track precision (false drains waste capacity) and recall (missed failures kill jobs).

--- pitfalls
- Skipping hardware and OS fundamentals
- Generic system design for a hardware-heavy team

--- quiz
Q: Which Nvidia design question was asked in a 2025 final round?
- A URL shortener
- *A real-time predictor for GPU server failures
- A chat app
- A calendar
W: Team-flavoured design.

Q: Which fundamentals topic did a 2025 Nvidia candidate report?
- *The 5-stage CPU pipeline
- CSS layout
- SQL joins only
- Kubernetes YAML
W: Architecture depth recurs.

--- sources
- article :: Nvidia interview review, Taipei 2025 :: Glassdoor :: https://www.glassdoor.com/Interview/NVIDIA-Interview-E7633-RVW95747873.htm
- article :: Nvidia interview process and questions :: interviewing.io :: https://interviewing.io/nvidia-interview-questions
- article :: Nvidia software engineer interview guide :: Exponent :: https://www.tryexponent.com/guides/nvidia-software-engineer-interview

=== linkedin-questions
blurb: What LinkedIn asks, and recent experiences: typeahead, notification delivery and trending posts over 10 minutes, an hour and a day in system design; graph, linked-list and heap coding (the celebrity problem); hiring-manager rounds on career and team fit; ML design (people you may know, job search, feed ranking).
signals: You have a LinkedIn interview | You need LinkedIn's system design questions | You're an ML engineer at LinkedIn
prereq: linkedin-guide

--- lesson
:::words
- **Typeahead**: suggestions that appear while you type.
- **Sliding window counts**: counting events over "the last N minutes" as time moves on.
- **Celebrity problem**: find the person everyone knows but who knows no one, with as few "does A know B?" questions as possible.
:::

## The problem in plain words

LinkedIn's design questions are LinkedIn-shaped: search suggestions, notifications and trending content. Coding is standard. The hiring-manager round is a conversation about your career and why LinkedIn.

:::eli5
A newspaper hiring editors asks how you'd pick today's headlines, not how to build a printing press.
:::

## Questions

| Round | Reported | Practise here |
|---|---|---|
| System design | Typeahead; notification delivery; trending posts over 10 min / 1 h / 24 h | [Typeahead](/design/d-typeahead), [notifications](/design/d-notification), [trending](/design/d-trending) |
| Coding | Linked lists, BFS, heaps, the celebrity problem | Coding tab below |
| ML | People you may know; job search and recommendations; feed ranking | [PYMK](/design/d-ml-pymk), [job recommendations](/design/d-ml-job-recs), [feed ranking](/design/d-ml-feed) |
| Hiring manager | Background, career goals, why LinkedIn, team conflicts | [Behavioural](/learn/behavioral) |

## Recent experiences

| When | What happened | Source |
|---|---|---|
| 2025 | First round system design: a typeahead; expectations covered storage, concurrency, scaling and performance | [Glassdoor](https://www.glassdoor.co.in/Interview/LinkedIn-Interview-E34865-RVW104411233.htm) |
| 2024–25 | Notification delivery service; trending posts across three windows; one candidate called it "a mind-reading exercise" | [Glassdoor](https://www.glassdoor.co.uk/Interview/LinkedIn-Interview-E34865-RVW14268457.htm) |

**Pattern:** product-shaped design, standard coding, a conversational hiring-manager round.

--- revise
? Three LinkedIn system design questions reported? :: Typeahead, notification delivery, trending posts over 10 min / 1 h / 24 h.
? A classic coding question reported at LinkedIn? :: The celebrity problem.
? Three LinkedIn ML design prompts? :: People you may know, job search / recommendations, feed ranking.
? What is LinkedIn's hiring-manager round like? :: A conversation on background, career goals, team fit and why LinkedIn.

--- notes
## Design
Typeahead (storage, concurrency, scaling, performance).
Notification delivery.
Trending posts: 10 min, 1 h, 24 h windows.
## Coding
Linked lists, BFS, heaps; celebrity problem.
## ML
PYMK; job search/recs; feed ranking.
## HM
Career, why LinkedIn, conflicts.
## Do
Multi-window counting (bucketed counters).
Graph-based recs (friends of friends).
A crisp why-LinkedIn.
## Remember
Sliding-window counts ("last N minutes") with bucketed counters per window.
Celebrity problem: find who everyone knows but who knows no one, with fewest "knows?" questions.
People you may know: graph-based recs (friends of friends).

--- doubts
Q: How do I count trending posts over three windows at once?
A: Keep per-minute counts per post in a stream processor; the 10-minute, 1-hour and 24-hour totals are sums over 10, 60 and 1,440 buckets (keep running sums, add the new bucket, subtract the expired one); keep a top-k heap per window.

Q: Is the celebrity problem still asked?
A: It's reported in LinkedIn coding rounds. The trick: one pass to find a candidate, one pass to verify.

--- exercises
[say] Solve the celebrity problem out loud.
A: Keep a candidate, start with person 0; for each next person i, if candidate knows i, i becomes the candidate (the old one knows someone, so isn't the celebrity). Then verify: the candidate knows nobody and everybody knows the candidate. O(n) questions.

--- pitfalls
- Generic designs that ignore LinkedIn's product shape
- Weak "why LinkedIn"

--- quiz
Q: Which LinkedIn design asks for counts over three time windows?
- Typeahead
- *Trending posts
- Messaging
- Payments
W: 10 minutes, 1 hour, 24 hours.

Q: How many questions does the celebrity problem need with the two-pass method?
- O(n²)
- *O(n)
- O(log n)
- O(1)
W: One pass for a candidate, one to verify.

--- sources
- article :: LinkedIn interview review (typeahead) :: Glassdoor :: https://www.glassdoor.co.in/Interview/LinkedIn-Interview-E34865-RVW104411233.htm
- article :: LinkedIn interview review :: Glassdoor :: https://www.glassdoor.co.uk/Interview/LinkedIn-Interview-E34865-RVW14268457.htm
- article :: ML system design interview questions :: DataInterview :: https://www.datainterview.com/blog/ml-system-design-interview-questions

=== salesforce-questions
blurb: What Salesforce asks, and recent experiences: MTS loops that are sometimes DSA-only and sometimes include LLD (Ludo, parking, quick commerce) and HLD (a booking problem, saga pattern), LMTS loops with a job-scheduler LLD, and the LeetCode company-tag list.
signals: You have a Salesforce MTS, SMTS or LMTS interview | HR said there's no design round | You want Salesforce's LLD questions
prereq: salesforce-guide

--- lesson
:::words
- **MTS / SMTS / LMTS**: Salesforce's member, senior member and lead member of technical staff.
- **Saga pattern**: a way to keep data consistent across services without one big transaction: each step has an undo (compensating) step.
:::

## The problem in plain words

Salesforce India loops vary by team and drive. Some MTS candidates had no design round at all; others got LLD and HLD despite being told otherwise. LMTS loops reliably include design.

:::eli5
A school where some classes have a surprise quiz and others don't; you prepare for the quiz anyway.
:::

## Questions

| Round | Reported | Practise here |
|---|---|---|
| LLD | Ludo class design (MTS, Aug 2026); job scheduler with creation, persistence and dispatch (LMTS, Apr 2025); car parking; quick-commerce app; BookMyShow-style design | [Board games](/design/d-lld-snake-ladder), [task scheduler](/design/d-lld-task-scheduler-lld), [parking lot](/design/d-lld-parking-lot), [movie booking](/design/d-lld-movie-booking) |
| HLD | A booking problem (MTS, Oct 2025); one HLD case study plus the saga pattern and non-functional requirements (Aug 2026); quick commerce | [Ticketing](/design/d-ticketing), [order management](/design/d-order-management), [quick commerce](/design/d-quick-commerce) |
| Coding | Mediums | Coding tab below |

## Recent experiences

| When | Level | What happened | Outcome | Source |
|---|---|---|---|---|
| Apr 2025 | LMTS | Job scheduler LLD: creation, persistence, dispatching | Offer | [LeetCode](https://leetcode.com/discuss/post/6857467/salesforce-interview-experience-lmts-apr-a9rw/) |
| Sep 2025 | LMTS, India | Full loop | Offer | [LeetCode](https://leetcode.com/discuss/post/7333207/salesforce-lmts-india-interview-experien-bb2k/) |
| Oct 2025 | MTS, Bengaluru | DSA, then LLD, then HLD on a booking problem | Reported | [Glassdoor](https://www.glassdoor.com/Interview/Salesforce-Interview-E11159-RVW104471388.htm) |
| Nov 2025 | MTS, Bengaluru | "Standard" LLD questions | Offer accepted | [Glassdoor](https://www.glassdoor.co.in/Interview/Salesforce-Interview-E11159-RVW101238066.htm) |
| 2026 | MTS, Bangalore | No LLD or HLD round; design seemed reserved for SMTS+ | Selected | [LeetCode](https://leetcode.com/discuss/post/8373008/salesforce-mts-interview-selected-by-ano-gtal/) |
| Aug 2026 | MTS, India | OA and three rounds; Ludo class design although HR said no LLD | Rejected | [LeetCode](https://leetcode.com/discuss/post/8508596/salesforce-mts-interview-experience-indi-dcdb/) |
| Aug 2026 | MTS | Saga pattern and non-functional requirements in the hiring-manager round; one HLD case study | Reported | [LeetCode](https://leetcode.com/discuss/post/8461169/salesforce-mts-interview-experience-aug-uxjdp/) |

**Pattern:** prepare LLD even if told there's none.

--- revise
? Is there always a design round in Salesforce MTS loops? :: No; some are DSA-only, others include LLD and HLD.
? An LLD question from an August 2026 MTS loop? :: Ludo class design.
? An LMTS LLD question from April 2025? :: A job scheduler: creation, persistence, dispatch.
? What is the saga pattern? :: A series of local transactions, each with a compensating undo step, instead of one distributed transaction.

--- notes
## MTS
Varies: no design / LLD / LLD + HLD.
Ludo (Aug 2026, rejected; HR said no LLD).
Booking HLD (Oct 2025).
Saga + NFRs in HM round (Aug 2026).
## LMTS
Job scheduler LLD (Apr 2025, offer).
## Other prompts
Car parking LLD+HLD; BookMyShow; quick commerce.
## Do
Prepare LLD regardless of what HR says.
Know saga vs two-phase commit.
One booking HLD.
## Remember
MTS / SMTS / LMTS = member / senior member / lead member of technical staff.
Saga: local transactions, each with a compensating undo, instead of one distributed transaction.
Some MTS loops have no design round (design seemed reserved for SMTS+ in one 2026 report).

--- doubts
Q: HR told me there's no LLD round. Should I skip it?
A: No. An August 2026 MTS candidate got a Ludo design anyway and was rejected. Spend at least a few sessions on LLD.

Q: When would I use a saga instead of a distributed transaction?
A: When steps live in different services and databases (order, payment, inventory): sagas avoid locking everything, at the cost of handling partial failure with compensations.

--- exercises
[design] Sketch Ludo's core classes.
A: `Game` (players, board, turn order, dice), `Player` with four `Token`s, `Board` with a 52-square track plus home columns and safe squares, `Dice`, `MoveValidator` (rules: six to leave home, capture, safe squares), `TurnManager`. Keep rules in strategy classes so variants are new classes.

--- pitfalls
- Trusting "no LLD" and not preparing
- Not knowing the saga pattern for HLD questions

--- quiz
Q: A Salesforce MTS candidate was told there'd be no LLD. What happened?
- No design was asked
- *They were asked a Ludo class design anyway
- They got only HR questions
- The loop was cancelled
W: Prepare LLD regardless.

Q: The saga pattern handles a failed step by…
- Rolling back a global lock
- *Running compensating actions for the steps already done
- Ignoring the failure
- Retrying forever
W: Each step has an undo.

--- sources
- article :: Salesforce LMTS interview, April 2025 :: LeetCode Discuss :: https://leetcode.com/discuss/post/6857467/salesforce-interview-experience-lmts-apr-a9rw/
- article :: Salesforce MTS interview, August 2026 :: LeetCode Discuss :: https://leetcode.com/discuss/post/8508596/salesforce-mts-interview-experience-indi-dcdb/
- article :: Salesforce MTS selected (no design rounds) :: LeetCode Discuss :: https://leetcode.com/discuss/post/8373008/salesforce-mts-interview-selected-by-ano-gtal/

=== oracle-questions
blurb: What Oracle (OCI) asks, and recent experiences: IC3 loops with coding, behavioural and system design rounds, priority-queue and 2D-array problems, Design IRCTC (older report), designing a scalable backend from your own project, and the LeetCode company-tag list.
signals: You have an Oracle or OCI interview | You're an IC2 or IC3 candidate | You want Oracle-tagged problems
prereq: oracle-guide

--- lesson
:::words
- **OCI (Oracle Cloud Infrastructure)**: Oracle's cloud, the largest engineering hirer at Oracle.
- **IC2 / IC3**: Oracle's individual-contributor levels (mid and senior-ish).
:::

## The problem in plain words

OCI loops look like big-tech loops: coding, a behavioural round with values-style questions, and system design at IC3. Candidates who got offers advise doing Oracle-tagged LeetCode problems and the popular design questions.

:::eli5
A newer team in an old club that copies the training drills of the top teams.
:::

## Questions

| Round | Reported | Practise here |
|---|---|---|
| Coding | Priority-queue problems; a 2D-array problem | Coding tab below |
| System design (IC3) | Design IRCTC (train booking; older report); a scalable backend and the architecture of a project you built | [Train reservation](/design/d-lld-train-reservation), [ticketing](/design/d-ticketing) |
| Behavioural | Leadership-principle-style situational questions | [Behavioural](/learn/behavioral) |

## Recent experiences

| When | Level | What happened | Source |
|---|---|---|---|
| 2025 | OCI IC3, USA | Four rounds: coding, behavioural, system design, coding | [LeetCode](https://leetcode.com/discuss/interview-experience/7132898) |
| 2025 | OCI IC3 SMTS, remote | Full loop write-up | [LeetCode](https://leetcode.com/discuss/interview-experience/6814795) |
| 2025 | OHAI IC3 (SDE 3) | Loop write-up | [LeetCode](https://leetcode.com/discuss/post/6709336/oracle-ohai-ic3sde-3-interview-experienc-uq66/) |
| Jul 2025 | — | Round 3 priority-queue coding; round 4 behavioural plus a 2D-array problem | [Glassdoor](https://www.glassdoor.com/Interview/Oracle-Interview-E1737-RVW95705891.htm) |

**Pattern:** standard big-tech shape; do Oracle-tagged problems.

--- revise
? Typical OCI IC3 loop? :: Coding, behavioural (situational), system design, more coding.
? A design question reported at Oracle (older)? :: Design IRCTC.
? Coding topics in a July 2025 Oracle report? :: Priority queues and a 2D array problem.
? Advice from an Oracle offer holder? :: Do Oracle-tagged LeetCode problems and popular design questions.

--- notes
## Shape
IC3: 4 rounds (coding, behavioural, SD, coding).
## Coding
Priority queues; 2D arrays; Oracle-tagged list.
## Design
IRCTC (older); scalable backend + own project architecture.
## Behavioural
Situational, values-style.
## Do
Oracle-tagged problems.
Two classic designs.
Own project architecture.
Values stories.
## Remember
OCI = Oracle Cloud Infrastructure, Oracle's largest engineering hirer.
IC2 / IC3 = individual-contributor levels (mid, senior-ish).
OCI IC3 loop: coding, behavioural (situational), system design, coding.
Offer holder's advice: Oracle-tagged LeetCode plus popular design questions.

--- doubts
Q: Is OCI different from the rest of Oracle?
A: OCI hires most engineers and runs big-tech-style loops; other Oracle orgs may be lighter on design.

Q: How much system design at IC2?
A: Less; IC3 is where a design round is standard.

--- exercises
[plan] A one-week Oracle prep.
A: Days 1–4: two Oracle-tagged problems a day (heaps, arrays, graphs). Day 5: IRCTC-style booking design. Day 6: your project's architecture with one diagram. Day 7: mock round.

--- pitfalls
- Skipping the behavioural round prep
- No project architecture story

--- quiz
Q: Which design question appears in older Oracle reports?
- *Design IRCTC
- Design Twitter
- Design a chess engine
- Design a compiler
W: Train booking at scale.

Q: An OCI IC3 loop in 2025 had how many rounds?
- 1
- *4
- 8
- 12
W: Coding, behavioural, design, coding.

--- sources
- article :: OCI IC3 USA interview :: LeetCode Discuss :: https://leetcode.com/discuss/interview-experience/7132898
- article :: OCI IC3 SMTS remote interview :: LeetCode Discuss :: https://leetcode.com/discuss/interview-experience/6814795
- article :: Oracle interview review :: Glassdoor :: https://www.glassdoor.com/Interview/Oracle-Interview-E1737-RVW95705891.htm

=== atlassian-questions
blurb: What Atlassian asks, and recent experiences: the Karat screen with rapid design questions, the rate-limiter question in code and design, a web crawler, tagging content across products, URL shortener, file-tag and voting coding prompts, values rounds, and the LeetCode company-tag list.
signals: You have an Atlassian interview | You have a Karat screen | You're a P40 or P50 candidate
prereq: atlassian-guide

--- lesson
:::words
- **Karat**: a company that runs first-round technical interviews for employers, often with quick-fire questions.
- **P40 / P50**: Atlassian's mid and senior engineer levels.
- **Token bucket**: a rate limiter where tokens refill at a steady rate and each request spends one.
:::

## The problem in plain words

Atlassian asks a small, stable set of questions. The rate limiter is almost a rite of passage (as code and as design), tagging and crawling appear often, and values rounds matter.

:::eli5
A sports trial where everyone gets the same three drills; you'd be silly not to practise them.
:::

## Questions

| Round | Reported | Practise here |
|---|---|---|
| Karat screen | Five rapid system design questions, then two coding (a Two Sum variant, a BFS) | Coding tab below |
| Code design | Rate limiter as an object-oriented single-client class (sliding window, token bucket, fixed window per user); file tag system; voting system | [Rate limiter library](/design/d-lld-rate-limiter-lld) |
| System design | Rate limiter placement and config; web crawler; tagging content across Atlassian products; URL shortener; URL scraper | [Rate limiter](/design/d-rate-limiter), [crawler](/design/d-web-crawler), [tagging](/design/d-tagging), [URL shortener](/design/d-url-shortener) |
| Values | Atlassian values; hiring committee decides | [Behavioural](/learn/behavioral) |

## Recent experiences

| When | Level | What happened | Outcome | Source |
|---|---|---|---|---|
| Jul–Aug 2025 | P50 | Karat: five rapid design questions, two coding (Two Sum variant, BFS) | Reported | [LeetCode](https://leetcode.com/discuss/post/7099587/atlassian-p50-interview-experience-july-skb49/) |
| 2025 | P40, India | Full loop | Offer | [LeetCode](https://leetcode.com/discuss/post/7070747/) |
| 2025–26 | P50 → P40 | System design was a web crawler | Hired at P40 | [LeetCode](https://leetcode.com/discuss/post/8293408/atlassian-interview-experience-p50p40-by-21ky/) |
| 2026 | Backend Engineer II | Object-oriented single-client rate limiter, then placement, config storage, algorithm trade-offs | Reported | [LeetCode](https://leetcode.com/discuss/post/8585621/atlassian-backend-engineer-ii-interview-uqrkz/) |
| Apr 2024 | P50, Bangalore | Rate limiter design | Rejected | [LeetCode](https://leetcode.com/discuss/interview-experience/5185865/) |

**Pattern:** master the rate limiter at both levels; level can be adjusted down (P50 → P40).

--- revise
? Which question is almost guaranteed at Atlassian? :: The rate limiter (as code and as design).
? What did a 2025 Atlassian Karat screen contain? :: Five rapid system design questions and two coding problems.
? An Atlassian-specific system design prompt? :: Tagging content across Atlassian products.
? Three rate-limiter algorithms to know? :: Fixed window, sliding window, token bucket.

--- notes
## Karat
5 rapid SD qs + 2 coding (Two Sum variant, BFS).
## Code design
Rate limiter class: fixed window / sliding window / token bucket.
File tag system; voting system.
## SD
Rate limiter placement + config; crawler; tagging across products.
URL shortener; URL scraper.
## Outcomes
P50 → P40 down-level after crawler SD.
## Do
Rate limiter both ways; tagging design; values stories.
## Remember
Karat = a company running first-round technical interviews, often quick-fire questions.
P40 / P50 = mid / senior engineer levels.
Token bucket: tokens refill at a steady rate; each request spends one.
Rate limiter as code: an object-oriented single-client class; as design: placement, config storage, algorithm trade-offs.
Values round: Atlassian's values; a hiring committee decides.

--- doubts
Q: How do I prepare for five rapid design questions?
A: Practise 3-minute answers: requirements in one sentence, the main components, the data store, and one bottleneck with its fix. Breadth matters more than depth here.

Q: Which rate-limiter algorithm should I code?
A: Start with a sliding-window log or a token bucket; say the trade-offs (memory per user, burst handling, accuracy) and how you'd make it distributed (a shared store, atomic updates).

--- exercises
[design] Write the class outline for a token-bucket limiter per user.
A: `RateLimiter` interface `allow(userId)`; `TokenBucketLimiter` with capacity, refill rate and a map userId → `Bucket(tokens, lastRefill)`; `allow` refills by elapsed × rate (capped), then spends one token if available; inject a `Clock` for tests; a lock or atomic per bucket for thread safety.

--- pitfalls
- Knowing only one rate-limiter algorithm
- Long-winded answers in the rapid Karat round

--- quiz
Q: Which question is most reported at Atlassian?
- *Rate limiter
- Chess
- Video streaming
- Compiler
W: In code and in design.

Q: A token bucket allows…
- No bursts
- *Bursts up to the bucket capacity, then a steady rate
- Unlimited requests
- One request per day
W: Tokens refill at a fixed rate.

--- sources
- article :: Atlassian P50 interview, July–August 2025 :: LeetCode Discuss :: https://leetcode.com/discuss/post/7099587/atlassian-p50-interview-experience-july-skb49/
- article :: Atlassian backend engineer II interview :: LeetCode Discuss :: https://leetcode.com/discuss/post/8585621/atlassian-backend-engineer-ii-interview-uqrkz/
- article :: Atlassian P50/P40 interview :: LeetCode Discuss :: https://leetcode.com/discuss/post/8293408/atlassian-interview-experience-p50p40-by-21ky/

=== walmart-questions
blurb: What Walmart Global Tech asks, and recent experiences: SDE-3 and senior loops with DSA, system design (Twitter read-heavy across regions, Instagram feed, e-commerce payments, YouTube ranking), LLD (tic-tac-toe validation, LFU cache), Java threads and singletons, and the LeetCode company-tag list.
signals: You have a Walmart Global Tech interview | You're an SDE-3 or senior candidate in Bengaluru or Chennai | You want Walmart's design questions
prereq: walmart-guide

--- lesson
:::words
- **Read-heavy**: far more reads than writes, so caching and replicas matter most.
- **LFU cache**: evicts the least frequently used item.
:::

## The problem in plain words

Walmart Global Tech loops usually have 3–5 rounds: DSA, system design, sometimes LLD, and a hiring-manager round about projects and microservices. Java questions (streams, threads, singletons) show up often.

:::eli5
A big retailer's tech tryout: some puzzles, a "how would you run our shop online" plan, and questions about the tools you use daily.
:::

## Questions

| Round | Reported | Practise here |
|---|---|---|
| System design | Twitter, read-heavy across regions; Instagram feed; e-commerce payments; YouTube ranking | [News feed](/design/d-news-feed), [payments](/design/d-payment), [video recs](/design/d-ml-video-recs) |
| LLD | Validate a tic-tac-toe board (SDE-3, Dec 2024); LFU cache; one medium LLD in 60 minutes then Java streams and threads | [Board games](/design/d-lld-board-game), [cache with eviction](/design/d-lld-lru-concurrent) |
| Java | Singleton and thread safety; streams; threads | [Concurrency](/learn/concurrency) |
| Hiring manager | Past projects, microservices, A/B tests, canary deployments, CI/CD | [Your projects](/learn/behavioral) |

## Recent experiences

| When | Level, place | What happened | Source |
|---|---|---|---|
| May 2025 | Bengaluru | Applied online; one-day process | [Glassdoor](https://www.glassdoor.com/Interview/Walmart-Global-Tech-Interview-E3293060-RVW103608610.htm) |
| Aug 2025 | SDE-3, Bengaluru | 3–4 rounds: DSA, system design, hiring manager; moderate to hard | [Glassdoor](https://www.glassdoor.co.in/Interview/Walmart-Global-Tech-Interview-E3293060-RVW89830168.htm) |
| 2025 | Senior SWE (7 years) | YouTube ranking system; Java singleton and thread safety | [LeetCode](https://leetcode.com/discuss/post/7008972/) |
| 2025 | SWE III (IN3) | Loop write-up | [LeetCode](https://leetcode.com/discuss/interview-experience/7192540) |

--- revise
? Typical Walmart Global Tech senior loop? :: DSA, system design, sometimes LLD, and a hiring-manager round.
? A read-heavy design reported at Walmart? :: Twitter across multiple regions.
? An LLD question from a Walmart SDE-3 loop? :: Validate a tic-tac-toe board.
? Java topics Walmart asks? :: Singletons and thread safety, streams, threads.

--- notes
## Rounds
3–5: DSA, SD, LLD (sometimes), HM.
## SD
Twitter read-heavy multi-region; Instagram feed; e-com payments; YouTube ranking.
## LLD
Tic-tac-toe validation; LFU cache; medium LLD in 60 min.
## Java
Singleton + thread safety; streams; threads.
## HM
Projects, microservices, A/B tests, canary, CI/CD.
## Do
Multi-region read scaling; LFU; Java concurrency.
## Remember
Read-heavy = far more reads than writes: caching and replicas matter most.
LFU cache evicts the least frequently used item.
SDE-3 LLD (Dec 2024): validate a tic-tac-toe board.
HM round: projects, microservices, A/B tests, canary deployments, CI/CD.
Senior loop: 3–5 rounds; SDE-3 Bengaluru (Aug 2025) called it moderate to hard.
One medium LLD in 60 minutes, then Java streams and threads.

--- doubts
Q: How do you validate a tic-tac-toe board?
A: Count X and O (X = O or X = O + 1), find winners on rows, columns and diagonals, and check consistency: if X won, X = O + 1; if O won, X = O; both can't win.

Q: How do you make Twitter reads fast across regions?
A: Replicate timelines and tweets to each region, serve reads locally from caches, write to a home region (or use multi-leader with conflict rules), and accept slight staleness.

--- exercises
[say] Explain canary deployment to a hiring manager in 30 seconds.
A: Release the new version to a small share of servers or users first, compare error rates and latency with the old version, and widen the rollout only if it's healthy; roll back automatically if not.

--- pitfalls
- No Java concurrency practice
- Ignoring multi-region in read-heavy designs

--- quiz
Q: Which LLD question appeared in a Walmart SDE-3 report?
- *Validate a tic-tac-toe board
- Elevator
- Chess engine
- Compiler
W: Counting and win-consistency checks.

Q: LFU eviction removes…
- The newest item
- *The least frequently used item
- A random item
- The largest item
W: Ties are usually broken by recency.

--- sources
- article :: Walmart SDE-3 interview, Bengaluru 2025 :: Glassdoor :: https://www.glassdoor.co.in/Interview/Walmart-Global-Tech-Interview-E3293060-RVW89830168.htm
- article :: Walmart senior software engineer interview (7 YoE) :: LeetCode Discuss :: https://leetcode.com/discuss/post/7008972/
- article :: Walmart SWE III interview :: LeetCode Discuss :: https://leetcode.com/discuss/interview-experience/7192540

=== qualcomm-questions
blurb: What Qualcomm asks, and recent experiences: embedded and software loops with C, pointers, structs and unions, linked lists, trees and circular buffers, a bare-metal task scheduler design, OS and security questions, and a walk-in format of three technical rounds plus HR.
signals: You have a Qualcomm interview | Your role is embedded or systems software | You were asked about pointers and memory
prereq: qualcomm-guide

--- lesson
:::words
- **Bare metal**: code running directly on hardware with no operating system.
- **Circular buffer**: a fixed-size array used as a queue whose ends wrap around.
- **Union (C)**: a type whose fields share the same memory.
:::

## The problem in plain words

Qualcomm software interviews in India are closer to embedded and systems interviews than to web-scale design: C and pointers, memory, data structures you write by hand, and OS concepts.

:::eli5
A watchmaker's test: they want to see you handle tiny parts precisely, not design a skyscraper.
:::

## Questions

| Round | Reported | Practise here |
|---|---|---|
| C and data structures | Linked lists, trees, circular buffers, structs, enums, unions, pointers | [Linked lists](/learn/ll-basics), [queues and deques](/learn/queues-deques) |
| Design | A task scheduler on bare metal | [Task scheduler LLD](/design/d-lld-task-scheduler-lld) |
| OS and security | OS concepts; security concepts (Hyderabad, Dec 2025); multithreading in SystemC | [Concurrency](/learn/concurrency) |
| Behavioural | Projects and previous company | [Behavioural](/learn/behavioral) |

## Recent experiences

| When | Place | What happened | Outcome | Source |
|---|---|---|---|---|
| Jul 2025 | Mumbai | Software engineer loop | No offer (positive) | [Jointaro](https://www.jointaro.com/interviews/companies/qualcomm/experiences/software-engineer-mumbai-july-17-2025-no-offer-positive-b5f7d179) |
| Oct 2025 | Bengaluru | Walk-in embedded/software: four rounds (three technical, one HR); linked lists, circular buffer | No offer | [Jointaro](https://www.jointaro.com/interviews/companies/qualcomm/experiences/software-engineer-bengaluru-karnataka-october-1-2025-no-offer-neutral-ab3d1a6c) |
| Dec 2025 | Hyderabad | OS and security questions | Reported | [Glassdoor](https://www.glassdoor.co.in/Interview/Qualcomm-Interview-E640-RVW98754666.htm) |

Jointaro reports a pass rate around 23% for Bengaluru software engineers across 26 experiences.

--- revise
? What kind of interview is Qualcomm's software loop closest to? :: Embedded / systems: C, pointers, memory, OS.
? A design question reported at Qualcomm? :: A task scheduler on bare metal.
? Format of a Qualcomm walk-in in Bengaluru? :: Four rounds: three technical, one HR.
? Data structures often asked at Qualcomm? :: Linked lists, trees, circular buffers.

--- notes
## C
Pointers; structs, enums, unions; memory layout.
## DS
Linked lists; trees; circular buffer; bubble sort / Fibonacci basics.
## Design
Bare-metal task scheduler.
## OS
Processes, threads, memory; security (Hyderabad Dec 2025).
SystemC multithreading.
## Format
Walk-in: 3 technical + HR.
## Stats
Pass rate ~23% (Jointaro, 26 reports).
## Do
Write a circular buffer in C; pointer exercises.
## Remember
Closest to an embedded/systems loop: C, pointers, memory, OS.
Bare metal = code running on hardware with no operating system.
Circular buffer = fixed-size array used as a queue whose ends wrap around.
Union (C) = fields sharing the same memory.

--- doubts
Q: How do I design a task scheduler without an OS?
A: A loop that runs ready tasks from a priority queue or round-robin list, a timer interrupt that marks tasks ready (or preempts), task states (ready, running, blocked), and careful shared-data handling (disable interrupts briefly or use atomic flags).

Q: Do I need C++ or C?
A: Most embedded roles want C; check the posting. Know pointers and memory either way.

--- exercises
[design] Write a circular buffer interface in C and its full/empty rule.
A: `struct ring { int *buf; size_t cap, head, tail, count; };` push writes at tail and advances tail = (tail + 1) % cap; pop reads at head similarly; full when count == cap, empty when count == 0 (or keep one slot empty and compare head and tail).

--- pitfalls
- Preparing web-scale design for an embedded loop
- Weak pointer and memory basics

--- quiz
Q: A Qualcomm design question reported in India?
- A URL shortener
- *A task scheduler on bare metal
- A social feed
- A payment gateway
W: Systems-flavoured design.

Q: In C, a union's fields…
- Each get their own memory
- *Share the same memory
- Are always integers
- Cannot be pointers
W: The union is as large as its largest field.

--- sources
- article :: Qualcomm software engineer interview, Bengaluru 2025 :: Jointaro :: https://www.jointaro.com/interviews/companies/qualcomm/experiences/software-engineer-bengaluru-karnataka-october-1-2025-no-offer-neutral-ab3d1a6c
- article :: Qualcomm software engineer interview, Mumbai 2025 :: Jointaro :: https://www.jointaro.com/interviews/companies/qualcomm/experiences/software-engineer-mumbai-july-17-2025-no-offer-positive-b5f7d179
- article :: Qualcomm interview review :: Glassdoor :: https://www.glassdoor.co.in/Interview/Qualcomm-Interview-E640-RVW98754666.htm

=== broadcom-questions
blurb: Broadcom (with VMware), CrowdStrike and Cisco: what little is public about their questions, the LeetCode company-tag lists for each, and how to prepare when evidence is thin.
signals: You have a Broadcom, VMware, CrowdStrike or Cisco interview | You heard Broadcom's design round is long and hard
prereq: broadcom-guide

--- lesson
:::words
- **Thin evidence**: few public candidate reports, so lists are less reliable and your recruiter's description matters more.
:::

## The problem in plain words

These companies pay well in India but publish little about their interviews, and candidates share few details. The coding-tag lists below are the most concrete data available. Broadcom's guide page summarises what is known about the loop (hiring-manager screen, coding, a long hard system design round, a manager final).

:::eli5
Visiting a city with no guidebook: you use the map you have (the coding lists), ask locals (the recruiter), and prepare for the usual sights.
:::

## How to prepare

| Company | What to do |
|---|---|
| Broadcom (VMware) | Coding tab (VMware has more tags than Broadcom); one long system design rehearsal (60+ minutes) on infrastructure topics such as a distributed key-value store or a load balancer |
| CrowdStrike | Coding tab; security-flavoured design (an event pipeline that ingests endpoint telemetry) |
| Cisco | Coding tab; networking fundamentals (TCP, routing, load balancing) |

Practise: [distributed KV store](/design/d-kv-store), [load balancer](/design/d-load-balancer), [log aggregation](/design/d-log-aggregation).

## Recent experiences

No dated 2025–26 candidate report with specific questions surfaced for these four in this pass. That gap is real: ask your recruiter for the round list.

--- revise
? Why are these company lists less reliable? :: Few public candidate reports exist.
? What is reported about Broadcom's system design round? :: Long and hard.
? Which list has more data, Broadcom or VMware? :: VMware has more LeetCode tags.
? What design fits CrowdStrike's domain? :: An event pipeline ingesting endpoint telemetry.

--- notes
## Evidence
Thin; few candidate reports.
## Broadcom / VMware
HM screen → coding → long hard SD → manager final.
Practise infra design: KV store, load balancer.
## CrowdStrike
Security-flavoured: telemetry ingestion pipeline.
## Cisco
Networking fundamentals: TCP, routing, LB.
## Do
Use coding tags; ask recruiter for round list.
One 60-min design rehearsal.
## Remember
Thin evidence: your recruiter's description matters more than lists.
Broadcom's system design round is reported as long and hard: rehearse 60+ minutes.
VMware has more LeetCode tags than Broadcom: use them.
CrowdStrike design fit: an event pipeline ingesting endpoint telemetry.
Cisco: networking fundamentals (TCP, routing, load balancing).

--- doubts
Q: What should I trust most for these companies?
A: Your recruiter's description of the rounds, then the coding tags, then general preparation.

Q: Are these good targets at all?
A: Yes, they pay well in India; the thin public record just means preparation is more general.

--- exercises
[plan] Write the five questions to ask a Broadcom recruiter.
A: How many rounds and which types? How long is the design round, and is it HLD or LLD? Which language for coding? Is any round on-site? What does the final manager round focus on?

--- pitfalls
- Treating thin lists as complete
- Not asking the recruiter

--- quiz
Q: For companies with thin public evidence, what should you weight most?
- A random blog
- *Your recruiter's description of the rounds
- Another company's loop
- Nothing
W: Then coding tags, then general prep.

Q: Which is a fitting practice design for CrowdStrike?
- A recipe app
- *An endpoint telemetry ingestion pipeline
- A dating app
- A game leaderboard
W: Security-flavoured data pipelines.

--- sources
- article :: Company-wise LeetCode interview questions dataset :: snehasishroy (GitHub) :: https://github.com/snehasishroy/leetcode-companywise-interview-questions
- article :: India pay leaderboard :: levels.fyi :: https://www.levels.fyi/leaderboard/Software-Engineer/All-Levels/country/India/
