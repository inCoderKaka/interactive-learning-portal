=== amazon-process
blurb: Amazon's hiring process for SDE II and SDE III, India first: levels (SDE I = L4, SDE II = L5, SDE III = L6), the online assessment with its work-style survey, the phone screen, the loop of four 55-minute rounds with Leadership Principles in every round, the bar raiser, the debrief and the five-business-day outcome.
signals: You're applying to Amazon in Bengaluru, Hyderabad or Chennai | You got Amazon's online assessment | A recruiter mentions SDE II or L5 | Your loop includes a bar raiser
prereq: hiring-pipeline

--- lesson
:::words
- **SDE I, II, III**: Amazon's software development engineer levels, internally L4, L5, L6. SDE II is mid (≈ Google L4); SDE III is senior (≈ Google L5).
- **Leadership Principles (LPs)**: Amazon's 16 published values; every round asks about some of them.
- **Bar raiser (BR)**: a trained interviewer from outside the hiring team who guards the bar and leads the debrief.
- **Livecode / Bluescape**: Amazon's tools for coding and system design in virtual interviews.
- **Debrief**: the meeting after the loop where interviewers decide together.
:::

## The problem in plain words

Amazon's process is unusual in one way that catches many engineers: behaviour is scored in **every** round, not just one. Two or three Leadership Principle questions appear in coding and design rounds too. Strong coding with weak LP answers is one of the most common ways to fail at Amazon.

:::eli5
At most companies, the "how do you behave" exam is one paper. At Amazon, every paper has a section on it, and a special examiner from another school checks the whole result.
:::

## Levels

Amazon's level numbers sit one above Google's for the same rung: **SDE I (L4) = Google L3**, **SDE II (L5) = Google L4**, **SDE III (L6) = Google L5** (levels.fyi, November 2026). levels.fyi India medians: SDE II ≈ 65K USD, SDE III ≈ 135K USD. An ex-Amazon recruiter gives wide bands: L4 1–3 years, L5 3–10, L6 8–10+, because interview signal decides (reputable). Amazon publishes a dedicated SDE II prep page (official).

## The process (official SDE II page)

Application → **online assessment** → recruiter contact → **loop** → outcome "**within 5 business days**".

**The OA** has three parts: **two coding questions in 90 minutes**; **20 minutes of systems-design scenarios**; and an **8-minute multiple-choice Work Style Survey** tied to the Leadership Principles (official). interviewing.io notes Amazon "has been using OAs more broadly again", with conflicting reports on whether senior candidates get one (reputable).

**Phone screen** (when used): 30–40 minutes, usually one coding question in Livecode, where code isn't compiled (interviewing.io).

**The loop**: "four 55-minute interviews"; different interviewers assess different LPs; coding uses Livecode and system design uses Bluescape; expect "at least one systems design question" (official). interviewing.io describes 4–6 interviews: about three coding, one system design, one behavioural and one hiring-manager round, with a live pre-brief, asynchronous written feedback, then a live debrief; interviewers vote on a five-point scale from "Strongly Inclined" to "Strongly Not Inclined"; the whole process typically takes 4–8 weeks (reputable).

## India specifics

Bengaluru SDE-2 reports (2025, anecdotal): each round about 45 minutes of technical work (DSA, LLD or HLD) plus about 15 minutes of two LPs; for example Round 2 LLD plus LPs, Round 3 HLD plus LPs, Round 4 bar raiser (DSA plus deep LPs). **India SDE-2 loops commonly include a separate low-level design round**: prompts reported include a file filter by size and extension, a meeting-room reservation system, bus ticket booking, a school management system and an employee-ratings system. A Hyderabad candidate described an in-person day at the campus and a separate virtual bar raiser round.

Amazon publishes an in-person interview preparation page (bring government ID; a "Candidate Concierge" team manages the day), so in-person loops happen; there's no official company-wide policy on in-person versus virtual (official, plus anecdotal reports both ways).

## Hiring climate

Amazon cut up to about 1,500 India roles in late 2025 and 500–700 in India in early 2026, with tech and HR hit hardest (reputable, Inc42), while continuing "hiring in key strategic areas". Expect selective hiring and keep parallel processes running.

## AI rule

Amazon's February 2025 guidance: using generative AI during interviews unless explicitly permitted "may result in disqualification"; recruiters watch for typing while answering, reading responses and reacting to on-screen output (official, as reported).

