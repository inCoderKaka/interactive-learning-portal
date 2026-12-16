=== flipkart-questions
blurb: What Flipkart asks, and recent experiences: the machine-coding round that opens the loop (flight booking with cheapest and fewest-hop routes, conference rooms, event tickets, FoodKart, library, e-commerce billing), design rounds that mix LLD and HLD (customer-issue resolution, transport management, conference booking), and the LeetCode company-tag list.
signals: You have a Flipkart interview | You fear the machine-coding round | You were rejected for a non-extensible schema
prereq: flipkart-guide

--- lesson
:::words
- **Machine coding**: building a small working, demoable program in about 90–120 minutes in your own editor.
- **Extensible schema**: a database design that can take new kinds of data without rewriting tables.
- **Demoable**: you can run it and show the main flows working.
:::

## The problem in plain words

Flipkart's SDE-2 loop starts with machine coding, then DSA, a design round, and a hiring-manager round. Machine coding is judged on working code, edge cases, modularity and extensibility; interviewers ask why you wrote each class.

:::eli5
A cooking competition that starts with "make lunch for four in 90 minutes, and explain every pan you used", before any written test.
:::

## Questions

| Round | Reported | Practise here |
|---|---|---|
| Machine coding | Flight booking: cheapest and fewest-hop routes, a meal filter (Apr and Oct 2025); conference room booking with working code (Jul 2025); event / show tickets (Jun 2025); FoodKart in-memory food ordering; library management; e-commerce billing | [Flight booking](/design/d-lld-flight-booking), [meeting rooms](/design/d-lld-meeting-scheduler), [movie booking](/design/d-lld-movie-booking), [food ordering](/design/d-lld-food-ordering), [library](/design/d-lld-library), [cart and coupons](/design/d-lld-cart-coupons) |
| Design | Customer-care issue resolution: requirements, a simplified schema, interfaces (rejected for a non-extensible schema, Jul 2025); conference booking HLD; a transport management system (LLD and schema heavy) | [Issue resolution](/design/d-lld-issue-resolution), [support platform](/design/d-support-platform), [calendar](/design/d-calendar) |
| DSA | Mediums to hards | Coding tab below |

## Recent experiences

