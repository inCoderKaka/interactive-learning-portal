=== nvidia-guide
blurb: Nvidia's hiring for software and deep-learning engineers in Bengaluru, Hyderabad and Pune: IC levels, a hiring-manager-driven loop, practical C++ coding, GPU, parallelism and OS rounds, CUDA and from-scratch ML questions for DL roles, its five values (intellectual honesty above all), timelines and the late-2026 market.
signals: You're applying to Nvidia India | The role asks for C++ or CUDA | Your loop includes "GPU fundamentals" | You're a deep-learning engineer asked to implement attention or convolution
prereq: hiring-pipeline

--- lesson
:::words
- **IC1–IC7**: Nvidia's individual-contributor levels. IC2 is usually treated as mid, IC3 as senior.
- **CUDA**: Nvidia's programming model for running code on GPUs: you write "kernels" that thousands of GPU threads run in parallel.
- **GPU fundamentals**: how a GPU runs work: many simple cores, warps of threads, memory hierarchy (global, shared, registers), and why memory access patterns decide speed.
- **Hiring-manager-driven**: each team designs its own loop; there's no single company-wide format.
:::

## The problem in plain words

Nvidia is the strongest-growing big-tech employer in India in late 2026, but its loops vary by team because each hiring manager runs their own. Most teams want strong **C++**, practical coding rather than puzzles, and real understanding of **how hardware runs your code**.

:::eli5
Most companies test whether you can cook a good meal. Nvidia also asks how the stove works, because its whole business is building better stoves.
:::

## Levels

| Level | Rough match | US median total pay (levels.fyi, Nov 2026) |
|---|---|---|
| IC1 | New grad | ≈ 187K USD |
| IC2 | **Mid (Google L4)** | ≈ 222K |
| IC3 | **Senior (Google L5)** | ≈ 296K |
| IC4 | Staff-ish | ≈ 361K |

The mapping is an inference: Nvidia's recent pay is inflated by its share-price run-up, so mapping by pay overstates the level. levels.fyi shows no India figures for Nvidia. See [Levels across companies](/learn/level-map).

## Nvidia in India

About 10,000 India staff and a 12–18% headcount-growth target by 2027 are reported by a GCC (global capability centre) profile site, **unverified**. Mid-2026 postings list **Bengaluru, Hyderabad and Pune**. Of the companies on this page set, Nvidia is the main one still growing in India (inference from the layoff news elsewhere).

## The loop

Decentralised and driven by the hiring manager (interviewing.io, Exponent; prep sites):

1. Recruiter screen (sometimes skipped).
2. Online coding test or technical screen.
3. 1–2 technical screens.
4. Hiring-manager call: the first half tests fit, the **second half sells the team**.
5. Onsite (virtual or in person), several technical rounds.

India reports (2025, anecdotal): an online coding test, then multiple technical rounds on **DSA, system design, GPU fundamentals and parallelism**, plus OS topics (job scheduling, deadlocks, semaphores). A Bengaluru senior systems process took two months. Timelines in the sources range from 6–8 weeks to 2–3 months. One campus report gives a 7.8 CGPA cut-off.

### What the rounds look like

- **Coding**: 1–2 rounds, "practical and project-focused rather than puzzle-style"; **C++ is essential** in many teams. Know memory management, move semantics, smart pointers and the STL.
- **Domain rounds**: GPU architecture, parallel programming, OS internals (scheduling, synchronisation), sometimes computer architecture (caches, memory bandwidth).
- **System design** for senior roles.

## Deep-learning and ML roles

From candidate reports (anecdotal, 2025):
- Implement **convolution in CUDA**, then "optimize it based on GPU arch"; a CUDA question that doesn't need to run; GPU-utilisation optimisation.
- Implement from scratch: **dropout, batch norm, Adam, cross-entropy, LSTM/RNN/Transformer, multi-head self-attention**.
- Research deep dives on LLMs, diffusion and reinforcement learning.
- Some report "two LeetCode hards in 40 minutes".

A prep blog puts it bluntly: for DL and systems roles, "grinding LeetCode Top 150 is simply not enough" (low-authority source). Prepare with the AI chapters: [Multi-head attention](/learn/transformer-block) and [ML and AI engineer rounds](/learn/ml-rounds).

## Values

Nvidia's five core values (official Code of Conduct): **Innovation** ("Dream big, start small"; "Take risks, learn fast"), **Intellectual Honesty** (seek truth, learn from mistakes, share learnings), **Speed and Agility**, **Excellence and Determination**, **One Team** ("no politics and no hierarchy", teams formed around projects). There's **no dedicated culture round**; values are judged throughout.

**Intellectual honesty in practice** (inference): in a deep domain round, say "I don't know, but here's how I'd find out" instead of bluffing. Domain interviewers can tell.

## Common mistakes

- Preparing only LeetCode for a systems or DL role.
- Weak C++ (raw pointers everywhere, no idea of copy vs move).
- Bluffing in GPU or OS questions.
- Treating the hiring-manager call as small talk: half of it is assessment.
- Reviews also complain about inconsistent interviewers and feedback (anecdotal): keep other processes going.

## How to use this

- Ask the recruiter what the team builds and which domain rounds to expect.
- Revise C++, OS synchronisation ([Semaphores](/learn/sync-primitives), [Deadlock](/learn/deadlock)) and GPU basics.
- For DL roles, implement attention, batch norm and Adam in PyTorch/NumPy from memory.

--- revise
? Nvidia mid and senior levels (inference)? :: IC2 ≈ mid (Google L4), IC3 ≈ senior (Google L5).
? Why does pay-based level mapping mislead at Nvidia? :: The share-price run-up inflates pay, overstating the level.
? Who designs Nvidia's loop? :: Each hiring manager; it's decentralised.
? Which language matters most in many Nvidia teams? :: C++.
? What do Nvidia's hiring-manager calls do in the second half? :: Sell the team.
? Reported DL-role coding tasks? :: CUDA convolution then optimise for the GPU; implement dropout, batch norm, Adam, attention from scratch.
? Nvidia's five values? :: Innovation, Intellectual Honesty, Speed and Agility, Excellence and Determination, One Team.
? Is there a culture round at Nvidia? :: No; values are judged throughout.

--- notes
## Levels
IC2 ≈ L4
IC3 ≈ L5 (inference). US medians IC2 ≈ 222K, IC3 ≈ 296K USD. No India data.
## India
Bengaluru, Hyderabad, Pune; growing (unverified ~10k staff).
## Loop
Recruiter → OA/screen → 1–2 tech screens → HM (fit + sell) → onsite. Team-specific. 6 weeks–3 months.
Coding practical, C++. Domain: GPU, parallelism, OS (scheduling, deadlocks, semaphores), architecture.
## DL roles
CUDA conv + optimise; from-scratch dropout/BN/Adam/CE/RNN/Transformer/MHA; research deep dives.
## Values
Innovation
Intellectual Honesty
Speed & Agility
Excellence & Determination
One Team. No culture round.

--- doubts
Q: I don't know CUDA. Should I still apply for a software role at Nvidia?
A: Yes, if the team doesn't need it: many roles are tools, infrastructure, drivers or cloud software where C++ and systems knowledge matter more. Read the posting and ask the recruiter which domain rounds the team runs.

Q: How much ML theory does a non-ML Nvidia role need?
A: The sources don't say it's tested for non-ML roles. For deep-learning roles it's central.

--- exercises
[say] The interviewer asks why your matrix-multiply CUDA kernel is slow. Give a 30-second answer outline.
A: "First I'd check memory access: if threads in a warp read non-adjacent addresses, loads aren't coalesced and bandwidth collapses. The standard fix is tiling: each block loads tiles of A and B into shared memory, synchronises, and computes from shared memory, so each value is read from global memory once per tile instead of once per multiply. Then I'd check occupancy and bank conflicts with the profiler."

