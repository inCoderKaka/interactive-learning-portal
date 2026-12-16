=== steering-interview
blurb: You can't choose the problem, but you can steer the conversation: a default 45-minute script, eight recovery moves for the ways rounds go wrong (blank, wrong approach, finished early, pushback, a surprise fundamentals question, a design too big for the time, a resume claim you can't defend, a failure story), bridging to your strengths, and five sentences to have ready.
signals: You freeze when a round goes off-script | You finish early and don't know what to do | The interviewer pushes back on a correct answer | You want a script you can rehearse
prereq: coding-out-loud

--- lesson
:::words
- **Steering**: shaping how the conversation goes (what you say next, what you offer) without dodging the question.
- **Recovery move**: a rehearsed response for a specific bad moment.
- **Bridge**: answering the question asked, then offering a related strength ("this connects to something I built; want me to go into it?").
:::

## The problem in plain words

Interviews go off-script: you go blank, your approach breaks at minute 25, you finish in 15 minutes, or the interviewer challenges a correct answer. Candidates who have a rehearsed move for each case keep scoring through it; others freeze. This page turns those moments into scripts.

:::eli5
Pilots don't improvise when an engine fails; they run a checklist they practised. Your checklists are the moves below.
:::

## The default script (45 minutes)

1. **Clarify (3–5 min)**: four questions (input domain, output contract, constraints that change the algorithm, one sharp question specific to the problem), then restate: "Given X, I return Y, optimising for Z. Is that right?" Write one or two examples including an edge case.
2. **Brute force out loud (2–3 min)** with its complexity, even if obviously slow.
3. **Optimise out loud (5–8 min)**: name the bottleneck and the trigger ("sorted input, so two pointers"), then get agreement: "My plan is…, O(n log n) time, O(n) space. Sound reasonable?"
4. **Code (15–20 min)**: narrate intent, not syntax; good names; handle edge cases as you go; never go silent for more than ~15 seconds.
5. **Dry run (5 min)**: "Let me trace this with our example." Then edge cases and complexity, unprompted.
6. **Improve**: offer directions and let them choose.

See [coding out loud](/learn/coding-out-loud) for the full round.

## Eight recovery moves

| When this happens | Do this |
|---|---|
| **You have no idea** | Run a ladder out loud: smaller case by hand → relaxed version (drop a constraint) → full brute force → name the shape ("feels like a graph") → a precise ask: "I've tried A and B; the DP state is where I'm stuck. Am I on a productive track?" |
| **Your approach breaks at minute 25** | Say it first: "This breaks when X; rather than patch it, the right structure is Y. Can I take two minutes?" Self-correction scores; being caught doesn't. |
| **You finish in 15 minutes** | Drive: "Three directions: O(n), input that doesn't fit in memory, or concurrent. Which is most interesting?" |
| **Pushback on a correct answer** | Don't fold or dig in: "I believe it's correct because [invariant]; let me trace the case you're worried about." |
| **A fundamentals question mid-round** ("what's a deadlock?") | Three layers: one-line definition → mechanism → where you've met it. |
| **A design too big for the time** | Scope out loud: "I'll spend most of the time on the read path, where the scale problem is, and sketch the rest." |
| **A resume claim you can't fully defend** | Narrow it at once: "To be precise, what I built was the narrower part…" Never bluff a number. See [defending your resume](/learn/resume-defence). |
| **A failure or conflict story** | Real failure with a consequence; ownership without self-punishment; a structural change as the lesson; never blame people. |

## Bridging to your strengths

Answer the question fully first; then bridge: "This connects to a caching layer I built: want me to go into it?" Prepare 5–8 bridges from common topics (caching, databases, scale, frontend, reliability, ML) to your best stories. Accessibility is a strong bridge that few candidates use.

## Five sentences to have ready

1. "Let me restate to make sure I have it: given X, return Y, optimising for Z. Right?"
2. "My plan is [approach], O(…) time and O(…) space. Does that sound reasonable?"
3. "I'm stuck on [specific thing]; I've ruled out A and B because… Am I on a productive track?"
4. "I've realised this breaks when X; the right structure is Y. Can I take two minutes?"
5. "That's past what I've built; here's how I'd approach it and what I'd measure first."

--- revise
### Script
? First move in any coding round? :: Four clarifying questions, then restate the problem in one sentence.
? What sentence turns a monologue into collaboration? :: "My plan is…, with this complexity. Does that sound reasonable?"
? What do you say instead of "I'm done"? :: "Let me trace this with our example," then edge cases and complexity.