--- revise
### Levels
? Amazon SDE II and SDE III map to which Google levels? :: SDE II (L5) ≈ Google L4; SDE III (L6) ≈ Google L5.
? Why are Amazon's year bands so wide? :: Interview signal decides the level (L5 spans 3–10 years).

### Process
? Three parts of Amazon's SDE II OA? :: Two coding questions in 90 minutes, 20 minutes of system-design scenarios, an 8-minute Work Style Survey.
? Amazon's loop per its official page? :: Four 55-minute interviews, LPs assessed by different interviewers, at least one system design question.
? When does Amazon communicate the outcome? :: Within 5 business days of the loop.
? Amazon's interviewer voting scale? :: Five points, from Strongly Inclined to Strongly Not Inclined (reported).

### India
? What extra round do India SDE-2 loops commonly include? :: A low-level design round.
? Typical India round split? :: About 45 minutes technical plus 15 minutes of two LPs.
? Amazon's AI rule? :: GenAI use without permission may lead to disqualification (Feb 2025).

--- notes
## Levels
SDE I (L4) ≈ G-L3
SDE II (L5) ≈ G-L4
SDE III (L6) ≈ G-L5. India SDE II ≈ 65K, SDE III ≈ 135K USD (levels.fyi). Bands: L4 1–3 y, L5 3–10, L6 8–10+.
## Process (official)
OA: 2 coding / 90 min + 20 min design scenarios + 8-min Work Style Survey → recruiter → loop: 4 × 55 min, LPs split, Livecode + Bluescape, ≥1 design → outcome ≤5 business days.
## interviewing.io
Phone screen 30–40 min (1 question, no compile). Loop 4–6: ~3 coding, 1 design, 1 behavioural, 1 HM. Pre-brief → async feedback → debrief. 5-point vote. 4–8 weeks.
## India
45 min tech + 15 min LPs per round; LLD round common (file filter, meeting rooms, bus booking, school management, ratings); BR may be separate and virtual.
In-person page exists (ID, Candidate Concierge); no company-wide policy.
## Climate and AI
India cuts late 2025–early 2026; selective hiring. GenAI in interview → possible disqualification.

--- doubts
Q: Is Amazon's OA the same for SDE II and SDE III?
A: The official SDE II page describes the three-part OA. interviewing.io reports conflicting accounts of whether senior candidates get one; ask your recruiter.

Q: Is the Work Style Survey pass/fail?
A: Amazon doesn't publish a key. Answer honestly and consistently; it's tied to the Leadership Principles, so knowing them helps you understand what it's looking for.

Q: Can I interview for several Amazon teams?
A: interviewing.io reports many candidates are matched after the loop, can run multiple teams at once, and may be routed elsewhere with one or two extra rounds. Ask the recruiter.

--- exercises
[plan] Plan the 90-minute OA.
A: Read both problems (3 minutes); solve the easier first and submit a working version (about 35 minutes); then the second (about 40 minutes), getting a passing version before optimising; use the last minutes to make sure both have submissions and check edge cases. Then the design scenarios and the survey, answered consistently with the LPs.

[choose] Your Bengaluru SDE-2 loop lists "Round 2: LLD". What do you prepare?
A: Object-oriented design with working core code: entities, relationships, interfaces at change points, validation, and the flows for prompts like meeting-room booking or file filtering, plus two LP stories for the round's last 15 minutes. See [Object-oriented design and machine-coding rounds](/learn/lld-machine-coding).

[say] Ask the recruiter about the loop.
A: Suggested wording (not from a source): "Could you share the round list for my loop: how many coding, design and LLD rounds, whether it's virtual or in person, and which level it's calibrated for? I'll assume no AI tools in any round."