[plan] You're a 6-year C++ backend engineer applying to an Nvidia infrastructure team. List five topics to revise beyond DSA.
A: Modern C++ (RAII, smart pointers, move semantics, templates basics); OS synchronisation (mutexes, semaphores, condition variables, deadlock); memory hierarchy and caching; GPU basics (warps, shared memory, coalescing); one system design (a job scheduler or distributed build cache) at senior depth.

--- pitfalls
- Only LeetCode prep for a domain-heavy role
- Bluffing instead of saying "I don't know, here's how I'd find out"
- Ignoring the hiring-manager call
- Mapping levels by Nvidia's inflated pay

--- quiz
Q: Which Nvidia value matches "admit what you don't know and learn from mistakes"?
- Speed and Agility
- *Intellectual Honesty
- One Team
- Innovation
W: Intellectual Honesty: seek truth, learn from mistakes, share learnings.

Q: What's distinctive about Nvidia's loop compared with Google's?
- A hiring committee decides
- *Each hiring manager designs it, so it varies by team
- It is fully standardised
- It has no coding
W: The process is decentralised and HM-driven.

--- sources
- article :: Nvidia interview questions and process :: interviewing.io :: https://interviewing.io/nvidia-interview-questions
- article :: Nvidia interview process :: Exponent :: https://tryexponent.com/blog/nvidia-interview-process
- article :: Nvidia software engineer interview guide :: Exponent :: https://www.tryexponent.com/guides/nvidia-software-engineer-interview
- article :: Nvidia Code of Conduct (core values, PDF) :: Nvidia :: https://images.nvidia.com/aem-dam/en-zz/Solutions/about-us/NVIDIA-Code-of-Conduct-External.pdf
- article :: Culture at Nvidia :: Nvidia :: https://www.nvidia.com/en-gb/about-nvidia/culture-at-nvidia
- article :: Nvidia Deep Learning Algorithms Engineer interview reviews :: Glassdoor :: https://www.glassdoor.com/Interview/NVIDIA-Deep-Learning-Algorithms-Engineer-Interview-Questions-EI_IE7633.0,6_KO7,40.htm
- tool :: Nvidia software engineer pay by level :: levels.fyi :: https://www.levels.fyi/companies/nvidia/salaries/software-engineer.md

=== linkedin-guide
blurb: LinkedIn engineering hiring in Bengaluru: IC levels and India pay, the onsite (coding, an AI-enabled coding round on CoderPad, system design, craftsmanship and a host or hiring-manager round), LinkedIn's official AI-use rules, how the AI round is scored, the May 2026 layoffs and the common mistakes.
signals: You're applying to LinkedIn Bengaluru | Your loop has an "AI-enabled coding" round | You don't know what the "craftsmanship" round is | You're wondering whether you may use AI during the interview
prereq: hiring-pipeline

--- lesson
:::words
- **AI-enabled coding round**: a coding interview on CoderPad with an AI assistant panel; the AI can't edit your code, so you copy anything useful in yourself.
- **Craftsmanship round**: a conversation with two engineers about how you work: best practices, trade-offs, code quality. "Think of it as talking shop."
- **Host round**: LinkedIn's hiring-manager or leader round, focused on past experience.
:::

## The problem in plain words

LinkedIn is one of India's best-paying big-tech employers and among the first to put an **AI-assisted coding round** in its standard onsite. The round doesn't reward letting the AI solve the problem: it rewards owning the algorithm and **checking** the AI's output.

:::eli5
The AI round is like an open-book exam where the book sometimes has wrong answers. You get marks for knowing which pages to trust and for proving it.
:::

## Levels and pay

levels.fyi lists IC1–IC7 with US medians of about 147K (IC1), 248K (IC2), 313K (IC3) and 468K USD (IC4) but doesn't map them to titles. The usual titles are Software Engineer (mid, ≈ Google L4) and Senior Software Engineer (≈ Google L5); the exact IC number for "Senior" wasn't verified. LinkedIn ranks **#5 on levels.fyi's India software-engineer leaderboard** (median ≈ 111K USD, November 2026 snapshot).

## The loop

Phone screen, then an onsite of (Hello Interview, prep site; Blind and Glassdoor reports):
- **2 coding rounds, one of them AI-enabled**;
- **system design**;
- **craftsmanship** (two engineers, "how I work as an engineer");
- **host / hiring manager** round on past experience; a Staff candidate said it "did not feel like a standard behavioural round".

LinkedIn says its engineering interviews assess communication, coding, craftsmanship, design and architecture, or leadership (official, via a prep-site summary). One Senior+ candidate **failed the design round and still got an offer** (anecdotal), which suggests a holistic decision.

## The AI-enabled coding round

- CoderPad with an AI panel and a choice of models (Claude models are mentioned). The AI **cannot edit your code**.
- It **replaces one** traditional coding round. Problems are familiar patterns: LRU/LFU cache, intervals, structured data processing; Staff problems are design-flavoured.
- Reported scoring dimensions: **prompt quality, verification of AI output, production thinking (especially concurrency), communication**, on a 4-point scale with 3 as a pass (prep site).
- A recruiter and an interviewer both stressed you **cannot rely on the AI to come up with the algorithm** (anecdotal).

Tips from Hello Interview: get a working solution early to leave time for follow-ups; own the core logic and use the AI for boilerplate and tests; if you don't understand the AI's answer, say so and write it yourself; revise concurrency, locking and race conditions; keep talking.

## LinkedIn's official AI rules

From LinkedIn's "Responsible AI usage" page (official, © 2026):
- "Please do not use AI during live interviews unless the recruiting team has explicitly shared in advance."
- Use AI for coding or specialised assessments **only** if the interviewer or module explicitly says so.
- AI is fine for polishing your resume and for mock practice. "If you're ever unsure… ask your recruiter."
- Follow-up questions probe "your thinking, trade-offs made".

See [AI tools and in-person rounds](/learn/ai-tools-policy).

## The craftsmanship round

No official definition was found. Candidates describe it as assessing "how good you are at your craft. Best practices, how to weigh between solutions" (Blind, anecdotal). Prepare to discuss: how you review code, how you decide when code is good enough, testing strategy, how you handle tech debt, and a time you chose a simpler design on purpose.

## Market note

In **May 2026** LinkedIn cut about 5% of staff (over 600 in a WARN filing, about 875 in total) across engineering, marketing and product, despite 12% revenue growth (Business Today, GeekWire; reputable). Expect fewer openings and a high bar.

## How to use this

- Practise a medium problem with an AI assistant **as a checker**: you design the algorithm, the AI writes tests, you verify.
- Prepare craftsmanship stories (review, testing, tech debt, simplicity).
- Ask the recruiter which rounds use AI; never use it elsewhere.

--- revise
? LinkedIn's India pay rank on levels.fyi (Nov 2026)? :: #5, median ≈ 111K USD.
? LinkedIn onsite rounds? :: 2 coding (one AI-enabled), system design, craftsmanship, host/hiring manager.
? Can the AI edit your code in LinkedIn's AI round? :: No; you copy its output in yourself.
? Reported AI-round scoring dimensions? :: Prompt quality, verification of AI output, production thinking (concurrency), communication.
? LinkedIn's official rule for AI in live interviews? :: Not allowed unless the recruiting team said so in advance.
? What is the craftsmanship round? :: Talking shop with two engineers: best practices, trade-offs, code quality.

--- notes
## Levels
IC ladder; SWE ≈ L4, Senior ≈ L5 (exact IC unverified). India #5 (≈ 111K USD median).
## Loop
Phone screen → 2 coding (1 AI-enabled)
system design
craftsmanship
host/HM. Holistic (failed design + offer reported).
## AI round
CoderPad + AI panel, can't edit code; LRU/LFU, intervals, data processing. Scored: prompts, verification, production/concurrency, communication; 4-point, 3 = pass. Own the algorithm.
## Official AI rule
No AI in live interviews unless told in advance; OK for resume and mock prep; ask if unsure.
## Market
May 2026: ~5% cut.
## Prep
Practise a medium with an AI assistant as checker, not author
Prepare craftsmanship stories: review, testing, tech debt, simplicity
Ask which rounds use AI; never use it elsewhere
Revise concurrency, locking and race conditions
Get a working solution early to leave time for follow-ups

