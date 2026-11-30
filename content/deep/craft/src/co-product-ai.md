=== stripe-guide
blurb: Stripe's work-like interview loop, with Bengaluru hiring for payments, risk and identity: levels with no "Senior" title, a long multi-part coding screen, Bug Squash in an unfamiliar repo, the Integration round against real API docs, system design, a bar raiser, the 2026 AI-assisted coding round, AI rules and pre-IPO equity.
signals: You're applying to Stripe Bengaluru | Your loop has "Bug Squash" or "Integration" | You're told Stripe doesn't ask LeetCode | You got an AI-assisted coding round invitation
prereq: hiring-pipeline

--- lesson
:::words
- **Bug Squash (Bug Bash)**: you get an unfamiliar real codebase with a failing test or an open issue and must find and fix the bug.
- **Integration round**: you build a small feature against unfamiliar API documentation, like a developer integrating with Stripe.
- **Bar raiser**: a senior engineer from outside the hiring team who can veto the hire.
- **Tender offer**: a company-organised sale that lets employees sell some private-company shares before an IPO.
:::

## The problem in plain words

Stripe deliberately avoids puzzle questions. Its rounds look like real work: read a long spec, debug someone else's code, wire up an API from its docs. Candidates who've only drilled LeetCode often find this harder, not easier.

:::eli5
Most companies test whether you can solve a crossword. Stripe hands you a half-built kitchen cabinet, the manufacturer's manual and a squeaky drawer, and watches how you fix it.
:::

## Levels and India

- Titles: L1–L3 are all "Software Engineer"; L4+ is "Staff Software Engineer"; **there's no "Senior" title** (Aced, prep site). Another prep site lists L2/L3 as mid (4–7 years) and L4 as senior (8+ years): the sources conflict.
- Mapping (inference from pay bands): **L2 ≈ Google L4, L3 ≈ Google L5**. A Google L5 candidate usually lands at L3.
- India: Bengaluru roles in payments, risk, identity, cloud security and operations infrastructure; one owns "the technical architecture behind our next generation of payment offerings in India" (official postings). Delivery Center roles are fully in office; some roles allow remote in India. Stripe ranks **#9** on levels.fyi's India leaderboard (L2 median ≈ 107K USD).

## The loop

From Aced (prep site); about **4–8 weeks**:
1. **Recruiter screen** (~30 min).
2. **Technical screen**: one long, multi-part real-world prompt in an online IDE. Scores fast requirement extraction, correct readable code, testing and narration; "time and space complexity carry little weight".
3. **Onsite**:
   - **General coding** (45–60 min): scenario-driven.
   - **Bug Squash** (45–60 min): hypothesis-driven debugging; "a clear diagnosis can count for more than a finished fix". Candidates often call it the hardest round.
   - **Integration** (45–60 min): docs and web search allowed, AI assistants not.
   - **System design** (mid and up): API and data-model clarity.
   - **Behavioural** (~45 min, usually the hiring manager).
   - A **bar raiser** focused on judgement, writing and values; "often the highest-stakes round" (techinterview.org).

Ruby with Sorbet is Stripe's main backend stack, but **you choose your language**. API taste is probed everywhere: **idempotency keys, error semantics, versioning, webhooks, retries**.

## The 2026 AI coding round

From nine candidate reports (April–October 2026, PracHub; nothing official): a multi-part problem solved with the platform's built-in AI assistant (HackerRank chat) while an interviewer watches; for example a **transaction rule engine** that grows from equality rules to AND/OR to parentheses. Reported signals: catching the AI's mistakes, owning the design, writing your own tests, explaining your reasoning. It usually sits alongside Integration, Bug Squash and behavioural.

A Stripe recruiting FAQ (authenticity and date unconfirmed) says not to use AI assistants "during the interview process… unless otherwise agreed in writing". So: **AI only in the round that's explicitly AI-enabled**.

## Values

Operating principles (as listed by a prep site): Users first; Create with craft and beauty; Move with urgency and focus; Collaborate without ego; Obsess over talent; Stay curious. Stripe also has a strong **writing culture**: the bar raiser looks at how clearly you communicate.

## Offers

Stripe is private: equity is illiquid until a tender or an IPO; Stripe ran tenders in 2023 and 2024 (prep site). No source covers refresh grants.

## Common mistakes

Optimising before the code works; skimming multi-part prompts; picking an API endpoint before reading the docs; coding silently or skipping tests; a generic "why Stripe"; underestimating writing and the bar raiser.

## How to use this

- Practise in **unfamiliar open-source repos** under a timer: reproduce, hypothesise, bisect, fix, add a test.
- Read API docs end to end before coding (try a public payments or messaging API).
- Revise [API design: idempotency, versioning and errors](/learn/api-design).

--- revise
? Stripe's mid and senior levels (inference)? :: L2 ≈ Google L4; L3 ≈ Google L5 (no "Senior" title).
? Stripe's distinctive onsite rounds? :: Bug Squash (debug an unfamiliar repo) and Integration (build from API docs).
? What does Stripe's technical screen downplay? :: Time and space complexity; it scores requirements, correct readable code, testing, narration.
? In Bug Squash, what can count more than a finished fix? :: A clear diagnosis.
? Are AI tools allowed in Stripe's Integration round? :: Docs and web search yes, AI assistants no.
? Reported 2026 Stripe AI-round example? :: A transaction rule engine growing to AND/OR and parentheses.
? API topics probed across Stripe rounds? :: Idempotency keys, error semantics, versioning, webhooks, retries.

--- notes
## Levels
L1–L3 "Software Engineer", L4+ Staff; L2 ≈ L4, L3 ≈ L5 (inference). India #9 (≈ 107K USD).
## Loop (4–8 weeks)
Recruiter → long multi-part screen (complexity matters little) → onsite: coding
Bug Squash
Integration (docs ok, no AI)
system design
HM behavioural
bar raiser (veto).
## AI round (2026, reports)
HackerRank AI chat; rule engine; catch AI mistakes, own design, own tests. FAQ: no AI elsewhere.
## Culture
Users first
craft
urgency
no ego
talent
curious. Writing matters.
## Equity
Private; tenders 2023, 2024.

--- doubts
Q: Should I still practise LeetCode for Stripe?
A: Some, for fluency, but weight your prep toward multi-part practical problems, debugging unfamiliar code and reading API docs. Complexity analysis carries little weight in the screen.

Q: Is the Bengaluru loop the same as the US loop?
A: No source says it differs.

--- exercises
[plan] You have 50 minutes in Bug Squash with a failing test in an unfamiliar repo. Plan the steps.
A: 0–5: read the issue and failing test; restate the expected vs actual behaviour. 5–15: run the test, skim the code path, form a first hypothesis aloud. 15–35: confirm or reject hypotheses with prints, a debugger or a smaller test; narrate each. 35–45: fix, run all tests, add a regression test. 45–50: explain root cause and any related risks. If time runs out, a clear diagnosis still scores.

[design] Sketch the data model and API for a webhook delivery feature with retries.
A: Tables: endpoints (url, secret, enabled), events (id, type, payload, created), deliveries (event_id, endpoint_id, attempt, status, next_attempt_at, last_error). API: POST /endpoints, GET /events/{id}, POST /deliveries/{id}/retry. Sign each payload with the endpoint secret; retry with exponential backoff up to a limit; receivers dedupe by event id because delivery is at-least-once.

--- pitfalls
- Drilling only puzzles for a work-like loop
- Coding before reading the API docs
- Using AI outside the AI-enabled round
- A vague "why Stripe"

--- quiz
Q: What does Stripe's Bug Squash round reward most?
- Typing speed
- *Hypothesis-driven debugging and a clear diagnosis
- Big-O analysis
- Memorised algorithms
W: A clear diagnosis can count for more than a finished fix.

Q: Which Stripe title doesn't exist?
- Software Engineer
- Staff Software Engineer
- *Senior Software Engineer
- Principal
W: L1–L3 are all "Software Engineer".

--- sources
- article :: Stripe software engineer interview guide :: Aced :: https://www.aced.io/guides/stripe-software-engineer-interview
- article :: Stripe interview guide :: techinterview.org :: https://www.techinterview.org/companies/stripe/
- article :: Stripe AI coding interview: how the round works :: PracHub :: https://prachub.com/resources/stripe-ai-coding-interview-how-the-round-works-and-how-to-prepare
- article :: Software engineer, payments risk (Bengaluru listing) :: Stripe :: https://stripe.com/jobs/listing/software-engineer-payments-risk/4952353
- article :: Stripe onsite interview: Bug Squash :: Blind :: https://www.teamblind.com/post/stripe-onsite-interview-bug-squash-bqug02mq
- tool :: India software engineer pay leaderboard :: levels.fyi :: https://www.levels.fyi/leaderboard/Software-Engineer/All-Levels/country/India/

