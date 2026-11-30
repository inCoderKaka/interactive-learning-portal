=== trading-loops
blurb: How trading and quant firms interview software and ML engineers, and why strong big-tech engineers fail: depth of fundamentals (memory, CPU, OS), practical code in a real language, communication while iterating, two loop styles, low-latency topics, maths and puzzles, an India tier list, intern pay, and non-compete and garden-leave law in India.
signals: You're a big-tech engineer applying to a trading firm | You don't know which trading firms hire software engineers in India | You're asked about cache lines or vtables | Your offer has a non-compete or garden-leave clause
prereq: hiring-pipeline

--- lesson
:::words
- **HFT (high-frequency trading)**: trading where software reacts to market data in microseconds or less.
- **Prop (proprietary) trading firm**: a firm that trades its own money, not clients'.
- **Market maker**: a firm that continuously offers to buy and sell, earning the spread.
- **Low latency**: making the time between an event and the response as short as possible.
- **Garden leave**: a period, usually paid, when you're kept away from work (and competitors) before or after leaving.
- **Non-compete**: a clause stopping you from working for competitors for a period after you leave.
:::

## The problem in plain words

Trading firms test **depth** where big tech tests **breadth**. A candidate who has solved 500 LeetCode problems and designed Twitter on a whiteboard can still fail, because the interviewer asks what the CPU is doing, how a vtable works, or how to extend one problem through four stages while explaining every step.

:::eli5
Big tech checks you can drive many kinds of cars. A trading firm checks you understand one racing car down to the last bolt, because a millisecond lost in a race is the whole race.
:::

## Two loop styles

| Style | Firms | What it looks like |
|---|---|---|
| **Practical and collaborative** | Jane Street, HRT, Optiver, Citadel Securities (experienced) | Officially avoid "aha" or LeetCode puzzles; real code in a real language; systems fundamentals; design discussion; process over the final answer |
| **OA plus DSA pipeline** | Two Sigma, Citadel campus, Tower, Graviton, Quadeye | Online test, DSA rounds, C++ and OS depth as the main filter; speed maths or puzzles sometimes appear even for engineers (Indian prop firms) |

## Why strong big-tech engineers fail (HRT's official list)

Hudson River Trading's most common pitfalls, most frequent first (October 2025, official):
1. **Shallow fundamentals**: "how compilers implement virtual classes or how Python list memory grows".
2. Communication problems.
3. Not listening or understanding the problem before coding, or interrupting.
4. Over-engineering instead of a practical solution.
5. Arrogance.
6. Indifference or no visible passion.
7. Cheating.

A prep source puts it bluntly: the same candidate "can ace a Google loop and fail a trading firm screen because the second one asks what the CPU is doing". An India recruiter quoted by Bloomberg (August 2026): "Global firms are not finding candidates with adequate depth in lateral hiring for junior to mid-level roles."

Likely failure modes (inference): fluent in a framework but unable to explain allocation, cache lines or virtual memory; jumping to a memorised pattern; drawing a load-balancer-plus-database design when the question is about single-machine latency or an order book; over-engineering; a "senior" posture that doesn't take hints.

## Low-latency topics (C++ roles)

Most tested at HRT Trading Tech, Graviton Core Technology, Quadeye Systems, Tower low latency and Optiver execution: **cache behaviour and memory layout**, **virtual memory**, **const-correctness and undefined behaviour**, the **C++ memory model, atomics and memory ordering**, **lock-free** programming, kernel-bypass networking, FPGAs and clock synchronisation (prep sites and eFinancialCareers). Python and full-stack tracks need less of this but still expect systems basics (virtual memory at HRT).

Revise [Atomics, compare-and-swap and lock-free basics](/learn/atomics-cas) and [Locks](/learn/locks).

## Maths and puzzles

Jane Street officially doesn't ask software engineers mental maths, olympiad questions or logic puzzles; Optiver officially sets puzzles aside. Indian prop firms (Quadeye, and campus tracks at Graviton and Tower) are where **speed maths, probability and puzzles** are most likely for engineers. Do a light warm-up (expected value, basic probability, quick arithmetic) but don't over-invest (inference).

## Which firms hire software engineers in India

Tier list by evidence strength (inference from postings and reports):
1. **Tower** (Gurugram), **Graviton** (Gurugram), **Quadeye** (Gurugram), **IMC** (Mumbai), **AlphaGrep** (Mumbai, Bengaluru).
2. **Optiver** (Mumbai, since 2024), **Citadel Securities** (Gurugram, growing), **Squarepoint** (Bengaluru), **Millennium** (Bengaluru, Mumbai).
3. **Jump, HRT, Jane Street**: India roles are mostly infrastructure, data-centre, network or operations; core software roles usually mean relocating.
4. **Two Sigma**: no India office.

**No firm in scope showed a Hyderabad engineering office.** Trading experience isn't required for most engineering roles ("previous trading/HFT experience is not essential", one posting).

## Pay and the market

- **Intern pay war (Bloomberg via Business Today, 26 August 2026)**: Quadeye ₹60 lakh for a two-month internship (4× the previous year), Optiver ₹60 lakh, IMC ₹50 lakh (doubled), Graviton about ₹50 lakh; "increasing aggression from global HFTs to hire straight from campus".
- Experienced India pay: a vendor blog claims ₹1–3 crore+ with 50–200% bonuses at top firms; **treat with caution**: no reputable source gives senior India pay.
- Market: SEBI's July 2025 action against Jane Street and tighter derivatives rules; NSE F&O turnover hit a 17-month low in July 2026 and prop/HFT gross profit fell 3% in the year to March 2026; firms are diversifying into other assets and markets (Business Today).

## Non-competes and garden leave in India

- Trading firms often use non-competes with paid garden leave globally; one Blind poster says enforcement came only when moving to a direct competitor, with a year of base paid; another says "most HFTs will waive non compete for tech" (anecdotal).
- **In India**, post-employment non-competes are generally **void under Section 27 of the Indian Contract Act** (Supreme Court, *Superintendence Co. v. Krishan Murgai*). Restraints **during** employment, including notice periods, are generally enforceable. Courts are **split on garden leave** (Bombay HC treated it as a restraint; a Delhi HC decision reportedly upheld one). Non-solicit and confidentiality clauses are treated more leniently (legal commentary).
- Practical reading (inference, not legal advice): check whether garden leave applies **during notice** (more enforceable) or **after exit** (less), and get legal advice for a senior offer.

## AI rules

Two Sigma bans AI tools outright; HRT bars cheaters from reapplying and keeps some onsite rounds in person; Jane Street's finals are in person. **Assume no AI in any live round** unless the recruiter says otherwise in writing.

## How to use this

- Rebuild fundamentals: how your language allocates memory, how virtual dispatch works, what a cache miss costs.
- Practise one problem through several stages (design, code, review, a new requirement) instead of many short problems.
- Read each firm's page in this chapter; their official guides are unusually specific.

--- revise
### Style
? Two loop styles at trading firms? :: Practical and collaborative (Jane Street, HRT, Optiver, Citadel Securities) vs OA + DSA pipeline (Two Sigma, Tower, Graviton, Quadeye).
? HRT's #1 reason candidates fail? :: Shallow fundamentals (e.g. how virtual classes are implemented, how Python lists grow).
? Do trading firms require trading experience for engineers? :: Usually no.

### India
? Strongest India SWE targets (tier 1)? :: Tower, Graviton, Quadeye (Gurugram), IMC, AlphaGrep.
? Which firm has no India office? :: Two Sigma.
? Are Jane Street and HRT India roles core software? :: Mostly infrastructure, network, data-centre or operations.
? Reported 2026 intern pay at Quadeye and Optiver? :: About ₹60 lakh for two months.

### Contracts
? Are post-employment non-competes enforceable in India? :: Generally void under Section 27 of the Contract Act.
? What's generally enforceable? :: Restraints during employment, including the notice period; non-solicit and confidentiality more leniently.