--- doubts
Q: Is it a bad sign to write the algorithm myself in the AI round?
A: No. Interviewers said you can't rely on the AI for the algorithm. Writing the core logic yourself and using the AI for tests or boilerplate is the recommended approach.

Q: Can I use AI in the system design round?
A: Not unless the recruiting team said so in advance (official rule).

--- exercises
[plan] You have 45 minutes in LinkedIn's AI round with an LFU cache problem. Plan your time and the AI's job.
A: 0–8 min: clarify, state the design (key → node map, frequency → list map, min-frequency pointer) and complexity yourself. 8–25: write the core get/put yourself, narrating. 25–35: ask the AI for edge-case tests (capacity 0, ties, repeated puts); run and read them critically, fixing any wrong expectations. 35–45: discuss thread safety (one lock vs striping) and production concerns.

[fix] A candidate pasted the AI's whole solution, ran it, and said "it works". What's wrong?
A: No ownership or verification: they didn't explain the algorithm, didn't check the AI's logic or edge cases, and can't answer follow-ups. The round scores verification and thinking, not whether code compiles.

--- pitfalls
- Letting the AI pick the algorithm
- Pasting AI output without reading and testing it
- Using AI in a round that didn't allow it
- Treating craftsmanship as small talk

--- quiz
Q: In LinkedIn's AI-enabled round, what earns the most credit?
- Pasting the AI's solution quickly
- *Owning the algorithm and verifying the AI's output
- Using the biggest model
- Avoiding the AI entirely
W: Interviewers stressed you can't rely on the AI for the algorithm.

Q: LinkedIn's official stance on AI in live interviews is…
- Always allowed
- *Not allowed unless the recruiting team explicitly said so in advance
- Allowed for design only
- Not mentioned
W: From its Responsible AI usage page.

--- sources
- article :: LinkedIn's AI-enabled coding interview :: Hello Interview :: https://www.hellointerview.com/blog/linkedin-ai-enabled-coding
- article :: Responsible AI usage in hiring :: LinkedIn Careers :: https://careers.linkedin.com/Howwehire/ai-usage
- article :: LinkedIn software engineer interview guide :: Interview Query :: https://www.interviewquery.com/guides/linkedin-software-engineer
- article :: What does the craftsmanship interview mean at LinkedIn? :: Blind :: https://www.teamblind.com/post/what-does-craftsmanship-interview-mean-at-linkedin-12r1gn6r
- article :: LinkedIn conducts fresh layoffs (2026) :: Business Today :: https://www.businesstoday.in/amp/technology/news/story/linkedin-conducts-fresh-layoffs-slashes-hundreds-of-engineering-and-marketing-roles-532470-2026-05-20
- tool :: India software engineer pay leaderboard :: levels.fyi :: https://www.levels.fyi/leaderboard/Software-Engineer/All-Levels/country/India/

=== salesforce-guide
blurb: Salesforce engineering hiring in Hyderabad and Bengaluru from its official Trailhead roadmap: the MTS ladder, five milestones (recruiter, hiring manager, HackerRank, a virtual technical loop with LLD and test automation, a mandatory in-person final), five competencies, baseline LLM/MCP/RAG knowledge, values framed as deliver, connect and grow, and the 2025–26 hiring freeze.
signals: You're applying to Salesforce India | Your title is SMTS or LMTS | You're told the final round is in person even for a remote role | You need to know how much GenAI a Salesforce SWE must know
prereq: hiring-pipeline

--- lesson
:::words
- **AMTS / MTS / SMTS / LMTS / PMTS**: Salesforce's ladder: Associate, Member, Senior, Lead and Principal Member of Technical Staff, then Architect.
- **Trailhead**: Salesforce's learning site; it hosts the official software-engineer interview roadmap.
- **MCP (Model Context Protocol)**: an open standard for connecting AI models to tools and data.
- **RAG (retrieval-augmented generation)**: an LLM answers using documents retrieved for the question.
:::

## The problem in plain words

Salesforce publishes one of the clearest official interview roadmaps in the industry, including a rule that **every candidate has an in-person final at a Salesforce office**, and it expects every software engineer to understand basic LLM concepts. The catch: engineering hiring has been nearly frozen since 2025.

:::eli5
Salesforce gives you the exam syllabus in advance, says exactly how many papers there are, and insists the last paper is taken in the exam hall, not at home.
:::

## Levels

AMTS → MTS → **SMTS** → **LMTS** → PMTS → Architect → Principal Architect. US medians (levels.fyi): MTS ≈ 216K, SMTS ≈ 269K, LMTS ≈ 310K USD. Mapping (inference): **SMTS ≈ Google L4 (mid)**, **LMTS ≈ Google L5 (senior)**. No India pay figures were found.

## The five milestones (official Trailhead roadmap)

1. **Recruiter Connect** (20–30 min, non-technical): know your "why Salesforce Engineering".
2. **Hiring Manager Connect** (30–45 min): discuss a project and its decisions; bring 3–5 STAR story buckets.
3. **HackerRank take-home**: timed, asynchronous; graded on correctness, clean code and efficiency.
4. **Virtual technical loop**: "multiple live video sessions" on coding, problem-solving and **low-level design**, system design (not all roles) and **quality and test automation**. **Camera must be on.**
5. **Final on-site**: half a day **in person**, technical and behavioural, including live coding or whiteboarding. "Every candidate, including remote roles, has an on-site at a Salesforce office," and Salesforce pays for travel.

Timeline (official): feedback within a few business days after the recruiter call; decisions after the loop and after the final each usually take 1–2 weeks. Interviewers may add or swap panel members depending on how it's going.

## The five competencies (official)

1. Algorithms and data structures
2. Coding proficiency
3. Problem-solving and LLD
4. System design / HLD
5. **Quality mindset and test automation**

Plus "a baseline understanding of **LLMs, MCP, RAG architectures and prompt techniques**" for all candidates (official). Revise [RAG](/learn/rag-pipeline) and [the agent loop and tool calling](/learn/agent-loop-tools) basics.

## Values

Salesforce's core values: **Trust** (#1), Customer Success, Innovation, Equality, Sustainability (official). The interview roadmap groups behavioural traits as:
- **How you deliver**: ownership, sound decisions, ambiguity.
- **How you connect**: communication, trust, influence, teamwork.
- **How you grow**: curiosity, challenging the status quo, customer success.

