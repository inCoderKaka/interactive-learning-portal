# Career tools in Ascent: plan (req5, revised 2026-12-10, approved 2026-12-11)

Progress: **Phase 0 done** (2026-12-11). **Engine changed 2026-12-12: Typst in the browser + form mode replaces LaTeX** (user decision after `pdf-engines.md`). Read "LaTeX" below as "Typst" for the studio; the LaTeX spike stays as a fallback option. **Phase 1 built** (C1–C6, migrated). **Phase 2 built** (C7–C11 on Typst: studio with form/design/code modes, 4 templates, versions, variants with base updates, ATS check, PDF export; `documents` tables migrated). **Phase 3 built** (C12–C14, C20, C21, R5, R6: targets from JDs, a free 195-term keyword list plus AI keywords, the coverage grid with add-it / practised / learn-it, AI tailoring with the truth guard, AI on a bullet; `keyword_targets` migrated). **Phase 4 built** (C15–C19: LinkedIn/Naukri/GitHub/portfolio checks with paste-ready fixes and AI drafts; Apply kit with best-resume ranking, copy-ready details, saved answers and AI answer drafts; application log that freezes the version sent; prep links; Today countdown; `applications` + `online_profiles` migrated). **Phase 5 built** (C22, C23: `extension/` MV3 extension: fill + highlight, resume attach, saved-answer matching, answer memory, job clipper; Ascent card syncs details/PDFs and collects clips and answers). Not merged or deployed yet.

Status: **approved 2026-12-11** (`inputs/req6.txt`): all §8 recommendations accepted. req6 adds eight small changes (R1–R8) so the profile and portfolio can reuse this work; see §11 and `docs/design/profile-portfolio/plan.md` §2.
Request: `inputs/req5.txt` (second entry, 2026-12-10). It replaces the 2026-12-08 plan that copied every Arya feature; that plan is deleted.

---

## 0. One-screen summary

**The idea.** You will use Arya (or a similar tool) to find jobs and send applications. Ascent does not try to copy it, because Arya's real advantage is its recruiter contact data, which we can't get. Ascent adds the tools that make each application stronger, which work **alongside** any auto-apply tool:

1. **My details:** one place for everything about you. You can import it from your resume, your LinkedIn data, your portfolio site and GitHub.
2. **Keywords:** the words recruiters search for in your target roles and teams. It shows where each word appears and where it is missing: in your resume, LinkedIn and Naukri.
3. **Resumes:** a LaTeX editor with a live PDF preview. You keep **one base resume** and build **variants** from it for each job or team, and every version is saved.
4. **Online profiles:** a LinkedIn check (Naukri and GitHub too) that gives you text ready to paste, so recruiters find you.
5. **Apply:** your details ready to copy into any job form, the right resume for each job, and a small log of where each version went. Later, a Chrome extension fills the forms for you.

**What Arya lacks and Ascent has:** each application links to interview prep for that company, through the existing question banks, the JD-aware mock interviewer and the roadmap. This stays one button and does not become a new feature area.

**How the UI stays light:** one sidebar item, **Career**, with five tabs. Each tab does one job. Extra panels such as keywords, the ATS check and history open in a single side drawer, one at a time. Heavy parts (the LaTeX engine, the PDF viewer) load only when you open Resumes.

**It stays BYOK** (bring your own key: AI calls use your own key from Settings, and Ascent charges nothing). Everything except AI rewriting works with no key at all.

---

## 1. Terms used in this plan

| Term | Plain meaning |
|---|---|
| **LaTeX** | A text language for typesetting documents. You write `\section{Experience}`, and it produces a clean PDF. Most popular engineering resume templates are written in LaTeX. |
| **Compile** | Turning LaTeX text into a PDF. |
| **Base resume** | Your one main resume, holding everything true about you. |
| **Variant** | A copy of the base resume adjusted for one job or team: bullets reordered, some sections cut, keywords added. It remembers which base version it came from. |
| **Version** | A saved snapshot of a resume at one moment, like a save point in a game. You can go back to any version. |
| **Keyword** | A word or phrase a recruiter types into search, or an ATS looks for (for example "Kafka", "distributed systems", "SDE 2"). |
| **ATS** | Applicant tracking system: the software companies use to receive and filter resumes. It reads your PDF as plain text, so a resume that looks good can still read badly to it. |
| **JD** | Job description. |
| **Evidence** | A fact in your details (a project, a role, a GitHub repo) that proves you can back up a keyword. |

---

## 2. Where it lives in the UI

### 2.1 One sidebar item, five tabs

The sidebar gets **Career** (briefcase icon) after Mock. On mobile it appears in the "more" list, not the bottom bar. Route: `/career`, with one sub-route per tab, so each tab loads only its own code.

```
Career
 ├─ My details        what's true about you (source for everything else)
 ├─ Keywords          what recruiters look for → where you're missing it
 ├─ Resumes           LaTeX studio: base + variants + versions
 ├─ Online profiles   LinkedIn · Naukri · GitHub · portfolio: check + paste-ready fixes
 └─ Apply             copy-ready details, saved answers, application log, extension
```

- **First visit:** a short checklist above the tabs, with four steps that can be skipped: *Import your details → Pick target roles → Make your base resume → Check LinkedIn*. It hides itself once all four are done, and later shows only one line ("Base resume updated · 2 variants behind").
- **One drawer rule:** extra panels open in a single right-hand drawer, one at a time (Keywords, ATS check, History, AI suggestions). This keeps the screen to at most two working panes.
- **Small hooks elsewhere, nothing more:** palette commands (*New resume variant*, *Open base resume*, *Check LinkedIn*). On Today, one line only while an interview date is set ("Interview at Razorpay in 5 days → prep").

### 2.2 Tab by tab

**My details** (the source of truth)
- Import cards: *Resume (PDF/Word)*, *LinkedIn data export (ZIP)*, *Portfolio site (URL)*, *GitHub (username)*, *Paste text*. Each import shows what it found, and you tick what to keep. Nothing is saved silently.
- Sections: Basics (name, contact, links), Experience, Projects, Skills, Education, Achievements, and **Apply facts** (notice period, current and expected CTC, work authorisation, relocation, preferred locations). Every item carries a small "from: LinkedIn / GitHub / you" tag.
- **Saved answers:** answers to questions that come up on many forms ("Why are you leaving?", "Years with Java?"), written once and reused by Apply and the extension.

