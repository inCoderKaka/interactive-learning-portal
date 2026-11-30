import { md } from "@/content/ai/md";

/**
 * Chapter overview pages for Interview Craft (req3 Craft pass), written for first-time learners. Each replaces the old
 * chapter lesson in content/craft.ts once the chapter's pages are written.
 */
export const CRAFT_OVERVIEWS: Record<string, string> = {
  "craft-hiring": md`
## What this chapter is about

Before you prepare for any interview, it helps to know how the machine on the other side works. A tech hiring process is a pipeline: a recruiter, one or two screens, a loop of four to six interviews, then a decision made by someone who usually wasn't in the room. Each step needs something different from you.

Five pages:

1. **The pipeline.** The stages from application to offer, who's who (recruiter, hiring manager, bar raiser, hiring committee) and who actually decides at different companies.
2. **Levels across companies.** What "mid" (Google L4 equivalent) and "senior" (Google L5 equivalent) are called at 26 companies, typical years of experience in India and the US, and why titles mislead.
3. **How your level is decided.** Years set the range, interviews set the rung; how to raise the level question early and what to do after a downlevel.
4. **How you're scored.** Structured interviews, rubrics, written feedback, debriefs and committees, and why saying your reasoning out loud matters so much.
5. **Interviewer variance.** How much depends on luck, what you control, and the maths of applying to several companies.

:::tip The one idea to keep
Interviewers can only score what they can write down, and one round is one noisy draw. Make evidence easy to write, and give yourself several draws.
:::
`,
  "craft-search": md`
## What this chapter is about

Getting interviews, and planning the search so offers arrive together. Most engineers lose more by searching badly (one company at a time, online applications only, an early number to a recruiter) than by any single interview.

Five pages:

1. **Resumes.** What really filters resumes (not the "ATS rejects 75%" myth), one page, impact bullets with numbers, India conventions.
2. **Referrals and outreach.** Referred applicants get interviewed about 13 times as often as online applicants; who to ask, what to send, and why cold referrals from strangers help little.
3. **The recruiter call.** What it sets (level, timeline, the pay anchor), how to handle current and expected CTC, and the questions to ask.
4. **Preparation plans.** How long, in what order for mid and senior candidates, and why mock interviews matter so much.
5. **Running processes in parallel.** Ordering companies, aligning offers, extensions, cool-downs and India's notice periods.

:::tip The one idea to keep
Start the slow processes first, warm up on lower-priority companies, and never name an expected CTC before the level is agreed.
:::
`,
  "coding-round": md`
## What this chapter is about

How to run every kind of interview round, independent of the technical content (which lives in the DSA, HLD, LLD and AI areas). Each round type has a shape: a time plan, things the interviewer is listening for, and predictable ways candidates lose points.

Seven pages:

1. **Online assessments.** Timed, auto-graded tests, partial credit, and what proctoring records.
2. **The coding round, out loud.** The 45 minutes minute by minute, checklists for clarifying and testing, and how Google, Meta, Amazon, banks and trading firms differ.
3. **The system design round.** Running the hour, what senior candidates must show, finding the hidden requirement.
4. **Object-oriented design and machine coding.** India's eliminating 90-minute build, how it's scored, and the time plan.
5. **ML and AI engineer rounds.** ML system design, breadth, depth, ML coding and project deep dives, company by company.
6. **AI tools and in-person rounds.** Who bans AI, who provides it, who grades it, and the default rule.
7. **Onsite logistics.** Equipment, backups, whiteboards, breaks and the night-before checklist.

:::tip The one idea to keep
Every round is scored on process as much as answers: clarify, plan out loud, check your own work, and summarise.
:::
`,
  behavioral: md`
## What this chapter is about

Behavioural rounds ask about real past situations, because past behaviour predicts future behaviour. They're scored against each company's values, and at senior level they help decide your level.

Four pages:

1. **STAR answers and a story bank.** The structure, "I" not "we", numbers in results, and a bank of six to eight stories covering twelve themes (with a grid to fill in).
2. **The prompts every company asks.** Twelve themes, what strong answers show, and the follow-ups that come next.
3. **Company values side by side.** Google's attributes, Amazon's 16 Leadership Principles, Netflix's culture memo, Microsoft's growth mindset and more, and how to re-emphasise one story for each.
4. **Senior behavioural.** Scope, influence across teams, conflict with leaders and raising others.

:::tip The one idea to keep
Same facts, different emphasis: know which part of each story each company is listening for.
:::
`,
  "craft-situations": md`
## What this chapter is about

The moments that go wrong in real interviews, and what to do in each. Most have a short, practised response; the common thread is to stay talking, stay factual, and fix problems out loud.

Eight pages:

1. **Going blank and getting stuck.** An unsticking routine, taking hints, and the last fifteen minutes.
2. **Difficult interviewers.** Silent, distracted, rude, wrong hints, disagreements, switched questions, and reporting a bad round.
3. **Mistakes and seen questions.** The narrated pivot, late bugs, misreads, and the honest options when you've seen the question.
4. **Technical failures.** Outages, crashed editors, proctoring incidents, oversized take-homes, unfamiliar languages and off-level questions.
5. **Awkward questions.** Layoffs, gaps, short tenures, being let go, failures, "biggest weakness" and "other offers?".
6. **Language and accent.** Accent bias, thinking aloud in a second language, and practical techniques.
7. **Nerves and energy.** What works (practice under observation, reappraisal, slow breathing, sleep), what doesn't, and recovering mid-loop.
8. **The last five minutes.** Questions by interviewer type, follow-ups and thank-you notes.

:::tip The one idea to keep
Silence and invention are the two big mistakes. Say what's happening, say what you'll do, and be honest.
:::
`,
  "craft-offers": md`
## What this chapter is about

Turning an offer into a good decision. Offers are written to look good; Indian CTC figures mix certain and uncertain money, stock hides its shape across years, and the weeks between offer and joining have their own risks in India.

Four pages:

1. **Reading an offer.** CTC split into certainty buckets, vesting shapes, ESOP liquidity, bank and trading-firm packages (with a year-by-year comparer).
2. **Negotiating.** Ten rules, scripts for each stage, what's negotiable at different companies, and what the research says.
3. **India offer-stage norms.** Notice periods and buyouts, background checks, clawbacks, revocations, counter-offers and the safe order of steps.
4. **Comparing offers beyond money.** Manager, team, growth, brand, stability, and a weighted scorecard.

:::tip The one idea to keep
Compare four years, not one; get everything in writing; and don't resign until the written offer and buyout terms are in hand.
:::
`,
  biases: md`
## What this chapter is about

Bias means a systematic tilt in judgement: the same mistake, in the same direction, again and again. It works on both sides of the interview table and in how you prepare and decide. Each page says how strong the evidence is (strong, moderate, weak or contested) and gives a countermeasure that works.

Four pages:

1. **Your biases while interviewing.** Locking onto the first idea, defending a failing approach, misreading silence, over-noticing slips, misjudging your own performance, and choking under observation.
2. **Interviewer biases against you.** First impressions, confirmation, confidence read as competence, accent, similarity and pedigree, and what structured interviews do about them.
3. **Biases in how you prepare.** Recognition vs recall, spacing, interleaving, survivorship bias and the planning fallacy.
4. **Biases in evaluating offers.** Anchoring, loss aversion, brand, present bias and sunk cost, with a scorecard that counters most of them.

:::tip The one idea to keep
Don't rely on noticing bias in the moment; you won't. Build small habits (name alternatives, write things down, compare four-year totals) that catch it for you.
:::
`,
  "google-loop": md`
## What this chapter is about

Google runs one of the most standardised hiring processes in tech, with real engineering hiring in Bengaluru and Hyderabad. The people who decide never meet you: a hiring committee reads what your interviewers wrote. So the craft is making strong evidence easy to write down.

Four pages:

1. **Process, levels and timelines.** L3 to L6, the recruiter call, the phone screen in a plain doc, the onsite with at least one in-person round (since 2025), the committee, team match and retry rules.
2. **How each round is scored.** The four attributes, the scoring scale, what coding and design interviewers write, how the committee reads the packet, and how to avoid a downlevel.
3. **Googleyness and leadership.** What the round assesses, reflective and hypothetical questions, and what leadership means at L4 vs L5.
4. **ML engineers, DeepMind and offers.** ML rounds, Google DeepMind's Bangalore hiring, team match, offers and common mistakes.

:::tip The one idea to keep
The committee only knows what's on paper: think aloud, state complexity and trade-offs, and test your code, so every interviewer can write a strong packet.
:::
`,
  "craft-amazon": md`
## What this chapter is about

Amazon hires more engineers in India than almost anyone, in Bengaluru, Hyderabad and Chennai. Its loop is unusually explicit: an online assessment, then four rounds in which every interviewer also tests some of the 16 Leadership Principles, and a bar raiser from outside the team who leads the debrief.

Four pages:

1. **Process and levels.** SDE I to III, the online assessment and work-style survey, the phone screen, the loop and the five-day outcome.
2. **The Leadership Principles.** How they're asked, how many stories you need, and what bar raisers listen for.
3. **Coding, design and the bar raiser.** Code without an IDE, design objectives, India's LLD round and how the debrief works.
4. **ML roles and offers.** The applied-scientist loop, levelling, the back-loaded RSU vesting and what you can negotiate.

:::tip The one idea to keep
At Amazon a weak behavioural answer can sink strong code: bring one or two specific, "I"-centred stories per principle.
:::
`,
  "craft-meta": md`
## What this chapter is about

Meta began hiring engineers in Bengaluru in 2025 and runs a fast, standard loop: a two-problem screen, an onsite with an AI-enabled coding round, a design round in your chosen track, and a behavioural round, then team matching.

Three pages:

1. **Process.** Levels E3 to E7, the recruiter screen, the screen, the onsite, team matching and the two-to-three-month timeline.
2. **How rounds are scored.** The four coding competencies, the AI-enabled round in detail, product vs infrastructure design, and the ML engineer loop.
3. **Behavioural and offers.** The proudest-project and conflict prompts, the values Meta listens for, offers and common mistakes.

:::tip The one idea to keep
Speed matters at Meta, but so does verification: in the AI round you must understand, explain and test every line you use.
:::
`,
  "craft-microsoft": md`
## What this chapter is about

Microsoft hires heavily in Hyderabad, Bengaluru and Noida. Its levels are numbers (61–62 mid, 63–64 senior), behavioural questions are woven into every round, and an "As Appropriate" round with a senior leader often decides your level.

Two pages:

1. **Process and levels.** The recruiter or manager screen, the HackerRank test or phone screen, the virtual loop and the As Appropriate round.
2. **Culture, ML roles and offers.** Growth mindset, STAR(R) answers, the coding and design rubrics, ML loops and offers.

:::tip The one idea to keep
Treat the As Appropriate round as the most important one: it's a senior leader's deep dive into your past work, and it often sets the level.
:::
`,
  "craft-apple": md`
## What this chapter is about

Apple hires engineers in Hyderabad and Bengaluru, but each team runs its own loop. That means take-homes, debugging rounds and newer AI system design rounds appear in some loops and not others, and the hiring manager has the most say.

Three pages:

1. **Process.** ICT levels, recruiter and manager screens, take-homes, the technical screen and a final loop of about six interviews.
2. **Rounds.** Debugging, multi-part tasks, behavioural questions on why Apple, and how the debrief decides.
3. **ML roles, offers and mistakes.** AI system design, on-device and privacy themes, offers and the common mistakes.

:::tip The one idea to keep
Ask the recruiter for your exact loop: at Apple, the team decides the format.
:::
`,
  "craft-netflix": md`
## What this chapter is about

Netflix hires few software engineers in India; most Indian engineers who join do so for roles abroad. Its loop leans on hard, bespoke system design and a culture interview built on its public culture memo.

Two pages:

1. **Process and levels.** The levels introduced in 2022, the loop, timelines and the top-of-market pay policy.
2. **Culture.** The four principles, eight values, the keeper test and "context, not control", and how to show them with stories.

:::tip The one idea to keep
Read the culture memo, then bring one honest, specific story per value: candour and judgement most of all.
:::
`,
  "craft-uber": md`
## What this chapter is about

Uber is expanding in Bengaluru and Hyderabad and pays at the top of Hyderabad's market. Its official loop is two coding rounds and a Collaboration & Leadership round, India loops add LLD and HLD, and decisions should be unanimous.

Two pages:

1. **Process.** Levels, the official rounds, India additions, the bar raiser and team matching.
2. **Rounds and scoring.** Uber's competencies and success attributes, project introspection with the bar raiser, design prompts and ML loops.

:::tip The one idea to keep
One strong no-hire can reject you at Uber, so prepare every round, and know your own projects' trade-offs and failures in depth.
:::
`,
  "craft-adobe": md`
## What this chapter is about

Adobe publishes a short official process, but its India loops in Noida and Bengaluru are team-dependent and lean on classic data-structure problems. It also has an explicit rule on AI tools in interviews and warns about recruiting scams.

One page: the process, the MTS and Computer Scientist ladder, the rounds, Adobe's values, its AI policy and how to spot fake recruiters.

:::tip The one idea to keep
Practise trees and graphs (including topological sort) and leave AI note-takers off unless you're invited to use them.
:::
`,
  "craft-intuit": md`
## What this chapter is about

Intuit's signature step is the craft demonstration: you present a solution to a panel that questions it deeply. Its values centre on integrity and customers, and it promises fast feedback.

One page: the official steps, the craft demo, the newer principal-level format, Intuit's values, titles and AI rules.

:::tip The one idea to keep
Rehearse the craft demo like a design review: clear structure, tested code, and answers to "why this, not that?".
:::
`,
  "craft-goldman": md`
## What this chapter is about

Goldman Sachs employs about 9,000 people in Bengaluru and Hyderabad, about half of them engineers. Its loop is a HackerRank test, a live CoderPad screen and a superday. Coding is usually easier than at big tech, but it cares a lot about building and shipping software safely, because money and regulators are involved.

Three pages:

1. **Process.** The bank title ladder (Associate ≈ mid, VP ≈ senior), the test, the screen, the superday, timelines and the no-AI rule.
2. **Rounds.** Library-free coding follow-ups, finance-flavoured design (ledgers, order books), the SDLC deep dive, Java internals, and how a bank loop differs from big tech.
3. **Values, ML roles and offers.** The four core values, "why a bank?", ML loops, and bonus-based offers.

:::tip The one idea to keep
Show that money adds up: idempotency, audit trails and safe releases matter more here than serving a billion users.
:::
`,
  "craft-morgan-stanley": md`
## What this chapter is about

Morgan Stanley employs over 10,000 people in Mumbai and Bengaluru. Candidates report a direct loop where every round can end the process, with rounds that feel like a viva on core Java.

Two pages:

1. **Process.** Titles from Associate to Executive Director, the online steps, the elimination-round loop and timelines.
2. **Rounds.** Core Java internals, data structures built without library collections, the five core values, ML roles and offers.

:::tip The one idea to keep
Treat every round as the final one, and know how Java works inside, not just how to use it.
:::
`,
  "craft-deshaw": md`
## What this chapter is about

D. E. Shaw India, in Hyderabad, Bengaluru and Gurugram, publishes an interviewing guide that says exactly how it scores you: process over the "correct" answer. Its senior loops have historically been long and heavy on design and concurrency.

Two pages:

1. **Process.** The official steps (including code or writing samples and references), titles, reported loops, batch shortlisting and scam warnings.
2. **How answers are scored.** The six-step answer shape, the five traits, the five question types and the concurrency-heavy technical style.

:::tip The one idea to keep
Show your reasoning every time: clarify, structure, state assumptions, compare, analyse, and end with next steps and risks.
:::
`,
  "craft-more-bigtech": md`
## What this chapter is about

Several big-tech companies with large India centres run loops that differ from Google's in important ways. One page each:

1. **Nvidia**: hiring-manager-driven loops, C++, GPU and OS rounds, deep-learning implementations.
2. **LinkedIn**: craftsmanship and an AI-enabled coding round, with strict official AI rules.
3. **Salesforce**: an official roadmap, a testing competency, GenAI basics and an in-person final for everyone.
4. **Oracle and OCI**: loops that differ by organisation, and the decisive Bartender round.
5. **Atlassian**: coding plus code design, a values interview run by an outsider, and an independent committee.
6. **Walmart Global Tech**: long, DSA-heavy loops on a Java and Kafka stack.
7. **Qualcomm**: C, OS and embedded rounds.
8. **Broadcom (VMware) and other top payers**: what's known, and which other names to consider.

:::tip The one idea to keep
Check each company's current hiring news and AI rules: several of these cut staff in 2025–26, and their AI policies differ sharply.
:::
`,
  "craft-product-ai": md`
## What this chapter is about

High-paying product and AI companies often interview in work-like ways and have the most varied rules on AI tools. One page each:

1. **Stripe**: Bug Squash, Integration, and a 2026 AI-assisted round.
2. **Databricks**: System Programming, Architecture and heavily weighted references.
3. **Airbnb**: DP-heavy coding, code review, double-booking design and values interviews with a veto.
4. **Coinbase**: a loop rebuilt to expect and grade AI use.
5. **Snowflake**: database-internals depth.
6. **Rubrik**: system coding with concurrency primitives.
7. **Rippling and other top payers**: Glean, DeepMind Bangalore, and how to read pay data.
8. **OpenAI**: its official guide, practical coding and ML rounds.
9. **Anthropic**: its AI policy, the culture round, and a table of AI rules across companies.

:::tip The one idea to keep
AI rules range from "required and graded" to "strictly banned": ask the recruiter, in writing, for every round.
:::
`,
  "craft-india-product": md`
## What this chapter is about

Indian product companies share a loop shape that differs from big tech's: a machine-coding round (build a small working system in 90–120 minutes) usually comes first and eliminates, and every later round is a knockout. Offers mix fixed pay, bonus and ESOPs whose liquidity varies a lot. One page each:

1. **Flipkart**, and how machine coding is scored everywhere.
2. **PhonePe**: machine coding with concurrency control.
3. **Razorpay**: complete requirements and an AI-allowed agentic round.
4. **Swiggy**: knockout rounds and DS screens with SQL.
5. **Zomato (Eternal)**: short loops and a mindset round.
6. **Meesho**: deep "why" questions and DS rounds.
7. **CRED**: two-hour machine coding and ESOP swaps.
8. **Groww, Zepto, Dream11 and Juspay**, and how to compare Indian offers.
9. **Indian AI labs (Sarvam AI)** vs e-commerce ML loops.

:::tip The one idea to keep
Practise machine coding until "all requirements working, cleanly structured, easy to extend" is a habit, then compare offers on PF, liquidity, clawbacks and buyouts.
:::
`,
  "craft-trading": md`
## What this chapter is about

Trading and quant firms test depth where big tech tests breadth: how memory, CPUs and your language actually work, real code in a real language, and clear communication while a problem evolves. This chapter covers only software and ML engineer roles.

Ten pages:

1. **How trading firms interview**, and why strong big-tech engineers fail; which firms hire engineers in India; pay; non-compete law in India.
2. **Tower Research**: C++, Linux and log parsing (Gurugram).
3. **Graviton**: graphs and deep C++ (Gurugram).
4. **Quadeye**: C++ plus speed maths and probability (Gurugram).
5. **Citadel Securities**: one problem in four stages.
6. **Optiver**: discussions about memory and architecture.
7. **Jane Street**: real code, no puzzles, in-person finals.
8. **Hudson River Trading**: the same tests for everyone, and its own list of why candidates fail.
9. **Two Sigma**: the official process and a strict AI ban.
10. **More firms**: IMC, AlphaGrep, Squarepoint, Millennium, Jump and others.

:::tip The one idea to keep
Know what the machine is doing: cache lines, allocation, virtual dispatch and concurrency are the questions that separate trading-firm hires from big-tech hires.
:::
`,
};
