import { Q, T } from "./h";
import type { Design, Topic } from "@/lib/types";

export const craftTopics: Topic[] = [
  T("craft", "craft-hiring", "How tech hiring works", 1, 25, "The pipeline from application to offer, who decides, how levels map across companies and how they are set, how you are scored, and how much depends on luck.", {
    signals: ["Before you apply anywhere", "A recruiter mentions a level, a committee or a bar raiser", "You were rejected and want to know what it means"],
    lesson: "How tech hiring works, explained from zero.",
    pitfalls: ["Comparing titles instead of levels", "Treating one rejection as a verdict on your skill", "Doing good work silently, so nothing is written down"],
    quiz: [
      Q("Who decides at Google after the loop?", ["The interviewer who saw the candidate last, together with the recruiter", "The recruiter, after a call with all of the interviewers of the loop", "*A hiring committee that reads the written packet", "The candidate's referrer"], "Committee members did not interview you."),
      Q("Meta E5 maps most closely to…", ["Google L4", "*Google L5", "Amazon SDE II", "Microsoft 61"], "E5 is Meta's senior rung, like Google L5 and Amazon SDE III."),
      Q("A solid candidate (about 3 of 4 on average) failed single rounds up to what share of the time in interviewing.io's data?", ["Never", "2%", "*About 22%", "60%"], "Single rounds are noisy; judge the loop and apply widely."),
    ],
  }),
  T("craft", "craft-search", "Getting interviews", 1, 25, "Resumes, referrals, the recruiter call, how long to prepare and in what order, and running many processes at once so offers land together.", {
    signals: ["You are starting a job search", "Online applications get no replies", "An offer arrived while other processes are still running"],
    lesson: "Getting interviews and planning the search.",
    pitfalls: ["Relying only on online applications", "Naming an expected CTC before the level is set", "Interviewing at your dream company first"],
    quiz: [
      Q("In Ashby's data, referred applicants were interviewed about how often compared with inbound applicants?", ["The same", "About twice as often (6% vs 3%)", "*About 13 times as often (40% vs 3%)", "Less often"], "Referrals are about 1% of applications but convert far better."),
      Q("Which processes should start first in a parallel search?", ["The fastest start-ups, because their offers put pressure on all the others", "*The slowest processes and lower-priority warm-ups", "Only the dream company, so that all your energy goes into one process", "Whichever replies first"], "So that offers land close together."),
    ],
  }),
  T("craft", "coding-round", "Facing each round", 1, 30, "How to run every round type: online assessments, coding out loud, system design, object-oriented and machine-coding rounds, ML rounds, AI-tool rules and onsite logistics.", {
    signals: ["Every coding interview and every practice session here"],
    lesson: `**Minute-by-minute**

| Time | Do | Say |
|---|---|---|
| 0–5 | Restate, ask 3–4 clarifying questions, write 2 examples (one edge) | "Let me make sure I understand… Can the input be empty? Are values bounded?" |
| 5–10 | Brute force + complexity, then propose the better idea | "The straightforward way is O(n²) because… I think we can do better by…" |
| 10–12 | Get buy-in before coding | "I'll go with X: O(n log n) time, O(n) space. Sound good?" |
| 12–30 | Code top-down with helper names; narrate intent, not syntax | "This loop maintains the invariant that…" |
| 30–37 | Dry run on your example; fix bugs calmly | "Let me trace i = 0…" |
| 37–45 | Edge cases, complexity, follow-ups | "If the data were a stream, I would…" |

**When stuck**
- Solve a smaller or simpler version; hand-simulate an example and watch what *you* do.
- Enumerate candidate tools by constraint (see Complexity lesson).
- Say what you are considering and why it fails: silence scores zero.
- Take the hint gracefully: using a hint well is positive signal.

**Clarifying-question checklist:** input size and ranges · duplicates · sortedness · empty/null · negative numbers · output format and ties · mutability of input · single vs many queries · memory limits · character set.

**Testing checklist:** empty, single element, all equal, already sorted / reverse, max size, negative/zero, duplicates, off-by-one boundaries.

**Code quality tells:** meaningful names, no magic numbers, early returns, small helpers, const-correctness, no dead code.`,
    pitfalls: ["Coding before agreement on the approach", "Silent thinking for minutes", "Declaring done without a dry run", "Arguing with hints"],
    quiz: [
      Q("You see the optimal solution immediately. What do you still do first?", ["Start coding", "*State brute force briefly", "Ask for a harder problem", "Write tests"], "State brute force briefly, then the optimal idea with complexity, and get agreement. It demonstrates structured reasoning and avoids solving the wrong problem."),
      Q("Best response when completely stuck?", ["Stay silent and think until the whole solution is clear in your head", "*Work a concrete example aloud and look for structure", "Name the pattern that seems most likely and start to write the code", "Ask for the answer"], "The interviewer can only credit reasoning they hear."),
    ],
  }),
  T("craft", "behavioral", "Behavioural interviews", 1, 30, "STAR answers, a story bank that covers every prompt, how each company's values shape the questions, and what senior answers sound like.", {
    signals: ["The G&L round, plus the first five minutes of every other round"],
    lesson: `**Format: STAR(L)**: Situation (2 sentences) → Task (your responsibility) → **Action (60% of the answer: what *you* did and why)** → Result (numbers) → Learning.

**What is being probed**
- *Ambiguity:* did you create clarity or wait for it?
- *Ownership & bias to action:* did you go beyond your ticket?
- *Collaboration & conflict:* disagree with data, commit, keep the relationship.
- *Leadership without authority:* influencing peers, mentoring, unblocking.
- *Growth mindset:* real failures, specific lessons, changed behaviour.
- *Users and ethics:* doing the right thing under pressure.

**Build a story bank of 6–8 stories**, each tagged with the themes it can serve: biggest technical challenge · conflict with a teammate/manager · failure or production incident · leading without authority · ambiguous project · tight deadline trade-off · mentoring/helping someone grow · disagreeing with a decision · going beyond scope · receiving hard feedback.

**Rules**
- "I", not "we", for actions; credit the team for results.
- Quantify: latency −40%, on-call pages 12 → 2/week, 3 teams unblocked.
- 2–3 minutes per answer; expect two follow-ups ("what would you do differently?", "what did the other person think?").
- No villain stories; show empathy for the other side.
- Prepare hypotheticals too: "what would you do if a teammate was not delivering?"

**Questions to ask them:** team's biggest technical bet, how decisions are made, what a great L4/L5 does in their first six months.`,
    pitfalls: ["Rambling context, tiny action section", "Hypothetical answers to 'tell me about a time' questions", "Blaming others", "No measurable result"],
    quiz: [
      Q("Which part of a STAR answer deserves the most time?", ["Situation", "Task", "*Action", "Result"], "Actions reveal your judgement; context is only setup."),
      Q("'Tell me about a time you disagreed with your manager.' Strong answers show…", ["That you were right in the end, and that your manager later admitted it in front of the team", "*Data-driven disagreement, openness to their view, and commitment after the decision", "That you escalated the matter quickly to the next level, so that the project wasn't delayed", "That you avoided conflict"], "Disagree-and-commit with the relationship intact."),
    ],
  }),
  T("craft", "craft-situations", "Situations and how to handle them", 1, 30, "What to do when you go blank, meet a difficult interviewer, make a mistake, lose your connection, face an awkward question, think in a second language, feel nervous, or reach the last five minutes.", {
    signals: ["Your mind goes blank", "The interviewer is silent, rude or disagrees", "Your internet drops mid-round", "You dread the gap or layoff question"],
    lesson: "Situations in interviews and how to handle them.",
    pitfalls: ["Long silences", "Arguing with the interviewer", "Not telling anyone after an outage", "Humblebrag weaknesses"],
    quiz: [
      Q("Your internet drops mid-round. Google's official guidance includes…", ["Ending the interview at once and asking the recruiter for a new date with a different interviewer", "*Telling the interviewer, turning the camera off and switching to a phone call as a last resort", "Waiting silently until the connection is back, since the interviewer can see that you are offline", "Emailing a week later"], "And a reschedule if problems persist."),
      Q("Which 'biggest weakness' answer does the research favour?", ["A strength that sounds like a weakness, such as being a perfectionist about details", "That you work too hard, with an example of a project where it helped the team", "*A real, non-core weakness with a concrete fix and evidence of improvement", "I have no weaknesses"], "Raters preferred honest weaknesses to humblebrags."),
    ],
  }),
  T("craft", "craft-offers", "Offers and negotiation", 1, 25, "Reading an Indian CTC and a US package year by year, negotiating in both markets, India's offer-stage norms (notice periods, buyouts, background checks, revocations), and comparing offers beyond money.", {
    signals: ["You have an offer in hand", "Two offers with different shapes", "Your notice period is longer than the joining date allows"],
    lesson: "Offers and negotiation, India and US.",
    pitfalls: ["Comparing year-one CTC instead of four-year pay", "Resigning before a written offer and buyout agreement", "Accepting on the call"],
    quiz: [
      Q("Why compare offers year by year over four years?", ["Tax law requires you to declare the value of all four years when you sign the offer", "*Vesting schedules and one-time bonuses make year one misleading", "Recruiters can only change the numbers for later years, not those for the first one", "It is not useful"], "Back-loaded stock and joining bonuses change the shape."),
      Q("What should be in writing before you resign in India?", ["Nothing, as a verbal offer is binding there", "*The offer and any notice-buyout commitment", "Only the joining date and the job title", "Your manager's approval"], "Revocations and refused buyouts happen."),
    ],
  }),
  T("craft", "biases", "Biases: yours, the interviewer's, in preparation and in offers", 1, 25, "The predictable ways judgement tilts on both sides of the table, how strong the evidence is for each, and the countermeasures that work.", {
    signals: ["When practice feels productive but mock performance does not improve"],
    lesson: `| Trap | What it looks like | Countermeasure here |
|---|---|---|
| **Illusion of competence (recognition ≠ recall)** | Reading a solution and thinking "I knew that" | Recall drills: state the approach before any reveal; spaced reviews |
| **Pattern anchoring from context** | Solving a problem *inside* the "Sliding Window" chapter | **Blind mode**: topic tags hidden, reviews interleaved across topics |
| **Familiarity bias** | Re-solving favourite topics, avoiding DP/graphs | Scheduler weights weak and avoided topics; readiness radar shows the gaps |
| **Overconfidence / underconfidence** | Feeling ready (or hopeless) without data | **Calibration**: predict confidence before, compare to graded result after |
| **Anchoring on the first idea** | Forcing the first approach even when it struggles | Every problem lists ≥ 2 approaches; "why not X?" prompts in AI review |
| **Einstellung (known solution blocks a better one)** | Using the memorised LeetCode solution after constraints change | Twists and follow-ups for every problem |
| **Confirmation bias in testing** | Only trying inputs that work | Edge-case checklist; AI reviewer hunts for counter-examples |
| **Sunk cost** | 40 minutes on one bug | Timers; hint ladder; move on and schedule a review |
| **Hindsight bias** | "Obvious!" after seeing the answer | Write your attempt first; attempts are saved and compared |
| **Outcome bias** | Judging a session by pass/fail only | Rubric scores for process: communication, testing, complexity |
| **Language/tool comfort** | Only ever practising with an IDE | Plain editor, no run button; verification by reasoning |
| **Planning fallacy** | "I'll catch up on the weekend" | Daily budget, automatic re-planning, visible buffer |

**Desirable difficulties:** spacing, interleaving, retrieval practice and generation feel slower and worse, and produce far better retention. If practice feels smooth, it is probably too easy.

**In the room:** state assumptions out loud (so the interviewer can correct them), ask "is there a constraint I am missing?", and treat the interviewer's doubt as data, not as an attack.`,
    pitfalls: ["Tracking 'problems solved' as the only metric", "Looking at the topic tag before attempting", "Skipping reviews because the item 'feels known'"],
    quiz: [
      Q("Why does interleaving topics feel worse but work better?", ["It isn't better: it only feels that way, because the time passes faster when topics change", "*It forces you to identify the pattern, which is the actual interview skill", "It saves time, because fewer problems per topic are needed before you can move on to the next", "It avoids hard problems"], "Blocked practice hands you the pattern for free."),
      Q("You rate yourself 5/5 confident, and the review finds two bugs. The useful reaction is…", ["Ignore it, since two small bugs in one session don't mean anything", "*Log the calibration gap and schedule an earlier review", "Lower all of your future ratings by one point to be on the safe side", "Stop rating"], "Calibration data corrects over- and under-confidence over time."),
    ],
  }),
  T("craft", "google-loop", "Google", 1, 25, "Google's hiring for software and ML engineers, India first: levels, the loop, how each round is scored, the hiring committee, Googleyness and leadership, DeepMind, team match and offers.", {
    signals: ["You're applying to Google", "A recruiter mentions L4 or L5", "You're waiting on the hiring committee or team match"],
    lesson: `**Levels:** SWE II = L3, SWE III = L4, Senior = L5. With ~5 years of experience you are typically considered for **L4**, sometimes L5. The level is decided from interview signal: strong system design and leadership signal pushes up; coding alone does not.

**Typical loop**
- Recruiter screen → 1–2 phone/video coding screens (45 min, shared doc or editor: *no compiler, no autocomplete*).
- Onsite: 2–3 coding rounds, 1 system design round (L4 sometimes, L5 always), 1 Googleyness & leadership (behavioural) round.
- Interviewers write feedback independently → hiring committee → team match → offer.

**The four attributes**
1. **General cognitive ability:** how you break down open problems.
2. **Role-related knowledge:** algorithms, data structures, design.
3. **Leadership:** emergent: driving, unblocking, influencing without authority.
4. **Googleyness:** comfort with ambiguity, collaboration, bias to action, humility.

**Coding rubric (what gets written down)**
- *Algorithms:* optimal or near-optimal approach, justified complexity.
- *Coding:* correct, readable, idiomatic; handles edge cases.
- *Communication:* clarifying questions, thinking aloud, responding to hints.
- *Problem solving:* structured progress from brute force to optimal; testing.

**How Google questions differ from LeetCode:** the statement is deliberately underspecified; the first problem is a warm-up and the **follow-ups carry the signal**; real-world framing hides the pattern; interviewers change constraints mid-way (streaming, memory limits, multiple machines) to see whether you understand or memorised.

**Practical:** practise in a plain document without running code; narrate; dry-run by hand; state complexity unprompted.`,
    pitfalls: ["Optimising for number of problems solved instead of follow-up depth", "Practising only with a compiler and autocomplete", "Neglecting the behavioural round"],
    quiz: [
      Q("In a Google coding round, where does most of the hiring signal come from?", ["How fast you finish the first question without any hints", "*How you handle follow-ups and changed constraints", "Whether you know the best-known solution of the problem", "Typing speed"], "Follow-ups distinguish understanding from recall."),
      Q("You are not allowed to run code. What replaces the compiler?", ["Nothing: the interviewer checks the code for you after the round", "*A deliberate dry run on a small input plus edge cases", "Writing the whole solution a second time and comparing the two", "Rewriting twice"], "Manual verification is an explicitly scored behaviour."),
    ],
  }),
  T("craft", "craft-amazon", "Amazon", 1, 25, "Amazon's hiring for SDE II and SDE III, India first: levels, the online assessment, the loop of four rounds with Leadership Principles in every one, the bar raiser, ML roles and offers.", {
    signals: ["You're applying to Amazon in India","You got Amazon's online assessment","Your loop includes a bar raiser"],
    lesson: "Amazon: company guide.",
    pitfalls: ["Generic stories that don't name a Leadership Principle","Saying \"we\" instead of \"I\"","Ignoring the work-style survey"],
    quiz: [
      Q("Amazon SDE III maps most closely to…", ["Google L4", "*Google L5", "Google L6", "Google L3"], "SDE II is mid (≈ L4), SDE III senior (≈ L5)."),
      Q("Who leads Amazon's debrief?", ["The recruiter", "*The bar raiser", "The candidate's referrer", "The CEO"], "A trained interviewer from outside the hiring team."),
    ],
  }),
  T("craft", "craft-meta", "Meta", 1, 25, "Meta's hiring for software and ML engineers: the Bengaluru hub, levels E3 to E7, the technical screen, the onsite with an AI-enabled coding round, product vs infrastructure design, behavioural signals, team matching and offers.", {
    signals: ["You're applying to Meta","A recruiter mentions E4 or E5","You have a Meta technical screen"],
    lesson: "Meta: company guide.",
    pitfalls: ["Solving only one of two screen problems","Weak behavioural stories at E5","Choosing the wrong design track"],
    quiz: [
      Q("Meta E5 is…", ["Mid level, like Google L4", "*Senior, like Google L5", "Staff, like Google L6", "Entry level"], "E4 is mid; E5 senior."),
      Q("What happens after Meta's onsite for many candidates?", ["An offer immediately", "*Team matching", "A second onsite", "A take-home"], "Team matching comes after the onsite."),
    ],
  }),
  T("craft", "craft-microsoft", "Microsoft", 1, 25, "Microsoft's hiring for software and ML engineers in Hyderabad, Bengaluru and Noida: levels 59 to 68, the loop, the As Appropriate round where level is often decided, growth mindset, ML roles and offers.", {
    signals: ["You're applying to Microsoft India","The recruiter says SDE II (61/62)","Your loop has an \"AA\" round"],
    lesson: "Microsoft: company guide.",
    pitfalls: ["Treating the As Appropriate round as a formality","No growth-mindset story","Ignoring the team's product"],
    quiz: [
      Q("Microsoft senior software engineer levels are…", ["59–60", "61–62", "*63–64", "65–67"], "61–62 is SDE II (mid)."),
      Q("Where is level often decided at Microsoft?", ["The recruiter call", "*The As Appropriate round", "The online test", "HR"], "A senior manager's final round."),
    ],
  }),
  T("craft", "craft-apple", "Apple", 1, 25, "Apple's team-specific hiring in Hyderabad and Bengaluru: ICT levels, screens, take-homes, a final loop of about six interviews, debugging and AI system design rounds, ML roles, offers and mistakes.", {
    signals: ["You're applying to Apple India","The recruiter mentions ICT3 or ICT4","Your loop includes a debugging round"],
    lesson: "Apple: company guide.",
    pitfalls: ["Assuming one company-wide format","Talking about confidential details","Neglecting the hiring manager"],
    quiz: [
      Q("Apple's common senior level is…", ["ICT2", "ICT3", "*ICT4", "ICT6"], "ICT3 is mid, ICT4 senior."),
      Q("Who shapes Apple's loop?", ["A central committee", "*The hiring team", "The recruiter only", "Candidates"], "Apple hiring is team-specific."),
    ],
  }),
  T("craft", "craft-netflix", "Netflix", 1, 25, "Netflix's hiring process, levels and top-of-market pay philosophy, and how its culture memo (judgement, candour, the keeper test) is interviewed.", {
    signals: ["You're applying to Netflix","You're reading the culture memo before an interview","You're asked about candour or the keeper test"],
    lesson: "Netflix: company guide.",
    pitfalls: ["Reciting the culture memo without stories","Under-preparing for senior-level scope","Ignoring Netflix's pay philosophy when comparing"],
    quiz: [
      Q("What does Netflix's culture interview probe most?", ["Typing speed", "*Judgement and candour", "Trivia about films", "Puzzles"], "Judgement and candour, with real stories. Its culture memo is the rubric."),
      Q("The keeper test asks…", ["Whether a manager would hire the person again for the same salary", "*Whether a manager would fight to keep someone", "Whether the code that someone wrote is still in use after a year", "How long you'll stay"], "A Netflix culture idea."),
    ],
  }),
  T("craft", "craft-uber", "Uber", 1, 25, "Uber's hiring in Bengaluru and Hyderabad (top Hyderabad pay on levels.fyi): levels, the loop, how rounds are scored, the bar raiser and collaboration signals.", {
    signals: ["You're applying to Uber India","Your loop has a bar raiser","You're asked about collaboration and leadership"],
    lesson: "Uber: company guide.",
    pitfalls: ["Weak depth in the design round","No ownership stories","Ignoring the bar raiser"],
    quiz: [
      Q("Which round can weigh heavily at Uber?", ["The recruiter call", "*The bar raiser", "HR", "The online test"], "A bar raiser joins the debrief."),
      Q("Uber pays at the top of which Indian city on levels.fyi?", ["Mumbai", "*Hyderabad", "Chennai", "Pune"], "Senior median ≈ ₹1.02 Cr."),
    ],
  }),
  T("craft", "craft-adobe", "Adobe", 1, 25, "Adobe's hiring for software engineers in Noida and Bengaluru: the official process, the MTS and Computer Scientist ladder, DSA-heavy India rounds, frontend JS rounds, its values, AI-in-interviews policy and scam warnings.", {
    signals: ["You're applying to Adobe India","Your title is MTS-2 or Computer Scientist","You're unsure how Adobe treats AI tools"],
    lesson: "Adobe: company guide.",
    pitfalls: ["Skipping trees and graphs","Ignoring Adobe's AI policy","Trusting unofficial recruiters"],
    quiz: [
      Q("Adobe's recruiter is called a…", ["Bar raiser", "*Talent Partner", "Host", "Sourcer"], "From Adobe's official process."),
      Q("Adobe India rounds lean on…", ["Brain teasers such as weighing coins and crossing bridges", "*Classic DSA such as trees, graphs and topological sort", "Finance", "Take-home projects that last for a full weekend"], "Reported India loops are DSA-heavy."),
    ],
  }),
  T("craft", "craft-intuit", "Intuit", 1, 25, "Intuit's hiring in Bengaluru: the craft demonstration, technical rounds, values and offers.", {
    signals: ["You're applying to Intuit India","You've been asked to prepare a craft demo","You need stories for Intuit's values"],
    lesson: "Intuit: company guide.",
    pitfalls: ["An unprepared craft demo","No customer-focused stories","Skipping tests in the demo"],
    quiz: [
      Q("What is distinctive in Intuit's loop?", ["An exam on basic accounting", "*A craft demonstration", "No coding", "A round of logic puzzles"], "Candidates build or present work."),
      Q("Intuit's values centre on…", ["Speed and low prices", "*Customers and integrity", "Hierarchy", "Secrecy"], "Prepare customer-obsessed stories."),
    ],
  }),
  T("craft", "craft-goldman", "Goldman Sachs", 1, 25, "Goldman Sachs engineering hiring in Bengaluru and Hyderabad: the bank title ladder, the HackerRank test, CoderPad screen and superday, finance-flavoured design, the SDLC round, values, ML roles and bank offers.", {
    signals: ["You're applying to Goldman Sachs India","A recruiter offers Associate or VP","Your superday is scheduled"],
    lesson: "Goldman Sachs: company guide.",
    pitfalls: ["Reading \"VP\" as an executive title","No testing, release or incident stories","Using any outside help, including search"],
    quiz: [
      Q("Which GS title matches a Google L4 engineer (prep-guide mapping)?", ["Analyst", "*Associate", "Vice President", "Managing Director"], "VP matches L5."),
      Q("A design property bank interviewers stress more than big tech?", ["Scaling to users all over the world", "*Auditability and idempotency", "UI polish", "As many small services as possible"], "Money must add up and be provable."),
    ],
  }),
  T("craft", "craft-morgan-stanley", "Morgan Stanley", 1, 25, "Morgan Stanley technology hiring in Mumbai and Bengaluru: titles, a loop where every round can eliminate, rapid-fire core Java, library-free DSA, its five values and ML roles.", {
    signals: ["You're applying to Morgan Stanley India","Your round is about core Java","You heard every round is an elimination round"],
    lesson: "Morgan Stanley: company guide.",
    pitfalls: ["Knowing Java only by use, not internals","Relaxing after a good round","Using library classes when told not to"],
    quiz: [
      Q("In reported MS loops, failing one round…", ["Is averaged out", "*Ends the process", "Doesn't matter", "Triggers a retake"], "Every round is an elimination round."),
      Q("Which is an MS core value?", ["Bias for action", "*Do the Right Thing", "Move fast", "Think big"], "One of five."),
    ],
  }),
  T("craft", "craft-deshaw", "D. E. Shaw", 1, 25, "D. E. Shaw India hiring in Hyderabad, Bengaluru and Gurugram: the official process, titles, reported loops, and how its own guide scores answers (process over the correct answer), its five traits and design depth.", {
    signals: ["You're applying to D. E. Shaw India","You were asked for a code sample","You tend to jump straight to code"],
    lesson: "D. E. Shaw: company guide.",
    pitfalls: ["Correct answers without visible reasoning","Skipping next steps and risks","Trusting recruiters not on @deshaw.com"],
    quiz: [
      Q("D. E. Shaw's guide says it mainly evaluates…", ["How fluent you are in the language that you have chosen", "*How you process information and approach problems", "How quickly you reach a solution that passes every test", "Maths tricks"], "Process over a correct answer."),
      Q("Which step 'separates a great answer from a good one' at DES?", ["Coding early", "*Next steps and risks", "Using a famous algorithm", "Answering fast"], "From its interviewing guide."),
    ],
  }),
  T("craft", "craft-more-bigtech", "More big tech", 1, 25, "Other big-tech employers with large India engineering centres, one page each: Nvidia, LinkedIn, Salesforce, Oracle (OCI), Atlassian, Walmart Global Tech, Qualcomm, and Broadcom with the other top payers.", {
    signals: ["You're applying to Nvidia, LinkedIn, Salesforce, Oracle, Atlassian, Walmart, Qualcomm or Broadcom","You want to compare big-tech loops beyond the usual names"],
    lesson: "More big tech: company guide.",
    pitfalls: ["Assuming every big-tech loop is Google's","Ignoring 2025–26 layoffs and freezes","Using AI where it isn't allowed"],
    quiz: [
      Q("Which company has an in-person final for every candidate, even remote roles?", ["LinkedIn", "*Salesforce", "Oracle", "Nvidia"], "From Salesforce's official roadmap."),
      Q("Who usually runs Atlassian's values interview?", ["The CTO or another member of the leadership team in Sydney", "*Someone from outside the team, such as Sales or HR", "An AI", "The recruiter who has been with you since the first call"], "From Atlassian's official guide."),
    ],
  }),
  T("craft", "craft-product-ai", "Product and AI companies", 1, 25, "High-paying product and AI companies, one page each: Stripe, Databricks, Airbnb, Coinbase, Snowflake, Rubrik, Rippling (with other top payers), OpenAI and Anthropic, plus how their AI-tool rules differ.", {
    signals: ["You're applying to Stripe, Databricks, Airbnb, Coinbase, Snowflake, Rubrik, Rippling, OpenAI or Anthropic","You need to know which companies allow AI in interviews"],
    lesson: "Product and AI companies: company guide.",
    pitfalls: ["LeetCode-only prep for work-like loops","Assuming one AI rule applies everywhere","Treating values or culture rounds as small talk"],
    quiz: [
      Q("Which company expects and grades AI use in interviews (2026)?", ["Anthropic", "Two Sigma", "*Coinbase", "Google"], "Its AI Fluency rubric is in every round."),
      Q("Stripe's Bug Squash round rewards…", ["A correct Big-O analysis of the code that has the bug", "*Hypothesis-driven debugging and a clear diagnosis", "Fixing as many of the bugs as you can in the time", "Puzzles"], "A diagnosis can count for more than a fix."),
    ],
  }),
  T("craft", "craft-india-product", "Indian product companies", 1, 25, "Top-paying Indian product companies, one page each: Flipkart (and the machine-coding-first loop), PhonePe, Razorpay, Swiggy, Zomato (Eternal), Meesho, CRED, Groww, Zepto, Dream11 and Juspay, and Indian AI labs.", {
    signals: ["You're applying to an Indian product company","Your first round is machine coding","You're comparing Indian startup offers with ESOPs"],
    lesson: "Indian product companies: company guide.",
    pitfalls: ["LeetCode-only prep for a machine-coding gate","Unfinished functional requirements","Valuing pre-IPO ESOPs at their headline number"],
    quiz: [
      Q("Which round usually comes first and eliminates at Indian product companies?", ["HR", "*Machine coding", "System design", "A puzzle"], "90–120 minutes, working extensible code."),
      Q("Which Indian company runs an AI-allowed agentic coding round?", ["Flipkart", "*Razorpay", "Swiggy", "CRED"], "Reported from late 2025."),
    ],
  }),
  T("craft", "craft-trading", "Trading and quant firms", 1, 25, "Software and ML engineer interviews at trading and quant firms, India first: how their loops differ from big tech, then Tower, Graviton, Quadeye, Citadel Securities, Optiver, Jane Street, Hudson River Trading, Two Sigma and more firms.", {
    signals: ["You're a software or ML engineer applying to a trading firm","You're asked what the CPU or memory is doing","You want to know which trading firms hire engineers in India"],
    lesson: "Trading and quant firms: company guide.",
    pitfalls: ["Big-tech pattern prep only","Over-engineering a practical problem","Assuming every firm has core software roles in India"],
    quiz: [
      Q("HRT's most common reason candidates fail?", ["Arrogance", "*Shallow fundamentals", "Slow typing", "No finance knowledge"], "From HRT's official 2025 post."),
      Q("Does Jane Street ask software engineers mental maths or puzzles?", ["Always", "*No, officially", "Only seniors", "Only in India"], "From its preparation page."),
    ],
  }),

];