**Keywords**
- **Targets:** the roles and teams you are aiming at ("Backend SDE 2, payments teams", "ML infra"). Each target is built from JDs you paste (or that the extension clips later) plus your company focus list.
- **Keyword bank per target:** keywords ranked by how often they appear in that target's JDs, with synonyms grouped (k8s = Kubernetes) and each tagged *must-have / nice-to-have / team signal*.
- **Coverage grid:** keywords down the side, places across the top (*Base resume · each variant · LinkedIn headline · About · Skills · Experience · Naukri headline · Key skills*). Each cell shows ✓ present, ○ missing but you have evidence (**add it**), or ✗ missing with no evidence (**learn it**; Ascent links the matching lessons where it has them).
- Clicking an ○ cell jumps to the place to fix it: the resume line in the studio, or the LinkedIn section in Online profiles.

**Resumes** (the studio, see §3)

**Online profiles**
- One segmented switch: **LinkedIn** | Naukri | GitHub | Portfolio.
- LinkedIn: a score per section (headline, About, current title, experience bullets, Skills, Featured, custom URL, location, *Open to Work: recruiters only*). Each fix shows **before → after text ready to paste**, within LinkedIn's limits (headline 220 characters, About 2,600, up to 100 skills). It uses your target keywords, and only ones you have evidence for.
- Rechecking: export your data again, or paste the changed section, and the score updates.
- Naukri: resume headline, key skills, profile summary, plus a reminder to refresh your profile now and then (Naukri is commonly said to rank recently updated profiles higher; not verified).
- GitHub: pinned repos, profile README, repo descriptions and topics, all matched to your keywords.