--- pitfalls
- Preparing coding only and treating LPs as an afterthought
- Skipping LLD for India SDE-2 loops
- Using AI tools in any round
- Writing pseudocode (Amazon says it's not accepted)
- Not keeping other processes alive during selective hiring

--- quiz
Q: Amazon SDE II is roughly equivalent to…
- *Google L4
- Google L5
- Google L3
- Google L6
W: Amazon's level numbers are one higher than Google's.

Q: Which is part of Amazon's official SDE II online assessment?
- A take-home project
- *An 8-minute Work Style Survey tied to the Leadership Principles
- A personality video
- A typing test
W: Plus two coding questions and design scenarios.

Q: In India SDE-2 loops, what extra round is commonly reported?
- A sales pitch
- *A low-level design round
- A maths test
- A group discussion
W: For example a meeting-room booking or file-filter design.

--- sources
- article :: SDE II interview preparation :: Amazon :: https://atoz.amazon/en-us/jobs/hiring-process/interview-prep/software-development-engineer-ii
- article :: Amazon hiring process guide :: interviewing.io :: https://interviewing.io/guides/hiring-process/amazon
- article :: Amazon SDE-2 Bangalore interview experience (July 2025) :: LeetCode Discuss :: https://leetcode.com/discuss/post/7009755/amazon-sde-2-bangalore-4-yoe-july-2025-o-o826/
- article :: Amazon cuts up to 1,500 jobs in India :: Inc42 :: https://inc42.com/buzz/exclusive-amazon-cuts-upto-1500-jobs-in-india-in-restructuring-drive/

=== amazon-lps
blurb: Amazon's Leadership Principles and bar raiser: all 16 principles, how each interviewer is assigned some, two or three past-behaviour questions per round, STAR with metrics, the "dive deep" follow-ups, real failures, no criticism of past managers, and what the bar raiser does (and whether they can veto).
signals: Your Amazon loop is scheduled | You're preparing LP stories | You were told a bar raiser will interview you | You were rejected on behavioural despite strong coding
prereq: amazon-process

--- lesson
:::words
- **Leadership Principles (LPs)**: Amazon's 16 values; interviews are mapped to them.
- **Bar raiser (BR)**: a trained interviewer outside the hiring team, a "steward" of the LPs who assesses long-term fit and leads the debrief.
- **Dive deep**: repeated follow-up questions ("what exactly did you do?", "what were the numbers?") testing whether a story holds up.
:::

## The problem in plain words

Amazon is "more likely to downlevel or reject you solely based on behavioral"; weak LP answers are almost always a no-hire, while strong LPs can offset borderline technical rounds (interviewing.io, reputable). Treating the behavioural part as lip service is "one of the most common mistakes". The good news: the principles are published, and preparation pays off directly.

:::eli5
Amazon gives you the 16 questions in advance, roughly. Most candidates still turn up with one vague story. Turn up with real, detailed stories for each, and you're ahead of most.
:::

## The 16 Leadership Principles (official)

1. Customer Obsession · 2. Ownership · 3. Invent and Simplify · 4. Are Right, A Lot · 5. Learn and Be Curious · 6. Hire and Develop the Best · 7. Insist on the Highest Standards · 8. Think Big · 9. Bias for Action · 10. Frugality · 11. Earn Trust · 12. Dive Deep · 13. Have Backbone; Disagree and Commit · 14. Deliver Results · 15. Strive to be Earth's Best Employer · 16. Success and Scale Bring Broad Responsibility.

## How LPs are tested (official SDE II page)

- "Non-technical competencies are based on the Leadership Principles, and different interviewers evaluate different ones."
- Each interviewer typically asks **two or three questions** about past successes or challenges, "because past behavior is an indicator of future success".
- "We won't ask brain teasers."
- Use **STAR**, include **metrics**, and cover risks, failures and growth.

interviewing.io (reputable): about a 50% chance of one or two LP questions in the phone screen; LP questions expected in coding rounds; one or two likely in system design; the behavioural round covers technical problem solving, learning and failure, getting business work done, interpersonal conflict, and ambiguity.

## What Amazon's bar raisers say (official, 2024)

- Prepare "**one or two work anecdotes that are relevant to each**" LP and end every story with a result.
- Show "what you've learned from a failure"; "**Always be honest about your own mistakes**".
- **Avoid oversharing negative details about past managers or colleagues**: it loses trust.
- Ask the questions you actually want answered.

interviewing.io's Amazon behavioural guide adds: Amazon wants people "vocally self-critical, even when doing so is awkward"; pick real losses; state conflicts in the first seconds; if you lost a disagreement, show you voiced objections then committed; and "**no answer is often better than a bad answer**" (reputable).

## The dive deep

Expect three or four levels of follow-up: "what was your exact contribution?", "what were the numbers before and after?", "what did the data show?", "what would you do differently?", "what did the customer say?". India 2025 reports describe bar-raiser rounds with "heavy behavioral questioning to test clarity, judgment, and ownership depth" and say "superficial LP answers won't cut it" (anecdotal). Know every number in your stories.

## The bar raiser

- Amazon describes bar raisers as "an objective third party", not associated with the hiring team, acting as a "steward" of the LPs; they assess long-term success, make sure every loop member takes part in the discussion, coach hiring managers and write feedback; they're nominated and trained, usually from outside the hiring org; the programme started in **1999**; the goal is that each hire is "**better than 50 percent of people currently in similar roles**" (official, 2019). Amazon mentions more than 3,600 bar raisers (official snippet).
- In August 2024 Amazon **reinstated bar raisers for SDE-1** loops (Fortune, reputable).
- **Veto**: interviewing.io says the BR and hiring manager are the only interviewers with formal veto power; a self-identified BR on Blind says the veto exists but is rarely used; others describe consensus (mixed evidence). Fortune reports bar raisers ask the debrief "What does Amazon miss out on if we don't hire this person?".

## Building your LP story bank

- 8–10 strong stories, each tagged with 3–4 LPs; at least one or two per LP.
- Every story: a real situation, your specific actions and decisions, metrics, a result, and what you learned.
- Include real failures and a disagreement you lost.
- Rehearse the dive deep with a partner or the mock room: [practise Amazon's LP round](/mock?kind=behavioral&company=amazon).

--- revise
### Principles
? How many Leadership Principles does Amazon have? :: 16.
? How many LP questions per interviewer? :: Typically two or three.
? Why does Amazon ask past-behaviour questions? :: "Past behavior is an indicator of future success."
? Can weak LPs sink strong coding at Amazon? :: Yes; Amazon may downlevel or reject on behavioural alone.

### Bar raiser advice
? How many anecdotes per LP do bar raisers suggest? :: One or two.
? What do bar raisers say about mistakes? :: Always be honest about your own mistakes and what you learned.
? What loses trust in Amazon interviews? :: Oversharing negative details about past managers or colleagues.
? What if you have no story for a principle? :: No answer is often better than a bad answer; offer an adjacent story.

### Bar raiser role
? What is a bar raiser? :: A trained outside interviewer, steward of the LPs, who leads the debrief.
? Bar raisers' hiring goal? :: Each hire better than 50% of people in similar roles.
? Does the bar raiser have a veto? :: Reported formal veto for BR and HM, rarely used; evidence is mixed.

--- notes
## 16 LPs
Customer Obsession
Ownership
Invent & Simplify
Are Right A Lot
Learn & Be Curious
Hire & Develop the Best
Highest Standards
Think Big
Bias for Action
Frugality
Earn Trust
Dive Deep
Backbone; Disagree & Commit
Deliver Results
Earth's Best Employer
Success & Scale → Responsibility.
## Testing (official)
Different interviewers, different LPs; 2–3 past-behaviour questions each; STAR + metrics + failures; no brain teasers.
LPs in phone screen (~50%), coding rounds, design (1–2), behavioural (5 categories).
## Bar raiser tips (2024)
1–2 anecdotes per LP
results
honest mistakes
no negativity about managers
ask real questions.
"Vocally self-critical"
conflict in first seconds
lost → committed
no answer > bad answer.
## Dive deep
3–4 follow-ups: your part, numbers, data, what differently, customer. Know every number.
## BR
Outside, trained, steward; since 1999; >50% of peers bar; >3,600 BRs. Reinstated for SDE-1 (Aug 2024).
Veto: BR + HM formal (interviewing.io), rarely used (Blind).
## Bank
8–10 stories × 3–4 LPs; failures; lost disagreement; rehearse dive deep.

--- doubts
Q: Do I need a separate story for every principle?
A: No: most stories show three or four principles. Eight to ten strong stories, each tagged, usually cover all 16, with one or two per principle as bar raisers suggest.

Q: Can I reuse a story in two rounds?
A: Reusing a story about twice is generally fine (Blind consensus); if asked the same thing twice, say so and let the interviewer choose. Different interviewers often probe different principles.

Q: How detailed should my numbers be?
A: Specific enough to survive follow-ups: before and after values, scale, timeline, money or customers affected. Round numbers are fine if honest ("about 40%"), but know them.

--- exercises
[plan] Tag one story with the LPs it shows: "I noticed checkout failures during a sale, traced them to retries, and led a fix across two teams."
A: Customer Obsession (lost orders), Dive Deep (traced the root cause in logs), Ownership (took it on beyond my task), Deliver Results (failures down and sustained). Prepare the numbers for each and one thing you'd do differently.

[say] Answer "Tell me about a time you disagreed with your manager" for Have Backbone; Disagree and Commit, where you lost.
A: Suggested wording (not from a source): "My manager wanted to launch a feature to all users before a holiday sale. I disagreed: our load test showed the database would saturate at 70% of expected traffic. I showed him the data and proposed a 10% launch. He decided to launch fully because of a commercial commitment. I committed: I added a kill switch, extra monitoring and an on-call plan. Traffic spiked, we hit the limit, used the kill switch within minutes, and relaunched at 30% the next day. Afterwards we agreed load tests would gate major launches."

[fix] Improve this LP answer: "We had a problem, we worked hard as a team and fixed it, and the customer was happy."
A: Add the situation with numbers, your specific actions and decisions ("I…"), the data you used, a measurable result, and a reflection. Amazon's bar raisers probe exactly what's missing here.

--- pitfalls
- Treating LPs as lip service
- Stories without numbers that collapse under dive deep
- "We" with no clear personal contribution
- Failure stories that are secretly successes
- Criticising past managers
- Inventing stories to fit a principle

--- quiz
Q: According to interviewing.io, can Amazon reject you on behavioural alone?
- No, coding decides
- *Yes; weak LPs are almost always a no-hire
- Only for managers
- Only at SDE I
W: Strong LPs can offset borderline technicals.

Q: What did Amazon's bar raisers advise in 2024?
- Prepare one generic story
- *One or two work anecdotes relevant to each LP, ending with a result
- Avoid failures
- Criticise poor managers
W: And be honest about your own mistakes.

Q: Amazon's bar raiser goal is that each hire is…
- The best ever
- *Better than 50% of people currently in similar roles
- Cheaper than average
- From a top college
W: Per About Amazon.

--- sources
- article :: Amazon Leadership Principles :: Amazon :: https://atoz.amazon/en-us/discover/leadership-principles
- article :: 8 interview tips from Amazon bar raisers (2024) :: About Amazon :: https://www.aboutamazon.com/news/workplace/amazon-job-interview-questions-tips-bar-raisers
- article :: Exploring Amazon's unique interview process :: About Amazon :: https://www.aboutamazon.com/news/workplace/how-amazon-hires
- article :: Amazon behavioral interview guide :: interviewing.io :: https://interviewing.io/guides/amazon-behavioral-interview/
- article :: Amazon bar raisers return for entry-level hiring (2024) :: Fortune :: https://fortune.com/2024/08/07/amazon-bar-raisers-entry-level-interview-hiring-procedure/

=== amazon-rounds
blurb: Amazon's technical rounds: coding that must be syntactically correct (no pseudocode), well tested and complexity-aware; system design judged on practicality, reliability and scalability; India's LLD round; the writing culture behind six-page memos; and how to fit 45 minutes of technical work plus 15 minutes of LPs into each round.
signals: You're practising for Amazon's coding or design rounds | Your India loop has LLD | You're told to use Livecode | You keep running out of time in mixed rounds
prereq: amazon-lps

--- lesson
:::words
- **Livecode**: Amazon's shared coding tool; code isn't compiled in screens.
- **Bluescape**: Amazon's virtual whiteboard for system design.
- **Pseudocode**: code-like notes that wouldn't run; Amazon says it's not accepted.
- **Six-page memo**: Amazon's narrative document format, read silently at the start of meetings instead of slides.
:::

## The problem in plain words

Amazon's technical bar is high but conventional: real, correct code and practical designs. What makes Amazon rounds tricky is the clock, because each round shares time with Leadership Principle questions, and the standard for code is "would this work", not "is the idea right".

:::eli5
Amazon's coding round is a driving test where the car must actually move: describing how you'd drive doesn't count.
:::

## Coding (official SDE II page)

- Code must be "**syntactically correct**… **pseudocode is not accepted**".
- It should be "**scalable, robust, and well-tested**", handling **edge cases and bad input**, and you should discuss **runtime complexity**.
- Practise **without an IDE** and in Livecode.

interviewing.io: the phone screen is usually one question in Livecode, uncompiled (reputable).

## System design (official)

Objectives: **practicality, accuracy, efficiency, reliability, optimisation, scalability**. Ask questions to validate and complete the design. Expect "at least one systems design question" in the loop. LPs (often Customer Obsession, Dive Deep, Insist on the Highest Standards) also appear in design rounds.

## LLD in India

India SDE-2 loops commonly include a separate low-level design round (anecdotal reports): file filter by size and extension, meeting-room reservation, bus ticket booking, school management, employee ratings. A Hyderabad candidate was rejected after being unprepared for an LLD (school management system). Prepare class design plus core code (see [OOD and machine coding](/learn/lld-machine-coding)).

## Time in a mixed round

With about 45 minutes of technical work and 15 minutes of LPs per round (India reports), plan:

| Minutes | Do |
|---|---|
| 0–2 | Hello; agree the plan |
| 2–15 | LP questions (sometimes at the start, sometimes the end) |
| 15–55 | Technical: clarify, approach, code or design, test |
| 55–60 | Your questions |

Keep LP answers to 2–3 minutes plus follow-ups, so the technical part isn't squeezed.

## Writing culture

Amazon is known for narrative documents: Bezos banned PowerPoint in favour of "narratively structured six-page memos" read silently at the start of meetings (2004 email; 2017 shareholder letter; reputable). It's not an interview round, but clear written and spoken explanation is valued; in design rounds, structured explanation helps.

## Mistakes

- Writing pseudocode or skipping tests and edge cases.
- Running out of time because LP answers ramble.
- Not preparing LLD for India loops.
- In design, not asking validating questions.

--- revise
### Coding
? Does Amazon accept pseudocode? :: No; code must be syntactically correct.
? Three coding expectations from Amazon's page? :: Scalable, robust, well-tested; edge cases and bad input; complexity discussed.
? Where does Amazon's coding happen? :: Livecode (uncompiled in screens); practise without an IDE.

### Design
? Amazon's system design objectives? :: Practicality, accuracy, efficiency, reliability, optimisation, scalability.
? Which LPs often show up in design rounds? :: Customer Obsession, Dive Deep, Highest Standards.

### India and time
? Reported India LLD prompts? :: File filter, meeting-room reservation, bus booking, school management, employee ratings.
? Time split in an India round? :: About 45 minutes technical plus 15 minutes of LPs.
? How long should LP answers be in a mixed round? :: About 2–3 minutes plus follow-ups.

--- notes
## Coding (official)
Syntactically correct; no pseudocode
scalable, robust, well-tested
edge cases + bad input
complexity
no IDE; Livecode.
## Design (official)
Practicality, accuracy, efficiency, reliability, optimisation, scalability
validate with questions
≥1 design question per loop
LPs inside.
## India LLD
File filter
meeting rooms
bus booking
school management
ratings. Hyderabad rejection for unprepared LLD.
## Mixed round
~45 technical + ~15 LPs; LP answers 2–3 min.
## Culture
Six-page memos instead of slides (Bezos 2004; 2017 letter).
## Mistakes
Pseudocode
no tests
rambling LPs
no LLD prep
no validating questions.

--- doubts
Q: Will Amazon run my code?
A: In screens, Livecode code is usually not compiled; you're expected to write correct code anyway and test it by hand. Write it as if it will be run.

Q: Is Amazon's design round different from Google's?
A: The structure is similar, but Amazon emphasises practicality and operational excellence (reliability, monitoring) and mixes in LP questions. Expect "how would you know it's broken?" follow-ups.

Q: What language should I use?
A: Any mainstream language you know well; the requirement is correct syntax, so pick your strongest.

--- exercises
[fix] A candidate writes "for each item: if valid then add to result" in an Amazon coding round. What's wrong and what should they do?
A: That's pseudocode, which Amazon says isn't accepted. Write real code in your language, handle bad input and edge cases, state the complexity and test by hand.

[plan] Your Amazon round has two LP questions first, then a design. How do you protect design time?
A: Answer each LP in about 2–3 minutes with STAR and numbers, respond to follow-ups crisply, then move to design by minute 15: requirements, estimates, design, reliability and scaling, with validating questions.

[choose] Your India SDE-2 loop: DSA, LLD, HLD and bar raiser. Which round is most often under-prepared, according to reports?
A: LLD: a Hyderabad candidate was rejected after being unprepared for a school management LLD. Prepare class design plus working core code.

--- pitfalls
- Pseudocode
- No edge cases or bad-input handling
- Long LP answers squeezing technical time
- No LLD preparation for India loops
- Designs without reliability or monitoring

--- quiz
Q: What does Amazon say about pseudocode in coding rounds?
- It's preferred
- *It's not accepted; code must be syntactically correct
- It's optional
- Only in the OA
W: Per the official SDE II prep page.

Q: Which is one of Amazon's system design objectives?
- Novelty
- *Reliability
- Lines of code
- Use of microservices
W: Along with practicality, accuracy, efficiency, optimisation and scalability.

Q: Amazon's writing culture is known for…
- Slide decks
- *Six-page narrative memos read at the start of meetings
- Tweets
- Diagrams only
W: Clear structured explanation is valued.

--- sources
- article :: SDE II interview preparation :: Amazon :: https://atoz.amazon/en-us/jobs/hiring-process/interview-prep/software-development-engineer-ii
- article :: Amazon hiring process guide :: interviewing.io :: https://interviewing.io/guides/hiring-process/amazon
- article :: What Jeff Bezos learned from requiring six-page memos (2018) :: CNBC :: https://www.cnbc.com/2018/04/23/what-jeff-bezos-learned-from-requiring-6-page-memos-at-amazon.html
- article :: Amazon SDE-2 India interview experience :: LeetCode Discuss :: https://leetcode.com/discuss/post/8312943/amazon-sde-2-india-interview-experience-a2s2q/

=== amazon-ml-offers
blurb: Amazon Applied Scientist and ML loops (ML breadth, ML depth on your projects, science or ML system design, coding, LPs, often a science bar raiser), downlevels on behavioural signal, team routing, offers (5/15/40/40 vesting, sign-on bonus, base cap) and negotiation.
signals: You're applying as an Applied Scientist or ML engineer at Amazon | Amazon offered a lower level | You're comparing an Amazon offer | The recruiter says base can't move
prereq: amazon-rounds

--- lesson
:::words
- **Applied Scientist (AS)**: Amazon's ML research-and-build role, with its own loop.
- **ML breadth**: rapid fundamentals across ML. **ML depth**: an end-to-end deep dive into your own project.
- **Sign-on bonus**: Amazon's cash bonus paid over years one and two.
- **Base cap**: an upper limit on base salary (US).
:::

## The problem in plain words

Amazon's ML loops add science rounds to coding and LPs, and Amazon's offers have an unusual shape: stock that vests late, offset by cash early. Knowing both avoids nasty surprises in the loop and in year three.

:::eli5
Amazon's offer is like a mango tree: little fruit in the first two years, so they give you a basket of mangoes (the sign-on bonus) to tide you over; most fruit comes in years three and four.
:::

## Applied Scientist and ML loops

Reports (anecdotal): "1 Science ML Breadth, 1 Science Depth, 1 Sys Design (team-specific), 1 coding and 1 Bar Raiser"; another "4 rounds of ML depth, ML breadth, and coding (60 mins each) and Amazon principles".
- **Breadth** covers overfitting and underfitting, covariance and PCA, and is often run by a bar raiser.
- **Depth** is an end-to-end deep dive into a past project with business impact; one went deep into transformer internals.
- "A lot of Leadership principles questions embedded."
- A senior Applied Scientist report included ML coding: NumPy logistic regression and a loss function.

Prepare: ML breadth (AI area), one or two projects you can defend completely (decisions, metrics, failures, deployment, business impact), ML system design (recommendation and ranking are common), and LPs. See [ML and AI engineer rounds](/learn/ml-rounds).

## Levels and team routing

- Amazon is "more likely to downlevel or reject you solely based on behavioral"; weak LPs are almost always a no-hire (interviewing.io).
- Upleveling is very rare (under 1%); downlevelling is common, especially after a weak first interview; raise the level before the recorded phone interview; if assigned below your experience, make the case with evidence, since recruiters sometimes miscount years (levels.fyi ex-Amazon recruiter, reputable).
- Many candidates are matched to a team after the loop and may be routed elsewhere with one or two extra rounds (interviewing.io).

## Offers

From the levels.fyi ex-Amazon recruiter guide (reputable):
- RSUs vest **5% / 15% / 40% / 40%** (year four paid semi-annually).
- A **sign-on bonus** paid over years one and two (year one larger), with **clawback** if you leave early; it's the **most flexible component**.
- **Base is capped** in the US; recruiters generally **can't match competitors with base**.
- Negotiate the **total compensation** number and let the recruiter rebalance.
- Avoid giving an exact number early; wait until you know your level; **level can't be negotiated at the end**.

levels.fyi notes that dividing the grant by four overstates Amazon's year-one and year-two stock (anecdotal). Compare offers year by year (see [Reading an offer](/learn/offer-anatomy)).

## India notes

Amazon India roles saw cuts in late 2025 and early 2026 while hiring continued in strategic areas (reputable). Notice periods and buyouts follow India norms (see [India offer-stage norms](/learn/india-offer-norms)).

--- revise
### ML loops
? Amazon AS loop shape (reported)? :: ML breadth, ML depth, science/ML system design, coding, bar raiser, with LPs throughout.
? What does the depth round cover? :: An end-to-end deep dive into your own project with business impact.
? ML coding reported at Amazon? :: NumPy logistic regression and a loss function (senior AS).

### Levels
? Can Amazon downlevel on behavioural signal alone? :: Yes.
? How common is upleveling at Amazon? :: Very rare (under 1%).
? When should you raise the level question at Amazon? :: Before the recorded phone interview.

### Offers
? Amazon RSU vesting? :: 5/15/40/40 over four years.
? Most flexible Amazon offer component? :: The sign-on bonus (years one and two).
? Can Amazon recruiters match competitors with base? :: Generally no; base is capped (US).
? What can't be negotiated at the end? :: The level.

--- notes
## AS/ML loop (anecdotal)
Breadth (overfitting, PCA; often BR)
depth (own project, impact; transformers possible)
science/ML design
coding
LPs embedded. Senior AS: NumPy logistic regression + loss.
## Levels
Downlevel/reject on behavioural alone (interviewing.io). Uplevel <1%; downlevel common; raise level before phone interview; fix miscounted years (ex-recruiter).
Post-loop team match; reroute with 1–2 extra rounds.
## Offers (ex-recruiter)
RSUs 5/15/40/40
sign-on years 1–2 (clawback; most flexible)
US base cap; no base matching
negotiate TC
no early number
level fixed at end.
Grant ÷ 4 overstates early stock.
## India
Cuts late 2025–early 2026; strategic hiring continues. India notice/buyout norms apply.

--- doubts
Q: Is an Applied Scientist role harder to get than SDE?
A: Different, not simply harder: it adds ML breadth and depth and a science design round, and the bar raiser may probe science. Strong ML depth on your own projects matters most.

Q: Why is Amazon's year-three pay often higher than year one's?
A: Back-loaded vesting: 40% of the grant vests in each of years three and four, while years one and two get only 5% and 15% plus the sign-on bonus.

Q: The recruiter says the offer is "at the top of the band". What now?
A: Ask about the sign-on bonus and stock instead of base, frame the ask as a total-compensation number with reasons, and accept that level won't change at this stage.

--- exercises
[estimate] An Amazon offer has a 4-year grant worth ₹80 L. How much vests in years one and two, and what must the sign-on bonus cover to keep pay smooth?
A: Year one 5% = ₹4 L; year two 15% = ₹12 L; years three and four 40% = ₹32 L each. To make years one and two closer to the later years, the sign-on bonus fills much of the ₹28 L and ₹20 L gaps against a ₹32 L stock year.

[say] Negotiate with Amazon when base can't move.
A: Suggested wording (not from a source): "I understand base is fixed at this level. My other offer is about ₹8 L higher in total. Could we close the gap through the sign-on bonus or additional RSUs? If we can, I'm ready to sign this week."

[plan] Prepare for the Applied Scientist depth round.
A: Choose one or two projects; for each write: problem and business goal, data and labels, baselines and why they failed, final model and why, offline metrics, online results, failures, deployment and monitoring, business impact, and what you'd change; rehearse three levels of follow-up.

--- pitfalls
- Weak LPs in a strong ML loop
- Shallow project deep dives
- Pushing base instead of sign-on and stock
- Comparing year-one totals with back-loaded vesting
- Trying to negotiate level at the end

--- quiz
Q: Amazon's RSU vesting schedule is…
- 25/25/25/25
- *5/15/40/40
- 33/33/22/12
- 100% in year one
W: Offset by a two-year sign-on bonus.

Q: What's the most flexible part of an Amazon offer?
- Base salary
- *The sign-on bonus
- The level
- Vesting schedule
W: Base is capped and rarely matched.

Q: Amazon Applied Scientist loops typically include…
- No coding
- *ML breadth, ML depth, science or ML design, coding and LPs
- Only behavioural
- A take-home only
W: Often with a bar raiser running a science round.

--- sources
- article :: Amazon salary negotiation (ex-recruiter) :: levels.fyi blog :: https://www.levels.fyi/blog/amazon-salary-negotiation.html
- article :: Amazon hiring process guide :: interviewing.io :: https://interviewing.io/guides/hiring-process/amazon
- article :: My Amazon Applied Science interview journey :: Medium :: https://medium.com/@ajinkya.pahinkar98/my-amazon-applied-science-interview-journey-f3eb1ed748a6
