=== tower-questions
blurb: What Tower Research asks software engineers, and recent experiences: hour-long live C++ coding with a working engineer, C++ internals (virtual destructors, const, the memory model), OS, caches and networking (TCP vs UDP, multicast), low-latency prompts like a market-data feed handler, and its LeetCode tags.
signals: You have a Tower Research interview | You're a C++ engineer moving to trading | You were asked about multicast or cache lines
prereq: tower-guide

--- lesson
:::words
- **Market-data feed handler**: the program that receives an exchange's price updates (often over UDP multicast) and turns them into an in-memory order book, as fast as possible.
- **Multicast**: one network packet delivered to many subscribers at once.
- **Cache line**: the 64-byte block a CPU loads from memory at a time; data layout around it decides speed.
:::

## The problem in plain words

Tower's engineering screens are live C++ coding for about an hour with a working engineer, plus questions on how C++, the CPU, memory and the network actually behave. Generic LeetCode practice isn't enough; you need systems depth.

:::eli5
A Formula 1 team asks mechanics how the engine works inside, not just how to drive.
:::

## Questions

| Topic | Reported (guides and candidates) | Practise here |
|---|---|---|
| Live C++ coding | About an hour each with a working engineer | Coding tab below |
| C++ internals | Virtual destructors, const correctness, the memory model | [Concurrency](/learn/concurrency) |
| Systems | OS, virtual memory, CPU caches, TCP vs UDP, multicast | [Networking](/learn/networking) |
| Low-latency design | A market-data feed handler | [Trade feed](/design/d-trade-feed), [order gateway](/design/d-order-gateway) |

## Recent experiences

