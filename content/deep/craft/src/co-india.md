=== flipkart-guide
blurb: Flipkart and the Indian product-company loop: the SDE 1–4 ladder and pay, a 90-minute machine-coding round that usually eliminates first, then DSA, LLD or system design and a hiring-manager round; how machine coding is scored, Flipkart's values, data-scientist loops, ESOP buybacks and the March 2026 cuts.
signals: You're applying to Flipkart for SDE 2 or SDE 3 | Your first round is a 90-minute machine-coding round | You want to know how Indian product loops differ from big tech | You're comparing a Flipkart offer with ESOPs
prereq: hiring-pipeline

--- lesson
:::words
- **Machine coding**: build a small working system (for example a wallet or a slot-booking app) in 90–120 minutes, in memory, with clean, extensible code; then explain and extend it.
- **SDE 1 / 2 / 3 / 4**: Flipkart's software engineer levels, then Architect.
- **ESOP (employee stock option plan)**: options to buy company shares later at a fixed price; at a private company they're illiquid until a buyback or IPO.
- **Buyback**: the company buys some vested options back from employees for cash.
:::

## The problem in plain words

Indian product companies (Flipkart, PhonePe, Razorpay, CRED, Swiggy and others) share one loop shape that differs from Google's: a **machine-coding round comes first and usually eliminates**, every later round is a knockout, and the hiring manager decides. If you've only practised LeetCode, the first round is where you'll fall.

:::eli5
Big tech asks you to solve puzzles on a whiteboard. Indian product companies hand you a toolkit and say, "Build a working vending machine in 90 minutes, then we'll ask you to add a coin slot."
:::

## Levels and pay (levels.fyi, India, November 2026)

| Level | Typical experience | Median total pay |
|---|---|---|
| SDE 1 | 1–2 years | ≈ ₹22 L |
| **SDE 2** (≈ Google L4) | ~4–5 years | ≈ ₹36 L |
| **SDE 3** (≈ Google L5) | ~7–8 years | ≈ ₹57 L |
| SDE 4 | | ≈ ₹83 L |
| Architect | | ≈ ₹1.54 Cr |

An SDE 3 snapshot: about ₹39.7 L base, ₹13.1 L stock and ₹2.9 L bonus (stock ≈ 24%, bonus ≈ 5%). The Google mapping is **anecdotal** (Blind: "I have seen SDE3 getting L5 offer"; Google "usually underlevels"); one prep site maps SDE 2 to L5 instead. Compare by scope, not title: PhonePe and Swiggy pay more than Flipkart at the same nominal level. See [Levels across companies](/learn/level-map).

## The loop (candidate reports)

Typical **SDE 2** sequence:
1. **Machine coding** (90 minutes, sometimes 60 coding + 30 explaining; a July 2025 report had a separate evaluation call on feature extensions). Usually an elimination round.
2. **DSA** (medium).
3. **LLD or system design.**
4. **Hiring manager**: past projects, career goals, and in some reports your appetite for on-call work and a fast-paced team.

Reported machine-coding problems: **wallet system, task scheduler with worker threads, phonebook, food ordering, gym or slot booking, a Cult.fit-like fitness app**. Delivery varies: proctored online over Google Meet, one-day hiring drives, or rounds spread over weeks.

## How machine coding is scored (across Indian product companies)

No company publishes a rubric. Candidate reports agree on **"works, then is well-shaped, then bends without breaking"**:

| Signal | What it means |
|---|---|
| Works | All functional requirements, a demoable driver or main, in-memory storage |
| Well-shaped | Modular classes, separation of concerns, clear names, no giant function |
| Extensible | Interfaces or strategy seams where variants are hinted (payment modes, pricing rules); the interviewer adds a feature live |
| Robust | Input validation, typed exceptions, edge cases |
| Safe | At PhonePe and on any wallet or booking problem: concurrency control on shared state |

Red flags (prep site): a non-working solution, one giant function, no edge-case handling, no testing, no communication. A candidate tip: get a **working** solution first, not a production-grade one. Full technique: [Object-oriented design and machine-coding rounds](/learn/lld-machine-coding).

## Values

Flipkart's own site lists **Audacity, Bias for Action and Customer First with Integrity**, later adding **Inclusion** (official); prep sites list a five-value variant. Culture fit is "an important aspect of the process" (AIM, about data-science hiring). Prepare one story per value (inference).

## Data scientist and ML roles

- A **DS 2 (Grade 9)** loop: a screen with a research director, a **maths-modelling depth** round with a principal data scientist, and a DS depth round on an end-to-end ML pipeline (anecdotal).
- 2025 topics: deriving **logistic regression and cross-entropy loss**, random forests, a clustering scenario, supervised vs unsupervised (anecdotal).
- Prep sites add ML breadth, a case study, a hands-on modelling task (for example reranking), SQL and statistics; about 6–7 rounds.

## Offers and the market

- Offers are fixed pay (often quoted **including employer PF**), a bonus and stock, sometimes a joining bonus (an older SDE III offer: ₹45 L fixed including employer PF plus ₹4 L sign-on).
- **Liquidity**: a July 2025 ESOP buyback of about 50M USD covered 7,000+ employees, letting them sell up to 5% of vested options; a July 2026 tranche valued Flipkart at about 38.2B USD. **No IPO date**: reports say Walmart wants EBITDA breakeven by end-FY27 first (reputable). Most ESOP value stays locked.
- **March 2026**: about 300–500 exits after annual performance reviews (reputable).

See [India offer-stage norms](/learn/india-offer-norms).

## How to use this

- Practise three machine-coding problems end to end under a 90-minute timer, then add a feature in 15 minutes.
- Prepare a value story each for Audacity, Bias for Action and Customer First.
- Practise the HM round: [Flipkart hiring manager](/mock?kind=behavioral&company=flipkart).

--- revise
? Which round usually comes first and eliminates at Indian product companies? :: Machine coding (90–120 minutes).
? Flipkart's mid and senior levels (approximate)? :: SDE 2 ≈ Google L4; SDE 3 ≈ Google L5.
? Flipkart SDE 2 and SDE 3 India medians (Nov 2026)? :: About ₹36 L and ₹57 L.
? The machine-coding rubric in four words? :: Works, well-shaped, extensible, robust (plus concurrency where state is shared).
? Reported Flipkart machine-coding problems? :: Wallet, task scheduler with workers, phonebook, food ordering, slot booking, fitness app.
? Flipkart's published values? :: Audacity, Bias for Action, Customer First with Integrity, later Inclusion.
? How liquid are Flipkart ESOPs? :: Partly: buybacks let staff sell up to ~5% of vested options; no IPO date.

--- notes
## Levels (India medians)
SDE 1 ≈ ₹22 L
SDE 2 ≈ ₹36 L (≈ L4)
SDE 3 ≈ ₹57 L (≈ L5)
SDE 4 ≈ ₹83 L
Architect ≈ ₹1.5 Cr. SDE 3 mix: stock ~24%, bonus ~5%.
## Loop
Machine coding 90 (elimination) → DSA medium → LLD/HLD → HM (projects, on-call appetite). All knockout.
## Machine coding
Works (all requirements, driver, in-memory) → well-shaped → extensible (live feature) → robust (validation, exceptions) → concurrency for wallets/bookings.
## DS
Research director screen
maths modelling
end-to-end pipeline; derive LR + CE.
## Offers
Fixed incl. PF + bonus + ESOP/RSU + sign-on. Buybacks (5% of vested); no IPO date. Mar 2026: ~300–500 exits.

--- doubts
Q: Do I need a database or UI in machine coding?
A: Reports describe in-memory storage and a driver or command-line demo; a database or UI is rarely expected. The widely repeated rule "in-memory only, tests are a bonus" is folklore without a citable source, so confirm with the interviewer at the start.

