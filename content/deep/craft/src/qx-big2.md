=== apple-questions
blurb: What Apple asks: team-specific coding, component-level design at ICT3, full distributed design at ICT4 with an on-device and privacy-first flavour (Universal Clipboard, Keychain sync, AirDrop-style transfer), and the LeetCode company-tag list. Evidence is thinner than for other big companies; the page says where.
signals: You have an Apple loop | You're between ICT3 and ICT4 | You were told the design round is "Apple-flavoured" | You want Apple-tagged problems
prereq: apple-rounds

--- lesson
:::words
- **ICT3 / ICT4**: Apple's mid and senior engineering levels.
- **On-device**: work done on the phone or laptop itself instead of a server, for speed and privacy.
- **End-to-end encryption**: only the user's devices can read the data; Apple's servers can't.
- **Team-specific loop**: each Apple team runs its own interviews, so questions vary more than elsewhere.
:::

## The problem in plain words

Apple has no single interview script: each team hires for itself. Still, two things repeat across reports and prep sites. Design questions lean towards **devices and privacy** (sync between a user's devices, encryption, working offline), and the **depth on your own past work** matters a lot. Candidate reports are fewer than for Google or Amazon, so most design prompts below come from prep sites and are labelled that way.

:::eli5
Interviewing with a family of restaurants where each kitchen sets its own test: you can't learn one menu, but they all care about the same thing, fresh ingredients (for Apple: privacy and the device experience).
:::

## What gets asked

| Round | Reported questions | Practise here |
|---|---|---|
| Coding | Team-dependent; LeetCode-style mediums plus questions on your language and platform | Coding tab below |
| Design at ICT3 | Component or low-level design rather than a whole distributed system | [LLD chapter](/learn/lld-framework) |
| Design at ICT4 | Universal Clipboard across iPhone, iPad and Mac; globally consistent Keychain sync; AirDrop-style transfer | [Cross-device sync](/design/d-device-sync) |
| Your past work | Deep questions on systems you built, debugging stories | [Your projects](/learn/behavioral) |

## How to use the bank

1. Do the coding tab's last-6-months list, then your team's language and platform basics (Swift, Objective-C, C++ or Java as the posting says).
2. Practise one sync design end to end with conflict handling and encryption.
3. Prepare two project deep dives where you can answer "why" five times.

--- revise
? Why do Apple interviews vary so much? :: Each team runs its own loop.
? What flavour do Apple design questions have? :: On-device and privacy-first: sync, encryption, offline.
? ICT3 vs ICT4 design at Apple? :: ICT3: component / low-level design; ICT4: a full distributed design.
? An Apple-style ICT4 design prompt? :: Universal Clipboard or Keychain sync across a user's devices.

--- notes
## Shape
Team-run loops; questions vary by team.
## Coding
LeetCode-style mediums + language/platform depth.
## Design
ICT3: component / LLD.
ICT4: full distributed design.
Prompts (prep sites): Universal Clipboard, Keychain sync, AirDrop-style transfer.
Flavour: on-device, privacy, end-to-end encryption, offline.
## Past work
Project deep dives; debugging stories.
## Evidence
Fewer candidate reports than Google/Amazon; design prompts mostly prep-site.
## Do
Sync design with conflicts + encryption; two deep project stories.
## Remember
ICT3 / ICT4 = Apple's mid / senior levels.
On-device = work done on the phone or laptop, for speed and privacy.
End-to-end encryption: only the user's devices can read the data, not Apple's servers.
Know your team's language and platform basics (Swift, Objective-C, C++ or Java, per the posting).

--- doubts
Q: Should I learn iOS internals for an Apple backend role?
A: No, prepare for the posting's stack. But understanding why Apple prefers on-device work and end-to-end encryption helps in any design round there.

Q: Are these the exact questions?
A: No. Apple design prompts here mostly come from prep sites. Use them to practise the flavour (devices, privacy, sync), not as a list to memorise.

--- exercises
[design] In 10 minutes, outline Universal Clipboard: copy on the iPhone, paste on the Mac.
A: Devices signed into the same account discover each other nearby (Bluetooth for presence, peer-to-peer Wi-Fi for data); the copying device advertises "clipboard available" with a short expiry; the pasting device fetches the content directly, encrypted with keys only the user's devices share. No server stores the content; large items stream on demand; it expires after a short time.

--- pitfalls
- Treating Apple like a single standard loop
- Server-only designs that ignore privacy and devices
- Shallow answers about your own projects

--- quiz
Q: Which design concern is most "Apple-flavoured"?
- Ad targeting
- *On-device processing and end-to-end encryption
- Batch ETL
- Search ranking
W: Privacy and the device experience recur in Apple prompts.

Q: At Apple ICT3, the design round is usually…
- *Component or low-level design
- A global distributed system
- Product sense
- None
W: Full distributed design joins at ICT4.

--- sources
- article :: Apple ICT4 senior engineer interview questions :: onsites.fyi :: https://www.onsites.fyi/blog/article/apple-ict4-software-engineer-interview-questions
- article :: Apple ICT3 interview questions :: onsites.fyi :: https://www.onsites.fyi/blog/article/apple-ict3-software-engineer-interview-questions
- article :: Apple senior software engineer interview: how the bar shifts at ICT4 :: SpaceComplexity :: https://spacecomplexity.ai/blog/apple-senior-software-engineer-interview

=== apple-experiences
blurb: Recent Apple interview experiences (2025–26) and what they show: team-run loops, heavy debugging and design for ICT3, a full distributed design at ICT4, HireVue and Webex screens, and how thin the public record is.
signals: You want to know what recent Apple loops look like | You have a HireVue or Webex screen | You're preparing for an ICT3 or ICT4 loop
prereq: apple-questions

--- lesson
:::words
- **HireVue**: a recorded video interview where you answer questions on camera with no live interviewer.
- **Webex**: the video-call tool Apple uses for live interviews.
:::

## The problem in plain words

Apple candidates share less publicly than Google or Amazon candidates, so the record is thin. What exists agrees with the questions page: team-run loops, debugging and design weight, and senior loops adding a full distributed design.

:::eli5
A club whose members rarely talk about the tryout: you prepare from the few stories you can find, and from what the club says it values.
:::

## Recent experiences

| When | Level, place | What happened | Outcome | Source |
|---|---|---|---|---|
| Feb 2025 | ICT3, Cupertino | Heavy system design and debugging; one behavioural and two technical interviews (the listing's metadata is inconsistent) | Reported | [Jointaro](https://www.jointaro.com/interviews/companies/apple/work-experiences/software-engineer-ict3-cupertino-ca-february-9-2025-2-48e3e95d/) |
| 2025–26 | ICT2–ICT4 | Online assessment, HireVue and Webex rounds described across levels | Prep-site summary | [Intervue](https://www.intervue.io/blog/apple-interview-experience) |
| 2025–26 | ICT4 | About five rounds; full distributed design joins coding | Prep-site summary | [onsites.fyi](https://www.onsites.fyi/blog/article/apple-ict4-software-engineer-interview-questions) |

## Patterns

- **Team-run loops**: questions and round counts vary by team.
- **Debugging and design** carry weight even at ICT3.
- **Senior loops** add a full distributed design and deeper project questions.
- **The public record is thin**: weight what your recruiter says over any list.

## What to do differently

- Ask the recruiter: which team, how many rounds, any recorded (HireVue) screen, and the design level expected.
- Practise debugging unfamiliar code out loud.
- Prepare to talk about your projects for 20 minutes without notes.

--- revise
? Why is Apple's interview record thin? :: Candidates share less, and loops are team-run.
? What carried weight in a 2025 ICT3 report? :: System design and debugging.
? How many rounds at ICT4, per prep sites? :: About five, including a full distributed design.
? What is HireVue? :: A recorded video interview without a live interviewer.

--- notes
## Reports
ICT3 Feb 2025: heavy SD + debugging; 1 behavioural + 2 technical.
ICT2–ICT4: OA, HireVue, Webex.
ICT4: ~5 rounds, full distributed design.
## Patterns
Team-run; debugging weight; senior adds distributed design.
## Do
Ask recruiter: team, rounds, HireVue?, design level.
Debug unfamiliar code out loud.
Project talk 20 min without notes.
## Caution
Thin record; recruiter beats lists.
## Remember
HireVue = a recorded video interview with no live interviewer.
Thin public record: candidates share less and loops are team-run.
ICT3 (Feb 2025): system design and debugging carried the weight.
Senior loops add a full distributed design and deeper project questions.

--- doubts
Q: How do I prepare for a recorded HireVue screen?
A: Practise answering to your webcam with a timer; keep answers to 1–2 minutes with one concrete example each; check light and sound beforehand.

Q: Will Apple ask me about Apple products?
A: Often about why the team's product matters to you. Know the product you'd work on.

--- exercises
[say] Practise a one-minute HireVue answer to "Why this team?"
A: Name the team's product and one specific thing you admire about it, one problem in it you'd like to work on, and one piece of your experience that helps. Stop at one minute.

--- pitfalls
- Assuming another company's loop shape
- No debugging practice
- Not knowing the team's product

--- quiz
Q: What should you weight most when preparing for Apple?
- A generic question list
- *What your recruiter says about your team's loop
- Google's process
- Only LeetCode hards
W: Apple loops are team-run.

Q: A 2025 Apple ICT3 report stressed…
- Only coding puzzles
- *System design and debugging
- Product sense
- SQL
W: Debugging and design carry weight.

--- sources
- article :: Apple ICT3 interview, Cupertino :: Jointaro :: https://www.jointaro.com/interviews/companies/apple/work-experiences/software-engineer-ict3-cupertino-ca-february-9-2025-2-48e3e95d/
- article :: Apple interview experience 2026 (OA, HireVue, Webex) :: Intervue :: https://www.intervue.io/blog/apple-interview-experience
- article :: Apple ICT4 interview questions :: onsites.fyi :: https://www.onsites.fyi/blog/article/apple-ict4-software-engineer-interview-questions

=== netflix-questions
blurb: What Netflix asks senior engineers: system design as the heaviest round (URL shortener reported; playback licensing, release-day traffic spikes, A/B experimentation, push fan-out on prep lists), reverse system design of your own work, a circuit-breaker library, light coding, and ML recommendations for ML roles.
signals: You have a Netflix loop | You were told system design weighs most | You need to prepare a reverse system design | You're an ML engineer applying to Netflix
prereq: netflix-culture

--- lesson
:::words
- **Reverse system design**: instead of a prompt, you walk the interviewer through a large system *you* built, and they probe your decisions.
- **Playback licensing**: the service that checks a user may play a title and hands out the decryption key (DRM).
- **A/B test**: showing two versions to random groups of users and measuring which does better.
- **Fan-out**: sending one event (a new show) to many users.
:::

## The problem in plain words

At Netflix, system design weighs the most, the culture round can sink you on its own, and coding weighs least (per interviewing.io's guide). Netflix hires mostly senior engineers, so design questions sound like real Netflix problems: video playback, release-day spikes, experiments and notifications.

:::eli5
A senior chef's tryout where they mostly ask how you'd run the kitchen on a festival night, and only briefly check your knife skills.
:::

## What gets asked

| Round | Reported questions | Practise here |
|---|---|---|
| System design | URL shortener (candidate report); playback licensing at 99.99% availability; traffic spikes on popular releases; real-time A/B experimentation; push notification fan-out | [URL shortener](/design/d-url-shortener), [playback licensing](/design/d-drm-license), [video streaming](/design/d-youtube), [A/B platform](/design/d-ab-testing), [notifications](/design/d-notification) |
| Reverse design / project deep dive | Walk through a large system you built; one senior full-stack round was a PM-style talk about a real team problem | [Real-time dashboard](/design/d-realtime-dashboard) |
| Library design | A circuit breaker library | [Resilient client](/design/d-lld-resilient-client) |
| ML | Movie recommendations | [Video recommendations](/design/d-ml-video-recs) |
| Coding | Light; few recent tags | Coding tab below |

## How to use the bank

1. Prepare your own reverse system design: one diagram, the three hardest decisions, what broke, what you'd change.
2. Do playback licensing and A/B experimentation as full design mocks.
3. Read the culture memo again; design answers should show judgement and candour too.

--- revise
? Which Netflix round weighs most, per interviewing.io? :: System design.
? What is a reverse system design? :: You walk through a system you built and defend your decisions.
? Three Netflix-flavoured design prompts? :: Playback licensing, release-day traffic spikes, A/B experimentation.
? A library question reported at Netflix? :: A circuit breaker library.

--- notes
## Weighting (interviewing.io via guides)
Design heaviest; culture second (can sink alone); coding least.
## Design prompts
URL shortener (candidate); playback licensing 99.99%.
Release-day spikes; A/B experimentation; push fan-out; catalogue metadata.
## Other
Reverse system design of your work.
PM-style real-problem talk (senior full-stack).
Circuit breaker library.
## ML
Movie recommendations.
## Do
Prepare own reverse design: diagram, 3 decisions, failures, changes.
## Remember
Reverse system design: you walk them through a system you built and defend each decision.
Playback licensing = checks a user may play a title and hands out the decryption key (DRM).
Fan-out = one event (a new show) sent to many users.
Re-read the culture memo: design answers should show judgement and candour too.

--- doubts
Q: How long should my reverse system design be?
A: Aim for a 10-minute walkthrough, then let them probe. Keep one diagram and know the numbers (traffic, data size, latency).

Q: Is coding really light?
A: Lighter, not absent. Expect practical problems; don't skip practice.

--- exercises
[plan] Outline your reverse system design.
A: 1) The problem and users in two sentences. 2) A diagram with 5–8 boxes. 3) Numbers: requests per second, data size, latency target. 4) Three decisions with the alternatives you rejected. 5) One incident and what you changed. 6) What you'd redo today.