--- notes
## Style
Practical/collaborative (JS, HRT, Optiver, Citadel Sec) vs OA + DSA (Two Sigma, Tower, Graviton, Quadeye). Depth > breadth.
## HRT fail list
Fundamentals
communication
not listening
over-engineering
arrogance
indifference
cheating.
## Low latency (C++)
Cache/memory layout
virtual memory
UB/const
memory model/atomics
lock-free
kernel bypass
FPGA
clock sync.
## Maths
JS/Optiver: none for SWE. Indian props: speed maths, probability, puzzles possible.
## India tiers
1 Tower, Graviton, Quadeye, IMC, AlphaGrep
2 Optiver, Citadel Sec, Squarepoint, Millennium
3 Jump, HRT, JS (infra)
4 Two Sigma (none). No Hyderabad.
## Pay / market
Interns ₹50–60 L / 2 months (Aug 2026). Senior pay: no reputable data. SEBI tightening; F&O down.
## Contracts (India)
Post-exit non-compete void (s. 27); notice enforceable; garden leave split. Not legal advice.

--- doubts
Q: Should I learn C++ just to apply?
A: For low-latency roles, yes: C++ depth is the main filter. Many firms also hire Python engineers (HRT R&D is about 70% Python) and Java engineers (Graviton has a Java stack role). Match the role.

Q: Will a trading firm ask system design like big tech?
A: Some do (Citadel Securities, Two Sigma, Optiver), but expect it to be about latency, memory, order books and data pipelines, not a generic web stack.

--- exercises
[say] The interviewer asks how virtual function calls work in C++. Answer in 30 seconds.
A: "Each class with virtual functions has a vtable: an array of function pointers. Each object stores a hidden pointer to its class's vtable. A virtual call loads that pointer, indexes the table and calls through it, which is one or two extra memory loads and blocks inlining, so on hot paths we sometimes prefer templates or final classes."

[choose] Your offer has a 12-month post-exit non-compete and a 3-month notice period with garden leave. Which part is more likely to bind you in India?
A: The notice period and any garden leave during it: restraints during employment are generally enforceable. A post-exit non-compete is generally void under Section 27, though courts vary on garden leave; take legal advice for a senior role.

--- pitfalls
- Preparing big-tech patterns only
- Over-engineering a practical problem
- Not taking hints
- Assuming every firm hires core engineers in India
- Reading a non-compete without understanding Indian law

--- quiz
Q: According to HRT, the most common reason candidates fail is…
- Arrogance
- *Shallow fundamentals
- Slow typing
- Not knowing finance
W: For example, not knowing how virtual classes or Python lists work.

Q: Which firm does NOT have an India office?
- Optiver
- Tower Research
- *Two Sigma
- Graviton
W: Two Sigma's offices are in the US, UK and East Asia.

Q: A post-employment non-compete in an Indian employment contract is generally…
- Fully enforceable
- *Void under Section 27 of the Contract Act
- Enforceable for five years
- Required by law
W: Restraints during employment are treated differently.

--- sources
- article :: Engineering and interviewing at HRT (2025) :: Hudson River Trading :: https://www.hudsonrivertrading.com/hrtbeat/engineering-and-interviewing-at-hrt/
- article :: Preparing for a software engineering interview :: Jane Street :: https://www.janestreet.com/preparing-for-a-software-engineering-interview/
- article :: HFT firms hike intern pay to Rs 60 lakh for 2 months (2026) :: Business Today :: https://www.businesstoday.in/jobs/story/rs60-lakh-for-2-months-hft-firms-hike-intern-pay-to-attract-indias-top-engineering-talent-551588-2026-08-26
- article :: C++ for quant interviews :: techinterview.org :: https://www.techinterview.org/post/3233474597/cpp-quant-interviews/
- article :: Restrictive covenants in India: evolving trends :: Bar & Bench :: https://www.barandbench.com/amp/story/law-firms/view-point/restrictive-covenants-in-india-evolving-trends-in-employment-law
- article :: Enforceability of non-compete clauses in India :: iPleaders :: https://blog.ipleaders.in/enforceability-non-compete-clauses-india/

=== tower-guide
blurb: Tower Research Capital in Gurugram (and GIFT City): who it hires (low-latency C++ developers, Python data-platform engineers), a loop of an online test, two to four technical rounds (C++, Python, OS, networking, Linux, log parsing) and a final with a global head, its warm but demanding tone, and timelines.
signals: You're applying to Tower Research Gurugram | The role is "Low Latency Software Developer" | Your test includes Linux commands or log parsing | Your final round is with a global head
prereq: trading-loops

--- lesson
:::words
- **GIFT City**: Gujarat International Finance Tec-City, India's international financial services centre near Gandhinagar.
- **Log parsing**: reading large text logs and extracting or aggregating fields efficiently.
:::

## The problem in plain words

Tower is one of the biggest trading-firm engineering employers in India, with a large Gurugram presence. Its loop is DSA at medium level plus deep language and systems questions, more than puzzles.

:::eli5
Tower's interview is like a mechanic's test that starts with a quick written paper and then hands you real engines (C++, Linux, networks) to talk through.
:::

## India presence

Offices in **Gurugram and GIFT City** among global offices (reference). Gurugram postings include a **Low Latency Software Developer** and a **Python data-science platform** role, both in office. A data vendor estimates about 1,800 employees worldwide, about 620 in South Asia (June 2026, unverified). No Bengaluru or Mumbai office was found. Tower lists "Software Engineer I" titles, suggesting a numbered ladder.

## The loop (candidate reports)

- **Online test → 2 technical interviews → HR**; some report 3–4 interviews with the last one held by a **"global head"**.
- Coding test: DSA at **medium** level.
- Topics: **C++, Python, OS, networking, Linux commands**, and **log-parsing** coding problems.
- Timeline: under two weeks in an April 2024 Gurgaon report; about four weeks in earlier reports.
- Tone: "warm" but "demanding on language and systems fundamentals rather than puzzle-solving alone" (prep site).

## How to use this

- Practise log parsing: stream a large file, aggregate by key, top-K, with memory limits (Python generators, C++ streams).
- Revise Linux: processes, signals, file descriptors, `grep`/`awk`/`sort`/`uniq`, `top`, `strace` basics.
- Revise networking: TCP vs UDP, multicast (market data often uses it), sockets.
- Read [How trading firms interview](/learn/trading-loops) for the low-latency C++ list.

--- revise
? Tower's India locations? :: Gurugram and GIFT City.
? Tower's reported loop? :: Online test → 2–4 technical rounds (final sometimes with a global head) → HR.
? Tower technical topics? :: C++, Python, OS, networking, Linux commands, log parsing.
? Tower's tone (prep site)? :: Warm but demanding on language and systems fundamentals.

--- notes
## India
Gurugram + GIFT City. Low-latency C++ and Python data-platform roles. ~620 South Asia staff (unverified).
## Loop
OA (DSA medium) → 2–4 tech (C++, Python, OS, networking, Linux, log parsing) → (global head) → HR. 2–4 weeks.
## India
Gurugram + GIFT City; no Bengaluru or Mumbai office found
Low-latency C++ developer and Python data-platform roles
~620 South Asia staff (vendor estimate, unverified)
Numbered ladder ("Software Engineer I")
## Loop
Online test with medium DSA
2–4 technical rounds; the last sometimes with a global head
C++, Python, OS, networking, Linux, log parsing
2–4 weeks
## Prep
Stream large files; aggregate with bounded memory
Linux: processes, signals, file descriptors, grep/awk/sort/uniq
Networking: TCP vs UDP, multicast, sockets

--- doubts
Q: Why would a trading firm ask Linux commands?
A: Engineers run, monitor and debug trading systems on Linux servers; being quick at the command line and understanding processes and networking is part of the job.

Q: Is Tower's final round with a "global head" technical?
A: Reports don't say. Prepare both a technical deep dive on your work and motivation questions.

--- exercises
[design] Find the 10 most frequent error codes in a 50 GB log file on a machine with 8 GB of RAM.
A: Stream the file line by line, parse the error code, and count in a hash map (the number of distinct codes is small). If distinct keys were huge, hash-partition into files on disk, count each partition, and merge per-partition top-10s with a heap. Shell version: `grep -o 'ERR[0-9]*' log | sort | uniq -c | sort -rn | head`.