Story buckets to prepare (official): a complex technical challenge, driving innovation, cross-team collaboration, **quality and testing**, ambiguity. Use STAR **only for behavioural questions**; "Be the real you, not a polished performance." ("Ohana", the old "family" term, doesn't appear in the 2026 roadmap.)

## Official tips

Narrate decisions; treat your Q&A at the end as part of the interview; be honest about gaps; research the team's products.

## Market note

In February 2025 Marc Benioff said "we're not going to hire any new engineers this year", citing about 30% productivity gains from AI; engineering headcount has been "mostly flat" at about 15,000, and a later report says no new engineers were hired in FY2026 (The Register, Fortune; reputable). Openings exist but are scarce.

## How to use this

- Prepare a **testing story** and be ready to write tests in the loop: it's one of five competencies.
- Plan travel for the in-person final.
- Learn enough GenAI to explain RAG, MCP and prompting trade-offs in plain words.

--- revise
? Salesforce mid and senior titles (inference)? :: SMTS ≈ Google L4; LMTS ≈ Google L5.
? Salesforce's five milestones? :: Recruiter → hiring manager → HackerRank take-home → virtual technical loop → in-person final.
? Who gets an in-person final? :: Every candidate, including remote roles; Salesforce pays travel.
? Salesforce's five competencies? :: DSA, coding, problem-solving + LLD, system design, quality mindset + test automation.
? GenAI baseline Salesforce expects? :: LLMs, MCP, RAG architectures, prompt techniques.
? Salesforce's #1 value? :: Trust.
? Salesforce's three behavioural groupings? :: How you deliver, how you connect, how you grow.

--- notes
## Levels
AMTS
MTS
SMTS (≈ L4)
LMTS (≈ L5)
PMTS
Architect.
## Milestones (official)
Recruiter 20–30
HM 30–45 (3–5 STAR buckets)
HackerRank take-home
virtual loop (coding, LLD, HLD some roles, testing; camera on)
in-person half-day final. 1–2 weeks per decision.
## Competencies
DSA
coding
LLD
HLD
quality + test automation. + LLM/MCP/RAG/prompting baseline.
## Values
Trust
Customer Success
Innovation
Equality
Sustainability. Deliver / connect / grow.
## Market
2025–FY26 engineering hiring ~frozen (~15k engineers flat).

--- doubts
Q: Do I need system design for an SMTS role?
A: The roadmap says system design is "not all roles". Ask the recruiter; LLD and testing are always in the loop.

Q: Is the panel presentation part of the SWE loop?
A: The evidence for a panel case-study presentation comes mostly from Solutions Engineer roles, not software engineers.

--- exercises
[say] Explain RAG to a Salesforce interviewer in 20 seconds, including one trade-off.
A: "RAG means the model answers using documents we retrieve for the question, usually by embedding the question and searching a vector index, then putting the top passages in the prompt. It keeps answers grounded and current without retraining. The trade-off is that answer quality depends on retrieval: if the right passage isn't retrieved, the model can still answer confidently and wrongly."

[plan] Write the five story buckets Salesforce asks for, with one line each from your own career (use a placeholder example).
A: Complex technical challenge: migrated a 2 TB table online with zero downtime. Innovation: built a test-data generator the team adopted. Cross-team collaboration: aligned payments and risk teams on a shared API. Quality and testing: added contract tests that caught three breaking changes. Ambiguity: scoped a vague "make search better" request into measurable goals.

--- pitfalls
- No testing story for a loop where testing is a competency
- Using STAR for technical questions
- Not planning for the in-person final
- No GenAI vocabulary at all

--- quiz
Q: Which competency is explicit at Salesforce but rare elsewhere?
- Puzzles
- *Quality mindset and test automation
- Finance knowledge
- Frontend design
W: It's one of Salesforce's five official competencies.

Q: Who has an in-person final at Salesforce?
- Only senior candidates
- *Every candidate, including remote roles
- Only US candidates
- Nobody
W: The official roadmap says so, and Salesforce pays for travel.

--- sources
- article :: Explore your interview roadmap (software engineers) :: Salesforce Trailhead :: https://trailhead.salesforce.com/content/learn/modules/strategies-for-successful-software-engineer-interviews-26/explore-your-interview-roadmap
- article :: Our values :: Salesforce :: https://www.salesforce.com/company/our-values/
- article :: Salesforce misses revenue guidance; no new engineers this year (2025) :: The Register :: https://www.theregister.com/2025/02/27/salesforce_misses_revenue_guidance/
- article :: Salesforce interview process :: Exponent :: https://www.tryexponent.com/blog/salesforce-interview-process
- tool :: Salesforce software engineer pay by level :: levels.fyi :: https://www.levels.fyi/companies/salesforce/salaries/software-engineer.md

=== oracle-guide
blurb: Oracle and Oracle Cloud Infrastructure (OCI) hiring in Bengaluru and Hyderabad: IC levels (IC3 = SMTS), loops of four to six rounds that differ by organisation, medium coding, design and resume deep dives, the decisive "Bartender" bar-raiser round, and the 2026 India layoffs.
signals: You're applying to OCI or Oracle India | The role is IC3 / SMTS or IC4 / PMTS | Your final round is called "Bartender" | You're weighing an Oracle offer after the 2026 layoffs
prereq: hiring-pipeline

--- lesson
:::words
- **IC-1 to IC-7**: Oracle's levels; OCI also uses MTS titles (IC3 = SMTS, Senior Member of Technical Staff; IC4 = PMTS, Principal MTS).
- **OCI**: Oracle Cloud Infrastructure, Oracle's cloud business.
- **"Bartender" / bar raiser**: a final, conversational round with a senior manager or bar raiser that keeps the hiring bar consistent across teams.
:::

## The problem in plain words

Oracle's loops depend heavily on which organisation you join (OCI, Applications or Database). Coding is usually a fair LeetCode medium; the round that most often decides the outcome is the last one, a **bar-raiser conversation** candidates call "a bit on the colder side".

:::eli5
Oracle's loop is like a series of practical tests followed by an interview with the head examiner, whose opinion counts more than any single test.
:::

## Levels

IC-1 to IC-7; US medians (levels.fyi): IC-2 ≈ 183K, IC-3 ≈ 214K, IC-4 ≈ 280K USD. OCI uses "IC3" and "SMTS" for the same level (anecdotal). Mapping (inference): **IC3 / SMTS ≈ Google L4**, **IC4 / PMTS ≈ Google L5**. OCI ranks **#19** on levels.fyi's India leaderboard (median ≈ 93K USD).

## The loop

Typically **4–6 rounds**: recruiter screen, technical phone screen, coding rounds, system design, a project/resume deep dive, then behavioural or managerial (DesignGurus, Exponent; prep sites). **Loops differ a lot between OCI and the Applications/Database organisations.**

India reports (2024–25, anecdotal):
- 4 rounds (3 technical + manager), or 3 rounds.
- A 2024 Hyderabad loop: 2 DSA + 1 system design + behavioural.
- An OCI IC3/SMTS loop **opened with a hiring-manager round** (HLD and behavioural on the current project).
- Questions: a parking-lot data structure, linked-list cycle, "design sudoku", and a first round mixing coding, SQL, database theory and OS.

Coding difficulty is "consistently medium-level and fair" (prep site).

## The Bartender round

- A conversational final with a senior manager or bar raiser: resume and project deep dives, ownership, conflict, failure and prioritisation questions, sometimes a medium DSA problem.
- It exists "to keep the hiring bar consistent across teams", and a weak showing "carries outsized weight" (prep sites).
- Candidates find it "a bit on the colder side"; one says the offer is processed after it (anecdotal).

Prepare it like Amazon's bar raiser: specific, numbers-backed stories about ownership and failure (see [Amazon's Leadership Principles](/learn/amazon-lps) for the style).

## Market note

Oracle's 2026 cuts began around March, with India estimates of **10,000–12,000** (not confirmed by Oracle); **India product-engineering teams were hit hardest**, including OCI units. Another India round came in mid-September 2026. Global headcount fell about 21,000 in FY26, reportedly more than half in India (Business Today, People Matters; reputable). Ask about the team's stability and keep other offers alive.

## How to use this

- Ask which organisation and team; prepare SQL and OS basics if it's a database or infrastructure team.
- Prepare a deep dive on your current project: architecture, your decisions, what failed.
- Treat the final round as the most important one.

--- revise
? Oracle mid and senior levels (inference)? :: IC3 / SMTS ≈ Google L4; IC4 / PMTS ≈ Google L5.
? OCI's India pay rank on levels.fyi? :: #19, median ≈ 93K USD.
? Typical Oracle loop length? :: 4–6 rounds; differs by organisation.
? What is the Bartender round? :: A final bar-raiser conversation: deep dives, ownership, conflict, failure; weighs heavily.
? Oracle coding difficulty? :: LeetCode medium, "consistently fair".
? Oracle India layoffs 2026? :: Estimated 10–12k (unconfirmed), product engineering hit hardest; another round in Sep 2026.

--- notes
## Levels
IC3 = SMTS ≈ L4
IC4 = PMTS ≈ L5. OCI India #19 (≈ 93K USD).
## Loop
Recruiter → phone screen → coding (medium) → system design → resume deep dive → managerial/behavioural. 4–6 rounds; OCI ≠ Apps ≠ DB.
India: 3–4 rounds; may open with HM (HLD + current project); SQL/DB/OS in some.
## Bartender
Final bar raiser; deep dive + ownership/conflict/failure/prioritisation; outsized weight; "colder".
## Market
2026: ~10–12k India cuts (est.), Mar + Sep rounds.
## Prep
Ask which organisation: OCI, Applications or Database
Revise SQL and OS basics for database and infrastructure teams
Draw your current system from memory with scale numbers
Prepare ownership, conflict, failure and prioritisation stories
Treat the final Bartender round as the most important
Keep other offers alive; don't resign before a written offer