### Recovery
? What's the ladder when you have no idea? :: Smaller case → relaxed version → brute force → name the shape → precise ask.
? Your approach breaks at minute 25. What do you do? :: Say it first, explain why, propose the new structure, ask for two minutes.
? You finish early. What do you do? :: Offer two or three follow-up directions and let the interviewer choose.
? How do you handle pushback on a correct answer? :: Defend with the invariant and trace the worrying case.
? How do you answer a surprise fundamentals question? :: Definition, mechanism, where you've met it.

--- notes
## Default script
Clarify (4 Qs) + restate + examples.
Brute force + complexity.
Optimise: bottleneck → trigger → agreement.
Code: intent narration, names, edge cases, no >15 s silence.
Dry run + edge cases + complexity unprompted.
Improve: offer directions.
## Recovery moves
Blank: smaller → relaxed → brute → shape → precise ask.
Broken approach: self-correct first.
Early finish: drive follow-ups.
Pushback: invariant + trace.
Fundamentals: definition → mechanism → experience.
Big design: scope out loud.
Weak resume claim: narrow it.
Failure story: real, owned, structural lesson.
## Bridges
Answer first, then offer the bridge.

--- doubts
Q: Isn't steering manipulative?
A: No, as long as you answer what was asked first. Steering is offering directions and structure, which interviewers welcome as leadership.

Q: How many clarifying questions is too many?
A: Around four focused ones. Fewer looks impulsive; many more looks like stalling.

--- exercises
[say] You're 25 minutes in and realise your greedy approach fails on [3, 1, 3]. Say it.
A: "I've just realised greedy fails on 3, 1, 3: taking the local best blocks the better pair. Rather than patch it, I think this needs DP over the index with a take/skip choice. Can I take two minutes to restructure?"

[plan] Write your five bridges from common topics to your strongest stories.
A: Example shape: caching → "the cache layer that cut page latency"; databases → "the slow query I fixed with an index"; scale → "the ingestion service for many devices"; frontend → "lazy loading and accessibility work"; reliability → "cutting incident recovery time". Fill in your own projects and numbers.

--- pitfalls
- Going silent while thinking
- Saying "I'm done" without a dry run
- Defending a broken approach for ten minutes
- Bridging before answering the question

--- quiz
Q: You've solved the problem with 20 minutes left. Best move?
- Wait quietly
- *Offer follow-up directions and let the interviewer choose
- Ask to end early
- Start a new problem without asking
W: Extra time is a chance to show depth.

Q: The interviewer challenges your correct answer. Best response?
- Change your answer immediately
- Insist without explanation
- *Explain the invariant and trace the case they're worried about
- Ask for the solution
W: Evidence, not ego.

--- sources
- article :: A guide to structured interviewing :: Google re:Work :: https://rework.withgoogle.com/intl/en/guides/a-guide-to-structured-interviewing-for-better-hiring-practices
- article :: How to prepare for your SWE interview :: Hudson River Trading :: https://www.hudsonrivertrading.com/hrtbeat/interview-at-hrt/

=== resume-defence
blurb: Every line on your resume is a question waiting to be asked. How to audit each claim (can you go three levels deep?), show the arithmetic behind numbers, define your metrics, narrow over-stated verbs before you're asked, handle "we" vs "I", and answer the follow-ups interviewers use to test ownership.
signals: Your resume has numbers you can't fully explain | An interviewer asks "what exactly did you do?" | You wrote "architected" or "led" and were mid-level | You're preparing project deep dives
prereq: star-stories

--- lesson
:::words
- **Claim**: any statement on your resume (a number, a verb like "led", a technology).
- **Three levels deep**: being able to answer "how?", then "why that?", then "what went wrong / what would you change?".
- **Narrowing**: restating an over-broad claim precisely ("I owned the caching layer", not "I architected the platform").
:::

## The problem in plain words

Interviewers use your resume as a map of where to dig. A strong number you can't explain hurts more than no number, because it makes every other claim look doubtful. The fix is a written audit of every claim before interviews.

:::eli5
A shop window: everything displayed must be on the shelves inside. If a customer asks for the item in the window and you don't have it, they stop trusting the whole shop.
:::

## Audit every claim

For each bullet, write down:

