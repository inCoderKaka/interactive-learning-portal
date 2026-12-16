# Your profile and your portfolio: plan (req6, 2026-12-11, draft for approval)

Status: **design only; §8 answered 2026-12-11 (decisions in §8). Nothing here is built until you say go.** The only code req6 allows now is the Career plan (req5), and §2 lists what req6 changes in it.
Request: `inputs/req6.txt`. Related: `docs/design/job-hunt/plan.md` (Career, req5, approved 2026-12-11).

---

## 0. One-screen summary

**Two features, one foundation.**

1. **Your profile** is what Ascent knows about you, in **13 families**:
   - **Who you are and your career:** identity, career history, education, skills (claimed, proven, practised, fresh), goals and job preferences.
   - **How you learn:** knowledge (with retention and velocity), mistakes (common vs one-off), problem-solving style, interview performance.
   - **How you use Ascent:** usage habits, job search activity, community, and opt-in wellbeing.

   It is extendable along five axes: family, level, time, origin and audience (§3.4). It is built from evidence: every answer, game, mock interview, review and import adds a small record, and the profile is worked out from those records. You can see all of it, and you can correct anything that is wrong.
2. **Your portfolio** is a personal website you build inside Ascent from your profile. It has **one base** and **variants** (for example a "backend" variant and an "ML" variant), saved **versions** you can compare and restore, and **share links** you can copy, lock with a password, set to expire or switch off. Every feature of the portfolio in your `personal-assistant` repo comes across (§4.1 lists all of them), with a new, quiet, classy design (§4.3).
3. **The cat** is drawn again from scratch: a realistic single-line cat whose whole body moves, with real cat sounds, a schedule where walking is just one behaviour among many, a right-click menu, and paw swats at your cursor (§5).

**Why one foundation:** the Career plan (req5) already needs "My details" with "where each fact came from". The profile is that same store, grown to include learning. The resume studio and the portfolio builder both need base, variants, versions, freezing and share links, so they share **one versioned-document engine**, built once in Career Phase 2 (§2).

**The research in one line:** learner-model research and recent work on AI memory agree. Keep **raw evidence** separate from **conclusions**, attach a **source and a confidence** to every conclusion, let confidence **fade** when nothing new arrives, and treat AI guesses as **guesses until confirmed** (§3.2).

---

## 1. Terms used in this plan

| Term | Plain meaning |
|---|---|
| **Evidence** | One small record of something you did: "answered drill X wrong, picking option B", "scored 2/4 on *trade-offs* in a mock", "imported a job from LinkedIn". Never edited, only added. |
| **Facet** | One thing the profile tracks about you, worked out from evidence: your strength in *binary search*, your *off-by-one* mistake, your *current job*. New kinds of facet can be added later without changing the database. |
| **Facet key** | A facet's name, written as a path from general to specific, for example `skill:dsa.searching.binary-search` or `mistake:dsa.boundary.off-by-one`. The dots are levels, so "all of DSA" or "all searching" can be added up. |
| **Estimate / confidence** | For a skill: how strong you seem (0–100%), and how sure Ascent is (based on how much evidence there is and how recent it is). |
| **Signature** | The short name of one *kind* of mistake ("off-by-one at a loop boundary"), so the same mistake made on different questions counts together. |
| **Common / one-off mistake** | Common: a mistake that keeps coming back on different days and questions. One-off: it happened once or twice and hasn't returned. The rule is in §3.5. |
| **Fact** | A career detail (a job, project, degree, link) with its source: your resume, LinkedIn, GitHub, or you. |
| **Observed / stated / guessed** | How a facet was learned. Observed = from your answers. Stated = you said it. Guessed = an AI inferred it. Guesses are shown as guesses until you confirm them. |
| **Base / variant / version** | Same meaning as in the Career plan: one main document, copies adjusted for a purpose, and saved snapshots of each. |
| **Share link** | A web address that shows one portfolio to others. It has its own settings (password, expiry, on/off) and can be pointed at a different portfolio later without changing the address. |
| **Variable-width stroke** | A line that gets thicker and thinner along its length, the way a brush or pen line does. It makes a single-line drawing look hand-drawn rather than mechanical. |
| **Gait** | The pattern of leg movements an animal uses: walk, trot, gallop. |
| **Procedural animation** | Movement computed by code each frame (from a speed, a target, a few rules) rather than played from fixed drawn frames. |

---

## 2. What req6 changes in the Career plan (req5)

These are the only changes to req5. They make the Career work reusable by the profile and the portfolio later, at almost no extra cost now.

| # | Change | Why | Effect on req5 |
|---|---|---|---|
| R1 | **"My details" is stored as facts, one row each, with source and status** (`profile_facts`), not as one JSON record (`career_profile`). | personal-assistant began with one JSON blob and later had to rebuild it as a fact ledger. That rebuild fixed lost updates when two imports overlapped, a summary that never refreshed, duplicates from date formats, and no way to undo an import (its ADRs 0012→0015). Starting with rows avoids all of that. | Phase 1, same UI. The "from: LinkedIn / GitHub / you" tags come straight from the row. "Undo this import" becomes possible (remove the facts from one source). |
| R2 | **Facts carry a stable identity key** (company + role + start month for a job, a cleaned-up name for a skill, and so on). | Re-importing the same resume must not duplicate entries. "Jun 2019" and "06/2019" must match. | Phase 1, part of the import review. |
| R3 | **One versioned-document engine for resumes and portfolios**: tables `documents` (`kind`: `resume` or `portfolio`, base or variant, parent, target) and `document_versions` (content, label, frozen, cause). The resume's content is LaTeX text; the portfolio's is a section tree. | Base, variants, "bring in base updates", history, compare, restore and freeze are needed by both. | Phase 2 builds it with resumes only. The portfolio later reuses it. |
| R4 | **One share-link table** (`share_links`) for any document. | The portfolio needs links. Resumes can use the same table later for "share this PDF". | Phase 2 creates the table, or Phase 4 if no resume sharing is wanted yet. Tiny either way. |
| R5 | **Keyword evidence can come from learning too.** In the coverage grid and the truth guard, a keyword with no work evidence but a strong learning facet ("graphs: Gold") is marked **"practised, not used at work"**, not ✗. | It is honest and useful: you may list it as a skill, but not invent a project for it. | Phase 3. A small read of skill facets; before the profile exists, it reads the mastery medals that already exist. |
| R6 | **"Learn it" (C20) uses your weak areas** to choose the lesson. | Points you to what you are actually weak at. | Phase 3, small. |
| R7 | **A sixth Career tab, "Portfolio"**, after Resumes. It appears only once the portfolio is built. | Portfolio and resume are siblings: both are made from My details and both get sent to companies. | No work in req5 now; the plan reserves the slot. The application log gets an optional "portfolio link sent" field. |
| R8 | **Online profiles → Portfolio check (C16)** checks your Ascent portfolio directly when you have one, and fetches the URL only for portfolios hosted elsewhere. | No fetching your own site. | Phase 4, small. |

Nothing else in req5 changes. The phases, the tabs, the LaTeX engine choice and the drawer rule stay as approved.

---

## 3. Your profile

### 3.1 What it is for

**For you, now:**
- One honest page: *what I've studied, where I'm strong, where I need work, which mistakes keep coming back.*
- The mistakes list turns into practice: *"You've done off-by-one 7 times on 5 days → 10-minute drill."*
- It is the "My details" source that resumes and the portfolio are built from.

**For other features (now and later):**
- **Today's plan** leans toward weak topics and common mistakes.
- **Mock interviewer:** the brief can say *"often forgets edge cases; probe them"* so the interviewer pushes where it helps.
- **AI tutor and chat:** a short summary (about 300 words at most) is added to prompts so explanations fit you. This is optional and visible in settings.
- **Career:** keyword evidence (R5), "learn it" (R6), interview prep focus.
- **Portfolio:** an optional "practice-verified" mark on skills (§4.4).
- **Later:** progress reports, weekly emails, study-buddy matching, smarter question picking, a public "skills card". The design keeps room for these but does not build them now.

### 3.2 What the research says, and what we take from it