| When | Level | What happened | Outcome | Source |
|---|---|---|---|---|
| Apr 2025 | SDE-2, Bengaluru | Full loop | Declined offer | [Jointaro](https://www.jointaro.com/interviews/companies/flipkart/experiences/sde-2-bengaluru-april-1-2025-declined-offer-positive-38c52ed4/) |
| Apr 2025 | SDE-2 | Machine coding: flight booking, cheapest and fewest hops (a weighted directed graph), meal filter bonus | Reported | [Medium](https://medium.com/@shbhggrwl/%EF%B8%8F-machine-coding-round-flipkart-sde-ii-interview-f8b9475330c4) |
| Jun 2025 | SDE-2 | Machine coding: ticket booking for events or shows | Reported | [InterviewRecap](https://interviewrecap.com/experiences/flipkart-software-development-engineer-2-interview-experience-mbrgxgma-dg) |
| Jul 2025 | SDE-2 | Machine coding: conference room booking with bonus features; design: customer-care issue resolution | Rejected (schema not extensible) | [LeetCode](https://leetcode.com/discuss/post/7560534/) |
| 2025 | SDE-2 | Design round on a transport management system, LLD and schema focused | Reported | [Medium](https://medium.com/@nirjharr05/my-interview-experience-at-flipkart-for-sde-2-5d6db0e49533) |

**Pattern:** machine coding first and eliminatory; schemas and class choices must be explained and extensible.

--- revise
? First round in Flipkart SDE-2 loops? :: Machine coding.
? A 2025 Flipkart machine-coding question? :: Flight booking with cheapest and fewest-hop routes.
? Why was a July 2025 Flipkart candidate rejected? :: The schema in the design round wasn't extensible.
? What is machine coding judged on? :: Working demoable code, edge cases, modularity, extensibility.

--- notes
## Loop
MC → DSA → design (LLD/HLD) → HM.
## Machine coding
Flight booking (cheapest + fewest hops; meal filter).
Conference rooms; event tickets; FoodKart; library; e-com billing.
Demoable, edge cases, modular, extensible; explain each class.
## Design
Customer-care issue resolution (schema extensibility!).
Conference booking HLD; transport mgmt (LLD + schema).
## Do
3 MC questions at 90 min; schema extension drills.
## Remember
Machine coding: a small working, demoable program in about 90–120 minutes in your own editor.
Judged on working demoable code, edge cases, modularity and extensibility.
Flight booking = cheapest and fewest-hop routes over a weighted directed graph (+ meal filter bonus).
Extensible schema: takes new kinds of data without rewriting tables (a July 2025 rejection was for this).
Transport management design was LLD- and schema-heavy.
DSA rounds: mediums to hards.

--- doubts
Q: How do I make a schema extensible?
A: Separate stable entities from variable attributes (a type table plus key-value attributes, or JSON columns), avoid encoding categories as columns, and show how a new issue type or field is added without a migration of existing tables.

Q: What language should I use for machine coding?
A: The one you're fastest and cleanest in; Java is common in India. Have a project template ready (main, packages, a simple in-memory store).

--- exercises
[design] Model flight search for cheapest and fewest hops.
A: Flights are directed edges with cost and duration; cheapest = Dijkstra on cost; fewest hops = BFS (or Dijkstra on hop count with cost as a tie-breaker); a meal filter just removes edges without meals before searching. Keep a `RouteStrategy` interface so new criteria plug in.

--- pitfalls
- Non-runnable machine-coding code
- Schemas that need rewriting for a new type
- Not explaining class choices

--- quiz
Q: Which round opens Flipkart's SDE-2 loop?
- *Machine coding
- HR
- System design
- Puzzles
W: Often eliminatory.

Q: For "fewest hops" in flight booking you use…
- Dijkstra on cost
- *BFS on the route graph
- DFS without visited
- Sorting flights
W: Hops are unweighted edges.

--- sources
- article :: Flipkart SDE-II machine coding round :: Medium :: https://medium.com/@shbhggrwl/%EF%B8%8F-machine-coding-round-flipkart-sde-ii-interview-f8b9475330c4
- article :: Flipkart SDE 2 interview, July 2025 :: LeetCode Discuss :: https://leetcode.com/discuss/post/7560534/
- article :: Flipkart SDE-2 interview experiences :: interviewexperiences.in :: https://interviewexperiences.in/company/flipkart/sde-2

=== phonepe-questions
blurb: What PhonePe asks, and recent experiences: a machine-coding or LLD round (to-do app, Splitwise, product search, Battleship, issue management, notifications), HLD (quick commerce, social network), a pendency system, IRCTC seat schema, DSA and hiring-manager rounds.
signals: You have a PhonePe interview | You need PhonePe's machine-coding questions | You were rejected after machine coding
prereq: phonepe-guide

--- lesson
:::words
- **Pendency system**: tracks counts of open items (tickets, payments) grouped by hierarchical tags, e.g. city > state > country.
- **Code review after machine coding**: interviewers read your code with you and ask about choices.
:::

## The problem in plain words

PhonePe's backend loop is usually four rounds: machine coding or LLD, DSA, HLD, and hiring manager. Machine coding is about clean, modular design more than clever algorithms, and is often followed by a code review.

:::eli5
A carpentry test where they care more about straight, sturdy joints than about fancy carvings.
:::

## Questions

| Round | Reported | Practise here |
|---|---|---|
| Machine coding / LLD (90–120 min) | To-do list app; Splitwise clone; product search for e-commerce; Battleship; issue management; notification system | [To-do](/design/d-lld-todo), [Splitwise](/design/d-lld-splitwise), [product search](/design/d-lld-product-search), [Battleship](/design/d-lld-battleship), [issue resolution](/design/d-lld-issue-resolution), [notifications](/design/d-lld-notification) |
| HLD | Quick-commerce app (Jun 2025); a social network with posts and connections | [Quick commerce](/design/d-quick-commerce), [news feed](/design/d-news-feed) |
| Other design | Pendency system; DB schema for IRCTC seat booking | [Pendency](/design/d-lld-pendency), [train reservation](/design/d-lld-train-reservation) |

## Recent experiences

| When | Level | What happened | Outcome | Source |
|---|---|---|---|---|
| 2025–26 | SDE-2 backend | Four rounds: machine coding (to-do app) with a review of optimised functions, DSA, HLD, hiring manager | Reported | [LeetCode](https://leetcode.com/discuss/post/8547106/phonepe-sde-2-backend-interview-experien-vcqt/) |
| Jun 2025 | — | HLD: design a quick-commerce app | Reported | [Glassdoor](https://www.glassdoor.co.in/Interview/PhonePe-Interview-E2289138-RVW92916632.htm) |
| Oct 2025 | — | Rejected after machine coding, no further communication | Rejected | [Roundz](https://roundz.substack.com/p/interview-experience-174-phonepe-sde2) |
| 2025–26 | Backend (3–5 years) | Machine coding and design rounds | Reported | [LeetCode](https://leetcode.com/discuss/post/8538192/phonepe-backend-3-5-years-interview-expe-lrdd/) |

--- revise
? Typical PhonePe SDE-2 loop? :: Machine coding/LLD, DSA, HLD, hiring manager.
? What does PhonePe machine coding value most? :: Clean, modular design over clever algorithms.
? A 2025 PhonePe HLD question? :: A quick-commerce app.
? What is a pendency system? :: Counts of open items grouped by hierarchical tags.

--- notes
## Loop
MC/LLD → DSA → HLD → HM.
## Machine coding (90–120 min, then review)
To-do app; Splitwise; product search; Battleship; issue mgmt; notifications.
## HLD
Quick commerce (Jun 2025); social network.
## Other
Pendency system; IRCTC seat schema.
## Do
2 MC at 90 min with a self-review; pendency with tag hierarchies.
## Remember
Machine coding values clean, modular design over clever algorithms.
After machine coding, interviewers review your code with you and ask about choices.
Pendency system = counts of open items grouped by hierarchical tags (city > state > country).
IRCTC seat booking was asked as a DB schema question.
Social network HLD: posts and connections (a news feed).
One Oct 2025 candidate was rejected right after machine coding: treat it as the gate.
Four rounds in 2025–26 backend loops: machine coding, DSA, HLD, hiring manager.

--- doubts
Q: How do I build a pendency system?
A: Each item has a tag path (country/state/city); keep a trie or map of path prefix → count; increment every prefix when an item opens, decrement when it closes; queries read a prefix's count in O(depth).

Q: What happens in the code review after machine coding?
A: Interviewers ask why you chose each class and structure, look for duplication, and may ask you to add a feature live.

--- exercises
[design] Sketch a to-do app LLD in five minutes.
A: `Task` (id, title, status, due, tags, priority), `TaskRepository` interface with an in-memory implementation, `TaskService` (add, update, complete, list with filters and sort strategies), `Filter` and `Sorter` strategies, an activity log for undo or history.

--- pitfalls
- Clever but messy machine-coding code
- Not knowing why you structured classes as you did

--- quiz
Q: What does PhonePe machine coding prioritise?
- *Clean, modular, extensible code
- The shortest code
- Exotic algorithms
- UI design
W: Followed by a code review.

Q: A pendency system answers…
- *How many open items there are for any tag prefix
- Which user is logged in
- Payment fraud scores
- Search ranking
W: Counts per hierarchical tag.

--- sources
- article :: PhonePe SDE-2 backend interview, 4 rounds :: LeetCode Discuss :: https://leetcode.com/discuss/post/8547106/phonepe-sde-2-backend-interview-experien-vcqt/
- article :: PhonePe interview review :: Glassdoor :: https://www.glassdoor.co.in/Interview/PhonePe-Interview-E2289138-RVW92916632.htm
- article :: PhonePe SDE-2 interview experience :: Roundz :: https://roundz.substack.com/p/interview-experience-130-phonepe-sde2

=== razorpay-questions
blurb: What Razorpay asks, and recent experiences: machine coding (in-memory Splitwise, document search in Java, ATM, a rating system), HLD (notification service, subscriptions platform, scheduler service, design Zepto), a 2026 agentic-coding round, and the LeetCode company-tag list.
signals: You have a Razorpay interview | You need payment-flavoured HLD | You heard about an agentic coding round
prereq: razorpay-guide

--- lesson
:::words
- **Subscription billing**: charging customers automatically on a schedule (monthly fitness plan), with retries when cards fail.
- **Agentic coding round**: a round where you work with an AI coding agent and are judged on how you direct and check it.
:::

## The problem in plain words

Razorpay's loop: a screen, machine coding, HLD, and a managerial or culture round. In 2026 a candidate reported an "agentic coding" round. HLD questions are payment-adjacent: notifications, subscriptions, scheduling.

:::eli5
A payments company asks how to bill a gym's members every month without charging anyone twice.
:::

## Questions

| Round | Reported | Practise here |
|---|---|---|
| Machine coding | In-memory Splitwise; survey / document search service in Java; ATM; rating system | [Splitwise](/design/d-lld-splitwise), [product search](/design/d-lld-product-search), [ATM](/design/d-lld-atm), [ratings](/design/d-lld-ratings) |
| HLD | Notification service for many traffic types (SSE, Dec 2024); subscriptions platform on Razorpay payments (Dec 2024); scheduler with callback at a timestamp; design Zepto | [Notifications](/design/d-notification), [subscriptions](/design/d-subscriptions), [job scheduler](/design/d-job-scheduler), [quick commerce](/design/d-quick-commerce) |
| 2026 additions | HackerRank screen, machine coding, HLD, agentic coding, behavioural | [Facing each round](/learn/coding-round) |

## Recent experiences

| When | Level | What happened | Outcome | Source |
|---|---|---|---|---|
| Dec 2024 | SSE, Bangalore | Passed machine coding; HLD notification service; rejected in the managerial round (later updated to an offer in one post) | Offer (update) | [LeetCode](https://leetcode.com/discuss/post/6180241/) |
| Dec 2024 | SSE, Bangalore | HLD: subscriptions platform with recurring billing for a fitness app | Reported | [LeetCode](https://leetcode.com/discuss/post/6179716/razorpay-sse-bangalore-dec-2024-intervie-37t5/) |
| 2026 | — | HackerRank, machine coding, HLD, agentic coding, behavioural and culture fit | Reported | [Glassdoor](https://www.glassdoor.com/Interview/Razorpay-Interview-E1146550-RVW86702348.htm) |

--- revise
? Two Razorpay HLD questions from Dec 2024? :: A notification service and a subscriptions platform.
? A new round reported at Razorpay in 2026? :: Agentic coding.
? Two Razorpay machine-coding questions? :: In-memory Splitwise; ATM (also document search, rating system).
? What does a subscription platform need beyond scheduling? :: Retries for failed payments, idempotency, proration and notifications.

--- notes
## Loop
Screen → MC → HLD → managerial/culture; 2026: + agentic coding.
## MC
In-memory Splitwise; document search (Java); ATM; rating system.
## HLD
Notification service (many traffic types).
Subscriptions on Razorpay payments (fitness app).
Scheduler: run at timestamp, callback; design Zepto.
## Do
Subscription billing design; one MC at 90 min; practise directing an AI agent.
## Remember
Subscription platform needs more than scheduling: retries for failed payments, idempotency, proration, notifications.
Agentic coding round (2026): you work with an AI coding agent and are judged on directing and checking it.
Notification service must handle many traffic types (transactional vs bulk).
Scheduler: run a job at a timestamp and call back; design for missed and duplicate runs.
Managerial/culture round can still reject after strong technical rounds (Dec 2024 report).
Survey / document search service was asked in Java.

--- doubts
Q: How do I prepare for an agentic coding round?
A: Practise giving an AI agent precise tasks, reviewing every diff, running tests, and catching its mistakes out loud. The skill scored is judgement, not typing.

Q: What makes subscription billing hard?
A: Time zones and month ends, failed cards (dunning: retry schedule and notifications), plan changes mid-cycle (proration), and never charging twice (idempotency keys per billing period).

--- exercises
[design] Outline the scheduler service with callbacks.
A: Clients POST (callback URL, run-at time, payload, idempotency key); jobs stored in a database partitioned by time bucket; workers poll the current bucket (or a delay queue), lease a job, call back with retries and backoff, mark done; at-least-once delivery, so callbacks must be idempotent.

--- pitfalls
- No retry plan for failed payments
- Untested machine-coding code

--- quiz
Q: Which HLD question did a Razorpay SSE candidate get in Dec 2024?
- *A subscriptions platform with recurring billing
- A chess engine
- A video platform
- A search engine
W: Payment-adjacent design.

Q: In an agentic coding round you are mainly judged on…
- Typing speed
- *How you direct, review and verify the AI agent's work
- Memorised syntax
- UI design
W: Judgement over keystrokes.

--- sources
- article :: Razorpay SSE interview, Dec 2024 (offer) :: LeetCode Discuss :: https://leetcode.com/discuss/post/6180241/
- article :: Razorpay SSE interview, Dec 2024 :: LeetCode Discuss :: https://leetcode.com/discuss/post/6179716/razorpay-sse-bangalore-dec-2024-intervie-37t5/
- article :: Razorpay interview review :: Glassdoor :: https://www.glassdoor.com/Interview/Razorpay-Interview-E1146550-RVW86702348.htm

=== swiggy-questions
blurb: What Swiggy asks, and recent experiences: LLD and machine coding (parking lot, train booking, vehicle rental, book search, a working Splitwise in 45 minutes), HLD discussions inside long LLD rounds, DSA (shortest path with k hops), and the LeetCode company-tag list.
signals: You have a Swiggy interview | You were told the LLD expectations are high | You want Swiggy's design questions
prereq: swiggy-guide

--- lesson
:::words
- **Shortest path with k hops**: the cheapest route using at most k edges (a Bellman-Ford-style limit).
- **UML diagram**: a standard drawing of classes and how they relate.
:::

## The problem in plain words

Swiggy's 2025 reports describe high LLD expectations: working code with UML in short timeboxes, and LLD rounds that slide into HLD. DSA includes graph problems with constraints.

:::eli5
A delivery company's test where they want a working route plan drawn and coded in under an hour.
:::

## Questions

| Round | Reported | Practise here |
|---|---|---|
| LLD / machine coding | Parking lot; train ticket booking (60-minute LLD + HLD); vehicle rental; book search (full stack); a working Splitwise with UML in 45 minutes (SDE-1, Oct 2025) | [Parking lot](/design/d-lld-parking-lot), [train reservation](/design/d-lld-train-reservation), [car rental](/design/d-lld-car-rental), [product search](/design/d-lld-product-search), [Splitwise](/design/d-lld-splitwise) |
| DSA | Rotated array search; a medium subsequence problem; a hard graph: shortest path with k hops | [Bellman-Ford](/learn/bellman-ford), [state Dijkstra](/learn/state-dijkstra) |

## Recent experiences

| When | Level | What happened | Outcome | Source |
|---|---|---|---|---|
| Jun 2025 (Nov 2024 loop) | SDE-2, Java/Spring | LLD: vehicle rental | Reported | [LeetCode](https://leetcode.com/discuss/interview-experience/6836296) |
| Jul 2025 | SDE-2 | Three elimination rounds | Offer | [LeetCode](https://leetcode.com/discuss/post/7073156/) |
| 2025 | SDE-2 full stack | HLD + LLD on book search; most time on HLD | Reported | [LeetCode](https://leetcode.com/discuss/post/7143750/) |
| Oct 2025 | SDE-1 | A fully working Splitwise with UML in 45 minutes felt unrealistic | Reported | [LeetCode](https://leetcode.com/discuss/interview-experience/7278246) |
| 2025 | SDE-2 backend | Parking lot LLD; 60-minute LLD + HLD on train ticket booking; "mug up all LLD/HLD patterns" | Rejected | [LeetCode](https://leetcode.com/discuss/post/7383296/swiggy-sde-2-backend-interview-experienc-ic7h/) |

--- revise
? A Swiggy SDE-1 LLD expectation reported in Oct 2025? :: A working Splitwise with UML in 45 minutes.
? A 60-minute Swiggy LLD + HLD question? :: Train ticket booking.
? A hard Swiggy graph question? :: Shortest path with at most k hops.
? Which LLD questions recur at Swiggy? :: Parking lot, vehicle rental, Splitwise, booking systems.

--- notes
## LLD/MC
Parking lot; train booking (LLD+HLD 60 min); vehicle rental.
Book search (FS); Splitwise + UML in 45 min (SDE-1).
## DSA
Rotated array; subsequence; shortest path ≤ k hops.
## Patterns
High LLD bar; LLD slides into HLD.
## Do
Timed LLD with UML; Bellman-Ford with k limit.
## Remember
SDE-1 (Oct 2025): a fully working Splitwise with UML in 45 minutes.
Train ticket booking: 60-minute LLD + HLD combined.
Shortest path with ≤ k hops = Bellman-Ford with a k limit (or Dijkstra over (node, hops) states).
UML diagram = a standard drawing of classes and their relations.
Recurring LLD: parking lot, vehicle rental, Splitwise, booking systems.
Full-stack SDE-2: book search, with most time on HLD.
A rejected SDE-2's advice: learn all the common LLD/HLD patterns.

--- doubts
Q: How do I do shortest path with at most k hops?
A: Run Bellman-Ford for k + 1 rounds, each round relaxing from the previous round's distances only (copy the array), or Dijkstra on (node, hops used) states.

Q: How can I finish Splitwise in 45 minutes?
A: Pre-practise: User, Group, Expense with split strategies (equal, exact, percent), a balance map, and a simplify-debts step. Write UML as a quick sketch, not a full diagram.

--- exercises
[plan] Timebox a 45-minute LLD.
A: 5 min requirements, 5 min UML sketch, 25 min core code (entities, one service, two strategies), 10 min demo and one extension.

--- pitfalls
- Slow UML that eats coding time
- Forgetting the hop limit resets per round in Bellman-Ford

--- quiz
Q: Which algorithm fits shortest path with at most k edges?
- Plain Dijkstra
- *Bellman-Ford for k + 1 rounds using the previous round's distances
- DFS
- Topological sort
W: Or Dijkstra over (node, hops).

Q: What did a 2025 Swiggy SDE-1 candidate find unrealistic?
- *A working Splitwise with UML in 45 minutes
- A take-home
- No coding
- Only HR
W: High LLD bar.

--- sources
- article :: Swiggy SDE-2 backend interview (rejected) :: LeetCode Discuss :: https://leetcode.com/discuss/post/7383296/swiggy-sde-2-backend-interview-experienc-ic7h/
- article :: Swiggy SDE-1 interview, high LLD expectations :: LeetCode Discuss :: https://leetcode.com/discuss/interview-experience/7278246
- article :: Swiggy SDE 2, July 2025 (offer) :: LeetCode Discuss :: https://leetcode.com/discuss/post/7073156/

=== zomato-questions
blurb: Zomato (Eternal) and Blinkit: what's public about their questions (a referral-only SDE-2 process, Redis internals, an SDE offer in 2025, UI rounds), domain designs worth practising (food and grocery delivery), and the LeetCode company-tag list.
signals: You have a Zomato or Blinkit interview | You were asked why Redis is fast | You need food-delivery design practice
prereq: zomato-guide

--- lesson
:::words
- **Eternal**: Zomato's parent company name since 2025 (Zomato, Blinkit, District, Hyperpure).
- **In-memory store**: a database that keeps data in RAM, like Redis.
:::

## The problem in plain words

Zomato's public record is thin. Recent SDE-2 hiring was reported as referral-only, and specific questions are rarely named. Practise its domain (delivery, quick commerce) and the backend fundamentals it probes (Redis, caching).

:::eli5
A restaurant that rarely lets diners into the kitchen: you prepare by learning how kitchens like it usually run.
:::

## Questions

| Topic | Reported or domain | Practise here |
|---|---|---|
| Fundamentals | "Why is Redis extremely fast?" (SDE-2, Nov 2025) | [Caching](/learn/caching) |
| Domain design | Food and grocery delivery (Zomato, Blinkit) | [Quick commerce](/design/d-quick-commerce), [food ordering](/design/d-lld-food-ordering) |
| UI roles | SDE-1 UI interview | Coding tab below |

## Recent experiences

| When | Level | What happened | Source |
|---|---|---|---|
| 2025 | SDE | Loop write-up ending in an offer | [LeetCode](https://leetcode.com/discuss/interview-experience/7206483) |
| Nov 2025 | SDE-2 | Applications through employee referrals only; a Redis-internals question | [LeetCode](https://leetcode.com/discuss/post/7573378/) |
| 2025–26 | SDE-1 UI | UI interview write-up | [LeetCode](https://leetcode.com/discuss/post/8359475/zomato-sde-1-ui-interview-experience-by-84krj/) |

--- revise
? How were Zomato SDE-2 applications taken in Nov 2025? :: Through employee referrals only.
? A fundamentals question reported at Zomato? :: Why is Redis extremely fast?
? Why is Redis fast? :: Data in memory, simple data structures, a single-threaded event loop with no locks, and efficient I/O multiplexing.
? Zomato's parent company name since 2025? :: Eternal.

--- notes
## Evidence
Thin; few named questions.
## Reported
SDE-2 Nov 2025: referral-only; "why is Redis fast?".
SDE offer 2025; SDE-1 UI round.
## Domain
Food delivery; quick commerce (Blinkit).
## Redis fast because
In-memory; simple structures; single-threaded event loop; epoll multiplexing; no disk on reads.
## Do
Get a referral; caching fundamentals; one delivery design.
## Remember
Nov 2025 SDE-2 applications: employee referrals only.
Eternal = Zomato's parent since 2025 (Zomato, Blinkit, District, Hyperpure).
In-memory store: data kept in RAM, like Redis.
Practise one delivery design: food ordering or quick commerce (Blinkit).
SDE-1 UI roles get a UI interview.
Evidence is thin: few named questions, so prepare fundamentals broadly.

--- doubts
Q: How do I get a referral for Zomato?
A: See the referrals page: reach engineers on the team you want with a short, specific note and your resume. A referral is reported as required for some roles.

Q: What design should I practise?
A: Quick commerce or food delivery: order placement, restaurant or dark-store inventory, rider assignment, live tracking.

--- exercises
[say] Explain why Redis is fast in 30 seconds.
A: It keeps everything in RAM, uses simple, efficient data structures, and runs commands on a single thread with an event loop, so there are no locks or context switches; network I/O is multiplexed, and persistence happens in the background.

--- pitfalls
- Applying without a referral when referrals are required
- Ignoring backend fundamentals

--- quiz
Q: Which is a main reason Redis is fast?
- It writes every command to disk first
- *Data lives in memory and commands run on a single-threaded event loop
- It uses many locks
- It compresses everything
W: No locks, no disk on the read path.

Q: Recent Zomato SDE-2 applications were reported as…
- Open to all
- *Referral-only
- Campus only
- Closed
W: Get a referral.

--- sources
- article :: Zomato (Eternal) SDE interview, offer (2025) :: LeetCode Discuss :: https://leetcode.com/discuss/interview-experience/7206483
- article :: Zomato SDE-2 interview experience :: LeetCode Discuss :: https://leetcode.com/discuss/post/7573378/

=== meesho-questions
blurb: What Meesho asks, and recent experiences: machine coding first (four cart features in 60 minutes, a Facebook-style message system), HLD and LLD discussion rounds for senior roles, a 60-minute LLD round for SDE-1, and the LeetCode company-tag list.
signals: You have a Meesho interview | You need Meesho's machine-coding questions
prereq: meesho-guide

--- lesson
:::words
- **Feature-by-feature machine coding**: building several small features of one system in a timebox (add to cart, remove, apply coupon, checkout).
:::

## The problem in plain words

Meesho's loops start with machine coding, then design discussions for senior roles. Reports describe building several cart features in an hour and a messaging system in machine coding.

:::eli5
A test where you build four rooms of a house in an hour; each room must actually have a working door.
:::

## Questions

| Round | Reported | Practise here |
|---|---|---|
| Machine coding | Four cart features from scratch in 60 minutes, starting with add-to-cart (Mar 2025); a Facebook-style message system (SDE-2) | [Cart and coupons](/design/d-lld-cart-coupons), [pub/sub broker](/design/d-lld-pub-sub) |
| LLD | A 60-minute LLD round (SDE-1 backend, May 2025) | [LLD chapter](/learn/lld-framework) |
| HLD + LLD discussion | Second round for SDE-3 after machine coding | [System design](/learn/hld-framework) |

## Recent experiences

| When | Level | What happened | Source |
|---|---|---|---|
| Mar 2025 | Off-campus | Four cart features from scratch in 60 minutes | [Naukri Code360](https://www.naukri.com/code360/interview-experiences/meesho/meesho-interview-experience-off-campus-mar-2025) |
| May 2025 | SDE-1 backend | A 60-minute LLD round | [LeetCode](https://leetcode.com/discuss/interview-experience/6788633) |
| 2025 | SDE-2 | Rejected at several companies, Meesho included | [LeetCode](https://leetcode.com/discuss/post/7423270/kotakatlassianripplingmotivepaypay-japan-9vmh/) |

--- revise
? A 2025 Meesho machine-coding task? :: Four cart features from scratch in 60 minutes.
? A Meesho SDE-2 machine-coding question? :: A Facebook-style message system.
? What follows machine coding for Meesho SDE-3? :: HLD and LLD discussion.
? How long was a 2025 Meesho SDE-1 LLD round? :: 60 minutes.

--- notes
## MC
Cart: 4 features / 60 min (Mar 2025).
Facebook message system (SDE-2).
## LLD
60-min LLD (SDE-1, May 2025).
## Senior
MC → HLD + LLD discussion (SDE-3).
## Do
Cart with coupons in 60 min; messaging with pub/sub.
Timebox features: get each one working before the next.
Keep an in-memory repository pattern ready.
## Remember
Feature-by-feature machine coding: several small features of one system in a timebox (add, remove, coupon, checkout).
Mar 2025: four cart features from scratch in 60 minutes, starting with add-to-cart.
SDE-2 machine coding: a Facebook-style message system.
SDE-3: machine coding, then an HLD + LLD discussion.
SDE-1 backend (May 2025): a 60-minute LLD round.

--- doubts
Q: How do I fit four features in 60 minutes?
A: Agree the data model first (Cart, Item, Product, Coupon), get feature 1 working end to end, then add each feature with a tiny demo. Don't polish early.

Q: Does Meesho ask DSA?
A: Yes, usually alongside; machine coding is the distinctive part.

--- exercises
[plan] Split 60 minutes across four cart features.
A: 8 min model and interfaces; 12 min add/remove items; 12 min totals with tax; 15 min coupons (strategy per coupon type, validity rules); 8 min checkout with stock check; 5 min demo.

--- pitfalls
- Building all features half-way
- No working demo at the end

--- quiz
Q: In Meesho's feature-by-feature machine coding, the best order is…
- *Get one feature fully working, then add the next
- Write all classes first, test at the end
- Start with the hardest
- Skip the model
W: Working increments beat half-done features.

Q: Which Meesho question needs a publish–subscribe design?
- Cart totals
- *A Facebook-style message system
- Coupon validation
- Tax calculation
W: Messages fan out to subscribers.

--- sources
- article :: Meesho interview, off-campus Mar 2025 :: Naukri Code360 :: https://www.naukri.com/code360/interview-experiences/meesho/meesho-interview-experience-off-campus-mar-2025
- article :: Meesho SDE-1 backend interview, May 2025 :: LeetCode Discuss :: https://leetcode.com/discuss/interview-experience/6788633

=== cred-questions
blurb: CRED: what's public about its interviews (a roughly two-hour onsite design and LLD round in a December 2025 SDE-2 loop), the domain designs worth practising (payments, rewards, credit-card bill payments), and the LeetCode company-tag list. Evidence is thin.
signals: You have a CRED interview | You were told about a long onsite design round
prereq: cred-guide

--- lesson
:::words
- **Rewards ledger**: an account of points or coins earned and spent, kept like money.
:::

## The problem in plain words

CRED's public record is very thin. A December 2025 SDE-2 candidate described a face-to-face design and LLD round of about two hours at CRED's office, without naming the problem. Practise payment and rewards designs at LLD depth.

:::eli5
A club that tells you the tryout is long and in person but not what the drills are: train stamina and fundamentals.
:::

## Questions

| Topic | Reported or domain | Practise here |
|---|---|---|
| Design + LLD (~2 h, onsite) | Problem not named (SDE-2, Dec 2025) | [Payments](/design/d-payment), [wallet and ledger](/design/d-wallet-ledger) |
| Domain | Credit-card bill payments, rewards, cashback | [Payment library LLD](/design/d-lld-payment-gateway) |

## Recent experiences

| When | Level | What happened | Outcome | Source |
|---|---|---|---|---|
| Dec 2025 | SDE-2 | Design + LLD round face to face at the office, about 2 hours | Rejected | [LeetCode](https://leetcode.com/discuss/post/7463243/sde-2-interview-experience-at-cred-rejec-f9vq/) |
| Nov 2024 | 0–2 years | Interview write-up | Reported | [Naukri Code360](https://www.naukri.com/code360/interview-experiences/cred/interview-experience-nov-2024-exp-0-2-years) |

--- revise
? How long was CRED's design + LLD round in Dec 2025? :: About two hours, face to face at the office.
? What should you practise for CRED given thin evidence? :: Payments and rewards designs at LLD depth.
? What is a rewards ledger? :: An account of points earned and spent, kept like money.
? Was the CRED Dec 2025 problem named? :: No.

--- notes
## Evidence
Very thin.
## Reported
SDE-2 Dec 2025: design + LLD, ~2 h, onsite; rejected.
Nov 2024: 0–2 years write-up.
## Domain
Credit-card bill payments; rewards; cashback.
## Do
Payment flows with idempotency; rewards ledger LLD.
Two-hour stamina: a long mock.
Ask recruiter for round topics.
## Remember
Rewards ledger = points earned and spent, kept like money (append entries, never edit balances).
Dec 2025 SDE-2: design + LLD face to face at the office, about 2 hours; problem not named.
Domain: credit-card bill payments, rewards, cashback.
Evidence is very thin: practise payments and rewards designs at LLD depth.
Idempotency: a retried payment must never charge twice.

--- doubts
Q: How do I prepare for a two-hour design round?
A: Do one full-length mock: requirements, classes, code for the core, then scale and failure handling. Practise keeping energy and structure for two hours.

Q: Should I expect DSA too?
A: Likely in other rounds; check the guide page and ask the recruiter.

--- exercises
[design] Model a rewards ledger.
A: Every earn or spend is an immutable entry (user, amount, reason, reference id, time); balance = sum, cached and updated in the same transaction; idempotency on reference id; expiring points need lots (earned batches) consumed oldest-first.

--- pitfalls
- Storing only a balance with no history
- No stamina practice for long rounds

--- quiz
Q: What should a rewards system store besides the balance?
- Nothing
- *An immutable history of earn and spend entries
- Only the last transaction
- Screenshots
W: Like a money ledger.

Q: A CRED SDE-2 design round in Dec 2025 lasted about…
- 15 minutes
- *Two hours
- A day
- 5 minutes
W: Face to face at the office.

--- sources
- article :: CRED SDE-2 interview (rejected), Dec 2025 :: LeetCode Discuss :: https://leetcode.com/discuss/post/7463243/sde-2-interview-experience-at-cred-rejec-f9vq/
- article :: CRED interview experience, Nov 2024 :: Naukri Code360 :: https://www.naukri.com/code360/interview-experiences/cred/interview-experience-nov-2024-exp-0-2-years

=== india-startups-questions
blurb: Groww, Zepto, Dream11 and Juspay: Groww's stock-broker machine coding with order matching and partial fills, Dream11's lineup notifications, leaderboard and wallet designs, Zepto's DSA-heavy SDE-2 rounds and React machine coding, and each company's LeetCode tags.
signals: You have a Groww, Zepto, Dream11 or Juspay interview | You need order-matching practice | You need fantasy-sports design
prereq: india-startups-guide

--- lesson
:::words
- **Order matching**: pairing buy and sell orders at compatible prices.
- **Partial fill**: an order filled in pieces when no single counter-order is large enough.
- **Fantasy sports**: users pick real players before a match; points follow real performance.
:::

## The problem in plain words

These four companies ask questions shaped by their products: a stock broker (Groww), quick commerce (Zepto), fantasy sports (Dream11) and payments (Juspay). Public reports are few but specific.

:::eli5
Each shop asks you to fix the thing it sells: the bicycle shop asks about gears, the bakery about ovens.
:::

## Questions

| Company | Reported | Practise here |
|---|---|---|
| Groww | Machine coding: a stock broker that matches buy and sell orders with partial fills (SDE-2); Splitwise (older) | [Order matching LLD](/design/d-lld-order-matching), [brokerage](/design/d-brokerage) |
| Dream11 | Lineup notifications sent 30 minutes before a match; leaderboard; digital wallet (SDE-2) | [Fantasy sports](/design/d-fantasy-sports), [leaderboard](/design/d-leaderboard), [wallet](/design/d-wallet-ledger) |
| Zepto | DSA (knapsack, next permutation) in SDE-2 (Mar 2025); React machine coding | [Quick commerce](/design/d-quick-commerce), [knapsack](/learn/knapsack-01) |
| Juspay | No named questions found; payments domain | [Payments](/design/d-payment) |

## Recent experiences

| When | Company | What happened | Source |
|---|---|---|---|
| Apr 2025 | Groww SDE-II, Bengaluru | Loop write-up | [LeetCode](https://leetcode.com/discuss/post/6683943/) |
| Jul 2025 | Groww SDE-II, Bengaluru | Loop write-up | [LeetCode](https://leetcode.com/discuss/post/7046387/groww-sde-ii-bengaluru-july25-by-anonymo-sqwx/) |
| 2026 | Groww SDE-2 | Machine coding: stock broker with order matching and partial fills | [LeetCode](https://leetcode.com/discuss/post/8021077/sde2-groww-interview-experience-by-_blac-btqn/) |
| Mar 2025 | Zepto SDE-2 | Common LeetCode questions (knapsack, next permutation) | [Glassdoor](https://www.glassdoor.co.in/Interview/Zepto-India-Interview-E5917945-RVW96838882.htm) |
| — | Dream11 SDE-2 | Lineup notifications 30 minutes before a match; others got leaderboard and wallet | [GeeksforGeeks](https://www.geeksforgeeks.org/dream11-interview-experience-for-sde-2/amp/) |

--- revise
? Groww's machine-coding question? :: A stock broker matching buy and sell orders with partial fills.
? Three Dream11 design questions? :: Lineup notifications 30 minutes before a match, leaderboard, digital wallet.
? Zepto SDE-2 DSA questions in Mar 2025? :: Knapsack and next permutation.
? What is a partial fill? :: An order filled in pieces by several counter-orders.

--- notes
## Groww
MC: stock broker, order matching, partial fills.
Splitwise (older).
## Dream11
Lineup notifications T−30 min; leaderboard; wallet.
## Zepto
SDE-2 DSA: knapsack, next permutation; React MC.
## Juspay
No named questions; payments domain.
## Do
Order book with price-time priority; scheduled mass notifications.
## Remember
Order matching: pair buy and sell orders at compatible prices.
Partial fill: an order filled in pieces by several counter-orders.
Price-time priority: best price first; at the same price, earliest order first.
Fantasy sports: users pick real players before a match; points follow real performance.
Dream11 lineup notification: millions of messages at T−30 min, so pre-compute audiences and fan out ahead.
Zepto SDE-2 (Mar 2025): knapsack and next permutation; React machine coding for frontend roles.

--- doubts
Q: How do I match orders with partial fills?
A: Keep buy orders in a max-heap by price (then time) and sells in a min-heap; while the best buy ≥ best sell, trade the smaller quantity at the resting order's price, reduce both, and pop any order that reaches zero.

Q: How do you send millions of notifications exactly 30 minutes before a match?
A: Precompute recipients per match; at T−30 a scheduler fans out batches through a queue to many workers; rate-limit per provider; dedupe by (user, match).

--- exercises
[design] Write the core loop of order matching.
A: On a new buy: while sells exist and best sell price ≤ buy price and buy qty > 0: q = min(buy qty, sell qty); record trade at sell price; reduce both; pop the sell if empty. If buy qty remains, add it to the buy book. Mirror for sells.

--- pitfalls
- Ignoring time priority at equal prices
- Sending all notifications from one process

--- quiz
Q: Which data structure suits an order book's best price?
- A plain list
- *Heaps (or sorted maps) by price, then time
- A stack
- A queue only
W: Fast access to the best bid and ask.

Q: Dream11's lineup notifications go out…
- *30 minutes before a match
- After the match
- Weekly
- Randomly
W: A scheduled mass fan-out.

--- sources
- article :: Groww SDE-2 interview experience :: LeetCode Discuss :: https://leetcode.com/discuss/post/8021077/sde2-groww-interview-experience-by-_blac-btqn/
- article :: Dream11 interview experience for SDE-2 :: GeeksforGeeks :: https://www.geeksforgeeks.org/dream11-interview-experience-for-sde-2/amp/
- article :: Zepto India interview review :: Glassdoor :: https://www.glassdoor.co.in/Interview/Zepto-India-Interview-E5917945-RVW96838882.htm

=== india-ai-labs-questions
blurb: Sarvam AI and Indian AI labs: what their ML engineer interviews ask (transformers in depth, the lab's speech models, little or no DSA), practice designs (voice assistants, LLM serving, fine-tuning), and the roles hiring (inference, agents, forward-deployed engineers).
signals: You have a Sarvam AI interview | Your ML interview has no DSA but deep transformer questions | You're applying as a forward-deployed engineer
prereq: india-ai-labs

--- lesson
:::words
- **Forward-deployed engineer**: an engineer who works directly with customers to build solutions on the company's models.
- **ASR / TTS**: automatic speech recognition (speech to text) and text-to-speech.
:::

## The problem in plain words

Reports say Sarvam's ML interviews have little or no DSA and go deep on transformers and the lab's own speech models. The practice here is ML depth and AI system design, not LeetCode.

:::eli5
A music school's audition that skips scales and asks you to explain how the school's own orchestra plays.
:::

## Questions

| Topic | Reported or role-based | Practise here |
|---|---|---|
| ML depth | Transformers in depth; the lab's speech models; no DSA (Blind, reported offer) | [Transformers](/learn/ai-transformers), [attention](/design/d-mlc-attention) |
| Design | Voice agents; inference serving; fine-tuning (open roles) | [Voice assistant](/design/d-gen-voice-assistant), [LLM serving](/design/d-gen-llm-serving), [fine-tuning platform](/design/d-gen-finetune-platform) |
| Forward-deployed | Building customer solutions on models | [Enterprise RAG](/design/d-ai-docs-assistant) |

## Recent experiences

| When | What happened | Source |
|---|---|---|
| 2025–26 | "Sarvam's AI interviews have no DSA and still offered 84 LPA" | [Blind](https://www.teamblind.com/post/sarvams-ai-interviews-have-no-dsa-and-still-offered-84-lpa-instead-l86l5tp0) |
| 2026 | Open roles across inference, agents and forward-deployed engineering in Bengaluru | [CareerIndia](https://www.careerindia.com/news/sarvam-ai-careers-2026-open-engineering-roles-bengaluru-application-guide-011-68035.html) |

--- revise
? What do Sarvam ML interviews reportedly skip? :: DSA.
? What do they go deep on? :: Transformers and the lab's own speech models.
? What is a forward-deployed engineer? :: An engineer building customer solutions on the company's models.
? Three design areas to practise for an Indian AI lab? :: Voice agents, inference serving, fine-tuning.

--- notes
## Sarvam
No DSA (reported); transformers in depth; own speech models.
Roles: inference, agents, forward-deployed (Bengaluru, 2026).
## Practise
Transformer maths; attention code; KV cache.
Voice assistant; LLM serving; fine-tuning platform.
## Do
Read the lab's model papers and blog posts.
Explain ASR and TTS pipelines.
## Remember
Sarvam ML interviews reportedly skip DSA and go deep on transformers and their own speech models.
Forward-deployed engineer: builds customer solutions on the company's models.
ASR = speech to text; TTS = text to speech.
Design areas to practise: voice agents, inference serving, fine-tuning platforms.
Coding to expect: attention from scratch and a KV cache.
Open roles (2026, Bengaluru): inference, agents, forward-deployed engineering.

--- doubts
Q: Should I skip DSA entirely for AI labs?
A: Not entirely: other Indian ML loops (e-commerce) still test SQL, Pandas and DSA. For Sarvam specifically, reports say DSA was absent.

Q: How deep on transformers?
A: Derive attention, explain positional encodings, KV caching, training tricks and where time goes in inference.

--- exercises
[say] Explain why a KV cache speeds up generation.
A: Each new token's attention needs keys and values for all previous tokens; recomputing them every step is quadratic work. Caching them means each step computes K and V only for the new token, so generation is linear per token, at the cost of memory that grows with context length.

--- pitfalls
- Shallow transformer knowledge
- Not reading the lab's own work

--- quiz
Q: What do reports say Sarvam's ML interviews lack?
- *DSA rounds
- ML questions
- Interviews
- Pay
W: Depth on transformers instead.

Q: A KV cache saves…
- Disk space
- *Recomputing keys and values for earlier tokens at each step
- Training time only
- Network bandwidth
W: At the cost of memory.

--- sources
- article :: Sarvam's AI interviews have no DSA :: Blind :: https://www.teamblind.com/post/sarvams-ai-interviews-have-no-dsa-and-still-offered-84-lpa-instead-l86l5tp0
- article :: Sarvam AI careers 2026 :: CareerIndia :: https://www.careerindia.com/news/sarvam-ai-careers-2026-open-engineering-roles-bengaluru-application-guide-011-68035.html
- article :: Sarvam AI interview guide :: techinterview.org :: https://www.techinterview.org/post/3233477952/sarvam-ai-interview-guide/