function B(id: string, title: string, prompt: string, guidance: string, probes: [string, string][]): Design {
  return {
    id: `d-beh-${id}`, area: "craft", topic: "behavioral", title, tier: 2, est: 20, prompt,
    stages: [{ key: "star", title: "Your STAR answer", ask: "Write your answer as you would say it: Situation, Task, Action, Result, Learning. Aim for 2–3 minutes of speech (250–400 words).", model: guidance }],
    steer: probes,
    pitfalls: ["Too much context", "'We' instead of 'I' for actions", "No numbers in the result", "No reflection"],
  };
}

export const behavioralPrompts: Design[] = [
  B("challenge", "Hardest technical challenge", "Tell me about the most technically challenging project you have worked on.",
    "**Strong answers:** make the difficulty concrete (scale, ambiguity, constraints), show options you considered and why you chose one, your specific contribution, measurable outcome, and what you would do differently. **Weak:** listing technologies; describing the team's work without your role.",
    [["'Why was that the right trade-off?'", "Name the alternatives and the cost you accepted"], ["'What would you change in hindsight?'", "A specific design or process change, not 'nothing'"]]),
  B("conflict", "Disagreement with a teammate or manager", "Tell me about a time you disagreed with a colleague. How did you handle it?",
    "**Strong:** understand their position first, bring data or a prototype, find the shared goal, agree on a decision process, commit fully to the outcome, relationship preserved. **Weak:** winning the argument, escalating early, or avoiding the conflict.",
    [["'What was their perspective?'", "Show you can articulate it fairly"], ["'What if they had not been convinced?'", "Disagree and commit; escalate only on user/safety impact"]]),
  B("failure", "A failure or production incident", "Tell me about a time you failed or caused an incident.",
    "**Strong:** a real failure with consequences, immediate ownership (mitigation first), blameless root-cause analysis, systemic fix (tests, alerts, process), and evidence you behave differently now. **Weak:** a humble-brag or a failure that was someone else's fault.",
    [["'How did you communicate it?'", "Early, factual, with a mitigation plan"], ["'What changed afterwards?'", "A concrete guardrail that still exists"]]),
  B("ambiguity", "Dealing with ambiguity", "Describe a time you had to deliver with unclear requirements.",
    "**Strong:** you identified the unknowns, talked to users/stakeholders, wrote down assumptions, proposed a small first milestone to learn, iterated. **Weak:** waiting for clarity or building the wrong thing confidently.",
    [["'How did you decide what to build first?'", "Risk/learning-driven prioritisation"], ["'What assumption turned out wrong?'", "And how cheaply you found out"]]),
  B("leadership", "Leading without authority", "Tell me about a time you led an effort without being the formal lead.",
    "**Strong:** you noticed a problem nobody owned, built alignment (doc, demo, data), enabled others, shared credit, and the result outlived your involvement. **Weak:** doing everything yourself.",
    [["'How did you get buy-in from a sceptical person?'", "Their incentives, small asks, evidence"], ["'How did you handle someone not delivering?'", "Private, specific, supportive, then escalate transparently"]]),
  B("mentoring", "Helping someone grow", "Tell me about a time you helped a teammate improve.",
    "**Strong:** specific person and gap, how you adapted to them (pairing, reviews, stretch task), their measurable growth, what you learned about teaching. **Weak:** 'I reviewed their code'.",
    [["'How did you give difficult feedback?'", "Specific, timely, about behaviour, with support"]]),
  B("deadline", "Trade-offs under a tight deadline", "Describe a time you had to make a trade-off between quality and speed.",
    "**Strong:** explicit options and risks, what you cut and what you refused to cut (correctness, security), stakeholder agreement, follow-up debt paid. **Weak:** heroics and overtime as the answer.",
    [["'How did you make sure the debt was paid?'", "Tracked, scheduled, owner assigned"]]),
  B("feedback", "Receiving hard feedback", "Tell me about critical feedback you received and what you did with it.",
    "**Strong:** real feedback that stung, you sought specifics, changed a behaviour, and can point to evidence of the change. **Weak:** feedback that is secretly a strength.",
    [["'Did you agree with it at the time?'", "Honest initial reaction, then reflection"]]),
];