**Apply**
- **Apply kit for a job:** paste the job link or JD, and get the best-matching variant (or *make one*), your details with one-click copy buttons, saved answers, and an AI draft for that job's unusual questions (with your key).
- **Application log** (small on purpose, since Arya has its own tracker): company, role, link, date, **the exact resume version sent** (frozen, so it can't change afterwards), and a status of Applied, Interview, Offer or Closed. **Prep** opens Ascent's company page and the JD-aware mock.
- **Extension** card: install, and what it can do (Phase 5).

---

## 3. The resume studio

### 3.1 Layout

```
┌ Resumes ─────────────────────────────────────────────────────────────────┐
│ [Base ▾]  Base · Razorpay-payments · Google-L4 · + New variant   [⋯]     │
├───────────────────────────────┬──────────────────────────────────────────┤
│ LaTeX editor (CodeMirror)     │ Live PDF preview (recompiles on pause)  │
│ - syntax colours, autocomplete│ - click text in the PDF → jumps to line │
│ - "Insert" menu: section,     │ - page count warning (> 1 page)         │
│   bullet, project, link       │                                          │
│ - select text → AI: rewrite,  │                                          │
│   metrics-first, add keyword  │                                          │
├───────────────────────────────┴──────────────────────────────────────────┤
│ ● Saved v12 · 2 min ago   [Keywords] [ATS check] [History] [Export PDF] │ ← each opens the one drawer
└──────────────────────────────────────────────────────────────────────────┘
```
On mobile: an Edit / Preview toggle instead of two panes.

### 3.2 Base and variants

- **Base resume:** made from a template, pre-filled from My details. Templates: 3–4 ATS-safe, one-column designs, starting with a Jake's-Resume-style template (MIT licence). Each template is checked for licence before shipping.
- **New variant:** pick a target or paste a JD, and the variant starts as a copy of the current base. The Keywords drawer shows what is missing for that target. **AI suggestions** (your key) arrive as a list of changes: *reorder these bullets, cut this role, add "Kafka" to this bullet because your "Order pipeline" project shows it*. You accept or reject each one. Nothing is changed without you seeing it.
- **Truth guard:** a suggestion that adds a keyword with no evidence in My details is marked red and stays off until you add the evidence or accept it on purpose.
- **Base changed? Pull it into the variants.** When you edit the base, each variant shows "2 updates from base". *Bring in* merges them line by line, much as git merges branches. Where the variant changed the same line, you see both versions side by side and pick one.

### 3.3 Versions

- Saves happen automatically, as one version per editing burst rather than every keystroke. You can also **name** a version ("sent to Razorpay").
- **History drawer:** a list of versions. You can view any version, **compare two** (text diff, with changed lines highlighted in the preview) and **restore** one.
- When a version is logged against an application it becomes **frozen** (read-only), so you always know exactly what each company received.

### 3.4 ATS check (drawer)

- **"What an ATS sees":** the plain text pulled out of *your compiled PDF* (using pdf.js, which Ascent already has). This catches the real problems: columns read in the wrong order, ligatures such as "ﬁ" breaking words, and icons turning into junk. Templates turn on the LaTeX settings that make PDF text readable (`\pdfgentounicode=1`).
- Rule checks: standard section headings, one date format, contact details found, length, a number in each bullet, keyword coverage for the chosen target. Shown as a guide, not a promise (nobody can run every company's real ATS).

### 3.5 How LaTeX is compiled (decision needed, §8 Q2)

| Option | How it works | Good | Bad |
|---|---|---|---|
| **A. In your browser (rec.)** | A WebAssembly build of TeX Live ([texlyre-busytex](https://texlyre.github.io/texlyre-busytex), MIT licence, TeX Live 2026, pdfTeX/XeTeX/LuaTeX) runs inside the page | Private (the resume never leaves your device), free, no server, works when offline after the first load | The first load is a large download (size not yet measured). It is alpha software (v0.1.2-alpha). Slower on weak phones. |
| B. Our compile server | A small Tectonic or TeX Live container (on Fly.io, or Vercel with large functions) receives the LaTeX and returns a PDF | Fast and reliable, every package available | Resume text passes through our server (not stored). Small running cost. One more service to look after. |
| C. Public compile API | For example latex-on-http's hosted instance | No work | Beta, the API may change, and your data goes to a third party. **Not recommended.** |

**Recommendation:** A, with B as a fallback if a one-day **spike** (a quick throwaway test) shows the WASM download is too big or too slow. Either way: compile about 800 ms after you stop typing, show the PDF with pdf.js, and turn LaTeX errors into plain words ("Line 42: a `{` was never closed").

SwiftLaTeX is ruled out. It is AGPL-licensed, and its engines are stuck at TeX Live 2020.

---

## 4. Importing you: LinkedIn, portfolio, resume

| Source | How | What we get | Notes |
|---|---|---|---|
| **LinkedIn data export (rec.)** | LinkedIn → Settings → Data privacy → *Get a copy of your data*. Upload the ZIP; it is read in your browser. | Profile (headline, About), Positions, Education, Skills, Projects, Certifications, Connections | Allowed by LinkedIn and complete. The smaller export usually arrives in minutes; the full one can take up to a day (LinkedIn's own estimate; not re-checked). |
| LinkedIn profile PDF | Your profile → *More → Save to PDF*, then upload | Headline, About, experience, education, top skills | Instant, but less detail than the export |
| **Connect LinkedIn (sign-in)** | "Sign In with LinkedIn" (OpenID Connect; Supabase Auth supports it) | **Only** name, email and photo | LinkedIn's API no longer gives ordinary apps your positions or skills (the full-profile permission is closed), and **no app can edit your LinkedIn profile**. That is why fixes are paste-ready text. See §8 Q4. |
| Resume | PDF or Word upload (reuses the importer's pdf.js and mammoth readers), or paste | Everything on it | AI (your key) sorts it into sections. Without a key, simple heading rules do a rough split. |
| **Portfolio site** | Paste the URL; a small Ascent route fetches the page (with protection against fetching internal addresses) | About, projects, links | Sites built entirely in JavaScript may return little; then paste the text instead. |
| **GitHub** | Username; your browser calls GitHub's public API (no key needed, 60 requests an hour) | Repos, languages, stars, topics, README summaries | Pick which repos count as projects |
| Ascent itself | Your progress | Topics mastered, problems solved | Optional "evidence", for example for the keyword "dynamic programming" |

Reading your own LinkedIn page with an extension is **not** in the plan. LinkedIn's terms forbid automated reading, and the export already gives the same data legitimately.

---

## 5. Autofill while applying

- **Phase 4, no extension:** the **Apply kit** in the Apply tab. All your details and saved answers have copy buttons, and the right resume PDF downloads in one click. It works on every site today.
- **Phase 5: the Ascent Chrome extension.** It fills job forms from My details and saved answers, attaches the variant you pick (or the suggested one), drafts answers to new questions with your key, and saves your new answers back. It **stops before Submit** and never ticks consent boxes. Common form systems first: Greenhouse, Lever, Ashby, Workday, LinkedIn Easy Apply, then Naukri and Instahyre if their forms allow it. It also has a **clipper** button that saves the JD you are looking at into a Keywords target, or straight into a new variant.
- **Overlap with Arya:** Arya's paid plans include an autofill extension. Ours differs because it uses *your tailored variant and your keywords*, keeps the answer memory on your device, and is free. See §8 Q5 on whether to build it at all.

---

## 6. Feature list with ratings

**Pri**: H = core, L = can wait. **Impact**: H = big effect on getting shortlisted. **Build**: Quick = days and reuses what exists; Rich = a week or more, or needs outside review.

| # | Feature | Tab | Pri | Impact | Build |
|---|---|---|---|---|---|
| C1 | Career area: sidebar item, 5 tab routes, checklist, single drawer | — | H | H | Quick |
| C2 | My details record and editor, with source tags | My details | H | H | Quick |
| C3 | Import: resume PDF/Word/paste | My details | H | H | Quick |
| C4 | Import: LinkedIn data-export ZIP and profile PDF | My details | H | H | Quick |
| C5 | Import: portfolio URL and GitHub | My details | H | H | Quick |
| C6 | Saved answers and apply facts | My details | H | H | Quick |
| C7 | LaTeX studio: editor, live preview, error help, Export PDF | Resumes | H | H | Rich |
| C8 | Templates (3–4, ATS-safe) pre-filled from My details | Resumes | H | H | Quick |
| C9 | Versions: autosave, named versions, history, compare, restore, freeze | Resumes | H | H | Quick |
| C10 | Variants from the base, plus "bring in base updates" merge | Resumes | H | H | Rich |
| C11 | ATS check: "what an ATS sees", plus rules | Resumes | H | H | Quick |
| C12 | Targets and keyword bank from JDs (free word list plus your AI) | Keywords | H | H | Quick |
| C13 | Coverage grid across resume, variants, LinkedIn and Naukri, linked to fixes | Keywords | H | H | Quick |
| C14 | AI tailoring as accept/reject changes, with truth guard | Resumes | H | H | Rich |
| C15 | LinkedIn check with paste-ready fixes | Online profiles | H | H | Quick |
| C16 | Naukri, GitHub and portfolio checks | Online profiles | L | H | Quick |
| C17 | Apply kit: copy buttons, best variant, question drafts | Apply | H | H | Quick |
| C18 | Application log, with frozen version and status | Apply | H | H | Quick |
| C19 | Prep bridge: company bank, JD-aware mock, roadmap sprint to the interview date | Apply | H | H | Quick |
| C20 | Missing keyword without evidence → Ascent lessons ("learn it") | Keywords | L | H | Quick |
| C21 | AI on a selection in the editor (rewrite, metrics-first, shorten) | Resumes | L | H | Quick |
| C22 | Chrome extension: autofill, attach variant, answer memory | Apply | H | H | Rich |
| C23 | Extension clipper: JD → target or variant | Apply | L | H | Quick (after C22) |
| C24 | Connect LinkedIn sign-in (name, email, photo only) | My details | L | L | Quick |
| C25 | Form mode: edit bullets without touching LaTeX | Resumes | L | H | Rich |

Left out on purpose (Arya already does these, or they need data we don't have): job feed, recruiter contacts, sending emails from Gmail, reply tracking, market reports. (Follow-ups were added by req8, §15.)

---

## 7. Delivery in phases (each phase is a PR, deployed one at a time)

| Phase | Contents | What you can do afterwards |
|---|---|---|
| **0. Spike (1 day)** | Test the LaTeX engine in the browser: download size, compile time, Jake's template, with server fallback B ready | Decide A or B with numbers |
| **1. Foundation** | C1–C6 | Your details imported from resume, LinkedIn export, portfolio and GitHub |
| **2. Resume studio** | C7–C11, C21 | Edit a LaTeX base and variants with live preview, versions, ATS view, PDF |
| **3. Keywords and tailoring** | C12–C14, C20 | Targets per role or team, the coverage grid, AI tailoring with accept/reject |
| **4. Visibility and apply** | C15–C19 | A LinkedIn and Naukri check with paste-ready fixes, the Apply kit, the log, prep links |
| **5. Extension** | C22, C23 | Forms filled automatically with the right variant |
| Later | C24, C25 | Only if wanted |

**Data (Supabase, row-level security, so each user sees only their own rows; local-first like notes, so guest mode works):** `career_profile` (one JSON record: details, apply facts, saved answers) · `resumes` (base or variant, parent, base version it came from, target) · `resume_versions` (LaTeX text, label, frozen) · `keyword_targets` (JDs, keyword bank) · `applications` (job, status, frozen version id). PDFs are made on demand; frozen versions' PDFs go in a private storage bucket.

**Server pieces (none hold keys):** a page-fetch route for portfolio URLs and job links (blocks internal addresses), and the compile server only if option B wins.

---

## 8. Questions for you (with my recommendations)

1. **Name of the area.** Rec: **Career**, because it is about tools, not a job feed. Or "Jobs"?
2. **LaTeX compile engine.** Rec: in the browser (option A) after the 1-day spike, with our own server (B) as the fallback. OK to run the spike first?
3. **LaTeX only, or a form mode too?** LaTeX is the source of truth either way. Rec: LaTeX plus an *Insert* menu and AI on selected text now; the form mode (C25) later, for users who don't know LaTeX.
4. **LinkedIn "integration".** LinkedIn's API can't read your experience and skills and can't write to your profile, for any app like ours. Rec: the data-export ZIP plus profile PDF as the main path, and the fixes as paste-ready text. Skip "Connect LinkedIn" sign-in (C24) for now, since it only gives name, email and photo. Agree?
5. **Our own Chrome extension, given Arya's?** Rec: yes, but in Phase 5. The Apply kit covers you until then. If you find Arya's autofill good enough, we could drop C22 and keep only the clipper.
6. **Which job sites matter most for autofill and the profile checks?** Rec: LinkedIn, Naukri, Greenhouse, Lever, Ashby, Workday, Instahyre. Anything to add or drop (Wellfound, Cutshort, Hirist)?
7. **Application log.** Arya has its own tracker. Rec: keep ours minimal, because it is what links "which resume version went where" to interview prep. OK?
8. **Who is it for?** Rec: tech roles (SWE, data, ML, SRE), India first. The keyword lists and templates are tuned for that.
9. **Phase order.** Rec: as in §7. Do you want the studio (Phase 2) before importing (Phase 1), so you can start editing your resume sooner?

---

## 9. Limitations

1. **No LinkedIn API for your profile.** Reading comes from the export ZIP or PDF, and writing back means you paste. LinkedIn's API serves only basic identity to ordinary apps.
2. **Keyword advice is best practice, not a guarantee.** LinkedIn's and Naukri's search ranking is secret. We follow what is known (keywords in the headline, title, skills and experience; a complete profile) and say so.
3. **The LaTeX engine is new software.** The browser engine is alpha and the first download is heavy. Some rare packages may fail; the fallback server covers that.
4. **LaTeX is hard for beginners.** Error messages are rewritten in plain words, templates use simple commands, and the form mode is planned for later.
5. **Portfolio sites built in JavaScript** may return little text; paste is the fallback.
6. **The extension needs upkeep.** It needs Chrome Web Store review, and job sites change their forms (Workday and LinkedIn most often).
7. **The ATS score is a guide.** It reflects our rules plus the text-extraction view, not any company's real ATS.
8. **AI costs are yours** (BYOK). The plan shows a rough cost before big tailoring runs.
9. **Personal data.** Resumes and details are personal data under India's DPDP Act 2023. We need export, delete and a privacy page update.

---

## 10. Sources (checked 2026-12-10)

- LaTeX in the browser: [texlyre-busytex demo](https://texlyre.github.io/texlyre-busytex), [TeXlyre blog](https://texlyre.github.io/blog), [npm stats: texlyre-busytex](https://www.pkgstats.com/pkg:texlyre-busytex), [SwiftLaTeX](https://github.com/tex-other/SwiftLaTeX).
- Compile servers: [latex-on-http](https://github-redirect.dependabot.com/YtoTech/latex-on-http), [Tectonic](https://tectonic-typesetting.github.io/en-US), [texd](https://beta.pkg.go.dev/github.com/digineo/texd).
- LinkedIn API: [Profile API](https://learn.microsoft.com/en-gb/linkedin/shared/integrations/people/profile-api?view=li-lms-2024-06), [Sign In with LinkedIn using OpenID Connect](https://learn.microsoft.com/en-us/linkedin/consumer/integrations/self-serve/sign-in-with-linkedin-v2), [Migration FAQ](https://learn.microsoft.com/en-us/linkedin/consumer/integrations/self-serve/migration-faq).
- From the 2026-12-08 research (still valid): Arya's feature set, LinkedIn User Agreement §8.2 (no scraping).
- Not verified: the WASM engine's download size, LinkedIn export arrival times, Naukri's ranking signals, and the TeX Live binary licences inside BusyTeX.

---

## 11. Changes from req6 (2026-12-11)

req6 adds a user profile and a portfolio builder, both design-only for now (`docs/design/profile-portfolio/plan.md`). They change this plan in eight small ways. The full table, with reasons, is in that plan's §2:

- **R1** My details is stored as one row per fact with source and status (`profile_facts`), not one JSON record (`career_profile`). This affects Phase 1.
- **R2** Facts carry a stable identity key, so re-imports don't duplicate entries ("Jun 2019" = "06/2019"). Phase 1.
- **R3** One versioned-document engine (`documents` + `document_versions`, `kind` = resume | portfolio) replaces `resumes` + `resume_versions`. Phase 2.
- **R4** One `share_links` table for any document. Phase 2 or 4.
- **R5** A keyword backed only by learning ("graphs: Gold") is marked "practised, not used at work" in the coverage grid and truth guard. Phase 3.
- **R6** "Learn it" (C20) picks lessons from your weak areas. Phase 3.
- **R7** A sixth Career tab, "Portfolio", is reserved (shown once the portfolio is built); the application log gets an optional "portfolio link sent" field.
- **R8** The portfolio check (C16) reads an Ascent portfolio directly and fetches a URL only for portfolios hosted elsewhere. Phase 4.

The data list in §7 should be read with R1, R3 and R4 applied.


---

## 12. Things with more than one option: user settings (2026-12-11)

Requested in session 15: list every Career choice that has more than one sensible option, and make it a setting.

**How settings work**
- **Where they're stored:** one new preference key, `career`, a row in the existing `user_prefs` table registered in `lib/prefs/registry.ts`. It syncs across devices like every other setting, and no migration is needed.
- **Three layers:** built-in default → your setting → a per-document override where marked "per resume". For example, one resume can use the server engine or Letter page size while the rest follow your setting.
- **AI model choices:** the AI steps are added to the existing AI task list (`lib/interview/tasks.ts`), so each one can use its own provider and model, and the Budget / Recommended / Max / Private presets cover them too. New tasks: `career.extract`, `career.keywords`, `career.tailor`, `career.selection`, `career.profiles`, `career.answer`.
- **Keeping it light:** settings sit behind one ⚙ in the Career header, which opens the drawer with one group per tab. The few that matter day to day also appear inline where they are used (marked **inline**). Rows marked *later* ship with the phase that needs them, not before.

### 12.1 Whole Career area

| Setting | Options | Default | v1? |
|---|---|---|---|
| Region preset (fills several defaults below at once) | India · US · UK/EU · Global | India | yes |
| Visible tabs (hide the ones you don't use) | any of the 5 (6 with Portfolio) | all | yes |
| First-visit checklist | show · hide | show until done | yes |
| Where career data lives | synced to your account · this device only | synced | yes |

### 12.2 My details and import

| Setting | Options | Default | v1? |
|---|---|---|---|
| Import sources shown | resume · LinkedIn ZIP · LinkedIn PDF · portfolio URL · GitHub · paste | all | yes |
| Import review | review every item · review only conflicts and new items · accept all (undo available) | review every item | yes, **inline** |
| When an import conflicts with what you have (e.g. two end dates) | ask me · keep newest · keep existing | ask me | yes |
| Duplicate matching | exact · normal (case, punctuation and date formats ignored) · loose (also near-identical wording) | normal | yes |
| Sorting a resume into sections with no AI key | simple heading rules · wait until a key is added | heading rules | yes |
| GitHub repos to pull in | pinned only · all public · stars ≥ N; include forks yes/no | pinned + own repos with stars ≥ 1, no forks | yes |
| Date display | Jun 2019 · 06/2019 · 2019-06 | Jun 2019 | yes |
| Salary units | LPA · ₹ per year · $ per year · custom | from region (LPA) | yes |
| Apply facts fields shown | notice period · current CTC · expected CTC · work authorisation · relocation · locations · custom fields | all for India | yes |
| Source tags on each item | show · hide | show | yes |

### 12.3 Keywords

| Setting | Options | Default | v1? |
|---|---|---|---|
| How keywords are found | free word list · AI (your key) · both | both if a key is set, else word list | yes, **inline** |
| Synonym grouping (k8s = Kubernetes) | on · off; plus your own synonym pairs | on | yes |
| "Must-have" threshold | keyword in ≥ 40 / 50 / 60 / 70 % of a target's JDs | 50 % | yes |
| Keywords shown per target | 20 · 40 · all | 40 | yes |
| Places tracked in the coverage grid | base · variants · LinkedIn headline / About / Skills / Experience · Naukri headline / key skills · GitHub · portfolio | all except GitHub | yes, **inline** (column picker) |
| What counts as evidence (truth guard and ✓ cells) | work and projects only · + education and certificates · + Ascent learning ("practised", R5) | + Ascent learning, marked "practised" | yes |
| Keyword list preset | tech roles India · tech roles US · custom | from region | later |

### 12.4 Resumes (LaTeX studio)

| Setting | Options | Default | v1? |
|---|---|---|---|
| Compile engine | in the browser · Ascent server · auto (browser, falling back to server) | auto, **per resume** | yes |
| When to compile | after a pause of 0.5 / 0.8 / 1.5 s · on save · only when I press Compile | 0.8 s pause | yes, **inline** |
| Editor layout | side by side · stacked · one at a time (Edit / Preview toggle); split ratio | side by side (one at a time on mobile) | yes, **inline** |
| Editor | font size · light/dark/follow app · line wrap · autocomplete on/off · keymap (default · Vim · Emacs) | 14 px, follow app, wrap on, autocomplete on, default keymap | yes |
| Page size | A4 · Letter | from region (A4), **per resume** | yes |
| Page-count warning | over 1 page · over 2 pages · off | over 1 page, **per resume** | yes |
| Default template for new resumes | the 3–4 shipped templates | Jake's-style | yes |
| How often a version is saved | each editing burst (after 2 / 5 / 10 min idle) · only when I press Save | burst, 5 min | yes |
| Keeping old unnamed versions | keep all · keep last 50 · keep last 20 (named and frozen are always kept) | keep all | later |
| Freeze when logged in an application | automatically · ask me | automatically | yes |
| "Bring in base updates" | ask per change · auto-apply changes that don't clash, ask only on clashes | ask per change | yes |
| PDF file name | pattern from {name} {company} {role} {date} {variant} | `{name}_Resume_{company}.pdf` | yes |
| PDF metadata (title, author, keywords) | fill from details · leave empty | fill from details | yes |
| LaTeX error messages | plain words · plain words + raw log · raw log | plain words + "show raw log" link | yes |
| ATS checks | each rule on/off (headings, date format, contact found, length, number per bullet, keyword coverage) | all on | yes |

### 12.5 AI tailoring and writing help

| Setting | Options | Default | v1? |
|---|---|---|---|
| Tailoring strength | light (reorder, add keywords) · medium (+ rewrite bullets) · heavy (+ cut or restructure sections) | medium, **inline** per run | yes |
| Truth guard | strict (no unproven keyword can be added) · warn (marked red, off until you accept it) · off | warn | yes |
| Writing style | metrics-first on/off · bullet length (short / medium) · tense for current role (present / past) · first person (never / allowed) | metrics-first, medium, present, never | yes |
| Selection AI actions | rewrite · metrics-first · shorten · add keyword · your own actions with your own prompt (like Explain/Doubt prompts) | the four built-in | later (own actions) |
| Cost check before big runs | always show estimate · only above $X · never | above $0.05 | yes |
| Models per AI step | from the AI task list (above) | the active preset | yes (via AI settings) |

### 12.6 Online profiles

| Setting | Options | Default | v1? |
|---|---|---|---|
| Platforms checked | LinkedIn · Naukri · GitHub · portfolio (· Instahyre · Wellfound later) | LinkedIn, Naukri, GitHub, portfolio | yes |
| Tone of suggested text | formal · friendly-professional · concise | friendly-professional | yes |
| Voice | first person · third person | first person | yes |
| Headline formula | role \| specialty \| proof · role at company · custom template | role \| specialty \| proof | yes |
| Refresh reminders (Naukri and LinkedIn) | off · weekly · every 2 weeks · monthly | every 2 weeks (Naukri), off (LinkedIn) | later |

### 12.7 Apply and the application log

| Setting | Options | Default | v1? |
|---|---|---|---|
| Best variant for a job | best keyword match · last one sent to that company · always ask | best keyword match | yes |
| Copy format in the Apply kit | value only · "Label: value" | value only | yes |
| Application statuses | Applied · Interview · Offer · Closed, plus your own stages (rename, add, reorder) | the four | yes |
| Log columns shown | company · role · link · date · version · portfolio link · status · notes | all but notes | yes |
| Prep when an interview is logged | add a roadmap sprint to the interview date automatically · ask · off | ask | yes |
| Interview countdown on Today | on (from N days before) · off | on, 7 days | yes |

### 12.8 Chrome extension (Phase 5)

| Setting | Options | Default | v1? |
|---|---|---|---|
| Autofill mode | fill everything · fill and highlight for review · suggest only | fill and highlight | Phase 5 |
| Sites enabled | each supported site on/off | all supported | Phase 5 |
| Saving new answers you type in forms | automatically · ask · never | ask | Phase 5 |
| AI drafts for unusual questions | on · off | on if a key is set | Phase 5 |
| Clipper saves a JD to | a keyword target · a new variant · ask | ask | Phase 5 |
| Answer memory stored | this device only · synced | this device only | Phase 5 |

### 12.9 Fixed on purpose (not settings)

These protect you or other people, so no setting changes them:
- The extension **never presses Submit** and **never ticks consent boxes**.
- **No reading LinkedIn pages** with the extension or any scraper. LinkedIn's terms forbid it.
- **AI never saves anything without your accept**: every AI change arrives as a proposal.
- **Frozen versions can't be edited.** To change one, you copy it into a new version.
- **Fetching a URL never reaches internal network addresses** (protection against server-side request forgery).

## 13. req7: keywords per job, uploaded resumes (2026-12-13)

Request: `inputs/req7.txt`. Built on `feat/apply-jobs`.

- **No Keywords tab.** Keywords belong to jobs in **Apply**. A job (an `applications` row; `appliedOn` unset = not applied yet) gets keywords only when it has its description. `lib/career/keywords/job.ts` reads one description: words under "requirements" / "must have" headings, or said twice, are must-haves; words under "nice to have" / "preferred", or on a line saying "is a plus", are nice-to-haves; domain words are team signals; with no headings at all, every word is a must-have. The AI list and the user's edits (add, remove, reweight) sit on top, per job (`job.kw`). `/career/keywords` redirects to Apply. Old keyword targets are moved into jobs on first load (`lib/career/apply/migrate.ts`, one job per pasted description, ids derived from the description id so two devices agree).
- **Apply** is a list of jobs (filters: not applied yet, applied, target roles, closed) and a page per job: its keyword grid (columns = every resume and portfolio, the ones made for this job first), the best-matching resume, "make a variant for this job", "I've applied: log it" (freezes the version sent, as before), details to copy and saved answers.
- **Target roles** = jobs with an interview lined up (an interview date today or later, or the Interview stage; not after Offer or Closed). They're starred, listed first, combined into one keyword list in Online profiles ("Your target roles"), and shown as Target roles in Profile → Career.
- **Guide only** (the user's choice): resumes and portfolios point at a job (`doc.jobId`). The resume studio has a keyword bar and the portfolio editor a Keywords drawer, both showing that job's keywords as in / missing but your details back it / no proof yet. Nothing is bolded or changed in the PDF or the portfolio. The Tailor panel tailors to the doc's job.
- **Uploaded resumes**: a resume can be a PDF or .docx file (`doc.upload`). The file is kept in IndexedDB and in the private `career-files` bucket (migration `20261214000000`), never overwritten: each new upload is a new version, so frozen versions keep their file. Its text is read once and used for keyword matching and ranking. PDFs are previewed and ATS-checked; Word files show the text. "Make an editable copy" reads it into the editor as a new resume. The extension sends uploaded files as they are.
- **Base or variant for any resume**, and several bases allowed (e.g. Backend and ML). A variant can name its base; "updates from the base" works when both are built in the editor. Deleting a base keeps its variants, without a base.

## 14. Your own design, editable (2026-12-13)

Request: make an uploaded PDF base resume editable in Ascent, with variants, without losing its design. Research: `reports/Editing uploaded resume PDFs.md` (local, not in git). Built on `feat/pdf-design`, stacked on req7.

- **Edit in Ascent** on an uploaded resume reads it once and offers three looks side by side with the PDF, each with a 0–100 likeness score (page 1 rendered by pdf.js on both sides, compared at low resolution):
  - **Pinned to your PDF**: the PDF with every BT…ET text block removed (`lib/career/resume/strip.ts`, @cantoo/pdf-lib, MIT; text inside form XObjects too; checked with pdf.js that no text is left) becomes the page background via Typst's `image("bg.pdf")` (typst.ts 0.7 bundles Typst 0.14). Every run of text is set back at its measured baseline (`PINNED_SOURCE`, text edges at the baseline so `dy` is the baseline and `leading` the pitch). Unchanged pieces print exactly as in the PDF; edited ones take their place; the editor preview outlines text that no longer fits in red, and a notice lists edits that may not fit and new content that has no place, with one click to flow.
  - **Your design, flowing**: a design measured from the PDF (`designFrom`): fonts, sizes, colours, sidebar, columns, heading case and rule, header and contact placement, dates column, company on the title line, and every vertical gap as a baseline-to-baseline distance taken from where the content sits. `FLOW_SOURCE` renders it; text moves freely. Text size and spacing nudges; an optional "Let my AI double-check the layout" call on the user's key corrects structure only (never numbers).
  - **Nearest Ascent template**: always works; the only way for Word files and scanned PDFs.
- Words come from the file's text (the AI with the user's key, else heading rules); scanned PDFs are read with the key's vision model. Sections keep the PDF's order. Each piece of content is linked to the PDF by matching its letters and digits (`pinFrom`); pieces that can't be linked, or that the reading lumped together across lines that aren't one paragraph, stay exactly as printed.
- Fonts (`lib/career/resume/fonts.ts`): the user's own TTF/OTF file, else the same family from Fontsource (TTF over jsDelivr, CORS), else a metric clone (Carlito for Calibri, Caladea for Cambria, Arimo/Tinos/Cousine for Arial/Times/Courier, Gelasio for Georgia), else a look-alike, else a font Ascent ships. LaTeX fonts map to New Computer Modern.
- Choosing a look converts the uploaded resume in place (same id, role, job and variants; the file stays as `doc.origin` and in the version history) or, if ticked, makes a separate editable resume. Both designs are kept, so the Design tab can switch between pinned, flow and templates later.
- Variants: "Make a variant for this job" now works from a converted base. `baseChanges` treats the whole look (template, code, style, render, design, pinned layout, fonts) as one "Design" change, so a design edit on the base reaches its variants.
- Storage: the background and uploaded fonts are files in `career-files` (migration `20261214010000` allows font types). Pinned output was checked: every piece of text appears once in the exported PDF.

## 15. Consistency features (req8)

Request: `inputs/req8.txt` (the user's words), plan `docs/req8.plan.md` (features 0–9 from Claude Duet; kept out of git because it quotes the user's mail), plus the user's
2026-12-17 additions: a curated list of where to find India software roles (feature 10), a **Find jobs** tab, and the
Apply tab renamed **Applications** (it tracks jobs you've applied to; `/career/apply` redirects to `/career/applications`).
Weekly target 10. Default locations: Bengaluru, Hyderabad, Remote India, Pune, NCR, Chennai. Inbox sync (feature 8) is
deferred by the user's choice.

### 15.1 Batch A: states, pace, one-tap logging, next steps

- **Application states** (feature 0). `CareerConfig.states` replaces the four fixed stages; old prefs are read into it
  with their labels and colours (`migrateStages`), old row ids map applied → Applied, interview → Interviewing,
  offer → Offer, closed → Rejected. Defaults: Saved ("Not applied yet"), Applied, Screen, Assessment, Interviewing,
  Offer, Accepted, Rejected, Withdrawn, No reply. Each state has a group (saved, open, active, won, closed) that drives
  filters, colours and dashboards, up to two likeliest moves (buttons) and optional steps. Every move is an event on the
  job (`Application.events`: when, from, to, by you / rule / inbox / extension / import, rule id, evidence); the current
  state is the latest event; `stage` stays as a cache so older code and rows keep working. Rows from before req8 get a
  history on read (backfill, "From before"). Engine: `lib/career/apply/states.ts` (pure, tested).
- **Time rules** (`CareerConfig.rules`): interview date set → Interviewing + prep (do it); interview passed → thank-you
  and debrief steps; quiet after applying/screen/assessment → follow-up (10 days); still quiet → suggest No reply
  (21 days); offer deadline in 2 days → decide. Rules run when Career opens and hourly while it's open. A rule fires once
  per trigger (`event.key`), only moves forward, never out of a closed state, and never undoes a later move of yours;
  suggestions you dismiss are remembered per job. Inbox and extension moves go through `applyExternal` (same mail never
  applied twice).
- **UI**: each row shows a state pill (menu of every state), the two likely moves, the next-step chip, the interview
  date. Every move shows a 10-second Undo. **Board** view beside the list (drag between state columns; closed columns
  folded). The job page has a **History** timeline (re-date or remove a move). Settings → Career → Applications: weekly
  target, states editor (rename, recolour, reorder, group, archive with "move its jobs to…", likely moves, steps) and
  time rules (on/off, do it or suggest, days).
- **Weekly target, pace, streak** (feature 1): one line above the list, "4 of 10 this week · 6 to go, 3 days left ·
  3-week streak · 2 in interviews", target editable in place (`lib/career/apply/pace.ts`, weeks Monday–Sunday in India
  time). Applying earns XP (30) through the normal activity log. Today's Career line: interview soon > steps due >
  behind pace, never more than one line.
- **One-tap logging** (feature 2): "Paste a job link" at the top of Applications reads the page through
  `/api/career/fetch` and `lib/career/apply/posting.ts` (schema.org JobPosting, then title tags, then address shapes for
  Greenhouse, Lever, Ashby, Workday, LinkedIn, big-company careers sites; fixtures from real pages), picks the best
  resume by keywords, freezes the version sent, and logs it ("I've applied") or saves it. Duplicates (same cleaned link,
  or same company and role within 30 days) are offered instead of a copy. Extension 0.2.0: **Mark as applied**, and after
  a fill an in-page "Log this application in Ascent?" when a thank-you screen appears; Ascent then offers to log them.
- **Next steps** (feature 4, `lib/career/apply/next.ts`): one step per open job, yours or the earliest suggested;
  Done / Snooze 3 days / Skip; a **Due now** strip; follow-up and thank-you notes to copy (template without a key,
  `career.followup` with one; Ascent never sends anything); calendar (.ics) files for interviews and steps.

### 15.2 Batch B: Find jobs (features 3, 9, 10)

A new Career tab, **Find jobs**, before Applications (the user's choice, 2026-12-17), with three views:

- **Up next** (feature 3): today's picks (3 a day, stable all day: a pick leaves only when you act on it) and the queue,
  ranked by 0.5 × keyword fit of your best resume + 0.2 × freshness + 0.2 × how high the company sits in the ones you
  follow + 0.1 × a contact there (`lib/career/find/picks.ts`). Items are new postings from followed companies (leads,
  table `job_leads`, migration `20261217000000`) and your saved jobs ("Not applied yet"). Actions: Posting, Open kit
  (saves it as a job and opens its page), I applied (logs it with the best resume, frozen), Skip with a reason, Snooze 3
  days. Paste a link to add one.
- **Searches** (feature 10): your roles (suggested from years of experience until you add your own), places (default
  Bengaluru, Hyderabad, Remote India, Pune, Gurugram, Noida, Delhi, Chennai), experience, freshness (24 hours, week,
  month) and Easy Apply → a grid of links for LinkedIn, Naukri, Google Jobs, Indeed, Wellfound and foundit per place,
  plus Instahyre, Cutshort, Hirist and YC jobs (`lib/career/find/search.ts`; URL shapes checked 2026-12-17). Ascent never
  reads these sites.
- **Companies** (features 9, 10): 96 companies hiring software engineers in India (`content/career/sources.ts`), by
  kind (big tech, Indian product, global SaaS and infra, banks and fintech, trading, AI labs), each with its careers
  page (filtered to India where the site allows), a LinkedIn search for it, and its question bank when Ascent has one.
  **Follow** a company; those marked *live feed* (about 50, whose public Greenhouse, Lever or Ashby boards were checked
  to list India software roles) send new postings to Up next. `GET /api/career/feed` reads only those three fixed hosts,
  keeps India postings ("Indiana" is not India), and is cached at the edge for 6 hours; the browser checks a followed
  company at most every 12 hours when Find jobs opens, keeps software titles at your level (no interns, staff,
  principal, managers, sales or support), your places, the last 45 days, at most 15 per company per run.
- The Today line's "behind pace" nudge now points to Find jobs.

### 15.3 Batch C: Insights and interview debriefs (features 5, 6)

- **Insights** (Applications → List · Board · **Insights**; `lib/career/apply/insights.ts`, all from each job's
  history, no network calls): a weekly **review** card on top (the week just gone on its first two days, else this week
  so far: applied against the target, moves, up to three rule-based suggestions from samples of 5 or more, steps due
  next week, an optional three-sentence AI summary from the numbers only, `career.review`), a range picker (this week,
  4 weeks, 3 months, all) and six cards: **Pace** (12 weeks against the target line, a weeks-by-days grid, best
  weekday), **Funnel** (jobs applied in the range that reached each state, the share moving on, the range before in
  grey), **What gets responses** (reached a screen, assessment, interviews or offer within 30 days; by resume version,
  where you found it, referral or cold, company, level, days from posting to applying; fewer than 5 jobs = "not enough
  data yet"), **Speed** (median days per state, days to the first answer, overdue steps, the quietest open jobs),
  **Interviews** (rounds by kind and pass rate, weak topics linking to their lessons), **Pipeline** (open jobs per
  state). Every number opens the job list filtered to the jobs behind it. Download the history as CSV. The Today line
  offers "Your weekly review is ready" on a week's last and first day until it's opened (lowest priority).
- **Debriefs** (`lib/career/apply/rounds.ts`, `Application.rounds`): on the job page, "Interview rounds" → round kind,
  date, questions, topics (suggested from the questions by rules, or searched by name), how it went (1–4), result, went
  well / to improve. Saving writes one profile event per topic (source `interview`, weight 2; 1–2 = a miss), so weak
  areas, the roadmap and "learn it" pick them up. "Practise again" opens the mock with the round's kind, the company and
  (for coding) its topics; the mock has no free-text question mode, so the question itself isn't passed. Earlier rounds
  at the same company show on the job. The "Debrief the round" step opens the form.

### 15.4 Batch D: referrals (feature 7); inbox sync deferred

- **Contacts** (table `contacts`, migration `20261217010000`; `lib/career/referrals.ts`, `lib/career/contactsStore.ts`):
  people who could refer you, added by hand or ticked one by one from your own LinkedIn data export
  (`Connections.csv`, read in the browser; companies you follow or have jobs at come first; nothing is added unticked).
  Only you can read them; deleting a contact deletes it here and in the cloud and clears it from your jobs. No scraping.
- **On each job**, a Referral card: the people you know at that company (names matched loosely: "Google LLC" =
  "google india"), "Ask <name>" → a short ask to copy (template, or `career.outreach` with a key, using the role, link
  and up to three of your facts), "I sent it" (status Asked, with the date), then Referred you / Couldn't refer. An ask
  with no answer for a week adds a "Nudge your contact" step to Due now. The People drawer (Applications toolbar) lists
  everyone by company with their open asks.
- **Up next** shows "<name> can refer you" on postings at their company, and a contact there adds 0.1 to the pick score.
  The plan's `referralFirst` setting became the default behaviour (no setting): the referral card sits above the kit.
- Insights' "Referral or cold" grouping and the weekly suggestion read `referral.status === "referred"`.
- **Inbox sync (feature 8)** is deferred by the user's choice (2026-12-17). `applyExternal` and the `inbox` mover are
  ready for it; it needs a Google Cloud OAuth client with `gmail.readonly`.