=== databricks-guide
blurb: Databricks engineering hiring, Bengaluru first, from its official April 2025 interview-prep document: recruiter and technical screens, team matching, a panel of four to six (Coding, Algorithm, System Programming, Architecture, Domain Deep Dive, Cross-Functional), database-track rounds, a hiring committee, heavily weighted references, and the India expansion.
signals: You're applying to Databricks Bengaluru | Your panel includes "System Programming" | You're on the database track and see "Databases Papers" | You've been asked for references after the panel
prereq: hiring-pipeline

--- lesson
:::words
- **System Programming round**: designing system components in pseudocode with threads, synchronisation, I/O, buffering and caching.
- **Architecture round**: designing an end-to-end system "from database to UI" on a whiteboard tool.
- **Domain Deep Dive**: a conversation about architecture and scaling problems you've solved.
- **Databases Papers**: an open-book, seminar-style discussion of database research on query optimisation and execution (database track).
:::

## The problem in plain words

Databricks publishes exactly which round types it uses and what each scores. The round most candidates under-prepare is **System Programming**: concurrency and I/O design in pseudocode, closer to an operating-systems exam than a LeetCode round. References also count for a lot.

:::eli5
Databricks is like a workshop that tests whether you can build the machine, not only drive it: how the gears (threads) mesh, where the oil (data) is buffered, and what happens when two people pull the same lever.
:::

## India

In April 2025 Databricks announced over **250M USD of investment in India over three years**; its Bengaluru R&D centre had more than 100 engineers with plans for 100+ more that year (official). A new Bengaluru office opened in February 2025, and Bengaluru is the hub of its R&D expansion (2026 reporting).

## Levels

No official ladder was fetched. Mapping (inference): Databricks L4 ≈ Google L4, L5 ≈ Google L5. Verify on levels.fyi. Databricks didn't appear in the India top 50 (possibly a small sample).

## The official process (April 2025 PDF)

Recruiter screen (30 min) → **technical screen** (1 hour) → **team matching** → **full panel** (4–6 interviews × 1 hour) → **hiring committee** → **references** → offer. Coding is on CoderPad: "We are language agnostic… but we do expect fluency in the programming language of your choice."

### Panel round types (official)

| Round | What it scores |
|---|---|
| **Coding** | "Production-quality code… clean code organization, comprehensive test coverage, and careful edge case handling", plus Big-O |
| **Algorithm** | CS fundamentals, data-structure choice, complexity, testing strategy |
| **System Programming** | "Multi-threading, synchronization, I/O operations, and performance optimization"; design components (files, buffering, caching, storage, concurrency) in pseudocode, single- and multi-threaded; separation of concerns, cohesion, coupling, SRP |
| **Architecture** | End-to-end systems "from database to UI" on CoderPad Draw: APIs, networking, concurrency, caching, replication, consistency, failure handling |
| **Domain Deep Dive** | Architecture and scaling challenges you've solved |
| **Cross-Functional / HM** | Career, motivation, cross-team collaboration; explain projects "avoiding company-specific terminology" |

Front-end and full-stack tracks have their own rounds (front-end code, front-end systems, product design with a designer, front-end infrastructure). The **database track** adds Storage, Stream Processing and **Databases Papers**.

## References and the committee

References usually come from one manager and two more-senior teammates and are "weighted heavily" (prep site). The committee can reject after references (anecdotal); final approval reportedly rests with an engineering VP, or the CEO at high levels (anecdotal). **Line up references early**.

## India reports

A Bengaluru senior loop (June 2025): five rounds: two system design (single-box and distributed), one coding, two behavioural/deep-dive (anecdotal). A 2026 review: "heavy live coding… compile, run, and debug". Glassdoor's average is about 35 days; some call it disorganised.

## How to use this

- Practise System Programming: a thread-safe bounded buffer, an LRU cache with concurrent readers, a write-ahead log with batching. See [Producer–consumer](/learn/producer-consumer) and [Concurrent collections](/learn/concurrent-collections).
- Explain projects without your company's internal names.
- Contact your references before the panel.

--- revise
? Databricks' official process? :: Recruiter → technical screen → team matching → panel of 4–6 → hiring committee → references → offer.
? What does the System Programming round cover? :: Multi-threading, synchronisation, I/O and performance, designed in pseudocode.
? What does the Architecture round cover? :: End-to-end systems "from database to UI": APIs, caching, replication, consistency, failures.
? Extra rounds on the database track? :: Storage, Stream Processing, and the open-book Databases Papers seminar.
? Who usually gives Databricks references? :: One manager and two more-senior teammates; weighted heavily.
? Databricks India investment (2025)? :: Over 250M USD over three years; Bengaluru R&D growing.

--- notes
## India
>250M USD over 3 yrs (Apr 2025); Bengaluru R&D 100+ engineers, +100.
## Process (official)
Recruiter 30 → tech screen 60 → team match → panel 4–6 × 60 → HC → references → offer. CoderPad; any language, fluent.
## Rounds
Coding (production quality, tests)
Algorithm
**System Programming** (threads, sync, I/O, pseudocode)
Architecture (DB → UI)
Domain Deep Dive
Cross-Functional/HM (no internal jargon). DB track: Storage, Streams, Papers.
## References
1 manager + 2 senior peers, heavy weight; HC can reject after.

--- doubts
Q: Is System Programming the same as system design?
A: No. System design is distributed architecture; System Programming is how components work inside one machine: threads, locks, buffers, files, I/O. Prepare both.

Q: Does Databricks allow AI tools?
A: No official policy was found. Assume none unless told.

--- exercises
[design] In System Programming style, sketch a thread-safe bounded buffer and its two operations.
A: Fields: array of capacity N, head, tail, count, one mutex, two condition variables (notFull, notEmpty). put(x): lock; while count == N wait(notFull); write at tail, advance, count++; signal(notEmpty); unlock. take(): lock; while count == 0 wait(notEmpty); read at head, advance, count−−; signal(notFull); unlock. Use while loops, not if, because of spurious wake-ups.

[say] Explain a project to the Cross-Functional interviewer without company jargon.
A: Replace internal names with plain descriptions: not "I migrated Hermes to Atlas", but "I moved our order-notification service from a single database to a sharded one, because peak traffic was overloading it; latency fell from 900 ms to 120 ms."

--- pitfalls
- Skipping System Programming prep
- Internal jargon in the Cross-Functional round
- Leaving references until the last minute

--- quiz
Q: Which Databricks round do candidates from Google-style loops most often under-prepare?
- Coding
- *System Programming
- Recruiter screen
- Behavioural
W: It tests concurrency and I/O design in pseudocode.

Q: What happens after the Databricks panel and committee?
- Offer immediately
- *References, weighted heavily
- A take-home
- Another panel
W: The committee can still reject after references.

--- sources
- article :: Engineering interview prep (PDF, April 2025) :: Databricks :: https://www.databricks.com/sites/default/files/2025-04/engineering-careers-site-interview-prep-april-2025-002.pdf
- article :: Databricks to invest over 250 million USD in India (2025) :: Databricks :: https://databricks.com/company/newsroom/press-releases/databricks-invest-over-us250-million-india-over-next-three-years
- article :: Databricks Bengaluru: scaling innovation :: Databricks :: https://databricks.com/blog/databricks-bengaluru-scaling-innovation-and-building-future-data-ai
- article :: Databricks software engineer interview :: DataInterview :: https://www.datainterview.com/blog/databricks-software-engineer-interview
- article :: Databricks senior software engineer, Bengaluru (2025) :: Jointaro :: https://www.jointaro.com/interviews/companies/databricks/experiences/senior-software-engineer-bengaluru-june-1-2025-no-offer-negative-33abc191