Q: Is it better to finish all features roughly or a few features well?
A: Finish all **functional requirements** first with reasonable structure; candidates have been rejected for incomplete requirements. Then improve structure and add tests.

--- exercises
[plan] Plan 90 minutes for "build a wallet system: create wallets, add money, transfer, show statement".
A: 0–10: clarify requirements and edge cases (negative amounts, self-transfer, insufficient balance); sketch classes (User, Wallet, Transaction, WalletService, exceptions). 10–55: implement the core with in-memory maps and a driver showing every requirement. 55–70: validation, typed exceptions, a lock per wallet (in a fixed order to avoid deadlock) for transfers. 70–85: extension seam (a TransferFeePolicy interface), a few tests. 85–90: walk through the demo.

[fix] A candidate's machine-coding submission has everything in one 400-line Main class. What should they change first?
A: Split responsibilities: models (Wallet, Transaction), a service with the business rules, a repository interface with an in-memory implementation, and custom exceptions. Then the driver only calls the service. This makes the live extension easy, which is what the evaluator will test.

--- pitfalls
- LeetCode-only preparation for a machine-coding-first loop
- Polishing design before all requirements work
- No concurrency control on wallets or bookings
- Comparing offers on fixed pay without checking whether it includes PF

--- quiz
Q: In most Indian product-company loops, which round decides whether you see the rest?
- The HR round
- *Machine coding
- The DSA round
- The resume screen
W: It usually comes first and eliminates.

Q: Which matters most first in a machine-coding round?
- Clever algorithms
- *All functional requirements working in a demo
- Unit tests for everything
- A database
W: Then structure, extensibility and robustness.

--- sources
- tool :: Flipkart software engineer pay by level :: levels.fyi :: https://www.levels.fyi/companies/flipkart/salaries/software-engineer
- article :: Flipkart SDE 2 interview experience (2025) :: LeetCode Discuss :: https://leetcode.com/discuss/post/6933851/flipkart-sde-2-interview-experience-2025-gcq9/
- article :: Flipkart interview reviews :: Glassdoor :: https://www.glassdoor.co.in/Interview/Flipkart-Interview-E300494-RVW92016185.htm
- article :: Flipkart values ambassadors :: Flipkart Stories :: https://stories.flipkart.com/flipkart-values-ambassadors
- article :: Data science hiring process at Flipkart :: Analytics India Magazine :: https://analyticsindiamag.com/ai-hiring/data-science-hiring-process-at-flipkart/
- article :: Flipkart launches 50 million USD ESOP buyback (2025) :: YourStory :: https://yourstory.com/2025/07/flipkart-launches-50-million-esop-buyback-eyes-second-liquidity-event-early-2026
- article :: Flipkart cuts 300 jobs after performance reviews (2026) :: Business Standard :: https://www.business-standard.com/companies/news/flipkart-cuts-300-jobs-after-performance-reviews-126030601049_1.html
- article :: Red flags in the machine coding round :: NamasteDev :: https://namastedev.com/pages/faq/what-are-red-flags-in-the-machine-coding-round

=== phonepe-guide
blurb: PhonePe's software engineer hiring in Bengaluru: SE 1, SE 2 and Senior SE with some of India's highest product-company medians, a 90-minute machine-coding round that names concurrency control in its brief, a separate evaluation on scalability, DSA, HLD and hiring-manager rounds, a 24-hour take-home for some seniors, and the IPO and ESOP picture.
signals: You're applying to PhonePe for SE 2 or Senior SE | Your machine-coding brief mentions concurrency control | You got a 24-hour take-home | You're weighing pre-IPO PhonePe ESOPs
prereq: flipkart-guide