--- pitfalls
- Skipping Linux and networking prep
- Loading a huge file into memory in a log-parsing round

--- quiz
Q: Which topic is distinctive in Tower's reported coding problems?
- UI layout
- *Log parsing
- Mobile apps
- Spreadsheets
W: Along with C++, OS, networking and Linux.

--- sources
- article :: Tower Research Capital interview reviews, Gurgaon (2024) :: Glassdoor :: https://www.glassdoor.ie/Interview/Tower-Research-Capital-Interview-E143628-RVW88872855.htm
- article :: Tower Research Capital software engineer interview guide :: Interview Query :: https://www.interviewquery.com/interview-guides/tower-research-capital-software-engineer
- article :: Tower Research Capital jobs :: Built In :: https://builtin.com/company/tower-research-capital/jobs
- article :: Tower Research Capital :: Wikipedia :: https://en.wikipedia.org/wiki/Tower_Research_Capital

=== graviton-guide
blurb: Graviton Research Capital in Gurugram: Core Technology C++ engineers, HPC, FPGA network and Java roles; a proctored online test, DSA and graph rounds with O(1)-per-packet thinking, deep C++ and OS questions (memory management, const), about a 27% reported offer rate, and its "results over titles" stance.
signals: You're applying to Graviton | The role is on the Core Technology team | You're asked to reorder packets in O(1) each | You're grilled on const and memory management
prereq: trading-loops

--- lesson
:::words
- **Core Technology team**: Graviton's team building "fast, robust trading infrastructure".
- **HPC (high-performance computing)**: large compute clusters for research and simulation.
- **Packet reordering**: network packets can arrive out of order; the receiver must deliver them in sequence.
:::

## The problem in plain words

Graviton is an India-headquartered trading firm whose engineering loops lean on DSA (especially graphs) and **very deep C++ and OS questions**. It says it cares about ideas and results, not titles.

:::eli5
Graviton's interview is like a physics exam where you can't just quote the formula; you have to explain why every term is there.
:::

## India presence

Graviton's own job postings are **Gurugram-based**: Software Engineer (C++) on Core Technology, HPC Engineer, Network Engineer (FPGA-based network devices, kernel-bypass networking), Senior Software Engineer (**Java** stack) and graduate roles; Support Engineer roles are in Gandhinagar (GIFT City). Its careers page lists Mumbai and overseas offices but omits Gurugram, which conflicts with its postings. **Genuine recruiter email comes only from @gravitontrading.com** (official).

## The loop (candidate reports)

- **Online test**: Python, Linux and data processing, with **camera and fullscreen proctoring**.
- **March 2026**: round 1 was **two DSA / graph-theory problems in about 60 minutes** (rejected). A related write-up: a **"packet receiver"** that reorders packets, and connected components, with emphasis on **O(1) per-packet processing**.
- **November 2025**: "grilled on C++/OS deep concepts like memory management and usage of const variables".
- Aggregate: difficulty 6.8/10 from 35 reports; about **27% get offers** (prep site).

## Culture

Graviton "does not give too much importance to tenure, titles and experience. What matters to us are ideas, execution, and results", and wants people who "challenge their own assumptions" (official). Expect to be levelled on interview performance and past scope, not your current title (inference).

## How to use this

- Practise graph problems (components, shortest paths, topological sort) under 30 minutes each.
- Revise C++: const (pointers vs pointees, const member functions), RAII, stack vs heap, smart pointers, move semantics.
- Practise streaming problems with strict per-item cost.

--- revise
? Where is Graviton's active engineering site? :: Gurugram (its postings), plus Gandhinagar support roles.
? Graviton OA topics? :: Python, Linux, data processing; camera + fullscreen proctoring.
? Reported Graviton coding themes? :: Graph theory; a packet receiver needing O(1) per packet.
? Graviton deep-dive topics? :: C++ and OS: memory management, const.
? Graviton's stated values? :: Ideas, execution and results over tenure and titles.

--- notes
## India
Gurugram (Core Tech C++, HPC, FPGA network, Java)
GIFT City support. Only @gravitontrading.com.
## Loop
Proctored OA (Python, Linux, data) → DSA/graphs (packet receiver, O(1)/packet) → C++/OS depth. ~27% offers.
## Culture
Results > titles; challenge assumptions.
## Prep
Graph problems in under 30 minutes each
C++ const, RAII, stack vs heap, smart pointers, move semantics
Streaming problems with constant per-item cost
Circular buffer for bounded reordering windows
Expect levelling from interview performance, not your title
Gurugram is the active engineering site despite the careers page
Proctored OA: camera on, fullscreen
Offers: about 27% of interviewees (aggregate)

--- doubts
Q: How do I reorder packets with O(1) work each?
A: If sequence numbers are bounded by a window, use a circular buffer indexed by sequence number modulo the window size, plus the next expected number. On arrival, store the packet in its slot; then while the slot for the next expected number is filled, deliver it and advance. Each packet is stored and delivered once.

Q: Does Graviton hire Java or Python engineers?
A: Yes: postings include a Senior Software Engineer on a Java stack, and the online test covers Python, Linux and data processing. C++ dominates Core Technology roles.

--- exercises
[say] Explain the difference between `const int* p`, `int* const p` and a const member function.
A: "`const int* p` is a pointer to a const int: you can move the pointer but not change the value through it. `int* const p` is a const pointer: it always points to the same int, but the int can change. A const member function promises not to modify the object's state, so it can be called on const objects."

--- pitfalls
- Shallow C++ const and memory knowledge
- Per-item work that grows with input in streaming problems
- Responding to recruiters not on @gravitontrading.com

--- quiz
Q: Which efficiency target appeared in a Graviton packet problem?
- O(n²) total
- *O(1) per packet
- O(log n) per byte
- None
W: Streaming systems must keep per-item work constant.

--- sources
- article :: Careers :: Graviton Research Capital :: https://www.gravitontrading.com/careers.html
- article :: Graviton SWE interview experience (2026) :: LeetCode Discuss :: https://leetcode.com/discuss/post/7650317/graviton-swe-interview-experience-round-v8qt2/
- article :: Graviton Research Capital interview reviews :: Glassdoor :: https://www.glassdoor.ca/Interview/Graviton-Research-Capital-Interview-Questions-E1494670.htm
- article :: Graviton Research Capital interview guide :: Dataford :: https://dataford.io/interview-guides/graviton-research-capital
- article :: Graviton HPC Engineer posting :: Greenhouse :: https://job-boards.greenhouse.io/gravitonresearchcapital/jobs/5807502002

=== quadeye-guide
blurb: Quadeye, one of the largest India-based proprietary trading firms (Gurugram): systems C++, full-stack, network and trade-monitoring roles; a graduate online test with algorithms, aptitude and speed maths; three or four rounds that can include mental maths and probability puzzles; and its record ₹60 lakh intern package.
signals: You're applying to Quadeye | Your online test includes speed maths | You're asked a probability puzzle in an engineering interview | You're a C++ systems engineer in Gurugram
prereq: trading-loops

--- lesson
:::words
- **Proprietary trading firm**: a firm trading its own capital.
- **Speed maths**: quick mental arithmetic under time pressure.
- **Expected value**: the probability-weighted average outcome.
:::

## The problem in plain words

Quadeye is an India-headquartered firm that "skews heavily toward engineering and research". It's the firm in this chapter most likely to give an engineer **mental maths and probability puzzles**.

:::eli5
Quadeye's interviews are like a cricket trial that also asks you to calculate the run rate in your head between deliveries.
:::

## India presence

Founded in 2007 (one listing says 2011), headquartered in **Gurugram**, with offices in Kolkata, Gandhinagar, Singapore, Hong Kong and New York (aggregators). Postings: **Systems Engineer (C++ Developer)**, Software Development Engineer (Full-stack), Network Engineer, Trade Monitoring Engineer, Operations Engineer, and Graduate Trading Technology and Research Engineer (in office). One posting calls it "one of the largest India-based proprietary trading firms".

## The loop (candidate reports)