--- pitfalls
- No prepared reverse system design
- Generic designs with no Netflix-scale numbers
- Treating culture as separate from design

--- quiz
Q: Which round weighs most in Netflix's decision, per interviewing.io's guide?
- Coding
- *System design
- Recruiter screen
- Take-home
W: Culture is second and can sink you on its own.

Q: In a reverse system design you…
- Design a random system
- *Walk through a system you built and defend your choices
- Review the interviewer's code
- Draw a UML diagram
W: Netflix values judgement shown on real work.

--- sources
- article :: Netflix interview questions 2025: coding and design :: GetSDEReady :: https://getsdeready.com/netflix-interview-questions-2025-coding-design/
- article :: Netflix senior software engineer interview questions :: Glassdoor :: https://www.glassdoor.com/Interview/Netflix-Senior-Software-Engineer-Interview-Questions-EI_IE11891.0,7_KO8,32.htm
- article :: Netflix senior full-stack interview experience :: Aced :: https://www.aced.io/experiences/netflix-senior-software-engineer-interview-de66d8

=== netflix-experiences
blurb: Recent Netflix interview experiences (2025–26): a URL shortener in a senior loop, a full-stack round that felt like a conversation with a product manager, reverse system design, and the culture round's weight.
signals: You want to know what recent Netflix loops look like | You're a senior or full-stack candidate | You're worried the loop feels unstructured
prereq: netflix-questions