=== airbnb-guide
blurb: Airbnb in Bengaluru (a tech hub since 2022, #3 on levels.fyi's India leaderboard): G-levels, a CoderPad screen where code must run, an onsite with DP-heavy coding, a code-review round, system design scored on double-booking, and two core-values interviews that can veto a strong technical result.
signals: You're applying to Airbnb Bengaluru | The recruiter mentions G8 or G9 | Your loop has a code-review round | You're told the values interviews can veto
prereq: hiring-pipeline

--- lesson
:::words
- **G7 / G8 / G9 / G10**: Airbnb's engineering levels: G8 mid, G9 senior, G10 staff.
- **Code review round**: you review a seeded pull request for logic, security and structural problems.
- **Core values interview**: a round, often with people outside the hiring team, that checks how you live Airbnb's values; it can veto the hire.
:::

## The problem in plain words

Airbnb's loop is centralised and demanding: code must actually run, coding leans on dynamic programming, and two values interviews run by outsiders can overturn strong technical feedback.

:::eli5
At Airbnb you're auditioning as a host, not just a builder. You can build a perfect house, but if the guests' representatives don't think you'd be a good host, you don't get the keys.
:::

## India

Airbnb announced its **Bengaluru technology hub on 12 March 2022**, initially "a few hundred" people (official); current Bangalore postings include senior roles in AI products, payments data and growth platform. Airbnb is **#3** on levels.fyi's India leaderboard (G9 median ≈ 126K USD).

## Levels

US pay (levels.fyi via a prep site, mid-2026): G7 ≈ 155–220K, G8 ≈ 230–330K, G9 ≈ 380–550K, G10 ≈ 550–685K USD. Mapping (inference): **G8 ≈ Google L4, G9 ≈ Google L5**.

## The loop

From techinterview.org (prep site, July 2026); about **3–5 weeks**:
1. Recruiter screen (30 min).
2. **CoderPad technical screen** (60 min): **code must execute**. Airbnb "doesn't accept pseudocode" (interviewing.io).
3. **Onsite, 4–6 rounds**:
   - **Coding**: LeetCode medium–hard with **more dynamic programming than peers**, framed around bookings, listings and availability; incremental testing is scored.
   - **Code review** (~60 min): a seeded PR; find logic, security and structural issues and **separate merge-blocking problems from follow-ups**.
   - **System design** (mid and up, 60–75 min): a vague prompt such as a booking system, scored on scoping, consistency and **race conditions like double-booking**.
   - **Two core-values interviews** (45–60 min each), often with people outside the hiring team, with "genuine veto power".
4. **Team matching** at the end (the process is centralised).

## Core values

**Champion the Mission · Be a Host · Embrace the Adventure · Be a Cereal Entrepreneur** (the last refers to the founders selling cereal boxes to fund the company: scrappy resourcefulness). Prepare **at least two stories per value** (inference): the values rounds act like a bar raiser.

## Common mistakes

Pseudocode; writing a lot before running anything; no DP practice; nitpicking style in code review while missing a security bug; a generic "why Airbnb"; treating values rounds as a formality.

## How to use this

- Practise DP on booking-style problems (maximum non-overlapping bookings, calendar availability).
- Practise reviewing PRs: look for injection, missing auth checks, race conditions first, then style.
- Practise the values rounds: [Airbnb core values](/mock?kind=behavioral&company=airbnb).

--- revise
? Airbnb mid and senior levels (inference)? :: G8 ≈ Google L4; G9 ≈ Google L5.
? Airbnb's India rank on levels.fyi (Nov 2026)? :: #3 (G9 median ≈ 126K USD).
? Does Airbnb accept pseudocode? :: No; code must run.
? Which topic is heavier in Airbnb coding? :: Dynamic programming, framed around bookings and availability.
? What does Airbnb's code-review round score? :: Finding logic, security and structural issues, and separating blockers from follow-ups.
? Airbnb's four core values? :: Champion the Mission, Be a Host, Embrace the Adventure, Be a Cereal Entrepreneur.
? Can values interviews veto a hire? :: Yes, reportedly.

--- notes
## India
Bengaluru hub (Mar 2022). India #3 (G9 ≈ 126K USD).
## Levels
G8 ≈ L4
G9 ≈ L5 (inference).
## Loop (3–5 weeks)
Recruiter → CoderPad (runs, no pseudocode) → onsite: coding (DP-heavy)
code review (blockers vs follow-ups)
system design (double-booking)
2 × values (outsiders, veto) → team match.
## Values
Mission
Host
Adventure
Cereal Entrepreneur. 2 stories each.
## Prep
DP on booking-style problems
Review PRs: security and races first, style last
Run code early and often; never pseudocode

--- doubts
Q: How do I prevent double-booking in a design answer?
A: Make the reservation atomic per listing and date range: a unique constraint on (listing, night) rows, or a conditional update inside a transaction, plus a short hold with expiry while payment completes. Mention idempotency for retried requests. See [Distributed locks and fencing tokens](/learn/distributed-locks) for the trade-offs.

Q: Is the Bengaluru loop the same as the US loop?
A: No source says otherwise.

--- exercises
[fix] In a code-review round you find: a SQL query built by string concatenation, a missing null check, and inconsistent naming. Order your comments.
A: Blocking first: the SQL injection (use parameterised queries), then the null check (crash risk). Non-blocking follow-up: naming consistency. Say which are merge-blocking.

[say] Tell a "Be a Cereal Entrepreneur" story outline.
A: A time you solved a problem scrappily with limited resources: "We had no budget for a load-testing tool before launch, so I wrote a 200-line script replaying production logs at 5× speed; it found a connection-pool limit two days before launch."

--- pitfalls
- Pseudocode or untested code
- Missing security bugs in code review
- Weak DP
- Treating values rounds as small talk

--- quiz
Q: What should come first in your Airbnb code-review comments?
- Style nits
- *Merge-blocking issues like security bugs
- Praise
- Formatting
W: Separate blockers from follow-ups.

Q: Who often runs Airbnb's core-values interviews?
- The CEO
- *People from outside the hiring team
- Recruiters only
- An AI
W: And they can veto.

--- sources
- article :: New Bengaluru tech hub (2022) :: Airbnb Newsroom :: https://news.airbnb.com/en-in/new-bengaluru-tech-hub-to-be-part-of-airbnbs-ongoing-investment-in-india%EF%BF%BC
- article :: Airbnb interview guide :: techinterview.org :: https://www.techinterview.org/post/3233476842/airbnb-interview-guide/
- article :: Airbnb software engineer interview guide :: Exponent :: https://www.tryexponent.com/guides/airbnb-software-engineer-interview
- article :: Airbnb interview questions :: interviewing.io :: https://interviewing.io/airbnb-interview-questions
- tool :: India software engineer pay leaderboard :: levels.fyi :: https://www.levels.fyi/leaderboard/Software-Engineer/All-Levels/country/India/

=== coinbase-guide
blurb: Coinbase, the company that rebuilt its interview loop around AI: its own account of the 2025–26 phases (an AI-enabled frontend pilot, backend interviews in existing repos, an AI Fluency rubric in every round), the CEO's AI mandate, the classic loop it replaced, mission alignment, and its India tech hub.
signals: You're applying to Coinbase India | You're told AI tools are allowed and graded | You've never practised coding with an AI assistant in a real repo | You wonder if you need crypto knowledge
prereq: hiring-pipeline

--- lesson
:::words
- **AI Fluency rubric**: Coinbase's criteria for judging how you use AI: usage, application (when AI fits or doesn't), and understanding its limits (privacy, security).
- **Repo-based interview**: a task inside an existing codebase (debugging, code review, a rollback scenario) rather than a blank editor.
- **CodeSignal**: an online assessment platform; Coinbase's version is a practical multi-part problem.
:::

## The problem in plain words

Coinbase is the clearest example of a company that **expects** you to use AI in interviews and grades how well you do it. Preparing with unaided LeetCode alone prepares you for the wrong test.

:::eli5
It's a driving test where you're expected to use the car's lane-assist, and the examiner marks whether you notice when it steers you towards the kerb.
:::

## Why Coinbase rebuilt its loop

From Coinbase's engineering blog "Interviewing Engineers in the AI Era: Lessons from a Year of Rebuilding" (official, read via a summary because the page refused automated fetches):
- The AI-generated share of merged code went from **5.7% (Q1 2025) to about 80% (Q1 2026)**.
- The old system-design round tested memorised patterns, and two rounds correlated at 84% (they measured the same thing).
- **Phase 1 (H2 2025)**: an AI-enabled frontend interview pilot; questions redesigned because AI could solve the old ones.
- **Phase 2 (January 2026)**: backend interviews with **debugging, code review and rollback scenarios in existing repositories**.
- **Phase 3 (March 2026)**: AI-usage criteria in **every** round.
- Live signals: repo-based coding and debugging; AI-assisted system design (pilot) focused on constraints and trade-offs; behavioural questions asking for **concrete examples of how you use AI**.
- Principle: no new rounds unless a new signal replaces an old one.

Context: in August 2025 CEO Brian Armstrong ordered engineers to adopt AI coding tools and fired some who had no good reason not to (TechCrunch, Fortune; reputable).

## The current loop (reports)

- Since March 2026 the coding pre-screen is AI-assisted, and live coding allows AI and docs "as you would use them at work" (prep site).
- A candidate: the AI round is "designed to learn how you work with AI, not to accomplish the particular goal" (anecdotal).
- Hiring is **decentralised**: each team runs its own funnel (interviewing.io).