- Gurgaon: **3–4 rounds**, the last HR (2024); four rounds (July 2025).
- One reviewer: "one of the rounds consisted of **mental maths** while the rest of the technical rounds involved **probability puzzles and brainteasers**"; most Quadeye reviews are for quant roles, so this may not apply to every software role.
- **Graduate trading technology**: an online test (algorithms, data structures, aptitude, **speed maths**) then technical interviews on **C++ and problem solving**, four rounds in total.

## Pay

Quadeye offered **₹60 lakh for a two-month internship** in 2026, about 4× the previous year (Bloomberg via Business Today).

## How to use this

- Warm up on mental arithmetic (multiplying two-digit numbers, percentages, fractions) for 10 minutes a day for two weeks.
- Revise probability: expected value, conditional probability, simple dice and coin problems.
- Prepare C++ systems depth as for the other firms.

--- revise
? Quadeye's HQ? :: Gurugram.
? Distinctive Quadeye test component? :: Speed maths and aptitude in the graduate online test.
? What may appear in Quadeye technical rounds? :: Mental maths, probability puzzles and brainteasers (reported, mostly quant roles).
? Quadeye 2026 intern package? :: About ₹60 lakh for two months.

--- notes
## India
Gurugram HQ (2007); Kolkata, Gandhinagar. Systems C++, full-stack, network, trade monitoring.
## Loop
OA (algorithms, DS, aptitude, speed maths) → 3–4 rounds (C++, problem solving; maybe mental maths, probability) → HR.
## Pay
Intern ₹60 L / 2 months (2026).
## Prep
Mental arithmetic for 10 minutes a day for two weeks
Probability: expected value, conditional probability, dice and coins
C++ systems depth as for other firms
Puzzle-heavy reports are mostly from quant roles
Ask whether your loop includes a maths round
Offices: Gurugram HQ, Kolkata, Gandhinagar, overseas
Roles: systems C++, full-stack, network, trade monitoring
Graduate track: four rounds in total
Intern 2026: ₹60 L for two months (4× the year before)

--- doubts
Q: How much maths should a Quadeye software candidate prepare?
A: A light warm-up: quick arithmetic and basic probability. The heavy puzzle reports come mostly from quant roles; C++ and problem solving matter most for engineers.

Q: Does Quadeye hire experienced engineers or only graduates?
A: Postings include experienced roles (Systems Engineer C++, full-stack, network, trade monitoring) as well as a graduate track. Most public interview reports are from graduates and quant roles.

--- exercises
[estimate] You roll two fair dice. What's the expected value of the larger number?
A: P(max ≤ k) = (k/6)², so P(max = k) = (2k − 1)/36. E = Σ k(2k − 1)/36 for k = 1..6 = (1 + 6 + 15 + 28 + 45 + 66)/36 = 161/36 ≈ 4.47.

[estimate] Compute 47 × 53 in your head.
A: (50 − 3)(50 + 3) = 2500 − 9 = 2491.

--- pitfalls
- Skipping a maths warm-up entirely
- Over-investing in puzzles at the expense of C++

--- quiz
Q: Which firm in this chapter is most likely to give engineers speed maths?
- Jane Street
- *Quadeye
- Two Sigma
- HRT
W: Jane Street officially doesn't ask engineers mental maths.

--- sources
- article :: Quadeye interview reviews :: Glassdoor :: https://www.glassdoor.com/Interview/Quadeye-Interview-Questions-E1911352.htm
- article :: Quadeye graduate trading technology engineer :: myinternships :: https://myinternships.in/job/quadeye-is-hiring-graduate-trading-technology-and-research-engineer-gurugram-8d5652
- article :: Quadeye company profile :: Built In :: https://builtin.com/company/quadeye
- article :: HFT firms hike intern pay to Rs 60 lakh for 2 months (2026) :: Business Today :: https://www.businesstoday.in/jobs/story/rs60-lakh-for-2-months-hft-firms-hike-intern-pay-to-attract-indias-top-engineering-talent-551588-2026-08-26

=== citadel-guide
blurb: Citadel Securities and Citadel: the growing Gurugram unit, the experienced-engineer format (one problem in four stages with the same engineer: design, implement, code review, extend under a new requirement), the campus pipeline (HackerRank, superday, leadership interview), C++ and OS topics, and the firm's stance on AI skill.
signals: You're applying to Citadel Securities Gurugram | You're told you'll work one problem through four stages | Your superday has a leadership interview | You're asked to prepare C++ for the HR screen
prereq: trading-loops

--- lesson
:::words
- **Citadel Securities**: a market maker, separate from **Citadel**, the hedge fund; both are Ken Griffin's firms.
- **Superday**: several back-to-back interviews on one day.
:::

## The problem in plain words

Citadel Securities' experienced-engineer interview gives you **one problem** and grows it through four stages with the same interviewer. Your early design choices follow you, so a design that can't extend costs you later.

:::eli5
It's like building a house while the client keeps visiting: first the plan, then the walls, then an inspection, then "we'd like a second floor". A good foundation makes the last stage easy.
:::

## India presence

- November 2024: planned to hire an India country head and more traders. June 2025: expanded India trading and **engineering** teams (about 10 people then); the Indian unit began trading locally in mid-2022. October 2025: an India push "unaffected by the Jane Street probe" (Bloomberg).
- **October 2026**: the **Gurugram** unit is moving to a nearby building early next year, nearly doubling its space for more headcount (reporting).
- No India engineering office for Citadel (the hedge fund) was found.

## Experienced engineers: the four-stage format

From Citadel Securities' official page (read via search summary; the page refused automated fetches):
1. **Design** the solution.
2. **Implement** it in a shared CoderPad-style environment.
3. **Code review**: discuss your own code's quality.
4. **Extend** it under a new requirement that "tests the limits of your current design".

The onsite runs about **4–5 hours**. Interviewers probe "the tradeoffs you made, the ones you didn't see". Assessed: system design, code quality and correctness, decisions under constraints, communication as the work changes. "How an engineer works through a problem in an interview turns out to be a pretty good preview of how they'll work."

## Campus and other reports

- Campus: four steps over about eight weeks: a 45-minute CoderPad round, three 45-minute interviews, a **team-specific leadership interview**, and a final review (official timeline, via prep site).
- Candidates report a HackerRank OA (two problems), an HR screen ("prepare to discuss C++"), a superday of about three interviews and leadership calls; topics include DP, graphs, heaps, C++ and OS, and distributed-systems questions; team matching after the superday is "quite unstandardized"; one called the leadership round "very high variance" (anecdotal).
- Finance-flavoured design (order books, low-latency pipelines) is reported. Citadel's engineering FAQ asks you to read the mission and values and say **why Citadel**.

## AI

No published in-interview AI ban was found. Citadel Securities' chief people officer said the firm looks at "AI skill" in campus hiring and, in August 2026, wrote that candidates should use AI tools daily (eFinancialCareers). That's about your **work habits**, not permission to use AI in a live round: ask.

## How to use this

- Practise one problem in four stages: design an order book, implement it, review your own code aloud, then add a new order type.
- Choose designs with clear seams (interfaces, separate matching from storage) so stage 4 is easy.
- Prepare C++ and OS fundamentals for the screen.

--- revise
? Citadel Securities' experienced format? :: One problem, four stages with the same engineer: design → implement → code review → extend.
? How long is the experienced onsite? :: About 4–5 hours.
? What does the extension stage test? :: The limits of your current design under a new requirement.
? Where is Citadel Securities in India? :: Gurugram, nearly doubling its office (Oct 2026).
? Citadel campus loop includes? :: CoderPad, three interviews, a team-specific leadership interview, a final review.

--- notes
## India
Gurugram; trading locally since 2022; engineering team growing; bigger office 2027.
## Experienced
1 problem × 4 stages (design, implement, review, extend); 4–5 h; trade-offs seen and unseen.
## Campus
HackerRank (2) → HR (C++) → superday (~3) → leadership (high variance) → team match.
## AI
Values "AI skill" at work; no stated interview policy → ask.
## Prep
Practise one problem in four stages: design, implement, review, extend
Build seams: separate matching, storage and output
Review your own code critically aloud
Prepare C++ and OS fundamentals for the screen
Have a real "why Citadel" from its mission and values
Treat the leadership interview as decisive
Ask about AI rules; "AI skill" at work isn't interview permission
Citadel (hedge fund) and Citadel Securities are different firms