--- lesson
:::words
- **Hiring manager round**: a conversation with the manager you'd report to, often about how you work.
:::

## The problem in plain words

Netflix loops feel conversational. Candidates describe rounds that look less like exams and more like discussions with colleagues about real problems, which makes structure and judgement in how you talk the thing being tested.

:::eli5
A job tryout that feels like a chat over coffee; the people chatting are still writing notes.
:::

## Recent experiences

| When | Level | What happened | Outcome | Source |
|---|---|---|---|---|
| 2025 | Senior SWE | A standard URL shortener design that "caught me off guard"; scalability and consistency focus | Reported | [Glassdoor](https://www.glassdoor.com/Interview/Netflix-Senior-Software-Engineer-Interview-Questions-EI_IE11891.0,7_KO8,32.htm) |
| 2026 | Senior full-stack | No architecture drawing at all; felt like a product-manager conversation about a real unsolved team problem | Reported | [Aced](https://www.aced.io/experiences/netflix-senior-software-engineer-interview-de66d8) |
| 2025–26 | Senior | Reverse system design of past work; culture memo questions | Guide summary | [Skillora](https://skillora.ai/blog/netflix-senior-software-engineer-interview) |

## Patterns

- **Design dominates**, and can be a classic question or a real team problem.
- **Conversations, not exams**: structure your thinking out loud even when nobody asks.
- **Culture questions run through every round.**

## What to do differently

- In open conversations, propose a structure ("users, constraints, options, my pick, risks").
- Prepare culture stories for candour and judgement.

--- revise
? A classic design question reported in a 2025 Netflix senior loop? :: URL shortener.
? What did a 2026 senior full-stack candidate's design round feel like? :: A product-manager conversation about a real team problem.
? How should you handle an open conversational round? :: Bring your own structure: users, constraints, options, choice, risks.
? Where do Netflix culture questions appear? :: Throughout the loop, not just one round.

--- notes
## Reports
2025 senior: URL shortener (scalability, consistency).
2026 senior full-stack: PM-style real-problem talk, no drawing.
Reverse system design of past work.
## Patterns
Design dominates; conversational; culture everywhere.
## Do
Bring a structure: users → constraints → options → pick → risks.
Stories for candour, judgement.
Know your numbers.
Ask what problem the team is facing.
Show independent decisions.
## Remember
2025 senior: classic URL shortener, focus on scalability and consistency.
2026 senior full-stack: no drawing; a product-manager-style talk about a real team problem.
Culture questions run through every round, not one.

--- doubts
Q: What if the interviewer gives no structure at all?
A: Offer one. Saying "here's how I'd break this down" and following it shows exactly the judgement they look for.

Q: Is a classic question like a URL shortener a sign they don't care?
A: No. They test depth on a familiar problem: consistency, scale and trade-offs.

--- exercises
[say] Open a conversational design round with no prompt beyond "our team struggles with X".
A: "Can I ask a few questions about who hits this problem and how often? Then I'll list two or three options, say which I'd try first and why, and what could go wrong."

--- pitfalls
- Waiting for structure that never comes
- Treating a classic question lightly
- Forgetting culture in technical rounds

--- quiz
Q: A Netflix round feels like a casual conversation. What's being assessed?
- Nothing yet
- *Your judgement and structure in thinking through a real problem
- Only culture
- Typing speed
W: Conversation is the format, not a break.

Q: Which classic was reported in a 2025 Netflix senior design round?
- *URL shortener
- Parking lot
- Tic-tac-toe
- Calculator
W: Depth on familiar problems is tested.

--- sources
- article :: Netflix senior software engineer interview questions :: Glassdoor :: https://www.glassdoor.com/Interview/Netflix-Senior-Software-Engineer-Interview-Questions-EI_IE11891.0,7_KO8,32.htm
- article :: Netflix senior full-stack interview experience :: Aced :: https://www.aced.io/experiences/netflix-senior-software-engineer-interview-de66d8
- article :: Netflix senior software engineer interview :: Skillora :: https://skillora.ai/blog/netflix-senior-software-engineer-interview

=== uber-questions
blurb: What Uber asks in India SDE-2 loops: the machine-coding round candidates call the hardest (Linux file system commands, concurrency tasks), HLD questions (Messenger, Splitwise, order processing with top-k, partition rebalancing), and ML engineer design (driver ETA updates, Uber Eats recommendations, surge pricing, fraud).
signals: You have an Uber loop | You fear the machine-coding round | You're an Uber ML engineer candidate | You want Uber-tagged problems
prereq: uber-rounds

--- lesson
:::words
- **Machine coding**: a 60–120 minute round where you build a small working program (classes, logic, a demo) in your own editor.
- **Partition rebalancing**: moving data between servers when you add or remove servers, without downtime.
- **Surge pricing**: raising prices where demand outstrips drivers, to balance the two.
:::

## The problem in plain words

Uber India loops have about 5–6 rounds: screening, DSA, machine coding, HLD, and a hiring-manager or bar-raiser round. Candidates call machine coding the trickiest: it expects working, clean, extensible code, often with concurrency.

:::eli5
In a cooking exam, most rounds ask you to describe a recipe; one round makes you actually cook it in an hour, and that's where people burn things.
:::

## What gets asked

| Round | Reported questions | Practise here |
|---|---|---|
| Machine coding | Linux file system commands (mkdir, cd, ls, pwd); a concurrency-based task | [In-memory file system](/design/d-lld-file-system), [task scheduler and thread pool](/design/d-lld-task-scheduler-lld), [ride matching](/design/d-lld-ride-matching) |
| HLD | Facebook Messenger; Splitwise; order processing with top-k items; partition rebalancing | [Chat](/design/d-chat), [Splitwise at scale](/design/d-splitwise-hld), [order management](/design/d-order-management) |
| ML engineer | Real-time ETA updates for every driver in a grid; Uber Eats restaurant recommendations; surge pricing; fake-driver fraud | [ETA](/design/d-ml-eta), [event / restaurant recs](/design/d-ml-event-recs), [surge pricing](/design/d-ml-surge-pricing), [fraud](/design/d-ml-fraud) |
| Coding | Grid shortest path and other mediums | Coding tab below |

## How to use the bank

1. Do two machine-coding questions at full length (90 minutes), with a demo and a test.
2. Practise one concurrency exercise: a thread-safe component with a worker pool.
3. For HLD, prepare a rebalancing story (consistent hashing, moving shards safely).

--- revise
? Which Uber round do candidates call the hardest? :: Machine coding.
? A 2025 Uber machine-coding question? :: Linux file system commands: mkdir, cd, ls, pwd.
? Three Uber HLD questions reported? :: Messenger, Splitwise, order processing with top-k items.
? Two Uber ML design prompts reported? :: Real-time driver ETA updates in a grid; Uber Eats restaurant recommendations.

--- notes
## Loop
5–6 rounds: screen, DSA, machine coding, HLD, HM/bar raiser.
## Machine coding
Linux FS commands (Nov 2025); concurrency task.
Working, clean, extensible code; concurrency + OOP.
## HLD
Messenger; Splitwise (Nov 2025); order processing + top-k.
Partition rebalancing; adapt to changes on the go.
## ML
Driver ETA updates in a grid; Uber Eats recs (Oct 2025).
Prep lists: surge pricing, fake driver fraud.
## Coding
Grid shortest path; mediums.
## Remember
Machine coding: 60–120 min to build a small working program (classes, logic, demo) in your own editor; called the hardest round.
Partition rebalancing: moving data between servers as you add or remove them, without downtime.
Surge pricing: raise prices where demand outstrips drivers, to balance the two.
Practise two machine-coding questions at full 90-minute length, with a demo and a test.

--- doubts
Q: How finished must machine-coding code be?
A: Runnable for the main flows, with clean classes and at least a simple demo or test. Unhandled edge cases hurt less than a design that can't be extended.

Q: Will Uber ask concurrency in machine coding?
A: Reported more than once. Prepare thread-safe collections, locks and a simple worker pool in your language.

--- exercises
[plan] Run a 90-minute machine-coding mock.
A: 10 min requirements and class list; 50 min core code; 15 min a demo main() with two scenarios; 15 min an extension the "interviewer" adds (e.g. a new command or concurrency).

--- pitfalls
- Under-preparing machine coding
- Code that runs but can't be extended
- No concurrency practice

--- quiz
Q: Uber candidates most often call which round the trickiest?
- Recruiter
- *Machine coding
- Behavioural
- HR
W: Working, extensible code under time pressure.

Q: Which ML design was reported in an Uber MLE loop?
- Spam filtering
- *Real-time ETA updates for every driver in a grid
- Image captioning
- Speech recognition
W: Uber ML designs come from its marketplace.

--- sources
- article :: Uber SDE2 interview experience, Nov 2025 :: LeetCode Discuss :: https://leetcode.com/discuss/post/7672800/interview-experience-sde2-uber-nov-2025-v0b3r/
- article :: Uber SDE-2 (L4) interview experience :: Roundz :: https://roundz.substack.com/p/interview-experience-65-uber-sde2-l4
- article :: Uber ML engineering onsite with system design :: 1point3acres :: https://www.1point3acres.com/interview/thread/1102704
- article :: Uber ML engineer interview questions guide 2026 :: PracHub :: https://prachub.com/interview-guide/uber-machine-learning-engineer-interview-questions-guide-2026

=== uber-experiences
blurb: Recent Uber interview experiences (2025–26): India SDE-2 loops of five or six rounds, Linux file system machine coding, Splitwise HLD, a candidate who ran out of time before design, and ML engineer loops with marketplace designs.
signals: You want to know what recent Uber loops look like | You have an SDE-2 loop in Bengaluru or Hyderabad | You're an ML engineer candidate
prereq: uber-questions

--- lesson
:::words
- **Bar raiser**: like Amazon's, an interviewer focused on keeping the hiring bar high.
:::

## The problem in plain words

Uber's recent India reports describe long loops with one hard practical round (machine coding) and an HLD round where the interviewer changes requirements mid-way to see how you adapt.

:::eli5
A driving test where the examiner suddenly says "the road ahead is closed": they want to see you reroute calmly, not a perfect plan.
:::

## Recent experiences

| When | Level, place | What happened | Outcome | Source |
|---|---|---|---|---|
| Nov 2025 | SDE-2 | Machine coding: Linux file system commands; HLD: Splitwise | Reported | [LeetCode](https://leetcode.com/discuss/post/7672800/interview-experience-sde2-uber-nov-2025-v0b3r/) |
| 2025 | SDE-2 (L4) | Concurrency-based machine coding called the trickiest round; Messenger design | Reported | [Roundz](https://roundz.substack.com/p/interview-experience-65-uber-sde2-l4) |
| 2025 | SDE-2 | Order processing with top-k items; partition rebalancing discussion; time ran out before the design portion in one loop | Reported | [Roundz](https://roundz.substack.com/p/interview-experience-169-uber-sde2) |
| 2025 | SDE-2 (L4) | Five rounds including machine coding and HLD | Reported | [interviewexperiences.in](https://interviewexperiences.in/experience/uber/uber-l4sde-2-interview-experience) |
| Oct 2025 | MLE | Uber Eats restaurant recommendations; grid shortest path coding | Reported | [Glassdoor](https://www.glassdoor.com/Interview/Uber-Interview-E575263-RVW100743825.htm) |
| 2025 | MLE | Real-time remaining-ETA updates for drivers in a grid, then an unseen coding problem | Reported | [1point3acres](https://www.1point3acres.com/interview/thread/1102704) |

## Patterns

- **Machine coding is the swing round**, and concurrency appears in it.
- **HLD interviewers change requirements mid-way**; flexibility is scored.
- **Time management**: at least one candidate never reached the design part.

## What to do differently

- Timebox: say your plan for the round at the start and check the clock at the halfway mark.
- In HLD, when requirements change, restate the change and what it breaks before redesigning.

--- revise
? Uber machine-coding question from Nov 2025? :: Linux file system commands.
? Uber HLD question from Nov 2025? :: Splitwise.
? What do Uber HLD interviewers often do mid-round? :: Change requirements to test adaptability.
? An Uber ML design reported in Oct 2025? :: Uber Eats restaurant recommendations.

--- notes
## Reports
Nov 2025 SDE-2: MC Linux FS cmds; HLD Splitwise.
SDE-2: concurrency MC hardest; Messenger.
SDE-2: order processing + top-k; partition rebalancing; ran out of time.
MLE Oct 2025: Uber Eats recs; grid shortest path.
MLE: real-time driver ETA in a grid.
## Patterns
MC swing round; requirement changes; time management.
## Do
State a round plan; check clock at half.
Restate a requirement change before redesigning.
## Remember
Machine coding is the swing round, and concurrency appears in it.
HLD interviewers change requirements mid-way: flexibility is scored.
One candidate never reached the design part: time management matters.
MLE loops pair an ML design with an unseen coding problem.

--- doubts
Q: How many rounds should I expect?
A: Five or six in recent India reports: screening, DSA, machine coding, HLD, and a hiring-manager or bar-raiser round.

Q: What if I run out of time in HLD?
A: Say what you'd do next in one minute: the remaining components and the main risk. A clear plan for the rest scores better than silence.

--- exercises
[say] The interviewer changes a requirement mid-design: "Now expenses can be in different currencies."
A: "OK, so balances now need a currency per amount, and settling needs a conversion rate at a point in time. That affects the ledger table and the simplify-debts step. I'll store amounts with currency, convert at settlement using a rates service, and keep the original values for audit."

--- pitfalls
- Running out of time before design
- Freezing when requirements change
- Ignoring concurrency in machine coding

--- quiz
Q: In recent Uber HLD rounds, interviewers often…
- Stay silent
- *Change requirements mid-round to test adaptability
- Ask only behavioural questions
- Let you pick any problem
W: Flexibility is assessed.

Q: Uber SDE-2 loops in India usually have…
- 2 rounds
- *5–6 rounds including machine coding and HLD
- Only a take-home
- 10 rounds
W: Screening, DSA, machine coding, HLD, HM/bar raiser.

--- sources
- article :: Uber SDE2 interview experience, Nov 2025 :: LeetCode Discuss :: https://leetcode.com/discuss/post/7672800/interview-experience-sde2-uber-nov-2025-v0b3r/
- article :: Uber SDE-2 interview experience :: Roundz :: https://roundz.substack.com/p/interview-experience-169-uber-sde2
- article :: Uber MLE interview review :: Glassdoor :: https://www.glassdoor.com/Interview/Uber-Interview-E575263-RVW100743825.htm

=== adobe-questions
blurb: What Adobe asks MTS-2 and computer scientist candidates: LLD rounds (notification service, Acrobat desktop file system, configuration management, Linux file commands in Java), autocomplete with top-k, a frontend dashboard design, questions about your own project's design, and the LeetCode company-tag list.
signals: You have an Adobe loop | You're an MTS-2 candidate | You have two LLD rounds | You're a frontend engineer at Adobe
prereq: adobe-guide

--- lesson
:::words
- **MTS-2**: Adobe's Member of Technical Staff 2, a mid-level engineer; Computer Scientist 1 is the next level up.
- **Directorial round**: a late round with a senior manager or director.
- **List virtualisation**: rendering only the rows visible on screen so a list of 100,000 items stays fast.
:::

## The problem in plain words

Adobe's MTS-2 loops are design-heavy for a mid level: candidates report one or two LLD rounds, design questions about their current project, and product-flavoured prompts (the Acrobat file system). A dedicated HLD round is more common from Computer Scientist 1 upwards.

:::eli5
An art school entrance test that, besides drawing, asks you to explain how you built your last sculpture and to plan a small one on the spot.
:::

## What gets asked

| Round | Reported questions | Practise here |
|---|---|---|
| LLD | Notification service; Acrobat desktop file system; configuration management service with patterns; Linux file commands in Java | [Notification service](/design/d-lld-notification), [file system](/design/d-lld-file-system), [configuration service](/design/d-config-service) |
| Design with search | Autocomplete with top-k predictions | [Typeahead](/design/d-typeahead) |
| Frontend design | A content-management dashboard with real-time updates and access control (polling vs WebSockets, caching, list virtualisation) | [Real-time dashboard](/design/d-realtime-dashboard) |
| Project and hiring-manager | The design of your current project; "design a water bottle" (an open object-modelling warm-up) | [Your projects](/learn/behavioral) |
| Coding | Implement a Set class; mediums | Coding tab below |

## How to use the bank

1. Prepare two LLD questions at code depth with patterns named.
2. Draw your current project's design and be ready for "why this, not that?" on each box.
3. Frontend candidates: practise one real-time dashboard design.

--- revise
? Four Adobe LLD questions reported in 2025? :: Notification service, Acrobat file system, configuration management service, Linux file commands.
? What did a 2025 Adobe frontend design round cover? :: A CMS dashboard with real-time updates and access control: polling vs WebSockets, caching, list virtualisation.
? From which level does Adobe usually run a dedicated design round? :: Computer Scientist 1; MTS-2 gets lighter design (but reports show LLD rounds).
? An open warm-up asked in an Adobe hiring-manager round? :: Design a water bottle.

--- notes
## LLD
Notification service (May 2025).
Acrobat desktop file system (Jun 2025, directorial).
Config management service + patterns (Nov 2025).
Linux file commands in Java.
## Design
Autocomplete top-k.
FE: CMS dashboard, real-time, access control.
Polling vs WebSockets; caching; list virtualisation.
## Other
Current project's design; "design a water bottle".
Coding: implement a Set class.
## Do
2 LLD at code depth; draw own project; FE dashboard.
## Remember
MTS-2 = mid level; Computer Scientist 1 is the next level up.
List virtualisation: render only visible rows so a 100,000-item list stays fast.

--- doubts
Q: How do I answer "design a water bottle"?
A: Treat it as object modelling and requirements: who uses it, constraints (material, capacity, insulation), parts and their responsibilities, and trade-offs. Ask questions before designing; that's what's tested.

Q: Will I get HLD at MTS-2?
A: Some candidates did (autocomplete). Prepare LLD first, then one or two HLD classics.

--- exercises
[design] Sketch the classes for a configuration management service.
A: `Config` (key, value, version, scope), `ConfigStore` interface (get, set, history), `ScopeResolver` (user > team > global precedence), `ChangeListener` (observer) notified on updates, `Validator` per key type (strategy), and an audit log. Clients cache with a version check.

--- pitfalls
- Unprepared to explain your own project's design
- LLD without named patterns
- Skipping requirements on open questions

--- quiz
Q: Which LLD question was asked in an Adobe directorial round in 2025?
- Tic-tac-toe
- *The Acrobat desktop file system
- An elevator
- A calculator
W: Product-flavoured LLD.

Q: For a real-time dashboard, which pair of options did an Adobe frontend round compare?
- SQL vs NoSQL
- *Polling vs WebSockets
- REST vs SOAP
- Java vs Kotlin
W: Plus caching and list virtualisation.

--- sources
- article :: Adobe MTS-2 interview experience, May 2025 drive :: LeetCode Discuss :: https://leetcode.com/discuss/interview-experience/6789642/
- article :: Adobe MTS-2 interview experience (frontend) :: LeetCode Discuss :: https://leetcode.com/discuss/post/6938276/adobe-mts-2-interview-experience-fe-by-a-5h33/
- article :: Adobe MTS-2 interview experience :: interviewexperiences.in :: https://interviewexperiences.in/experience/adobe/adobe-interview-experience-mts-2

=== adobe-experiences
blurb: Recent Adobe interview experiences (2025–26): a May 2025 hiring drive with LLD and a water-bottle question, a June 2025 directorial file-system design, a November 2025 rejection after two LLD rounds, and a frontend loop.
signals: You want to know what recent Adobe loops look like | You're in an Adobe hiring drive | You're a frontend candidate
prereq: adobe-questions

--- lesson
:::words
- **Hiring drive**: a day when a company interviews many candidates back to back, often with same-day results.
:::

## The problem in plain words

Recent Adobe reports show design showing up in almost every MTS-2 loop, mostly as LLD tied to real products or the candidate's own work. One candidate blamed a second LLD round for their rejection.

:::eli5
A theatre audition where, besides acting, they ask you to explain the set you built for your last play.
:::

## Recent experiences

| When | Level | What happened | Outcome | Source |
|---|---|---|---|---|
| May 2025 | MTS-2, hiring drive | LLD of a notification service after discussing the current project; hiring-manager round: design a water bottle | Reported | [LeetCode](https://leetcode.com/discuss/interview-experience/6789642/) |
| Jun 2025 | MTS-2 | Directorial round: design the Acrobat desktop file system | Reported | [LeetCode](https://leetcode.com/discuss/post/6805427/) |
| 2025 | MTS-2 frontend | CMS dashboard with real-time updates and access control | Reported | [LeetCode](https://leetcode.com/discuss/post/6938276/adobe-mts-2-interview-experience-fe-by-a-5h33/) |
| Nov 2025 | MTS-2 | Two LLD rounds: configuration management, autocomplete with top-k, Linux file commands in Java | Rejected | [interviewexperiences.in](https://interviewexperiences.in/experience/adobe/adobe-interview-experience-mts-2) |
| 2025 | MTS-2 | Design questions about choices in the current project; implement a Set class in C++ (unfinished) | Reported | [GeeksforGeeks](https://www.geeksforgeeks.org/interview-experiences/adobe-interview-experience-for-mts-2-2/) |

## Patterns

- **LLD in most loops**, often linked to the candidate's own project or Adobe products.
- **Senior rounds probe your project's design choices.**
- **Unfinished code hurts**: practise implementing small data structures fully.

## What to do differently

- Prepare a 5-minute walkthrough of your project's design with the reasons behind it.
- Practise implementing a container (Set, LRU) from scratch in your language.

--- revise
? What was asked in Adobe's May 2025 hiring-drive LLD round? :: A notification service, after discussing the current project.
? What did a June 2025 Adobe directorial round ask? :: Design the Acrobat desktop file system.
? What did a November 2025 rejected candidate get? :: Two LLD rounds: config management, autocomplete top-k, Linux file commands.
? What coding task went unfinished in one Adobe report? :: Implementing a Set class in C++.

--- notes
## Reports
May 2025 drive: notification LLD; water bottle (HM).
Jun 2025: Acrobat desktop FS (directorial).
2025 FE: CMS dashboard real-time + access control.
Nov 2025 (rejected): config mgmt, autocomplete top-k, Linux FS in Java.
2025: own-project design choices; Set class in C++.
## Patterns
LLD everywhere; project design probed; finish code.
## Do
5-min project design walkthrough.
Implement a Set / LRU from scratch.
Name patterns in LLD.
Ask clarifying questions on open prompts.
## Remember
Hiring drive: many candidates interviewed back to back, often same-day results.
Unfinished code hurts (a Set class in C++ left unfinished): practise small containers fully.

--- doubts
Q: Are Adobe hiring drives easier?
A: Not easier, faster: several rounds in one day with quick decisions. Rest well and keep stories ready.

Q: Does Adobe ask DSA too?
A: Yes, usually mediums, but design weight is higher than at many companies for MTS-2.

--- exercises
[say] Explain one design choice in your current project the way an Adobe directorial interviewer would want.
A: "We chose a queue between upload and processing instead of a direct call, because processing takes up to a minute and spikes during month-end. It let us retry failures and scale workers separately. The cost was eventual consistency in the UI, which we handled with a status field the client polls."

--- pitfalls
- Not knowing why your project is built the way it is
- Running out of time on a simple implementation question
- Only preparing DSA

--- quiz
Q: In recent Adobe MTS-2 reports, design appears…
- Never
- *In most loops, often as LLD tied to products or your project
- Only for directors
- Only as HLD
W: Prepare LLD and your project's design.

Q: What should you practise after a candidate couldn't finish implementing a Set class?
- More system design
- *Implementing small containers fully in your language
- Behavioural stories
- SQL
W: Finishing simple code is scored.

--- sources
- article :: Adobe MTS-2 interview, May 2025 drive :: LeetCode Discuss :: https://leetcode.com/discuss/interview-experience/6789642/
- article :: Adobe MTS-2 interview, June 2025 :: LeetCode Discuss :: https://leetcode.com/discuss/post/6805427/
- article :: Adobe MTS-2 interview experience :: GeeksforGeeks :: https://www.geeksforgeeks.org/interview-experiences/adobe-interview-experience-for-mts-2-2/