The **classic loop** (official blog, date unconfirmed, possibly older): a ~30-minute assessment of cognitive ability and culture alignment, then CodeSignal (practical, multi-part), then up to four 1:1 interviews. Candidates also report a CCAT-style test and an ethics question about working in finance.

## Mission and crypto

A 2025 candidate said crypto knowledge wasn't needed, but Coinbase "cares a lot about culture and mission alignment" (anecdotal). Prepare a genuine answer on why its mission interests you.

## India

Coinbase built an India tech hub in **Bengaluru and Hyderabad** in 2022–23 despite halting services for Indian customers (reputable). It appears near the top of levels.fyi's India staff-level leaderboard. Mapping (inference): IC4 ≈ Google L4, IC5 ≈ Google L5. A 2026 candidate's process was left "in limbo" by a layoff (anecdotal).

## How to use this

- Practise in an existing repo with an assistant: ask it to explain code, propose a fix, write tests; **verify** every suggestion and say why you accept or reject it.
- Prepare two stories about using AI at work: one where it helped, one where you caught it being wrong.
- Know the limits: never paste secrets or private data into an assistant.

--- revise
? Coinbase's three AI Fluency criteria? :: Usage; application (when AI fits or doesn't); understanding limits (privacy, security).
? Coinbase's three rebuild phases? :: AI-enabled frontend pilot (H2 2025); backend in existing repos (Jan 2026); AI criteria in every round (Mar 2026).
? AI share of merged code at Coinbase, Q1 2026? :: About 80% (from 5.7% in Q1 2025).
? Are AI tools allowed in Coinbase live coding (2026 reports)? :: Yes, "as you would use them at work", and graded.
? Is crypto knowledge required? :: Reportedly no, but mission alignment matters.

--- notes
## Why
AI code share 5.7% → ~80%; old design round memorised; two rounds 84% correlated.
## Phases
H2 2025 FE pilot
Jan 2026 backend repo tasks (debug, review, rollback)
Mar 2026 AI criteria everywhere.
## Rubric
Usage
application
limits (privacy, security). Behavioural: concrete AI examples.
## Loop
AI-assisted pre-screen; live coding with AI + docs; decentralised teams. Classic: culture/cognitive test → CodeSignal → 4 × 1:1.
## India
Bengaluru + Hyderabad hub (2022–23).

--- doubts
Q: If AI is allowed, can I let it write everything?
A: No. The round is "designed to learn how you work with AI", and the rubric includes knowing when AI doesn't fit and its limits. Direct it, check it and own the result.

Q: Does this mean other companies allow AI too?
A: No. Policies split sharply: Anthropic bans AI unless stated, LinkedIn only in its AI round, Google disqualifies AI use. Always ask per round (see [AI tools and in-person rounds](/learn/ai-tools-policy)).

--- exercises
[say] "Tell me how you use AI in your work." Give a balanced 45-second answer.
A: "I use an assistant for boilerplate, test scaffolding and explaining unfamiliar code. I always read and run what it produces. Last month it suggested a retry loop that would have hammered a payment API without backoff; I caught it in review and added jittered backoff. I never paste customer data or secrets into it, and for security-sensitive code I write and review it myself."

[plan] You'll get a debugging task in an existing repo with AI allowed. List your steps.
A: Reproduce the bug; ask the AI to summarise the relevant module; form your own hypothesis; ask the AI for candidate causes and compare; confirm with a test; apply the smallest fix; ask the AI for edge-case tests and review them; explain the root cause and why you trust the fix.

--- pitfalls
- Practising only unaided LeetCode for an AI-graded loop
- Accepting AI output without verifying it
- Pasting secrets or private data into an assistant
- No mission answer

--- quiz
Q: What does Coinbase's AI Fluency rubric include?
- Typing speed
- *Knowing when AI fits and its limits, including privacy and security
- Using the most expensive model
- Never using AI
W: Usage, application and understanding limits.

Q: Since January 2026, Coinbase backend interviews use…
- Puzzles
- *Debugging, code review and rollback scenarios in existing repositories
- Whiteboard trivia
- Only take-homes
W: Phase 2 of its rebuild.

