=== google-questions
blurb: What Google actually asks software and ML engineers, round by round: the coding patterns that dominate reports, the system design questions at L5 and above, the rare L4 design round, ML design prompts, and the full LeetCode company-tag list sorted by how recently each problem was reported.
signals: You have a Google interview booked | You want to know which problems Google asks most | You're an L5 candidate and need the design questions | You're preparing for a Google ML engineer loop
prereq: google-rounds

--- lesson
:::words
- **Company tag**: LeetCode lets users mark a problem as "asked at Google". The tags are crowd-sourced, so they show what candidates practised and reported, not an official list.
- **Frequency**: LeetCode's relative score (0–100) for how often a problem was tagged for a company.
- **Recency window**: when the tags were reported: last 30 days, 3 months, 6 months, or older.
- **Modified question**: a known problem with a twist (a different constraint or a follow-up), which is how Google usually asks.
- **Implementation-heavy design**: a round where you design *and code* a small component (an LRU cache, a rate limiter) rather than draw boxes.
:::

## The problem in plain words

Google rarely asks a LeetCode problem word for word. Candidates in 2025–26 keep saying the problem was "not on LeetCode", or was a familiar one with a twist. So a list of exact questions is less useful here than at other companies. What *is* stable is the **mix of patterns** and the **follow-ups**. Use the bank below to drill the patterns that keep coming up, then practise on problems you have *not* seen.

:::eli5
A driving test examiner in your town tends to use the same five streets and the same tricky roundabout, but never the same route twice. You don't memorise one route; you get good at those streets and that roundabout.
:::

## What gets asked, round by round

| Round | What reports show | Practise here |
|---|---|---|
| Phone screen and onsite coding (45 min each) | Graphs (BFS/DFS, components) most often; shortest paths and their variants; binary search on the answer; DP from recursion to memo; sliding windows; intervals; heaps as a follow-up | [Graph traversal](/learn/bfs), [Dijkstra](/learn/dijkstra), [binary search on the answer](/learn/bs-answer), [intervals](/learn/merge-intervals) |
| Unusual coding | HTTP route matching, template substitution with cycle detection, car rental assignment, islands in a binary tree | [Route matching](/problem/c-http-route-matching), [template substitution](/problem/c-template-substitution), [car rental](/problem/c-car-rental-assignment), [tree islands](/problem/c-count-tree-islands) |
| L4 "design" (rare) | An implementation-heavy round: design and code an LRU / LFU cache | [Thread-safe cache with eviction](/design/d-lld-lru-concurrent) |
| L5+ system design | Denylist / IP blocking, distributed cache, VM or server monitoring, trending hashtags, ticket booking; also URL shortener, rate limiter, crawler, Docs, notifications | [Denylist](/design/d-denylist), [distributed cache](/design/d-distributed-cache), [metrics](/design/d-metrics), [trending](/design/d-trending), [ticketing](/design/d-ticketing) |
| ML engineer design | Copyright detection on YouTube, an indoor navigation aid for blind people, a generative-AI system | [Video dedup](/design/d-ml-video-dedup), [indoor navigation](/design/d-ml-indoor-nav), [chat assistant](/design/d-gen-chat-assistant) |

The four hand-written problems above are not on LeetCode; each has its own page with clarifying questions, hints and approaches written for this portal.

## How to use the bank

1. **Coding first.** Open the coding tab, choose "Last 6 months", and do the problems that have a page here (they have hints, approaches and videos). Mix in some you haven't seen to practise the "new problem" feeling.
2. **Always do the follow-up.** Google rounds are won in the second half: "what if it's a stream?", "now return the top k", "now it doesn't fit in memory".
3. **Practise without a compiler.** Google's editor has syntax highlighting but no autocomplete or running code. An L5 candidate blamed exactly this for failing coding.
4. **L5 and up:** do two system design mocks a week from the HLD list, out loud, timed.

--- revise
### Coding
? Which pattern shows up most in Google coding reports? :: Graph traversal (BFS/DFS, connected components), then shortest paths.
? Does Google usually ask exact LeetCode problems? :: Rarely; modified or original problems with follow-ups.
? What decides many Google coding rounds? :: The follow-up (streams, top k, memory limits, scaling) and clean, readable code.
? What should you practise in, for Google? :: A plain editor with no autocomplete and no running code.

### Design
? Is there a system design round at Google L4? :: Usually not; at most an implementation-heavy design (LRU/LFU) or design inside a coding round.
? Five L5 design questions reported? :: Denylist / IP blocking, distributed cache, VM monitoring, trending hashtags, ticket booking.
? Two Google ML-engineer design prompts reported? :: Copyright detection on YouTube; an indoor navigation app for blind people.

--- notes
## Coding (reports 2025–26)
Graphs most common: BFS/DFS, components, islands.
Dijkstra + variants (minimise max edge, two travellers).
Binary search on answer ("why does BS apply?").
DP: recursion → memo → table.
Sliding window: "log messages seen in last 10 s".
Intervals / line sweep; heap as follow-up; monotonic stack.
Not-on-LeetCode: route matching, template substitution, car rental, tree islands.
## Design
L4: rarely; LRU/LFU implementation round.
L5+: denylist, distributed cache, VM monitoring, trending, ticketing.
Also: URL shortener, rate limiter, crawler, Docs, notifications.
## ML
Copyright detection (YouTube), indoor navigation for blind users, GenAI system.
## Habits
No compiler practice; follow-ups; readable names.

--- doubts
Q: If Google uses original problems, why practise from a company list at all?
A: Because the lists show the *patterns* and difficulty Google likes. Treat them as a pattern guide and add problems you haven't seen, timed, to practise the moment of meeting something new.

Q: The coding tab has hundreds of problems. Which first?
A: Filter to the last 6 months, sort is already by recency and frequency, and do the ones with a page here first. Stop when new problems feel routine; don't try to finish the list.

Q: I'm interviewing for L4. Should I skip system design?
A: Don't spend weeks on it. Learn enough to discuss your own projects' design and to handle a design question inside a coding round; candidates report no mandatory L4 design round.

--- exercises
[plan] Build a two-week Google coding plan from the bank.
A: Week 1: graphs (6 problems from the last-6-months list), shortest paths (3), binary search on the answer (3), each timed at 35 minutes in a plain editor, each with one follow-up you invent. Week 2: DP (4), intervals and heaps (4), two hand-written problems (route matching, template substitution), and two full 45-minute mock rounds.

