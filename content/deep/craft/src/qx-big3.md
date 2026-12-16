=== intuit-questions
blurb: What Intuit asks: the hands-on craft demo (set up a repo, add APIs, handle errors, write unit tests, no AI tools), design prompts reported for SWE-2 (role-based access control, notification management, a music management system in machine coding), and the LeetCode company-tag list.
signals: You have an Intuit loop | You have a craft demo coming up | You were told to turn off Copilot | You want Intuit's design questions
prereq: intuit-guide

--- lesson
:::words
- **Craft demo**: Intuit's hands-on round: you work in a given codebase to add features, fix errors and write tests, then show and explain it.
- **RBAC (role-based access control)**: permissions are given to roles (admin, editor), and users get roles, instead of giving permissions to each user.
- **Unit test**: a small automated test of one function or class.
:::

## The problem in plain words

Intuit's signature round is the **craft demo**: 60–90 minutes in an unfamiliar repository, often with a short presentation first. Candidates were told to disable Copilot and every AI extension. Unit tests count. Design questions are practical: access control, notifications, a small system built in code.

:::eli5
Instead of asking a carpenter to describe a chair, they hand you a half-built cabinet, ask you to add a drawer, and watch how you measure twice.
:::

## What gets asked

| Round | Reported | Practise here |
|---|---|---|
| Craft demo | Set up a repo, run the app, call APIs with Postman, add new APIs, handle errors, write unit tests; no AI tools | [Facing each round](/learn/coding-round) |
| Presentation (some loops) | Introduce yourself with visuals; present a case study or your strongest project; then about an hour of coding tasks | [Your projects](/learn/behavioral) |
| Design | Role-based access control (SDE-2, Bangalore); notification management (HLD + LLD) | [Authorisation](/design/d-authz), [notifications](/design/d-notification) |
| Machine coding | A music management system | [Music player LLD](/design/d-lld-music-player) |

## How to use the bank

1. Practise the craft demo: clone an unfamiliar open-source REST service, add one endpoint with validation and tests in 60 minutes, without AI help.
2. Prepare a 10-minute project presentation with one architecture slide.
3. Do RBAC and notifications as design practice.

--- revise
? What is Intuit's craft demo? :: A hands-on round in a given repo: add APIs, handle errors, write unit tests, then explain.
? What tool rule did Intuit candidates report? :: Disable Copilot and all AI extensions.
? Two Intuit SWE-2 design prompts reported? :: Role-based access control; notification management.
? A machine-coding prompt reported at Intuit? :: A music management system.

--- notes
## Craft demo (60–90 min)
Set up repo, run app, Postman calls.
Add new APIs; error handling; unit tests.
No Copilot / AI extensions.
Some loops: presentation first (intro, case study, strongest project).
Senior: slide deck on strongest project, 20–30 min discussion, ~60 min tasks.
## Design
RBAC (SDE-2 Bangalore).
Notification management (HLD + LLD).
Machine coding: music management system.
## Do
Practise in an unfamiliar repo, timed, no AI.
10-min project deck.
Tests first-class.
## Remember
RBAC: permissions go to roles (admin, editor), users get roles.

--- doubts
Q: How do I practise for a craft demo?
A: Pick an unfamiliar small REST service on GitHub, give yourself 60 minutes to add a feature with validation and tests, and narrate as you go. Repeat with a different repo.

Q: How important are unit tests?
A: Very. Reports call them an important part of the work; write at least one per new behaviour.

--- exercises
[plan] Plan a 60-minute craft demo run.
A: 5 min read the README and run the app; 10 min understand the code path for a similar endpoint; 25 min implement with validation and error responses; 15 min unit tests; 5 min a summary of what you did and what you'd do next.

--- pitfalls
- Practising only LeetCode for a hands-on round
- Leaving tests to the end and running out of time
- Relying on AI tools you won't have

--- quiz
Q: What does Intuit's craft demo test most?
- Puzzle solving
- *Working effectively in a real codebase: features, error handling, tests
- Behavioural stories only
- Whiteboard drawing
W: It's a hands-on round.

Q: Which design was reported in an Intuit SDE-2 loop in Bangalore?
- Elevator
- *Role-based access control
- Chess
- Video streaming
W: Practical, product-adjacent design.

--- sources
- article :: Intuit SWE-2 interview experience 2025, round by round :: Medium :: https://medium.com/@garg22neha1999/intuit-software-engineer-2-interview-experience-2025-complete-round-by-round-breakdown-36a126d29e1b
- article :: Intuit SDE-2 interview experience :: Roundz :: https://roundz.substack.com/p/interview-experience-80-intuit-software-development-engineer-sde2
- article :: Intuit senior software engineer interview :: LeetCode Discuss :: https://leetcode.com/discuss/post/7171528/intuit-interview-expereince-senior-softw-bd8i/