--- doubts
Q: Is Citadel the same as Citadel Securities?
A: No. Citadel is a hedge fund; Citadel Securities is a market maker. Both are founded by Ken Griffin, and both run engineering hiring, but the India engineering presence found is Citadel Securities' Gurugram unit.

Q: What if my stage-1 design turns out wrong in stage 4?
A: Say so: name the limitation, explain the refactor you'd do and why, then do the smallest change that meets the new requirement. Interviewers probe "the ones you didn't see", so how you handle it is part of the signal.

--- exercises
[design] Stage 1 of a four-stage problem: design a limit order book. What seams do you build in for later stages?
A: Separate the order book (price levels, each a FIFO queue) from the matching engine (applies matching rules) and from event output (trades, acknowledgements). Use an interface for order types so a new type (stop or iceberg orders) plugs in later. Keep price levels in a sorted map plus a hash map from order id to its node for O(1) cancels.

--- pitfalls
- A first design that can't extend
- Not reviewing your own code critically in stage 3
- Treating the leadership interview as a formality

--- quiz
Q: In Citadel Securities' experienced format, why do early design choices matter so much?
- They're graded twice
- *The same problem is extended later, so a rigid design costs you in stage 4
- They're not graded
- Only the final code counts
W: The new requirement tests the limits of your design.

--- sources
- article :: Experienced professionals engineering interview process :: Citadel Securities :: https://www.citadelsecurities.com/careers/career-perspectives/our-engineering-interview-process/
- article :: Citadel Securities plans India push (2025) :: Citadel Securities :: https://www.citadelsecurities.com/news-and-insights/in_the_news/citadel-securities-plans-india-push-as-watchdog-seeks-liquidity/
- article :: Citadel Securities takes bigger India office in Gurugram (2026) :: CEOWORLD :: https://ceoworld.biz/2026/10/26/billionaire-ken-griffins-citadel-securities-takes-bigger-india-office-in-gurugram/
- article :: Citadel interview process 2026 :: Quantt :: https://www.quantt.co.uk/resources/citadel-interview
- article :: Engineering FAQs :: Citadel :: https://www.citadel.com/careers/career-perspectives/faqs-engineering-at-citadel/

=== optiver-guide
blurb: Optiver's Mumbai office (opened 2024) and its official software-engineer interview tips: technical discussions instead of LeetCode puzzles, confident C++, Java or Python, how data structures work in memory, computer architecture, networking and concurrency, a long online test and sometimes Zap-N games, colleague-style rounds and authentic behavioural answers.
signals: You're applying to Optiver Mumbai | Your test includes computer architecture and networking questions | You got Zap-N cognitive games | You're told interviews feel like solving a problem with a colleague
prereq: trading-loops

--- lesson
:::words
- **Zap-N**: a set of short neuro-cognitive games some candidates take as part of Optiver's assessment.
- **FPGA**: programmable hardware used for ultra-low-latency trading logic.
:::

## The problem in plain words

Optiver says plainly how it interviews engineers: discussions, not puzzles, with deep questions on how data structures behave **in memory** and how hardware, networks and concurrency constrain design.

:::eli5
Optiver's interview is like a pair of engineers sketching on a napkin: they want to see how you think aloud and adjust when the other person points out a problem.
:::

## Mumbai

The **Mumbai office opened in 2024** and is "central to Optiver's expansion into India", "rapidly growing across technology, quantitative research and trading" (official). Mumbai technology roles include **Senior Software Engineer** (leading projects and mentoring on trading infrastructure), **Lead Quantitative Engineer**, **Software Development Team Lead (C++ & FPGA)**, the first India **Data Engineer**, network and data-centre engineers, and internships. Contact: indiacareers@optiver.com.au. Separate senior and lead titles exist in India.

## Official interview tips (21 March 2025)

- "Instead of relying on standard Leetcode puzzles or brainteasers, you'll have engaging technical discussions."
- "Confident knowledge of a major object-oriented language (C++, Java, or Python) is key."
- Expect data structures and their complexity, **how they work in memory**, **computer architecture**, **networking**, **concurrency**, **memory management**, and how these constrain architecture.
- Use diagrams; ask about load, latency and edge cases.
- Interviews feel "more like solving a problem with a colleague than a one-sided examination"; interviewers look at how you break down complexity, adapt to new information and communicate.
- Behavioural rounds cover motivation and teamwork (STAR): "Be authentic… not a rehearsed script."

## Reported steps (anecdotal)

A long online test (one candidate: 4 hours with 2 coding questions and multiple-choice on computer architecture and networking) and, in some tracks, **Zap-N** games; a recruiter or behavioural screen ("why Optiver", conflict, feedback); then technical, live coding and architecture rounds. Glassdoor average about **16 days**. Experienced postings mention "a series of technical interviews focused on coding, systems design and engineering problem solving" (official).

## How to use this

- For each data structure you use, know its memory layout (contiguous vs pointer-based, cache effects).
- Revise TCP vs UDP, multicast, and what happens between a packet arriving and your code seeing it.
- Prepare authentic "why Optiver" and conflict stories, not scripts.

--- revise
? When did Optiver open in Mumbai? :: 2024.
? Optiver's official stance on puzzles for engineers? :: No standard LeetCode puzzles or brainteasers; technical discussions instead.
? Languages Optiver expects confidence in? :: A major OO language: C++, Java or Python.
? Beyond big-O, what does Optiver probe? :: How data structures work in memory, architecture, networking, concurrency, memory management.
? Optiver's behavioural advice? :: STAR, but authentic, not a rehearsed script.

--- notes
## Mumbai
Opened 2024; senior SWE, lead quant engineer, C++/FPGA team lead, data engineer, network/DC.
## Official tips (Mar 2025)
No LeetCode puzzles
OO language confidence
DS in memory
architecture
networking
concurrency
memory mgmt
diagrams
ask about load/latency/edges
colleague-style
authentic STAR.
## Reported
Long OA (coding + architecture/networking MCQ)
Zap-N (some)
behavioural screen
technical/live coding/architecture. ~16 days.

--- doubts
Q: What does "how data structures work in memory" mean in practice?
A: For example: a vector stores elements contiguously, so iteration is cache-friendly; a linked list scatters nodes, so each step may miss the cache; a hash map's open addressing vs chaining changes memory access patterns. Interviewers want you to connect these to latency.

Q: Do Optiver's Zap-N games matter for experienced engineers?
A: Reports mention them in some tracks; it's unclear whether experienced hires take them. Ask the recruiter. If you get them, rest well beforehand: they're timed cognitive games, not programming tests.

--- exercises
[say] Why might a sorted vector beat a balanced tree for a small, read-heavy order book?
A: "A sorted vector is contiguous, so binary search and scans hit the CPU cache well and there are no pointer chases or allocations per node. For a few hundred price levels, inserts that shift elements are cheap enough, and reads dominate. A tree has better big-O for inserts but more cache misses per lookup."

--- pitfalls
- Answering with big-O only, ignoring memory and cache
- A rehearsed behavioural script
- Not asking about load and latency in design

--- quiz
Q: What does Optiver say its interviews feel like?
- A one-sided exam
- *Solving a problem with a colleague
- A puzzle contest
- A trivia quiz
W: From its official tips for software engineers.

--- sources
- article :: Optiver interview tips for software engineers (2025) :: Optiver :: https://www.optiver.com/join-us/stories/optiver-interview-tips-for-software-engineers/
- article :: Optiver Mumbai :: Optiver :: https://www.optiver.com/join-us/locations/mumbai/
- article :: Senior Software Engineer, Mumbai :: Optiver :: https://optiver.com/working-at-optiver/career-opportunities/7216726002/
- article :: Optiver interview reviews :: Glassdoor :: https://www.glassdoor.com/Interview/Optiver-Interview-E243355-RVW91196695.htm

