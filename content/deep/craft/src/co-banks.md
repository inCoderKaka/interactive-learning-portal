=== goldman-process
blurb: Goldman Sachs engineering hiring in Bengaluru and Hyderabad: the bank title ladder (Analyst, Associate, Vice President), which title a mid or senior engineer gets, the HackerRank test, the CoderPad screen, the superday, timelines, HireVue and the no-outside-help rule.
signals: You're applying to Goldman Sachs India | A recruiter offers "Associate" or "VP" and you don't know what that means | You got a HackerRank link from Goldman | Your superday is scheduled
prereq: hiring-pipeline

--- lesson
:::words
- **Corporate title**: the bank-wide rank shared by engineers, bankers and traders: Analyst → Associate → Vice President (VP) → Managing Director (MD) → Partner.
- **Superday**: 3–5 back-to-back interviews, usually on one day; the bank's version of an onsite.
- **CoderPad**: an online editor where your code actually runs; used for the first live coding screen.
- **HackerRank OA**: the online assessment (a timed, auto-graded coding test).
- **HireVue**: a recorded video interview: a question appears, you get about 30 seconds to think and about 2 minutes to answer to a camera.
- **Division**: the business area you'd work for (for example Global Banking, Asset & Wealth Management, Engineering platforms). You interview for one division and role at a time.
:::

## The problem in plain words

Goldman Sachs (GS) is a bank, but about half of its India staff are engineers. Its titles sound grander than big-tech titles ("Vice President" is not an executive), its coding questions are usually easier than Google's, and it cares a lot about how you build, test and ship software safely, because a bug can move real money and regulators audit everything.

:::eli5
Think of a hospital hiring a software engineer. The hospital doesn't need a genius puzzle-solver; it needs someone whose code never mixes up a patient's records, who tests carefully and who can explain every change to an inspector. Banks hire engineers the same way.
:::

## Goldman Sachs in India

- About **9,000 employees** across Bengaluru and Hyderabad, about half of them engineers, roughly a third of GS's global engineering team (Business Standard, November 2025, reputable). GS's own India page said 8,000+ in 2023 (official, older).
- The Hyderabad office opened in October 2023 (official press release).
- In November 2025 GS promoted a record **49 India-based employees to Managing Director** (reputable): India staff reach the top of the ladder.
- Headcount is tighter than before: the October 2025 "OneGS 3.0" memo from the CEO, President and CFO announced a "limited reduction in roles" and constrained headcount growth so that efficiency reflects AI gains, while still expecting a net increase for 2025 (Fortune and Reuters, reputable). Read this as *selective* growth: roles keep opening, the bar stays high.

## Titles: which one you'll get

The ladder is the same for engineers and bankers. The mapping to big-tech levels below comes from one prep guide plus inference; **no Goldman document maps titles to years or to Google levels**.

| Title | Rough experience | Rough big-tech match | What the loop expects |
|---|---|---|---|
| Analyst | new grad to ~2 years | Google L3 | Coding, basics |
| **Associate** | ~2–5 years | **Google L4 (mid)** | Medium coding, detailed object-oriented design (LLD), light system design, a delivery track record |
| **Vice President (VP)** | ~6+ years, often a tech lead | **Google L5 (senior)** | Full system design, incidents, mentoring, stakeholder management |
| Managing Director | senior leaders | Staff and above | |

Source: TechScreen's 2026 guide (third-party). A strong 5–6-year engineer who already leads a team may be offered VP. Don't treat "VP" as a promotion in itself: compare the **scope and pay**, not the title. See [Levels across companies](/learn/level-map).

## The loop

Experienced hires are often moved straight from a recruiter call (or the test) to the live screen. All round detail below is from third-party guides and candidate reports; **Goldman doesn't publish its round list**.

1. **HackerRank online assessment.** Typically **2 coding problems**, LeetCode easy–medium: strings, hash maps, two pointers, custom sorting, greedy and prefix sums, occasionally graphs or dynamic programming. Hidden test cases decide the score. Campus versions are longer and add maths and logic questions; lateral (experienced) versions are usually coding only. Proctoring tracks tab switches, watches copy-paste and checks code similarity.
2. **CoderPad screen** (45–75 minutes, often with an engineer from the hiring team): 5–10 minutes on your resume, then 1–2 problems where your code runs. Reported favourites: two-sum variants, first non-repeating character, merge intervals, string compression, trapping rain water, min stack, queue from two stacks and **LRU cache**, with the follow-ups "build it without LinkedHashMap" and "make it thread-safe".
3. **Superday**: 3–5 interviews of 45–60 minutes, usually one day, often on video for experienced hires. Typical mix:
   - data structures and algorithms (harder than the screen);
   - design: object-oriented design or system design;
   - an **SDLC and resume deep dive** (testing, CI/CD, code review, deployments, incidents; SDLC = software development life cycle);
   - a hiring manager or senior engineer: motivation, team fit, behavioural;
   - sometimes an extra round on Java internals, SQL or concurrency.
4. **HR round** and offer.

Indian candidate reports match this shape: a Bengaluru report lists three technical rounds (DSA, LLD, HLD) and an HR round (older, 2022); a New Delhi 2025 report ended with "design a stock trading system" (anecdotal).

### HireVue

GS uses HireVue to pre-screen candidates: about 30 seconds to prepare and 2 minutes to answer (Fortune, June 2025, reputable). Bloomberg reports most big US banks use it for the first online screen, and that it notices tab switches and slow answers. It's mainly a **campus** step; experienced engineers often skip it (inference).

## Timeline

About **3–8 weeks** for experienced hires (TechScreen): days to two weeks for the test invite, a few days to take it, the CoderPad screen 1–2 weeks later, the superday 1–3 weeks after that, a decision in about 1–2 weeks. Other guides say anything from 3 weeks to 2–5 months, so ask your recruiter. Candidates also report being ghosted (anecdotal).

## The AI rule

In June 2025 a GS campus-recruiting email said: "Goldman Sachs prohibits the use of any external sources, including ChatGPT or Google search engine". A GS spokesperson confirmed this is the language sent "to any of our campus applicants across all positions… We want to hear from our applicants in their own voice" (Fortune, reputable). The statement covers campus applicants; assume the same for experienced hires. (Some sites say GS told recruiters to disqualify AI users; Fortune attributes that to **Amazon**, not GS.) Bloomberg (November 2025) reports Wall Street superdays moving back to **in person**: "I don't see anybody getting hired without being met face to face," one recruiter said. See [AI tools and in-person rounds](/learn/ai-tools-policy).

## How to use this

- At the recruiter call, ask which **title** the role is (Associate or VP) and which **division**; the title sets the loop.
- Practise LeetCode mediums in a runnable editor, and be ready to rebuild library structures by hand (LRU without LinkedHashMap) and make them thread-safe.
- Prepare to walk through your own project's testing, release and incident history in detail.
- Assume no AI, no search, and a monitored webcam and browser.
- Practise the managerial round in the mock room: [Goldman Sachs behavioural](/mock?kind=behavioral&company=goldman).

--- revise
### Titles
? GS title ladder for engineers? :: Analyst → Associate → Vice President → Managing Director → Partner, the same ladder as bankers.
? Which GS title matches a mid-level (Google L4) engineer? :: Associate (about 2–5 years), per a prep guide; no official mapping exists.
? Which GS title matches a senior (Google L5) engineer? :: Vice President (about 6+ years, often a tech lead).
? Is "VP" a senior executive at a bank? :: No. It's a mid-senior individual title; compare scope and pay, not the word.

### Loop
? GS loop for experienced hires? :: (Recruiter →) HackerRank (≈2 problems) → CoderPad screen (1–2 problems) → superday (3–5 rounds) → HR → offer.
? Which round is unusual at GS? :: The SDLC and resume deep dive: testing, CI/CD, code review, deployments, incidents.
? Classic GS follow-up on LRU cache? :: Build it without LinkedHashMap, then make it thread-safe.
? What is HireVue? :: A recorded video answer: ~30 s to prepare, ~2 min to answer; mostly a campus step.

### India and rules
? GS India size? :: About 9,000 staff in Bengaluru and Hyderabad, about half engineers (Nov 2025).
? GS AI rule (2025)? :: No external sources, including ChatGPT or Google search; "in their own voice".
? Typical GS experienced-hire timeline? :: About 3–8 weeks, though guides disagree.