--- doubts
Q: Is the Bartender round technical?
A: Mostly conversational, but it sometimes includes a medium DSA problem. Prepare both.

Q: Should I avoid Oracle after the layoffs?
A: Not necessarily, but ask the hiring manager about the team's charter and headcount, and don't resign before a written offer.

--- exercises
[say] The bar raiser asks, "Tell me about a project that failed." Outline a strong 2-minute answer.
A: Situation: the project and its goal in two sentences. Your role and the decision you owned. What went wrong, with a number (missed launch by six weeks, 3% error rate). What you did to recover. What you changed afterwards (a design review step, earlier load tests) and evidence that it worked on the next project.

[choose] The OCI recruiter says the first round is with the hiring manager on your current project. How do you prepare?
A: Draw your current system's architecture from memory, list the three hardest decisions you made and their trade-offs, prepare one incident, and know your scale numbers (requests per second, data size, latency targets).

--- pitfalls
- Underestimating the final bar-raiser round
- Vague project deep dives without numbers
- Ignoring SQL and OS for database and infrastructure teams
- Resigning before a written offer in a layoff year

--- quiz
Q: Which Oracle round reportedly carries outsized weight?
- The online test
- *The final Bartender (bar-raiser) round
- The recruiter call
- The SQL round
W: It keeps the bar consistent across teams.

Q: OCI's IC3 level is also called…
- PMTS
- *SMTS
- Architect
- MTS-1
W: IC3 = Senior Member of Technical Staff.

--- sources
- article :: What is the Oracle interview process like, round by round :: DesignGurus :: https://www.designgurus.io/answers/detail/what-is-the-oracle-interview-process-like-round-by-round
- article :: Oracle software engineer interview guide :: Exponent :: https://www.tryexponent.com/guides/oracle-software-engineer-interview
- article :: OCI IC3 SMTS interview experience :: LeetCode Discuss :: https://leetcode.com/discuss/interview-experience/6814795
- article :: Oracle layoffs: India cuts may reach 12,000 (2026) :: Business Today :: https://www.businesstoday.in/amp/technology/story/oracle-lays-off-thousands-globally-india-cuts-may-reach-12000-523419-2026-03-31
- article :: Oracle layoffs hit India engineers (Sep 2026) :: Business Today :: https://www.businesstoday.in/technology/news/story/oracle-layoffs-hit-india-engineers-senior-employees-affected-as-cuts-spread-globally-555704-2026-09-15
- tool :: Oracle software engineer pay by level :: levels.fyi :: https://www.levels.fyi/companies/oracle/salaries/software-engineer.md

=== atlassian-guide
blurb: Atlassian engineering hiring in Bengaluru from its official interview guide: P-levels (P40 mid, P50 senior) and India pay, a coding interview in two parts (data structures and code design), a 60-minute system design, manager and values interviews (the values interviewer is from outside engineering), an independent hiring committee, Karat screens, AI-assisted rounds, the 2026 layoffs and downlevel risk.
signals: You're applying to Atlassian Bengaluru | The recruiter says P40 or P50 | Your values interviewer is from Sales or HR | Your coding round allows an AI agent, or bans it
prereq: hiring-pipeline

--- lesson
:::words
- **P30 / P40 / P50 / P60**: Atlassian's engineering levels: P40 mid, P50 "Senior Engineer", P60 Principal.
- **Code Design**: the second half of Atlassian's coding interview: structuring code well (classes, interfaces, extensibility), not just solving.
- **Karat**: a third-party company that runs technical screens on behalf of employers.
- **Hiring committee**: at Atlassian it works independently and sees only interview feedback and your CV.
:::

## The problem in plain words

Atlassian is one of India's best-paying employers and publishes a clear official guide. Two things surprise candidates: the **values interview** is run by someone from outside engineering, and the committee can **offer a lower level** than you applied for.

:::eli5
Atlassian's loop is like a band audition: you play your instrument (coding), arrange a song (design), chat with the band leader (manager), and then someone from the record label (values) checks you'd be good to tour with.
:::

## Levels and pay (India)

| Level | Typical experience | India median (levels.fyi) |
|---|---|---|
| P30 | 1–2 years | ≈ ₹40 L |
| **P40** (≈ Google L4) | ~5–6 years | ≈ ₹67–73 L |
| **P50** Senior (≈ Google L5) | | ≈ ₹98 L–1.06 Cr |
| P60 Principal | | ≈ ₹1.84 Cr |

The median India signing bonus is about **₹8.9 L**. Atlassian ranks **#11** on levels.fyi's India leaderboard. (Snapshots from April and November 2026, self-reported.)

## The loop (official guide)

1. **Coding interview in two parts: Data Structures, then Code Design.** You choose the language. "Missing a line isn't a deal-breaker." It weighs trade-offs such as verbosity vs optimisation. Separate prompt sets exist for frontend, backend, full-stack and SRE.
2. **System design, 60 minutes.** "There's no one right answer!" Follow-ups get harder or easier to test learning agility; covers reliability, cost, who you'd partner with, technology choices.
3. **Manager interview**: a past-project deep dive (collaborators, technical challenges, business justification); assesses communication and collaboration.
4. **Values interview**: usually with someone **from outside the team (Sales, HR, Customer Support)**, informal. "Our goal is to understand your mindset, and the way it guides your actions."
5. **Hiring committee**: works independently, sees **only interview feedback and CV**.

Reported details (anecdotal): a **Karat** screen before the onsite for some candidates (formats and whether it continues in 2026 are disputed); the virtual onsite can span several days and **starts with coding, and failing coding can end the loop before system design**. Prompts reported: rate limiter, file tagging or voting system, "design a task list", "design a tagging system".

## Values

Atlassian's five values: **"Open company, no bullshit"**, **"Build with heart and balance"**, **"Don't #@!% the customer"**, **"Play, as a team"**, **"Be the change you seek"**. The guide says to "use [the values] as the foundation of your preparation".

Because the values interviewer is non-technical, keep stories **jargon-light** and centred on customer impact, openness and team play (inference).

## AI in the coding round

The public guide "does not yet describe one universal AI-enabled round", so the invitation and recruiter email decide (prep site). Reports from August and October 2026 describe repository tasks in HackerRank with **Plan/Ask/Agent modes**, where the interviewer sees your prompts, diffs and a saved transcript (mostly Sydney). Another senior candidate had to **disable all AI features and show it on screen**. Read your invitation carefully.

## Offers and downlevels

One candidate was told the result was "okay" but Atlassian wanted to **hire at a lower level** (they declined); others were rejected a few days after a screen (anecdotal). See [How your level is decided](/learn/levels-decided). Official tips: give precise examples, and "If you don't know what to do, say so!"

## Market note

On 11 March 2026 Atlassian cut about **1,600 jobs (~10%)** to fund AI work: about 40% in North America, 30% in Australia and **16% in India**; the CTO stepped down (Bloomberg, The Register; reputable).

## How to use this

- Practise **code design**: after solving, refactor into clean classes and explain extension points.
- Write one story per value in plain, non-technical language.
- Practise the values round: [Atlassian values interview](/mock?kind=behavioral&company=atlassian).

--- revise
? Atlassian mid and senior levels? :: P40 ≈ Google L4; P50 Senior ≈ Google L5.
? Two parts of Atlassian's coding interview? :: Data Structures, then Code Design.
? Who runs Atlassian's values interview? :: Usually someone from outside the team (Sales, HR, Customer Support).
? What does Atlassian's hiring committee see? :: Only interview feedback and CV information.
? Atlassian's five values? :: Open company, no bullshit; Build with heart and balance; Don't #@!% the customer; Play, as a team; Be the change you seek.
? Can failing coding end an Atlassian loop early? :: Yes, reportedly before system design.
? Median Atlassian India signing bonus? :: About ₹8.9 L.