--- lesson
:::words
- **Evaluation round**: after you submit machine-coding code, a separate call where an engineer reviews it and asks about scalability and extensions.
- **DRHP**: a draft prospectus filed with SEBI (India's market regulator) before an IPO.
:::

## The problem in plain words

PhonePe pays near the top of Indian product companies and runs a strict loop: machine coding whose brief explicitly asks for **concurrency control**, then every other round as a knockout.

:::eli5
PhonePe moves money for hundreds of millions of people, so in its machine-coding round it doesn't just ask you to build a till; it asks what happens when two cashiers open it at once.
:::

## Levels and pay (levels.fyi, India, November 2026)

**Software Engineer 1 ≈ ₹28 L · Software Engineer 2 ≈ ₹46 L (≈ Google L4) · Senior Software Engineer ≈ ₹74 L (≈ Google L5)** median total pay; AmbitionBox's Senior SE band is about ₹28–60 L. Mapping is approximate.

## The loop (candidate reports)

- **SDE-2 backend (around September 2026)**: four rounds: **machine coding / LLD** (a to-do list app needing an LLD and a working implementation), **DSA**, **HLD**, **hiring manager**.
- **Machine-coding brief**: 1.5 hours; the submission must cover **"modular structure, exception handling, validations, concurrency control"**, followed by a **separate evaluation** on scalability and extensibility.
- December 2025 Bengaluru: a 1.5-hour "Customer Issue Resolution System", code submitted afterwards.
- **Senior SE (5–7 years)**: machine coding as a **24-hour take-home**; design, DSA and HM after; **each round eliminatory**.
- Logistics: one candidate's evaluation panel twice failed to join and they dropped out (June 2025). Keep other processes going.

## Concurrency in machine coding

For any shared state (wallets, tickets, inventory, issue assignment):
- Guard each mutable entity with a lock, or use atomic or concurrent structures.
- Lock in a **fixed order** when two entities change together (transfers) to avoid deadlock.
- Explain the choice: a single global lock is simplest and correct; per-entity locks scale better.

Revise [Locks](/learn/locks), [Deadlock](/learn/deadlock) and [Concurrent collections](/learn/concurrent-collections).

## Offers and liquidity

- A **September 2025 ESOP buyback** of about ₹700–800 Cr covered at least 1,000 of ~12,000 employees (reputable).
- SEBI approved the IPO on 20 January 2026; it was **put on hold in March 2026** amid market turmoil; the latest target is a **February–March 2027** listing; FY26 net loss ₹2,792 Cr, partly ESOP costs (reputable).
- Treat ESOPs as illiquid until listing; ask about vesting and buyback history.

## How to use this

- Practise machine coding with concurrency: a to-do app with assignment, a ticketing system, a wallet.
- Prepare HLD at senior level: payments, notifications, an issue-tracking service.
- Ask whether the machine coding is live or a take-home.

--- revise
? PhonePe SE 2 and Senior SE medians (Nov 2026)? :: About ₹46 L and ₹74 L.
? Four things PhonePe's machine-coding brief names? :: Modular structure, exception handling, validations, concurrency control.
? What follows PhonePe's machine coding? :: A separate evaluation on scalability and extensibility.
? How did a 5–7-year PhonePe loop handle machine coding? :: A 24-hour take-home; then design, DSA, HM, each eliminatory.
? PhonePe IPO status (late 2026)? :: SEBI-approved Jan 2026, on hold Mar 2026, target Feb–Mar 2027.

--- notes
## Levels
SE 1 ≈ ₹28 L
SE 2 ≈ ₹46 L (≈ L4)
Senior SE ≈ ₹74 L (≈ L5).
## Loop
MC/LLD 90 (modular, exceptions, validation, **concurrency**) → evaluation (scale, extend) → DSA → HLD → HM. Seniors: 24-h take-home. All knockout.
## Concurrency
Per-entity locks, fixed lock order, explain global vs fine-grained.
## Liquidity
Sep 2025 buyback ₹700–800 Cr. IPO: approved, paused, target early 2027.
## Prep
Machine coding with shared state: to-do with assignment, ticketing, wallet
HLD at senior level: payments, notifications, issue tracking
Ask whether machine coding is live or a take-home
Take-home: README, tests, clear structure
Keep other processes going (panels have missed calls)
Single global lock first, then explain finer-grained options

--- doubts
Q: How much concurrency is expected in a 90-minute build?
A: Enough to make shared state safe: synchronized methods or locks on the entities that change, or concurrent maps, and a clear explanation. You don't need a full thread pool unless the problem asks for workers.

Q: What should a 24-hour take-home submission include?
A: Working code for every requirement, a README (how to run, design choices, assumptions), tests that pass, clear structure and names, and a short list of what you'd improve with more time. Keep it your own work and follow any AI rules in the brief.

--- exercises
[design] Make "assign an issue to the least-loaded agent" safe when many requests arrive at once.
A: Keep agents in a structure ordered by load (a priority queue) guarded by one lock: lock; pop the least-loaded agent; assign; increment load; push back; unlock. If contention is high, shard agents by team with a lock per shard. Mention that the assignment and the load update must be atomic together.

--- pitfalls
- Ignoring concurrency when the brief names it
- Submitting take-home code without a README and tests
- Treating pre-IPO ESOPs as cash

--- quiz
Q: What does PhonePe's machine-coding brief explicitly ask for that many others don't?
- A UI
- *Concurrency control
- A database
- Microservices
W: Along with modularity, exceptions and validation.

--- sources
- tool :: PhonePe software engineer pay in India :: levels.fyi :: https://www.levels.fyi/companies/phonepe/salaries/software-engineer/locations/india.md
- article :: PhonePe SDE-2 backend interview experience :: LeetCode Discuss :: https://leetcode.com/discuss/post/8547106/phonepe-sde-2-backend-interview-experien-vcqt/
- article :: PhonePe interview review (machine-coding brief) :: Glassdoor :: https://www.glassdoor.com/Interview/PhonePe-Interview-E2289138-RVW99430224.htm
- article :: PhonePe software engineer 5–7 years, Bengaluru :: LeetCode Discuss :: https://leetcode.com/discuss/post/7770543/phonepe-software-engineer-5-7-years-bang-tppy/
- article :: PhonePe eyes IPO by March 2027 :: Inc42 :: https://inc42.com/buzz/with-upi-mdr-clarity-phonepe-eyes-ipo-by-march-2027/
- article :: PhonePe rolls out 800 crore ESOP programme (2025) :: Outlook Business :: https://www.outlookbusiness.com/start-up/news/fintech-major-phonepe-rolls-out-800-cr-esop-program-ahead-of-ipo

=== razorpay-guide
blurb: Razorpay's hiring for SDE 2, Senior and Lead engineers in Bengaluru: a short HackerRank screen, machine coding judged on completing every requirement (in-memory Splitwise, an in-memory SQL database with rollback), HLD that can still sink a strong candidate, an AI-allowed "agentic coding" round (2025–26), and the IPO filing.
signals: You're applying to Razorpay | Your loop includes an "agentic coding" round | Your machine-coding prompt is an in-memory database or Splitwise | You passed LLD but worry about HLD
prereq: flipkart-guide

--- lesson
:::words
- **Agentic coding round**: a round where you design the solution and implement it with your own AI coding agent, while the interviewer watches how you plan, check and correct it.
- **Reverse flip**: moving a startup's legal home from abroad (often the US) back to India, usually before an Indian IPO.
:::

## The problem in plain words

Razorpay runs the usual machine-coding-first loop, insists on **every functional requirement** working, and since late 2025 has an **AI-allowed agentic coding round**, the opposite of most Indian employers' trend towards stricter proctoring.

:::eli5
Razorpay's agentic round is like a cooking test where you may bring a kitchen robot, but the judges score how well you direct it and taste-check its dishes, not how fast it chops.
:::

## Levels and pay

Titles in reports: SDE 2, **SSE** (Senior Software Engineer) and **Lead**. levels.fyi's median SWE total pay is about ₹36 L (highest reported ≈ ₹68 L); AmbitionBox gives SDE ₹12–40.5 L for 0–4 years. No per-level data was found.

## The loop (candidate reports)

Sometimes a **HackerRank screen** (45 minutes, one medium), then **machine coding / LLD**, **HLD**, **hiring manager**, sometimes a behavioural or culture-fit round. Glassdoor's average length is about **15 days** (1–4 weeks reported).

- **Machine-coding prompts**: in-memory **Splitwise**, a survey management service, an **in-memory SQL database** (the interviewer emphasised **rollback**), a rating system, a parking lot, a **pub-sub queue**. Frontend SDE 2 gets a **React** machine-coding round.
- **The bar**: "requires completion of all the functional requirements. Also for senior engineers good LLD is required. Code should be extensible and modular." Interviewers push one hard sub-feature (rollback) for "a thoughtful and efficient implementation".
- One candidate had **strong LLD and machine coding but was rejected on HLD**: at senior level, HLD decides.

## The agentic coding round (2025–26)

- **SDE-2, June 2026**: a 90-minute round where the candidate designed the solution and implemented it with their own AI coding agent (they used Claude Code with custom subagents) (anecdotal).
- **Lead Backend, January 2026**: AI tools allowed; the interviewer weighs **AI usage together with LLD logic and code quality**. An October 2025 SDE-2 report: a proctored assessment whose LLD instructions allowed an AI code assistant.
- Prep sites: about 60 minutes, judged on **process**: how you plan, verify AI output and correct course. Glassdoor tip: **have your environment ready and tested beforehand**.
- A Lead loop listed "Machine coding, HLD, Agentic coding, behavioural and cultural fit".

## The business

Razorpay redomiciled from the US to India (completed around May 2025; sources conflict on the date), at a reported tax cost of about 150M USD, and filed a **confidential DRHP in June 2026** for an issue of about 600M USD (reputable). Earlier ESOP buybacks: 2018 and 2022 (75M USD, about 650 employees).

## How to use this

- Practise an in-memory key-value store with transactions (begin, set, get, rollback, commit) and a Splitwise with balance simplification.
- Set up and rehearse your AI agent workflow before an agentic round: plan in writing, generate in small steps, run tests after each, review every diff.
- Prepare one strong HLD (a payments gateway or webhooks system).

--- revise
? Razorpay's machine-coding bar? :: All functional requirements, extensible and modular code; good LLD for seniors.
? Reported Razorpay machine-coding prompts? :: In-memory Splitwise, in-memory SQL database with rollback, survey service, rating system, parking lot, pub-sub queue.
? What can still sink a candidate with strong LLD at Razorpay? :: A weak HLD round.
? What does Razorpay's agentic round judge? :: Process: planning, verifying AI output and correcting course, with LLD logic and code quality.
? Razorpay's average process length (Glassdoor)? :: About 15 days.

--- notes
## Levels
SDE 2
SSE
Lead. Median SWE ≈ ₹36 L (levels.fyi).
## Loop
(HackerRank 45) → MC/LLD → HLD → HM (± culture). ~15 days.
MC: Splitwise, in-memory SQL + rollback, survey, rating, parking lot, pub-sub. All requirements. FE: React MC.
## Agentic round
Own AI agent; plan, verify, correct; env ready. Lead: MC, HLD, agentic, behavioural.
## Business
Reverse flip (~2025); confidential DRHP Jun 2026 (~600M USD).
## Prep
In-memory key-value store with nested transactions
Splitwise with balance simplification
Rehearse your AI agent workflow before an agentic round
Plan in writing, generate in small steps, test after each step
One strong HLD: payments gateway or webhooks

--- doubts
Q: If AI is allowed, should I let the agent design the classes?
A: No. Reports say the interviewer weighs your LLD logic. Design the classes and interfaces yourself, then use the agent to implement pieces, and review each change.

Q: Is every Razorpay loop AI-allowed now?
A: No. The agentic round is reported for some SDE-2 and Lead loops from late 2025, and the October 2025 assessment was proctored. Read the instructions for each round and ask the recruiter.

--- exercises
[design] Design an in-memory key-value store with nested transactions.
A: A base map plus a stack of transaction layers. begin pushes an empty layer; set writes to the top layer (or the base if none); get reads from the top layer down to the base; rollback pops the top layer; commit merges the top layer into the one below (or the base). Deletes are recorded as tombstones in the layer.

[plan] You have 90 minutes in Razorpay's agentic round. Plan it.
A: 0–15: clarify, write the class design and interfaces yourself, and a test list. 15–60: ask the agent to implement one component at a time; run tests after each; read every diff and fix mistakes aloud. 60–80: extensions and edge cases. 80–90: explain the design, what the agent got wrong and how you caught it.

--- pitfalls
- Skipping a hard sub-feature like rollback
- Weak HLD at senior level
- An untested AI setup before the agentic round
- Letting the agent own the design

--- quiz
Q: What does Razorpay's agentic coding round judge most?
- Lines of code produced
- *How you plan, verify AI output and correct course
- Which agent you use
- Typing speed
W: Plus your LLD logic and code quality.

--- sources
- article :: Razorpay agentic coding round, SDE-2 (2026) :: LeetCode Discuss :: https://leetcode.com/discuss/post/8349883/razorpay-agentic-coding-round-sde-2-expe-wwpi/
- article :: Razorpay machine coding, Lead Backend :: LeetCode Discuss :: https://leetcode.com/discuss/post/7575649/razorpay-machine-coding-lead-backend-eng-ijdf/
- article :: Razorpay interview review (machine-coding bar) :: Glassdoor :: https://www.glassdoor.ca/Interview/Razorpay-Interview-E1146550-RVW85483249.htm
- article :: Razorpay software engineer interview guide :: Interview Query :: https://www.interviewquery.com/guides/razorpay-software-engineer
- article :: Razorpay files confidential DRHP (2026) :: Business Today :: https://www.businesstoday.in/markets/ipo-corner/story/fintech-unicorn-razorpay-files-confidential-drhp-to-launch-its-ipo-check-details-537107-2026-06-16
- tool :: Razorpay software engineer pay :: levels.fyi :: https://www.levels.fyi/hi-in/companies/razorpay/salaries/software-engineer

=== swiggy-guide
blurb: Swiggy (listed since November 2024): L7 and L8 levels and pay, SDE 2 loops of about three elimination rounds (an online assessment, 90-minute LLD or machine coding, DSA, system knowledge), full-stack and data-scientist rounds with Python, Pandas and SQL, and the Instamart pressure behind its 2025–26 cost cuts.
signals: You're applying to Swiggy for SDE 2 or SDE 3 | The recruiter says L7 or L8 | You're a data scientist facing a Python and SQL screen | You're a full-stack engineer with an HTML/CSS round
prereq: flipkart-guide

--- lesson
:::words
- **L7 / L8 / L9**: Swiggy's levels: L7 Software Engineer II, L8 Software Engineer III, L9 above.
- **Knockout round**: you leave the process if you fail it.
:::

## The problem in plain words

Swiggy's loop is shorter than Flipkart's but every round is a knockout, and its pay at the same title is higher. Data-science candidates should expect a coding screen with **SQL and Pandas**, which big-tech ML loops rarely ask.

:::eli5
Swiggy's process is a short obstacle course with no second chances at any obstacle.
:::

## Levels and pay (levels.fyi, backend, December 2025)

**L7 Software Engineer II ≈ ₹43 L (≈ Google L4) · L8 Software Engineer III ≈ ₹77 L (≈ Google L5) · L9 ≈ ₹1.0 Cr.** The overall software range runs from L6 ≈ ₹23 L to L9 ≈ ₹1.15 Cr. Mapping approximate.

## The loop (candidate reports, 2025)

- **SDE 2 offer, July 2025**: a recruiter reached out on LinkedIn, then **three elimination rounds**.
- One post lists "Round 2: Low-Level Design / Machine Coding (90 Mins)".
- **September 2025 (4 years' experience)**: an online assessment of **two medium DSA problems**; the loop felt "structured and balanced across DSA, LLD, and system knowledge".
- **Full-stack SDE 2**: round 1 JavaScript coding plus HTML/CSS (1 hour); a later round combines HLD and LLD (a book-search problem).
- Older reports (2021–22) had a Splitwise-style machine-coding task.

## Data scientist rounds

- **DS 1**: two knockout rounds. (1) Coding: **Python** (functions, try/except, decorators, multithreading), **Pandas groupby**, **SQL subqueries**, one DSA problem (best time to buy and sell stock). (2) **ML breadth and depth** (anecdotal).
- August 2025: DS + SQL, DS/ML/DL, then HR. A December 2025 Associate DS candidate was rejected after two rounds with two coding problems; another tip: **state time complexity and data-structure choices** even in DS rounds.

## The business

Swiggy listed in **November 2024** (widely reported; not fetched in this research). Instamart lost ₹908 Cr in Q3 FY26 and its COO and CBO stepped down; about 250 roles were reported cut around October 2025 (reputable). Expect cost focus; RSUs are liquid as a listed company.

## How to use this

- Prepare machine coding or LLD for 90 minutes and two DSA mediums under time.
- For DS roles, drill Pandas and SQL (groupby, window functions, subqueries) alongside ML.
- For full-stack, revise JavaScript closures, the event loop and CSS layout.

--- revise
? Swiggy mid and senior levels (approximate)? :: L7 SE II ≈ Google L4; L8 SE III ≈ Google L5.
? Swiggy L7 and L8 medians (Dec 2025)? :: About ₹43 L and ₹77 L.
? Swiggy SDE 2 loop shape (2025 reports)? :: An OA with two mediums, then about three knockout rounds incl. 90-min LLD/machine coding.
? Swiggy DS coding screen covers? :: Python, Pandas groupby, SQL subqueries, one DSA problem.
? Is Swiggy listed? :: Yes, since November 2024.

--- notes
## Levels
L6 ≈ ₹23 L
L7 SE II ≈ ₹43 L (≈ L4)
L8 SE III ≈ ₹77 L (≈ L5)
L9 ≈ ₹1–1.15 Cr.
## Loop
OA (2 mediums) → LLD/MC 90 → DSA/system knowledge → HM. ~3 knockouts. Full-stack: JS + HTML/CSS, combined HLD/LLD.
## DS
Python + Pandas + SQL + 1 DSA → ML breadth/depth → HR. State complexity.
## Business
Listed Nov 2024; Instamart losses; ~250 cuts (Oct 2025).
## Prep
90-minute machine coding or LLD
Two DSA mediums under time
DS: Pandas and SQL (groupby, window functions, subqueries)
Full-stack: closures, event loop, CSS layout
State complexity even in DS rounds

--- doubts
Q: Will a Swiggy DS interviewer care about DSA?
A: A little: one DSA problem in the coding screen, and a rejected candidate noted not stating complexity. Expect most weight on Python, SQL and ML.

Q: How is Swiggy's level decided between L7 and L8?
A: No source describes it. As elsewhere, experience sets the range and interview signal (especially design and the hiring-manager round) sets the rung. Raise the level question at the recruiter call (see [How your level is decided](/learn/levels-decided)).

--- exercises
[design] Write the Pandas expression for each city's average order value and the SQL equivalent.
A: Pandas: `df.groupby("city")["order_value"].mean()`. SQL: `SELECT city, AVG(order_value) FROM orders GROUP BY city;`

[say] The interviewer asks what a Python decorator is. Answer in 15 seconds.
A: "A function that takes a function and returns a new one that wraps it, used to add behaviour like logging, timing or caching without changing the original. The @decorator line is shorthand for f = decorator(f)."

--- pitfalls
- Skipping SQL and Pandas for DS roles
- Treating any round as a warm-up
- Ignoring HTML/CSS for full-stack roles

--- quiz
Q: What's unusual in Swiggy's DS coding screen compared with US big tech?
- No Python
- *SQL and Pandas questions
- A take-home
- No ML
W: Indian product companies often test SQL in ML/DS screens.

--- sources
- tool :: Swiggy backend software engineer pay :: levels.fyi :: https://www.levels.fyi/companies/swiggy/salaries/software-engineer/title/backend-software-engineer
- article :: Swiggy SDE 2 offer (July 2025) :: LeetCode Discuss :: https://leetcode.com/discuss/post/7073156/swiggy-sde-2-july-2025-offer-by-anonymou-4zob/
- article :: Swiggy full-stack SDE-2 interview :: LeetCode Discuss :: https://leetcode.com/discuss/post/7143750/swiggy-interview-experience-full-stack-s-2d0c/
- article :: Swiggy DS 1 interview :: LeetCode Discuss :: https://leetcode.com/discuss/interview-experience/6740564
- article :: Swiggy layoffs (2025) :: Outlook Business :: https://www.outlookbusiness.com/news/after-zomato-layoffs-swiggy-layoffs-to-affect-nearly-250-employees-report--news-243264

=== zomato-guide
blurb: Zomato and Eternal (the renamed parent of Zomato, Blinkit, District and Hyperpure): short loops of two or three rounds (DSA with system design, sometimes an online assessment on DP and graphs) and a heavily weighted final round on mindset, culture and career goals, sometimes with a VP of Tech; UI rounds on React internals.
signals: You're applying to Zomato, Blinkit or another Eternal company | Your final round is with a VP or about "work principles" | You're a frontend engineer facing React internals | You're asked "Why Zomato?"
prereq: flipkart-guide

--- lesson
:::words
- **Eternal**: the holding company renamed from Zomato Ltd on 20 March 2025; it runs Zomato, Blinkit (quick commerce), District and Hyperpure. The app brand is unchanged.
- **Mindset round**: a final conversation on how you think and work, your motivation and career goals, more than on coding.
:::

## The problem in plain words

Zomato is the outlier among Indian product companies: fewer rounds, no standard machine-coding gate in the reports, and a final round about **mindset** that carries real weight.

:::eli5
Zomato checks you can cook, then spends the last conversation deciding whether you'd fit in their kitchen's way of working.
:::

## The loop (candidate reports, 2025)

- Usually **2–3 rounds**: "2 technical + 1 managerial". Round 1 often combines **DSA and system design**. Some loops open with an **online assessment** (two problems: DP and graphs).
- **Final round**: culture and mindset, weighted heavily: "Why Zomato?", career goals, "more about mindset, cultural fit & career goals than coding". One candidate met the **VP of Tech**, focused on "work principles".
- **UI SDE-1**: React internals, performance and frontend system design.
- Nearly all 2025 posts are SDE-1 or intern level; **no SDE 2/3-specific loop was found**. Expect deeper design for senior roles (inference).

## Preparing the mindset round

- Know the business: Zomato (food delivery), Blinkit (quick commerce), District (going out), Hyperpure (restaurant supplies).
- Have a real "why Zomato": a product you use and something you'd improve, with reasoning.
- Prepare "work principles": how you prioritise, how you handle being wrong, how you work under speed.

## How to use this

- Practise DSA (DP, graphs) and a medium system design together in one round.
- For UI roles, revise React rendering, reconciliation, memoisation and performance profiling.

--- revise
? What is Eternal? :: Zomato's renamed parent (from 20 Mar 2025), running Zomato, Blinkit, District, Hyperpure.
? Typical Zomato loop length (2025 reports)? :: 2–3 rounds: two technical, one managerial.
? Zomato's heavily weighted final round? :: Mindset, culture and career goals; sometimes with a VP of Tech.
? Zomato OA topics reported? :: DP and graphs.

--- notes
## Company
Eternal (Mar 2025): Zomato
Blinkit
District
Hyperpure.
## Loop
(OA: DP + graphs) → DSA + system design → mindset/culture final (VP, "work principles"). UI: React internals, perf, FE design. Senior loops undocumented.
## Prep
DSA (DP, graphs) and a medium system design in one round
Know the businesses: Zomato, Blinkit, District, Hyperpure
A real "why Zomato" with a product you use
Work principles: prioritising, being wrong, speed
UI: React rendering, reconciliation, memoisation, profiling
Some loops open with an OA: two problems (DP, graphs)
No SDE 2/3 loop documented: ask the recruiter
Rename effective 20 March 2025; app brand unchanged

--- doubts
Q: Is there machine coding at Zomato?
A: The 2025 reports found don't describe one. They describe DSA with system design and a culture round. Senior loops weren't documented, so ask the recruiter.

Q: Who might I meet in the final round?
A: Reports describe a managerial or culture round, and one candidate met the VP of Tech. Prepare to talk about how you work and why Zomato, not only about code.

--- exercises
[say] Answer "Why Zomato?" in 30 seconds with something specific.
A: "I order on Zomato weekly and I'm fascinated by the ten-minute promise on Blinkit: it's a real-time inventory and routing problem with tight latency. I've built inventory reservation systems, and I'd like to work where that problem is the core of the business."

--- pitfalls
- Treating the final round as a formality
- A generic "why Zomato"
- No system design practice for round 1

--- quiz
Q: What carries real weight in Zomato's final round?
- A take-home
- *Mindset, culture fit and career goals
- A puzzle
- Typing speed
W: Some candidates meet a VP of Tech about work principles.

--- sources
- article :: Zomato (Eternal) SDE interview, offer (2025) :: LeetCode Discuss :: https://leetcode.com/discuss/interview-experience/7206483
- article :: Zomato Eternal interview experience :: Medium :: https://medium.com/@shagunydv/zomato-eternal-interview-experience-c9effde999af
- article :: Zomato SDE-1 UI interview :: LeetCode Discuss :: https://leetcode.com/discuss/post/8359475/zomato-sde-1-ui-interview-experience-by-84krj/
- article :: India's Zomato to rebrand as Eternal (2025) :: TechCrunch :: https://techcrunch.com/2025/02/06/indias-zomato-to-rebrand-as-eternal

=== meesho-guide
blurb: Meesho (listed December 2025): SWE I to III levels and pay, thinly documented SDE loops (DSA, LLD such as Snake & Ladder in the hiring-manager round, deep questions on your approach), data-scientist rounds with SQL, statistics, ML and PySpark, an AI engineer track, and post-IPO stock.
signals: You're applying to Meesho | Your HM round includes an LLD problem | You're a data scientist facing SQL and PySpark | You hold or are offered Meesho stock after its IPO
prereq: flipkart-guide

--- lesson
:::words
- **SWE I / II / III**: Meesho's software engineer levels.
- **PySpark**: the Python interface to Apache Spark, for processing data across many machines.
:::

## The problem in plain words

Meesho is now a listed company with liquid stock, but its interview loops are thinly documented. What's known: DSA and LLD rounds, interviewers who dig hard into your chosen approach, and data-science loops heavy on SQL and big-data tools.

:::eli5
Meesho's interviewers are like a curious teacher who keeps asking "why?" after every step until you reach the bottom of your reasoning.
:::

## Levels and pay (levels.fyi, backend, February 2026)

SWE I ≈ ₹24 L to **SWE III ≈ ₹70 L**, median ≈ ₹31 L. Mapping (approximate): **SWE II ≈ Google L4, SWE III ≈ Google L5**. Two 2022 SDE-3 offers (possibly outdated): 43 LPA; and 47 LPA fixed plus about ₹37 L stock over four years.

## The loop (candidate reports)

- **SDE-2 (~2.2 years, around 2022, possibly outdated)**: three rounds; the final **HM round** (1 hour) covered project discussion, behavioural questions and a **Snake & Ladder LLD**.
- **July 2025**: the interviewer "asked about my approach and asked deep questions based on it".
- No 2025 SDE 2/3 loop was well documented.

## Data scientist and AI roles

Prep sites: **SQL, DSA coding, statistics, ML depth, PySpark** and a deep resume-project discussion; Meesho also has an **AI Engineer** track (Interview Query, AIM).

## Stock

Meesho's IPO bid from 3–5 December 2025 at ₹111 and **listed on 10 December 2025 at ₹161.20 (+45%)**; a ₹200 Cr buyback in 2024 covered about 1,700 employees (reputable, exchange documents). Stock grants are now liquid, subject to vesting and trading windows.

## How to use this

- Prepare to defend every choice in your approach: why this data structure, what breaks it, what else you considered.
- Practise a game LLD (Snake & Ladder, Tic-Tac-Toe) in 45 minutes.
- For DS: SQL, statistics (A/B tests), PySpark basics.

--- revise
? Meesho SWE III median (Feb 2026)? :: About ₹70 L.
? Meesho's listing? :: 10 December 2025 at ₹161.20 (+45% over ₹111).
? Reported Meesho HM-round LLD? :: Snake & Ladder.
? Meesho DS loop topics? :: SQL, DSA, statistics, ML depth, PySpark, resume deep dive.

--- notes
## Levels
SWE I ≈ ₹24 L
SWE II (≈ L4)
SWE III ≈ ₹70 L (≈ L5).
## Loop (thin)
DSA
LLD (Snake & Ladder in HM)
deep "why" on approach.
## DS / AI
SQL
DSA
stats
ML
PySpark
resume; AI Engineer track.
## Stock
Listed Dec 2025 (+45%); 2024 buyback ₹200 Cr.

--- doubts
Q: Why so little about Meesho?
A: Few recent senior candidate reports exist. Ask the recruiter for the round list and prepare the standard Indian product loop: machine coding or LLD, DSA, HLD and HM.

Q: Is Meesho stock liquid now?
A: Meesho listed on 10 December 2025, so vested shares can be sold, subject to vesting schedules and company trading windows. Ask about the vesting schedule and any lock-in before comparing offers.

--- exercises
[design] List the classes for Snake & Ladder and one extension seam.
A: Board (size, snakes and ladders as a map from start to end), Player (name, position), Dice (interface: roll), Game (players queue, board, dice, turn loop, winner check). Extension seam: the Dice interface (a crooked dice, two dice) and a rule interface for special squares.

--- pitfalls
- Choosing an approach you can't defend under "why?"
- Skipping PySpark for DS roles

--- quiz
Q: What did a 2025 Meesho candidate notice about interviewers?
- They asked nothing
- *They asked deep questions about the candidate's chosen approach
- They only asked puzzles
- They used AI
W: Be ready to defend each choice.

--- sources
- tool :: Meesho backend software engineer pay :: levels.fyi :: https://www.levels.fyi/companies/meesho/salaries/software-engineer/title/backend-software-engineer
- article :: Meesho SDE-2 interview experience :: LeetCode Discuss :: https://leetcode.com/discuss/post/2918027/meesho-sde-2-interview-experice-by-anony-c1l2/
- article :: Meesho data scientist interview guide :: Interview Query :: https://www.interviewquery.com/interview-guides/meesho-data-scientist
- article :: Meesho IPO listing (2025) :: 5paisa :: https://www.5paisa.com/index.php/news/meesho-ipo-listing

=== cred-guide
blurb: CRED's engineering hiring in Bengaluru: an intro call, a two-hour machine-coding round (a simplified microprocessor, an email-notification system with whitelisting), a technical discussion, hiring manager and HR, every round a knockout; clean naming over cleverness; and CRED's ESOP programmes, including salary-for-ESOP swaps.
signals: You're applying to CRED | Your machine-coding round is two hours on HackerRank or a video call | You're offered part of your pay as ESOPs | You want to know what CRED's interviewers value
prereq: flipkart-guide

--- lesson
:::words
- **Accelerated Wealth Programme**: CRED's scheme letting employees take part of their pay as ESOP grants with faster (one-year) vesting.
:::

## The problem in plain words

CRED's loop is short and strict: a long machine-coding round, then discussions, each a knockout. Under time pressure, **clean, modular code beats clever tricks**.

:::eli5
CRED's machine-coding round is like a calligraphy test: a neat, readable page scores better than a clever but messy one.
:::

## The loop (candidate reports)

**Intro call → machine coding → technical discussion → hiring manager → HR.** "Each round is a knockout round" (Glassdoor). A prep site claims three rounds over 3–5 weeks (unverified).

Reported machine-coding prompts:
- **SDE II (2022, possibly outdated)**: 2-hour machine coding on HackerRank, then a system-design video call.
- **November 2024 backend**: a 2-hour video-call build of a **simplified microprocessor with register operations**.
- An **email-notification system with user whitelisting** (2023) and a **file manager** with folder insertion (intern).

Prep-site advice: under time pressure, **clean naming and modular code beat clever tricks** (PracHub). No CRED level ladder or values were found in the research.

## ESOPs

- A fourth **Accelerated Wealth Programme** brought lifetime buybacks to ₹250 Cr; employees can take **up to 50% of compensation as special-grant ESOPs** with one-year accelerated vesting (Inc42; date unconfirmed). In 2021 CRED let employees sell up to 50% of vested ESOPs.
- Before swapping salary for ESOPs, model the downside: options are illiquid until a buyback or IPO (see [Reading an offer](/learn/offer-anatomy)).

## How to use this

- Practise two-hour builds: an instruction interpreter (registers, ADD/MOV/JMP), a notification service with rules.
- Narrate design choices as you go; name things clearly.

--- revise
? CRED's loop? :: Intro call → machine coding → technical discussion → HM → HR; each a knockout.
? CRED machine-coding length? :: About two hours.
? Reported CRED prompts? :: A simplified microprocessor with registers; email notifications with whitelisting; a file manager.
? What beats clever tricks at CRED (prep site)? :: Clean naming and modular code.
? CRED's ESOP swap? :: Up to 50% of pay as ESOPs with one-year accelerated vesting.

--- notes
## Loop
Intro → MC 2 h (HackerRank or video) → tech discussion → HM → HR. All knockout.
## Prompts
Microprocessor + registers
email notifications + whitelist
file manager.
## Advice
Clean names, modular code > cleverness.
## ESOPs
Buybacks ₹250 Cr lifetime; salary → ESOP swap up to 50%, 1-yr vesting.
## Prep
Two-hour builds: an instruction interpreter, a rules-based notification service
Narrate design choices as you build
Name things clearly; keep classes small
Model ESOP downside before any salary swap
Rounds are knockouts: rest and reset between them
Prompts come from systems, not only CRED's domain

--- doubts
Q: Should I accept salary as ESOPs?
A: Only with money you can afford to have locked up. The swap can pay off if CRED's value rises and buybacks continue, but there's no guarantee of liquidity.

Q: How many rounds does CRED run?
A: Reports describe intro call, machine coding, technical discussion, hiring manager and HR, each a knockout; one prep site says three rounds over 3–5 weeks (unverified). Ask the recruiter.

--- exercises
[design] Sketch the classes for a simplified microprocessor that executes MOV, ADD and JMP on four registers.
A: Registers (array of four ints), Instruction (interface: execute(cpu)), MovInstruction, AddInstruction, JumpInstruction, Parser (text line → Instruction), Cpu (registers, program counter, program list; run loop: fetch, execute, advance unless jumped). New instructions are new classes implementing Instruction.

--- pitfalls
- Clever but unreadable code under time pressure
- Swapping salary for ESOPs without modelling illiquidity

--- quiz
Q: What does CRED reward most in machine coding (prep site)?
- Clever one-liners
- *Clean naming and modular code
- Using many libraries
- Speed alone
W: Readability under time pressure.

--- sources
- article :: CRED interview reviews :: Glassdoor :: https://www.glassdoor.com/Interview/CRED-Interview-E3050300-RVW51242161.htm
- article :: CRED interview experience (Nov 2024) :: Naukri Code360 :: https://www.naukri.com/code360/interview-experiences/cred/interview-experience-nov-2024-exp-0-2-years
- article :: CRED software engineer interview questions guide 2026 :: PracHub :: https://prachub.com/interview-guide/cred-software-engineer-interview-questions-guide-2026
- article :: CRED ESOP buybacks (Accelerated Wealth Programme) :: Inc42 :: https://inc42.com/?p=448158

=== india-startups-guide
blurb: More high-paying Indian product companies: Groww (listed 2025; 1.5–2-hour machine coding on a stock-broker with order matching), Zepto (JavaScript and React machine coding, an IPO filing, a bigger ESOP pool for fewer people), Dream11 (DSA plus "design Zerodha"), Juspay (payments infrastructure, AI engineer roles), plus how to compare Indian offers and the in-person and AI-proctoring trend.
signals: You're applying to Groww, Zepto, Dream11 or Juspay | Your machine coding is an order-matching system | You're a frontend engineer facing React machine coding | You're comparing several Indian startup offers
prereq: flipkart-guide

--- lesson
:::words
- **Order matching**: pairing buy and sell orders by price and time; a **partial fill** is when only part of an order is matched.
- **DRHP (confidential)**: a draft IPO prospectus filed privately with SEBI.
:::

## The problem in plain words

Beyond the big names, several fast-growing Indian companies pay well and run the same machine-coding-plus-design loop, often with prompts from their own domain (trading, fantasy sports, payments).

:::eli5
Each startup's machine-coding problem is a miniature of its own business: a broker asks you to build a tiny exchange, a grocery app a tiny store.
:::

## Groww

- **SDE-II, April 2025**: a **2-hour machine coding** round; rejected because the code didn't "fully" meet expectations "during the debrief" (anecdotal).
- **SDE2, April 2026**: 1.5-hour machine coding to build a **stock-broker system with buy/sell order matching and partial fills** (anecdotal).
- Groww **listed in 2025**, the first Indian startup to IPO after a US-to-India redomicile (TechCrunch); employee stock is liquid.

## Zepto

- **2025 SDE-2**: a **JavaScript** round, **React machine coding**, an HM round; a 2024 report had straight LeetCode problems (anecdotal).
- Confidential IPO filing in December 2025; an IPO was expected around July 2026 (listing status unconfirmed). The ESOP pool grew by about 170M USD while grantees **fell from 2,351 to 1,725** in FY26 (reputable): more stock for fewer people.

## Dream11

- **SDE-2 2024 offer**: mainly **DSA plus system design ("Design Zerodha/Groww")** (anecdotal).
- Older SDE-2 loops (possibly outdated): machine coding (a log parser in 1.5 hours; a food-ordering system).
- The August 2025 online-gaming law's effect on Dream11's hiring wasn't sourced: check current news before applying.

## Juspay

Payments infrastructure. An AI Engineer posting asks for TypeScript/Node.js and "search-aware features" (official). Its reputation for a hiring challenge or Haskell wasn't confirmed by any source.

## Comparing Indian startup offers

Normalise four things (inference from the research):
1. **Fixed pay**: does it include employer PF and gratuity?
2. **Stock**: vesting schedule and real liquidity path: **listed** (Swiggy, Eternal, Meesho, Groww), **buyback-only** (Flipkart, CRED), **IPO pending** (PhonePe, Razorpay, Zepto).
3. **Joining bonus**: is there a clawback if you leave early?
4. **Notice buyout**: will they reimburse it, and up to what cap?

Notice periods of 30–90 days dominate; many product companies reimburse buyouts, often capped. Counter-offers are a major cause of offer drop-offs (recruiter blogs, unverified figures). See [India offer-stage norms](/learn/india-offer-norms).

## The AI and in-person trend

Most Indian employers are going the opposite way from Razorpay's agentic round: **reviving in-person final rounds and AI proctoring** because candidates use AI in virtual rounds, and IIT placement recruiters are working to bar AI tools at test venues (trade press, Mint). **Ask each recruiter whether AI is allowed in each round.**

## How to use this

- Groww: practise an order book with price-time priority and partial fills in 90 minutes.
- Zepto frontend: practise React machine coding (a cart with stock limits, infinite scroll).
- Dream11: a system design for a trading or fantasy-contest platform with spikes.

--- revise
? Groww machine-coding prompt (2026)? :: A stock-broker system with buy/sell order matching and partial fills.
? Zepto SDE-2 frontend loop? :: JavaScript round, React machine coding, HM.
? Dream11 SDE-2 design prompt (2024)? :: "Design Zerodha/Groww".
? Four things to normalise in Indian offers? :: PF in fixed, stock liquidity path, joining-bonus clawback, buyout reimbursement.
? Which Indian companies' stock is listed (late 2026)? :: Swiggy, Eternal, Meesho, Groww.
? Direction of most Indian employers on AI in interviews? :: More proctoring and in-person finals.

--- notes
## Groww
MC 1.5–2 h; stock broker + matching + partial fills; debrief decides. Listed 2025.
## Zepto
JS + React MC + HM. Confidential DRHP Dec 2025; ESOP pool up, grantees down.
## Dream11
DSA + "design Zerodha"; older MC (log parser).
## Juspay
Payments infra; AI engineer (TS/Node).
## Offers
PF?
liquidity (listed / buyback / IPO pending)
clawback?
buyout reimbursed?
## Trend
In-person finals + AI proctoring; ask per round.
## Prep
Groww: order book with price-time priority and partial fills in 90 minutes
Zepto frontend: React machine coding (cart with stock limits, infinite scroll)
Dream11: design a trading or contest platform with traffic spikes
Ask every recruiter whether AI is allowed in each round

--- doubts
Q: How do I match orders with partial fills?
A: Keep buy orders in a max-heap by price (then time) and sell orders in a min-heap. On a new buy, while the best sell price ≤ the buy price and quantity remains, trade the minimum of both quantities, reduce both, and pop any order that reaches zero. Leftover quantity rests in the book.

Q: Do these companies reimburse notice-period buyouts?
A: There's no company-specific data. Recruiter blogs say many product companies and GCCs reimburse buyouts, often capped and against proof. Ask before you accept and get it in the offer letter.

--- exercises
[design] List the classes for Groww's stock-broker machine coding.
A: Order (id, user, side, symbol, price, quantity, remaining, timestamp), OrderBook per symbol (two priority queues), Trade (buy id, sell id, price, quantity), MatchingEngine (place order, match, cancel), Portfolio per user, a driver. Add a lock per order book for concurrent orders.

[choose] Offer A: ₹50 L fixed including PF, liquid listed stock ₹10 L/year. Offer B: ₹54 L fixed excluding PF, ESOPs "worth" ₹20 L/year at a pre-IPO company. Compare.
A: Put both on the same basis: B's fixed is higher once PF is counted the same way. A's stock is cash-like; B's ESOPs depend on an IPO or buyback and an exercise cost. Risk-adjust B's stock (for example value it at a fraction) and ask about buyback history before deciding.

--- pitfalls
- Comparing fixed pay without checking PF
- Valuing pre-IPO ESOPs at their headline number
- Leaving partial fills out of an order-matching build

--- quiz
Q: Which of these is a buyback-only liquidity path (no listing yet)?
- Swiggy
- Meesho
- *Flipkart
- Groww
W: Flipkart has run buybacks but has no IPO date.

Q: What's the trend at most Indian employers on AI during interviews?
- AI required everywhere
- *More AI proctoring and in-person final rounds
- No change
- Only take-homes
W: Razorpay's agentic round is the exception.

--- sources
- article :: Groww SDE-II interview (April 2025) :: LeetCode Discuss :: https://leetcode.com/discuss/post/6683943/
- article :: SDE2 at Groww interview experience (2026) :: LeetCode Discuss :: https://leetcode.com/discuss/post/8021077/sde2-groww-interview-experience-by-_blac-btqn/
- article :: Groww set to become first Indian startup to go public after US-to-India move (2025) :: TechCrunch :: https://techcrunch.com/2025/09/16/groww-backed-by-satya-nadella-set-to-become-first-indian-startup-to-go-public-after-u-s-to-india-move
- article :: Zepto India interview review :: Glassdoor :: https://www.glassdoor.co.in/Interview/Zepto-India-Interview-E5917945-RVW96838882.htm
- article :: Dream11 SDE-2 2024 interview experience, offer :: LeetCode Discuss :: https://leetcode.com/discuss/interview-experience/5841084/Dream11-SDE-2-2024-Interview-Experience-Offer/
- article :: Juspay AI Engineer posting :: Juspay :: https://juspay.io/careers/AE02
- article :: Notice period in India :: Instahyre :: https://resources.instahyre.com/blog/notice-period-in-india/
- article :: Indian recruiters use AI proctoring to curb campus hiring cheating :: NewsBytes :: https://www.newsbytesapp.com/news/science/indian-recruiters-use-ai-proctoring-to-curb-campus-hiring-cheating/tldr

=== india-ai-labs
blurb: Indian AI labs, led by Sarvam AI: ML engineer interviews that probe transformers and the lab's own speech models with little or no DSA, top fresher pay, 46 open roles (inference, agents, forward-deployed engineers), and how Indian e-commerce ML loops differ (SQL, Pandas, maths derivations, production ML design).
signals: You're applying to Sarvam AI or another Indian AI lab | Your ML interview has no DSA but deep transformer questions | You're a forward-deployed or applied AI engineer | You're choosing between an AI lab and an e-commerce ML role
prereq: flipkart-guide

--- lesson
:::words
- **Forward-deployed engineer (FDE)**: an engineer who works with customers to build and deploy the company's AI in their setting.
- **ASR (automatic speech recognition)**: turning speech into text.
- **Inference engineer**: an engineer who makes models run fast and cheaply in production.
:::

## The problem in plain words

Indian AI labs hire differently from e-commerce companies: interviews go deep into **how models work** (transformers, speech models) and may skip DSA entirely, while e-commerce ML loops test SQL, Python, maths derivations and production ML design.

:::eli5
An AI lab interview is like a car-engine design exam; an e-commerce ML interview is like a fleet-manager exam: one asks how the engine works, the other how to keep a thousand delivery vans running on time.
:::

## Sarvam AI

- **46 open roles** as of 2 November 2026 (37 in Bengaluru), including **ML Engineer, ML Engineer–Inference, Applied AI Engineer (Agents)** and **Forward-Deployed Engineers** (CareerIndia, Sarvam careers, AIM).
- **ML engineer loop** (anecdotal): led by the head of the ASR team; ML fundamentals, **transformers**, and Sarvam's own **Bulbul** speech models. A Blind post says there was "**no DSA**" and an **84 LPA fresher offer**.

Prepare: transformer internals ([Multi-head attention and the transformer block](/learn/transformer-block)), speech basics (spectrograms, CTC loss, encoder-decoder ASR), inference optimisation ([The KV cache](/learn/kv-cache), [Quantization](/learn/quantization)), and the lab's published models.

## E-commerce ML loops, compared

| | Indian AI lab (Sarvam) | Indian e-commerce (Flipkart, Swiggy, Meesho) |
|---|---|---|
| Coding | Little or no DSA reported | Python, Pandas, **SQL**, one DSA problem |
| Theory | Transformers, speech models | Derivations (logistic regression, cross-entropy), classic ML |
| Design | Model and inference design | End-to-end pipelines, reranking, recommendations |
| Other | Research depth | Statistics, PySpark, case studies |

See [Flipkart](/learn/flipkart-guide) and [Swiggy](/learn/swiggy-guide) for those loops, and [ML and AI engineer rounds](/learn/ml-rounds) for the general method.

## How to use this

- Read the lab's model cards and papers; be ready to discuss trade-offs in their architecture.
- For FDE roles, prepare a story of shipping a model into someone else's system (integration, evaluation, failure handling).
- Don't skip SQL if you're also interviewing at e-commerce companies.

--- revise
? Sarvam AI's reported ML interview focus? :: ML fundamentals, transformers and its Bulbul speech models; no DSA reported.
? Sarvam AI open roles (Nov 2026)? :: 46 (37 in Bengaluru): ML, inference, applied AI agents, forward-deployed engineers.
? What does a forward-deployed engineer do? :: Works with customers to build and deploy the company's AI in their setting.
? How do e-commerce ML loops differ from AI-lab loops? :: SQL, Pandas, derivations and production pipelines vs model internals.

--- notes
## Sarvam AI
46 roles (37 BLR): MLE, MLE-Inference, Applied AI (Agents), FDE. MLE loop: ASR head, fundamentals, transformers, Bulbul; no DSA; 84 LPA fresher (anecdotal).
## Compare
Lab: internals, inference, research. E-commerce: Python/Pandas/SQL + DSA, derivations, pipelines/reranking, stats, PySpark.
## Prep
Transformer internals: attention, positional encodings, the block
Speech basics: spectrograms, CTC loss, encoder-decoder ASR
Inference: KV cache, quantisation, batching
Read the lab's model cards and papers
FDE roles: a story of shipping a model into someone else's system
Keep basic DSA fluent anyway
Keep SQL fluent if you're also applying to e-commerce ML
Lab design questions: model and inference design
E-commerce design: pipelines, reranking, recommendations
Sarvam India: 37 of 46 roles in Bengaluru

--- doubts
Q: Should I skip DSA prep for AI labs entirely?
A: Not entirely: one report isn't a rule, and many ML roles elsewhere still test coding. Weight your prep toward model internals for labs, but keep basic DSA fluent.

Q: Are Indian AI-lab offers comparable to big tech?
A: One Blind post reports an 84 LPA fresher offer at Sarvam AI, but that's a single anecdote. Ask for the full breakdown (fixed, ESOPs and their liquidity) before comparing.

--- exercises
[say] Explain what CTC loss solves in speech recognition, in 20 seconds.
A: "Audio frames and output characters don't line up one-to-one, and we don't know the alignment. CTC adds a blank symbol and sums the probability over all alignments that collapse to the target text, so the model can be trained without frame-level labels."

--- pitfalls
- Preparing only LeetCode for an AI-lab ML role
- Not reading the lab's own models and papers
- Ignoring SQL for e-commerce ML loops

--- quiz
Q: What did a Sarvam AI ML interview reportedly skip?
- Transformers
- *DSA
- ML fundamentals
- Speech models
W: It focused on model internals.

--- sources
- article :: Sarvam AI careers 2026: open engineering roles :: CareerIndia :: https://www.careerindia.com/news/sarvam-ai-careers-2026-open-engineering-roles-bengaluru-application-guide-011-68035.html
- article :: Sarvam AI opens hiring for forward-deployed engineers :: Analytics India Magazine :: https://analyticsindiamag.com/ai-news/sarvam-ai-opens-hiring-for-forward-deployed-engineers
- article :: Sarvam's AI interviews have no DSA and still offered 84 LPA :: Blind :: https://www.teamblind.com/post/sarvams-ai-interviews-have-no-dsa-and-still-offered-84-lpa-instead-l86l5tp0
- article :: Sarvam AI interview guide :: techinterview.org :: https://www.techinterview.org/post/3233477952/sarvam-ai-interview-guide/