--- sources
- article :: Interviewing engineers in the AI era (summary of Coinbase's blog) :: Coinbase, via summary :: https://scrapbox.io/ohbarye/Interviewing_Engineers_in_the_AI_Era:_Lessons_from_a_Year_of_Rebuilding
- article :: Coinbase CEO explains why he fired engineers who didn't try AI (2025) :: TechCrunch :: https://techcrunch.com/2025/08/22/coinbase-ceo-explains-why-he-fired-engineers-who-didnt-try-ai-immediately
- article :: Coinbase software engineer interview :: DataInterview :: https://www.datainterview.com/blog/coinbase-software-engineer-interview
- article :: Coinbase interview questions :: interviewing.io :: https://interviewing.io/coinbase-interview-questions
- article :: Coinbase expanding India tech hub :: Forkast :: https://forkast.news/headlines/coinbase-expanding-india-tech-hub/

=== snowflake-guide
blurb: Snowflake's interview loop and its India presence (a Pune centre of excellence, a Bengaluru office from 2025, an India R&D centre still only "considered"): the phone screen, an optional take-home, an onsite with a database-internals deep dive (optimiser, execution, columnar storage, distributed metadata), C++ for engine roles, and cost and multi-tenancy red flags.
signals: You're applying to Snowflake Pune or Bengaluru | Your onsite includes a database or systems deep dive | You're a C++ engineer targeting a query engine | You want to know whether Snowflake does core R&D in India
prereq: hiring-pipeline

--- lesson
:::words
- **Cost-based optimiser**: the part of a database that picks a query plan by estimating the cost of alternatives from statistics.
- **Columnar storage**: storing each column's values together, so queries read only the columns they need and compress well.
- **Micro-partitions / zone maps**: small immutable chunks of a table with min/max values per column, letting the engine skip chunks that can't match.
- **Vectorised execution**: processing batches of values at once (often with SIMD CPU instructions) instead of one row at a time.
:::

## The problem in plain words

Snowflake is a cloud data warehouse, and its distinctive interview signal is **database-internals depth**. Core query-engine roles want strong C++. In India, most hiring is outside the core engine.

:::eli5
Interviewing at Snowflake is like applying to build engines for a racing team: they want to know how fuel injection and gear ratios work, not only how to drive fast.
:::

## India

- A **Pune centre of excellence** and a new **Bengaluru office (August 2025)**; about 600 India staff in mid-2025 with a target above 700 by year-end (reputable).
- In June 2025 the CEO said Snowflake is "actively considering setting up our R&D centre in India soon"; in 2026 a co-founder framed it as "timing, not talent" (reputable). **No confirmed India R&D centre.**
- Inference: India work is mainly platform, customer experience and GCC-style; core-engine roles sit mostly in the US and Europe. India SWE interview reports are thin.

## Levels and pay

US (prep site, 2025): MTS1/SWE ≈ 280–450K, MTS2/Senior ≈ 420–640K USD, RSUs vesting quarterly over four years. Mapping (inference): **MTS1 ≈ Google L4, MTS2/Senior ≈ Google L5**.

## The loop

From techinterview.org (prep site, 2026):
1. Recruiter screen (30 min).
2. Technical phone screen (60 min): medium–hard, often systems-oriented.
3. A **take-home** for some senior and staff roles (4–6 hours: a small database primitive or query component).
4. **Onsite, 4–5 rounds**: two coding (algorithms and applied systems), system design, a **database/systems deep dive**, behavioural/HM, sometimes values.

### Deep-dive topics

| Area | Topics |
|---|---|
| Optimiser | Cost-based optimisation, the Cascades framework, statistics freshness |
| Execution | Pipelined vs materialised, vectorised/SIMD, predicate pushdown |
| Storage | Columnar compression, zone maps and min/max pruning, micro-partitions, clustering |
| Distributed | Raft for metadata, shuffle, data skew, elastic scheduling |

Example prompt: "Design the query-statistics system feeding the cost-based optimizer." Languages: C++17/20 for the engine (a high bar), Java for services, Go for infrastructure, Python for data and ML.

## Red flags (prep site)

Weak C++ for engine roles; dismissing the database domain; **hand-waving on cost** (customers pay per compute); ignoring **multi-tenancy**.

## How to use this

- Ask whether the India role touches the engine; prepare accordingly.
- Revise columnar storage and query execution from the HLD chapters ([Column stores, OLAP and warehouses](/learn/olap-columnar)).
- In any design answer, state the compute cost and the multi-tenant isolation plan.

--- revise
? Snowflake's distinctive interview signal? :: Database-internals depth: optimiser, execution, columnar storage, distributed metadata.
? Snowflake India presence (2025–26)? :: Pune centre of excellence, Bengaluru office (Aug 2025); an India R&D centre only "considered".
? Language for Snowflake's core engine? :: C++17/20, with a high bar.
? What are zone maps for? :: Min/max per chunk so the engine can skip chunks that can't match a filter.
? Two Snowflake design red flags? :: Hand-waving on cost; ignoring multi-tenancy.

--- notes
## India
Pune CoE
Bengaluru (Aug 2025)
~600–700 staff
R&D centre not confirmed. Mostly non-engine roles (inference).
## Loop
Recruiter → 60-min systems-flavoured screen → (take-home 4–6 h, senior) → onsite 4–5: 2 coding
design
DB deep dive
HM (· values).
## Deep dive
Optimiser (CBO, Cascades, stats)
execution (vectorised, pushdown)
storage (columnar, zone maps, micro-partitions)
distributed (Raft, shuffle, skew).
## Red flags
Weak C++
no DB interest
ignoring cost
ignoring multi-tenancy.

--- doubts
Q: I'm not a database engineer. Is Snowflake out of reach?
A: Not for platform, services or infrastructure roles, which use Java and Go. The deep dive is most intense for engine roles. Show curiosity about the domain anyway; dismissing it is a stated red flag.

Q: Is the take-home for every Snowflake candidate?
A: No. Reports describe a 4–6-hour take-home only for some senior and staff roles, usually a small database primitive or query component. Ask the recruiter; if you get one, write tests and a short design note.

--- exercises
[say] Explain predicate pushdown in 20 seconds.
A: "Instead of reading all the data and filtering afterwards, the engine pushes the filter down to the scan, ideally to the storage layer, so it skips partitions and rows that can't match. With zone maps, a filter like date > '2026-01-01' can skip whole micro-partitions whose max date is earlier."

[design] Outline the query-statistics system that feeds a cost-based optimiser.
A: Collect per-column stats (row counts, distinct-value sketches like HyperLogLog, min/max, histograms) when micro-partitions are written; merge them per table; store them in the metadata service; refresh incrementally on writes and flag stale stats; the optimiser reads them to estimate selectivity and join sizes. Discuss accuracy vs cost and multi-tenant isolation of metadata.

--- pitfalls
- Ignoring compute cost in designs
- Weak C++ for engine roles
- Assuming India roles are core-engine roles

--- quiz
Q: What does columnar storage help most with?
- Single-row updates
- *Analytic queries that read a few columns of many rows
- Network latency
- Authentication
W: Queries read only needed columns, and columns compress well.

Q: Has Snowflake confirmed an India R&D centre (as of late 2026)?
- Yes, in Pune
- *No; it was "actively considered"
- Yes, in Hyderabad
- It closed it
W: Pune is a centre of excellence; Bengaluru an office.

--- sources
- article :: Snowflake interview guide :: techinterview.org :: https://www.techinterview.org/companies/snowflake/
- article :: Snowflake interview guide 2026: query engines and distributed SQL :: techinterview.org :: https://www.techinterview.org/post/3233460304/snowflake-interview-guide-2026-cloud-data-warehouse-query-engines-and-distributed-sql/
- article :: Snowflake eyes India for new R&D centre (2025) :: Business Standard :: https://www.business-standard.com/companies/news/snowflake-eyes-india-for-new-rd-centre-expand-coe-in-pune-125060400880_1.html
- article :: Snowflake opens Bengaluru office (2025) :: YourStory :: https://yourstory.com/ai-story/snowflake-bengaluru-office-india-expansion

=== rubrik-guide
blurb: Rubrik, a data-security company with a large Bengaluru engineering presence and top-20 India pay: its loops (hard DSA, "system coding" rounds on concurrency primitives such as a bounded thread-safe queue, a thread pool and a reader-writer lock, system design, hiring manager), the roughly 21% reported pass rate, and how to prepare.
signals: You're applying to Rubrik Bengaluru | Your loop has a "system coding" round | You're asked to implement a thread pool or a reader-writer lock | You heard Rubrik's coding rounds are hard
prereq: hiring-pipeline

--- lesson
:::words
- **System coding**: implementing concurrency building blocks (queues, thread pools, locks) correctly, with tests.
- **Reader-writer lock**: a lock that lets many readers in at once but gives a writer exclusive access.
- **Thread-pool executor**: a fixed set of worker threads that take tasks from a queue.
:::

## The problem in plain words

Rubrik pays near the top of the Indian market and runs a hard loop. Its distinctive round asks you to build **concurrency primitives** yourself. Evidence is almost entirely from candidate reports.

:::eli5
Other companies ask you to use a tool; Rubrik asks you to forge the tool, then checks it doesn't break when ten people use it at once.
:::

## Pay

Rubrik is **#18** on levels.fyi's India leaderboard (L4 median ≈ 95K USD, November 2026). Mapping (inference): Rubrik L4 ≈ Google L4–L5; check the level against your offer. No official ladder was found.

## The loop (anecdotal)

- **March 2026, India**: one screen plus four onsite rounds; "coding was hard"; the system-coding rounds were "just discussions".
- Other India loops: one screen, two DSA, two system design; or a coding round with four questions, two technical rounds and an HR/manager round.
- **System-coding prompts**: a **bounded thread-safe queue**, a **thread-pool task executor**, a **reader-writer lock**.
- Reported pass rate about **21%** from 14 reviews (AmbitionBox aggregate, small sample).

Rubrik's system coding resembles Databricks' System Programming round (see [Databricks](/learn/databricks-guide)).

## How to prepare

| Primitive | What to get right |
|---|---|
| Bounded queue | Mutex + two condition variables; while-loops around waits; shutdown |
| Thread pool | Worker loop, task queue, graceful shutdown, rejected tasks when full, futures for results |
| Reader-writer lock | Reader count, writer flag, **writer starvation** (prefer waiting writers) |

Write each in your interview language with a small test that runs many threads. Revise [Locks](/learn/locks), [Thread pools](/learn/thread-pools) and [Semaphores, latches and barriers](/learn/sync-primitives).

## How to use this

- Prepare hard DSA (LeetCode hard in some rounds).
- Be ready to discuss primitives even when no code is required.
- Ask the recruiter how many system-coding and system-design rounds to expect.

--- revise
? Rubrik's India rank on levels.fyi (Nov 2026)? :: #18 (L4 median ≈ 95K USD).
? Rubrik's distinctive round? :: System coding: concurrency primitives.
? Reported Rubrik system-coding prompts? :: Bounded thread-safe queue, thread-pool executor, reader-writer lock.
? Classic reader-writer lock pitfall? :: Writer starvation when readers keep arriving.
? Reported Rubrik pass rate? :: About 21% (small aggregate).

--- notes
## Pay
India #18 (L4 ≈ 95K USD).
## Loop (anecdotal)
Screen + 4 onsite (hard coding, system coding as discussion) or 2 DSA + 2 design, or 4-question coding + 2 tech + HM. ~21% pass.
## System coding
Bounded queue (mutex + 2 CVs)
thread pool (shutdown, rejection, futures)
RW lock (writer preference).
## Prep
Write each primitive in your interview language with a multi-threaded test
Hard DSA: some rounds include LeetCode hards
Be ready to discuss primitives even when no code is required
Ask how many system-coding and system-design rounds to expect
Compare with Databricks' System Programming round
Thread pool: worker loop, queue, shutdown, rejection, futures
Reader-writer lock: count, writer flag, waiting writers

--- doubts
Q: Why do waits need while-loops instead of if?
A: Threads can wake spuriously or find the condition changed by another thread before they reacquire the lock. A while-loop re-checks the condition every time.

Q: Does Rubrik expect working code for system-coding rounds?
A: Reports vary: one March 2026 candidate said the system-coding rounds were "just discussions". Prepare to write the primitive and to talk through it: state, the waits, the signals, and the failure cases.

--- exercises
[design] Describe a writer-preferring reader-writer lock.
A: State: readers (count), writerActive (bool), writersWaiting (count), one mutex, one condition variable. readLock: lock; while writerActive or writersWaiting > 0, wait; readers++; unlock. readUnlock: lock; readers−−; if 0, notifyAll; unlock. writeLock: lock; writersWaiting++; while writerActive or readers > 0, wait; writersWaiting−−; writerActive = true; unlock. writeUnlock: lock; writerActive = false; notifyAll; unlock.

[say] Explain how a thread pool shuts down gracefully.
A: "Stop accepting new tasks, let workers finish the queued tasks, then signal workers to exit when the queue is empty, and join them. A forced shutdown would interrupt workers and return the tasks still queued."

--- pitfalls
- Using if instead of while around waits
- Forgetting shutdown and rejection in a thread pool
- Ignoring writer starvation

--- quiz
Q: Which is a reported Rubrik system-coding prompt?
- A login page
- *A reader-writer lock
- A CSS layout
- A SQL report
W: Along with a bounded queue and a thread pool.

Q: In a bounded blocking queue, what should a producer do when the queue is full?
- Drop the item silently
- *Wait on a "not full" condition in a while-loop
- Spin forever
- Throw away the oldest item
W: And consumers signal "not full" after taking an item.

--- sources
- article :: Rubrik software development engineer interview reviews (2026) :: Glassdoor :: https://www.glassdoor.ca/Interview/Rubrik-Software-Development-Engineer-Interview-Questions-EI_IE955861.0,6_KO7,36.htm
- article :: Rubrik software engineer interview, India (2025) :: Jointaro :: https://www.jointaro.com/interviews/companies/rubrik/experiences/software-engineer-india-may-1-2025-no-offer-negative-a28ec461
- article :: Rubrik interview experience (system coding) :: LeetCode Discuss :: https://leetcode.com/discuss/post/7947916/rubrik-interview-experience-by-anonymous-5r6c/
- article :: Rubrik India interview questions :: AmbitionBox :: https://ambitionbox.com/interviews/rubrik-india-interview-questions?page=2
- article :: Rubrik software engineer interview guide :: Interview Query :: https://www.interviewquery.com/interview-guides/rubrik-software-engineer

=== rippling-guide
blurb: Rippling, #1 on levels.fyi's India pay leaderboard, and the other top payers worth knowing: Rippling's selective Bengaluru loop (OA, LeetCode medium–hard, OOP, eliminatory DSA and hiring-manager rounds), Glean, Google DeepMind's Bangalore research-engineer roles, Postman and DoorDash, and why leaderboard ranks are noisy.
signals: You're applying to Rippling Bengaluru | You want the highest-paying product companies in India | You're considering Glean or Google DeepMind Bangalore | You're building a target list from levels.fyi
prereq: hiring-pipeline

--- lesson
:::words
- **Eliminatory round**: a round you must pass to continue; there's no averaging.
- **Leaderboard median**: the middle self-reported pay for a company; it depends on which levels report, so rank partly reflects the level mix.
:::

## The problem in plain words

The very top of India's pay table is a handful of product companies with small India teams and selective loops. Rippling leads it. Little is public about most of them, so this page collects what's known and how to read the data.

:::eli5
The top of the pay table is like the highest-rated restaurants in a city app: great signal, but a few reviews can move a place up or down a lot.
:::

## Rippling

- **#1** on levels.fyi's India leaderboard (median ≈ 132K USD at L7, November 2026). Another levels.fyi page also names Rippling the highest-paying in India; a different one names Uber, so pages disagree by date and sample.
- Loops (anecdotal):
  - SDE-2 Bangalore, March 2026: coding, hiring manager, coding, with known LeetCode questions.
  - Bengaluru 2025: an online assessment with LeetCode medium–hard, then OOP plus two LeetCode-hard questions.
  - L6 Bengaluru: **DSA and HM rounds are eliminatory**; "extremely selective".
- L7 is reported at senior or staff scope (inference); check what level an offer is for.

## Other top payers (levels.fyi India, November 2026)

| Company | Rank | Note |
|---|---|---|
| Glean | #4 (≈ 120K USD at L2) | AI enterprise search; loop not researched |
| Postman | #27 (≈ 90K at IC3) | API platform; loop not researched |
| DoorDash | #48 (≈ 83K at E5) | Loop not researched |

Databricks, Coinbase, Snowflake, Confluent, Cohesity, Nutanix, Pinterest, Palo Alto Networks, Zscaler, Sprinklr, BrowserStack and Harness weren't in the top 50, which may reflect sample size rather than low pay.

## Google DeepMind, Bangalore

The only frontier lab with genuine **research-engineer** hiring in India rather than applied or sales roles (inference): postings include Research Engineer, India (productionising research), Research Engineer, AI for Chip Design, and Research Scientist roles in agents and RL, ML optimisation, languages and multimodality, and AnthroKrishi (official job board). Expect Google-style coding plus ML depth; see [Google for ML engineers](/learn/google-ml-offers). A prep-site tracker lists DeepMind and some Cloud AI groups as AI-permitted in interviews and most product teams as not (unverified): ask.

## Reading the leaderboard

- Ranks depend on **which levels report**: a company whose reports are mostly senior looks richer.
- Small samples move ranks (p0, Kredivo and Mrsool appear high with few data points).
- Use it to build a list, then check each company's hiring news and level for your offer.

## How to use this

- For Rippling, prepare LeetCode hards and an OOP round; treat every round as final.
- Build a target list mixing top payers with steadier large employers (see [Running many processes at once](/learn/parallel-processes)).

--- revise
? India's #1 company on levels.fyi's leaderboard (Nov 2026)? :: Rippling (≈ 132K USD median, L7).
? Rippling Bengaluru loop features? :: OA with medium–hard, OOP, LeetCode hards; DSA and HM rounds eliminatory.
? Which frontier lab hires research engineers in Bangalore? :: Google DeepMind.
? Why are leaderboard ranks noisy? :: Small samples and the mix of levels reporting.

--- notes
## Rippling
India #1 (≈ 132K USD, L7). OA (medium–hard) → coding/OOP/LC hards → HM. DSA + HM eliminatory. Very selective.
## Others
Glean #4
Postman #27
DoorDash #48. Many well-known names outside top 50 (sample size).
## DeepMind Bangalore
Research engineers (productionising research, chip design), research scientists (agents/RL, optimisation, multimodal). Google coding + ML depth.
## Reading data
Rank ∝ level mix + sample size.
## Prep
LeetCode hards plus an OOP round for Rippling
Treat every Rippling round as final
Look up the median at your own level, not the company's
Check sample sizes before trusting a rank
Mix top payers with steadier large employers in your list
DeepMind Bangalore: Google-style coding plus ML depth

--- doubts
Q: Rippling's median is at L7. Does that mean a 5-year engineer gets that pay?
A: Not necessarily. The median comes from whoever reported, at whatever level. Compare like with like: your offered level against that level's data.

Q: Is Google DeepMind Bangalore hiring the same as Google's?
A: The roles sit on Google DeepMind's own job board and need ML depth on top of Google-style coding. A prep-site tracker says some DeepMind groups allow AI in interviews while most Google product teams don't (unverified), so ask the recruiter for the rules of each round.

--- exercises
[choose] Two leaderboard companies: A ranks #3 with 12 reports, mostly senior; B ranks #15 with 400 reports across levels. Which number do you trust more for a mid-level offer?
A: B's, at your level. A's rank may come from a few senior reports. Look up the median for your specific level at both and the sample sizes.

--- pitfalls
- Reading a leaderboard median as your expected pay
- Skipping OOP prep for Rippling
- Assuming every DeepMind team allows AI in interviews

--- quiz
Q: What most explains a company's high rank on a self-reported pay leaderboard?
- Always higher pay at every level
- *Often the mix of levels that report, and small samples
- Government data
- Its stock price only
W: Compare at your level.

Q: Rippling's L6 Bengaluru loop was described as…
- Optional rounds
- *DSA and HM rounds eliminatory, extremely selective
- No coding
- A take-home only
W: Treat every round as final.

--- sources
- tool :: India software engineer pay leaderboard :: levels.fyi :: https://www.levels.fyi/leaderboard/Software-Engineer/All-Levels/country/India/
- article :: Rippling SDE-2 Bangalore interview (2026) :: LeetCode Discuss :: https://leetcode.com/discuss/post/7727521/rippling-sde-2-bangalore-rejected-by-ano-epf8/
- article :: Rippling L6 software engineer, Bengaluru :: Jointaro :: https://www.jointaro.com/interviews/companies/rippling/experiences/l6-software-engineer-bengaluru-january-1-2025-no-offer-neutral-80f0bb17/
- article :: Google DeepMind Research Engineer, India :: Greenhouse :: https://job-boards.greenhouse.io/deepmind/jobs/6269789
- article :: AI tool policy tracker, tech companies 2026 :: techinterview.org :: https://www.techinterview.org/post/3233474911/ai-tool-policy-tracker-tech-companies-2026/

=== openai-guide
blurb: OpenAI's official interview guide (resume review, intro calls, a skills-based assessment, four to six hours of finals, references) and reported rounds (practical coding like a spreadsheet with dependencies, heavily weighted system design, a project presentation, "why OpenAI" and AI-risk questions), ML engineer rounds (a transformer bug hunt and a KV cache from scratch), PPU equity, AI rules that vary by round, and its India applied-AI roles.
signals: You're applying to OpenAI | The role is Applied AI Engineer in Delhi, Mumbai or Bangalore | You're asked to present a past project | You're an ML engineer facing a "transformer bug hunt"
prereq: hiring-pipeline

--- lesson
:::words
- **Skills-based assessment**: OpenAI's technical step: pair coding, a take-home project or technical tests.
- **PPUs (profit participation units)**: OpenAI's equity-like units, vesting 25% a year over four years with no cliff (reported).
- **KV cache**: stored keys and values from earlier tokens so a transformer doesn't recompute them at each generation step.
:::

## The problem in plain words

OpenAI publishes a clear guide, and its rounds are practical and demanding: real-feeling coding, system design that counts a lot, and a presentation of your own work. In India, its roles so far are applied-AI and deployment engineering, not core research.

:::eli5
OpenAI's finals are like a residency audition: you play prepared pieces (your project), sight-read new music (practical coding) and talk to the conductor about why you want to join this orchestra.
:::

## The official process

From OpenAI's interview guide (official):
1. **Resume review** (about a week) and **intro calls**.
2. **Skills-based assessment**: "pair coding, take-home projects, or technical tests" (sometimes more than one).
3. **Final interviews**: virtual by default or onsite in San Francisco, "4–6 hours with 4–6 interviewers over 1–2 days", "designed to stretch you beyond your comfort zone".
4. **Decision** within about a week; "references may be requested at the decision stage".

Engineering criteria: "well-designed solutions, high-quality code, optimal performance, and good test coverage", plus communication and collaboration. The guide says hiring is "not credential-driven" and recommends the OpenAI Charter, its research, the Deep Learning Book and Spinning Up in Deep RL.

**AI tools:** "Expectations for AI and other tools vary by interview." The recruiter tells you which formats allow AI. Ask for each round.

## Reported software-engineer rounds

From Aced (prep site):
- Technical screen: two 60-minute rounds the same day (coding and system design).
- Virtual onsite of 4–5 rounds: **coding** (60), **system design** (60), **project presentation** (45), 1–2 **behavioural**.
- Coding examples: **spreadsheet cells with formulas and dependency updates**; iterators extended to 2D and async; **refactoring nested code while keeping tests green**; chess design.
- System design examples: Slack, payments with idempotency, a job scheduler, the OpenAI Playground. System design appears in both screen and onsite, making it "the most heavily weighted skill area" (Exponent).
- Behavioural: "why OpenAI and not another lab", "how AI could go wrong", conflict, working with legal.
- Pitfalls: designing the model-serving layer when it was scoped out; presenting a project that never reached scale; polished summaries instead of specifics.
- **Team matching happens after the offer.** Some candidates got a 48-hour take-home or a 90-minute mixed round (anecdotal).

## ML and research engineers

Two 60-minute screens: general coding and **ML coding in NumPy/PyTorch**. Onsite: a **"transformer bug hunt"** (about 300 lines with 4–5 planted bugs), then **implement a KV cache from scratch**. Research candidates may present research. The loop is "more coding-focused than research-focused" (prep sites and reports). Practise with the AI chapter's [KV cache](/learn/kv-cache) page and the ML coding mocks.

## Levels and equity

levels.fyi (via a prep site, June 2026): L2 ≈ 249K, L3 ≈ 337K, L4 ≈ 611K, L5 ≈ 1.09M USD. Level is assigned **after** the loop. Equity is PPUs vesting 25% a year, no cliff. Mapping (inference): OpenAI's levels are compressed: **L3 ≈ Google L4–L5, L4 ≈ Google L5–L6**.

## India

OpenAI announced its first India office in **New Delhi in August 2025** (TechCrunch, Bloomberg). Listed roles: **Applied AI Engineer** (Delhi, Mumbai or Bangalore; hybrid three days), Solutions Engineer and **AI Deployment Engineer** (Delhi) (official). Mumbai and Bengaluru offices were announced for later. Inference: no core research or infrastructure hiring in India; core roles mean interviewing for San Francisco with relocation.

## How to use this

- Prepare a 15-minute project presentation with real numbers, your decisions and what you'd change.
- Practise practical coding: a spreadsheet with dependency updates (topological order, cycle detection).
- Prepare a thoughtful answer on how AI could go wrong, specific and balanced.

--- revise
? OpenAI's official stages? :: Resume review → intro calls → skills-based assessment → finals (4–6 hours, 4–6 interviewers) → decision, maybe references.
? OpenAI's AI-tool rule? :: "Varies by interview"; the recruiter says which formats allow AI.
? Most heavily weighted skill in OpenAI SWE loops (reported)? :: System design (in both screen and onsite).
? Classic OpenAI coding prompt? :: Spreadsheet cells with formulas and dependency updates.
? OpenAI ML engineer onsite? :: A transformer bug hunt (~300 lines, 4–5 bugs), then a KV cache from scratch.
? OpenAI equity? :: PPUs, 25% a year over four years, no cliff (reported).
? OpenAI's India roles? :: Applied AI Engineer, Solutions Engineer, AI Deployment Engineer (Delhi, Mumbai, Bangalore).

--- notes
## Official
Resume (~1 wk) → intro calls → skills assessment (pair coding / take-home / tests) → finals 4–6 h, 4–6 people, 1–2 days → decision ~1 wk (+ references). AI rules vary per round. Not credential-driven.
## SWE (reported)
Screen: coding + design. Onsite: coding
design
project presentation
1–2 behavioural. Spreadsheet deps, 2D/async iterators, refactor with green tests. Team match after offer.
## MLE
NumPy/PyTorch screen; transformer bug hunt; KV cache.
## Levels
L2–L5; compressed vs Google; PPUs.
## India
New Delhi (Aug 2025); applied AI + deployment roles.
## Prep
15-minute project presentation: scale, decisions, failures, numbers
Spreadsheet dependencies: topological order, cycle detection
Ask the AI rule for each round
Balanced, specific answer to "how could AI go wrong"
Don't design what the interviewer scoped out

--- doubts
Q: Can India candidates get core OpenAI engineering roles?
A: The research found no core research or infrastructure hiring in India; those roles are in San Francisco and would need relocation. India roles are applied-AI and deployment.

Q: What should the project presentation include?
A: The problem and why it mattered, the scale, your specific decisions and trade-offs, what went wrong, results with numbers, and what you'd do differently. Avoid a polished summary without specifics.

--- exercises
[design] Outline the spreadsheet-with-dependencies problem: data structures and update algorithm.
A: Store each cell's formula and value, plus a dependents map (cell → cells that reference it). On setting a cell: parse references, update the dependency edges, check for a cycle (DFS), then recompute the changed cell and its dependents in topological order, so each is computed once after its inputs.

[say] Answer "How could AI go wrong?" in 45 seconds, balanced and specific.
A: "Near term: models confidently stating false things in high-stakes settings like medical or legal advice, and misuse such as generated phishing at scale. Longer term: systems pursuing goals in ways their developers didn't intend, which gets harder to detect as they get more capable. I think evaluations, staged deployment and monitoring help, and I'd want to work somewhere that treats those as engineering problems, not PR."

--- pitfalls
- Assuming AI is allowed (or banned) everywhere: ask per round
- A project presentation without specifics or scale
- Designing scoped-out parts of the system
- A generic "why OpenAI"

--- quiz
Q: What does OpenAI's official guide say about AI tools in interviews?
- Always banned
- Always allowed
- *Expectations vary by interview; the recruiter explains
- Not mentioned
W: Ask for each round.

Q: When does team matching happen at OpenAI (reported)?
- Before the loop
- *After the offer
- Never
- During the screen
W: Level is also assigned after the loop.

--- sources
- article :: Interview guide :: OpenAI :: https://openai.com/interview-guide/
- article :: OpenAI software engineer interview guide :: Aced :: https://www.aced.io/guides/openai-software-engineer-interview
- article :: OpenAI software engineer interview :: Exponent :: https://www.tryexponent.com/guides/openai-software-engineer-interview
- article :: OpenAI research engineer interview guide :: Exponent :: https://www.tryexponent.com/guides/openai-research-engineer-interview-guide
- article :: OpenAI announces New Delhi office (2025) :: TechCrunch :: https://techcrunch.com/2025/08/21/openai-announces-new-delhi-office-as-it-expands-footprint-in-india
- article :: Applied AI Engineer, Delhi :: OpenAI :: https://openai.com/careers/applied-ai-engineer-delhi-india/

=== anthropic-guide
blurb: Anthropic's official candidate AI-usage policy (no AI in take-homes or live interviews unless stated), the reported loop (a tiered CodeSignal or live Python screen, a hiring-manager screen, practical coding, LLM-infrastructure system design, a culture round on AI safety and ethics that's the most common failure point, a project deep dive), its Bengaluru office (February 2026), and a cross-company table of AI-tool rules.
signals: You're applying to Anthropic, including its Bengaluru office | You got a 90-minute CodeSignal with four escalating stages | You're preparing the culture round on AI safety | You need a quick comparison of AI-tool rules across companies
prereq: hiring-pipeline