--- notes
## Levels (India medians)
P30 ≈ ₹40 L
P40 ≈ ₹67–73 L (≈ L4)
P50 ≈ ₹0.98–1.06 Cr (≈ L5)
P60 ≈ ₹1.84 Cr. Sign-on ≈ ₹8.9 L. India #11.
## Loop (official)
Coding (DS + Code Design, any language) → 60-min system design → manager deep dive → values (outside interviewer) → independent HC (feedback + CV only).
Karat screen for some; coding first, can end loop.
## Values
No bullshit
heart and balance
customer
team
be the change. Jargon-light stories.
## AI
Varies: agent modes with transcript, or all AI disabled. Invitation decides.
## Risk
Downlevel offers; Mar 2026 cut 1,600 (16% India).

--- doubts
Q: What does "Code Design" mean in practice?
A: After a working solution, interviewers look at structure: sensible classes and interfaces, separation of concerns, readability, and how easily the code extends to a new requirement. See [Object-oriented design and machine-coding rounds](/learn/lld-machine-coding).

Q: Should I accept a P40 offer if I applied for P50?
A: Weigh the four-year pay, the promotion timeline and the role. You can ask the recruiter what evidence would have supported P50 and whether a re-evaluation is possible.

--- exercises
[say] Tell a "Don't #@!% the customer" story for a non-technical values interviewer in under a minute.
A: "Our release would have shipped on time with a bug that double-charged a small group of customers in one currency. Rolling back meant missing a date my manager had promised. I showed him the numbers, we delayed two days, fixed it and emailed the affected customers before anyone complained. Since then we test currency edge cases before every release."

[fix] A candidate solved Atlassian's coding problem in one 80-line function, then said "done". What's missing for the Code Design part?
A: Structure: split into small named functions or classes, separate parsing from logic, remove duplication, name things clearly, and explain how the design would handle a new requirement.

--- pitfalls
- Jargon-heavy values stories for a non-technical interviewer
- Ignoring the Code Design half of coding
- Assuming the AI rules from someone else's loop apply to yours
- Being surprised by a downlevel offer

--- quiz
Q: What is unusual about Atlassian's values interviewer?
- They are the CTO
- *They are usually from outside the team, such as Sales or HR
- They are an AI
- There isn't one
W: The official guide says so.

Q: Atlassian's hiring committee decides from…
- Meeting you
- *Interview feedback and your CV only
- Your references
- A take-home
W: It works independently.

--- sources
- article :: Engineering interview guide :: Atlassian :: https://www.atlassian.com/company/careers/resources/interviewing/engineering
- article :: Atlassian AI-assisted coding interview guide 2026 :: PracHub :: https://prachub.com/resources/atlassian-ai-assisted-coding-interview-guide-2026-repository-tasks-agent-use-and-values
- article :: Atlassian layoffs of 1,600 citing AI shift (2026) :: Bloomberg :: https://www.bloomberg.com/news/articles/2026-03-11/atlassian-team-ceo-announces-layoffs-of-1-600-citing-ai-shift
- article :: Atlassian interview questions :: interviewing.io :: https://interviewing.io/atlassian-interview-questions
- tool :: Atlassian software engineer pay in India :: levels.fyi :: https://www.levels.fyi/companies/atlassian/salaries/software-engineer?country=14

=== walmart-guide
blurb: Walmart Global Tech hiring in Bengaluru and Chennai: levels, India loops of four to eight rounds (DSA with hard problems, SQL, LLD and HLD, hiring manager), Karat or HackerRank screens, the Java/Spring/Kafka stack, Walmart's four values and the 2025 restructuring.
signals: You're applying to Walmart Global Tech India | Your first round is a Karat interview | The loop has more DSA rounds than you expected | You're a Java/Spring backend engineer
prereq: hiring-pipeline

--- lesson
:::words
- **Walmart Global Tech (WGT)**: Walmart's technology organisation; Bengaluru and Chennai are its India global capability centres (GCCs).
- **GCC (global capability centre)**: a multinational's in-house engineering or operations centre in India.
- **Karat**: a third-party firm that runs technical screens for employers.
:::

## The problem in plain words

Walmart Global Tech hires many backend engineers in India, but publishes no official process. Candidate reports describe **long, DSA-heavy loops** (sometimes with hard problems), plus SQL and design, on a Java/Spring/Kafka stack.

:::eli5
Walmart's loop is like a marathon with several hills: more rounds than most companies, and the coding hills are steeper than you'd expect from a retailer.
:::

## Levels

levels.fyi shows a mixed ladder: P2, P3, Senior SWE, P4, Principal SWE, P5, P6, with US medians of about 201K (P3) and 236K USD (Senior). Mapping (inference): **SE III / P3 ≈ Google L4**, **Senior SWE ≈ Google L5** (exact equivalence not verified). No India pay figures were found.

## The loop (anecdotal)