[say] The interviewer adds a follow-up: "Now the input is a stream that never ends." What do you say first?
A: Restate what changes (I can't sort or store everything), ask about memory and how often answers are needed, then adapt: keep a bounded window or summary (a heap of size k, a sliding window, a count-min sketch) and state the new complexity.

--- pitfalls
- Memorising Google-tagged problems instead of the patterns behind them
- Stopping after the first solution, with no follow-up ready
- Practising only in an IDE with autocomplete
- Spending weeks on system design for an L4 loop

--- quiz
Q: Which topic is reported most often in Google coding rounds?
- Bit manipulation
- *Graph traversal (BFS/DFS)
- Segment trees
- String parsing only
W: Graph traversal and shortest paths lead the 2025–26 reports.

Q: At Google L4, a design round, when it appears, is usually…
- A 45-minute distributed system design
- *An implementation-heavy round, such as designing and coding an LRU cache
- A product sense interview
- A take-home project
W: Candidates report no mandatory L4 system design round.

--- sources
- article :: Google L4, L5 and L6 interview guides (most commonly asked questions) :: Hello Interview :: https://www.hellointerview.com/guides/google/l5
- article :: Google software engineer interview guide 2026 :: Codemia :: https://codemia.io/guides/google-software-engineer
- article :: Google L4, 4 rounds including an implementation-heavy design round :: LeetCode Discuss :: https://leetcode.com/discuss/post/8301524/
- article :: Google ML engineer interview review :: Glassdoor :: https://www.glassdoor.com/Interview/Google-Interview-E9079-RVW99067114.htm

=== google-experiences
blurb: Recent Google interview experiences (2025–26), dated and sourced: the India "2+2" loop, the Google Hiring Assessment, rejections for readability and over-talking, extra rounds after a committee hold, downlevelling after team match, redone rounds, AI-assisted interview pilots and in-person rounds.
signals: You want to know what Google loops look like right now | Your recruiter mentioned the Hiring Assessment | Your committee put you on hold | You were offered a lower level
prereq: google-questions

--- lesson
:::words
- **GHA (Google Hiring Assessment)**: an online questionnaire about how you'd behave at work (no code), reported before interviews for many candidates.
- **2+2 loop**: two online elimination rounds (one coding, one Googleyness), then two more coding rounds.
- **Hiring committee (HC) hold**: the committee wants more signal before deciding; it can ask for extra rounds.
- **Downlevelling**: being offered a lower level than the one you interviewed for.
- **Pilot**: a new interview format tried on some teams before any wider rollout.
:::

## The problem in plain words

Google's loop changed a lot in 2025–26, and prep sites disagree with each other. This page collects what **candidates themselves reported**, with dates, so you can tell a stable pattern from one person's bad day. Labels: *candidate report* is one person's account; *corroborated* means several independent reports agree; *company* means Google said it on the record.

:::eli5
Before a long trek you read recent trip reports from people who did it last month, not a guidebook from ten years ago, and you notice when three of them mention the same washed-out bridge.
:::

## Recent experiences

| When | Level, place | What happened | Outcome | Source |
|---|---|---|---|---|
| Jan 2025 | L4, Bengaluru | Phone screen, coding rounds, Googleyness; the committee held the packet for "gaps in technical rounds"; two extra rounds a month later | Offer after the hold (about 5 months end to end) | [interviewexperiences.in](https://interviewexperiences.in/experience/google/google-l4-bengaluru-jan-2025-offer) |
| Feb 2025 | L4 (SWE III), Bangalore | Full loop; negotiated by trading sign-on bonus for stock | Offer accepted | [LeetCode](https://leetcode.com/discuss/post/6373277/) |
| Mar 2025 | L5 | January loop with Range Module (LC 715) | Reported | [LeetCode](https://leetcode.com/discuss/post/6522571/) |
| Apr 2025 | L5 | System design round confirmed at L5 | Reported | [Roundz](https://roundz.substack.com/p/interview-experience-google-senior-software-engineer-l5) |
| Jun 2025 | L4, Bangalore | 7 rounds | Offer | [Roundz](https://roundz.substack.com/p/interview-experience-90-google-sde-l4) |
| Aug 2025 | SWE III (ML), Bengaluru | Googleyness questions about fitting in, credit-taking teammates, everything being P0, biggest disappointment | Reported | [LeetCode](https://leetcode.com/discuss/post/7093123/) |
| Aug 2025 | L5 → L4, Google Cloud, Seattle | Did well on coding and leadership, weak system design | Offered L4 | [Blind](https://www.teamblind.com/post/google-l5-gt-l4-down-level-or-another-offer-t5ycg1y1) |
| Oct 2025 | L4, Bangalore | Four reschedules and an interviewer no-show | Rejected | [interviewexperiences.in](https://interviewexperiences.in/experience/google/google-l4-bangalore-2025) |
| Oct 2025 | Screen | Brute force and optimal with tests in ~20 min, still rejected: "code readability is marginal", "talked too much" | Rejected at the screen | [Blind](https://www.teamblind.com/post/google-interview-64ydfn23) |
| Dec 2025 | Onsite | Bin packing (split N into the fewest packets of capacity C); a commenter got "the same question last week" | Reported | [LeetCode](https://leetcode.com/discuss/interview-experience/7416317/) |
| Feb 2026 | SWE III (AI/ML) | 5 rounds including an ML round | Reported | [Medium](https://medium.com/@hiraltalsaniya98/my-google-software-engineer-iii-ai-ml-interview-experience-and-key-takeaways-7521c837e414) |
| Mar 2026 | L5, virtual onsite | Strong design and behavioural, but "coding did not meet the bar"; blamed too little timed practice in a plain editor | Rejected | [Medium](https://medium.com/@arisatano1/google-l5-interview-experience-e17d34d9e90f) |
| Apr 2026 | L4 | Text-editor phone screen, then a Huffman-coding variant, then committee | Reported | [LeetCode](https://leetcode.com/discuss/post/8306526/) |
| May 2026 | L4 | 4 rounds including an implementation-heavy LRU/LFU design round | Reported | [LeetCode](https://leetcode.com/discuss/post/8301524/) |
| May 2026 | L3, Bangalore | A hidden chessboard you can only query through an API; interviewer wanted binary search to cut calls | Reported | [LeetCode](https://leetcode.com/discuss/post/8268786/) |
| Jun 2026 | L4, Bangalore | The "2+2" format: Kadane plus two LeetCode-hard-level problems | Reported | [LeetCode](https://leetcode.com/discuss/post/8319665/) |
| Feb–May 2026 | L4, EMEA | Positive feedback at every stage and a warm team-match call, then downlevelled to L3 at final approval | Downlevelled | [Reddit](https://www.reddit.com/r/leetcode/comments/1u50q6w/google_interview_experience_timeline/) |
| 2026 | L4 iOS | Googleyness round squeezed into ~20 minutes; the recruiter arranged a redo, which scored Hire | Loop continued | [Reddit](https://www.reddit.com/r/leetcode/comments/1vam78s/google_l4_interview_experience_ratings_h_nh_h_h/) |

## Patterns across the reports

- **Rounds are 45 minutes**, almost everywhere. About 37 minutes go to the problem.
- **India L4 often runs "2+2"**: two online elimination rounds (coding + Googleyness), then two more coding rounds. Reported twice, independently. Every India loop reported was virtual.
- **The GHA is a real gate for many candidates**, and it is behavioural, not coding. Ask your recruiter whether it's in your pipeline. (Prep sites disagree on when it started.)
- **No L4 candidate in ~25 reports had a mandatory system design round.** L5 candidates did.
- **One No Hire can sink a packet** even with Hire and Strong Hire elsewhere (single report, but it matches how committees work).
- **Second chances exist**: extra rounds after a committee hold, and even a redone round when the recruiter agreed it went wrong. Several ended in offers.
- **Rejections cite readability and communication** as often as algorithms.
- **Google confirmed a pilot** letting some US junior and mid-level candidates use AI (Gemini) in a code-comprehension round alongside a normal coding round (VP of Recruiting, quoted in the press, May 2026). No candidate account yet, and nothing for India.
- **In-person rounds**: Sundar Pichai said (June 2025) Google would add at least one in-person round. No India candidate reported one in this window. Ask your recruiter.

## What to do differently

- Ask the recruiter three things: is there a GHA, how many rounds and in what order, and is any round in person.
- Practise in a plain editor, timed, and read your variable names back as if a reviewer will grade them.
- Treat a committee hold as a second chance, not a rejection.
- If an interviewer is disengaged or a round is cut short, tell the recruiter the same day, factually.

--- revise
### Loop
? What is Google India's "2+2" L4 loop? :: Two online elimination rounds (coding + Googleyness), then two more coding rounds.
? Is the Google Hiring Assessment a coding test? :: No; a behavioural / situational questionnaire before interviews.
? Did L4 candidates in 2025–26 report a mandatory system design round? :: No; L5 candidates did.
? How long is a Google round, and how much is the problem itself? :: 45 minutes; about 37 on the problem.

### Outcomes
? What can follow a hiring committee hold? :: Extra rounds; several ended in offers.
? Can one No Hire sink a packet with other Hires? :: Yes, reported even with two Strong Hires.
? A screen rejection with an optimal solution cited what? :: Marginal code readability and talking too much.
? What AI-interview change did Google confirm in 2026? :: A US pilot for junior/mid candidates: a Gemini-assisted code-comprehension round plus a normal coding round.

--- notes
## Loop facts (2025–26 reports)
45-min rounds; ~37 min on the problem.
India L4 "2+2": online coding + Googleyness (eliminatory), then 2 coding.
GHA: behavioural questionnaire; ask recruiter if it's in your pipeline.
No mandatory L4 design round in ~25 reports; L5 has one.
All India loops reported virtual; in-person policy announced (Jun 2025), uneven.
## Outcomes
HC hold → extra rounds → offers.
Downlevel L5→L4 (weak design); L4→L3 at final approval after team match.
One No Hire can sink 2 Hire + 2 Strong Hire.
Redo of a squeezed Googleyness round → Hire.
Rejections: readability, over-talking, coding not to bar (no plain-editor practice).
## Timelines
1–5 months; Bengaluru example ~5 months with an HC hold.
## AI
US pilot (May 2026): Gemini-assisted code comprehension + 1 normal coding round; not India.

--- doubts
Q: These are single reports. How much should one story change my plan?
A: Very little on its own. Change your plan when several independent reports agree (45-minute rounds, the 2+2 format, no L4 design round). Use single stories to learn what *can* happen, so it doesn't rattle you.

Q: My recruiter says there is a system design round at L4. Who's right?
A: Your recruiter. Loops vary by team and office; the reports describe most candidates, not you. Prepare for what your recruiter describes.

Q: Can I ask for a redo if a round goes badly?
A: You can't demand one, but if something went wrong that wasn't your performance (an interviewer late, a round cut short, a broken tool), tell the recruiter promptly and factually. One 2026 candidate got a redo that way.

--- exercises
[say] Your Googleyness round was cut to 20 minutes because the interviewer joined late. Write the message to your recruiter.
A: "Hi Priya, a quick note on today's Googleyness round: the interviewer joined about 25 minutes late, so we covered two questions in roughly 20 minutes and I couldn't give complete answers. I wanted you to know in case it affects the feedback. Happy to do anything that helps. Thanks."

[plan] List what to ask your Google recruiter after the first call.
A: Is there a Hiring Assessment in my pipeline? How many rounds, which types, in what order, and how long each? Any in-person round? Which coding environment? Is system design part of my loop at this level? Expected timeline to committee?

--- pitfalls
- Treating one candidate's story as the rule
- Not asking the recruiter about the GHA and round format
- Reading a committee hold as a rejection
- Ignoring readability because the algorithm was right

--- quiz
Q: A Google packet goes to "HC hold". What usually happens next?
- Automatic rejection
- *The committee may ask for extra rounds, and several such candidates got offers
- You must reapply after a year
- The recruiter picks the result
W: Extra rounds after a hold are a reported second chance.

Q: Which reason appeared in a 2025 Google screen rejection despite an optimal solution?
- Wrong language
- *Marginal code readability and talking too much
- Using recursion
- Not asking for hints
W: Communication and code quality are scored, not just correctness.

--- sources
- article :: Google L4 Bengaluru, offer after a committee hold and two extra rounds :: interviewexperiences.in :: https://interviewexperiences.in/experience/google/google-l4-bengaluru-jan-2025-offer
- article :: Rejected at the screen for readability :: Blind :: https://www.teamblind.com/post/google-interview-64ydfn23
- article :: L5 virtual onsite: coding did not meet the bar :: Medium :: https://medium.com/@arisatano1/google-l5-interview-experience-e17d34d9e90f
- article :: Google is testing a new interview rule (AI in interviews) :: Entrepreneur :: https://www.entrepreneur.com/business-news/google-is-testing-a-new-rule-transform-job-interviews
- article :: Sundar Pichai on in-person interview rounds (Lex Fridman Podcast #471) :: Lex Fridman :: https://lexfridman.com/sundar-pichai-transcript/

=== amazon-questions
blurb: What Amazon asks SDEs and applied scientists: object-oriented design questions (Linux find, parking lot, pizza billing, Amazon Locker, package dependencies), system design at SDE II and III, the coding problems that keep recurring, ML and agent design prompts, and the full LeetCode company-tag list.
signals: You have an Amazon loop | You need Amazon's object-oriented design questions | You're an SDE II or SDE III candidate | You're an applied scientist preparing ML design
prereq: amazon-rounds

--- lesson
:::words
- **OOD (object-oriented design)**: designing classes, interfaces and how they work together, often with some code.
- **LLD (low-level design)**: the same idea, the name more common in India.
- **Bar raiser**: an interviewer from outside the team with a veto, focused on the Leadership Principles.
- **Applied scientist**: Amazon's ML research-and-build role; its loop has ML breadth, depth and design rounds.
:::

## The problem in plain words

Amazon is the most predictable of the big companies. Every round is roughly half technical and half Leadership Principles, and the technical half repeats: **object-oriented design** for SDE I and II, **system design** for SDE II and III, and a small set of coding patterns. That makes a company list genuinely useful here.

:::eli5
Some exams reuse the same chapter list every year even if the questions change. Amazon's chapters are: classes and objects, a scalable service, a handful of coding patterns, and stories about the Leadership Principles.
:::

## What gets asked

| Round | Reported questions | Practise here |
|---|---|---|
| Object-oriented design (SDE I–II, bar raiser at SDE II) | Linux `find` command API; parking lot; pizza billing; Amazon Locker; package system with dependencies; Battleship; Amazon Music; Splitwise; Stack Overflow; meeting room reservation | [Find command](/design/d-lld-find-command), [parking lot](/design/d-lld-parking-lot), [pizza billing](/design/d-lld-pizza-billing), [Amazon Locker](/design/d-lld-amazon-locker), [package manager](/design/d-lld-package-manager), [Battleship](/design/d-lld-battleship) |
| System design (SDE II–III) | Amazon Lockers; URL shortener; Google Docs; ticket booking; chat; Uber; YouTube; notifications; parking reservation at scale; a stock-trading app under heavy traffic; Amazon Ads server; syncing settings to a new device | [Lockers](/design/d-lockers), [brokerage app](/design/d-brokerage), [ad serving](/design/d-ad-serving), [device sync](/design/d-device-sync) |
| Coding | Merge intervals, meeting rooms II, LRU cache, course schedule, top-k frequent, kth smallest in a BST, minimum days to make bouquets, maximum coins from k consecutive bags | Coding tab below |
| Applied scientist design | An agentic recommendation system; a GitHub Copilot-style agent; classifying tweets (older) | [Agentic recommendations](/design/d-gen-agentic-recs), [coding assistant](/design/d-gen-coding-assistant) |

## How to use the bank

1. Do four OOD questions end to end in code, in 45 minutes each, saying which design pattern you use and why (strategy for pricing, composite for files, observer for notifications).
2. For SDE II+, do Lockers and two classics from the system design list.
3. Attach one Leadership Principle story to every technical round; Amazon interviewers ask both in the same hour.

--- revise
### OOD
? Five Amazon object-oriented design questions? :: Linux find API, parking lot, pizza billing, Amazon Locker, package system with dependencies.
? What does the Linux find question test? :: Extensible filters (by name, size, type) combined with AND/OR: the specification / composite pattern.
? What does pizza billing test? :: Adding toppings and prices without editing classes: the decorator pattern.

### Design and coding
? An Amazon-specific system design question? :: Amazon Lockers (assign a locker, codes, expiry, returns).
? Coding problems that recur at Amazon? :: Merge intervals, meeting rooms II, LRU cache, course schedule, top-k frequent.
? How is an Amazon round split? :: Roughly half technical, half Leadership Principles.

--- notes
## OOD (most asked)
Linux find API (filters, composite/spec pattern).
Parking lot; pizza billing (decorator); Amazon Locker.
Package system with dependencies (topological sort + cycles).
Battleship; Amazon Music; Splitwise; Stack Overflow; meeting rooms.
## System design (SDE II–III)
Amazon Lockers; URL shortener; Docs; ticketing; chat.
Uber; YouTube; notifications; parking rental.
Stock-trading app under load; Ads server; settings sync to a new device.
## Coding
Intervals, meeting rooms II, LRU, course schedule, top-k, kth smallest BST, bouquets.
## Applied scientist
Agentic recommender; Copilot-style agent.
## Habit
Every round: one LP story too.
## Remember
Linux find tests extensible filters combined with AND/OR (specification / composite).
Pizza billing tests adding toppings without editing classes (decorator).

--- doubts
Q: Will I really get object-oriented design rather than system design?
A: At SDE I and II, OOD is very common, often in the bar-raiser round. At SDE III expect full system design and possibly OOD too. Ask the recruiter which design rounds your loop has.

Q: Do I need to write full code in OOD?
A: Expect classes, interfaces and the core methods in real code, with the rest sketched. Reports describe "production-ish" code with follow-ups that add requirements.

--- exercises
[design] In 10 minutes, sketch the classes for the Linux find command API.
A: A `Filter` interface with `matches(File)`; concrete `NameFilter`, `SizeFilter`, `TypeFilter`; `AndFilter` / `OrFilter` / `NotFilter` holding child filters (composite); a `FileSearcher` that walks directories (DFS or BFS, with a visited set for symlinks) and returns files where the filter matches. New criteria = new class, no edits.

[plan] Plan your Amazon OOD practice for one week.
A: Day 1 find API, day 2 parking lot, day 3 pizza billing, day 4 Amazon Locker, day 5 package dependencies, day 6 a timed mock, day 7 review. Each: requirements (5 min), classes (10), code core methods (20), extension (10).

--- pitfalls
- Skipping Leadership Principle stories in technical rounds
- Designing classes without the extension the interviewer will add
- Drawing boxes for OOD instead of writing code
- Ignoring Amazon-specific questions like Lockers

--- quiz
Q: The Amazon "Linux find" question mainly tests…
- Regular expressions
- *Extensible, combinable filters (specification / composite pattern)
- File system internals
- Concurrency
W: New search criteria should be new classes, not edits.

Q: Which design pattern fits pizza billing with toppings?
- Singleton
- *Decorator
- Iterator
- Visitor
W: Each topping wraps the pizza and adds to its price and description.

--- sources
- article :: Amazon L4, L5 and L6 interview guides :: Hello Interview :: https://www.hellointerview.com/guides/amazon/l5
- article :: Amazon SDE-2 interview experience :: LeetCode Discuss :: https://leetcode.com/discuss/post/6403370/amazon-sde-2-interview-experience-by-ano-d6hk/
- article :: Amazon SDE II final loop experience :: LeetCode Discuss :: https://leetcode.com/discuss/post/6706138/amazon-sde-ii-final-loop-experience-by-a-svnh/
- article :: Amazon applied scientist interview review :: Glassdoor :: https://www.glassdoor.co.uk/Interview/Amazon-Interview-E6036-RVW102987402.htm

=== amazon-experiences
blurb: Recent Amazon interview experiences (2025–26), dated and sourced: SDE II loops in the US and India with LLD in the bar-raiser round, the Stack Overflow and Locker questions, heavy design bar-raisers, applied scientist agent-design prompts, and what candidates say decided the outcome.
signals: You want to know what recent Amazon loops look like | You have an SDE II loop | You're worried about the bar raiser | You're an applied scientist candidate
prereq: amazon-questions

--- lesson
:::words
- **Loop**: the set of 4–5 interviews, usually on one day.
- **Bar raiser**: an interviewer from outside the team who protects the hiring bar and can veto.
- **Debrief**: the meeting after the loop where interviewers decide together.
:::

## The problem in plain words

Amazon candidates write a lot about their loops, so the picture is clear: each round mixes a technical question with Leadership Principle questions, the bar raiser often runs a design round, and outcomes swing on the depth of stories as much as on code.

:::eli5
Every exam paper has two halves: a maths problem and a short essay about a time you did something well. Do great maths and leave the essay blank, and you still fail.
:::

## Recent experiences

| When | Level, place | What happened | Outcome | Source |
|---|---|---|---|---|
| Feb 2025 | SDE II | Each interview half technical, half behavioural; LLD of Stack Overflow in 30 minutes; a settings-sync design | Reported | [LeetCode](https://leetcode.com/discuss/post/6403370/amazon-sde-2-interview-experience-by-ano-d6hk/) |
| 2025 | SDE II, USA | A stock-trading app that must handle heavy traffic; bar-raiser round on one hard HLD question that was hard to finish in an hour | Reported | [Medium](https://medium.com/@harinera3691/amazon-sde-ii-interview-experience-2025-usa-8b6d8c8abc14) |
| May 2025 | SDE II, final loop | Amazon Ads server design; a greedy coding problem; LLD in the bar-raiser round | Reported | [LeetCode](https://leetcode.com/discuss/post/6706138/amazon-sde-ii-final-loop-experience-by-a-svnh/) |
| 2025 | SDE II | Meeting and room reservation LLD; DP and heap coding | Offer accepted | [Medium](https://medium.com/@saiteja.dasari123/interview-experience-sde-2-at-amazon-accepted-offer-57655fab76b8) |
| 2026 | SDE II, Pune | A full breakdown of a 2026 India loop | Reported | [Medium](https://shubhamrajkumawat.medium.com/amazons-sde-ii-interview-affs-pune-in-2026-a-full-breakdown-19b9593b32ec) |
| 2026 | Applied Scientist II | Design an agentic recommendation system: structure, models, and how to evaluate quality and safety | Reported | [Glassdoor](https://www.glassdoor.co.uk/Interview/Amazon-Interview-E6036-RVW102987402.htm) |

## Patterns across the reports

- **Half technical, half Leadership Principles** in nearly every round.
- **LLD shows up in the bar-raiser round** at SDE II; production-ish code with follow-up requirements.
- **Design rounds at SDE II** expect requirements, an API, a data model and a diagram; bar raisers push one problem deep.
- **Applied scientist loops** now include agent and GenAI design, with evaluation and safety questions.

## What to do differently

- Prepare 8–10 Leadership Principle stories and tag each with 2–3 principles.
- Rehearse one LLD question at full code depth in 45 minutes.
- For design, practise stating the API and data model in the first 10 minutes.

--- revise
? How is a typical Amazon SDE II interview split? :: About half technical, half Leadership Principles.
? Which round often carries LLD at SDE II? :: The bar-raiser round.
? An LLD question reported in 2025 to be done in 30 minutes? :: Design Stack Overflow.
? A 2026 applied scientist design prompt? :: An agentic recommendation system, including evaluation and safety.
? What did a 2025 candidate say about the bar-raiser design round? :: One hard HLD question, hard to finish in an hour.

--- notes
## 2025–26 reports
Half technical / half LP per round.
SDE II: LLD in bar-raiser round (Stack Overflow, meeting rooms, Locker).
HLD: stock-trading app under load, Ads server, settings sync to a new device.
Bar raiser: one hard HLD, deep.
Coding: greedy, DP, heaps.
Applied Scientist II (2026): agentic recommender (+eval, safety).
## Do
8–10 LP stories tagged 2–3 LPs each.
LLD to full code in 45 min.
API + data model in first 10 min of HLD.
## Remember
Bar raiser: an outside interviewer with a veto, strict on the bar and on LPs, not harder on code.
Switching mid-design to an LP question: park the diagram, 2-minute STAR, then resume where you were.
Grid your stories against all 16 LPs; gaps (often Frugality, Learn and Be Curious) need a story.
SDE I: more coding, OOD instead of distributed design, same LP questions.

--- doubts
Q: Is the bar raiser harder than other interviewers?
A: Not harder on code, but stricter on the bar and on Leadership Principles. Treat it as a normal round with extra weight on stories and judgement.

Q: The reports are mostly SDE II. What about SDE I?
A: Expect more coding, OOD instead of distributed design, and the same Leadership Principle questions.

--- exercises
[say] Mid-design, the bar raiser asks "Tell me about a time you disagreed with a decision." How do you switch?
A: Pause the design cleanly ("let me park the diagram here"), answer with a 2-minute STAR story tied to Have Backbone; Disagree and Commit, with data and the outcome, then return: "Back to the locker assignment: we were on how codes expire."

[plan] Write the list of Leadership Principles your stories cover and find the gaps.
A: List your 8–10 stories against the 16 principles in a grid; any principle with no story (often Frugality, Learn and Be Curious) gets a new story or a second tag on an existing one.

--- pitfalls
- Preparing only code and design, no stories
- Thin stories with "we" instead of "I"
- Losing time in the bar-raiser design by not scoping early

--- quiz
Q: What do recent Amazon SDE II reports say about each round's content?
- Pure coding
- *Roughly half technical, half Leadership Principles
- Only behavioural
- Only system design
W: Stories matter in every round.

Q: A 2026 Amazon applied scientist design prompt asked for…
- A sorting algorithm
- *An agentic recommendation system with evaluation and safety
- A load balancer
- A database index
W: GenAI and agents now appear in applied scientist loops.

--- sources
- article :: Amazon SDE-2 interview experience :: LeetCode Discuss :: https://leetcode.com/discuss/post/6403370/amazon-sde-2-interview-experience-by-ano-d6hk/
- article :: Amazon SDE II interview experience 2025 USA :: Medium :: https://medium.com/@harinera3691/amazon-sde-ii-interview-experience-2025-usa-8b6d8c8abc14
- article :: Amazon SDE II final loop :: LeetCode Discuss :: https://leetcode.com/discuss/post/6706138/amazon-sde-ii-final-loop-experience-by-a-svnh/

=== meta-questions
blurb: What Meta asks: the short, fast coding list that dominates E4–E6 reports (parentheses, calculator, vertical order, LCA, kth largest), the system design versus product architecture choice and the questions for each (LeetCode, ad clicks, leaderboard, ticketing, top-k, Instagram auctions, price tracker), and ML engineer design prompts.
signals: You have a Meta loop | You don't know whether to pick system design or product architecture | You want Meta's most-asked coding problems | You're a Meta ML engineer candidate
prereq: meta-rounds

--- lesson
:::words
- **Product architecture**: Meta's alternative design round for product-facing engineers: APIs, data models and user flows rather than infrastructure depth.
- **Two-problem round**: Meta coding rounds usually ask two problems in about 40 minutes.
- **E4, E5, E6**: Meta's mid, senior and staff levels.
:::

## The problem in plain words

Meta's coding rounds are fast: two problems in roughly 40 minutes, very often from a well-known set. That makes Meta the company where practising its tagged list pays off most. The design round is one of two flavours you choose (or are assigned): system design or product architecture.

:::eli5
A quiz show that always uses the same category board: if you know the board, you've done half the work; the rest is speed and not panicking.
:::

## What gets asked

| Round | Reported questions | Practise here |
|---|---|---|
| Coding (two problems, ~40 min) | Minimum remove to make valid parentheses; Basic Calculator II; binary tree vertical order; lowest common ancestor; kth largest; valid word abbreviation; valid palindrome II; random pick with weight | Coding tab below; [stack parsing](/learn/stack-parsing), [tree BFS](/learn/tree-bfs) |
| System design | Design LeetCode; ad click aggregator; online game leaderboard; ticket booking; top-k; Instagram; chat | [Online judge](/design/d-online-judge), [ad clicks](/design/d-ad-click), [leaderboard](/design/d-leaderboard), [ticketing](/design/d-ticketing), [trending](/design/d-trending) |
| Product architecture | Instagram auctions; price-drop tracker; Spotify top-k songs widget; online chess; LeetCode | [Live auction](/design/d-live-auction), [price tracker](/design/d-price-tracker), [online chess](/design/d-online-chess) |
| Other reported design | A load balancer deep dive; a mobile client library that downloads media; comments at scale; a metrics dashboard | [Load balancer](/design/d-load-balancer), [comments](/design/d-comments) |
| ML engineer | Instagram recommender; feed ranking; a feature store; reading street signs and licence plates from photos | [Video recs](/design/d-ml-video-recs), [feature store](/design/d-ml-feature-store), [scene text](/design/d-ml-scene-text) |

## How to use the bank

1. Do the coding list in pairs, timed at 40 minutes for two, with no compiler; say complexity before coding.
2. Pick your design flavour early (ask the recruiter) and practise five questions of that flavour.
3. Expect Meta-scale numbers in design: billions of users, very hot keys.

--- revise
? How many problems does a Meta coding round usually have? :: Two, in about 40 minutes.
? Five coding problems Meta asks very often? :: Min remove to make valid parentheses, Basic Calculator II, vertical order traversal, LCA, kth largest.
? What is Meta's product architecture round? :: A design round on APIs, data models and user flows instead of infrastructure depth.
? Five Meta system design questions? :: LeetCode, ad click aggregator, game leaderboard, ticket booking, top-k.
? Two product architecture questions? :: Instagram auctions, price-drop tracker.

--- notes
## Coding
2 problems / ~40 min.
1249 min remove parentheses; 227 calculator II; 314 vertical order.
236 LCA; 215 kth largest; 408 word abbreviation; 680 palindrome II; 528 random pick weight.
## System design
LeetCode, ad clicks, leaderboard, ticketing, top-k, Instagram, chat.
## Product architecture
Instagram auctions, price tracker, Spotify top-k widget, chess, LeetCode.
## Other
LB deep dive; media download client library; comments; metrics dashboard.
## ML
Instagram recs; feed ranking; feature store; scene text from photos.
## Remember
Product architecture = Meta's design round for product engineers: APIs, data models, user flows, not infra depth.
Ask the recruiter which design flavour you get; practise five of that flavour.
Do coding in timed pairs (two in 40 min), no compiler; say complexity before coding.
Expect Meta-scale numbers: billions of users, very hot keys.
Product architecture practice: Instagram auctions, price-drop tracker, Spotify top-k widget, chess.

--- doubts
Q: Should I choose system design or product architecture?
A: Choose the one closest to your daily work. Backend and infrastructure engineers usually do better in system design; full-stack and product engineers in product architecture. Ask the recruiter if you get to choose.

Q: Is speed really that important?
A: Yes. Two problems in 40 minutes leaves about 15–18 minutes each with talking. Practise the common ones until the solution is automatic, so the time goes to communication and edge cases.

--- exercises
[plan] A 10-day Meta coding sprint.
A: Two problems a day from the last-6-months list, timed at 40 minutes together, no compiler; on day 5 and day 10, do a mock of two unseen Meta-tagged problems. Keep a list of mistakes and redo them two days later.

[choose] Product architecture or system design for a full-stack engineer who built web APIs and dashboards?
A: Product architecture: the round values API design, data models and user flows, which match that experience, and goes less deep into sharding and consensus.

--- pitfalls
- Practising one problem at a time instead of two in 40 minutes
- Picking the design flavour that doesn't match your experience
- Underestimating Meta-scale numbers

--- quiz
Q: Meta's coding rounds usually ask…
- One hard problem in an hour
- *Two problems in about 40 minutes
- A take-home
- Only system design
W: Speed on common problems matters.

Q: Which is a product architecture question at Meta?
- Design a distributed file system
- *Design an Instagram auction system
- Design a CPU scheduler
- Design a compiler
W: Product architecture focuses on APIs, data and user flows.

--- sources
- article :: Meta E4, E5, E6 interview guides :: Hello Interview :: https://www.hellointerview.com/guides/meta/e5
- article :: Meta E5 interview experience :: Roundz :: https://roundz.substack.com/p/interview-experience-53-meta-software-engineer-e5
- article :: Meta E5 interview guide :: IGotAnOffer :: https://igotanoffer.com/en/advice/meta-e5-interview
- article :: Meta machine learning engineer interview review :: Glassdoor :: https://www.glassdoor.com/Interview/Meta-Interview-E40772-RVW99251955.htm

=== meta-experiences
blurb: Recent Meta interview experiences (2025–26), dated and sourced: E5 loops with a load-balancer deep dive and a media-download library, comments at scale, ML engineer loops where ML design was the hardest round, and what decided levels.
signals: You want to know what Meta loops look like right now | You're between E4 and E5 | You're an ML engineer candidate at Meta
prereq: meta-questions

--- lesson
:::words
- **Levelling**: Meta decides your level (E4 or E5) from the loop, mainly from design and behavioural signal.
- **Calibration**: comparing your interview signal with other candidates' to agree a level.
:::

## The problem in plain words

Recent Meta reports agree on three things: coding is fast and from a familiar set, the design round is the hardest and goes deeper than candidates expect, and behavioural answers plus design depth decide whether you land E4 or E5.

:::eli5
Two runners finish a race; the time decides who passes, but how they ran the hills decides who makes the senior team.
:::

## Recent experiences

| When | Level | What happened | Outcome | Source |
|---|---|---|---|---|
| 2025 | E5 | System design was a deep dive into a load balancer; product design was a mobile client library to download media files | Reported | [Roundz](https://roundz.substack.com/p/interview-experience-53-meta-software-engineer-e5) |
| 2025 | E5 | Comments for a social app at high scale; behavioural depth stressed | Cleared | [InterviewSkool](https://www.interviewskool.com/blog/meta-e5-interview-questions) |
| 2025 | MLE | Recommender for Instagram; ML design called the toughest round | Reported | [Glassdoor](https://www.glassdoor.com/Interview/Meta-Interview-E40772-RVW99251955.htm) |
| 2025–26 | MLE E5 | Onsite with an AI design bar | Reported | [1point3acres](https://www.1point3acres.com/interview/thread/1082492) |

## Patterns across the reports

- **Coding is the predictable part**; misses come from speed and small bugs, not unknown problems.
- **The design round surprises people with depth** (failure modes, hot keys, consistency choices).
- **Behavioural signal and design depth set the level** between E4 and E5.
- **ML loops lean on end-to-end design**: data, training, deployment, and business metrics; one final design round was "very PM-style".

## What to do differently

- Drill the common coding list to automatic, then spend the saved time on edge cases and narration.
- In design, volunteer one deep dive yourself before the interviewer chooses one.
- Prepare two behavioural stories showing scope beyond your own tasks (for E5).

--- revise
? What surprises candidates most in Meta's design round? :: How deep it goes: failure modes, hot keys, consistency.
? What sets E4 vs E5 at Meta? :: Design depth and behavioural signal.
? An E5 system design deep dive reported? :: A load balancer.
? An E5 product design reported? :: A mobile client library that downloads media files.

--- notes
## Reports
E5: LB deep dive (SD); media download client library (product design).
E5: comments at scale.
MLE: Instagram recommender; ML design hardest; PM-style final design with business metrics.
## Patterns
Coding predictable; speed + bugs decide.
Design deeper than expected.
Level = design depth + behavioural scope.
## Do
Volunteer a deep dive; two scope stories for E5.
## Remember
Meta sets your level (E4 vs E5) from the loop itself, mostly from design and behavioural signal.
Coding misses come from speed and small bugs, not unknown problems: drill the list to automatic.
Design surprises with depth: failure modes, hot keys, consistency choices.
Volunteer one deep dive yourself before the interviewer picks one.
ML loops: end-to-end design (data, training, deployment, business metrics); one final round was PM-style.

--- doubts
Q: Can I be downlevelled at Meta?
A: Yes: Meta decides level from the loop. A strong coding performance with a shallow design often lands E4 for an E5 interview.

Q: Do ML engineers at Meta also do normal coding rounds?
A: Reports describe coding rounds plus ML system design and behavioural; prepare both.

--- exercises
[say] Volunteer a deep dive in a Meta design round.
A: "We have the core flow. With ten minutes left, I'd like to go deep on the hottest part: the leaderboard's top-100 for a viral game. Can I sketch how I'd shard and cache it?"

[plan] List what to prepare differently for E5 than E4 at Meta.
A: Deeper design (failure modes, sharding, consistency choices), stories with cross-team scope and conflict, and faster coding so there's room for discussion.

--- pitfalls
- Shallow design with no deep dive
- E5 behavioural stories limited to your own tasks
- Ignoring business metrics in ML design

--- quiz
Q: In recent reports, what most often decides Meta's E4 vs E5 level?
- Coding speed alone
- *Design depth and behavioural signal
- The recruiter
- Years of experience
W: Level comes from the loop's signal.

Q: Which round do Meta ML engineer candidates call the toughest?
- Recruiter screen
- *ML system design
- Behavioural
- Online assessment
W: It covers data, training, deployment and metrics end to end.

--- sources
- article :: Meta E5 interview experience :: Roundz :: https://roundz.substack.com/p/interview-experience-53-meta-software-engineer-e5
- article :: Meta E5 interview questions from a candidate who cleared it :: InterviewSkool :: https://www.interviewskool.com/blog/meta-e5-interview-questions
- article :: Meta ML engineer interview review :: Glassdoor :: https://www.glassdoor.com/Interview/Meta-Interview-E40772-RVW99251955.htm

=== microsoft-questions
blurb: What Microsoft asks: LLD questions in India SDE II loops (parking lot, vending machine, Spotify, Snake and Ladder, leave manager), HLD questions (URL shortener, distributed cache and key-value store, rate limiter, presence, chat, top-k, flight booking), recurring coding problems and the LeetCode company-tag list.
signals: You have a Microsoft loop | You're an SDE II (61/62) candidate in India | You don't know whether you'll get LLD or HLD | You want Microsoft's most-asked problems
prereq: microsoft-process

--- lesson
:::words
- **AA (as appropriate) round**: Microsoft's final round with a senior manager who decides, often behavioural plus a design discussion.
- **61 / 62, 63 / 64**: Microsoft's level numbers for SDE II and senior.
- **SOLID**: five design principles for classes (single responsibility, open–closed, Liskov substitution, interface segregation, dependency inversion).
:::

## The problem in plain words

Microsoft loops in India are flexible: the same "design" slot can become LLD or HLD depending on the interviewer and your experience, and several candidates were told "LLD first, HLD if time allows". So prepare both, and ask at the start of the round which one they want.

:::eli5
A chef's tryout where the head chef decides on the day whether you make a sauce from scratch or plan the whole menu. Practise both and ask which one before you pick up a knife.
:::

## What gets asked

| Round | Reported questions | Practise here |
|---|---|---|
| LLD (SDE II) | Parking lot; vending machine (State pattern); Spotify-style music app (pseudocode); Snake and Ladder; leave manager | [Parking lot](/design/d-lld-parking-lot), [vending machine](/design/d-lld-vending-machine), [music player](/design/d-lld-music-player), [Snake and Ladder](/design/d-lld-snake-ladder), [leave manager](/design/d-lld-leave-manager) |
| HLD (SDE II and senior) | URL shortener (ID generation, multi-region); distributed LRU cache; distributed key-value store; rate limiter; presence service; chat; top-k; flight booking | [URL shortener](/design/d-url-shortener), [distributed cache](/design/d-distributed-cache), [KV store](/design/d-kv-store), [presence](/design/d-presence), [flight booking](/design/d-lld-flight-booking) |
| Coding | LRU cache; integer to English words; serialise a binary tree; minimum edge reversals; merge sorted array; shortest path on a weighted grid; meeting rooms variants | Coding tab below |

## How to use the bank

1. Do three LLD questions in code with SOLID and one named pattern each.
2. Do the URL shortener and distributed cache as HLD with numbers.
3. In the round, ask: "Would you like me to focus on class design or on the distributed architecture?"

--- revise
? Five Microsoft LLD questions reported? :: Parking lot, vending machine, Spotify-like app, Snake and Ladder, leave manager.
? Which pattern fits the vending machine? :: State (idle, has money, dispensing).
? Four Microsoft HLD questions reported? :: URL shortener, distributed LRU cache, distributed KV store, flight booking.
? What should you ask at the start of a Microsoft design round? :: Whether they want class-level (LLD) or distributed (HLD) design.

--- notes
## LLD
Parking lot; vending machine (State); Spotify-like app; Snake & Ladder; leave manager.
SOLID + State/Strategy probed.
## HLD
URL shortener (ID gen, multi-region); distributed LRU; distributed KV.
Rate limiter; presence API; chat; top-k; flight booking.
## Coding
LRU; integer to English; serialise tree; min edge reversals; merge sorted array.
Weighted-grid shortest path; meeting rooms.
## Habit
Ask LLD vs HLD at the start.
## Remember
Vending machine → State pattern (idle, has money, dispensing).
URL shortener focus: ID generation and multi-region.
AA round: final round with a senior manager who decides; behavioural plus a design discussion.
Levels: 61/62 = SDE II, 63/64 = senior.
Do three LLD questions in code, each with SOLID and one named pattern.

--- doubts
Q: Will Microsoft ask HLD at SDE II?
A: Sometimes. Several candidates got LLD instead, or LLD first with HLD only if time allowed, and one with limited experience was moved from HLD to LLD and DSA. Prepare both.

Q: How much code in a Microsoft LLD round?
A: Usually classes and core methods; one candidate was allowed pseudocode for the Spotify-style app. Ask.

--- exercises
[say] Open a Microsoft design round well.
A: "Before I start, should I focus on the class design and code, or on the distributed architecture? I can do either; I'd suggest classes first and scale at the end if we have time."

[design] Sketch the State pattern for a vending machine in five minutes.
A: `State` interface with insertCoin, selectItem, dispense, refund; `Idle`, `HasMoney`, `Dispensing`, `SoldOut` classes; the machine holds the current state and delegates; each state decides the next state, so no giant if-else.

--- pitfalls
- Preparing only HLD and getting LLD (or the reverse)
- No named design patterns in LLD
- Skipping numbers in HLD

--- quiz
Q: In Microsoft India SDE II reports, the design slot is…
- Always HLD
- Always LLD
- *Either, depending on the interviewer, often LLD first and HLD if time allows
- Removed
W: Ask which one at the start.

Q: The vending machine LLD question usually probes which pattern?
- Observer
- *State
- Builder
- Adapter
W: Each machine state handles inputs differently.

--- sources
- article :: Microsoft SDE 2 (L61) interview experience :: LeetCode Discuss :: https://leetcode.com/discuss/post/7541629/interview-experience-microsoft-sde-2l61-qvanx/
- article :: Microsoft SDE 2 (61/62) interview experience :: LeetCode Discuss :: https://leetcode.com/discuss/post/7545165/microsoft-sde-2-l6162-interview-experien-e5q7/
- article :: Microsoft senior interview guide :: Hello Interview :: https://www.hellointerview.com/guides/microsoft/senior

=== microsoft-experiences
blurb: Recent Microsoft interview experiences (2024–26), dated and sourced: India SDE II loops with an online assessment, three technical rounds and an AA round; interviewers switching between LLD and HLD; flexible formats; and what candidates say helped.
signals: You want to know what recent Microsoft loops look like | You have an SDE II loop in Hyderabad, Bengaluru or Noida | You have an AA round coming up
prereq: microsoft-questions

--- lesson
:::words
- **OA (online assessment)**: a timed coding test before interviews.
- **AA round**: the final "as appropriate" round with a senior manager.
:::

## The problem in plain words

Microsoft India loops are friendly but loosely structured: an online assessment, three technical rounds (DSA, LLD or HLD, a mix), and an AA round. The biggest variable is the interviewer's choice of design flavour and how much time is left for it.

:::eli5
A school where every teacher sets their own test format: you know the subjects, not the format, so you ask on arrival.
:::

## Recent experiences

| When | Level, place | What happened | Outcome | Source |
|---|---|---|---|---|
| Late 2024 | SDE II, India | Post-interview account: DSA rounds, design, AA | Reported | [LeetCode](https://leetcode.com/discuss/post/6186125/microsoft-sde2-india-post-interview/) |
| 2025 | SDE II (61) | OA, three technical rounds about an hour each, AA; URL shortener and parking lot discussed | Reported | [LeetCode](https://leetcode.com/discuss/post/7541629/interview-experience-microsoft-sde-2l61-qvanx/) |
| 2025 | SDE II (61/62) | Four rounds in one day, a fourth two days later; told LLD first, HLD only if time allowed | Reported | [LeetCode](https://leetcode.com/discuss/post/7545165/microsoft-sde-2-l6162-interview-experien-e5q7/) |
| 2025 | SDE II, Noida | Snake and Ladder LLD; tree and graph DSA | Reported | [Medium](https://medium.com/@nehagoyal592000/microsoft-sde2-l61-noida-f646a7db75ad) |
| 2025 | SDE II | Spotify-style app in pseudocode; selected | Offer | [Medium](https://medium.com/@singhgyanendra583/microsoft-sde2-interview-experience-selected-4969a504b92d) |
| 2025 | SDE II / SSE (61) | Mixed DSA, design, "Why Microsoft?" | Reported | [interviewexperiences.in](https://interviewexperiences.in/experience/microsoft/microsoft-interview-experience-for-l61-sse-sde2) |

## Patterns across the reports

- **OA → three technical rounds → AA** is the common shape.
- **Design flavour is the interviewer's call**; time often runs out before HLD.
- **"Why Microsoft?" and behavioural questions appear in most rounds**, not just AA.
- **DSA is medium-level** (graphs, trees, meeting rooms, weighted-grid shortest path).

## What to do differently

- Ask LLD or HLD at the start of every design round.
- Keep a crisp "Why Microsoft?" answer tied to a product or team.
- In the AA round, expect a design discussion of your own project plus behavioural questions.

--- revise
? Common Microsoft India SDE II loop shape? :: Online assessment, three technical rounds, then an AA round.
? Who chooses LLD vs HLD in a Microsoft design round? :: The interviewer; often LLD first, HLD if time allows.
? What behavioural question appears in most Microsoft rounds? :: "Why Microsoft?"
? Difficulty of Microsoft DSA rounds in reports? :: Medium: graphs, trees, meeting rooms, weighted-grid shortest path.

--- notes
## Shape
OA → 3 technical (≈1 h each) → AA.
Sometimes 4 rounds in a day + 1 later.
## Design
Interviewer picks LLD/HLD; LLD first, HLD if time.
Moved from HLD to LLD+DSA for less experience.
## Questions
URL shortener, parking lot, Snake & Ladder, Spotify (pseudocode), leave manager.
## Behavioural
"Why Microsoft?" in most rounds; AA = senior manager.
## Do
Ask LLD/HLD; crisp why-Microsoft; own-project design story.
## Remember
Interviewer picks the design flavour; time often runs out before HLD.
"Why Microsoft?" comes up in most rounds, not only AA: tie it to a product or team.
DSA is medium: graphs, trees, meeting rooms, weighted-grid shortest path.
AA: expect a design discussion of your own project plus behavioural questions.
Some loops run four rounds in a day and a fifth two days later.

--- doubts
Q: What is the AA round really for?
A: A senior manager's final read: behavioural signal, a design discussion (often your own project), and whether you'd fit the team. Treat it as both technical and behavioural.

Q: Is the OA eliminatory?
A: Usually yes. Practise two medium problems in about 90 minutes.

--- exercises
[say] Answer "Why Microsoft?" in 30 seconds.
A: Suggested shape: one product or team you've used or followed and why it matters to you, one thing you want to learn there, and one way your experience helps them. Avoid generic answers about size or pay.

--- pitfalls
- Assuming a fixed format
- A generic "Why Microsoft?"
- Leaving no time for the second half of a design question

--- quiz
Q: What usually comes last in a Microsoft India loop?
- An online assessment
- *The AA round with a senior manager
- A take-home
- A coding test
W: The AA interviewer often makes the final call.

Q: A Microsoft interviewer says "LLD first, HLD if time allows". What do you do?
- Skip to HLD
- *Finish a clean class design efficiently so there is time for scale
- Refuse
- Draw boxes only
W: Leave room for the second half.

--- sources
- article :: Microsoft SDE 2 (L61) interview experience :: LeetCode Discuss :: https://leetcode.com/discuss/post/7541629/interview-experience-microsoft-sde-2l61-qvanx/
- article :: Microsoft SDE 2 (61/62) interview experience :: LeetCode Discuss :: https://leetcode.com/discuss/post/7545165/microsoft-sde-2-l6162-interview-experien-e5q7/
- article :: Microsoft SDE 2 Noida :: Medium :: https://medium.com/@nehagoyal592000/microsoft-sde2-l61-noida-f646a7db75ad