--- lesson
:::words
- **Tiered challenge**: one problem in several stages, each adding requirements; you submit working code at every stage.
- **Responsible Scaling Policy (RSP)**: Anthropic's published framework for safety measures as models get more capable.
- **Culture round** (Anthropic): a conversation on AI ethics, risk and Anthropic's values, with scenarios that have no clear right answer.
:::

## The problem in plain words

Anthropic forbids AI help in interviews unless it says otherwise, runs practical coding rounds, and has a culture round about AI safety that many strong engineers fail because they treat it as small talk.

:::eli5
The culture round is like joining a mountain-rescue team: they want climbers who are excited about mountains **and** take avalanche risk seriously. Cheering for every climb, or refusing to climb at all, both worry them.
:::

## Official AI-usage policy

From Anthropic's candidate AI guidance (updated 10 July 2025, official):
- Application: draft it yourself, then you may refine with Claude.
- **Take-home assessments: "Not allowed unless Anthropic states otherwise."**
- **Live interviews: "Not allowed unless Anthropic states otherwise. Candidates should expect no AI assistance."**
- Interview preparation: AI use is encouraged.
- Anthropic uses Claude to draft questions and transcribe interviews but "does not let Claude make hiring decisions".

A 2026 prep-site tracker lists Anthropic as "AI-permitted" without a source; **prefer the official policy** unless a recruiter states otherwise in writing for a specific challenge (the policy allows that).