1. **The probe** you'd expect ("A 99.9% cache hit rate is unusual: what happens on a cold key?").
2. **Your answer**, three levels deep: how it works, why you chose it, what broke or what you'd change.
3. **The arithmetic** behind any number (e.g. 200 GB/day is only about 2.3 MB/s, so the hard part is probably not throughput but something else, like fan-in from many sources).
4. **The metric's definition** (latency measured where? p50 or p99? before and after what change?).
5. **Your role** precisely (what you did vs the team).
6. **A verdict**: deep (defend it), true but needs narrowing, or thin (fix the wording or narrow it yourself before you're asked).

## Six moves

| Move | When | Example |
|---|---|---|
| Narrow | An over-broad verb | "Architected" → "I designed the ingestion service and the team built the rest with me" |
| Define the metric | A number without context | "The latency cut means p95 on that endpoint, from seconds to under one, measured in production for a week" |
| Show the arithmetic | Big-sounding numbers | Convert per day into per second; per device |
| Name the boundary | Questions beyond what you did | "That part another team owned; here's how I'd approach it" |
| Own the wording | A claim that reads bigger than reality | "That's imprecise of me; precisely, I…" |
| Trade up | A weak claim next to a strong one | Steer to the claim you can go deep on, after answering |

## "We" vs "I"

Interviewers score you, not the team. Say "we" for the project and "I" for your decisions and actions, and be ready for "what would have happened without you?".

## Common follow-ups

- "Why this design and not the obvious alternative?"
- "What was the hardest bug, and how did you find it?"
- "What would break at 10× the load?"
- "What would you do differently today?"
- "How did you measure that?"

--- revise
? What does "three levels deep" mean for a resume claim? :: How it works, why you chose it, what broke or what you'd change.
? What should you do with an over-stated verb like "architected"? :: Narrow it yourself, precisely, before you're asked.
? Why show the arithmetic behind a number? :: It proves understanding and reveals where the real difficulty was.
? How should you use "we" and "I"? :: "We" for the project, "I" for your own decisions and actions.

--- notes
## Audit per claim
Probe; answer 3 levels; arithmetic; metric definition; your role; verdict (deep / narrow / thin).
## Moves
Narrow; define the metric; show arithmetic; name the boundary; own the wording; trade up.
## We vs I
Project = we; decisions/actions = I.
## Follow-ups
Why not the alternative? Hardest bug? 10× load? Do differently? How measured?
## Rule
Never bluff a number; a volunteered correction costs one claim, being caught costs all.
## Remember
Three levels deep: how it works, why you chose it, what broke or what you'd change.
Narrow an over-stated verb ("architected") yourself, precisely, before you're asked.
Show the arithmetic behind a number: it proves understanding and shows where the difficulty was.
Define every metric you quote: what it counts, over what period, compared with what.
Name the boundary: what you owned and what another team or person did.
Prepare a 30-second and a 3-minute version of each project.
Trade up: if a claim is thin, steer to a stronger one you can defend.

--- doubts
Q: Should I remove numbers I can't fully explain?
A: Either learn the explanation or soften the claim. A smaller number you can defend beats a big one you can't.

Q: What if a project was mostly a team effort?
A: Describe the team's goal briefly and your part in detail. If your part was small, pick a different story where you drove decisions.

--- exercises
[fix] Rewrite: "Architected a platform processing 200 GB/day across 20 microservices."
A: "Designed the ingestion service (fan-in from a few thousand devices, about 2.3 MB/s sustained) and led its schema design; worked with three engineers who built the other services." Then be ready to explain why 20 services, and what you'd consolidate.

[plan] Audit one of your own resume bullets.
A: Write the probe, a three-level answer, the arithmetic, the metric definition, your role, and a verdict. If the verdict is "thin", rewrite the bullet now.

--- pitfalls
- Numbers you can't derive or define
- "Led" or "architected" with no explanation of scope
- Saying "we" for everything
- Bluffing beyond what you built

--- quiz
Q: An interviewer doubts a 99.9% cache hit rate on your resume. Best move?
- Insist it was 99.9%
- *Explain why it held (bounded key space, warm-up) and what happens on cold keys or restarts
- Change the subject
- Say you don't remember
W: Volunteer the reason before being walked to it.

Q: Which is a good "narrowing"?
- *"I designed the ingestion service; the team built the rest with me"
- "I did everything"
- "It was a team effort"
- "I can't talk about it"
W: Precise scope builds trust.

--- sources
- article :: How interviewers score you (re:Work structured interviewing) :: Google re:Work :: https://rework.withgoogle.com/intl/en/guides/a-guide-to-structured-interviewing-for-better-hiring-practices
- article :: Netflix senior engineer interview (reverse system design of your own work) :: Skillora :: https://skillora.ai/blog/netflix-senior-software-engineer-interview

=== mock-practice
blurb: Getting real value from mock interviews: who to practise with, matching the real format (timing, no autocomplete, talking out loud), scoring yourself before hearing feedback, a dimension-by-dimension rubric, writing one action per mock, and comparing your self-scores with real outcomes to calibrate.
signals: You've done many problems but never a timed mock | Your mocks always feel fine but real rounds don't | You don't know how to score yourself | You want to use the portal's AI mock room well
prereq: prep-timeline

--- lesson
:::words
- **Mock interview**: a practice round run like the real thing, with a person or an AI interviewer.
- **Rubric**: a list of things scored, each with what good looks like.
- **Calibration**: comparing your self-score with outside scores until they agree.
:::

## The problem in plain words

Solving problems alone trains knowledge. Interviews also test talking while thinking, managing time, and recovering under pressure, which only mocks train. And mocks only help if you score them honestly and change something afterwards.

:::eli5
Practising penalties alone in an empty stadium versus with a goalkeeper and a crowd: the kicks are the same, the pressure isn't.
:::

## Make mocks realistic

- **Same format**: 45 minutes, a new problem, a shared doc or plain editor with no autocomplete or running code (or the real tool if the company uses one).
- **Talk the whole time**; record it if you can.
- **Mix partners**: peers, senior engineers, paid services, and the portal's [AI mock room](/mock).
- **Cover every round type** you'll face: coding, design, behavioural, machine coding.

## Score before you hear anything

Feedback rewrites your memory of the round. In the ten minutes after a mock:

| Minute | Do |
|---|---|
| 0–2 | Write down what you actually said and did (quotes, variable names, how often the interviewer had to prompt you) |
| 2–8 | Score each dimension against those notes |
| 8–9 | Name the single weakest dimension |
| 9–10 | Write **one** action for next time |

Then hear the debrief, and append what you learn without editing your original scores.

## A rubric that matches real interviews

| Dimension | What good looks like |
|---|---|
| Clarifying | Asked the questions that change the algorithm; restated the problem |
| Approach | Brute force, then a reasoned optimisation, agreed before coding |
| Code | Correct, readable names, small helpers, edge cases handled |
| Testing | Traced an example unprompted; listed edge cases |
| Complexity | Stated time and space unprompted, correctly |
| Communication | Never silent for long; explained intent |
| Hints | Used hints well; asked precise questions when stuck |
| Time | Finished with time for follow-ups |

Score each 1–4; any 1 in correctness or communication caps the round at "no hire" no matter how good the rest was.

## Calibrate over time

Keep a log: date, problem type, your scores, the partner's verdict. When real interviews give feedback (some companies tell you the verdict), compare with your self-score; if you're consistently higher, lower your bar for "good".

--- revise
? Why score yourself before hearing feedback? :: Feedback rewrites your memory; your first score is the honest data.
? What do you write after each mock? :: Raw notes, scores per dimension, the weakest dimension, and one action.
? What makes a mock realistic? :: Same timing and tools, a new problem, talking throughout.
? What does calibration mean here? :: Comparing self-scores with outside verdicts until they agree.

--- notes
## Realism
45 min; new problem; plain editor; talk throughout; record.
Partners: peers, seniors, paid, AI mock room.
All round types.
## After each mock (10 min)
0–2 raw notes; 2–8 score; 8–9 weakest dimension; 9–10 one action.
Then debrief; append, don't edit.
## Rubric (1–4)
Clarifying; approach; code; testing; complexity; communication; hints; time.
A 1 in correctness/communication caps the round.
## Calibrate
Log scores vs verdicts; adjust your bar.
## Remember
Score yourself before hearing feedback: feedback rewrites your memory.
Realistic = same timing and tools, a new problem, talking throughout.
Calibration = compare self-scores with outside verdicts until they agree.
One action per mock: fix the weakest dimension next time, not everything at once.
Record the session: you will notice habits you can't hear while talking.

--- doubts
Q: How many mocks before a loop?
A: Enough that the format feels routine: often 8–15 across round types in the last month, more if you freeze under pressure.

Q: Are AI mocks as good as human ones?
A: They're great for volume, timing and structure, and always available. Add a few human mocks for realistic pressure and nuanced feedback.

--- exercises
[plan] Plan four weeks of mocks before an onsite.
A: Week 1: two coding mocks (one AI, one peer). Week 2: two coding + one design. Week 3: two coding + one design + one behavioural. Week 4: a full mock loop of four rounds in one day, then light review. Score every one and keep the log.

[say] Your mock partner says "that was great". What do you do?
A: Thank them, then compare with the scores you wrote first and ask one specific question: "Where did I lose the most time, and what would you have wanted me to say there?"

--- pitfalls
- Mocks with an IDE and autocomplete
- Reading the debrief before scoring
- Writing ten actions and doing none
- Never comparing self-scores with real outcomes

--- quiz
Q: When should you score your mock?
- After the debrief
- *Before hearing any feedback
- A week later
- Never
W: Feedback changes what you remember.

Q: How many actions should you write after a mock?
- Ten
- *One
- None
- One per dimension
W: One action you'll actually do.

--- sources
- article :: Google hiring process guide :: interviewing.io :: https://interviewing.io/guides/hiring-process/google
- article :: A guide to structured interviewing :: Google re:Work :: https://rework.withgoogle.com/intl/en/guides/a-guide-to-structured-interviewing-for-better-hiring-practices