=== jane-street-guide
blurb: Jane Street's official software-engineer interview guidance: real code in any language (no bonus for OCaml), no mental maths or puzzles for engineers, open-ended problems where the journey matters more than the final snapshot, in-person finals, its India roles (Mumbai infrastructure and data-centre), ML engineer roles (performance, compilers, infrastructure) and the 2025 SEBI action.
signals: You're applying to Jane Street | You wonder whether to use OCaml | You're an ML performance or compiler engineer | You want to know if Jane Street hires software engineers in India
prereq: trading-loops

--- lesson
:::words
- **OCaml**: a functional programming language Jane Street uses heavily internally.
- **ML performance engineer**: an engineer who makes model training and inference run faster on GPUs.
:::

## The problem in plain words

Jane Street publishes clear guidance and keeps it simple: write real code in the language you know best, talk through your thinking, and expect open-ended problems. In India its roles are mostly infrastructure, not core software engineering.

:::eli5
Jane Street's interview is like a long walk with a colleague while solving a problem: they care more about the conversation on the way than the exact spot where you stop.
:::

## Official guidance

From Jane Street's "Preparing for a software engineering interview" and "Interviewing" pages (official):
- Stage one is a technical interview over **Zoom**; final rounds are **in person**, "collaborating on a series of coding problems".
- Write "code in a real programming language in these interviews, not pseudocode". Any language: "We also don't award bonus points for using a functional language like OCaml." "If OCaml isn't your strongest language, then don't use it."
- "We don't ask software engineers to do mental math, or math olympiad questions, or to contemplate logic puzzles", and it avoids "algorithm bingo and puzzles with clever 'aha' solutions".
- Problems are open-ended with several reasonable approaches: "The journey through the interview is a lot more important than the snapshot of the solution at the end of it."
- The core question: "are they someone we want to work with?" Habits it suggests: be nice, be clear, know your language, know what you don't know.
- Logistics: interviews Monday to Friday in business hours ("We don't interview on the weekends"); travel and hotel paid; you hear back "within a week"; experienced hires may reapply when "your experience or circumstances have significantly changed".

Reports: the phone screen is "LeetCode-style and more academic", onsite coding "a little bit more practical", about 5 hours (interviewing.io); another source describes 3–4 long coding rounds of about 70 minutes (prep sites).

## India

Official careers pages list Amsterdam, Chicago, Hong Kong, London, New York and Singapore. India postings found are **Mumbai Data Centre Engineer** and **Infrastructure Engineer (India)** roles; no India software-engineer posting was found. Core software roles mean relocating. In **July 2025 SEBI accused Jane Street entities** of influencing index prices on expiry days; it was later allowed to resume trading (reporting).

## ML engineer roles

- **ML Performance Engineer** (New York): low-level GPU knowledge (PTX, SASS, warps, Tensor Cores, memory hierarchy), CUDA-GDB and Nsight, GPU-cluster networking (InfiniBand, RoCE, NVLink); one listing gives a **base of 300,000 USD**.
- **ML Compiler Engineer**: PyTorch, JAX, TensorFlow; Inductor and XLA; Triton.
- **Machine Learning Engineer**: training and inference infrastructure, PyTorch preferred.
- The MLE internship onsite has **2–4 technical rounds, 1–2 of them on ML engineering**; reports say coding and algorithms dominate, with ML and general system design and probability questions (for example modelling a Poisson arrival rate).

## How to use this

- Use your strongest language; practise open-ended problems where you explain trade-offs as you go.
- Say "I don't know" when you don't; it's one of the stated habits.
- If you're in India, decide whether you'd relocate before applying for core roles.

--- revise
? Should you use OCaml at a Jane Street interview? :: Only if it's your strongest language; there's no bonus for it.
? Does Jane Street ask engineers mental maths or puzzles? :: No, officially.
? Pseudocode at Jane Street? :: Not accepted; write real code.
? What matters more than the final solution at Jane Street? :: The journey: how you reason and collaborate.
? Jane Street's core question about candidates? :: "Are they someone we want to work with?"
? Jane Street's India roles found? :: Mumbai data-centre and infrastructure engineers.
? How quickly does Jane Street reply after interviews? :: Within a week (official).

--- notes
## Official
Zoom → in-person finals. Real code, any language, no OCaml bonus. No maths/puzzles for SWE. Open-ended; journey > snapshot. "Someone we want to work with?" Weekdays only; travel paid; reply in a week; reapply after significant change.
## India
Mumbai infra + data-centre only; core SWE = relocate. SEBI action Jul 2025.
## ML
Performance (GPU low level), compilers (Inductor, XLA, Triton), infra (PyTorch). 1–2 ML rounds of 2–4.
## Prep
Use your strongest language
Practise open-ended problems with several approaches
Explain trade-offs as you go
Say "I don't know" when you don't
Decide on relocation before applying for core roles from India
Book weekday slots; interviews are never on weekends
Expect in-person finals with travel paid
MLE: 1–2 ML-engineering rounds plus coding
Reapply only after a significant change in experience

--- doubts
Q: Is Jane Street's phone screen like LeetCode?
A: Reports call it "LeetCode-style and more academic", with the onsite more practical. Officially, it avoids "aha" puzzles; expect clear algorithmic problems you can reason through.

Q: Is Jane Street's process the same for experienced hires?
A: Mostly, but it says processes outside the standard one "can be a bit more bespoke". Ask the recruiter what your loop includes.

--- exercises
[say] You're stuck halfway through a Jane Street problem. What do you say?
A: "Here's where I am: the approach works for the simple case, but I don't yet see how to handle overlapping intervals without rescanning. I'm considering keeping them sorted by start, or a sweep line. Let me try the sweep on a small example." Naming what you don't know is one of the habits Jane Street lists.

--- pitfalls
- Choosing OCaml to impress
- Pseudocode
- Focusing on the final answer over the reasoning
- Expecting core India software roles

--- quiz
Q: Jane Street's official view on using OCaml in interviews is…
- Required
- Earns bonus points
- *No bonus; don't use it unless it's your strongest language
- Forbidden
W: From its official preparation page.

--- sources
- article :: Preparing for a software engineering interview :: Jane Street :: https://www.janestreet.com/preparing-for-a-software-engineering-interview/
- article :: Interviewing at Jane Street :: Jane Street :: https://www.janestreet.com/join-jane-street/interviewing/
- article :: Machine Learning Performance Engineer :: Jane Street :: https://janestreet.com/join-jane-street/position/7449077002
- article :: Machine Learning Compiler Engineer :: Jane Street :: https://www.janestreet.com/join-jane-street/position/8922042002
- article :: Jane Street interview questions :: interviewing.io :: https://interviewing.io/jane-street-interview-questions
- article :: Citadel unaffected by Jane Street probe, eyes India expansion (2025) :: Bloomberg :: https://www.bloomberg.com/news/articles/2025-10-16/citadel-unaffected-by-jane-street-probe-eyes-india-expansion

=== hrt-guide
blurb: Hudson River Trading's official engineering-interview guidance (October 2025): Zoom screens then onsite coding, debugging and design (some in person), no "burst of insight" questions, C++ or Python with systems knowledge, reading code in an unfamiliar language, the same tests at every level (managers included), communication rated as highly as technical skill, its ranked failure list, AI cheating rules and its Mumbai roles.
signals: You're applying to HRT | You're a senior or a manager and wonder if you'll be tested on coding | You're asked to read code in a language you don't know | You want HRT's own list of why candidates fail
prereq: trading-loops

--- lesson
:::words
- **Trading Tech vs R&D (HRT)**: Trading Tech is about 70% C++ and fights latency; R&D is about 70% Python and fights scale.
- **Teachability**: taking hints and applying earlier discussion to later questions.
:::

## The problem in plain words

HRT tests everyone the same way, including senior engineers and managers, and rates **communication as highly as technical ability**. Its own failure list is the best single guide to trading-firm interviews.

:::eli5
At HRT even the team captain plays the trial match, and the selectors listen to how you call the shots as closely as they watch your batting.
:::

## The process (official, 2 October 2025)