## The reported loop

From Aced and others (prep sites); typically **4–6 weeks**, or 1–4 months with team matching and references:
1. **Recruiter screens** (15–30 min).
2. **Technical screen** (60–90 min): CodeSignal with camera on and no interviewer, or live in a shared Python environment. Challenges escalate in tiers, often "4 stages of the same problem": banking-app transactions, a multi-threaded web crawler, tracing stack samples. **"Submit working code at every tier."** Some referred candidates skip it.
3. **Hiring-manager screen** (45–60 min): resume walkthrough, maybe a code review.
4. **Onsite, about 5 × 60 min**:
   - **System design**: from scratch or critique; a batch inference API, token generation at 100K requests per second, a file cache; scored on GPU and resource use and **safety awareness**.
   - **Coding**: extend or debug real code: an LRU cache with constraints, the longest-running function from stack samples, deduplicating files.
   - **Culture**: AI ethics, risk and Anthropic's values. "Both uncritical enthusiasm and blanket criticism are red flags."
   - **Experiences and goals** with a manager.
   - **Technical project presentation.**

"The most common reason candidates fail is their culture fit round" (IGotAnOffer, prep site). References are widely reported.

## Levels and pay

Anthropic doesn't publish level names. levels.fyi (via a prep site): SWE ≈ 367K, Senior ≈ 591K, Lead ≈ 863K USD, Staff up to ≈ 1.27M. Research candidates may discuss publications instead of the standard technical screen.