--- notes
## India
~9,000 staff, Bengaluru + Hyderabad, ~half engineers (~⅓ of GS engineering). Hyderabad office Oct 2023. 49 India MDs (Nov 2025). OneGS 3.0 (Oct 2025): selective growth.
## Titles (prep-guide mapping, not official)
Analyst ≈ L3
**Associate ≈ L4** (2–5 yrs)
**VP ≈ L5** (6+ yrs, tech lead)
MD. Title sets the loop: VP gets full system design + leadership.
## Loop
HackerRank (2 problems, easy–medium, hidden tests, proctored) → CoderPad (45–75 min, resume + 1–2 problems, code runs) → superday 3–5 × 45–60 min (DSA
LLD/HLD
SDLC + resume
HM
sometimes Java/SQL/concurrency) → HR.
LRU without LinkedHashMap → thread-safe.
HireVue: 30 s prep, 2 min answer; campus mostly.
## Timing and rules
3–8 weeks (guides vary). No ChatGPT/Google (official, campus). Wall Street superdays returning to in person (Bloomberg, Nov 2025). Ghosting reported.

--- doubts
Q: Is a Goldman "Associate" offer a downlevel if I'm at Google L4-equivalent today?
A: Not by itself. In the prep-guide mapping, Associate is the mid-level title. Judge by scope (do you own a service?), pay and the promotion path to VP. If you already lead a team with 6+ years, ask whether the role can be calibrated at VP.

Q: Do I need to know finance to get hired?
A: No source says engineers are tested on finance. Basic vocabulary (trade, order book, settlement, ledger) helps on finance-flavoured design questions, and "why Goldman?" needs a real answer.

Q: Is the superday in person?
A: For experienced hires it is often on video (TechScreen), but Bloomberg reports Wall Street moving superdays back to in person in late 2025. There is no dated source for GS India tech hiring specifically, so ask.

--- exercises
[plan] You're a 5-year Java backend engineer in Pune with a GS Associate interview in three weeks. Split your prep time.
A: A reasonable split from the research: about 40% LeetCode mediums (strings, hash maps, intervals, LRU and stack/queue designs), 25% Java and CS internals (HashMap, ConcurrentHashMap, immutability, GC, SQL), 20% object-oriented design with finance flavour (order book, ledger, parking lot), 15% resume, SDLC and behavioural stories (a testing story, a release you rolled back, an incident).

[say] The interviewer says: "Implement an LRU cache. Now do it without LinkedHashMap." Say what you'd build, in two sentences.
A: "I'll keep a HashMap from key to node and a doubly linked list ordered by recency, so get and put are O(1): get moves the node to the front, put inserts at the front and evicts the tail when full. For thread safety I'd start with one lock around both structures and say why that's simplest and correct, then discuss finer-grained options."

[choose] The recruiter offers VP at GS and "Senior Software Engineer" at a product company for similar pay. Which title matters?
A: Neither title matters by itself. Compare four-year pay, the shape of the bonus (GS pays mostly salary plus a discretionary bonus), the scope you'd own and the promotion path. "VP" is not more senior than "Senior SWE".

--- pitfalls
- Reading "Vice President" as an executive role and over- or under-asking
- Relying on library collections when the interviewer wants a hand-built structure
- A vague resume deep dive: not knowing how your own project is tested and released
- Using any outside help, including search, during the test or interviews
- Stopping other processes while waiting on a slow decision

--- quiz
Q: In the prep-guide mapping, which GS title matches a Google L5 engineer?
- Analyst
- Associate
- *Vice President
- Partner
W: VP is roughly 6+ years and often a tech lead; Associate is the mid-level match.

Q: Which round is distinctive in GS loops?
- A puzzle round
- *An SDLC and resume deep dive on testing, releases and incidents
- A finance exam
- A take-home project
W: Regulated firms want engineers who ship safely and can explain their controls.

Q: What did GS tell campus applicants about AI in 2025?
- AI is encouraged
- Only ChatGPT is allowed
- *No external sources, including ChatGPT or Google search
- Nothing
W: A spokesperson said GS wants to hear applicants "in their own voice".

--- sources
- article :: Goldman Sachs technical interview process 2026 :: TechScreen :: https://techscreen.app/articles/goldman-sachs-technical-interview-process-2026
- article :: Goldman Sachs warns applicants not to use AI in interviews (2025) :: Fortune :: https://fortune.com/2025/06/11/goldman-sachs-students-ai-chatgpt-interviews-amazon-anthropic/
- article :: Wall Street wants everyone using AI except job applicants (2025) :: Bloomberg via The Star :: https://www.thestar.com.my/tech/tech-news/2025/11/22/wall-street-wants-everyone-using-ai-except-job-applicants
- article :: Goldman Sachs promotes 49 Indians as managing directors (2025) :: Business Standard :: https://www.business-standard.com/companies/news/goldman-sachs-promotes-49-indians-as-managing-directors-125110701411_1.html
- article :: Goldman Sachs headcount and AI efficiencies (OneGS 3.0, 2025) :: Fortune :: https://fortune.com/2025/10/14/goldman-sachs-layoffs-headcount-earnings-ai-efficiencies/
- article :: Goldman Sachs opens new Hyderabad office (2023) :: Goldman Sachs :: https://www.goldmansachs.com/pressroom/press-releases/2023/goldman-sachs-opens-new-hyderabad-office
- tool :: Goldman Sachs software engineer pay, Bangalore :: levels.fyi :: https://www.levels.fyi/companies/goldman-sachs/salaries/software-engineer/locations/bangalore-area

=== goldman-rounds
blurb: What Goldman Sachs' rounds look for: medium coding with library-free follow-ups, finance-flavoured design (order book, ledger, trade booking) judged on consistency, idempotency and audit trails, the SDLC deep dive, Java internals, how a bank loop differs from big tech, and how each interviewer's feedback counts on its own.
signals: Your GS superday has a design round | You're asked to design a trade-booking or ledger system | You expect Java internals questions | You want to know how a bank loop differs from Google's
prereq: goldman-process

--- lesson
:::words
- **Idempotency**: a request that is retried must not take effect twice (a payment retried after a timeout must not pay twice).
- **Audit trail**: a permanent, ordered record of who changed what and when, so an inspector can replay history.
- **Order book**: the list of buy and sell orders for one stock, sorted by price, that a matching engine pairs up.
- **Ledger**: an append-only record of money movements; balances are computed from entries, never edited in place.
- **Controls**: checks that stop or catch mistakes: code review, automated tests, approvals, staged rollouts, rollback plans.
:::

## The problem in plain words

A bank's engineering loop asks: "Can this person write correct code, design systems that never lose or double-count money, and ship changes safely under audit?" The coding is usually easier than big tech's; the design and process questions are more about **correctness** than about serving a billion users.

:::eli5
Big tech asks "can your shop serve a million customers at once?" A bank asks "if the till is counted at midnight, will every rupee add up, and can you prove who touched it?"
:::

## Coding rounds

- **Difficulty:** LeetCode easy–medium in the test and screen; harder in the superday's DSA round (TechScreen, third-party).
- **The library-free follow-up:** solve with standard collections, then rebuild the key structure yourself. LRU without LinkedHashMap; a min stack; a queue from two stacks.
- **The concurrency follow-up:** "Now make it thread-safe." Be ready to explain a single lock, then ConcurrentHashMap, and the trade-offs. See [Locks](/learn/locks) if you need a refresher.
- **Code runs** in CoderPad, so interviewers judge working code, testing habits and communication.

## Design rounds

**Analysts and Associates** mostly get object-oriented design: parking lot, library, elevator, vending machine, **order book**, **bank ledger**. Associates may get a light system-design round; **VPs should expect a full one** (TechScreen).

Reported system-design prompts: URL shortener, rate limiter, notification service, **trade booking**, **market-data feed**, **payments ledger**, and "design a stock trading system" (a New Delhi 2025 report, anecdotal).

What interviewers probe on finance prompts:

| Probe | What a strong answer says |
|---|---|
| Consistency | Which data must be strongly consistent (balances, positions) and which can lag (reports, dashboards) |
| Idempotency | Every external request carries an idempotency key; the server stores the result and returns it on retry |
| Audit trail | An append-only event log; corrections are new entries, never edits |
| Downstream failures | Timeouts, retries with backoff, a dead-letter queue, reconciliation jobs that compare both sides |

For the building blocks, see [API design: idempotency](/learn/api-design) and [Delivery semantics](/learn/delivery-semantics) and the HLD stock exchange question.

## The SDLC and resume deep dive

A dedicated round on how you **build and ship**: testing (unit, integration, regression), CI/CD, code review, deployments, incidents. The guide says it favours candidates who show controls, auditability, automated tests, staged rollouts and rollback plans, because the firm is regulated.

Prepare one story each for: a bug your tests caught, a release you rolled back, an incident you handled (timeline, root cause, fix, prevention), and a change you made safer (feature flag, canary).

## Java and CS internals