| Finding | Source | What we do |
|---|---|---|
| An **open learner model** (a model the learner can see) holds known concepts, levels, difficulties and misconceptions. Showing it to learners helps them reflect on their learning. | [Open Learner Models (Bull & Kay)](https://www.researchgate.net/publication/226516577_Open_Learner_Models), [OLMs and metacognition](https://link.springer.com/chapter/10.1007/978-1-4419-5546-3_23) | The profile is fully visible to you, with "why does Ascent think this?" on every line. |
| Track **misconceptions per concept, separately from correct knowledge**. Keep the concept list (the "ontology") separate from the tracking maths. | [Simulated learners for adaptive readings (2026)](https://arxiv.org/html/2604.16744v2) | Skills and mistakes are different facet kinds. The topic tree and mistake list live in content files; the calculations live in code. |
| **Which wrong answer** you picked tells more than just "wrong". | [Option Tracing](https://arxiv.org/pdf/2104.09043) | Drill distractors (the wrong options) can name the mistake they test. Picking B means "confused BFS with DFS". |
| No single knowledge-tracing model wins on every dataset, so keep the model **swappable**. | [Logistic Knowledge Tracing](https://arxiv.org/pdf/2005.00869) | Start with a simple, explainable estimate (§3.6) behind one function. It can be replaced later. |
| Store events as **who · did what · to what · when · context**. That shape lets you build any report later. | [xAPI spec](https://github.com/adlnet/xAPI-Spec/blob/1.0.0/xAPI.md), [Open edX xAPI concepts](https://docs.openedx.org/projects/openedx-aspects/en/open-release-redwood.master/concepts/xapi_concepts.html) | The evidence log uses that shape (xAPI-shaped, not the full standard). |
| A profile as a **tree**, where each leaf has a **confidence** that rises with evidence and **decays toward neutral** without it. Conclusions stay linked to the observations behind them. | [PersonaTree (2026)](https://arxiv.org/html/2606.04780) | Facet keys are a tree; confidence fades with time; every facet links to its evidence. |
| AI memory builders **invent traits the evidence doesn't support**, and the inventions pile up. Tag how each item was obtained, and treat unlinked inferences as hypotheses. | [The Personalization Mirage (2026)](https://arxiv.org/pdf/2608.04570) | Observed / stated / guessed tags. Guesses never feed other features until you confirm them. |
| Facts change over time and conflict. Systems that work keep **add / update / delete** operations and track **when a fact was true**. | Mem0 and Zep, as summarised in the papers above | Facts are superseded, never overwritten. A conflicting date asks you which one is right. |
| A fact ledger with provenance, identity keys, a rebuildable profile view and serialized writes fixed the profile bugs in your other project. | personal-assistant ADR 0015, `docs/profile_portfolio_implementation_report.md` | Same idea, simpler: Supabase rows + RLS, rebuilt in the browser (§3.9). |

### 3.3 The design: three layers

```
 Evidence log (append-only)          Facets (worked out)                 Views (what you see / features read)
 ─────────────────────────           ───────────────────                 ────────────────────────────────────
 drill answered, option B   ─┐       skill:dsa.graphs.bfs   72% ●●○  ─┐   Profile page: strengths, gaps, mistakes
 mock: trade-offs 2/4        ├──▶    mistake:dsa.boundary.off-by-one   ├─▶ Today's plan weighting
 attempt: AI found 2 bugs    │         common · 7× on 5 days           │   Mock-interviewer brief
 review: rated "hard"        │       studied:hld.caching  done, 40 min │   AI-prompt summary (≤300 words)
 import: job at Razorpay    ─┘       fact:experience.razorpay-sde2  ──┘   Résumé / portfolio / keyword evidence
```

1. **Evidence** is a list of small records. It is never edited, only added to. A correction from you is a new record ("you said: this is wrong").
2. **Facets** are worked out from evidence by small pure functions, one per facet kind (a "reducer": takes the old state plus one record, returns the new state). **Adding a new dimension means adding one reducer file and registering it.** No database change is needed, because a facet's state is JSON.
3. **Views** read facets. Facets carry a confidence, so each feature decides how sure it needs to be.

Facet keys are paths (`area.chapter.topic`), so every view can add up a level: "DSA overall", "graphs", "BFS". New levels (a sub-topic, a company, a language) are just longer paths.

### 3.4 The dimensions of a profile (extendable in breadth and depth)

*Revised 2026-12-12: the profile covers the whole person, not only strengths, gaps and mistakes. It includes career history, skills, goals, how you learn, how you interview, how you use Ascent, and your job search.*

#### 3.4.1 How the profile grows: five axes

Every facet sits on five axes. A new idea is either a new facet in an existing family, or a new family. Neither needs a database change.

| Axis | Meaning | Example |
|---|---|---|
| **Family** (what) | Which part of you it describes | Career history, Skills, Learning, Usage habits… (the 13 families below) |
| **Level** (how specific) | The facet key is a path; every prefix is an aggregate | `skill:lang` → `skill:lang.go` → `skill:lang.go.concurrency` |
| **Time** (when) | The current value, plus a weekly series (last 26 weeks) for trends | "Fillers per minute: 6.1 → 3.4 over 8 mocks" |
| **Origin** (how known) | Observed / stated / imported / guessed, with a confidence | "Seniority: SDE 2 (stated)" vs "Seniority: mid-level (guessed from tenure)" |
| **Audience** (who may see it) | Private · AI coach (prompt summary) · shareable (portfolio, recruiter view later) | Your salary expectation is private; your proven skills can be shared |

Facet values come in a few shapes, each with one small reducer: **estimate + range** (skills), **decaying counter** (mistakes), **distribution** (time-of-day histogram), **series** (weekly minutes), **category** (persona, seniority), **fact rows** (jobs, degrees), **set** (targets, companies).

#### 3.4.2 The 13 families

Sources marked **(have)** are already recorded by Ascent today; **(new)** needs a small new event.

| # | Family | Facets (examples, not limits) | Built from | Used by |
|---|---|---|---|---|
| 1 | **Identity & basics** | Name, location and time zone, languages you speak, contact links, pronouns (only if you state them) | My details (have) | Resumes, portfolio, forms |
| 2 | **Career history** | Each role (company, title, dates, team, tech, results). Tenure per company and in total. **Seniority** (stated, or guessed from tenure and scope). Domains and industries (payments, ads…). People led. Career gaps and changes of track | My details facts (have) | Resumes, portfolio, keyword proof, interviewer brief ("8 years, led 4") |
| 3 | **Education & credentials** | Degrees, schools, grades, certifications (with expiry), courses, publications, talks, open-source contributions | Facts (have); GitHub (have) | Resumes, portfolio, forms |
| 4 | **Skills** (four kinds for one skill) | **Claimed** (listed by you). **Proven at work** (a job or project shows it). **Practised** (Ascent evidence, §3.6). **Fresh** (last used: in your current role vs 4 years ago). Plus depth (beginner→expert), coding languages you actually solve in, and related skills (Kafka → event-driven design) | Facts + learning facets + attempts' language (have) | Keyword grid, truth guard, portfolio "verified", gap advice |
| 5 | **Goals & job preferences** | Target roles and seniority, target companies, locations, remote/hybrid/onsite, salary expectation, notice period, work authorisation, relocation, company size and stage, domains you want, **timeline** (your plan's target date) | Career targets, apply facts, company focus, plan settings (have) | Today's plan, keyword targets, apply kit, mock choice |
| 6 | **Knowledge (learning)** | Coverage by area, chapter and topic. Strong / building / needs work (§3.6). Medals. **Retention**: how fast you forget each topic (review lapses, ease, intervals). **Velocity**: pages per week, time per page vs estimate. **Difficulty profile**: success on easy/medium/hard. **Prerequisite gaps**: weak foundations under a weak topic. **Confusion map**: terms you looked up in the glossary, doubts you asked, topics you took notes on | Progress, SRS reviews, attempts, mastery (have); glossary lookups (new); Explain/Doubt chats and notes (have) | Today's plan, review queue, "learn it" links, lesson difficulty |
| 7 | **Mistakes & misconceptions** | Signatures, common vs one-off (§3.5). Context: under time pressure (lightning rounds) vs untimed. By area and question type. Fixed mistakes ("beaten") | Drills, games, attempts, mock red flags (have); option tags (new content) | Mistakes deck, warm-ups, interviewer probes |
| 8 | **Problem-solving style** | Clarifies before coding or not. Brute force first vs optimal first. Hint use. Time to first working answer. Edge-case misses. Tests own code. Resubmits after feedback | Interview events and attempts (have) | Coaching tips, interviewer behaviour |
| 9 | **Interview performance** | Per-dimension ratings and trend. Decision trend (no hire → hire). Level supported. **Delivery**: talk share, fillers per minute, longest silence, seconds to the first clarifying question, phase time split, interruptions. **Calibration**: the decision you predicted vs the one you got. **Story bank**: behavioural stories, STAR completeness, numbers in them. **Company readiness** per company | Scorecards, delivery stats, predicted decision (have); story tagging (new, AI) | Mock setup, readiness, interview prep, portfolio "practice-verified" |
| 10 | **Usage & habits** (how you use Ascent) | Sessions: start times, weekday pattern, length, streaks, consistency. **Feature mix**: share of time in Learn, Review, Play, Mock, Notes, Career, AI chat. Focus-timer use and breaks. Review backlog behaviour. **Plan adherence**: planned vs done each day. **Drop-off points**: pages left halfway, mocks abandoned. Return rhythm. Device (phone vs desktop). Read-aloud and visuals preferences. AI use and monthly spend vs budget. Preferred formats (video, text, visuals, games) | Activity log, progress time, interview sessions, AI meter, settings (have); session and feature events (new, daily totals only) | Gentle nudges at your best time, plan pacing, layout defaults, format choice in lessons |
| 11 | **Job search activity** | Applications and the stage funnel. **Response rate by resume variant and keyword coverage** (which resume works). Time from applying to interview. Profile-check scores and keyword coverage over time | Applications, documents, profile checks, targets (have) | Apply kit ("variant B gets 2× the replies"), tailoring focus |
| 12 | **Community** | Leaderboard opt-in and standing, challenges sent and won, shared chats, votes and comments, how often others find your answers helpful, anonymity preference | Play social, shared chats (have) | Social features, crowd answers |
| 13 | **Wellbeing & load** *(sensitive, off unless you turn it on)* | Late-night share, long sessions without breaks, hours above your plan, sudden stalls, optional mood and confidence check-ins | Activity and sessions (have); check-ins (new, optional) | Only gentle suggestions ("take tomorrow lighter"), never shown to anyone else |

**Derived views across families** (guesses, so labelled "guessed" until confirmed):
- **Readiness:** overall, per round type, per company.
- **Predicted interview outcome.**
- **Learning persona:** "steady daily", "weekend sprinter", "game-first", "reader".
- **Risks:** "target date at risk at this pace", "review backlog growing".
- **Next best actions:** the three most useful things to do today.

#### 3.4.3 Privacy built into the dimensions

- **Learning results** (families 6–9) are always kept, because core features depend on them.
- **Usage & habits** (10) can be switched off in Settings → Usage insights. It is stored only as **daily totals per feature**, never a click stream.
- **Wellbeing** (13) is **off by default**, never leaves your account, and never reaches AI prompts.
- **Salary, notice period and work authorisation** are private: never in the AI summary, the portfolio or any shared view.
- **Every facet shows its audience.** "Hide" removes it from every view; "Forget" deletes its evidence.

#### 3.4.4 New events needed (small)

| Event | What is stored | Size |
|---|---|---|
| Session and feature time | Per day: minutes and opens per feature, first and last activity hour, device type | One row per day |
| Page left halfway | Page id, how far scrolled, time | Rolled into daily totals |
| Glossary lookup | Term id, page id | Counter per term |
| Story tag (AI, optional) | Which behavioural stories a mock answer used, STAR parts present | Per mock |
| Mood / confidence check-in (opt-in) | 1–5 rating, optional note | Per check-in |

### 3.5 Mistakes: common versus one-off

**Where a mistake comes from:**
1. **Authored tags.** A drill's wrong option, or a flashcard of kind `pitfall`, can name a mistake signature (`mistake: "dsa.boundary.off-by-one"`). This is the most reliable source. It is added to the most-played drills first.
2. **AI feedback text** (the `bugs`, `edgeCases` and `improvements` lists already stored on attempts, plus mock scorecard notes). The AI matches the text to a signature from the list using your key. Without a key, simple keyword rules do the matching ("off by one", "empty input", "overflow"). Text that matches nothing goes into "Other: \<short label\>".
3. **You.** An "I keep making this mistake" button on the mistakes deck and on feedback.

**The signature list** lives in `content/mistakes/<area>.ts`. Each entry has a plain-word name, why it happens, how to avoid it, a linked lesson and a few example drills. It starts with about 15–25 per area, for example:
- **DSA:** off-by-one, empty or single-item input, integer overflow, wrong complexity claim, mutating while iterating, missed duplicates.
- **HLD:** no capacity estimate, single point of failure, cache with no invalidation story, ignoring hot keys.
- **LLD:** god class, inheritance where composition fits, missing interface.
- **Behavioural:** no numbers in the story, "we" with no "I", rambling past two minutes.

The AI can suggest new signatures from the "Other" pile, and an admin (you) approves them.

**The rule is your setting** (Profile → Mistakes → ⚙, also in Settings). Pick a preset or set each number yourself. **Medium is the default.**

| Preset | Common when the same signature appears… | Good for |
|---|---|---|
| Strict | 4+ times, on 3+ days, on 3+ different questions, within 45 days | Fewer, surer "common" mistakes |
| **Medium (default)** | **3+ times, on 2+ days, on 2+ different questions, within 60 days** | Balanced |
| Loose | 2+ times, on 2+ days, any questions, within 90 days | Catching habits early |
| Custom | You set times, days, questions and window (and the fading/fixed numbers below) | Your own rule |

Changing the rule only re-sorts the lists: the evidence stays, so switching back and forth is safe.

- **Common:** meets the chosen rule.
- **One-off:** seen, but not meeting the common rule.
- **Fading:** was common, but nothing in the last 21 days, with at least 3 later chances where it didn't recur.
- **Fixed:** fading, plus 3 correct chances spread over at least 2 days. It moves to a small "beaten" list, because seeing what you've fixed is motivating.

Counts fade with a 30-day half-life (a mistake from 30 days ago counts half), so an old burst does not stay "common" for ever. "Different days" and "different questions" stop one bad session from making a mistake look like a habit.

### 3.6 Strong, building, needs work: the estimate

For each skill facet, combine its evidence:
- Each piece is a 0–1 outcome with a weight. Mock rating: weight 3. AI-graded attempt: 2. Drill or game answer: 1. Review rating: 1 (again = 0, hard = 0.4, good = 0.8, easy = 1).
- Weights halve every 30 days (recency).
- Start from a neutral prior (as if you had 2 right and 2 wrong), so 1 lucky answer can't make you "strong".
- That gives an **estimate** (the weighted success rate) and a **range** (how sure we are; narrower with more evidence).

| Label | Rule |
|---|---|
| **Strong** | The lower end of the range is 75% or more. |
| **Needs work** | The upper end is 55% or less, with at least 5 pieces of evidence. |
| **Building** | Anything in between. |
| **Untested** | Fewer than 3 pieces of evidence. |

The medals (bronze, silver, gold) stay as they are and appear next to the label. They answer a different question: did you sustain it over days?

This is deliberately simple and explainable ("why?" shows the last 10 pieces of evidence). A better model (Bayesian knowledge tracing, Elo) can replace it later behind the same function.

### 3.7 Facts versus guesses, and correcting the profile

- Every facet shows its origin: **observed** (from your answers), **stated** (you said so), or **guessed** (AI inferred it, shown in italics with "confirm / not true").
- Guesses never feed other features until confirmed.
- On any line: **"This is wrong"**. Your correction becomes evidence with high weight, and the facet is recalculated. **"Hide"** removes it from every view without deleting the evidence. **"Forget"** deletes the evidence behind it.
- A conflicting fact (two different end dates for the same job) shows **both** and asks which one is right. Imports never stop to wait for an answer.

### 3.8 Where it shows in the UI (light, as always)

- **Profile page**, `/profile`, opened from your avatar menu and from a card on Progress. Tabs:
  - **Overview:** a one-screen picture: role and seniority, top proven skills, readiness, *Strong at · Work on · Mistakes that keep coming back*, and the next three actions.
  - **Career:** history, education, goals and job preferences. The same editor as Career → My details, shared, not a copy.
  - **Skills:** each skill's four kinds (claimed, proven, practised, fresh) and depth, grouped like the topic tree.
  - **Learning:** coverage, strength with range, retention, velocity, the confusion map, and mistakes (common and one-off, with sparklines and *drill these*).
  - **Interviews:** per-dimension trends, delivery, calibration, story bank, company readiness.
  - **Habits:** best hours, weekday pattern, feature mix, plan adherence, formats. Shown only while Usage insights is on.
  - **Job search:** funnel and which resume works.
  - **Privacy:** what is stored and who can see each part (audience), the three switches (usage, wellbeing, history kept), export, delete everything.
- **Elsewhere, one line each, no new panels:**
  - On a feedback card: "Off-by-one again (5th time) → it's in your common mistakes."
  - On Today: "Today leans on graphs (needs work)."

### 3.9 Data and how it is computed

```
profile_events   id, user_id, at, source ('drill'|'game'|'attempt'|'review'|'interview'|'import'|'self'|'ai'),
                 source_ref, facet, signal jsonb, weight, origin ('observed'|'stated'|'guessed'), context jsonb
                 index (user_id, facet), (user_id, at desc)
profile_facets   user_id, facet, kind, state jsonb, hidden bool, updated_at     ← cache; rebuildable from events
profile_facts    id, user_id, section, identity_key, payload jsonb, source, source_ref, origin,
                 status ('active'|'superseded'|'removed'), superseded_by, created_at   ← built in Career Phase 1 (R1)
```

- **Row-level security** (RLS: the database rule that each user can read and write only their own rows), exactly like every other Ascent table.
- **Local-first**, like notes and play. Events are written to the browser first and synced in batches, so guest mode works and nothing is lost offline. The play state currently lives only in the browser; its events get synced for the first time this way.
- **Calculated in the browser.** Reducers run in the browser (they're small), and the facet cache is saved back. One "rebuild from evidence" function recomputes everything from scratch. It runs after a reducer changes and is how drift is fixed.
- **Backfill:** the first run replays existing `attempts`, `progress`, `interview_scorecards` and the local play state into events, so the profile starts useful, not empty.
- **Size:** about 30–60 events per study hour. A heavy year is roughly 50k rows per user, which is small for Postgres. Old drill events can be compacted later into daily totals per facet if needed.

### 3.10 Privacy

- Owner-only by default. Nothing from the profile reaches a public page unless you pick it, item by item (the portfolio's "verified" marks).
- AI calls receive only the short summary, and only if the setting is on.
- Export and delete-all on the Privacy tab, to meet India's DPDP Act 2023 (the same need the Career plan noted).

---

## 4. Your portfolio

### 4.1 Everything from personal-assistant, and what happens to each

I read its ADRs 0012–0022, its implementation report, its profile track backlog and bugs, and the code (`portfolio-renderer`, `-editor`, `-theme`, `-cat`, `-diff-minimap`, links page, public page). **Every shipped feature comes across.** "Better" means it comes across improved.

| # | personal-assistant feature | In Ascent |
|---|---|---|
| 1 | Seed a portfolio from the profile (AI builds the section tree); re-seed with replace | Same, from `profile_facts`. **Better:** items keep a link to their fact, so later profile changes show as "3 updates from your profile → review". |
| 2 | Many portfolios per user, titled; list sorted by last update, relative + exact time; whole tile clickable; copy or create link on the tile | Same, plus **base and variants** (new, §4.5). |
| 3 | Share links: many per portfolio; unlisted or public; password (scrypt hash); expiry; disable; label; re-point to another portfolio; new token; per-portfolio kill switch; "Live" status worked out; not-found looks the same for every failure so links can't be guessed; `noindex` on unlisted | Same, on the shared `share_links` table (R4). **Better:** optional view count per link (a number, no visitor data stored), and an optional custom address `/u/<name>` for one public link. |
| 4 | Section tree; item kinds text, skill, metric, project, experience, education, certification, link; subsections; certificate links and grade | Same. **Better:** section ids are always unique (their bug: a missing guard); a fixed body-shape test (their bug: content silently saved empty). |
| 5 | Edit on the live preview: click a text to edit; add skills, bullets, links, items, subsections in place; delete on hover; arrows and drag-and-drop to reorder sections and items and to move a skill between groups; fold sections | Same. Drag-and-drop uses `@dnd-kit` (MIT; also what they used). |
| 6 | AI chat edit: finds the target section, edits only that section; structural moves (move, reorder, rename, merge, split, change kind, delete) as typed operations; deletes ask to confirm; guards against mass loss; retry with a different sample; sticky chat; multi-turn | Same design. It was their third attempt and it works. Asking an AI to rewrite the whole tree was what broke (their bugs B-017/B-038). Uses your key (BYOK). |
| 7 | Add from a source: upload a document or paste text; AI adds only what's new; zero-loss check | Same. **Better:** it can also add from your Ascent profile facts with no AI (a tick list). |
| 8 | Draft until Save; guard for unsaved changes (back, tab close, navigation); undo and redo; bottom save bar | Same. |
| 9 | Versions: Save creates one; history; view read-only; compare with current; restore moves a pointer (no new row); delete a version (not the active one); diff minimap (red/green marks in a left strip, hover preview, click to scroll) | Same, on the shared document engine (R3). **Better:** **named** versions, and **freeze** when a link has been sent in an application. |
| 10 | Themes: backgrounds (none, gradient mesh, code rain, snow, starfield, solar parallax); surface (glass, matte, transparent); accent colour; typography presets (default, editorial, terminal, poster, airy); scroll parallax; reduced-motion respected; dark and light | All kept, but **demoted to an "Ambience" option that is off by default**. The default look is the quiet design in §4.3, and **layouts** become the main choice. Typography presets are kept, re-tuned. |
| 11 | Highlights grouped by AI into stat buckets (stat tiles) | Same, plus **custom stats** (their pending PRF-F-002: your own label + value, like "6 years", "1.2k GitHub stars"). |
| 12 | Skill groups as cards; experience grouped | Same. **Fixes your skill-box bug:** see §4.4. |
| 13 | Brand icons on contact links (GitHub, LinkedIn…) | Same (Ascent already has an icon set). |
| 14 | Empty-state on an empty public page; warning when linking an empty portfolio | Same. |
| 15 | Editor showed the plain, un-themed page while editing (their F-051) | **Changed:** editing shows the real design (what you see is what visitors get), with a "Plain" toggle when you want it calmer. |
| 16 | Skill-level guess and summary variants (AI, user-triggered); recruiter keyword suggestions | Summary variants: same. Skill levels come from the **profile** (§3.6) instead of an AI guess. Keywords come from Career → Keywords. |
| 17 | Skeleton loading, toasts | Same (Ascent has both). |
| 18 | The cat | **Redone from scratch** (§5). |
| — | Not carried over | Their project-scoping (Ascent has no "projects"); their FastAPI and job-queue machinery (Ascent uses Supabase rows and browser-side rebuild instead). |

### 4.2 Their bugs we design out from day one

- AI rewriting the whole tree drops content → section-scoped edits and typed operations only (#6).
- Saved body wrapped in the wrong shape → one typed save function, with a test.
- Badges set to never wrap overflowed on long skill names → pills wrap by design (§4.4).
- "About" repeated the page name as a second heading → About has no heading of its own.
- Highlights grouped only on Save → grouping runs on every accepted change.
- Revision bloat (one per accepted chat edit) → versions only on Save.

### 4.3 The design: classy, minimal, a lot of information in a calm flow

**What the best developer portfolios share.** I read brittanychiang.com, leerob.com, paco.me and emilkowal.ski, plus 2026 roundups (sources in §10).
- One column of text, or a split with a fixed identity column.
- One typeface family, or two at most.
- One accent colour.
- Short sections in a fixed order: intro → experience → projects → writing → contact.
- Each entry is one or two lines, with detail on demand.
- Motion is small and purposeful: hover, focus, a soft reveal.

The dense ones (Brittany Chiang's: résumé plus archive) still read calmly because every row has the same rhythm: date, role, one line, tags. The light ones (paco.me, emilkowal.ski) are one line per entry. *Caveat:* the fetch read text only, so fonts, colours and hover effects are from my own past knowledge and were not re-checked live.

**Our rules (apply to every layout):**
1. **One rhythm per row.** Date (muted, left) · title and organisation · one sentence · tags. Bullets fold under "more", so the page shows a lot without looking like a list of points.
2. **Proof before claims.** A thin strip of 3–4 numbers near the top ("4 yrs backend · 12M req/day · 3 open-source libs").
3. **Typography does the work:** a size scale with 4–5 steps, generous line height, a 60–70-character text width, `text-wrap: balance` on headings. No boxes around everything.
4. **One accent**, used for links, the active nav item and the "practice-verified" mark. The cat has its own colour (§5.6).
5. **Motion stays small:** row hover lifts the row and dims the others slightly; section nav underline follows scroll; an optional soft cursor glow on the Split layout. All of it is off under reduced motion.
6. **Fast and printable:** server-rendered, no layout shift, a print stylesheet so "Save as PDF" makes a clean one-pager. An OG image (the preview card shown in chats and LinkedIn) is made automatically.

**Layouts (the main design choice; content is the same in all four):**

| Layout | Looks like | Good for |
|---|---|---|
| **Split** (default) | Fixed left column: name, role, one-line pitch, section nav, socials. The right column scrolls the content. | Experienced engineers; a lot of content that still feels calm |
| **Column** | One narrow centred column, text-first, entries one line each | Minimalists; writing-heavy profiles |
| **Editorial** | Large serif name, numbered sections, wide margins | A distinctive, magazine feel |
| **Gallery** | Intro, then projects as a grid of image cards (sizes vary) | Frontend, design-minded, project-heavy |

Each layout has light and dark themes; visitors get the one their device prefers, with a toggle. "Ambience" backgrounds (#10 above) are all kept and can sit behind any layout, off by default.

**All four layouts ship, and every user picks their own.** The default for new portfolios is **not decided yet**: you will choose it after viewing each one on a layout gallery page (`/design/portfolio`, the same sample portfolio in all four layouts, light and dark, side by side). Until then, new portfolios open on a layout picker.

### 4.4 Ascent-only touches

- **Practice-verified marks (on by default, you can turn them off):** a small check next to a skill when your profile shows *strong* with high confidence, or a gold medal. Hovering shows "Practised on Ascent: 140 questions, 3 mock interviews". You can turn it off per skill or for the whole portfolio. It never shows weaknesses.
- **The skill-box fix you asked for:**
  - A skill pill is text plus a small level marker on the same line (three dots or a short word: *Advanced*).
  - The pill uses a small radius (8 px) rather than a full capsule, so a wrapped name still looks right.
  - Names wrap to at most 2 lines with balanced breaks.
  - In the editor, the level is a compact segmented control *below* the name instead of beside it, so "Data Structures and Algorithms" takes 2 lines, not 4.
- **Fed by the profile:** projects and jobs come from facts; skills come from facts plus (optionally) learning facets.

### 4.5 Versions, base and variants, links

- **Base portfolio:** your main one. **Variants** ("Backend", "ML infra", "For Razorpay") start as a copy and remember which base version they came from. When the base changes, a variant shows "2 updates from base", and *Bring in* merges section by section. Where both changed the same section, you see both side by side and pick one. This is the same engine and the same UI as resumes (R3).
- **Versions:** Save creates one. Name it if you like. Compare any two. Restore. Delete (except the active one). A version becomes frozen when its link is logged in an application.
- **Links:** copy link · new link (unlisted or public, password, expiry, label) · switch which portfolio or variant a link shows · disable · new address. "Copy link" on every tile and in the editor bar.

### 4.6 Data

- Uses `documents`, `document_versions` and `share_links` from Career (R3, R4). A portfolio's content is a section tree plus `theme` (layout, typography, accent, ambience, cat settings), so restoring a version restores its look too. That was personal-assistant's ADR 0022 decision, and a good one.
- The public page is `/p/<token>` (and optionally `/u/<name>`). A server route checks the link (enabled, not expired, password) and returns only the published content; owner ids never leave the server. Link tokens are 128-bit random. Passwords are hashed with scrypt.

---

## 5. The cat (rebuilt from scratch)

The current cat in personal-assistant is drawn from circles, an ellipse body and straight leg lines that swap between three frames. That is why only the legs seem to move. Its "meow" is one synthesised sawtooth tone, so it sounds electronic. The new cat changes all three: drawing, motion and sound.

### 5.1 Drawing

- **One rig, drawn as a single line.**
  - A *skeleton* (spine curve, neck, skull, two shoulder blades, pelvis, four legs, tail) is turned into **one variable-width stroke** every frame.
  - The stroke is thick at the shoulders and haunches and thin at the paws, ears and tail tip.
  - It uses the method of `perfect-freehand` (MIT licence, about 3 KB; it turns a line of points into a brush-like outline), or a small version of our own. It is rendered as a filled SVG path in **one colour**.
- **Anatomy, matching your spec:**
  - a smaller rounded head (built from curves, not a circle) with a distinct muzzle
  - large almond eyes (two short curved strokes that close to a line when asleep)
  - triangular ears with an inner-ear line
  - a defined neck and shoulders, and a longer flexible torso with subtle chest and haunch contours
  - four legs with real joints (front: shoulder → elbow → wrist → paw; back: hip → knee → hock → paw), so legs bend like a cat's and are never straight sticks; paws drawn as small rounded shapes
  - a long, tapered tail that keeps curving
  - no circles, dots or geometric shapes anywhere
- **Reference:** a domestic short-haired cat standing and walking, in side view. The silhouette is drawn first as a still in each key pose and reviewed (§5.8) before any motion work.
- **Weight:** the drawing code plus pose data is about 10–15 KB. No images.

### 5.2 Movement: the whole body moves

Movement is **procedural**: code computes the skeleton every frame from a speed and a phase. Rive was considered. It is great for designer-made characters, but it needs an artist to author the rig and adds a runtime of a few hundred KB, so we don't use it.

- **Walk** uses a cat's real footfall order: **left hind → left fore → right hind → right fore** (the "lateral sequence"; [footfall study](https://pmc.ncbi.nlm.nih.gov/articles/PMC4100729/figure/pone-0101758-g001)). Each leg is a quarter-cycle apart.
- **Feet stay planted.** While a paw is on the ground it doesn't slide. The body moves over it, and the joints are solved with two-bone inverse kinematics (given hip and paw, find the knee). This is what makes it read as walking, not sliding.
- **The body follows the legs:**
  - shoulder blades rise and fall as each front leg passes under them, the hips rock with the back legs, and the spine flexes slightly
  - the head stays level and steady, since real cats stabilise their gaze
  - the tail lags and swings through a soft spring chain
- **Run (gallop)**, only after a click:
  - the spine bunches and stretches each stride, and the back legs reach past the front
  - two moments per stride with all paws off the ground
  - ears flatten slightly
  - it eases from a walk up to a gallop and back down
- **Turning** is a short turn animation: the head turns first, then the body, instead of the mirror-flip the old cat used.
- **Transitions:** between any two behaviours the rig blends over about 300 ms, so poses never jump.
- **Breathing:** a slow rise and fall of the ribcage in every still pose, faster after running.

### 5.3 Behaviours and exact timings

**How it chooses:**
- After each behaviour, the cat picks the next one at random from the behaviours the owner enabled, **all with the same chance**, never the same one twice in a row. Walk is just one of them.
- "Run" is **never** in that pool: it happens only on click.
- "Stretch" is never chosen directly either: it always follows sleep.

| Behaviour | Duration | Details |
|---|---|---|
| Walk | random **3–5 s** | Walks in a chosen direction; turns before a screen edge |
| Sit | 4 s | Sits, tail wraps around the paws, slow blink |
| Loaf | 5 s | Paws tucked under, eyes half closed |
| Look around | 3 s | Head turns left and right, ears swivel |
| Groom | 5 s | Licks a front paw, then wipes the face with it (two strokes) |
| Smell the ground | 3 s | Head down, small steps, sniff twitches |
| Tail swish (watching) | 4 s | Sits watching, tail tip flicks |
| Chase its tail | 4 s | Spots the tail, crouches, spins 2–3 turns, sits down "as if nothing happened" |
| Pounce | 3 s | Crouch, butt wiggle (about 0.8 s), hop forward |
| Scratch (only near a screen edge) | 3 s | Stands on hind legs, alternate front paws scratch the edge |
| Knead | 4 s | Alternating front-paw presses |
| Yawn | 2 s | Mouth opens wide, eyes close, head tilts |
| **Sleep** | **exactly 10 s** | Curls into a crescent, tail over the nose, slow breathing; a soft "z" fades in after 2 s |
| → **Stretch (after waking)** | **2.5 s** | Wakes, then **front legs reach far forward with both paws**, chest low, rump high (a real cat's waking stretch), then straightens |
| **Run** (click only) | until it reaches the far side (about 1.5–2.5 s) | Startle (ears back, 0.3 s) → gallop to the farther edge → slows → looks back over its shoulder (1 s) |

The timings live in one table in code, so they are easy to adjust. Tests check that sleep is exactly 10,000 ms, walk is 3,000–5,000 ms, and that stretch always follows sleep.

### 5.4 Interaction

- **Click → run.** It meows, startles and gallops off (§5.3). The only way to make it run.
- **Right-click → behaviour menu.** A small custom menu on the cat lists every enabled behaviour (with Run), plus *Mute sounds* and *Hide the cat for this visit*. It can be opened from the keyboard: focus the cat, then press the menu key or Shift+F10.
- **Cursor near the cat** (about 120 px):
  1. The cat turns to face it, crouches, and eyes follow.
  2. It **swats 4–5 times**, alternating paws, each at a different height and angle (high, low, a side hook, a double tap).
  3. Then it sits, **meows, and purrs until the cursor moves away**. It ignores small wobbles; leaving means past about 160 px.
  4. Then it carries on with its schedule.
  If the cursor comes back within a few seconds, the purr resumes without another round of swats.
- **Touch screens:** a tap acts as a click. There is no hover, so no swat.

### 5.5 Sound

- **Real cat recordings, not synthesis:** 3 short meows (different pitch and length), 1 chirp, 1 purr loop (purrs are about 25 Hz with harmonics, which a recording captures and a simple oscillator can't; [Schötz & Eklund](https://lup.lub.lu.se/record/0ecc1469-5187-42d8-b367-dced06c9cf4d), [2025 Sci. Reports](https://refubium.fu-berlin.de/bitstream/handle/fub188/50797/41598_2025_Article_31536.pdf?sequence=1)).
- **Licence:** only CC0 (public-domain) sources. Candidates: OpenGameArt "cat purr meow" (CC0), OpenGameArt "meow" (CC0), BigSoundBank "Cat Purr #0436" (CC0). Freesound has more, but each file's licence must be checked. Each file will be listened to and cleaned up (trim, fade, level) before shipping, with total size kept under 150 KB as short Opus files. Licences go in `public/sounds/cat/CREDITS.md`.
- **Browsers block sound until the visitor has clicked or pressed a key somewhere on the page.** So the cursor-swat purr is silent until the visitor's first click anywhere. After that it plays. A tiny speaker icon by the cat shows *muted until you click*. This is a browser rule nobody can bypass.
- **If no free recording sounds right, you will provide the recordings.** No paid pack.
- Visitors can mute (remembered on their device). The owner sets whether sound starts on or off.

### 5.6 Options in the portfolio editor (Theme panel → Cat)

- **Show a cat:** on or off (**on by default** for new portfolios).
- **Behaviours:** a multi-select dropdown listing every behaviour with a tiny preview. Sleep and stretch are linked: choosing Sleep always brings Stretch with it.
- **Cat colour:** its own colour picker, separate from the portfolio accent. It defaults to the text colour, which suits a single-line drawing.
- **Size:** small, medium or large. **Sound:** on or off by default.
- These live in the portfolio's theme, so each version keeps its own cat.

### 5.7 Good manners

- Under reduced motion, it sits still and blinks. Under 600 px wide it is hidden, as before.
- It never covers content: only the cat itself catches the mouse.
- It pauses when the tab is hidden.
- It stays inside the visible width and moves when the window shrinks.

### 5.8 How we avoid messing it up

1. **Stills first:** a review page `/design/cat` showing every key pose large, in light and dark. You approve the drawing before motion work starts.
2. **Motion review:** the same page plays each behaviour on a loop, with a slow-motion toggle and an onion-skin toggle (faint previous frames, the way animators check motion). It also has buttons for every interaction. I'll send GIFs.
3. **Sound review:** play buttons for each sound before it is wired in.
4. **Tests:**
   - the scheduler (equal chances, timings, sleep → stretch, run only on click)
   - the swat sequence (4–5 swats, purr until the cursor leaves)
   - a screenshot test of each still pose
5. **Build model:** Fable, which is the model personal-assistant also chose for portfolio art and motion. It goes through the review gate.

---

## 6. Feature list with ratings

**Pri:** H = core, L = can wait. **Impact:** H = big difference to you or a recruiter. **Build:** Quick = days, reusing what exists; Rich = a week or more, or needs careful design or review.

**Profile (U)**

| # | Feature | Pri | Impact | Build |
|---|---|---|---|---|
| U1 | Evidence log + facet registry + rebuild (local-first, synced) | H | H | Rich |
| U2 | Backfill from attempts, progress, scorecards and play state | H | H | Quick |
| U3 | Skill facets: strong / building / needs work / untested, with "why?" | H | H | Quick |
| U4 | Mistake signatures (content lists) + tags on the top drills | H | H | Rich (content) |
| U5 | Mistake facets: common / one-off / fading / fixed + practise action; rule presets Strict / Medium (default) / Loose / Custom | H | H | Quick |
| U6 | AI mapping of feedback text to signatures (BYOK) + no-key keyword rules | H | H | Quick |
| U7 | Profile page: Overview, Skills, Mistakes, Studied, Details, Privacy | H | H | Quick |
| U8 | Correct, hide, forget; observed / stated / guessed tags | H | H | Quick |
| U9 | Today's plan and mistakes deck use the profile | H | H | Quick |
| U10 | Mock-interviewer brief + AI-prompt summary (opt-in) | L | H | Quick |
| U11 | Interview-dimension trends + calibration (over- or under-confident) | L | H | Quick |
| U12 | Habits (study times, streak patterns) | L | L | Quick |
| U13 | Option tracing: each wrong drill option tagged with its mistake | L | H | Rich (content) |
| U14 | AI-suggested new signatures from "Other" + admin approval | L | L | Quick |
| U15 | Export and delete-all | H | L | Quick |
| U16 | Career facets: tenure, seniority (stated/guessed), domains, people led, skill freshness, four kinds of skill | H | H | Quick |
| U17 | Goals & job preferences family (from targets, apply facts, plan) | H | H | Quick |
| U18 | Learning behaviour: retention per topic, velocity, difficulty profile, prerequisite gaps, confusion map (glossary, doubts, notes) | H | H | Rich |
| U19 | Usage & habits: daily feature totals, best hours, plan adherence, drop-off points, formats (with the Usage insights switch) | H | H | Rich |
| U20 | Problem-solving style from interview events and attempts | L | H | Quick |
| U21 | Interview delivery trends, calibration, story bank coverage | L | H | Quick |
| U22 | Job search insights: funnel, response rate by variant and keyword coverage | L | H | Quick |
| U23 | Readiness scores, risks and next best actions | H | H | Rich |
| U24 | Learning persona (guessed, confirm or reject) | L | L | Quick |
| U25 | Community facets | L | L | Quick |
| U26 | Wellbeing (opt-in, never shared) | L | L | Quick |
| U27 | Audience per facet (private / AI coach / shareable) + privacy switches | H | H | Quick |

**Portfolio (P)**

| # | Feature | Pri | Impact | Build |
|---|---|---|---|---|
| P1 | Portfolio list, create, seed from profile facts, fact links + "updates from profile" | H | H | Quick |
| P2 | Section tree + item kinds + renderer (shared by preview and public page) | H | H | Quick |
| P3 | Four layouts (Split, Column, Editorial, Gallery), user-selectable, light and dark, typography presets, accent; layout gallery page for choosing the default | H | H | Rich |
| P4 | Inline editing: click-to-edit, add in place, delete, arrows + drag-and-drop | H | H | Rich |
| P5 | Draft / Save, unsaved guard, undo / redo, save bar | H | H | Quick |
| P6 | Versions: history, named, compare, restore, delete, diff minimap, freeze | H | H | Quick (on the shared engine) |
| P7 | Base and variants + "bring in base updates" | H | H | Quick (on the shared engine) |
| P8 | Share links: copy, unlisted or public, password, expiry, label, re-point, disable, new token, kill switch | H | H | Quick |
| P9 | Public page `/p/<token>`: server-rendered, noindex on unlisted, OG image, print stylesheet | H | H | Quick |
| P10 | AI chat edit: section-scoped + typed structural operations + delete confirm + loss guard | H | H | Rich |
| P11 | Add from a source (upload / paste / profile facts), zero-loss | L | H | Quick |
| P12 | Stat tiles: AI-grouped highlights + custom stats | L | H | Quick |
| P13 | Practice-verified marks on skills (on by default, can be turned off) | L | H | Quick |
| P14 | Skill-pill design fix (§4.4) | H | L | Quick |
| P15 | Ambience backgrounds (gradient mesh, code rain, snow, starfield, solar), off by default | L | L | Quick (port) |
| P16 | Link view counts + custom address `/u/<name>` | L | L | Quick |
| P17 | Summary variants (AI) | L | L | Quick |
| P18 | Career tab "Portfolio" + log "portfolio link sent" | H | L | Quick |

**Cat (K)**

| # | Feature | Pri | Impact | Build |
|---|---|---|---|---|
| K1 | Rig + variable-width single-line drawing + still poses, approved on `/design/cat` | H | H | Rich |
| K2 | Walk (lateral sequence, planted feet, whole body) + turn + blends | H | H | Rich |
| K3 | Gallop on click + startle + look back | H | H | Rich |
| K4 | Behaviour set (§5.3) with exact timings + equal-chance scheduler + sleep→stretch | H | H | Rich |
| K5 | Cursor swat (4–5 varied swats) → meow + purr until it leaves | H | H | Quick (after K1–K4) |
| K6 | Right-click (and keyboard) behaviour menu | H | L | Quick |
| K7 | Real CC0 sounds, cleaned; mute; "muted until you click" hint | H | H | Quick |
| K8 | Editor options: on/off, behaviours multi-select, cat colour, size, sound default | H | L | Quick |
| K9 | Tests: scheduler timings, swat sequence, pose screenshots | H | L | Quick |

---

## 7. Delivery (later, after your go)

Career (req5) goes first, as approved, with the R1–R8 changes folded in. After it:

| Step | Contents | You can then |
|---|---|---|
| A. Profile core | U1–U3, U5, U7, U8, U15, U16, U17, U27 | See your career, skills, goals, strengths, gaps and studied map; correct it; export it |
| B. Mistakes and learning behaviour | U4, U6, U9, U18, U19 | Common vs one-off mistakes, retention, velocity, your best hours; Today uses them |
| C. Portfolio core | P1, P2, P3, P5, P6, P7, P8, P9, P14, P18 | Build, version and share a portfolio in one of four layouts |
| D. Cat | K1–K9 (stills approved first, then motion, then sound) | Add the new cat to your portfolio |
| E. Portfolio editing+ | P4, P10, P11, P12, P13 | Edit inline and by chat, add sources, stats, verified marks |
| F. Extras | U10–U14, U20–U26, P15–P17 | Interviewer brief, interview and job-search insights, readiness, persona, ambience, view counts |

C needs Career Phase 2 (the shared document engine). A and B do not depend on Career at all and could run alongside it. D can be built as soon as C exists, and its review page can be built even earlier.

---

## 8. Decisions (answered 2026-12-11)

| # | Question | Decision |
|---|---|---|
| 1 | Profile page name and place | **"Profile" at `/profile`**, from the avatar menu and a card on Progress (recommendation accepted) |
| 2 | AI summary of you in prompts (U10) | **Off by default**, with a clear switch (accepted) |
| 3 | Common-mistake rule | **A user setting**: presets Strict / **Medium (default)** / Loose / Custom (§3.5) |
| 4 | Default portfolio layout | **All four layouts ship and users pick their own.** You choose the default later on the layout gallery page (§4.3) |
| 5 | Animated backgrounds | **Kept**, as "Ambience", off by default |
| 6 | Practice-verified marks | **Yes, on by default**; users can turn them off per skill or for the whole portfolio |
| 7 | Cat on new portfolios | **On by default** |
| 8 | Cat sounds | **Free (CC0) recordings**; if none sound right, **you provide recordings** |
| 9 | Custom address `/u/<name>` | **Later** (accepted) |

---

## 9. Limitations

1. **Mistake detection is only as good as its tags.** Authored tags are reliable but take content work, so the most-played drills get tags first. AI mapping needs your key. Keyword rules without a key are rough.
2. **Estimates are guides, not grades.** With little evidence the profile says "untested" rather than guessing. The 30-day fade means a long break lowers confidence; that is intended.
3. **Sound needs a first click on the page** (a browser rule), so a visitor's first cursor visit is silent.
4. **The cat is the riskiest piece for quality.** Natural motion takes iteration, which is why stills, motion and sound each get your approval before the next step.
5. **Play history before sync is only on the device where you played.** Backfill can import what each browser has, but not play from a cleared browser.
6. **Design research was text-only for the live sites.** Fonts, colours and hover effects come from my prior knowledge and were not re-checked live.
7. **Sound-file licences need a per-file check**, especially on Freesound, where licences vary.

---

## 10. Sources (checked 2026-12-11 unless marked)

- **Learner models:**
  - [Open Learner Models](https://www.researchgate.net/publication/226516577_Open_Learner_Models)
  - [OLMs as drivers for metacognition](https://link.springer.com/chapter/10.1007/978-1-4419-5546-3_23)
  - [Designing an independent OLM tool](https://www.tandfonline.com/doi/full/10.1080/23752696.2023.2237331)
  - [Adaptive readings with simulated learners (2026)](https://arxiv.org/html/2604.16744v2)
  - [Option Tracing](https://arxiv.org/pdf/2104.09043)
  - [Logistic Knowledge Tracing](https://arxiv.org/pdf/2005.00869)
  - [EduGraph](https://arxiv.org/pdf/2611.37200)
- **Event records:**
  - [xAPI spec 1.0.0](https://github.com/adlnet/xAPI-Spec/blob/1.0.0/xAPI.md)
  - [Open edX xAPI concepts](https://docs.openedx.org/projects/openedx-aspects/en/open-release-redwood.master/concepts/xapi_concepts.html)
- **AI memory and profiles:**
  - [PersonaTree](https://arxiv.org/html/2606.04780)
  - [The Personalization Mirage](https://arxiv.org/pdf/2608.04570)
  - [PowerLens](https://arxiv.org/pdf/2603.19584)
  - [Persistent memory and user profiles in LLM agents](https://arxiv.org/pdf/2510.07925)
- **personal-assistant** (local repo): ADRs 0012–0016, 0018, 0019, 0021, 0022; `docs/profile_portfolio_implementation_report.md`; `docs/tracks/profile/{backlog,bugs,worklog}.md`; `apps/web/components/portfolio-*.tsx`, `apps/web/lib/portfolio.ts`, `apps/web/app/p/[token]/page.tsx`, `apps/web/app/portfolio/links/page.tsx`.
- **Portfolios:**
  - Sites read: [brittanychiang.com](https://brittanychiang.com), [leerob.com](https://leerob.com), [paco.me](https://paco.me), [emilkowal.ski](https://emilkowal.ski) (text structure only)
  - Roundups: [Elementor 2026](https://elementor.com/blog/best-web-developer-portfolio-examples/), [Colorlib 2026](https://colorlib.com/wp/developer-portfolios/), [Really Good Designs](https://reallygooddesigns.com/developer-portfolio-examples/)
  - Rauno's style: [Rauno style reference](https://styles.refero.design/style/2b46dc00-9517-4ad0-9bf3-a07d3c0bf385)
  - Other portfolio services: [Peerlist](https://www.peerlist.io), [read.cv / Bento status (secondary)](https://yashbanka.substack.com/p/bentome-and-readcv)
- **Cat motion:**
  - [Cat walk footfall sequence](https://pmc.ncbi.nlm.nih.gov/articles/PMC4100729/figure/pone-0101758-g001)
  - [Cartmill et al. 2020 on gaits and spine](https://linglab.ucla.edu/s/A33-Cartmill-M-et-al-2020.pdf)
  - [Cat gait kinematics (UMich)](https://public.websites.umich.edu/~mvs330/f96/catwalk/results2.html)
  - [Quadruped procedural animation](https://arxiv.org/pdf/1502.06419)
  - [Rive vs Lottie](https://www.motiontheagency.com/blog/lottie-vs-rive)
  - [perfect-freehand (MIT, licence file read)](https://github.com/steveruizok/perfect-freehand)
- **Cat sound:**
  - Acoustics: [Schötz & Eklund, purring](https://lup.lub.lu.se/record/0ecc1469-5187-42d8-b367-dced06c9cf4d), [2025 Sci. Reports](https://refubium.fu-berlin.de/bitstream/handle/fub188/50797/41598_2025_Article_31536.pdf?sequence=1), [Nicastro 2004](https://Gwern.net/doc/cat/psychology/2004-nicastro.pdf)
  - CC0 recordings: [OpenGameArt cat purr meow](https://opengameart.org/content/cat-purr-meow), [OpenGameArt meow](https://opengameart.org/content/meow), [BigSoundBank cat purr](https://bigsoundbank.com/cat-purr-s0436.html)

---

## 11. Build log

**Settings (2026-12-12, `feat/settings-career-profile`).** The 13 approved settings: Settings → Career, Profile → Privacy, and the Tailor panel's per-run strength switch.

**A. Profile core (2026-12-12, `feat/profile-core`).** Built U1–U3, U7, U8, U15, U16, U17, U27 (U5 is part of step B).
- **Evidence:** read fresh from data that is already synced (review ratings and page quizzes from `progress`, AI-graded `attempts`, mock scorecards), so nothing is counted twice. Only play answers (device-only until now) and your corrections are stored, in `profile_events`. Since req8, real-interview debriefs are stored there too (source `interview`, weight 2, rated 1–2 = a miss; ids fixed per job, round and topic so an edited debrief replaces its events; `lib/career/apply/rounds.ts`). This device's play history is imported once. Code: `lib/profile/derive.ts`, `lib/profile/store.ts`.
- **Your choices:** hide, audience, forget, and confirming or rejecting a guess are rows in `profile_facets` (migration `20261213000000`).
- **Estimates:** §3.6 exactly: a 2/2 prior, a 30-day half-life, a 90% range and the label rules (`lib/profile/estimate.ts`). They roll up at every level of the facet key tree (`lib/profile/model.ts`).
- **Career facets:** years (overlaps counted once), tenure, seniority (stated from your headline or title, else guessed from years), people led, domains (guessed), gaps of 6+ months, and skills four ways: claimed, proven, practised, fresh (`lib/profile/career.ts`).
- **The `/profile` page:** Overview · Career (glance, goals with private fields locked, the shared My details editor) · Skills · Learning (studied, strength by chapter with "why", practise, I'm stronger or weaker, hide, forget, audience) · Privacy (settings, what is stored, hidden items, export JSON, delete profile records). It opens from the sidebar level card, the ⌘K palette and Progress.
- **Decisions made while building:** a stored-event log only for evidence not kept elsewhere (avoids double counting and copying). "Forget" ignores derived evidence before that moment and deletes stored events. "Delete profile records" removes events and choices; reviews, attempts, mocks and career facts are deleted where they live.

**B. Mistakes and learning behaviour (2026-12-12, `feat/profile-mistakes`).** Built U4, U5, U6, U9, U18, U19.
- **Signatures:** 64 entries in `content/mistakes/index.ts` (DSA 18, HLD 15, LLD 10, behavioural 10, AI 11). Each has a plain name, why it happens, how to avoid it, a lesson and a matching pattern. A drill is tagged by hand (`DRILL_TAGS`) or automatically when its text matches a signature *and* it sits in that signature's lesson chapter: 84 of 1,212 drills so far. A wrong tagged answer is an occurrence; a right one is a clean chance.
- **Feedback text:** attempt bugs, edge cases and improvements, plus mock improvements and low-rated dimensions. Without a key they are matched by pattern and marked *guessed*. "Name my mistakes with AI" (new AI task `profile.mistakes`, your key) labels each line once, stores the result as events, and sends lines matching nothing to "Other: <label>".
- **Rule (`lib/profile/classify.ts`):** common = the rule's count inside the window, on enough days and questions, and the faded (half-life) count still at least half of it, so an old burst stops counting before it leaves the window. Fading and fixed follow §3.5 (fixed needs clean chances on 2+ days). Tests cover one bad session, the same question repeated, old bursts, presets, fading → fixed.
- **UI:** a Mistakes tab (Keeps coming back / One-off / Fading / Beaten; why, how to avoid, drill this, read the lesson, I made it again, confirm or reject a guess, hide; "I keep making this mistake…" picker). The Overview card lists confirmed or observed common mistakes. Today has a line ("Today leans on X (needs work) · Warm up on <mistake>"). The arcade's mistakes deck puts questions that test a common mistake first.
- **Learning behaviour:** pace (pages per week, time vs estimate), what you forget fast (lapses per review), score by difficulty, shaky foundations (weak or unstudied prerequisites of weak topics), and where you got stuck (Explain/Doubt chats, notes, glossary lookups).
- **Usage and habits:** `profile_days` (migration `20261213010000`), one row per day per device, daily totals only, recorded only while Usage insights is on. It holds active minutes per feature, by hour and by device, glossary lookups, and pages left halfway. The Habits tab (best hours, week pattern, where time goes, plan vs done, pages left halfway) shows only while Usage insights is on.
- **Leftover:** the one-line note on feedback cards ("Off-by-one again (5th time)") was not added; option-level tracing is U13 (step F).

**C. Portfolio core (2026-12-12, `feat/portfolio-core`).** Built P1, P2, P3, P5, P6, P7, P8, P9, P14 and P18, plus R8 and the `/design/portfolio` layout gallery.
- **Data:** a portfolio is a `documents` row of kind `portfolio` in the shared engine (`Doc<C>` is now generic). The draft is kept on the device as you edit. Save makes a version and sets `activeVersion`, which is what links show. Restore re-points it; delete never removes the published or a frozen version. The model is in `lib/portfolio/model.ts` (section tree + theme + intro + proof numbers); edits in `lib/portfolio/edit.ts`; tests cover seeding, profile updates, ids, edits, diff and base merges (intro included).
- **Links:** `share_links` plus two security-definer functions (migrations `20261213020000`–`02`). `set_share_password` hashes with bcrypt (pgcrypto), which differs from the plan's scrypt because Postgres has bcrypt built in. `public_portfolio(token, password, count)` returns only the published content, and null for every failure. Owners can write only the columns they own.
- **Layouts:** Split, Column, Editorial and Gallery, light and dark, five type presets and an accent. Container queries (not media queries) keep the editor's phone preview and the gallery exact. Rows dim their neighbours on hover, Split's nav follows scroll, a print stylesheet opens the "more" folds, and an empty portfolio shows "still being written". Skill pills have an 8 px radius, level dots on the same line, and at most 2 lines; the editor's level control sits under the name.
- **Editor:** a live preview (desktop at fit, or phone), Content and Design panels, undo and redo (⌘Z / ⇧⌘Z), ⌘S, a save bar with Discard, and an unsaved-changes guard. New portfolios open on a layout picker; variants never do. Drawers hold Versions (name, view, compare with a change minimap, restore, delete), Share, Variants and the two update banners ("N updates from your profile", "N updates from the base").
- **Public page `/p/<token>`:** server-rendered; noindex unless the link is public; a preview image (`opengraph-image`); a password form; "Portfolio not found" for every failure. It shows outside the app shell.
- **Career:** a Portfolio tab. Apply logs the "portfolio link sent" and freezes that portfolio's published version. Online profiles checks Ascent portfolios directly (R8).
- **Default layout:** not chosen yet. Every user picks; until you choose on `/design/portfolio`, new portfolios open on the picker.
- **Browser-tested:** signed out (build, pick, edit, undo/redo, save, versions, restore, variants, base updates, phone preview) and signed in as a throwaway test user (links, password, wrong password, turn off, kill switch, unsaved changes not public, preview image, noindex, unknown token, Apply freeze).

**D. Cat, step 1 of 3: stills (2026-12-12, `feat/cat`).** Built K1 and the review page; waiting for your approval before any motion work.
- **Rig (`lib/cat/rig.ts`):** a pose is a few numbers (sacrum, withers, spine arch, scapula swing, neck and head angles, eyes, jaw, ears, tail curve, and one paw target plus lowest-bone angle per leg). Legs are solved with two-bone inverse kinematics (knees forward, elbows back) using domestic-cat bone lengths in centimetres.
- **Drawing:** the body is soft shapes (round cones and rounded triangles for the ears) blended with signed distance fields; a marching-squares tracer finds the outline, which is smoothed and inked as one variable-width band (thicker at the back and haunch, thinner at paws, ears and tail tip). Inside lines (eye with slit pupil, nose, mouth, whisker pad, whiskers, inner ear, haunch, elbow) are tapered strokes. One colour, no circles, no images.
- **Blending rule learned the hard way:** shapes in one chain (torso, tail, lower leg) join with a hard union and only whole parts blend with each other. Blending every shape one by one inflated the outline by about 1.5 cm and put bulges at every joint.
- **Layers without a background colour:** far legs and far ear, then the body, then (when the tail curls in front) the tail. Each layer's ink is masked by the silhouettes in front of it, so the cat works on any page background.
- **Head:** about 10 cm long at a 1.62 scale, slightly above life size so the face reads at small sizes. The first version was 40% too long and looked like a fox.
- **Walk (`lib/cat/gait.ts`):** lateral sequence (left hind, left fore, right hind, right fore), duty factor 0.62, planted paws slide back in body space at a steady rate, so they stay put on the ground. Shoulders and hips bob, the spine flexes, the neck counters the bob so the head stays level, and the tail sways. The stills show four phases; the motion step animates it.
- **25 key poses (`lib/cat/poses.ts`):** stand, walk ×4, sit, loaf, sleep, stretch, yawn, look around, groom, sniff, knead, scratch, chase tail, pounce crouch and leap, gallop gathered and extended, startle, look back, swat high, swat hook, meow. The tail rests on the floor instead of passing through it.
- **Review page `/design/cat`:** every pose large, in light and dark (or one), four cat colours, a "show the rig" overlay, and the stand pose at the real Small/Medium/Large sizes (small sizes use a heavier line). Drawings are computed on the server at build time, so the page runs no rig code in the browser.
- **Tests (`lib/cat/cat.test.ts`):** inverse kinematics keeps bone lengths, the tracer closes loops, every pose draws with finite numbers, and planted paws stay planted.
- **Your first review (2026-12-12):** ears looked detached at the back, the body too muscular and too long; add fur, reversibly. Done: the ear's back corner sits on the skull and blends in; torso, thigh, chest and forearms are slimmer, the elbow line is gone and the haunch line lighter; the spine is ~15% shorter in every pose.
- **Fur (`lib/cat/fur.ts`, its own commit):** the outline stays smooth; fur is separate tapered tufts growing out of it, per body part (ruff on the chest and neck, cheek fluff, the back of the thighs, the tail and belly; only a few along the back; none on the paws, face or ears). Tufts are anchored to positions on the bones, so in motion they travel with the body. It never changes the silhouette (tested). To remove it: `draw(…, { fur: false })`, or delete `fur.ts` and its one call in `rig.ts`, or `git revert` the fur commit. A displaced-outline approach was tried first and read as a shaky line.
- **Your second review (2026-12-12):** the ears still bulged at the back in poses where they flatten (startle, gallop, yawn, swats, stretch, sleep). Cause: flattening rotated the whole ear about a pivot, lifting its back corner off the skull. Now the ear's base corners never move; flattening only lowers the tip backward and shortens the ear (as a real ear turning outward reads from the side), and the ear blends into the skull a little more widely.
- **Your third review (2026-12-12):** "more fur in the tails, so the fur shows more than the outline", and "coat colour can be a portfolio option, a few for now: leopard print, white with brown spots, white with black spots". Done:
  - **Tail:** fans of three long tufts per slot starting inside the outline; the tail's own outline is thinned to 30% under them (`outline` in `FUR`).
  - **Coats (`lib/cat/coat.ts`):** Line only (default), Leopard print, White with brown spots, White with black spots, Ginger tabby. A coat is a base colour filled inside the outline plus markings: leopard rosettes (broken rings round a darker centre) and small spots on head, legs and tail rings; the white coats have two or three large patches, a patch over one ear and eye, a dark tail and a scatter of smaller spots; tabby has stripes, a forehead "M", leg bars and tail rings. Markings are placed in body coordinates (along the spine, a leg, the tail, or in head space), so they move with the cat, and each layer clips them to its own silhouette. Organic blobs, never circles.
  - **Line colour stays the portfolio's cat colour** (default: the page text colour), separate from the accent and from the coat, so the outline and fur stay visible on light and dark pages. (Coat-specific dark lines vanished on dark pages.)
  - **Portfolio option:** `theme.cat.coat` (default "none"); the editor's Design panel shows a Coat picker under "Show a cat". It is saved with each version and drawn once the animated cat ships.
- **Your fourth review (2026-12-12): the direction changed.** "The main objective is smooth animation without motion issues or body cuts, and looking cute; animated cats are fine as long as nothing feels weird while moving." References: Page Pet (flat SVG parts moved by transforms, big head, few moving parts) and DesktopCat (behaviour list only), plus flat cartoon cat illustrations. Not copying any of their art.
- **Why the renderer changed:** re-tracing the line-art outline costs ~100 ms a frame (about 10 fps) and rebuilds the outline every frame, which risks shimmer. Kept: skeleton, inverse kinematics, gait, the 25 poses, coats, the behaviour design. The line-art stills stay on the page for comparison.
- **Cartoon renderer (`lib/cat/toon.ts`):** cute proportions (skeleton scaled to 84%, head 28% larger, chunky limbs, big eyes with a shine, pink inner ears and nose). Each frame is a few smooth closed shapes straight from the bones: the body (one curve through back, neck, chest, belly, rump), capsules for legs, haunch and tail, the head and ears. **No seams:** every part's outline is painted first and every fill on top, so the only outline is round the whole cat. Limbs are chains of simple capsules, because a single offset outline folded over itself on tight bends and left holes. A raised front paw (grooming, swatting) fades in its own outline so it reads in front of the face. Far legs are a shade darker. **Cost: about 0.35 ms a frame** (a 60 fps frame has 16.7 ms).
- **Motion (`lib/cat/motion.ts`, `components/cat/CatStage.tsx`):** every behaviour in §5.3 with its exact timing; blends of 250–900 ms with easing between any two; breathing, blinking and tail sway while resting; walk with planted paws (body speed matched to the stance, tested to under 0.05 cm of slip); the gallop alternates gathered and extended with a body bob; turning is a quick flip with a slight squash; click → startle and run toward the far side; cursor within ~120 px → turn to it, 4 swats alternating paws, a meow, then sit until it moves past ~160 px; sleep exactly 10 s → stretch 2.5 s; equal-chance scheduler that never repeats and never picks run or stretch. The SVG elements are created once and their paths updated in place each frame (no React re-render).
- **Review page:** a live stage at the top of `/design/cat` with a button per behaviour (with its duration), Auto, slow motion (¼), light/dark, coats, and the measured frame cost.
- **Still to do after your review:** right-click menu (K6), real sounds (K7), editor options (K8: behaviour multi-select, line colour, size, sound), reduced-motion and phone rules, and putting the cat on portfolio pages.
- **Your fifth review (2026-12-12):** rear legs started mid-body; the stretch was one move back and forth; the run broke physics; and the tail shouldn't show an outline where it joins the body. Done:
  - **Rear legs:** the hip joint moved back to the rump, the cartoon body now ends at the haunch, and the thigh forms the round back end, so the hind legs come down from the rear.
  - **Waking stretch (now 4 s, was 2.5 s):** rise, walk the front paws forward into a deep bow (chest down, rump up) with a yawn, hold with a tremble, shift forward and stretch a hind leg out behind, then stand.
  - **Physics:** walk and gallop advance their legs by distance travelled, not time, so a paw on the ground stays put at any speed, including while speeding up or braking (measured slip under 2 cm/s, from rounding). The gallop is a rotary gallop (hind pair, then fore pair, with flight), with a fixed stride length so only the cadence follows speed (a speed-dependent stride made paws slip ~11 cm/s while accelerating). The run is planned over the room ahead: 300 ms startle, push-off at 460 cm/s², cruise up to 115 cm/s, braking at 380 cm/s² with braced legs and the body pitched back, a stop before the edge, then a 1 s look back. Walks ease in and out. The pounce is a ballistic hop (a parabola, constant speed while airborne, no ground contact, capped to the room ahead, never turning mid-air). Tests cover the run plan (starts and ends at rest, top speed, acceleration limits, stops within the room) and planted paws for walk and gallop.
  - **Tail root:** around where the tail joins, the body, haunch and tail fills are painted again without outlines, so no line shows there whether the tail is behind, blended, or curled in front. The neck is now its own shape (folded into the body outline it crossed itself when the head turned far round), and every shape is wound the same way so overlapping fills never cancel.
- **Review 6 (run glides, body stretches in width):** the root cause was a stage bug. A turn's start time was recorded on the behaviour clock just before that clock reset to zero, so the turn never ended. While stuck, the old turn squash kept oscillating (the random width stretching) and the body stopped moving while the legs kept running (the glide). Turns now run on their own clock and are a clean flip with no squash. The run was also rebuilt from footfalls (`lib/cat/run.ts`):
  - Each paw lands at a fixed spot on the ground and stays exactly there until it lifts.
  - The rhythm holds at 2.6–3.4 strides a second, and stride length grows with speed, so the legs never drift in slow motion.
  - Each paw spends 42% of its stride on the ground, so the reach is longer.
  - The body rocks with each pair of paws, and the spine keeps a constant length.
  - Braking plants the front paws ahead and ends where a standing cat's paws go.
  - The stage moves the cat by the plan's own distance.
  - Tests cover paws never sliding (push-off to stop), the rhythm, a constant spine length, and legs reaching every paw.
- **Review 7 (2026-12-13): back to the line-art cat.** "I like the real cat better than the animated one." The line-art cat is now the live cat; the cartoon renderer (`toon.ts`) stays only for its scale constant and tests. Look changes the same day:
  - **Eyes:** life size (larger was rejected), in fixed colours so they read on every coat and page: black lids, green-gold iris, black pupil, a small catchlight (`EYE` in `rig.ts`). On a line-only cat on a dark page the lids take the line colour, since black vanished into the page.
  - **No outline with a coat** (chosen over an outline in the body colour): the coat's edge is the silhouette, traced at full precision. Interior lines (nose, mouth, whiskers, ear, haunch) are the coat made deeper; fur is exactly the body colour; far legs are a shade darker. A drawing layer is now `outline` / `ink` (details) / `fur` / `fill`. The cat's colour setting only exists for the line-only cat.
  - **Fur:** every part grows the tail's thin hair (fans of three, 0.62 cm apart), each part keeping its own length.
- **Speed (34 → 9 ms a frame):** the field is sampled in blocks; a block skips shapes that can't change the result inside it, and blocks too far from the outline aren't evaluated. Both shortcuts are exact where the line is placed (a test compares every pose with evaluating everything). Round cones whose one end contains the other now return correct distances.
- **Live stage (`CatStage.tsx`, `lib/cat/live.ts`, `draw.worker.ts`):** the worker draws the newest pose (about 11 ms in the browser) and the stage paints at the display rate (about 60 frames a second measured). Each frame is painted with the position it was drawn for, so planted paws stay planted. Only the cat catches the mouse; the cursor is followed on the whole window in 2D.
- **K6 menu:** right-click, or focus the cat and press Shift+F10 or the menu key: Run, every enabled behaviour, mute, and "Hide the cat for this visit" (on portfolio pages). Arrow keys, Home/End, Enter, Escape (focus returns to the cat).
- **K7 sound (`lib/cat/sound.ts`, `public/sounds/cat`):** CC0 recordings of a real cat by Kerzoven (OpenGameArt): three meows, a chirp, a purr loop, trimmed, high-passed and levelled; AAC plus an Opus fallback, 120 KB for both sets. A meow when it runs and after the swats, a chirp on the pounce, a crossfaded purr while the cursor stays (back within 4 s: purr again without swats). Silent until the visitor's first click (a speaker icon by the cat says so); mute is remembered on the device; the owner sets the default. The review page has a player per clip.
- **K8 editor (`components/portfolio/CatOptions.tsx`):** on/off, a behaviour multi-select with a tiny drawing of each (sleep notes its stretch), coat, colour (line-only cat: text colour or your own), size, sounds on, and a still of the cat as chosen.
- **Manners:** reduced motion → it sits and blinks; hidden below 600 px; scratching is only picked near a window edge, facing it; it pauses with the tab and the purr stops when the tab is hidden.
- **Portfolio pages (`PortfolioCat.tsx`):** a fixed strip along the bottom of the window on the full page (not in the editor, thumbnails or the gallery), filled with the page colour so the line-only cat isn't see-through. Sizes: 2.2 / 2.8 / 3.6 px per cm.
- **Browser-tested** on a production build: paint rate, walk, sleep, menu by mouse and keyboard, coats light and dark, the portfolio strip (clicks pass through it; the cat catches them), swat → meow → purr, reduced motion, narrow window, the editor options.

- **Review 8 (2026-12-13):**
  - **Facing you:** the rig is now seen from any side. Legs sit either side of the spine (front 2.4 cm, hind 3 cm), and the ears, eyes, whiskers and lips sit either side of the head. The whole cat turns by `yaw` (0 side on → 90 facing you) and the head turns again by `headYaw`. Points are projected before tracing, so the side view is unchanged. Facing you, the cat shows both eyes (each on a plane 45° out from straight ahead), nose leather, whiskers and lips either side, a wider face and chest (doubled shapes that coincide side on), ears shortened as they tilt back, and the wrapped tail behind. Coat markings move with the body part they're on (`marksFor`).
  - **Turns** are a 0.9 s rotation through facing you (no mirror flip). Resting behaviours choose a view each time: sit 40% facing you, 30% three-quarters, 20% side on looking at you. Loaf, yawn, knead, stand and swish also turn toward you. "Look around" looks at you, then away. Purring with the cursor near, it sits facing you. Moving behaviours stay side on.
  - **Flicker fixed:** fur grows from fixed spots round each body shape (`anchoredTufts` in `fur.ts`), pushed out to the outline, and fades where buried. Before, it was placed along the re-traced outline every frame. Sleeping, a hair now moves about 0.001 cm a frame (was 0.11, worst 1.46). A test guards it.
  - **Sounds:** your 5 meows and 3 purrs. The originals are in `assets/cat-sounds`; trimmed, mono, levelled copies are in `public/sounds/cat` (264 KB). The pounce no longer chirps.
  - **Pounce:** up to 75 cm forward in 0.55 s, 12 cm high, body pitched along the arc, room-capped. **Scratch:** walks to the nearer page edge first and scratches it with its paws at the edge; it picks scratching by itself only within 1.5 m of an edge. **Chase its tail** is removed, and dropped from saved themes.
  - **Smaller:** 1.3 / 1.65 / 2.1 px per cm (was 2.2 / 2.8 / 3.6); the review stage has the same sizes. The cartoon renderer is deleted, and motion runs in real centimetres.
  - Browser-tested: about 56 frames a second painted (a frame takes ~15 ms to draw in the worker); sits facing you; scratch at the edge; an 81 cm pounce; a meow and a purr from your files.
- **Review 9 (2026-12-13): facing you undone.** The user asked to undo "make the cat face the user". The cat is side on again: no `yaw`/`headYaw`, no 3D projection, one eye, the "Facing you" stills are gone, and the turn is the short flip again (240 ms). Kept from review 8: anchored fur (the flicker fix; chest and cheek fur at 3× density to match the look the facing build had, where doubled chest and cheek shapes carried fur), the sounds, the pounce, edge-only scratching and the smaller sizes. A test asserts no pose or behaviour sets a turn. Browser-tested: about 60 frames a second, side-on sit and purr, scratch at the edge, 81 cm pounce, no errors.
- **Review 10 (2026-12-13): an edge for coats.** A white coat vanished on a light page with no outline. Coats now have an edge only 15% darker than the coat (`coatInk(coat).edge`, `EDGE_DEEPER`), never chosen separately. It is drawn behind the body fill, with the fur, so only its outer half shows: the white cat reads on a light page, and there's no pale rim round a dark patch at the edge. The line-only cat is unchanged. The portfolio stage is keyed by coat, because the draw order now depends on it.
- **Portfolio integration (2026-12-13):** checked end to end in a browser with a throwaway account. I picked a coat and size in the editor, saved, created a share link and opened it as a visitor: `/p/<token>` shows the cat with that coat at that size (113 px for Large). The editor's still drawing became a **live preview** (`LivePreview` in `CatOptions.tsx`). It shows the cat as chosen (coat, colour, size, behaviours) moving on the portfolio's own page colours (light, dark, or the device's for "Visitor's device"). It only runs while it is on screen, it is silent, and it sits still for owners who reduce motion. The page preview still leaves the cat out, because it would sit over your content. The scratch note now says "at the edge of the window (it walks there first)".

**E. Portfolio editing+ (2026-12-12, `feat/portfolio-editing`).** Built P4, P10, P11, P12, P13.
- **Edit on the preview (P4):** every text is editable in place (Enter commits, Esc reverts). Rows, skills, cards and sections have hover tools (drag, move up or down, hide, delete; sections also fold). "+ role / + skill / + paragraph / + number" add in place. Drag-and-drop (`@dnd-kit`, MIT) reorders items, moves skills between groups and reorders sections (`dropItem` and `dropSection` in `lib/portfolio/edit.ts`, tested). Hidden items stay visible but dimmed in the editor so you can bring them back. The desktop preview is a 1280 px page scaled with a transform (CSS zoom broke drag measurement), and each dragged item divides its offset by the scale.
- **Chat edits (P10):** new AI tasks `portfolio.plan`, `portfolio.section` and `portfolio.stats`. The planner sees only an outline and returns typed operations; content edits rewrite one section at a time. Items keep their ids and fact links. The loss guard refuses silent removals and drastic shrinks unless you asked to remove or shorten. Deletes need a tick before Accept; "Try again" reruns at a higher temperature. The chat is multi-turn (last 6 turns) and nothing changes until you accept.
- **Add from a source (P11):** a resume (PDF or Word) or pasted text, read by the Career importer (AI with your key, else heading rules). Only items not already in the portfolio are offered (same title and place), and nothing existing changes.
- **Proof numbers (P12):** suggestions from numbers already in your text (no key), plus "Suggest with AI".
- **Practice-verified marks (P13):** a ✓ on a skill when the profile says *strong* with 10+ pieces of evidence, or its chapter has a gold medal. The hover text says what backs it ("Practised on Ascent: 38 answers…"). It is worked out in the editor and written into the saved version, so the public page never reads the profile. There is an off switch per skill and for the whole portfolio.
- **Browser-tested:** verified mark, inline name edit, row move, drag at the desktop scale and on phone, add a skill, chat move, chat section edit and accept, loss guard, AI and no-key numbers, add from pasted text (stub AI server for the AI paths).

**F. Extras (2026-12-12, `feat/profile-extras`).** Built U10, U11, U13, U14, U20–U26, P15 and P17. U12 is covered by B's Habits. P16: link view counts were built in C; the custom address `/u/<name>` stays "later" per decision §8 #9.
- **U10 AI summary:** `lib/profile/brief.ts` builds under 300 words (level and years, language, strong at, needs work, confirmed common mistakes, weakest mock dimensions). It never includes salary, notice, work authorisation or wellbeing. It is stored on the device only while "AI summary of you in prompts" is on, and added to Explain/Doubt prompts and the mock interviewer's system prompt ("probe where it helps, never mention it").
- **Interviews tab (U11, U20, U21):** decisions over time, each dimension's trend, calibration (predicted vs scorecard: over-, under- or well calibrated), delivery trends (fillers per minute, talk share, longest silence), problem-solving style (clarifies first and how fast, hints per mock, edge cases missed, retries that improved), and the story bank.
- **Job search tab (U22):** the funnel by your stages, replies by resume, and days from applying to the first interview.
- **Overview (U23–U25):** readiness per area (half coverage, half strength; marked guessed) with risks (plan coverage, review backlog, many weak chapters). Learning persona (game-first / weekend sprinter / steady daily / reader / mixed; guessed, confirm or reject). Community (leaderboard, shared chats).
- **Wellbeing (U26):** only with Sensitive insights on: late-night share, very long days, days since you last studied, gentle suggestions, and an optional 1–5 mood check-in. Never shared, never sent to AI.
- **U13 option tracing:** the picked option flows from the drills to the profile; `OPTION_TRAPS` names the mistake behind specific wrong options. 10 questions are traced so far, all checked against the content (none on a correct answer).
- **U14:** "Not in the list yet" offers the AI's "Other" mistakes; "Suggest it" files a product-feedback suggestion, which you approve in `/feedback` by adding the signature to `content/mistakes/index.ts`.
- **P15 Ambience:** gradient mesh, starfield, snow, code rain, solar; off by default, optional drift with scroll. It pauses when the tab is hidden, stays still under reduced motion, and is hidden in print and in thumbnails.
- **P17:** "Write 3 versions with AI" for the one-liner and About (new task `portfolio.summary`).

**G. Custom address, P16 (2026-12-16).** The `/u/<name>` part of P16, approved on 2026-12-16 ("custom portfolio address, we can build this").
- **Shape:** a handle is an optional name on a share link (`share_links.handle`, migration `20261216000000`, applied). `/u/<handle>` opens exactly what that link's `/p/<token>` opens, through `public_portfolio_by_handle`, which resolves the handle to the token and calls `public_portfolio`. Password, expiry, turn off, the kill switch, view counts and `noindex` for unlisted links all apply unchanged; every failure shows the same "not found" page.
- **Rules:** 3–30 lowercase letters, digits and single hyphens, no hyphen at either end; unique across Ascent (case-insensitive); reserved words (`admin`, `login`, `settings`…); at most 3 per person, so names can't be hoarded. The rules live in the database (constraints and a trigger) and are mirrored in `lib/portfolio/handle.ts`; a test checks the two reserved lists match.
- **UI:** Share drawer → each link → "Add a custom address". Typing normalises the name ("Arun K" → `arun-k`) and checks availability as you type (`portfolio_handle_taken`, signed-in only, never says whose a name is). Change and Remove are on the same row; removing frees the name.
- **Choices made without asking (reversible):** handles belong to links, not to people, so a variant can have its own address (`/u/arun-ml`); the limit is 3; a freed name can be taken by someone else at once (no cool-off period). Old addresses stop working when changed (no redirects).
- **Tested:** 20 database checks with two throwaway accounts (format, reserved, unique, limit, owner vs other, anonymous access refused, password, turned off, view count, no owner id leaked), and the browser flow on a production build (add, availability, normalising, save, visitor page with `noindex` and preview image, change, remove).