=== intuit-experiences
blurb: Recent Intuit interview experiences (2025–26): SWE-2 craft demos without AI tools, a senior loop with a project slide deck, RBAC design in Bangalore, and machine coding.
signals: You want to know what recent Intuit loops look like | You're a senior candidate asked to present | You have a craft demo
prereq: intuit-questions

--- lesson
:::words
- **Case study presentation**: a short talk on a real problem you solved, with visuals.
:::

## The problem in plain words

Recent Intuit reports are consistent: a craft demo with no AI tools, sometimes a presentation, and practical design. Senior candidates spend a good chunk of the loop presenting their strongest project.

:::eli5
A cooking show where you first tell the judges about your signature dish, then cook a new one in their kitchen.
:::

## Recent experiences

| When | Level, place | What happened | Outcome | Source |
|---|---|---|---|---|
| 2025 | SWE-2 | Craft demo: set up a repo, Postman calls, new APIs, errors, unit tests; told to disable Copilot; design: notifications; machine coding: music management | Reported | [Medium](https://medium.com/@garg22neha1999/intuit-software-engineer-2-interview-experience-2025-complete-round-by-round-breakdown-36a126d29e1b) |
| 2025 | SDE-2, Bangalore | Role-based access control design | Reported | [Roundz](https://roundz.substack.com/p/interview-experience-80-intuit-software-development-engineer-sde2) |
| 2025 | Senior SWE | Slide deck on the strongest project with 20–30 minutes of discussion, then about 60 minutes of coding tasks and a demo | Reported | [LeetCode](https://leetcode.com/discuss/post/7171528/intuit-interview-expereince-senior-softw-bd8i/) |

## Patterns

- **No AI tools** in the craft demo.
- **Presentations** for some and most senior loops.
- **Practical design**: access control, notifications.

## What to do differently

- Rehearse your presentation with a timer and expect interruptions.
- Practise writing tests quickly in your main language and framework.

--- revise
? What did a 2025 Intuit SWE-2 candidate have to disable? :: Copilot and all AI extensions.
? What did a senior Intuit candidate present? :: A slide deck on their strongest project, with 20–30 minutes of discussion.
? A Bangalore SDE-2 design question? :: Role-based access control.
? What followed the senior presentation? :: About 60 minutes of coding tasks and a demo.

--- notes
## Reports
SWE-2 2025: craft demo, no Copilot; notifications design; music mgmt MC.
SDE-2 Bangalore: RBAC.
Senior: project deck, 20–30 min Q&A, ~60 min tasks + demo.
## Patterns
No AI; presentations; practical design.
## Do
Timed presentation with interruptions.
Fast unit tests in your stack.
Know your project's numbers.
Practise in unfamiliar repos.
Explain trade-offs aloud.
## Remember
SWE-2 (2025) loop: craft demo, notifications design, music-management machine coding.
Senior: slide deck on your strongest project, 20–30 min Q&A, then ~60 min coding tasks and a demo.
Case study presentation = a short talk on a real problem you solved, with visuals.

--- doubts
Q: What should my project presentation contain?
A: The problem and users, an architecture slide, your specific contribution, two trade-offs, a result with numbers, and what you'd do differently.

Q: Is the craft demo pair programming?
A: It's usually you driving while interviewers watch and ask questions; talk through what you're doing.

--- exercises
[plan] Outline a 10-minute project presentation for Intuit.
A: Slide 1: problem, users, why it mattered. Slide 2: architecture. Slide 3: your part and two decisions with alternatives. Slide 4: results with numbers and one failure you fixed. End with what you'd change.

--- pitfalls
- An over-long presentation that leaves no time for questions
- No tests in the craft demo
- Generic project stories without your own decisions

--- quiz
Q: What is distinctive about Intuit's coding round?
- It's on a whiteboard
- *It's a hands-on craft demo in a real repo with no AI tools
- It's a take-home only
- It has no coding
W: Real-codebase skills are tested.

Q: Senior Intuit candidates reported…
- No presentation
- *Presenting their strongest project with slides before coding tasks
- Only behavioural rounds
- A written exam
W: Prepare a timed deck.

--- sources
- article :: Intuit SWE-2 interview experience 2025 :: Medium :: https://medium.com/@garg22neha1999/intuit-software-engineer-2-interview-experience-2025-complete-round-by-round-breakdown-36a126d29e1b
- article :: Intuit senior software engineer interview :: LeetCode Discuss :: https://leetcode.com/discuss/post/7171528/intuit-interview-expereince-senior-softw-bd8i/
- article :: Intuit SDE-2 interview experience :: Roundz :: https://roundz.substack.com/p/interview-experience-80-intuit-software-development-engineer-sde2

=== goldman-questions
blurb: What Goldman Sachs asks associates and analysts: DSA in the HackerRank test and superday, system design reported as a Twitter clone, TinyURL and a rate limiter, finance-flavoured prompts (flash sale, trading-signal alerts, an event pipeline), object-oriented follow-ups, and the LeetCode company-tag list.
signals: You have a Goldman superday | You're an associate candidate | You want Goldman-tagged coding problems | You expect finance-flavoured design
prereq: goldman-rounds

--- lesson
:::words
- **Superday**: a day of back-to-back interviews (usually 3–5) near the end of the process.
- **Associate**: Goldman's title for roughly mid-level engineers (analyst is junior, vice president is senior).
- **SDLC**: software development life cycle: how code goes from idea to production (reviews, testing, releases).
:::

## The problem in plain words

Goldman's engineering loop mixes LeetCode-style DSA (often the most heavily tested part), a system design round for associates and above, and questions on how you build software (SDLC, testing, object-oriented design). Prompts sometimes have a finance flavour but don't require finance knowledge.

:::eli5
A bank's chef tryout: they test the same cooking skills as any restaurant, but the dish they ask for might be "a quick lunch for traders".
:::

## What gets asked

| Round | Reported | Practise here |
|---|---|---|
| Online test and DSA rounds | LeetCode mediums (arrays, strings, DP, graphs) | Coding tab below |
| System design (associate) | A Twitter clone (queues, caching, Kafka); TinyURL; a rate limiter | [News feed](/design/d-news-feed), [URL shortener](/design/d-url-shortener), [rate limiter](/design/d-rate-limiter) |
| Finance-flavoured design (prep lists) | A flash-sale backend; real-time alerts on trading signals; a simple event pipeline | [Flash sale](/design/d-flash-sale), [price alerts](/design/d-price-alerts), [trade feed](/design/d-trade-feed) |
| OOD follow-ups | Model a class hierarchy, name the pattern | [OOP and SOLID](/learn/oop-solid) |
| Hiring manager / SDLC | How you test, review and release; your projects | [Your projects](/learn/behavioral) |

## How to use the bank

1. Do the last-6-months coding list; Goldman tests DSA hard.
2. Do one classic design (Twitter or TinyURL) and one finance-flavoured one.
3. Prepare to explain your team's release process end to end.

--- revise
? What is a Goldman superday? :: A day of several back-to-back interviews near the end.
? Three system design questions reported at Goldman? :: Twitter clone, TinyURL, rate limiter.
? Finance-flavoured design prompts on prep lists? :: Flash-sale backend, trading-signal alerts, event pipeline.
? What non-coding topic does Goldman probe? :: SDLC: how code is tested, reviewed and released.

--- notes
## Rounds
HackerRank test → DSA → superday (DSA, design, SDLC, HM).
## Design
Twitter clone (Bangalore mid-2025): queues, DB, cache, Kafka, microservices.
TinyURL (London); rate limiter.
Prep: flash sale, trading-signal alerts, event pipeline.
## OOD
Class hierarchies; name the pattern.
## SDLC
Testing, reviews, releases, your projects.
## Do
Last-6-months coding list.
1 classic + 1 finance design.
Release-process story.
## Remember
Superday = 3–5 back-to-back interviews near the end.
Levels: analyst (junior) → associate (≈ mid) → vice president (senior).
SDLC = how code goes from idea to production: reviews, testing, releases.

--- doubts
Q: Do I need finance knowledge?
A: No. Prompts may mention trades or prices, but they test normal engineering. Ask what terms mean if unsure.

Q: Is system design asked for analysts?
A: Less often; it's reported mainly for associates and above.

--- exercises
[design] In 10 minutes, outline real-time alerts on trading signals.
A: Price ticks stream into a queue; an alert service keeps users' rules indexed by symbol and threshold (sorted structures per symbol); each tick checks only rules for that symbol near the price; matches go to a notification service with deduplication and rate limits; rules live in a database and are cached in memory per partition by symbol.

--- pitfalls
- Under-preparing DSA for a "bank"
- No story about how your team ships code
- Panicking at finance words

--- quiz
Q: Which design question was reported in a 2025 Goldman associate superday in Bangalore?
- Elevator
- *A Twitter clone
- Chess
- A compiler
W: Queues, caching, Kafka, scaling.

Q: What is SDLC in Goldman's interview context?
- A coding pattern
- *How software moves from idea to production: reviews, tests, releases
- A database
- A trading term
W: They ask how you build software.

--- sources
- article :: Goldman Sachs associate interview experience :: LeetCode Discuss :: https://leetcode.com/discuss/post/7239858/goldman-sachs-interview-experience-assoc-btc7/
- article :: Goldman Sachs recent interview experiences consolidated :: Medium :: https://medium.com/@amanchowdhuryaa/goldman-sachs-recent-interview-experiences-consolidated-0cdc61f7cbde
- article :: Goldman Sachs software engineer interview decoded :: SpaceComplexity :: https://spacecomplexity.ai/blog/goldman-sachs-software-engineer-interview

=== goldman-experiences
blurb: Recent Goldman Sachs interview experiences (2025–26): a Bangalore associate superday with DSA, a DSA-plus-design-lite round and a Twitter design; London TinyURL; a Dallas loop with no offer; and how the superday flows.
signals: You want to know what recent Goldman loops look like | You have a superday | You're applying in Bangalore, London or the US
prereq: goldman-questions

--- lesson
:::words
- **Design-lite**: a short design discussion inside a coding round rather than a full design round.
:::

## The problem in plain words

Recent Goldman reports show a steady shape: DSA first, then design (full or "lite"), SDLC questions, and a hiring-manager round. Locations differ in details, and team matters.

:::eli5
Every branch of a bank uses the same forms, but each manager adds their own questions at the end.
:::

## Recent experiences

| When | Level, place | What happened | Outcome | Source |
|---|---|---|---|---|
| Mid-2025 | Associate, Bangalore | Superday: DSA; DSA + design-lite; a full Twitter-clone design | Reported | [LeetCode](https://leetcode.com/discuss/post/7239858/goldman-sachs-interview-experience-assoc-btc7/) |
| Mar 2025 | Associate, Dallas | Mixed experience | No offer | [Jointaro](https://www.jointaro.com/interviews/companies/goldman-sachs/experiences/associate-software-engineer-dallas-tx-march-18-2025-no-offer-positive-7253f701/) |
| 2025 | Associate | DSA, SDLC, system design, then hiring manager | Reported | [Glassdoor](https://www.glassdoor.com/Interview/Goldman-Sachs-Associate-Software-Engineer-Interview-Questions-EI_IE2800.0,13_KO14,41.htm) |
| 2024–25 | Associate, London | TinyURL design | Reported | [Medium](https://medium.com/@amanchowdhuryaa/goldman-sachs-recent-interview-experiences-consolidated-0cdc61f7cbde) |
| 2025 | Associate | Experience write-up | Reported | [EngineBogie](https://enginebogie.com/interview/experience/goldman-sachs-associate-software-engineer/707) |

## Patterns

- **DSA first and heavily**; design follows for associates.
- **SDLC and hiring-manager rounds** ask how you work, not just what you know.
- **Details vary by team and location.**

## What to do differently

- Treat DSA as the gate: practise mediums daily for two weeks.
- Prepare a clear account of your team's development process.

--- revise
? Shape of a 2025 Goldman associate superday in Bangalore? :: DSA; DSA + design-lite; a full Twitter-clone design.
? Order reported for a Goldman associate superday? :: DSA, SDLC, system design, then hiring manager.
? What design did a London associate get? :: TinyURL.
? What decides whether you reach design at Goldman? :: DSA performance first.

--- notes
## Reports
Bangalore mid-2025: DSA; DSA+design-lite; Twitter clone.
Dallas Mar 2025: no offer.
Superday order: DSA → SDLC → SD → HM.
London: TinyURL.
## Patterns
DSA-heavy; SDLC; team and location vary.
## Do
Daily mediums 2 weeks.
Team dev-process story.
One classic design ready.
Ask the recruiter which rounds.
## Remember
Design-lite = a short design discussion inside a coding round.
DSA decides whether you reach design: it is the gate.
London associate got TinyURL; Bangalore associate got a full Twitter clone.

--- doubts
Q: How many rounds is a Goldman superday?
A: Usually three to five back-to-back interviews; ask the recruiter for your schedule.

Q: Does Goldman hire through campus mostly?
A: Many analysts come through campus; associates are often lateral hires with the superday format.

--- exercises
[say] Describe your team's SDLC in 90 seconds.
A: "We plan in two-week sprints. Every change is a pull request with at least one review and CI running unit and integration tests. Merges deploy to staging automatically; a release train goes to production twice a week behind feature flags, with a canary and dashboards. Incidents get a blameless review."

--- pitfalls
- Skipping DSA practice because it's a bank
- No clear SDLC story
- Assuming one location's format applies everywhere

--- quiz
Q: In a 2025 Bangalore Goldman associate superday, the full design question was…
- *A Twitter clone
- A parking lot
- A chess game
- A compiler
W: With queues, caching and Kafka.

Q: Which round asks how your team builds and ships software?
- *SDLC
- DSA
- Online test
- Aptitude
W: Goldman probes engineering process.

--- sources
- article :: Goldman Sachs associate interview :: LeetCode Discuss :: https://leetcode.com/discuss/post/7239858/goldman-sachs-interview-experience-assoc-btc7/
- article :: Goldman Sachs associate interview, Dallas :: Jointaro :: https://www.jointaro.com/interviews/companies/goldman-sachs/experiences/associate-software-engineer-dallas-tx-march-18-2025-no-offer-positive-7253f701/
- article :: Goldman Sachs associate software engineer interview questions :: Glassdoor :: https://www.glassdoor.com/Interview/Goldman-Sachs-Associate-Software-Engineer-Interview-Questions-EI_IE2800.0,13_KO14,41.htm

=== morgan-stanley-questions
blurb: What Morgan Stanley asks software engineers in India: DSA from standard sheets (LRU cache, DP), Java and OOP depth, OS and networking basics, a parking-lot design and a rate limiter, and the LeetCode company-tag list. Evidence is thin; the page says so.
signals: You have a Morgan Stanley interview | You're a Java developer candidate | You want Morgan Stanley's design questions
prereq: morgan-stanley-rounds

--- lesson
:::words
- **Core Java**: the language basics interviewers probe: collections, equals/hashCode, threads, memory, exceptions.
- **OS and CN**: operating systems and computer networks, often asked as fundamentals.
:::

## The problem in plain words

Morgan Stanley's India loops lean on **DSA and Java fundamentals** more than on design. A few candidates got a design question (a parking lot, a rate limiter). Public reports are few, so don't over-read any single one.

:::eli5
A language school's entrance test that mostly checks grammar, with one short essay at the end.
:::

## What gets asked

| Round | Reported | Practise here |
|---|---|---|
| DSA | Standard medium–hard sheet problems; LRU cache; DP; stack implementation | Coding tab below; [LRU and LFU](/learn/lru-lfu) |
| Java and fundamentals | Java collections and threads; OOP; OS and networking questions | [OOP and SOLID](/learn/oop-solid), [concurrency](/learn/concurrency) |
| Design | Parking lot (round 2, Bengaluru 2025); rate limiter | [Parking lot](/design/d-lld-parking-lot), [rate limiter](/design/d-rate-limiter) |

## How to use the bank

1. Do the coding tab's list plus LRU cache and two DP problems.
2. Revise Java collections, equals/hashCode and thread basics.
3. Practise a parking-lot LLD in Java.

--- revise
? What does Morgan Stanley India test most, per reports? :: DSA and Java fundamentals.
? A design question from a 2025 Bengaluru loop? :: Design a parking lot.
? Another design question reported? :: A rate limiter.
? Which fundamentals besides Java appear? :: OOP, OS and computer networks.

--- notes
## DSA
Standard sheet mediums–hards; LRU; DP; stack implementation.
## Java
Collections, equals/hashCode, threads, exceptions, memory.
## Fundamentals
OOP; OS; computer networks.
## Design
Parking lot (Bengaluru Jun 2025, R2); rate limiter.
## Evidence
Few public reports.
## Do
LRU + 2 DP; Java revision; parking-lot LLD in Java.
## Remember
Core Java probes: collections, equals/hashCode, threads, memory, exceptions.
OS and CN (computer networks) are asked as fundamentals.
Practise LRU cache plus two DP problems.
A stack implementation has been asked as a coding task.
Design is occasional: parking lot (round 2, Bengaluru 2025) or a rate limiter.
Few public reports: weight what your recruiter says.

--- doubts
Q: Is system design common at Morgan Stanley?
A: Less than at product companies; a few candidates got one design question. Prepare one LLD and one HLD classic.

Q: What Java depth should I expect?
A: Collections internals (HashMap), equals/hashCode contracts, threads and synchronisation, and exceptions.

--- exercises
[say] Explain how a Java HashMap works in one minute.
A: An array of buckets; a key's hashCode picks a bucket; collisions chain in a list that turns into a balanced tree past a threshold; equals finds the key in the bucket; the array doubles and rehashes when the load factor (0.75) is passed.

--- pitfalls
- Skipping Java fundamentals
- Ignoring OS and networking basics
- Over-preparing distributed design

--- quiz
Q: Morgan Stanley India interviews lean most on…
- Product sense
- *DSA and Java fundamentals
- ML design
- Take-homes
W: Design appears occasionally.

Q: Which design was reported in a 2025 Bengaluru Morgan Stanley round?
- *Parking lot
- Uber
- YouTube
- Search engine
W: An LLD classic.

--- sources
- article :: Morgan Stanley software engineer interview, Bengaluru 2025 :: Jointaro :: https://www.jointaro.com/interviews/companies/morgan-stanley/experiences/software-engineer-bengaluru-september-10-2025-no-offer-positive-bbe6c866/
- article :: Morgan Stanley Java developer interview, India 2025 :: Jointaro :: https://www.jointaro.com/interviews/companies/morgan-stanley/experiences/software-engineer-java-developer-india-october-30-2025-no-offer-positive-20f59ec2/
- article :: Morgan Stanley interview experiences :: interviewexperiences.in :: https://interviewexperiences.in/company/morgan-stanley

=== morgan-stanley-experiences
blurb: Recent Morgan Stanley interview experiences (2025): Bengaluru rounds with OOP, easy DSA, OS and networking then a parking-lot design; a Java developer loop focused on DSA and Java; and Glassdoor's difficulty rating.
signals: You want to know what recent Morgan Stanley loops look like | You're a Java developer candidate in India
prereq: morgan-stanley-questions

--- lesson
:::words
- **Difficulty rating**: Glassdoor's 1–5 average of how hard candidates found the process.
:::

## The problem in plain words

The few recent reports agree: fundamentals first (OOP, Java, OS, networks), DSA of easy-to-medium difficulty, and sometimes one design question.

:::eli5
A driving licence test: rules of the road, a basic drive, and maybe one parallel park.
:::

## Recent experiences

| When | Level, place | What happened | Outcome | Source |
|---|---|---|---|---|
| Jun–Sep 2025 | SE, Bengaluru | Round 1: OOP, two easy DSA, OS and networking; round 2: design a parking lot | No offer (positive experience) | [Jointaro](https://www.jointaro.com/interviews/companies/morgan-stanley/experiences/software-engineer-bengaluru-september-10-2025-no-offer-positive-bbe6c866/) |
| Oct 2025 | Java developer, India | Mainly DSA and Java | No offer (positive experience) | [Jointaro](https://www.jointaro.com/interviews/companies/morgan-stanley/experiences/software-engineer-java-developer-india-october-30-2025-no-offer-positive-20f59ec2/) |
| 2025 | SDE, Bengaluru | Medium–hard sheet problems and a rate limiter design | Reported | [interviewexperiences.in](https://interviewexperiences.in/company/morgan-stanley) |

Glassdoor rates the software engineer process about 3.3 out of 5 for difficulty.

## Patterns

- **Fundamentals and DSA** dominate; design is occasional.
- **Java depth** matters for Java roles.

## What to do differently

- Revise OS (processes, threads, memory, scheduling) and networks (TCP vs UDP, HTTP, DNS) for 30 minutes a day in the last week.

--- revise
? Round 1 in a 2025 Morgan Stanley Bengaluru loop? :: OOP, two easy DSA, OS and networking.
? Round 2 in the same loop? :: Design a parking lot.
? Focus of an October 2025 Java developer loop? :: Mainly DSA and Java.
? Glassdoor difficulty for Morgan Stanley SE? :: About 3.3 / 5.

--- notes
## Reports
Bengaluru 2025: R1 OOP + 2 easy DSA + OS + CN; R2 parking lot.
Java dev Oct 2025: DSA + Java.
SDE: sheet problems + rate limiter.
Glassdoor difficulty ~3.3/5.
## Patterns
Fundamentals + DSA; design occasional.
## Do
OS: processes, threads, memory, scheduling.
CN: TCP/UDP, HTTP, DNS.
Java collections + threads.
One LLD classic.
## Remember
Round 1 (Bengaluru 2025): OOP, two easy DSA, OS and networking. Round 2: parking lot.
Last week: 30 min a day on OS and networks.
Java depth matters for Java roles.

--- doubts
Q: Is Morgan Stanley's process long?
A: Reports vary; ask the recruiter for the number of rounds and timeline.

Q: Do they ask behavioural questions?
A: Usually in a managerial or HR round; prepare two or three stories.

--- exercises
[say] Explain TCP vs UDP in 30 seconds.
A: TCP sets up a connection and guarantees ordered, reliable delivery with retransmission and flow control, at the cost of latency. UDP just sends datagrams with no guarantees, so it's faster and suits live video, games and DNS.

--- pitfalls
- Over-preparing system design
- Neglecting OS and networking basics

--- quiz
Q: What did a 2025 Morgan Stanley Bengaluru round 1 include besides DSA?
- *OOP, OS and networking questions
- ML theory
- Product sense
- SQL tuning
W: Fundamentals matter.

Q: How hard do candidates rate Morgan Stanley's SE process on Glassdoor?
- 1.5
- *About 3.3 out of 5
- 4.8
- 5
W: Moderate.

--- sources
- article :: Morgan Stanley SE interview, Bengaluru 2025 :: Jointaro :: https://www.jointaro.com/interviews/companies/morgan-stanley/experiences/software-engineer-bengaluru-september-10-2025-no-offer-positive-bbe6c866/
- article :: Morgan Stanley software engineer interview questions :: Glassdoor :: https://www.glassdoor.co.in/Interview/Morgan-Stanley-Software-Engineer-Interview-Questions-EI_IE2282.0,14_KO15,32.htm
- article :: Morgan Stanley interview experiences :: interviewexperiences.in :: https://interviewexperiences.in/company/morgan-stanley

=== deshaw-questions
blurb: What D. E. Shaw asks: a timed online test with coding and aptitude, technical rounds mixing DSA with deep OS, DBMS, Java or C++ and multithreading, low-level design (parking lot, air traffic control, a shell built on system calls, singleton), a trade-message feed with replay, and the LeetCode company-tag list.
signals: You have a D. E. Shaw interview | You were told to expect concurrency questions | You want D. E. Shaw's design prompts
prereq: deshaw-rounds

--- lesson
:::words
- **System call**: how a program asks the operating system to do something (create a process, open a file): `fork`, `exec`, `pipe`, `wait`.
- **Singleton**: a class that allows only one instance, often asked with thread safety.
- **Replay**: re-sending past messages to a consumer that fell behind or restarted.
:::

## The problem in plain words

D. E. Shaw rounds are mixed: each interviewer chooses the blend of algorithms, CS fundamentals and design. Candidates say Shaw probes **concurrency** harder than most firms, and low-level design is the usual design format.

:::eli5
An exam where every examiner picks their own three topics from the whole syllabus; you can't skip a chapter.
:::

## What gets asked

| Round | Reported | Practise here |
|---|---|---|
| Online test | Timed coding plus CS and aptitude MCQs | Coding tab below |
| Technical rounds | DSA with OS, DBMS, Java/C++ internals and multithreading | [Concurrency](/learn/concurrency), [concurrency practice](/learn/concurrency-practice) |
| LLD | Parking lot; air traffic control; chat; job scheduler; a zsh-like shell using system calls; a thread-safe singleton | [Parking lot](/design/d-lld-parking-lot), [air traffic control](/design/d-lld-air-traffic), [Unix shell](/design/d-lld-shell) |
| System design | Trade messages from producers to consumers without loss, in order, with replay; Stack Overflow | [Trade feed](/design/d-trade-feed), [Q&A site](/design/d-lld-qa-site) |
| Data structures | Insert, delete, search and get-random in O(1) | [Randomized set](/learn/randomized-set) |

## How to use the bank

1. Do three concurrency exercises (producer–consumer, reader–writer, thread-safe singleton) in your language.
2. Revise processes vs threads, virtual memory and database indexes.
3. Do the shell and trade-feed designs.

--- revise
? What does D. E. Shaw probe harder than most firms? :: Concurrency and multithreading.
? Four D. E. Shaw LLD prompts? :: Parking lot, air traffic control, a shell using system calls, thread-safe singleton.
? A D. E. Shaw system design prompt? :: Trade messages from producers to consumers without loss, in order, with replay.
? A classic data-structure question asked at D. E. Shaw? :: Insert, delete, search and get-random in O(1).

--- notes
## OA
Timed coding + CS/aptitude MCQs.
## Technical
DSA + OS, DBMS, Java/C++, multithreading; interviewer chooses blend.
## LLD
Parking lot; air traffic control; chat; job scheduler.
zsh-like shell on system calls; thread-safe singleton.
## Design
Trade feed: no loss, in order, replay.
Stack Overflow (caching, search, schema).
## DS
O(1) insert/delete/getRandom.
## Do
3 concurrency exercises; OS + DB revision; shell + trade feed.
## Remember
Concurrency and multithreading are probed harder than at most firms.
System call = a program asking the OS to act: fork, exec, pipe, wait.
Replay = re-sending past messages to a consumer that fell behind or restarted.
Revise processes vs threads, virtual memory, database indexes.

--- doubts
Q: How deep do the OS questions go?
A: Expect processes vs threads, context switches, virtual memory and paging, deadlocks and scheduling; for C++ roles, memory layout too.

Q: Will I get distributed system design?
A: Sometimes (the trade feed); LLD is more common.

--- exercises
[design] Sketch a shell that runs `ls | grep x > out.txt`.
A: Parse the line into commands and redirections; for each command `fork`; in the child set up pipes with `pipe` + `dup2` (stdout of ls → stdin of grep) and the output file with `open` + `dup2`; `exec` the program; the parent closes its pipe ends and `wait`s for all children; built-ins like `cd` run in the parent.

--- pitfalls
- Skipping OS and DB fundamentals
- No concurrency practice
- Thread-unsafe singleton

--- quiz
Q: What do candidates say D. E. Shaw probes more than most firms?
- Product sense
- *Concurrency
- Frontend
- SQL syntax
W: Prepare multithreading well.

Q: A shell that runs a pipeline needs which system calls?
- read and write only
- *fork, pipe, dup2, exec and wait
- malloc and free
- socket and bind
W: Each command runs in a child process connected by pipes.

--- sources
- article :: D. E. Shaw system design interview :: SpaceComplexity :: https://spacecomplexity.ai/blog/de-shaw-system-design-interview
- article :: D. E. Shaw interview questions (2026) :: CrackThatOffer :: https://crackthatoffer.com/companies/de-shaw
- article :: D. E. Shaw India SDE interview reviews :: Glassdoor :: https://www.glassdoor.com/Interview/D-E-Shaw-India-Interview-Questions-E351722.htm?filter.jobTitleExact=Software+Development+Engineer+%28SDE%29#InterviewReview_96643839

=== deshaw-experiences
blurb: Recent D. E. Shaw interview experiences (2025–26): India SDE loops with system-call shells and singletons, a New York software engineer loop, internship rounds with O(1) random-set design, and how tough the screening can be.
signals: You want to know what recent D. E. Shaw loops look like | You're applying in Hyderabad, Bengaluru or New York | You're an intern candidate
prereq: deshaw-questions

--- lesson
:::words
- **CodePair**: HackerRank's live shared editor used for coding screens.
:::

## The problem in plain words

Recent D. E. Shaw reports range from "very tough questions in the screening round" to "smooth"; the common thread is mixed rounds with deep fundamentals.

:::eli5
Some climbers find a mountain easy and others turn back early; all of them say the same section is steep.
:::

## Recent experiences

| When | Level, place | What happened | Outcome | Source |
|---|---|---|---|---|
| 2025 | SDE, India | Design a singleton; design a zsh shell using system calls; OOP questions | Reported | [Glassdoor](https://www.glassdoor.com/Interview/D-E-Shaw-India-Interview-Questions-E351722.htm?filter.jobTitleExact=Software+Development+Engineer+%28SDE%29#InterviewReview_96643839) |
| Oct 2025 | SWE, New York | Coding screen, technical rounds | No offer (positive experience) | [Jointaro](https://www.jointaro.com/interviews/companies/de-shaw/experiences/software-engineer-october-11-2025-no-offer-positive-3da1bccd/) |
| 2025 | Technology developer intern | Online test, CodePair, technical rounds | Reported | [GeeksforGeeks](https://www.geeksforgeeks.org/interview-experiences/de-shaw-interview-experience-for-technology-developer-intern-2025/) |
| 2025 | SDE intern | Design a data structure with O(1) add, delete, search and random | Reported | [GeeksforGeeks](https://www.geeksforgeeks.org/interview-experiences/de-shaw-interview-experience-sde-internship/) |

## Patterns

- **Mixed rounds**: algorithms, fundamentals and design in one hour.
- **Screening can be hard.**
- **Systems-level design** (shells, singletons) appears in India SDE loops.

## What to do differently

- Practise explaining code at the OS level: what happens in memory and in the kernel.

--- revise
? Two design questions from a 2025 D. E. Shaw India SDE loop? :: A singleton class and a zsh shell using system calls.
? An internship design question at D. E. Shaw? :: O(1) add, delete, search and get-random.
? What tool is used for live coding screens? :: HackerRank CodePair.
? How do candidates describe the screening round? :: Often very tough.

--- notes
## Reports
India SDE 2025: singleton; zsh shell via syscalls; OOP.
NY SWE Oct 2025: no offer.
Intern 2025: OA, CodePair, technical rounds.
Intern: O(1) randomized set.
## Patterns
Mixed rounds; tough screens; systems-level LLD.
## Do
Explain code at OS level.
Thread-safe singleton (double-checked locking / holder idiom).
fork/exec/pipe/dup2 basics.
Randomized set (array + map).
## Remember
CodePair = HackerRank's live shared editor for coding screens.
Rounds mix algorithms, fundamentals and design in one hour.
Screening is often very tough.

--- doubts
Q: Are D. E. Shaw internships different from full-time loops?
A: Fewer rounds and more DSA, but the same fundamentals focus.

Q: How do I write a thread-safe singleton?
A: In Java, the holder idiom (a static nested class) or an enum; in C++11, a function-local static. Explain why naive lazy init races.

--- exercises
[say] Explain why a naive lazy singleton isn't thread-safe.
A: Two threads can both see the instance as null and both create one. Fix with a lock around creation (double-checked with a volatile field), or let the language guarantee one-time initialisation (Java holder class, C++11 local static).

--- pitfalls
- Unprepared for OS-level questions
- Racing singleton implementations

--- quiz
Q: Which design question appeared in a 2025 D. E. Shaw India SDE report?
- *A zsh-like shell using system calls
- A ride-hailing app
- A video platform
- An ad server
W: Systems-level design.

Q: The O(1) random-set data structure uses…
- A linked list only
- *An array plus a hash map from value to index
- A heap
- A trie
W: Swap with the last element to delete in O(1).

--- sources
- article :: D. E. Shaw India SDE interview reviews :: Glassdoor :: https://www.glassdoor.com/Interview/D-E-Shaw-India-Interview-Questions-E351722.htm?filter.jobTitleExact=Software+Development+Engineer+%28SDE%29#InterviewReview_96643839
- article :: D. E. Shaw SWE interview, New York :: Jointaro :: https://www.jointaro.com/interviews/companies/de-shaw/experiences/software-engineer-october-11-2025-no-offer-positive-3da1bccd/
- article :: D. E. Shaw technology developer intern 2025 :: GeeksforGeeks :: https://www.geeksforgeeks.org/interview-experiences/de-shaw-interview-experience-for-technology-developer-intern-2025/