- **Zoom calls** first (exploratory or straight to technical phone screens), then an **onsite** of coding and debugging rounds, technical design discussions and team fit. HRT prefers at least some onsite rounds **in person**.
- "We do our best to stray away from 'burst of insight' leet-code style questions."
- Languages: **C++, Python**, or TypeScript/Python for full-stack. Some problems ask you to **read code in an unfamiliar language**.
- **Trading Tech ≈ 70% C++ / 30% Python** (main challenge: latency); **R&D ≈ 70% Python / 30% C++** (main challenge: scale). C++ roles expect low-level knowledge of how computers work; Python roles still expect basics like virtual memory.
- **"We administer the same technical tests to candidates at all levels."** Engineers **and engineering managers** make individual technical contributions every quarter, so managers are tested on coding.
- **"We rate our engineers as much on communication as we do on technical ability."** It wants real interest in the work, not "cheerleaders".

An older description (2021, possibly outdated; HRT says it revises the process regularly): a timed take-home on HackerRank or Codility (books and the internet allowed for language reference), about two 45-minute phone screens, then an onsite; scored on idiomatic modern code, systems knowledge (memory, I/O, process management), methodical problem solving and **teachability**. It advised over-communicating when you need thinking time, change approach or make a mistake.

## Why candidates fail (official, ranked)

1. Shallow fundamentals ("how compilers implement virtual classes or how Python list memory grows")
2. Communication problems
3. Not listening or understanding the problem before coding, or interrupting
4. Over-engineering instead of a practical solution
5. Arrogance
6. Indifference or no visible passion
7. Cheating

## AI and cheating

Some candidates use LLMs in early stages; later stages make it harder, and **cheaters aren't invited to interview again** (official).

## India

The official offices page lists **Mumbai** (BKC). Postings found: Senior Network Engineer, **TradeOps Engineer**, Security Engineer, business development and finance roles; **no core C++/Python software posting in India** was found.

## How to use this

- Learn how your language works underneath: Python list growth, dict hashing, C++ vtables and allocation.
- Practise reading unfamiliar code: pick a small Rust or Go file and explain what it does.
- Over-communicate: say when you need a moment, when you change approach and when you spot a mistake.

--- revise
? Does HRT test senior engineers and managers on coding? :: Yes, the same technical tests at all levels.
? How does HRT weigh communication? :: As much as technical ability.
? HRT Trading Tech vs R&D languages? :: Trading Tech ~70% C++ (latency); R&D ~70% Python (scale).
? Unusual HRT task? :: Reading code in an unfamiliar language.
? HRT's top three failure reasons? :: Shallow fundamentals, communication problems, not listening before coding.
? HRT's rule on cheaters? :: Not invited to interview again.

--- notes
## Process (Oct 2025)
Zoom → onsite (coding, debugging, design, team fit; some in person). No burst-of-insight questions. C++/Python (TS for full-stack). Read unfamiliar code. Same tests at all levels, managers code.
## Weighting
Communication = technical. Interest, not cheerleading. Teachability.
## Fail list
Fundamentals
communication
not listening
over-engineering
arrogance
indifference
cheating.
## India
Mumbai: network, TradeOps, security; no core SWE found.
## Prep
Python internals: list growth, dict hashing
C++ internals: vtables, allocation, cache misses
Read an unfamiliar Go or Rust file and explain it
Over-communicate when you need time or change approach

--- doubts
Q: I'm a manager. Do I really need to code at HRT?
A: Yes. HRT says engineering managers make individual technical contributions every quarter and that it gives the same technical tests at all levels.

Q: Does HRT give a take-home?
A: Its 2021 description included a timed take-home on HackerRank or Codility; its 2025 post describes Zoom calls then an onsite and says the process is revised regularly. Ask the recruiter what's current.

--- exercises
[say] Explain how a Python list grows when you append.
A: "A list is a dynamic array of pointers. When it's full, CPython allocates a bigger array, over-allocating by roughly an eighth plus a constant, copies the pointers and frees the old array. That makes append amortised O(1), with an occasional O(n) copy."

[fix] A candidate interrupts the interviewer twice, then builds an elaborate class hierarchy for a 30-line problem. Which HRT failure reasons apply?
A: Not listening (interrupting, coding before understanding) and over-engineering. A better approach: restate the problem, confirm, then write the simplest correct solution and mention what you'd abstract if it grew.

--- pitfalls
- Interrupting the interviewer
- Over-engineering a practical problem
- Arrogance as a senior candidate
- Using an LLM in early stages

--- quiz
Q: What does HRT say it rates as highly as technical ability?
- Speed
- *Communication
- Years of experience
- Finance knowledge
W: From its October 2025 engineering post.

Q: At HRT, senior candidates…
- Skip coding
- *Take the same technical tests as everyone
- Only do system design
- Only meet managers
W: HRT administers the same tests at all levels.

--- sources
- article :: Engineering and interviewing at HRT (2025) :: Hudson River Trading :: https://www.hudsonrivertrading.com/hrtbeat/engineering-and-interviewing-at-hrt/
- article :: How to prepare for your SWE interview (2021) :: Hudson River Trading :: https://www.hudsonrivertrading.com/hrtbeat/interview-at-hrt/
- article :: HRT offices :: Hudson River Trading :: https://www.hudsonrivertrading.com/offices/
- article :: Applying AI to trading :: Hudson River Trading :: https://www.hudsonrivertrading.com/hrtbeat/ai-trading/

=== two-sigma-guide
blurb: Two Sigma's official software-engineering interview page: up to three rounds, three 60-minute technical interviews in a shared editor (C, C++, Java or Python; concurrency and design patterns included), hints given, a strict AI ban, recommended preparation books, and the fact that it has no India office.
signals: You're applying to Two Sigma (New York or London) | You want to know whether AI is allowed | Your technical round includes concurrency | You're in India and wondering about Two Sigma
prereq: trading-loops

--- lesson
:::words
- **Codepair environment**: a shared online editor where you and the interviewer see the same code.
:::

## The problem in plain words

Two Sigma publishes a clear, classic process (three technical interviews, then experience rounds) and bans AI tools outright. It has **no India office**, so India candidates must be willing to relocate.

:::eli5
Two Sigma's process is a well-signposted exam hall: three papers, clear rules, and anyone caught with a calculator they weren't allowed is out.
:::

## Official process

From Two Sigma's "Interviewing for Software Engineering" page (official):
- Standard: **up to 3 interview rounds**.
- The technical round is **three 60-minute interviews** in a shared codepair environment, possibly with a systems-design exercise. Then "feedback is compiled and a recommendation is made".
- Later rounds (about 60 minutes each) cover your experience and past projects.
- Languages: **C, C++, Java or Python**.
- Topics: big-O, tree and graph traversal, recursion, search and sort, hash tables, **concurrency**, **OO design patterns**.
- Evaluated: coding, CS knowledge, **testing**, design and architecture, problem solving; the goal is "clean, scalable code". **Interviewers give hints.** "The brute-force approach isn't always best": analyse before coding.
- You may decline to discuss confidential topics from your current employer.
- Recommended prep: HackerRank, CareerCup, TopCoder, *Cracking the Coding Interview*, *Elements of Programming Interviews* (Python), *The Algorithm Design Manual*.
- **"Use of ChatGPT or any other AI tool is strictly prohibited."** Suspected use may lead to disqualification at Two Sigma's "sole discretion".

Candidate reports: an HR call, a HackerRank test, then 60-minute Python rounds (for example "implementing a mock database class") or LeetCode-hard rounds; about **26 days** to hire (Glassdoor).

## India

Offices: New York (HQ), Houston, Chicago, Palm Beach Gardens, London, Tokyo, Hong Kong, Shanghai. **No India office.**

## How to use this

- Prepare a classic DSA plus concurrency and design-patterns base.
- Practise "mock database" style problems: a small class with get/set/delete and transactions.
- Never use AI during any stage.

--- revise
? Two Sigma's technical round? :: Three 60-minute interviews in a shared editor, possibly with systems design.
? Two Sigma's languages? :: C, C++, Java or Python.
? Topics Two Sigma lists beyond DSA? :: Concurrency and OO design patterns.
? Two Sigma's AI rule? :: Strictly prohibited; suspected use may disqualify.
? Does Two Sigma have an India office? :: No.