- India loops run **5–8 rounds** depending on the candidate; one four-round loop was DSA, SQL, design and manager (Glassdoor).
- A **senior loop** (7 years' experience): **DSA with 2 hard + 1 medium**, system design, HLD + LLD, another technical round, then hiring manager (LeetCode Discuss).
- Other reports: LeetCode problems with "a small twist" (for example trapping rain water), and design talks on caching, query optimisation and CI/CD.
- **Screens**: one candidate says WGT "always" runs the first coding round through **Karat**; another got a HackerRank test with one MySQL and one Python question.
- Stack topics: **Java/Spring Boot, Kafka, Kubernetes, CI/CD**, load-balancer design, Go.
- Glassdoor aggregates: SWE difficulty 3.4/5 with 70% positive experiences; timelines from one day to about two months; experiences range from "substandard" to "smooth and well organised".

For mid-level candidates in India, plan for a **dedicated machine-coding or LLD round** (inference from reports).

## Values

Walmart's four values (official): **act with integrity, respect the individual, serve our customers and members, strive for excellence**. No evidence of a dedicated values round was found; expect them in the manager round.

## Market note

On 21 May 2025 Walmart cut about 1,500 corporate roles globally, including at the **Bengaluru and Chennai GCCs**, then said it would create "several hundred" new US and India roles open to laid-off staff; about 1,000 tech and product jobs were cut in an AI push (reputable).

## How to use this

- Prepare more DSA than for a typical product company, including a few hards.
- Revise SQL (joins, group by, window functions) and Spring/Kafka basics.
- Practise LLD in 60–90 minutes: [Object-oriented design and machine-coding rounds](/learn/lld-machine-coding).

--- revise
? Walmart Global Tech India sites? :: Bengaluru and Chennai.
? Typical WGT India loop length (reports)? :: 5–8 rounds.
? Reported senior WGT DSA round? :: Two hard and one medium problems.
? Who often runs WGT's first coding round? :: Karat (one report says always).
? WGT's common stack topics? :: Java/Spring Boot, Kafka, Kubernetes, CI/CD.
? Walmart's four values? :: Integrity, respect the individual, serve customers and members, strive for excellence.

--- notes
## Levels
P3 / SE III ≈ L4
Senior SWE ≈ L5 (inference). US P3 ≈ 201K, Senior ≈ 236K USD.
## Loop (anecdotal)
Karat or HackerRank (SQL + Python) → 5–8 rounds: DSA (senior: 2 hard + 1 medium), SQL, HLD + LLD, more tech, HM.
Stack: Java/Spring, Kafka, K8s, CI/CD. 1 day–2 months.
## Values
Integrity
respect
serve customers
excellence. No values round found.
## Market
May 2025: ~1,500 cut incl. India GCCs; new roles later.
## Prep
More DSA than usual, including a few hards
SQL: joins, group by, window functions
Spring Boot and Kafka basics
LLD in 60–90 minutes (parking lot, rate limiter, inventory)

--- doubts
Q: Why would a retailer ask LeetCode hards?
A: WGT runs large-scale e-commerce, search and supply-chain systems and competes for the same engineers as product companies. Candidate reports show hards at senior level; prepare for them rather than assume a lighter loop.

Q: Will I get SQL as a backend engineer?
A: Likely: SQL appears in several reports, including the screen. Revise it.

--- exercises
[plan] You're a 4-year Spring Boot engineer with a WGT loop in four weeks. Plan the weeks.
A: Week 1: DSA mediums by pattern (two pointers, sliding window, heaps, graphs). Week 2: a few hards plus SQL (joins, aggregates, window functions). Week 3: LLD (parking lot, rate limiter, inventory) and Kafka/Spring revision. Week 4: one system design (an inventory or order service), two mock interviews, and stories for the manager round.

[say] The interviewer asks how you'd make a slow SQL report faster. Give a 20-second answer.
A: "I'd look at the query plan first: missing indexes on the join and filter columns, full scans, or sorts spilling to disk. Then add a composite index matching the filter and sort order, avoid SELECT *, and if it's a heavy aggregate run often, precompute it in a summary table refreshed on a schedule."

--- pitfalls
- Preparing a light loop and meeting hards
- No SQL revision
- Skipping LLD practice
- Treating Karat screens casually

--- quiz
Q: What do candidate reports say about WGT India loop length?
- One round
- *Often 5–8 rounds
- Always exactly 3
- Only a take-home
W: Depending on the candidate.

Q: Which tool often runs WGT's first coding screen?
- HireVue
- *Karat
- Codility
- None
W: One candidate says WGT always uses Karat for it.

--- sources
- article :: Walmart Global Tech interview reviews (Bengaluru) :: Glassdoor :: https://www.glassdoor.com/Interview/Walmart-Global-Tech-Interview-E3293060-RVW87440165.htm
- article :: Walmart senior software engineer interview, 7 years :: LeetCode Discuss :: https://leetcode.com/discuss/post/7008972/
- article :: Walmart ethics and integrity (values) :: Walmart :: https://corporate.walmart.com/purpose/ethics-integrity
- article :: Walmart to create several hundred new roles in the US and India (2025) :: Storyboard18 :: https://www.storyboard18.com/brand-marketing/walmart-to-create-several-hundred-new-roles-in-us-and-india-laid-off-employees-eligible-to-apply-67688.htm
- tool :: Walmart software engineer pay by level :: levels.fyi :: https://www.levels.fyi/companies/walmart/salaries/software-engineer.md

=== qualcomm-guide
blurb: Qualcomm software hiring in Hyderabad, Bengaluru and Chennai: the Engineer to Principal ladder, an online test on DSA, OS and C/C++, two to four technical rounds on pointers, memory, bit manipulation, multithreading, RTOS and drivers, team-dependent US loops, on-device AI roles, and the November 2026 India layoffs.
signals: You're applying to Qualcomm India | The role is embedded, firmware, drivers or Linux kernel | Your test includes C pointers and OS questions | You're interviewing for on-device AI
prereq: hiring-pipeline

--- lesson
:::words
- **Embedded software**: code that runs on chips inside devices (phones, modems, cars), with tight memory and timing limits.
- **RTOS (real-time operating system)**: an OS that guarantees tasks run within deadlines.
- **UART / SPI / I2C**: simple hardware protocols chips use to talk to each other.
- **Watchdog timer**: a hardware timer that resets the system if software stops responding.
:::

## The problem in plain words

Qualcomm makes chips, so most of its software roles sit close to the hardware. Interviews test **C and C++ depth, operating-system internals and embedded basics** far more than typical product-company loops do, and content depends heavily on the team.

:::eli5
A product company asks you to design a city's bus routes. Qualcomm asks how the bus engine's fuel injector is timed.
:::

## Levels

Engineer → **Senior Engineer** → **Staff Engineer** → Senior Staff → Principal. US medians (levels.fyi, Nov 2026): about 163K, 196K, 267K, 363K and 525K USD. Mapping (inference): **Senior Engineer ≈ Google L4**, **Staff Engineer ≈ Google L5**. Glassdoor's most-searched titles are Software Engineer, Senior Engineer and Staff Engineer.

## The loop (India, anecdotal)

- **Online test**: DSA, OS, C/C++, sometimes aptitude or electronics.
- **2–4 technical rounds**, then HR. Topics: **pointers, memory management, structs, bit manipulation, storage classes, multithreading; RTOS, watchdog timers, UART/SPI/I2C; Linux and OS internals**. Some teams add networking, wireless/cellular or DSP.
- Bengaluru **walk-in drives** exist.

US loops (anecdotal): a hiring-manager round then four panel interviews, or a seven-hour in-person day with five engineers. Interviewers are usually more senior than you, and rounds "all depend on the team". Timelines range from about three weeks to 45 days, with outliers of six months.

## On-device AI roles

No sourced loop details. By inference, AI roles (on-device AI, AI Hub) likely test **quantisation, model compression and inference on edge hardware** alongside C++. See [Quantization](/learn/quantization) and [Model serving patterns](/learn/model-serving) if you're preparing for one.

## Market note

India layoffs began around **9 November 2026** in Bengaluru and Hyderabad after an October global announcement tied to performance reviews; estimates of 1,000–1,500 India roles are unconfirmed (reputable outlets). Ask about the team's plans.

## How to use this

- Revise C deeply: pointer arithmetic, `volatile`, `static`, struct padding, bit tricks.
- Revise OS: processes vs threads, scheduling, mutexes vs semaphores, interrupts, virtual memory.
- Prepare one project deep dive that shows low-level debugging (a crash, a race, a memory leak).

--- revise
? Qualcomm mid and senior levels (inference)? :: Senior Engineer ≈ Google L4; Staff Engineer ≈ Google L5.
? Qualcomm India online test covers? :: DSA, OS, C/C++, sometimes aptitude or electronics.
? Typical Qualcomm technical topics? :: Pointers, memory, structs, bit manipulation, storage classes, multithreading, RTOS, watchdogs, UART/SPI/I2C, Linux internals.
? What decides Qualcomm round content? :: The team; it varies a lot.
? What does a watchdog timer do? :: Resets the system if software stops responding.

--- notes
## Levels
Engineer
Senior (≈ L4)
Staff (≈ L5)
Senior Staff
Principal.
## India loop (anecdotal)
Online test (DSA, OS, C/C++, aptitude) → 2–4 tech (C, memory, bits, threads, RTOS, buses, Linux) → HR. Walk-in drives.
## US
HM + 4 panels, or 7-hour day; senior interviewers; team-dependent.
## AI (inference)
Quantisation, compression, edge inference + C++.
## Market
Nov 2026 India layoffs (est. 1–1.5k).
## Prep
C: pointer arithmetic, volatile, static, struct padding, bit tricks
OS: processes vs threads, scheduling, mutex vs semaphore, interrupts, virtual memory
One project deep dive with low-level debugging (crash, race, leak)
Read the posting: C, RTOS or drivers mean weeks of low-level revision

--- doubts
Q: I'm an application developer. Can I get through a Qualcomm loop?
A: Some Qualcomm teams build tools, cloud or app software, but most loops reported here are embedded- and OS-heavy. Read the posting; if it lists C, RTOS or drivers, plan several weeks of low-level revision.

Q: What does "storage classes" mean in C?
A: auto, register, static and extern: where a variable lives and how long. Interviewers like `static` inside a function (keeps its value between calls) and at file level (limits visibility to that file).

--- exercises
[say] Explain `volatile` in C in 20 seconds.
A: "`volatile` tells the compiler the value can change outside the program's control, for example a hardware register or a variable changed by an interrupt, so it must read it from memory every time instead of caching it in a register. It doesn't make access atomic or thread-safe."

[design] Write a function that counts set bits in a 32-bit integer and give its complexity.
A: Use Kernighan's trick: `while (x) { x &= x - 1; count++; }`. Each step clears the lowest set bit, so it runs once per set bit: O(number of set bits), at most 32 iterations.

--- pitfalls
- Product-company DSA prep only for an embedded role
- Confusing `volatile` with thread safety
- Not knowing your own project's low-level details

--- quiz
Q: Which topic is most typical of Qualcomm India technical rounds?
- React state management
- *C pointers, memory and bit manipulation
- Product sense
- Finance
W: Most roles sit close to the hardware.

Q: What does `volatile` guarantee in C?
- Atomic access
- Thread safety
- *Every access reads memory, no caching in registers
- Faster code
W: It doesn't make access atomic.

--- sources
- article :: Qualcomm interview reviews :: Glassdoor :: https://www.glassdoor.com/Interview/Qualcomm-Interview-E640-RVW104281209.htm
- article :: Qualcomm India interview review (C, OS, RTOS) :: Glassdoor :: https://www.glassdoor.co.in/Interview/Qualcomm-Interview-E640-RVW98754666.htm
- article :: Qualcomm US interview review (team-dependent panels) :: Glassdoor :: https://www.glassdoor.com/Interview/Qualcomm-Interview-E640-RVW9072687.htm
- article :: Qualcomm begins India layoffs (2026) :: Siasat :: https://www.siasat.com/qualcomm-begins-india-layoffs-amid-global-workforce-restructuring-3574036/
- tool :: Qualcomm software engineer pay by level :: levels.fyi :: https://www.levels.fyi/companies/qualcomm/salaries/software-engineer.md

=== broadcom-guide
blurb: Broadcom (including VMware) in India, the second-highest-paying employer on levels.fyi's India leaderboard and top in Bengaluru: what little is known of its loop (hiring-manager screen, LeetCode-style coding, a long hard system-design round, a dev-manager final, about 14 days), plus CrowdStrike, Cisco and the other high-paying names worth a look.
signals: You're applying to Broadcom or VMware in Bengaluru | You want India's top-paying big-tech names beyond the usual list | You heard Broadcom's system design round is hard | You're comparing CrowdStrike or Cisco
prereq: hiring-pipeline

--- lesson
:::words
- **Broadcom**: a chip and infrastructure-software company; it acquired VMware (virtualisation and cloud software) in 2023.
- **levels.fyi India leaderboard**: a ranking of companies by median self-reported total pay for software engineers in India.
:::

## The problem in plain words

Broadcom pays at the very top of the Indian market, but public information about its loop is thin. This page collects what's known, and lists other high-paying companies the main chapters don't cover.

:::eli5
Some of the best-paying shops have no menu in the window. You learn what they serve from the few people who ate there, so treat each report as one diner's review.
:::

## Pay

On levels.fyi's India software-engineer leaderboard (19 November 2026 snapshot, median total pay): **Broadcom is #2 (≈ 130K USD)**, behind only Rippling. On the Bengaluru city page Broadcom is **top at a median of ≈ ₹1.22 Cr** (senior level). At Staff level Broadcom ("ICB 6") ranks #5 in India (≈ 213K USD). Self-reported data with small samples for some companies: treat ranks as noisy.

## The loop (anecdotal)

- About **four rounds: three LeetCode-style coding rounds and one system design** that runs over an hour and is described as "hard"; or a hiring-manager screen, two team technical rounds and a final with the development manager.
- A **hiring-manager behavioural screener first** (February 2025 report).
- Average time to hire about **14 days** (Glassdoor).
- VMware-era loops (phone, technical, HR) are older than 2024 and possibly outdated.

Post-acquisition hiring is selective (inference). There's no official process page.

## Other high-paying names worth knowing

From the same leaderboard and the research (inference about which deserve attention):

| Company | India rank (Nov 2026) | Note |
|---|---|---|
| Rippling | #1 | See [Rippling](/learn/rippling-guide) |
| Airbnb | #3 | See [Airbnb](/learn/airbnb-guide) |
| LinkedIn | #5 | See [LinkedIn](/learn/linkedin-guide) |
| **CrowdStrike** | #6 (≈ 110K USD) | Security software; loop not researched |
| Stripe | #9 | See [Stripe](/learn/stripe-guide) |
| Atlassian | #11 | See [Atlassian](/learn/atlassian-guide) |
| Rubrik | #18 | See [Rubrik](/learn/rubrik-guide) |
| OCI | #19 | See [Oracle](/learn/oracle-guide) |
| Uber | top in Hyderabad (≈ ₹1.02 Cr senior median) | See [Uber](/learn/uber-process) |

**Cisco** isn't in the pay top 25 but has a large India R&D base and, in 2025, **added in-person interviews** after candidates lied about their location or credentials (Axios, reputable). ServiceNow, Visa, PayPal, Intel, AMD, Samsung R&D, Expedia, Booking and Twilio have big India centres but don't rank in the India top 25.

Bengaluru is India's highest-paying city for software engineers (levels.fyi 2025 pay report).

## How to use this

- For Broadcom, prepare classic DSA plus one deep, long system design (a distributed storage or virtualisation-adjacent service if the team is infrastructure).
- Use the leaderboard to build your target list, but check each company's current hiring news.

--- revise
? Broadcom's rank on levels.fyi's India leaderboard (Nov 2026)? :: #2, median ≈ 130K USD; top in Bengaluru.
? Reported Broadcom loop? :: About three coding rounds plus one long, hard system design; or HM screen → 2 technical → dev-manager final.
? Broadcom average time to hire (Glassdoor)? :: About 14 days.
? Why did Cisco add in-person interviews in 2025? :: Candidates lied about location or credentials.
? Which city pays software engineers the most in India? :: Bengaluru.

--- notes
## Broadcom
India #2 (≈ 130K USD), Bengaluru top (≈ ₹1.22 Cr senior). Loop: HM screen, ~3 coding + 1 hard long design, dev-manager final; ~14 days. VMware loops pre-2024.
## Others
Rippling #1
Airbnb #3
LinkedIn #5
CrowdStrike #6
Stripe #9
Atlassian #11
Rubrik #18
OCI #19
Uber top Hyderabad. Cisco: in-person (2025).
## Prep
Classic DSA plus one deep, long system design
Ask the recruiter for the round list (no official guide)
Combine leaderboard rank with team, role and hiring news
Remember ranks come from small self-reported samples

--- doubts
Q: Why is there so little about Broadcom's interviews?
A: Broadcom publishes no interview guide, and few recent candidate reports exist. Ask the recruiter for the round list and prepare broadly.

Q: Should I target companies purely by leaderboard rank?
A: No. Ranks come from self-reported data and small samples, and hiring varies with layoffs and freezes. Combine pay with the team, the role and current hiring news.

--- exercises
[plan] Build a tiered target list of eight companies from this page and the chapter for a 6-year backend engineer in Bengaluru.
A: One possible list. Tier 1 (top pay, slow loops): Rippling, Broadcom, Stripe, Atlassian. Tier 2: LinkedIn, Uber, CrowdStrike, Rubrik. Then apply to all within a week, referrals first, and start the slow processes and warm-ups first (see [Running many processes at once](/learn/parallel-processes)).

--- pitfalls
- Treating a single report as the loop
- Choosing targets only by leaderboard rank
- Ignoring current layoff and hiring news

--- quiz
Q: Which company led levels.fyi's Bengaluru senior page in November 2026?
- Google
- *Broadcom
- Infosys
- Walmart
W: A median of about ₹1.22 Cr.

Q: Why did Cisco bring back in-person interviews?
- Cost savings
- *Candidates lied about location or credentials
- Government rules
- Better video
W: Reported by Axios in 2025.

--- sources
- tool :: India software engineer pay leaderboard :: levels.fyi :: https://www.levels.fyi/leaderboard/Software-Engineer/All-Levels/country/India/
- tool :: Senior software engineer pay, Bengaluru :: levels.fyi :: https://www.levels.fyi/t/software-engineer/levels/senior/locations/greater-bengaluru.md
- article :: Broadcom interview reviews :: Glassdoor :: https://www.glassdoor.com/Interview/Broadcom-Interview-E6926-RVW90413852.htm
- article :: Google, Cisco and McKinsey bring back in-person interviews (2025) :: Axios :: https://www.axios.com/2025/08/12/in-person-job-interview-artificial-intelligence
- article :: 2025 end-of-year pay report :: levels.fyi :: https://levels.fyi/2025/report.md