## India

The Bengaluru office plan was announced in October 2025; an India MD was hired in January 2026; the office opened on **16 February 2026**, Anthropic's second in Asia after Tokyo (official). India hiring spans technical, research and business roles, centred on **applied AI** roles (reporting). Inference: limited core product or infrastructure hiring in India for now.

## AI-tool rules across companies (late 2026)

| Rule | Companies (source type) |
|---|---|
| AI expected and graded | Coinbase (official blog, March 2026); Canva (official, June 2025) |
| AI only in specific rounds | LinkedIn AI round (official rules); Stripe AI round (reports); OpenAI "varies by interview" (official) |
| No AI unless stated | Anthropic (official); Stripe Integration and Bug Squash (reports); Google (disqualification, official) |

A Pragmatic Engineer survey found **81%** of big-tech interviewers suspected AI cheating and **31%** had caught someone. **Always ask the recruiter, in writing, which rounds allow AI.** See [AI tools and in-person rounds](/learn/ai-tools-policy).

## How to use this

- Read Anthropic's values, its Responsible Scaling Policy and core views on AI safety, and form your **own nuanced view**.
- Practise tiered problems in Python: get stage 1 working and submitted before extending.
- Prepare system design for LLM inference ([Batching and serving engines](/learn/llm-serving-engines)).

--- revise
? Anthropic's rule on AI in live interviews? :: Not allowed unless Anthropic states otherwise; expect no AI.
? Anthropic's rule on AI for preparation? :: Encouraged.
? Does Claude make hiring decisions at Anthropic? :: No; it drafts questions and transcribes, but doesn't decide.
? Anthropic's tiered screen advice? :: Submit working code at every tier.
? The most common reason candidates fail at Anthropic (prep site)? :: The culture round.
? Red flags in Anthropic's culture round? :: Uncritical enthusiasm and blanket criticism of AI.
? When did Anthropic open in Bengaluru? :: 16 February 2026.

--- notes
## AI policy (official, Jul 2025)
Application: self-draft, Claude refine OK
take-home: no
live: no
prep: yes
Claude doesn't decide.
## Loop (reported)
Recruiter → 60–90 min tiered CodeSignal/live Python (working code each tier) → HM screen → onsite ~5: design (LLM infra, safety)
coding (extend/debug)
culture (ethics; most failures)
experiences
project. 4–6 weeks (up to 4 months).
## India
Bengaluru Feb 2026; applied AI focus.
## AI rules elsewhere
Graded: Coinbase, Canva
per round: LinkedIn, Stripe, OpenAI
banned unless stated: Anthropic, Google.

--- doubts
Q: How do I prepare for the culture round without sounding rehearsed?
A: Read the primary documents, then write down where you agree, where you're unsure and why. Interviewers look for genuine, nuanced thinking; scenarios have no clear right answer, so explain your trade-offs.

Q: The tracker says Anthropic allows AI. Which do I follow?
A: The official policy: no AI unless Anthropic tells you otherwise for a specific challenge.

--- exercises
[say] Scenario: "A customer wants to use the model for a use case that's legal but you think could cause harm. What do you do?" Outline a balanced answer.
A: Clarify the use case and who could be harmed; check it against the usage policy; consider mitigations (rate limits, monitoring, human review) rather than only yes/no; escalate to the policy or trust-and-safety team instead of deciding alone; be honest about uncertainty. Avoid both "the customer is always right" and "refuse everything".

[plan] In a 90-minute four-stage CodeSignal, how do you pace?
A: Stage 1 in 15–20 minutes with a clean, tested, submitted solution; design data structures that will extend. Stages 2–3 in about 25 minutes each, re-submitting working code after each. Use the remaining time on stage 4; partial but working beats complete but broken.

--- pitfalls
- Treating the culture round as small talk
- Uncritical enthusiasm or blanket criticism of AI
- Using AI in an interview without written permission
- Moving to the next tier without submitting working code

--- quiz
Q: Anthropic's policy on AI during live interviews is…
- Allowed for boilerplate
- *Not allowed unless Anthropic states otherwise
- Required
- Allowed only for Claude
W: Candidates should expect no AI assistance.

Q: Which culture-round stance does Anthropic flag as a red flag?
- A nuanced view with trade-offs
- *Blanket criticism of AI
- Asking clarifying questions
- Admitting uncertainty
W: Both uncritical enthusiasm and blanket criticism are red flags.

--- sources
- article :: Candidate AI guidance :: Anthropic :: https://www.anthropic.com/candidate-ai-guidance
- article :: Anthropic software engineer interview guide :: Aced :: https://www.aced.io/guides/anthropic-software-engineer-interview
- article :: Anthropic software engineer interview :: IGotAnOffer :: https://igotanoffer.com/en/advice/anthropic-software-engineer-interview
- article :: Anthropic interview questions :: interviewing.io :: https://interviewing.io/anthropic-interview-questions
- article :: Bengaluru office and partnerships across India (2026) :: Anthropic :: https://www.anthropic.com/news/bengaluru-office-partnerships-across-india
- article :: Yes, you can use AI in our interviews :: Canva Engineering :: https://canva.dev/blog/engineering/yes-you-can-use-ai-in-our-interviews
- article :: The Pulse: AI cheating in interviews :: The Pragmatic Engineer :: https://newsletter.pragmaticengineer.com/p/the-pulse-146?open=false