--- notes
## Official
≤ 3 rounds
technical = 3 × 60 min (codepair, maybe design)
experience rounds
C/C++/Java/Python
big-O, trees/graphs, recursion, sort/search, hashing, concurrency, patterns
testing
hints given
AI banned.
## Reports
HackerRank; mock database class; LC hards; ~26 days.
## India
No office.
## Prep
Classic DSA plus concurrency and design patterns
"Mock database" problems with transactions
Analyse before brute force
Never use AI in any stage

--- doubts
Q: Can I mention confidential work from my current job?
A: Two Sigma says you may decline to discuss confidential topics. Describe the problem and your approach in general terms instead.

Q: Does Two Sigma ask system design?
A: Its technical round "possibly" includes a systems-design exercise (official), and later rounds cover your past projects. Prepare one design and a project deep dive.

--- exercises
[design] Implement the interface of a "mock database class" with transactions, as Two Sigma reports describe.
A: Methods: set(key, value), get(key), delete(key), begin(), rollback(), commit(). Keep a base dict and a stack of change logs; each write inside a transaction records the key's previous value (or a "missing" marker) once per transaction; rollback restores from the top log and pops it; commit pops the log (or merges it into the parent).

--- pitfalls
- Using any AI tool
- Jumping to brute force without analysis
- Skipping concurrency and design-pattern revision

--- quiz
Q: What is Two Sigma's AI policy for interviews?
- Allowed for boilerplate
- *Strictly prohibited
- Allowed in system design
- Not stated
W: Suspected use may disqualify.

--- sources
- article :: Interviewing for software engineering :: Two Sigma :: https://www.twosigma.com/careers/interviewing-at-two-sigma/interviewing-for-software-engineering/
- article :: Two Sigma interview reviews :: Glassdoor :: https://www.glassdoor.com/Interview/Two-Sigma-Interview-E241045-RVW97404613.htm

=== trading-more-firms
blurb: More trading and quant firms with Indian engineering roles: IMC (Mumbai, growing faster than expected), AlphaGrep (Mumbai and Bengaluru, ultra-low-latency systems), Squarepoint (Bengaluru), Millennium (Bengaluru and Mumbai), Jump (Mumbai infrastructure, GIFT City), WorldQuant and QRT (thin evidence), and D. E. Shaw's Gurugram network roles.
signals: You want more trading-firm targets in India | You're applying to IMC Mumbai or AlphaGrep | You see a Squarepoint or Millennium role in Bengaluru | You're building a trading-firm target list
prereq: trading-loops

--- lesson
:::words
- **Multi-manager hedge fund**: a fund that allocates money to many independent trading teams (for example Millennium).
:::

## The problem in plain words

Beyond the big names, several firms hire engineers in India, but public interview detail is thin. This page lists what's known so you can build a target list and ask the right questions.

:::eli5
These are the smaller restaurants on the same street: good food, few reviews. Go in knowing the menu changes and ask the waiter.
:::

## The firms

| Firm | India sites | What's known |
|---|---|---|
| **IMC Trading** | Mumbai (Worli) | Moved to a larger office; MD: "The India office was growing faster than anticipated" (official). Operations and graduate software engineers quoted. Intern package ₹50 lakh for two months (2026). An aggregator says it opened in 2021 with C++, SRE and performance roles (unverified) |
| **AlphaGrep** | Mumbai HQ, Bengaluru | Quantitative Developer roles on "proprietary ultra-low latency trading systems"; hires 0–2-year quant developers; internships |
| **Squarepoint Capital** | Bengaluru | In-office roles, including one "developing trading strategies and supporting infrastructure" and a Python automation developer; it "specializes in developing automated trading systems" |
| **Millennium** | Bengaluru, Mumbai | Reportedly opened in Bengaluru in 2022; hired researchers, engineers and technologists in 2023; one snippet claims 400+ staff in 2026 (conflicting) |
| **Jump Trading** | Mumbai, GIFT City (Gurugram listed) | "Launched our India office in 2019"; postings are infrastructure (low-latency networks), data-centre and HPC operations; no core software posting found |
| **WorldQuant** | Bengaluru, Delhi, Mumbai (guide) | Research offices; ownership claims unverified |
| **QRT** | Mumbai | Grew its Mumbai office and hired an India COO (unverified); no engineering detail |
| **D. E. Shaw India** | Gurugram (and Hyderabad, Bengaluru) | Hires software and network engineers; see [D. E. Shaw](/learn/deshaw-process) |

No official interview material was found for IMC, Jump, Squarepoint, AlphaGrep, Millennium, WorldQuant or QRT engineering roles in India. Expect the Indian prop-firm pattern (online test, DSA, C++ and OS depth) at India-headquartered firms, and the published practical style at global firms (inference).

## How to use this

- Ask each recruiter: the round list, the language, whether maths or puzzles appear, AI rules, and whether the role is core software or infrastructure.
- Prepare the low-latency basics from [How trading firms interview](/learn/trading-loops).

--- revise
? IMC's India office? :: Mumbai (Worli); growing faster than anticipated.
? AlphaGrep builds what? :: Proprietary ultra-low-latency trading systems; Mumbai HQ, Bengaluru.
? Squarepoint's India site? :: Bengaluru.
? Jump Trading's India roles? :: Mostly infrastructure, data-centre and HPC operations (Mumbai, GIFT City).
? IMC 2026 intern package? :: About ₹50 lakh for two months.

--- notes
IMC Mumbai (growing; ₹50 L intern)
AlphaGrep Mumbai/BLR (ultra-low latency, 0–2 yr quant devs)
Squarepoint BLR (automated trading, Python automation)
Millennium BLR/Mumbai (since 2022)
Jump Mumbai/GIFT (infra)
WorldQuant, QRT (thin)
D. E. Shaw Gurugram (SWE + network).
Ask: rounds, language, maths, AI, core vs infra.
## Prep
Ask: number and order of rounds
Ask: language and C++ depth
Ask: maths or probability questions?
Ask: AI rules for each round
Ask: core trading systems or infrastructure?
India-HQ firms: expect Tower/Graviton/Quadeye-style loops
Global firms: expect Optiver/HRT-style loops

--- doubts
Q: How should I prepare for a firm with no public interview details?
A: Use the closest pattern: India-headquartered prop firms resemble Tower, Graviton and Quadeye (online test, DSA, C++/OS depth, maybe maths); global firms resemble Optiver or HRT. Then ask the recruiter for specifics.

Q: Which of these firms has the clearest India engineering growth signal?
A: IMC's MD said the Mumbai office was "growing faster than anticipated" and it moved to a larger office (official). For the others, evidence is postings and secondary reports.

--- exercises
[plan] Write five questions to ask an AlphaGrep recruiter before the first round.
A: How many rounds and in what order? Which language, and how deep into C++ internals? Will there be maths or probability questions? Is AI allowed in any round? Is the role on the trading-systems team or infrastructure, and what does a typical first project look like?

--- pitfalls
- Assuming a global firm's India role is core software
- Preparing without asking the recruiter for the round list

--- quiz
Q: Which firm's India postings found were mostly infrastructure and data-centre roles?
- AlphaGrep
- IMC
- *Jump Trading
- Squarepoint
W: Along with HRT and Jane Street.

--- sources
- article :: New IMC Mumbai office signals next growth phase in India :: IMC :: https://www.imc.com/in/articles/new-imc-mumbai-office-signals-next-growth-phase-in-india
- article :: AlphaGrep jobs :: Greenhouse :: https://job-boards.greenhouse.io/alphagrepsecurities/jobs/4040439002
- article :: Squarepoint Capital jobs :: Built In :: https://builtin.com/company/squarepoint-capital/jobs
- article :: Jump Trading company profile :: Built In :: https://builtin.com/company/jump-trading-group
- article :: HFT and prop trading firms in India :: QuantInsti :: https://www.quantinsti.com/articles/hft-prop-trading-firms/
