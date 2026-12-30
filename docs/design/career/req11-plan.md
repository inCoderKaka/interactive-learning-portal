# Career section, req11: plan

Status: approved 2026-12-30, being built. The user wants no check-ins before the final result; merges, migrations and deploys are allowed. Request and answers: `inputs/req11.txt`.

## Changed in the second round (this wins over the batches below)
- **Two places in the menu, no tabs.** Discover (judge: new jobs, and saved ones in a "Ready to apply" row at the top) and Applications (manage: only jobs applied to). Menu: Today, Discover, Applications, Resumes, Portfolio, Details, Journey. This replaces "one Jobs page with stage tabs" and its five stages.
- **Applying:** the job's box becomes a letter, folds into an envelope and flies to Applications in the menu, whose count goes up. The person stays where they are; Open and Undo are offered. With reduced motion: a plain fade and the same message.
- **Applications keeps what was sent:** the exact resume and portfolio versions, with an update that adds to the record and never overwrites it.
- **Discover's full list:** list and posting side by side; on a phone the posting is its own page and Back returns to the same row.
- **Job kit:** the posting with its keywords marked on the left, documents on the right, plus Open posting, Download resume, Copy portfolio link and I've applied.
- **Resume review:** edit on the page itself. One small margin icon per problem line; the tint and the rule on the right show only on pointing at or focusing it. Missing facts are soft blanks filled in place. One switch hides all marks. New layout rule: a bullet whose last line holds one or two words. New content rule: the XYZ form (did X, measured by Y, by doing Z).
- **Today:** all three versions built, chosen on /admin like Home; default is one next step, then the week.
- **Applications views:** by whose move (default), by stage, list, board and insights, with a switch.
- **New resume:** ask first how much to decide: make it for me, two quick choices, or pick everything. All three end in the same checker and page limit.
- **Free AI resumes:** through Vercel AI Gateway with the project's OIDC token, so no key is stored. Vercel releases the included $5 a month only once a card is on the account (all three test calls refused on 2026-12-30), so this ships switched off and turns on when the credit works.
- **Testing:** automated tests use a throwaway account, deleted afterwards. AI is tested in the user's signed-in Chrome with the key saved there, $3 at most; the key is never read or copied. Only things made during testing are removed.
- Risk to try first: editing on the page needs each printed line tied back to its item in the Typst output.

## Measured on 2026-12-30
- Jobs content starts about 75% down a 1440x900 screen; on a 390px phone only half the paste box shows.
- Feeds: 45 of 97 companies have a readable board, all 45 read in under 6 s, no failures. Roles kept: 72 (45 days), 127 (90 days), 170 (180 days), with today's mid-level title filter.
- 50 of those 72 have no description (Greenhouse, read without `content=true`), so no resume match is shown.
- `buildFromFacts` copies every active fact: made-up details with 5 jobs and 14 projects gave 7 pages.

## Batch 1: Jobs
- One page, one row of tabs: Find, Saved, Applied, Interviews, Closed. List, board and insights become views of the tracked tabs. Searches and Companies become filters or panels in Find.
- Today's top 3 jobs on the tall opening (swipe on a phone).
- Follow every company by default: store the ones switched off, not the ones followed. Companies already starred stay as favourites and rank higher. The 52 without a board keep their careers link and are labelled as such.
- Better picks: read Greenhouse descriptions, 90-day window with newest first, merge one role posted in several cities, all levels, support and sales roles out.
- One line offers "add your resume to see your match". Paste a link and add by hand move into one Add button.
- Menu order: Today, Jobs, Resumes, Portfolio, Details, Journey.
- Extension: a download button (zip built from `extension/`) with install steps; once connected, only its settings show, in Career settings.

## Batch 2: resumes that pass
- One checker = ATS rules + the scorecard's rules in our own words (source: Payal Jindal's Resume Scorecard; the PDF stays out of git). Its own points can't add up to 100, so the score starts at 100 and red flags subtract. It runs on built, AI-made and uploaded resumes.
- Builder: choose the strongest and most relevant facts, build the PDF, measure, trim, check again, until it passes. One page; two allowed from 10 years of experience.
- Never invents: what only the person can supply (a number, a phone, employment type) is listed as a short to-do. Employment type is a new field in Details.
- "Fix this resume" does the same for existing long resumes, as a new version.

## Batch 3: the job workspace
- Paths: `/career/jobs/<id>` (kit), then `/resume`, `/portfolio`, `/details`, `/answers`. Moving between the inner ones replaces the history entry, so Back always lands on the kit; opening an inner one from elsewhere puts the kit behind it. Old `?job=` links redirect.
- Kit order: best resume, base resume, best portfolio, base portfolio, my details; a base that is also the best is shown once. Keyword match shows only for those. The apply action comes first, the full keyword table is folded.
- Create resume for this job with AI: 3 a month per signed-in person on Ascent's key, $5 a month for the site, then own key. Needs a server route, a usage table with an atomic count, a new ADR (extends 0004) and a privacy note, because details then pass through Ascent's server.

## Batch 4: coming back
- New since your last visit, with a summary after a long gap and old roles cleared.
- Weekly plan by day in place of the fixed 10.
- "Did you apply?" after coming back from a posting, then the follow-up date.

## Built (2026-12-30)
Where this list and the batches above differ, this list is what was built; it follows the later decisions.
- **Two places, no tabs.** Discover is for judging (`/career/discover`, `/career/discover/all`, `/career/discover/elsewhere`); Applications is for following up (`/career/applications`). A saved job stays in Discover, in Ready to apply, until it is applied to.
- **Applying** turns the job's box into a letter that folds into an envelope and flies to Applications in the menu. The exact resume version and portfolio sent are kept; sending something new adds to the record.
- **A page for each step of a job**: `/career/jobs/<id>`, `/new-resume`, `/resume/<doc>`. Making a resume replaces its history entry, so Back is always the job.
- **Applications has five views**: whose move (first), stage, list, board, insights. The last one chosen is kept.
- **Today has three versions**: one step (first), the week, everything since. An admin picks one for everybody on `/admin`.
- **Free AI resumes**: ADR 0008.
- **The extension** is a download with steps (`scripts/pack-extension.mjs`).