| When | Place | What happened | Source |
|---|---|---|---|
| 2024 | Gurgaon | Interview reviews | [Glassdoor](https://www.glassdoor.ie/Interview/Tower-Research-Capital-Interview-E143628-RVW88872855.htm) |
| 2025–26 | — | Live C++ screens; low-latency feed handler prompts (guide summary of candidate reports) | [techinterview.org](https://www.techinterview.org/post/3233476792/how-tower-research-capital-interviews-engineers/) |
| 2025 | — | Tower's own CppCon AMA: C++ powers its most latency-sensitive systems (market data, execution, infrastructure) | [Tower Research](https://tower-research.com/ask-tower-anything-questions-and-answers-for-quants-engineers-and-other-prospective-employees/) |

--- revise
? What format are Tower's engineering screens? :: Live C++ coding for about an hour with a working engineer.
? Three C++ internals Tower asks about? :: Virtual destructors, const correctness, the memory model.
? A low-latency design prompt at Tower? :: A market-data feed handler.
? Why does multicast matter in trading? :: Exchanges send market data to many subscribers at once over UDP multicast.

--- notes
## Screens
Live C++, ~1 h each, working engineer.
## C++
Virtual destructors; const; memory model; move semantics.
## Systems
OS, virtual memory, CPU caches (64-byte lines), TCP vs UDP, multicast.
## Design
Market-data feed handler → order book.
## Do
Write a lock-free SPSC queue; explain false sharing.
Practise C++ without an IDE.
Know std containers' costs.
## Remember
Feed handler: receives an exchange's price updates (often UDP multicast) and builds an in-memory order book, fast.
Multicast: one packet delivered to many subscribers at once.
Cache line: the 64-byte block a CPU loads at a time; data layout around it decides speed.
False sharing: two threads writing different variables on the same cache line slow each other down.
Tower's own CppCon AMA: C++ runs its most latency-sensitive systems.

--- doubts
Q: Why would a base class need a virtual destructor?
A: If you delete a derived object through a base pointer, without a virtual destructor only the base part is destroyed: undefined behaviour and leaks.

Q: What is false sharing?
A: Two threads write different variables that sit on the same cache line, so the line bounces between cores; pad or separate hot variables.

--- exercises
[design] Outline a market-data feed handler.
A: Receive UDP multicast on a pinned thread with kernel-bypass if available; parse binary messages without allocation; detect sequence gaps and request retransmission or snapshot recovery; apply updates to a per-symbol order book in cache-friendly arrays; publish to strategies through a lock-free ring buffer; measure latency per stage.

--- pitfalls
- Practising only in Python
- No idea of cache behaviour

--- quiz
Q: Deleting a derived object through a base pointer without a virtual destructor…
- Is always fine
- *Is undefined behaviour: only the base part is destroyed
- Throws an exception
- Calls both destructors
W: Make base destructors virtual.

Q: How do exchanges usually send market data?
- Email
- *UDP multicast
- HTTP polling
- FTP
W: One packet to many subscribers.

--- sources
- article :: How Tower Research interviews low-latency engineers :: techinterview.org :: https://www.techinterview.org/post/3233476792/how-tower-research-capital-interviews-engineers/
- article :: Ask Tower anything (CppCon AMA) :: Tower Research Capital :: https://tower-research.com/ask-tower-anything-questions-and-answers-for-quants-engineers-and-other-prospective-employees/
- article :: Tower Research Capital interview reviews :: Glassdoor :: https://www.glassdoor.ie/Interview/Tower-Research-Capital-Interview-E143628-RVW88872855.htm

=== graviton-questions
blurb: What Graviton Research asks, and recent experiences: deep C++ and OS questions (memory management, const), competitive-programming-style coding, a 2026 SWE write-up, and its LeetCode tags.
signals: You have a Graviton interview | You were grilled on C++ memory management
prereq: graviton-guide

--- lesson
:::words
- **Memory management (C++)**: who allocates and frees memory (new/delete, smart pointers, RAII) and what it costs.
- **RAII**: tying a resource's lifetime to an object, so it's released automatically when the object goes away.
:::

## The problem in plain words

Graviton reports stress C++ and OS depth. Expect to explain what your code does in memory, and to solve algorithmic problems quickly.

:::eli5
A watch company asks how each gear turns, not just what time it shows.
:::

## Questions

| Topic | Reported | Practise here |
|---|---|---|
| C++ and OS | Memory management, const variables, deep OS concepts (Chennai, Nov 2025) | [Concurrency](/learn/concurrency) |
| Coding | Competitive-programming style | Coding tab below |
| Design | Low-latency components | [Order matching LLD](/design/d-lld-order-matching) |

## Recent experiences

| When | Place | What happened | Source |
|---|---|---|---|
| Nov 2025 | Chennai | Grilled on C++ and OS: memory management, const | [Glassdoor](https://www.glassdoor.ie/Interview/Graviton-Research-Capital-Interview-E1494670-RVW86056848.htm) |
| 2026 | — | SWE interview, round by round | [LeetCode](https://leetcode.com/discuss/post/7650317/graviton-swe-interview-experience-round-v8qt2/) |

--- revise
? What did a Nov 2025 Graviton candidate get grilled on? :: C++ and OS: memory management and const.
? What is RAII? :: Tying a resource's lifetime to an object so it's freed automatically.
? Coding style at Graviton? :: Competitive-programming style.
? Why avoid allocation on a hot path? :: Allocations are slow and unpredictable; preallocate or use pools.

--- notes
## Reported
Nov 2025 Chennai: C++/OS deep: memory mgmt, const.
2026 SWE round-by-round write-up.
## C++
RAII; smart pointers; const correctness; move semantics.
## OS
Virtual memory; scheduling; syscalls.
## Do
Explain unique_ptr vs shared_ptr costs.
Preallocate on hot paths.
CP-style timed practice.
## Remember
RAII: a resource's lifetime tied to an object, freed automatically when it goes away.
Avoid allocation on hot paths: slow and unpredictable; preallocate or use pools.
unique_ptr: single owner, no overhead; shared_ptr: reference count (atomic) costs.
Nov 2025 Chennai: grilled on memory management and const.
Coding is competitive-programming style.

--- doubts
Q: unique_ptr or shared_ptr?
A: unique_ptr by default (zero overhead, single owner); shared_ptr only for real shared ownership, since it adds an atomic reference count.

Q: What does const do for performance?
A: Mostly correctness and intent; it can enable optimisations, but its main value is preventing accidental writes.

--- exercises
[say] Explain a memory leak and how RAII prevents it.
A: A leak happens when allocated memory is never freed, e.g. an early return skips delete. With RAII the memory is owned by an object (a smart pointer) whose destructor frees it on every exit path, including exceptions.

--- pitfalls
- Raw new/delete everywhere
- Weak OS fundamentals

--- quiz
Q: Which smart pointer has no reference-counting overhead?
- shared_ptr
- *unique_ptr
- weak_ptr
- auto_ptr
W: A single owner.

Q: RAII frees a resource when…
- The program exits
- *The owning object goes out of scope
- You call a GC
- Never
W: Destructors run on every exit path.

--- sources
- article :: Graviton interview review, Nov 2025 :: Glassdoor :: https://www.glassdoor.ie/Interview/Graviton-Research-Capital-Interview-E1494670-RVW86056848.htm
- article :: Graviton SWE interview experience (2026) :: LeetCode Discuss :: https://leetcode.com/discuss/post/7650317/graviton-swe-interview-experience-round-v8qt2/

=== quadeye-questions
blurb: Quadeye: what's public about its software and trading-technology interviews (thin), how to prepare like for other HFT firms (C++, OS, algorithms, low-latency design), and where to look for more.
signals: You have a Quadeye interview | You're applying to Quadeye's graduate trading technology role
prereq: quadeye-guide

--- lesson
:::words
- **Trading technology engineer**: Quadeye's name for engineers who build trading systems alongside researchers.
:::

## The problem in plain words

Quadeye has almost no public interview record and is not in the LeetCode company-tag dataset. Prepare as for other India HFT firms (Tower, Graviton): C++ depth, OS, competitive-style algorithms and low-latency design.

:::eli5
A club with no published tryout: train for the tryouts of similar clubs.
:::

## How to prepare

| Topic | Practise here |
|---|---|
| Algorithms (competitive style) | [Range queries](/learn/range-queries), [advanced graphs](/learn/advanced-graphs) |
| C++ and OS | [Concurrency](/learn/concurrency) |
| Low-latency design | [Trade feed](/design/d-trade-feed), [order matching](/design/d-lld-order-matching) |

## Recent experiences

No dated 2025–26 candidate account with questions surfaced in this pass. Glassdoor's Quadeye page has older reviews.

--- revise
? How much public interview data exists for Quadeye? :: Very little; it's not in the LeetCode tag dataset.
? How should you prepare for Quadeye? :: Like other India HFT firms: C++, OS, competitive algorithms, low-latency design.
? Where can you look for older reviews? :: Glassdoor's Quadeye page.
? Name a low-latency design to practise. :: A market-data feed / order book.

--- notes
## Evidence
Thin; no LC tag data.
## Prepare like Tower/Graviton
C++ depth; OS; CP-style algorithms.
Low-latency: feed handler, order book.
## Do
Timed CP problems; C++ internals revision.
Ask recruiter for round list.
## Remember
Very little public data: not in the LeetCode tag dataset; check Glassdoor for older reviews.
Prepare like other India HFT firms: C++, OS, competitive algorithms, low-latency design.
Trading technology engineer: builds trading systems alongside researchers.
Design to practise: a market-data feed and order book.
Algorithms to drill: range queries, advanced graphs.
Revise C++ internals and concurrency.
Ask the recruiter for the round list.

--- doubts
Q: Is it risky to prepare from other firms' patterns?
A: A little, but HFT firms test similar things. Ask the recruiter what the rounds are.

Q: Does Quadeye hire freshers?
A: Its graduate trading technology role targets graduates; see the guide page.

--- exercises
[plan] A one-week HFT-style prep.
A: Daily: two competitive-style problems (60 min), 30 min C++ internals, 30 min OS; mid-week: design a feed handler; end of week: a mock with C++ questions.

--- pitfalls
- Assuming FAANG-style prep is enough

--- quiz
Q: Why prepare for Quadeye like Tower or Graviton?
- *Little public data exists, and HFT firms test similar skills
- Quadeye said so
- They are the same company
- No reason
W: Similar C++, OS and algorithm depth.

Q: Which topic matters most for HFT engineering interviews?
- CSS
- *C++ and systems depth
- Product sense
- Marketing
W: Plus algorithms.

--- sources
- article :: Quadeye interview reviews :: Glassdoor :: https://www.glassdoor.com/Interview/Quadeye-Interview-Questions-E1911352.htm
- article :: Quadeye graduate trading technology engineer :: myinternships :: https://myinternships.in/job/quadeye-is-hiring-graduate-trading-technology-and-research-engineer-gurugram-8d5652

=== citadel-questions
blurb: What Citadel and Citadel Securities ask, and recent experiences: the firm's own description (system design, code quality, decisions under constraints), a coached candidate's order-book matching engine and pricing engine, real-time and reliability-heavy prompts, and its LeetCode tags.
signals: You have a Citadel or Citadel Securities interview | You need matching-engine practice
prereq: citadel-guide

--- lesson
:::words
- **Matching engine**: the core of an exchange that pairs buy and sell orders.
- **Pricing engine**: computes fair prices or quotes from market data and models.
:::

## The problem in plain words

Citadel Securities says its onsite assesses system design, code quality and decision-making under constraints. Reported design prompts are trading infrastructure: matching engines and pricing engines, with real-time and reliability demands.

:::eli5
A racing team asks you to design the pit stop: every millisecond and every failure matters.
:::

## Questions

| Round | Reported | Practise here |
|---|---|---|
| System design | A real-time order-book matching engine, then a pricing engine (coached candidate) | [Stock exchange](/design/d-stock-exchange), [order gateway](/design/d-order-gateway) |
| Coding and code quality | LeetCode-style plus clean, production-quality code | Coding tab below |

## Recent experiences

| When | What happened | Source |
|---|---|---|
| 2025–26 | Firm's own page: system design, code quality, decisions under constraints | [Citadel Securities](https://www.citadelsecurities.com/careers/career-perspectives/our-engineering-interview-process/) |
| 2026 | Coaching write-up: matching engine and pricing engine design | [DEV Community](https://dev.to/interviewshow-cs/how-we-helped-a-candidate-land-a-citadel-sde-offer-full-interview-breakdown-2026-aam) |
| May 2025 | Quant developer interview in New York (recruiter route) | [Glassdoor](https://www.glassdoor.sg/Interview/Citadel-Quant-Dev-Interview-Questions-EI_IE14937.0,7_KO8,17.htm) |

--- revise
? What does Citadel Securities say its onsite assesses? :: System design, code quality and decision-making under constraints.
? Two design prompts reported at Citadel? :: A real-time order-book matching engine and a pricing engine.
? What is a matching engine? :: The exchange core that pairs buy and sell orders.
? What does "decisions under constraints" mean? :: Trade-offs under real limits: latency, reliability, time.

--- notes
## Official
SD; code quality; decisions under constraints.
## Reported
Matching engine (order book) → pricing engine.
Real-time data, reliability, performance.
## Coding
LC-style + production quality.
## Do
Matching engine in code; explain determinism and recovery.
## Remember
Citadel Securities' own page: onsite assesses system design, code quality, decisions under constraints.
Matching engine = exchange core pairing buy and sell orders.
Pricing engine = computes fair prices or quotes from market data and models.
Decisions under constraints = trade-offs under real limits: latency, reliability, time.
Code must be LeetCode-correct and production-quality (clean, tested).
Matching engines must be deterministic and recoverable: replay the input log to rebuild state.
Price-time priority: best price first, then earliest order.

--- doubts
Q: How do you make a matching engine recoverable?
A: Sequence every input, write it to a journal before processing, keep the engine deterministic, and recover by replaying the journal (or a snapshot plus the tail) on a standby.

Q: What does "code quality" mean here?
A: Readable names, small functions, tests, error handling, no clever tricks without reason.

--- exercises
[design] Outline a pricing engine.
A: Subscribe to market data for relevant instruments; maintain current inputs in memory; recompute fair values with models when inputs change (throttled per instrument); publish quotes to the order gateway with risk checks; log inputs and outputs for audit; degrade safely (pull quotes) when data is stale.

--- pitfalls
- Non-deterministic matching logic
- Ignoring stale-data handling

--- quiz
Q: A matching engine recovers after a crash by…
- Guessing
- *Replaying its sequenced input journal deterministically
- Asking users to resend
- Restarting empty
W: Determinism makes replay safe.

Q: What should a pricing engine do when market data goes stale?
- Keep quoting
- *Pull or widen quotes until data is fresh
- Crash
- Double the size
W: Stale prices lose money.

--- sources
- article :: Engineering interview process for experienced professionals :: Citadel Securities :: https://www.citadelsecurities.com/careers/career-perspectives/our-engineering-interview-process/
- article :: Citadel SDE offer: full interview breakdown (2026) :: DEV Community :: https://dev.to/interviewshow-cs/how-we-helped-a-candidate-land-a-citadel-sde-offer-full-interview-breakdown-2026-aam

=== optiver-questions
blurb: What Optiver asks software engineers, and recent experiences: trading-system designs (across continents with minimal latency, a single-user brokerage with TCP, UDP and multicast, a trading server), implementing a queue from scratch, a heap with lazy deletion, debugging a long Python block, and its LeetCode tags.
signals: You have an Optiver interview | You're a new grad or intern applying to Optiver | You need trading-system design practice
prereq: optiver-guide

--- lesson
:::words
- **Lazy deletion**: marking an item deleted and removing it later when it reaches the top of a heap.
- **Brokerage**: a service that sends customers' orders to exchanges.
:::

## The problem in plain words

Optiver asks practical engineering: data structures implemented from scratch, debugging code, and trading-system design where latency and networking choices matter.

:::eli5
A trading firm asks you to build the pipes and check the pressure, not to guess tomorrow's price.
:::

## Questions

| Round | Reported (Glassdoor) | Practise here |
|---|---|---|
| Coding | Implement a queue from scratch; a min/max heap with lazy deletion; debug a long Python block, then make it scale | [Lazy heap and queue](/problem/c-lazy-heap) |
| System design | A trading system spanning continents with minimal latency; a simplified single-user brokerage with TCP, UDP and multicast; a trading server; plan data structures well | [Order gateway](/design/d-order-gateway), [brokerage](/design/d-brokerage) |

## Recent experiences

| When | Level, place | What happened | Outcome | Source |
|---|---|---|---|---|
| Jul 2025 | SWE, New York | Full loop | Accepted offer | [Jointaro](https://www.jointaro.com/interviews/companies/optiver/experiences/software-engineer-new-york-new-york-july-1-2025-accepted-offer-positive-609eb236) |
| Sep 2025 | SWE intern, US | Loop | No offer | [Jointaro](https://www.jointaro.com/interviews/companies/optiver/experiences/software-engineer-intern-united-states-september-26-2025-no-offer-positive-33ce0779) |
| Mar 2026 | New grad, Chicago | Recruiter route; reviews collected on Glassdoor | Reported | [Glassdoor](https://www.glassdoor.co.in/Interview/Optiver-New-Grad-Software-Engineer-Interview-Questions-EI_IE243355.0,7_KO8,34.htm) |

--- revise
? A from-scratch data structure Optiver asks? :: A queue (and a heap with lazy deletion).
? A cross-continent design question at Optiver? :: A trading system spanning continents with minimal latency.
? Which networking topics came up in an Optiver brokerage design? :: TCP, UDP and multicast.
? What debugging task was reported? :: A long Python block to debug, then make scalable.

--- notes
## Coding
Queue from scratch; heap + lazy deletion; debug long Python, then scale.
## Design
Cross-continent trading system, minimal latency.
Single-user brokerage: TCP, UDP, multicast.
Trading server; data structures matter.
## Do
Circular-array queue; lazy heap; latency budget per hop.
## Remember
Lazy deletion: mark an item deleted, remove it when it reaches the heap's top.
Brokerage = a service sending customers' orders to exchanges.
Queue from scratch: circular array with head, tail and size.
Debugging task: a long Python block to debug, then make scalable.
Cross-continent latency: budget each hop; the speed of light sets the floor.
Plan data structures well: interviewers weigh that choice heavily.
Brokerage design networking: TCP for orders, UDP multicast for market data.

--- doubts
Q: How do you minimise latency across continents?
A: You can't beat the speed of light, so put decision-making near each exchange (co-location), send only what's needed between regions over the fastest links, and avoid synchronous cross-continent round trips on the trading path.

Q: Why lazy deletion?
A: Heaps can't delete arbitrary elements cheaply; marking and skipping later keeps operations O(log n) amortised.

--- exercises
[design] Plan a single-user brokerage quickly.
A: Client → gateway over TCP (reliable orders, acks); risk checks (limits, balance); route to the exchange's order entry (TCP); receive market data over UDP multicast with gap recovery; show positions from fills; journal everything for audit and recovery.

--- pitfalls
- Synchronous cross-region calls on the trading path
- Not implementing basics from scratch

--- quiz
Q: For order entry to an exchange you'd use…
- *TCP (reliable, ordered)
- UDP multicast
- Email
- HTTP polling
W: Market data uses multicast; orders need reliability.

Q: Lazy deletion in a heap means…
- *Mark items deleted and drop them when they reach the top
- Delete immediately by scanning
- Never delete
- Rebuild each time
W: Amortised O(log n).

--- sources
- article :: Optiver new grad software engineer interview questions :: Glassdoor :: https://www.glassdoor.co.in/Interview/Optiver-New-Grad-Software-Engineer-Interview-Questions-EI_IE243355.0,7_KO8,34.htm
- article :: Optiver SWE, New York, July 2025 :: Jointaro :: https://www.jointaro.com/interviews/companies/optiver/experiences/software-engineer-new-york-new-york-july-1-2025-accepted-offer-positive-609eb236

=== jane-street-questions
blurb: Jane Street: how its software engineering interviews work in its own words (collaborative problems that grow, any language, no trick puzzles), object-oriented modelling rather than formal system design, a project walkthrough, ML performance roles, and its LeetCode tags.
signals: You have a Jane Street interview | You're worried about OCaml | You want to know what Jane Street's rounds feel like
prereq: jane-street-guide

--- lesson
:::words
- **Growing problem**: one problem that the interviewer extends step by step, so how you structure early code matters later.
- **OCaml**: the functional language Jane Street uses internally; not required for interviews.
:::

## The problem in plain words

Jane Street publishes its own guidance: interviews are collaborative problems in the language you know best, often extended step by step; they value clear thinking and communication. Candidates are asked not to share specifics, so there are few named questions.

:::eli5
A pottery class where the teacher keeps adding to the same pot: start with a solid base or it collapses later.
:::

## How it works

| Topic | What's known | Practise here |
|---|---|---|
| Coding | Collaborative, growing problems in your language; not trick puzzles | Coding tab below; [problems that grow](/problem/c-mini-sql) |
| Design | Object-oriented modelling rather than formal system design; a project walkthrough | [OOP and SOLID](/learn/oop-solid) |
| ML roles | ML performance and compiler engineering roles exist | [LLM serving](/design/d-gen-llm-serving) |

## Recent experiences

Specifics are scarce by design. Jane Street's own pages ("Preparing for a software engineering interview" and "Interviewing at Jane Street") are the most reliable guide.

--- revise
? Do you need OCaml for a Jane Street interview? :: No; use the language you know best.
? What kind of coding problems does Jane Street use? :: Collaborative problems that grow step by step.
? Is there formal system design? :: Not usually; object-oriented modelling and a project walkthrough instead.
? Why are named Jane Street questions scarce? :: Candidates are asked not to share them.

--- notes
## Official guidance
Collaborative, growing problems; any language; no tricks.
Clear thinking + communication valued.
## Design
OO modelling; project walkthrough.
## Roles
SWE; ML performance; ML compiler.
## Do
Multi-part problems with clean structure; talk through decisions.
## Remember
Use the language you know best: OCaml is used internally but not required.
Growing problem: extended step by step, so early code structure matters later.
Not trick puzzles: clear thinking and communication score.
No formal system design usually: object-oriented modelling and a project walkthrough.
Named questions are scarce: candidates are asked not to share them.
ML performance and ML compiler roles also exist.
Talk through each decision as you go; it's collaborative.

--- doubts
Q: How do I practise growing problems?
A: Take a small task (a mini database, a credit tracker) and add requirements in parts, refactoring as you go; time each part.

Q: Is Jane Street only for quants?
A: No; it hires software engineers in large numbers.

--- exercises
[plan] Practise a growing problem.
A: Part 1: an in-memory table with insert and select. Part 2: where clauses. Part 3: order by. Part 4: indexes. Keep tests running after every part.

--- pitfalls
- Over-engineering part 1
- Silent coding

--- quiz
Q: Which language should you use at Jane Street?
- Only OCaml
- *The one you know best
- Only Python
- Only C++
W: They say so on their prep page.

Q: Jane Street coding problems typically…
- Are trick puzzles
- *Grow step by step in collaboration with the interviewer
- Are take-homes
- Are multiple choice
W: Structure early code for later parts.

--- sources
- article :: Preparing for a software engineering interview :: Jane Street :: https://www.janestreet.com/preparing-for-a-software-engineering-interview/
- article :: Interviewing at Jane Street :: Jane Street :: https://www.janestreet.com/join-jane-street/interviewing/

=== hrt-questions
blurb: Hudson River Trading: what it says about its engineering interviews (2025 post), competitive-programming-style algorithms, low-latency component design for seniors, a deep discussion of past work, and how AI is used in its trading.
signals: You have an HRT interview | You're a competitive programmer | You're a senior systems engineer
prereq: hrt-guide

--- lesson
:::words
- **Competitive programming**: timed algorithm contests (Codeforces, ICPC) with tricky problems.
- **Low-latency component**: a piece of the trading path where microseconds matter (a feed handler, an order gateway).
:::

## The problem in plain words

HRT's own 2025 post describes its engineering interviews; guides add that loops centre on competitive-programming-style algorithms plus low-latency systems knowledge, and seniors design a low-latency component and discuss past work deeply. HRT isn't in the LeetCode tag dataset.

:::eli5
A chess club that also asks you to build the clock: puzzles plus precision engineering.
:::

## Questions

| Topic | What's known | Practise here |
|---|---|---|
| Algorithms | Competitive-programming style | [Range queries](/learn/range-queries), [DP optimisations](/learn/dp-optimizations) |
| Systems | Low-latency knowledge | [Concurrency](/learn/concurrency) |
| Senior design | A low-latency component; deep past-work discussion | [Order gateway](/design/d-order-gateway), [trade feed](/design/d-trade-feed) |

## Recent experiences

HRT's 2025 "Engineering and interviewing at HRT" post is the most current first-party source; dated candidate posts with question names are rare.

--- revise
? What style are HRT's algorithm questions? :: Competitive-programming style.
? What do senior HRT candidates design? :: A low-latency component.
? HRT's most current first-party interview source? :: Its 2025 post "Engineering and interviewing at HRT".
? Is HRT in the LeetCode company-tag dataset? :: No.

--- notes
## Algorithms
CP style; timed.
## Systems
Low latency: caches, lock-free queues, kernel bypass.
## Senior
Low-latency component design; deep past work.
## Sources
HRT 2025 engineering + interviewing post.
## Do
Codeforces-style practice; one feed handler design.
## Remember
Competitive programming = timed algorithm contests (Codeforces, ICPC) with tricky problems.
Low-latency component: part of the trading path where microseconds matter (feed handler, order gateway).
Low-latency topics: CPU caches, lock-free queues, kernel bypass.
Best first-party source: HRT's 2025 "Engineering and interviewing at HRT" post.
Not in the LeetCode company-tag dataset.
Senior: deep past-work discussion plus a component design.
Drill range queries and DP optimisations.

--- doubts
Q: Do I need a competitive programming rating?
A: No, but practise timed algorithm problems at that style; HRT values speed and correctness.

Q: What past-work depth?
A: Be ready to explain the hardest performance problem you solved down to measurements and trade-offs.

--- exercises
[say] Describe a performance problem you solved, HRT-style.
A: Structure: the symptom and how you measured it, the hypothesis, the experiment, the fix, the measured result, and what you'd try next. Use numbers (p99 from 40 ms to 6 ms).

--- pitfalls
- No timed algorithm practice
- Vague performance stories

--- quiz
Q: HRT's algorithm rounds are closest to…
- *Competitive programming problems
- SQL tests
- Product cases
- Trivia
W: Timed and tricky.

Q: What should a performance story include?
- Only the fix
- *Measurements before and after, hypothesis and trade-offs
- Feelings
- Tool names only
W: Numbers make it credible.

--- sources
- article :: Engineering and interviewing at HRT (2025) :: Hudson River Trading :: https://www.hudsonrivertrading.com/hrtbeat/engineering-and-interviewing-at-hrt/
- article :: Hudson River Trading interview guide 2026 :: techinterview.org :: https://www.techinterview.org/companies/hudson-river-trading/?format=md

=== two-sigma-questions
blurb: What Two Sigma asks, and recent experiences: HackerRank-style coding (decoding an encoded string), implementing a database class in Python, designing an order management trading system, ML questions such as bias–variance, the firm's own interview guide, and its LeetCode tags.
signals: You have a Two Sigma interview | You're an ML or data engineer at Two Sigma | You need trading-system design
prereq: two-sigma-guide

--- lesson
:::words
- **Order management system (OMS)**: tracks orders from creation through routing, fills and cancellation.
- **Bias–variance trade-off**: simple models miss patterns (bias); complex ones chase noise (variance).
:::

## The problem in plain words

Two Sigma publishes its software engineering interview guide. Candidate reviews add HackerRank-style coding, practical implementation (a database class), a trading-system design, and ML fundamentals for ML-leaning roles.

:::eli5
A research lab's test that checks your coding, your building, and whether you know when a pattern is real or noise.
:::

## Questions

| Round | Reported (Glassdoor) | Practise here |
|---|---|---|
| Coding | A standard HackerRank medium; decoding an encoded string | Coding tab below |
| Implementation | A database class in Python | [Mini SQL](/problem/c-mini-sql) |
| Design | An order management trading system | [Brokerage](/design/d-brokerage), [order matching](/design/d-lld-order-matching) |
| ML | Bias–variance trade-off | [ML basics](/learn/ai-ml-basics) |

## Recent experiences

| When | What happened | Source |
|---|---|---|
| 2025 | "Very, very easy all the way up until the last step" | [Glassdoor](https://www.glassdoor.com/Interview/Two-Sigma-Interview-E241045-RVW97404613.htm) |
| — | Firm's own software engineering interview guide | [Two Sigma](https://www.twosigma.com/careers/interviewing-at-two-sigma/interviewing-for-software-engineering/) |

--- revise
? A design question reported at Two Sigma? :: An order management trading system.
? An implementation task reported at Two Sigma? :: A database class in Python.
? An ML question reported? :: The bias–variance trade-off.
? What did a 2025 reviewer say about difficulty? :: Very easy until the last step.

--- notes
## Coding
HackerRank medium; decode an encoded string.
## Implementation
DB class in Python.
## Design
Order management system.
## ML
Bias–variance.
## Sources
Two Sigma's SWE interview guide.
## Do
OMS states; a small Python DB; ML fundamentals refresh.
## Remember
OMS: tracks orders from creation through routing, fills and cancellation.
Bias–variance: simple models miss patterns (bias); complex ones chase noise (variance).
A 2025 reviewer: "very, very easy all the way up until the last step".
Coding: a standard HackerRank medium (e.g. decode an encoded string).
Implementation: a small database class in Python.
Two Sigma publishes its own SWE interview guide: read it.

--- doubts
Q: What states does an order go through in an OMS?
A: New → acknowledged → partially filled → filled, or cancelled / rejected; each transition is logged with timestamps for audit.

Q: How hard is the last step?
A: One reviewer found the final step much harder than the rest; prepare design and depth, not just coding.

--- exercises
[design] List the order lifecycle and events for an OMS.
A: Create (validated, risk-checked) → send to venue → ack → partial fills (update filled qty, average price) → filled; cancel requests can race with fills, so the venue's response decides; every event is journaled and positions update from fills.

--- pitfalls
- Ignoring cancel–fill races
- Weak ML basics for ML roles

--- quiz
Q: Which design was reported at Two Sigma?
- *An order management trading system
- A photo app
- A social feed
- A chess engine
W: Trading infrastructure.

Q: High variance in a model means…
- *It fits noise and generalises poorly
- It's too simple
- It's perfect
- It ignores data
W: Regularise or get more data.

--- sources
- article :: Interviewing for software engineering :: Two Sigma :: https://www.twosigma.com/careers/interviewing-at-two-sigma/interviewing-for-software-engineering/
- article :: Two Sigma interview review :: Glassdoor :: https://www.glassdoor.com/Interview/Two-Sigma-Interview-E241045-RVW97404613.htm

=== trading-more-questions
blurb: IMC, Jump Trading, Millennium, Squarepoint and WorldQuant: their LeetCode company tags, how to prepare given thin public question data, and links to their India engineering presence.
signals: You have an IMC, Jump, Millennium, Squarepoint or WorldQuant interview | You're building a trading-firm target list
prereq: trading-more-firms

--- lesson
:::words
- **Prop firm**: a firm trading its own money.
- **Multi-manager hedge fund**: many independent trading teams under one firm (Millennium).
:::

## The problem in plain words

These firms hire engineers in India but publish little about interviews. The LeetCode tags below are the most concrete data; prepare like other trading firms (algorithms, C++ or Python depth, systems, low-latency design).

:::eli5
Five similar clubs with no published tryouts: use the drills common to all of them.
:::

## How to prepare

| Firm | Data | Practise here |
|---|---|---|
| IMC | LeetCode tags; Mumbai office growing | [Order matching](/design/d-lld-order-matching) |
| Jump Trading | LeetCode tags; Mumbai infrastructure, GIFT City | [Trade feed](/design/d-trade-feed) |
| Millennium | LeetCode tags; Bengaluru and Mumbai | [Order gateway](/design/d-order-gateway) |
| Squarepoint | LeetCode tags; Bengaluru | [Concurrency](/learn/concurrency) |
| WorldQuant | LeetCode tags; thin evidence | [ML basics](/learn/ai-ml-basics) |

## Recent experiences

No dated 2025–26 candidate accounts with named questions surfaced for these firms in this pass.

--- revise
? What's the most concrete public data for these firms? :: Their LeetCode company tags.
? Where is IMC expanding in India? :: Mumbai.
? Where are Squarepoint's India engineers? :: Bengaluru.
? How should you prepare given thin data? :: Like other trading firms: algorithms, language depth, systems, low-latency design.

--- notes
## Firms
IMC (Mumbai); Jump (Mumbai infra, GIFT City); Millennium (Bengaluru, Mumbai).
Squarepoint (Bengaluru); WorldQuant (thin).
## Data
LeetCode tags only.
## Prepare
Algorithms; C++/Python depth; OS; low-latency design.
Ask recruiter for rounds.
## Remember
Prop firm = trades its own money.
Multi-manager hedge fund = many independent trading teams under one firm (Millennium).
IMC: Mumbai office growing. Jump: Mumbai infrastructure, GIFT City.
Millennium: Bengaluru and Mumbai. Squarepoint: Bengaluru.
WorldQuant: thin evidence; brush up ML basics.
Most concrete public data: LeetCode company tags.
Prepare like other trading firms: algorithms, language depth, systems, low-latency design.

--- doubts
Q: Are these firms worth targeting without data?
A: Yes, they pay well; the lack of data just means general trading-firm preparation and good recruiter questions.

Q: Python or C++?
A: Depends on the role: low-latency roles want C++, research platform roles often Python.

--- exercises
[plan] Questions for a trading-firm recruiter.
A: Which language for coding? How many rounds and which types? Is there system design or low-latency design? Any maths or probability round for this role? Timeline and notice-period expectations?

--- pitfalls
- Treating no data as no preparation

--- quiz
Q: For firms with no public question data, you should…
- Skip preparation
- *Prepare like similar firms and ask the recruiter for the round list
- Only do behavioural
- Guess
W: General trading-firm preparation works.

Q: Low-latency trading roles usually want…
- *C++
- PHP
- Excel macros
- No coding
W: Research platforms may use Python.

--- sources
- article :: New IMC Mumbai office :: IMC :: https://www.imc.com/in/articles/new-imc-mumbai-office-signals-next-growth-phase-in-india
- article :: Squarepoint Capital jobs :: Built In :: https://builtin.com/company/squarepoint-capital/jobs