GS probes Java depth: equals/hashCode, HashMap collisions, ConcurrentHashMap vs synchronised maps, immutability, garbage-collection basics (TechScreen). Expect SQL in some loops. (Morgan Stanley goes further; see [Morgan Stanley's rounds](/learn/morgan-stanley-rounds).)

## How decisions are made

Each superday interviewer files **independent feedback** (TechScreen). Nothing public describes a Goldman hiring committee or MD sign-off. Treat every round as if it decides alone: a brilliant design round won't rescue a weak coding round.

## How a bank loop differs from big tech

| | Big tech (Google, Meta) | Goldman Sachs / Morgan Stanley |
|---|---|---|
| Coding | Medium–hard, follow-ups on scale | Easy–medium, follow-ups on rebuilding structures and thread safety |
| Language | Any language, concepts matter | Java internals often probed |
| Design | Scale: millions of users | Correctness: ledgers, idempotency, audit trails |
| Process round | Rare | SDLC and resume deep dive |
| Domain | Product sense | Finance vocabulary helps; finance itself isn't tested for engineers |
| "Why us?" | Mild | **"Why a bank and not a tech company?"** is a signature question |

## How to use this

- Learn the four finance probes (consistency, idempotency, audit, downstream failure) and practise a ledger and an order book.
- Prepare four SDLC stories (test, rollback, incident, safer change).
- Revise Java collections, concurrency and immutability.
- Read the next page for values, ML roles and offers.

--- revise
### Coding
? GS coding difficulty? :: Easy–medium in the test and screen; harder in the superday DSA round.
? Two common GS follow-ups? :: Rebuild the structure without the library class; then make it thread-safe.

### Design
? Finance-flavoured LLD prompts at GS? :: Order book, bank ledger, plus classics (parking lot, library, elevator, vending machine).
? Finance-flavoured system design prompts? :: Trade booking, market-data feed, payments ledger, stock trading system.
? Four things probed on finance designs? :: Consistency, idempotency, audit trails, downstream failures.
? Why is a ledger append-only? :: Corrections are new entries, so history can be replayed and audited.

### Process
? What does the SDLC round favour? :: Controls: automated tests, staged rollouts, rollback plans, auditability.
? How is feedback gathered at GS? :: Each superday interviewer files independent feedback.

--- notes
## Coding
Easy–medium; superday DSA harder. Follow-ups: no library (LRU, min stack, two-stack queue) → thread-safe. Code runs (CoderPad).
## Design
Associate: LLD (order book, ledger, parking lot…) + light HLD. VP: full HLD (trade booking, market data, payments ledger, rate limiter, notifications).
Probes: consistency
idempotency keys
append-only audit log
retries/DLQ/reconciliation.
## SDLC round
Tests, CI/CD, review, deploys, incidents. Stories: bug caught, rollback, incident, safer change.
## Java
equals/hashCode
HashMap collisions
CHM vs synchronised
immutability
GC
SQL.
## Decisions
Independent feedback per interviewer; no public HC → every round counts alone.

--- doubts
Q: How deep does system design go for an Associate?
A: Lighter than for a VP: expect mostly object-oriented design and perhaps one lighter system-design discussion. VP candidates should prepare a full system-design round like big tech's, with finance flavour.

Q: Should I answer design questions in finance terms if I've never worked in finance?
A: Use the plain engineering idea and name it correctly: "every transfer is two ledger entries that must commit together", "the client sends an idempotency key". You don't need trading experience, but you do need to show you care that money adds up.

Q: Can I use Python in a GS coding round?
A: No source restricts the language for DSA rounds, but GS probes Java internals in some loops. If the role is a Java role, use Java.

--- exercises
[design] In five bullet points, sketch a payments ledger for a bank's internal transfers.
A: (1) Accounts table and an append-only entries table; every transfer writes a debit and a credit in one transaction. (2) Balances are derived (or cached and reconciled) from entries, never edited. (3) Each request carries an idempotency key stored with the result, so retries return the same outcome. (4) Corrections are reversing entries; every entry records who, when and why (the audit trail). (5) A nightly reconciliation compares the ledger with external statements and raises breaks.

[fix] A candidate's answer: "If the call to the payment network times out, we retry it three times." What's missing?
A: Idempotency. A timeout doesn't mean the payment failed; retrying without an idempotency key can pay twice. Send the same key on each retry, have the receiver deduplicate, use backoff, and reconcile when the outcome is still unknown.

[say] "Tell me about your release process." Give a 30-second answer outline a GS interviewer would like.
A: "Every change goes through code review and CI with unit and integration tests. We release behind feature flags, roll out to a small percentage first and watch error rates and latency. If metrics regress we roll back with one command. Once, a canary caught a serialisation bug and we rolled back in four minutes, then added a contract test so it couldn't recur."

--- pitfalls
- Designing for scale only and ignoring correctness, idempotency and audit
- No concrete stories about testing, releases and incidents
- Freezing when asked to drop the library class or add thread safety
- Assuming a strong round makes up for a weak one

--- quiz
Q: A client retries a transfer after a timeout. What prevents a double payment?
- A faster network
- *An idempotency key that the server stores with the result
- Retrying more slowly
- Caching the balance
W: The server returns the stored result for a repeated key instead of paying again.

Q: Which design property do bank interviewers stress more than big tech does?
- Global scale
- *Auditability: an append-only record of every change
- UI polish
- Microservice count
W: Regulators must be able to replay who changed what and when.

Q: At GS, how does one strong superday round affect a weak one?
- It cancels it out
- *Little: each interviewer files independent feedback
- The best round decides
- Only the last round counts
W: Treat every round as deciding on its own.

--- sources
- article :: Goldman Sachs technical interview process 2026 :: TechScreen :: https://techscreen.app/articles/goldman-sachs-technical-interview-process-2026
- article :: Goldman Sachs software engineer interview :: DataInterview :: https://www.datainterview.com/blog/goldmansachs-software-engineer-interview
- article :: Goldman Sachs software engineer interview experience, New Delhi (2025) :: Jointaro :: https://www.jointaro.com/interviews/companies/goldman-sachs/experiences/software-engineer-new-delhi-august-1-2025-no-offer-negative-2361a6ac/

=== goldman-values-offers
blurb: Goldman Sachs' four core values and how they show up in behavioural rounds, "why Goldman and not a tech company?", ML and AI engineer loops (project deep dive, modelling, GenAI context), what a bank offer looks like (salary plus discretionary bonus, little stock below VP), and the common mistakes.
signals: Your GS loop has a hiring-manager round | You need an answer to "why a bank?" | You're an ML engineer applying to GS | You're comparing a GS offer with a big-tech offer
prereq: goldman-rounds

--- lesson
:::words
- **Core values (GS)**: Partnership, Client Service, Integrity, Excellence, distilled from the 14 Business Principles first written in 1979.
- **Discretionary bonus**: a year-end bonus the firm decides each year based on firm, team and personal performance; not guaranteed.
- **Fixed pay**: base salary (and fixed allowances in India) you receive regardless of the bonus.
:::

## The problem in plain words

GS's behavioural round checks two things: that you behave like its values (especially integrity), and that you genuinely want to build technology at a bank. Its offers also look different from big tech's: mostly cash, with a bonus you can't predict exactly.

:::eli5
Joining a bank is like joining a cricket club with a strict code of conduct. The selectors want good players, but they also ask, "Why our club and not the IPL team down the road?", and they won't pick anyone who bends the rules.
:::

## Values

GS's four core values are **Partnership, Client Service, Integrity and Excellence**, distilled from its 14 Business Principles (first written in 1979; new joiners receive them at onboarding). Its Code of Business Conduct and Ethics was updated in March 2026 (official). Fortune (2025) reports GS's own advice to applicants: study the firm's results, business principles and core values.

How to prepare one story per value:

| Value | A story that fits |
|---|---|
| Partnership | You helped another team succeed, or shared credit |
| Client Service | You fixed something for a user or internal client, beyond the ticket |
| Integrity | You raised a problem that was inconvenient to raise (a data issue, a risky shortcut) |
| Excellence | You raised the quality bar: tests, reviews, a design that removed a class of bugs |

The integrity story matters most at banks: all three finance firms in this course lean on ethics and controls.

## Common behavioural questions

From TechScreen (third-party): "Why Goldman Sachs and not a tech company?", "Why this division?", a mistake that affected users, changing stakeholder requirements, disagreeing with a teammate, recent company news, a resume walkthrough. Use STAR, about two minutes each, with 6–8 prepared stories (see [STAR answers and a story bank](/learn/star-stories)).

### "Why a bank and not a tech company?"

A good answer ties three things to the specific division:
1. **Correctness at stakes:** systems where money must never be lost or double-counted interest you.
2. **Closeness to the business:** engineers sit next to the people using the software.
3. **Something specific:** the division's products, a public engineering effort (for example GS piloting Cognition's coding agent Devin alongside its ~12,000 developers, Fortune, July 2025), or recent results.

Avoid "banks pay well and are stable": it's true and says nothing about you.

## ML and AI engineer roles

Evidence is thin and mostly third-party:
- An ML round that digs deeply into your past ML projects and problem-solving (Exponent).
- The AI Engineer assessment reportedly covers coding, algorithms and ML fundamentals (Interview Query).
- One guide claims about 7 rounds over about 4 weeks for ML engineers and names GenAI work such as LLM document extraction for deal workflows (DataInterview; unverified).

Prepare the normal software coding rounds, a deep dive on one ML project (data, leakage, metrics, why that model), and, for GenAI roles, retrieval-augmented generation, document extraction and **controls around models** (hallucination checks, audit logs, data privacy). The last part is inference: no first-hand account of a GenAI round at GS was found. See [ML and AI engineer rounds](/learn/ml-rounds).

## Offers

- **Shape:** base salary plus a **discretionary year-end bonus**, with **little stock below VP** (TechScreen). Compare offers on cash and the bonus history of the team, not a single "target" number.
- **Pay data:** levels.fyi's GS Bangalore-area page (November 2026) shows medians of about 110K USD for Analyst, 148K for Associate and 222K for VP. Treat these as unreliable: they look far above typical Indian pay, may mix data points, and the MD median comes out below VP, which points to a small sample. Check the live page and ask peers.
- **No reliable public data** on GS India joining bonuses, notice-period buyouts or the fixed/variable split: ask the recruiter directly (see [India offer-stage norms](/learn/india-offer-norms)).

## Common mistakes

Drawn from the reports (inference where noted):
- A generic "why Goldman" that would fit any employer.
- Not knowing how your own project is tested, deployed or monitored.
- Reaching for library classes when the interviewer wants the structure built by hand.
- No answer when asked to make code thread-safe.
- Comparing a bank's cash-heavy offer with a stock-heavy big-tech offer on year-one numbers.

## How to use this

- Write one story per core value, with the integrity story strongest.
- Draft a three-part "why a bank, why this division" answer.
- Practise in the mock room: [Goldman Sachs behavioural](/mock?kind=behavioral&company=goldman).

--- revise
? GS core values? :: Partnership, Client Service, Integrity, Excellence (from the 1979 Business Principles).
? GS's signature behavioural question? :: "Why Goldman Sachs and not a tech company?"
? Three parts of a good "why a bank" answer? :: Correctness at stakes, closeness to the business, something specific to the division.
? GS offer shape? :: Base salary plus a discretionary year-end bonus; little stock below VP.
? How reliable is levels.fyi's GS Bangalore data? :: Shaky: high medians and MD below VP suggest a small, mixed sample.
? What should GS ML candidates add for GenAI roles (inference)? :: RAG, document extraction and controls: hallucination checks, audit, privacy.

--- notes
## Values
Partnership
Client Service
Integrity
Excellence. Code of Conduct updated Mar 2026. One story each; integrity strongest.
## Behavioural
Why GS not tech? Why this division? Mistake affecting users, changing requirements, disagreement, company news, resume walk. STAR ~2 min, 6–8 stories.
## ML / AI
Project deep dive + ML fundamentals + coding; GenAI build areas (doc extraction). No first-hand GenAI round found.
## Offers
Base + discretionary bonus, little stock below VP. levels.fyi Bangalore medians unreliable. India joining bonus / buyout: ask.
## Why a bank
Correctness at stakes (money never lost or double-counted)
Closeness to the business
Something specific to the division
Avoid "stability and pay" as the main reason
## Mistakes
Generic "why Goldman"
Library classes when asked to hand-build
No thread-safety answer
Year-one comparison of cash vs stock offers

--- doubts
Q: Is the bonus at a bank like stock at big tech?
A: No. Stock vests on a schedule you know in advance (its value moves with the share price). A discretionary bonus is decided each year and can rise or fall with firm and team results. When comparing, ask what the team's bonuses were in recent years.

Q: Should I mention salary as a reason for joining GS?
A: Not as the main reason. Interviewers want to hear why the work and the firm interest you. Money comes up with the recruiter, not in the values round.

--- exercises
[say] Answer "Why Goldman Sachs and not a tech company?" in under 45 seconds for an engineer moving from an e-commerce company to GS's payments platform.
A: "At my current company I owned the refunds service, and the hardest problems were reconciliation and never double-refunding; those are the problems I enjoy. In payments at Goldman they're the core of the job, at higher stakes and under audit, and engineers work directly with the business. I also read about Goldman piloting AI coding agents, and I'd like to work where engineering practice is changing that fast."

[choose] A GS VP offer pays 60 lakh fixed plus a "typical" 15% bonus; a product company offers 55 lakh fixed plus RSUs worth 40 lakh over four years. How should you compare them?
A: Over four years and with ranges: GS ≈ 4 × (60 + 0–9 bonus) depending on bonus history; the product company ≈ 4 × 55 + 40 = 260 lakh if the share price holds. Ask GS for the team's actual bonus history and the product company for the vesting schedule and refreshers, then compare scope and growth too.

--- pitfalls
- Saying "stability and pay" as the reason for joining a bank
- No integrity or controls story in your bank
- Trusting a thin levels.fyi sample for GS India pay
- Comparing a bonus-based offer with a stock-based offer on year one only

--- quiz
Q: Which of these is a GS core value?
- Move fast
- Customer obsession
- *Integrity
- Be bold
W: GS's four core values are Partnership, Client Service, Integrity and Excellence.

Q: GS offers below VP are mostly…
- Stock
- *Base salary plus a discretionary bonus
- Commission
- Equal parts stock and cash
W: Little stock below VP, per the prep guide.

--- sources
- article :: Who we are (core values) :: Goldman Sachs :: https://www.goldmansachs.com/who-we-are/index.html
- article :: The 1979 Business Principles :: Goldman Sachs :: https://www.goldmansachs.com/our-firm/history/moments/1979-business-principles
- article :: Code of Business Conduct and Ethics :: Goldman Sachs :: https://www.goldmansachs.com/our-firm/purpose-and-values/code-of-business-conduct-and-ethics
- article :: Goldman Sachs is piloting its first autonomous coder (2025) :: Fortune :: https://fortune.com/2025/07/14/goldman-sachs-ai-powered-software-engineer-devin-new-employee-increase-productivity-fears-of-job-replacement/
- article :: Goldman Sachs interview process :: Exponent :: https://www.tryexponent.com/blog/goldman-sachs-interview-process
- article :: Goldman Sachs AI engineer prep guide :: Interview Query :: https://www.interviewquery.com/prep-guides/goldman-sachs-ai-engineer
- article :: Goldman Sachs machine learning engineer interview :: DataInterview :: https://www.datainterview.com/blog/goldman-sachs-machine-learning-engineer-interview

=== morgan-stanley-process
blurb: Morgan Stanley technology hiring in Mumbai and Bengaluru: titles (Associate, Senior Associate, Vice President, Director), which one a mid or senior engineer gets, the HackerRank test, recorded video and psychometric steps, a loop where every round can eliminate you, and timelines.
signals: You're applying to Morgan Stanley India | The role is "Associate – Software Engineering" or "Vice President – Software Engineering" | You got a HackerRank or HireVue link | You heard every round is an elimination round
prereq: hiring-pipeline

--- lesson
:::words
- **Associate / Senior Associate / Vice President / Director / Executive Director**: Morgan Stanley's technology titles, on the same ladder as the rest of the bank.
- **Elimination round**: you only move to the next round if you pass this one; there's no averaging at the end.
- **Psychometric test (Aon / cut-e)**: short online tests of reasoning and work style some banks use before interviews.
- **Workday / Oleeo**: the application systems MS uses for experienced and campus roles.
:::

## The problem in plain words

Morgan Stanley (MS) hires many engineers in India and runs a direct, round-by-round process: an online test, then technical interviews in which each round can end your process. The rounds lean hard on **core Java** and computer-science basics.

:::eli5
It's like a knockout tournament rather than a league: lose one match and you're out, however well you played the others.
:::

## Morgan Stanley in India

Mumbai and Bengaluru employ **over 10,000 people** across all divisions and act as a technology hub for the firm (MS careers article, official; date unknown). The India workforce grew about 20% from 2021 to 2022, hiring mostly from IITs, NITs and IIMs (trade press, 2022, older). There are no 2025–26 India hiring numbers in the research.

## Titles

Current Mumbai and Bengaluru postings use **"Associate – Software Engineering"**, **"Vice President – Software Engineering"**, **"Director – Software Engineering"** and **"Executive Director"** (official job titles). Candidate write-ups also use **Senior Associate** for 2–3-year hires (anecdotal), so there may be a step between Associate and VP.

| Experience | Likely MS title | Big-tech match |
|---|---|---|
| ~2–6 years | Associate or Senior Associate | Google L4 (mid) |
| ~6+ years, leads work | Vice President | Google L5 (senior) |
| Senior leaders | Director / Executive Director | Staff and above |

This mapping is **approximate** (from titles and inference): no MS document maps titles to years or Google levels. Whether "Director" replaced "Executive Director" or the two coexist is unresolved. levels.fyi lists MS India only by generic levels: L3 median ≈ ₹18 lakh, L4 ≈ ₹34 lakh, L5 ≈ ₹59 lakh (self-reported).

## The loop

Mostly from candidate reports (anecdotal) and third-party summaries; **MS publishes no round list** for experienced engineers.

1. **Apply** through Workday (experienced) or Oleeo (campus).
2. **Online steps**: a HackerRank coding test, sometimes **Aon/cut-e psychometric tests** and a **HireVue** recorded video (mostly campus).
3. **First screen**: a 30–45-minute call with a technical recruiter or engineer.
4. **Technical rounds**: typically 3–4, mostly core Java plus DSA, then design for more senior roles. Some loops add debugging exercises.
5. **Managerial and HR** rounds.

A 2–3-year Senior Associate report (GeeksforGeeks, updated July 2025, anecdotal):
- referred; **1 HackerRank test (3 questions: 1 easy, 2 medium)** and **4 interviews**;
- **"Every round is an elimination round."**
- Round 2 alone covered a dozen Java topics (immutability, String pool, Java Memory Model, HashMap internals, equals/hashCode, ExecutorService…) plus DSA.

A 2.5-year Prime Brokerage report adds system design, databases and caching after a 45-minute coding round, at a hiring drive of about 150 candidates (anecdotal, date unclear). An older Mumbai report started with a pen-and-paper test of 8 Java and 2 SQL questions (about 2020, possibly outdated).

## Timeline

Glassdoor's average for Technology Analyst is **about 25 days** to hire (anecdotal aggregate). Experienced loops can be quicker in hiring drives (several rounds in one day).

## AI rule

The research found **no public MS policy** on candidates using AI. Assume none is allowed, and that webcam and browser are monitored, as at GS (see [AI tools and in-person rounds](/learn/ai-tools-policy)).

## How to use this

- Treat **every round as final**: rest, prepare and review between rounds as if the next one decides everything.
- Revise core Java deeply (next page).
- Ask the recruiter for the title (Associate, Senior Associate or VP) and the team: titles set expectations.
- Practise the managerial round: [Morgan Stanley behavioural](/mock?kind=behavioral&company=morgan-stanley).

--- revise
? MS India footprint? :: Over 10,000 people in Mumbai and Bengaluru; a technology hub for the firm.
? MS titles seen in India tech postings? :: Associate, (Senior Associate), Vice President, Director, Executive Director.
? Likely MS title for a mid-level (Google L4) engineer? :: Associate or Senior Associate (approximate).
? Likely MS title for a senior (Google L5) engineer? :: Vice President (approximate).
? What does "every round is an elimination round" mean? :: You only proceed if you pass each round; there's no averaging at the end.
? Online steps MS may use? :: HackerRank, Aon/cut-e psychometric tests, a HireVue video.
? Typical MS time to hire (Glassdoor, Technology Analyst)? :: About 25 days.

--- notes
## India
10,000+ in Mumbai + Bengaluru (all divisions); tech hub. Hiring from IITs/NITs/IIMs (2022).
## Titles (approximate)
Associate / Senior Associate ≈ L4
VP ≈ L5
Director / ED above. levels.fyi generic: L3 ≈ ₹18 L, L4 ≈ ₹34 L, L5 ≈ ₹59 L.
## Loop
Workday (exp) / Oleeo (campus) → HackerRank (3 Qs: 1 easy, 2 medium), maybe Aon/cut-e + HireVue → 30–45 min screen → 3–4 technical (core Java + DSA, design for senior) → managerial + HR.
**Every round eliminates** (anecdotal).
## Timing and rules
~25 days (Glassdoor). No public AI policy: assume none allowed.
## Prep
Treat every round as final; reset between rounds
Revise core Java internals for Java roles
Ask the title (Associate, Senior Associate, VP) and team
Prepare one system design even for Associate roles
Plan parallel processes so a quick MS offer doesn't land early
Practise the managerial round in the mock room

--- doubts
Q: Does MS ask system design for a 3-year engineer?
A: Some loops do: a 2.5-year report included system design, databases and caching. Prepare at least one system-design discussion (a cache, a rate limiter, a trade-capture service) even for Associate roles.

Q: Is the MS process faster than big tech?
A: Often. Glassdoor's average is about 25 days, and hiring drives can run several rounds in a day. Plan your parallel processes so a quick MS offer doesn't arrive weeks before the others (see [Running many processes at once](/learn/parallel-processes)).

--- exercises
[plan] You have an MS hiring drive on Saturday with up to four rounds in one day. Plan the day.
A: Night before: sleep, set up a quiet room and a backup internet connection. Morning: review your Java notes (String pool, HashMap, JMM, ExecutorService) and two DSA patterns. Between rounds: water, a snack, five minutes to note what went wrong, then let it go. Because each round eliminates, don't spend energy guessing your score; prepare for the next round only.

[choose] Your MS recruiter says the role is "Senior Associate". You have 5 years of experience and lead a small team. What do you ask?
A: Ask what scope the role has, how Senior Associate compares with VP in pay and expectations, and whether your leadership experience could be considered for VP. Titles at banks map loosely to experience; it's reasonable to ask before the loop starts.

--- pitfalls
- Coasting in one round because the others went well
- Thin core Java knowledge for a Java role
- Accepting a quick offer before other processes have caught up
- Assuming a title tells you the level without asking about scope

--- quiz
Q: In the reported MS loop, what happens if you fail round 2?
- Later rounds can compensate
- *The process ends there
- You retake it later the same day
- Nothing; it's averaged
W: Candidates report that every round is an elimination round.

Q: Which title would a 7-year engineer who leads a team most likely target at MS?
- Analyst
- Associate
- *Vice President
- Executive Director
W: VP is the approximate senior (Google L5) match.

--- sources
- article :: Morgan Stanley interview experience for Senior Associate (2–3 years) :: GeeksforGeeks :: https://www.geeksforgeeks.org/morgan-stanley-interview-experience-for-senior-associate-2-3-years-experienced/
- article :: Morgan Stanley interview set 27 (2.5 years) :: GeeksforGeeks :: https://www.geeksforgeeks.org/interview-experiences/morgan-stanley-interview-set-27-2-5-years-experienced/
- article :: Tech career development at Morgan Stanley India :: Morgan Stanley :: https://www.morganstanley.com/articles/tech-career-development-morgan-stanley-india
- article :: Morgan Stanley interview process :: ResumeAdapter :: https://www.resumeadapter.com/companies/morgan-stanley/interview-process
- tool :: Morgan Stanley software engineer pay by level :: levels.fyi :: https://www.levels.fyi/companies/morgan-stanley/salaries/software-engineer
- article :: Morgan Stanley Technology Associate interview reviews :: Glassdoor :: https://www.glassdoor.com/Interview/Morgan-Stanley-Technology-Associate-Interview-Questions-EI_IE2282.0,14_KO15,35.htm

=== morgan-stanley-rounds
blurb: Morgan Stanley's technical rounds: rapid-fire core Java (String pool, Java Memory Model, HashMap, ExecutorService), DSA built without library collections, its five core values, ML and AI engineer loops (a written modelling test), offer notes and the common mistakes.
signals: Your MS round is about core Java | You're asked to build a data structure without library collections | You need stories for MS's core values | You're an ML engineer applying to MS Bengaluru
prereq: morgan-stanley-process

--- lesson
:::words
- **String pool**: the JVM's store of string literals, so identical literals share one object.
- **Java Memory Model (JMM)**: the rules for when one thread's writes become visible to another (volatile, synchronized, happens-before).
- **ExecutorService**: Java's thread-pool interface for running tasks.
- **Shallow vs deep copy**: a shallow copy shares the inner objects; a deep copy duplicates them too.
:::

## The problem in plain words

Morgan Stanley's technical rounds feel like a viva on Java. Expect a dozen quick questions on how Java works inside, then a coding problem where you must build the structure yourself.

:::eli5
A driving test where the examiner first asks you how the engine, brakes and gears work, then asks you to drive without power steering.
:::

## Core Java: the topics reported

From one detailed report (GeeksforGeeks, 2025, anecdotal), all asked in a single round:

| Topic | What to be able to explain |
|---|---|
| Immutable classes, why String is immutable | final class and fields, no setters, defensive copies; security, caching hash codes, safe sharing |
| String pool | Literals are interned; `new String("a")` makes a new object |
| GC eligibility, Java Memory Model | When an object is unreachable; visibility and happens-before |
| HashMap internals | Buckets, hashing, collisions (lists then trees), resize |
| equals / hashCode | The contract; what breaks if you override only one |
| ArrayList vs LinkedList | Access vs insertion costs; cache friendliness |
| Pass-by-value | Java passes references by value |
| Deep vs shallow copy | Shared inner objects |
| final / static final | Constants, immutability of the reference |
| Comparable vs Comparator | Natural order vs external order |
| ExecutorService | Thread pools, submit vs execute, shutdown |
| Java 8 | Streams, lambdas, Optional |

Revise these with the [Thread pools](/learn/thread-pools) and [Concurrent collections](/learn/concurrent-collections) pages.

## DSA: build it yourself

Reported problems: linked-list palindrome, anagram check, delete a node without the head pointer, left view of a binary tree, and **a structure for 0..N−1 with O(1) add and remove and getAll in O(count), built without library collections** (answer: an array of nodes plus a doubly linked list). The HackerRank test had one easy and two medium problems (rearrange to break a palindrome, ways to split N into k groups, nearest neighbour in a grid of cities).

Some rounds are not Java at all: one asked JavaScript `==` vs `===`. Revise the languages on your resume.

## Design

For more senior roles, expect system design with databases and caching (a 2.5-year report), and debugging exercises (third-party summaries). For VP, prepare a full system-design round with finance flavour, as for [Goldman's rounds](/learn/goldman-rounds).

## Values

MS's five core values (official):
1. **Do the Right Thing** (integrity; think like an owner)
2. **Put Clients First**
3. **Lead with Exceptional Ideas** (innovation, constant improvement)
4. **Commit to Diversity and Inclusion**
5. **Give Back** (communities, mentoring and sponsorship)

Prepare one story each; "Do the Right Thing" and "Lead with Exceptional Ideas" fit engineering stories best. A mentoring story covers "Give Back".

## ML and AI engineer roles

- A Bengaluru ML candidate had **two rounds**; the first was a written technical test: **given a dataset, write code to train a model with all the preprocessing and feature-selection steps** (Glassdoor, anecdotal).
- A "Lead AI Engineer" candidate in Bengaluru (December 2025) reported a negative experience without detail.
- A prep site says most candidates prepare "like it's a big-tech ML loop" (third-party).
- MS built **DevGen.AI** in-house to translate legacy code for its ~15,000 developers, reportedly saving over 280,000 hours by June 2025 (Business Insider, reputable): good material for "why MS".

Prepare a pandas and scikit-learn pipeline you can write from memory (load, clean, split, encode, select features, train, evaluate), plus [ML and AI engineer rounds](/learn/ml-rounds).

## Offers

As at GS, bank pay is mostly fixed plus a discretionary bonus (prep guides). There's **no reliable public data** on MS India joining bonuses, buyouts or the fixed/variable split: ask the recruiter (see [India offer-stage norms](/learn/india-offer-norms)).

## Common mistakes

- Knowing Java only from using it, not how it works inside.
- Reaching for a library class when the interviewer said "without collections".
- No ethics or ownership story for "Do the Right Thing".
- Relaxing after a good round when every round eliminates.

--- revise
### Java
? Why is String immutable in Java? :: Safe sharing in the string pool, cached hash codes, security (paths, class names) and thread safety.
? What breaks if you override equals but not hashCode? :: Equal objects land in different HashMap buckets, so lookups fail.
? What is the Java Memory Model about? :: When one thread's writes become visible to another: volatile, synchronized, happens-before.
? Is Java pass-by-reference? :: No, pass-by-value; object references are copied by value.

### DSA and values
? Structure for 0..N−1 with O(1) add/remove and getAll in O(count), no libraries? :: An array of nodes indexed by value plus a doubly linked list of present values.
? MS core values? :: Do the Right Thing, Put Clients First, Lead with Exceptional Ideas, Commit to Diversity and Inclusion, Give Back.
? Reported MS ML written test? :: Given a dataset, write code to train a model with preprocessing and feature selection.

--- notes
## Java viva (one round)
Immutability + String pool
GC + JMM
HashMap + equals/hashCode
ArrayList vs LinkedList
pass-by-value
deep/shallow copy
final
Comparable/Comparator
ExecutorService
Java 8.
## DSA
Linked-list palindrome, anagram, delete node without head, left view; O(1) add/remove + getAll in O(count) via array + DLL, no libraries.
## Values
Do the Right Thing
Clients First
Exceptional Ideas
D&I
Give Back.
## ML
Written modelling test (preprocess, select features, train). DevGen.AI context.
## Offers
Fixed + discretionary bonus; ask about joining bonus/buyout.

--- doubts
Q: I use Kotlin or Go day to day. Will MS still quiz me on Java?
A: For Java roles, yes. Check the posting: most MS India software postings in the research are Java roles. If the role is another language, revise that language's internals at the same depth.

Q: How do I practise a "viva" round?
A: Write the twelve topics on cards and answer each aloud in under a minute, with a small code example. The portal's flashcards and the LLD concurrency pages cover most of them.

--- exercises
[say] In under 30 seconds, explain how HashMap handles collisions.
A: "Keys are hashed to a bucket index. Keys that land in the same bucket are kept in a linked list, and since Java 8 the list becomes a balanced tree once a bucket grows past eight entries, so worst-case lookup is O(log n). When the size passes capacity times the load factor (0.75 by default), the table doubles and entries are redistributed."

[design] Sketch the "0..N−1 with O(1) add, remove and getAll" structure without library collections.
A: Keep an array `node[N]`, where `node[v]` is null if v is absent. Present values form a doubly linked list through those nodes, with a head pointer. add(v): create node[v] and link it at the head. remove(v): unlink node[v] using its prev/next and set it to null. getAll: walk the list from the head, which takes O(count).

[plan] Write the MS ML pipeline you'd code in a written test, as steps.
A: Load the data; check shapes, types and missing values; split train/test before any fitting (to avoid leakage); impute and scale numeric columns and one-hot encode categoricals in a Pipeline; select features (variance threshold, mutual information or L1); train a baseline then a stronger model (logistic regression, gradient boosting); evaluate with a metric that fits the problem (ROC-AUC, F1); report results and next steps.

--- pitfalls
- Learning Java "by use" without internals
- Using built-in collections after being told not to
- Fitting preprocessing on the full dataset in an ML test (leakage)
- No story for "Do the Right Thing"

--- quiz
Q: What happens to a HashMap bucket with many collisions in Java 8+?
- It throws an error
- *It turns from a list into a balanced tree
- It is discarded
- The map stops resizing
W: Treeification bounds worst-case lookup at O(log n).

Q: Which is one of Morgan Stanley's core values?
- Bias for action
- *Do the Right Thing
- Move fast
- Think big
W: MS lists five values, starting with Do the Right Thing.

--- sources
- article :: Morgan Stanley interview experience for Senior Associate (2–3 years) :: GeeksforGeeks :: https://www.geeksforgeeks.org/morgan-stanley-interview-experience-for-senior-associate-2-3-years-experienced/
- article :: Morgan Stanley core values :: Morgan Stanley :: https://morganstanley.com/about-us/morgan-stanley-core-values
- article :: Morgan Stanley interview review (ML, Bengaluru) :: Glassdoor :: https://www.glassdoor.com/Interview/Morgan-Stanley-Interview-E2282-RVW101785588.htm
- article :: Morgan Stanley machine learning engineer interview :: DataInterview :: https://www.datainterview.com/blog/morgan-stanley-machine-learning-engineer-interview
- article :: Morgan Stanley's DevGen.AI saved 280,000 hours :: Entrepreneur :: https://www.entrepreneur.com/business-news/morgan-stanley-builds-ai-tool-that-fixes-major-coding-issue/492697

=== deshaw-process
blurb: D. E. Shaw India hiring in Hyderabad, Bengaluru and Gurugram: the official process (application review, phone and virtual interviews, sometimes a code or writing sample or case study, references), the Member to Principal title ladder, reported loops (from long design-heavy senior days to three-round lateral loops), batch shortlisting, timelines and scam warnings.
signals: You're applying to D. E. Shaw India | The title is Member Technical or Senior Member Technical | You were asked for a code sample or writing sample | You've heard nothing for weeks after applying
prereq: hiring-pipeline

--- lesson
:::words
- **D. E. Shaw (DES)**: a global investment and technology firm; its India arm builds software, data and operations systems for the group.
- **Member / Senior Member / Lead / Principal (Technical)**: DES India's ladder for technology staff, plus Associate Director.
- **Code sample / writing sample / case study**: extra material some roles ask for: code you wrote, a written piece, or a work-like exercise.
- **References**: people who've worked with you, contacted before the offer.
:::

## The problem in plain words

D. E. Shaw India is a research-driven investment firm that hires engineers mainly from campuses but also laterally. Its own guide says it cares about **how you think**, not whether you land the "correct" answer. Its loops have historically been long and design-heavy for senior hires, and its shortlisting can be slow.

:::eli5
DES interviews are like a good teacher marking a maths exam: the working matters more than the final number, and the teacher wants you to explain why you chose each step.
:::

## D. E. Shaw in India

- Offices in **Hyderabad (since 1996), Bengaluru and Gurugram** (official careers page). Bengaluru and Gurugram opened in April 2023 with plans for about 300 hires; Reuters then counted about 1,500 India staff (reputable, 2023).
- For its 30th anniversary, DES India announced a **600,000+ sq ft Hyderabad office** due in 2027 (reputable summary; a figure of about 2,500 staff isn't confirmed in the primary release).
- Most technology hiring comes from **campus recruitment**, alongside lateral hiring (official).

## Titles

The careers page lists Member and Senior Member (for example Data Engineer, Tech Ops), **Senior Member Tech**, **Lead Tech**, Principal Tech / Principal Manager Tech and Associate Director (official).

| Experience | Likely DES title (inference) | Big-tech match |
|---|---|---|
| New grad – ~2 years | Member Technical | Google L3 |
| ~3–6 years | **Senior Member Technical** | Google L4 (mid) |
| Senior | **Lead Member Technical** | Google L5 (senior) |
| Above | Principal / Associate Director | Staff and above |

This mapping is an **inference from the titles**; nothing confirms it, and levels.fyi has no Hyderabad level or pay data for DES.

## The official process

- The careers page: a process "often includes an application review, a phone interview and virtual interviews", then references and an offer. Some roles ask for a **writing sample, code sample or case study**. Interview length and the number of interviewers vary by role; if you apply to several roles you may meet several groups (official).
- The interviewing guide (PDF, October 2024): "an application review and multiple interview rounds, which may be virtual or in-person"; some candidates "meet with your potential future global office counterparts" (so New York staff may interview you); the process "might take several weeks" (official).
- What technology interviews cover, by group (official guide):
  - **Front Office Tech** (technology for the trading strategies): system design and architecture, programming, project and product management.
  - **Quality & Test Engineering**: test design, debugging, data structures, testability, performance, scalability.
  - **Systems**: CS and programming fundamentals, computational processes, distributed systems, technical problem solving.

## Reported loops

- **Senior Member Technical, Hyderabad** (Glassdoor, 2015, **possibly outdated**): one candidate had a day-long in-house loop: HR, a manager round and **seven technical rounds**; another had a phone screen, four in-house rounds and HR. Focus on OOP, system design and threading: "design and implement a concurrent hashmap", "design an asynchronous logger as a service in a distributed system". Only 1–2 rounds needed actual code, and interviewers valued clean code.
- **Member Technical, Hyderabad 2024** (anecdotal): one online test, then three technical rounds. Earlier online tests mixed aptitude questions, technical multiple-choice questions and two coding problems.
- **Member Technical, India, January 2025** (LeetCode, offer, 2 years' experience): "they interview in batches and shortlist from the pool", so be patient.
- **US, August 2025** (anecdotal): HR call → HackerRank coding interview → a virtual onsite over **two days** → a reference check.
- Glassdoor's average for Member Technical: **about 26 days** to hire (14 reports). A 2025–26 reviewer said the firm "refuses to provide any feedback" after rejection.

## Scam warning

Genuine DES recruiters use **@deshaw.com** addresses and never ask for payment or bank details (official). Report anything else to recruiting.india@deshaw.com.

## How to use this

- Ask the recruiter which **group** you're interviewing for (Front Office Tech, Systems, Quality & Test) and prepare for that group's list.
- Have a clean code sample ready (a small, well-tested project) in case it's requested.
- Tell DES about other deadlines early: the careers page asks candidates to share scheduling constraints and deadlines from other processes (official).
- Practise in the mock room: [D. E. Shaw behavioural](/mock?kind=behavioral&company=deshaw).

--- revise
? DES India offices? :: Hyderabad (since 1996), Bengaluru and Gurugram (2023).
? DES India title ladder? :: Member → Senior Member → Lead → Principal (Technical), plus Associate Director.
? Likely DES title for a mid-level engineer (inference)? :: Senior Member Technical.
? Likely DES title for a senior engineer (inference)? :: Lead Member Technical.
? Extra materials DES may ask for? :: A code sample, writing sample or case study; references before the offer.
? What does "meet global counterparts" imply? :: New York (or other) staff may interview India candidates.
? Why can DES be slow to reply? :: It interviews in batches and shortlists from the pool (anecdotal).
? How do you spot a fake DES recruiter? :: Not an @deshaw.com address, or asks for money or bank details.

--- notes
## India
Hyderabad (1996)
Bengaluru + Gurugram (2023). New 600k sq ft Hyderabad office (2027). Mostly campus hiring + laterals.
## Titles (inference)
Member ≈ L3
Senior Member Tech ≈ L4
Lead Member Tech ≈ L5
Principal / AD above. No levels.fyi data.
## Process (official)
Application review → phone → virtual/in-person rounds (may meet global counterparts) → (code/writing sample, case study) → references → offer. "Several weeks".
Groups: Front Office Tech (design, programming, PM)
QTE (tests, debugging)
Systems (CS, distributed).
## Reported
Senior (2015): up to 7 technical rounds in a day; concurrent hashmap; async logger. Laterals 2024: OA + 3 rounds. Batch shortlisting. ~26 days. No feedback.
## Safety
Only @deshaw.com recruiters; never pay.

--- doubts
Q: Is the seven-round day still normal?
A: Unknown. That report is from 2015. Recent lateral reports describe an online test plus about three technical rounds, and US reports describe a two-day virtual onsite. Ask the recruiter how many rounds to expect.

Q: Do I need finance knowledge for DES?
A: The official guide says it's not testing "a particular mathematical technique" or fluency in a specific language. Technology interviews are "technical and domain-specific": the domain is your role's (systems, testing, front-office software), not finance trivia.

--- exercises
[plan] DES has asked for a code sample for a Senior Member Technical role. What do you send?
A: A small, self-contained project you wrote (not your employer's confidential code): a clear README (what it does, how to run it, design choices), tests that pass, sensible structure and naming, and a short note on what you'd improve. Quality beats size: interviewers reportedly value clean code.

[choose] You applied to DES three weeks ago and heard nothing, and another firm wants an answer in a week. What do you do?
A: Email the DES recruiter (from the @deshaw.com address you dealt with) with your deadline; DES asks candidates to share other deadlines. Meanwhile, keep the other process moving. Batch shortlisting means silence isn't a rejection, but you can't plan on it.

--- pitfalls
- Sending your employer's code as a code sample
- Treating three weeks of silence as rejection, or as a promise
- Preparing generic DSA only when the group is Systems or Front Office Tech
- Trusting recruiters who aren't on @deshaw.com

--- quiz
Q: Which is part of D. E. Shaw's official process before an offer?
- A finance exam
- *References
- A personality test
- A paid trial week
W: The careers page lists references as a step; some roles also ask for a code or writing sample.

Q: Which title most likely fits a 4-year engineer at DES India (inference)?
- Member Technical
- *Senior Member Technical
- Principal Technical
- Associate Director
W: No official mapping exists; this is inferred from the ladder.

--- sources
- article :: D. E. Shaw India careers :: D. E. Shaw India :: https://www.deshawindia.com/careers
- article :: D. E. Shaw India interviewing guide (PDF, 2024) :: D. E. Shaw India :: https://deshawindia.com/assets/articles/D_E_Shaw_Interviewing_Guide.pdf
- article :: D. E. Shaw India Senior Member Technical interview reviews :: Glassdoor :: https://www.glassdoor.com/Interview/D-E-Shaw-India-Senior-MEMBER-TECHNICAL-Interview-Questions-EI_IE351722.0,14_KO15,38.htm
- article :: D. E. Shaw interview experience, Member Technical (2025) :: LeetCode Discuss :: https://leetcode.com/discuss/post/6754544/de-shaw-interview-experience-member-tech-0oa7/
- article :: D. E. Shaw expands India operations with Bengaluru and Gurugram offices (2023) :: YourStory :: https://yourstory.com/enterprise-story/2023/04/de-shaw-expands-india-operations-two-offices-bengaluru-gurugram
- article :: D. E. Shaw India celebrates 30 years with a new Hyderabad office :: NewsBytes :: https://www.newsbytesapp.com/news/business/d-e-shaw-india-celebrates-30th-with-600000-square-foot-hyderabad-office/tldr

=== deshaw-rounds
blurb: How D. E. Shaw scores you, from its own interviewing guide: process over the "correct" answer, the five traits it looks for, the five question types, a concurrency- and design-heavy technical style, ML and GenAI roles, and the mistakes candidates make.
signals: Your DES round is "design a concurrent hashmap" or "an async logger" | You tend to jump straight to code | You want to know what DES means by "analyze rigorously" | You're preparing DES behavioural or situational questions
prereq: deshaw-process

--- lesson
:::words
- **Situational question**: a hypothetical: "what would you do if you weren't sure about the next steps?"
- **Case study** (at DES): a discussion, a written response or a work-like exercise based on a realistic problem.
- **Asynchronous logger**: a logger whose callers hand log lines to a queue and return at once; a background thread writes them out.
:::

## The problem in plain words

D. E. Shaw's own guide spells out what earns credit: clarify the question, structure your approach, state assumptions, compare options and trade-offs, back your answer with analysis, and end with next steps and risks. Candidates who rush to a correct answer without showing that reasoning lose points even when they're right.

:::eli5
At D. E. Shaw, giving the right answer silently is like a lawyer winning a case without explaining the argument to the judge: the judge can't rule in your favour on reasoning they never heard.
:::

## What gets scored (official)

> "We're curious to see how you process new information and approach challenging problems, not simply whether you arrive at a 'correct' answer, know a particular mathematical technique, or are fluent in a specific programming language." (D. E. Shaw India interviewing guide, October 2024)

The guide's advice for a strong answer, in order:
1. **Clarify** the question.
2. **Structure** the approach.
3. **State assumptions.**
4. **Compare** solutions and trade-offs.
5. **Support** the answer with analysis.
6. **Next steps and risks**: the guide says this "separates a great answer from a good one".

## The five traits (official)

| Trait | Example prompt from the guide | What to show |
|---|---|---|
| Uphold high standards | "How have you handled ethical decision-making in the past?" | An integrity story: you raised or refused something |
| Analyze rigorously | "What would you do differently in retrospect?" | Honest post-mortems with specifics |
| Communicate clearly and concisely | "Recap the problem you were trying to solve before explaining how you approached it." | Lead with the problem, then the approach |
| Thrive on collaboration | | Credit others, resolve disagreement with data |
| Demonstrate intellectual curiosity | | Something you dug into because you wanted to understand it |

The guide also says to "tell your story" beyond the resume and "dig deep into your experiences" without revealing confidential information, ask questions, practise out loud, and wear whatever is comfortable ("We don't have a dress code"). In person, arrive 15 minutes early.

## The five question types (official)

**Technical** (depth in your domain) · **behavioural** (past challenges and collaboration) · **situational** (hypotheticals) · **analytical** · **case studies** (a discussion, written response or work-like exercise).

## The technical style

- Reported senior questions (2015, possibly outdated): **design and implement a concurrent hashmap**; **design an asynchronous logger as a service in a distributed system**. Focus on OOP, system design and threading, with little "type the code" time.
- US summaries describe a "hard" online test and maths-leaning rounds on algorithms and fundamentals (third-party). Campus and junior tests add aptitude questions.
- Prepare concurrency properly: [Locks](/learn/locks), [Concurrent collections](/learn/concurrent-collections), [Producer–consumer and blocking queues](/learn/producer-consumer).

For an async logger, a strong outline covers: a bounded queue between callers and the writer; what happens when it fills (block, drop, or drop low-priority lines); batching writes; flushing on shutdown; ordering across threads; and, as a distributed service, buffering locally when the log service is down.

## ML and GenAI roles

The careers page lists GenAI-focused roles (for example GenAI Business Strategy) (official), but the research found **no public detail** on DES ML or AI interview loops. Prepare as for a strong ML engineer loop ([ML and AI engineer rounds](/learn/ml-rounds)) and expect the same "show your reasoning" scoring.

## Common mistakes

- Jumping to code without clarifying and stating assumptions (the guide scores those steps).
- No "what I'd do differently" in behavioural answers.
- Long background before stating the problem (the guide asks for the problem first).
- Shallow concurrency knowledge for design-and-threading rounds.
- Expecting feedback after a rejection: candidates report none.

## How to use this

- Practise the six-step answer shape on every exercise in this course.
- Write one story per trait, each with a "what I'd do differently".
- Do a mock with the DES style: [D. E. Shaw behavioural](/mock?kind=behavioral&company=deshaw).

--- revise
? DES's official scoring philosophy? :: How you process information and approach problems, not just a "correct" answer, a specific maths technique or a language.
? Six steps of a strong DES answer? :: Clarify, structure, state assumptions, compare trade-offs, support with analysis, next steps and risks.
? Which step "separates a great answer from a good one"? :: Next steps and risks.
? DES's five traits? :: Uphold high standards, analyze rigorously, communicate clearly and concisely, thrive on collaboration, demonstrate intellectual curiosity.
? DES's five question types? :: Technical, behavioural, situational, analytical, case studies.
? Reported senior DES design questions? :: A concurrent hashmap; an asynchronous logger as a distributed service.

--- notes
## Scoring (official)
Process > correct answer. Clarify → structure → assumptions → trade-offs → analysis → next steps + risks.
## Traits
High standards (ethics)
rigorous analysis (retrospect)
clear, concise (problem first)
collaboration
curiosity.
## Question types
Technical
behavioural
situational
analytical
case study.
## Technical
Concurrent hashmap
async logger (bounded queue, backpressure, batching, flush, ordering, local buffer). OOP + threading, little typing.
## ML
GenAI roles exist; no public loop detail.

--- doubts
Q: If I get the right answer quickly, should I still go through all six steps?
A: Yes, briefly. State the assumptions you made and one alternative you rejected, then give next steps and risks. The guide says those steps are what it scores.

Q: How do I answer "what would you do differently?" without sounding negative?
A: Pick a real, specific decision, explain what you knew then, what you learned, and what you now do. It shows rigour, which is a stated trait.

--- exercises
[design] "Design an asynchronous logger." Give your answer as the six DES steps in one line each.
A: Clarify: in-process or a service? Volume, durability, ordering needs? Structure: callers → bounded queue → writer thread → file or service. Assumptions: losing a few debug lines is acceptable, errors are not. Trade-offs: block callers when full vs drop low-priority lines; batch size vs latency. Analysis: at 100k lines/s, batching 1,000 lines cuts system calls by 1,000×. Next steps and risks: flush on shutdown, local buffering when the service is down, monitor queue depth.

[say] Answer "Recap the problem you were trying to solve" for a project where you cut a report's run time from 6 hours to 20 minutes.
A: "The finance team's daily risk report took six hours, so they couldn't see positions until mid-morning. My goal was to have it ready before markets opened. I profiled it, found that 80% of the time was repeated database scans, and rewrote it to load the data once and compute in memory, which brought it to 20 minutes."

--- pitfalls
- Correct answer, no visible reasoning
- Context before the problem in behavioural answers
- Skipping risks and next steps
- Ignoring backpressure in concurrency designs

--- quiz
Q: According to its guide, what does D. E. Shaw mainly evaluate?
- Fluency in C++
- A specific maths technique
- *How you process new information and approach problems
- Speed of typing code
W: Its guide says it wants process, not just a "correct" answer.

Q: Which step does DES say separates a great answer from a good one?
- Writing code early
- *Giving next steps and risks
- Using a famous algorithm
- Answering quickly
W: Ending with next steps and risks shows judgement.

--- sources
- article :: D. E. Shaw India interviewing guide (PDF, 2024) :: D. E. Shaw India :: https://deshawindia.com/assets/articles/D_E_Shaw_Interviewing_Guide.pdf
- article :: D. E. Shaw India careers :: D. E. Shaw India :: https://www.deshawindia.com/careers
- article :: D. E. Shaw software engineer interview guide :: Interview Query :: https://www.interviewquery.com/interview-guides/the-d-e-shaw-group-software-engineer
- article :: D. E. Shaw India Senior Member Technical interview reviews :: Glassdoor :: https://www.glassdoor.com/Interview/D-E-Shaw-India-Senior-MEMBER-TECHNICAL-Interview-Questions-EI_IE351722.0,14_KO15,38.htm
