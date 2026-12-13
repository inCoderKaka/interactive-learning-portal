# Settings review: what becomes a user setting (approved 2026-12-12)

**Built (2026-12-12, branch `feat/settings-career-profile`):** Settings → Career card (rows 1–7, 13), Profile → Privacy (rows 8–12), tailoring strength as a per-run switch in the Tailor panel. Code: `lib/career/config.ts` (`CareerPrefs`, `resolveCareer`), `lib/profile/config.ts` (`ProfilePrefs`), `components/career/CareerSettings.tsx`, `components/profile/PrivacySettings.tsx`.

**Decision (2026-12-12):** section A approved as written, plus **#13 ATS rules** (moved from "Keep fixed"). Sections B, C and D approved as written.

Every option in the Career plan (§12) and in the profile/portfolio plan, with a recommendation. The aim is a light Settings page: a setting only where people genuinely differ (region, taste, trust, privacy), and good fixed defaults everywhere else. Each option already reads one defaults file (`lib/career/config.ts`), so approving a row is a small change.

**How to read the "Rec" column**
- **Setting:** make it a user setting now.
- **In place:** already a control where it's used (per resume, per run, per portfolio); no global setting needed.
- **Fixed:** keep the default; no setting.
- **Later:** only if users ask. Marked † where the option isn't built yet, so making it a setting needs extra work.

**Where settings would live:** a new **Career** card in Settings (the career rows), and the **Privacy** tab of the Profile page (the profile rows). Stored as one `career` key and one `profile` key in `user_prefs`, so they sync like every other setting.

---

## A. Settings to build (13, approved)

| # | Setting | Options | Default | Why it earns a setting |
|---|---|---|---|---|
| 1 | **Region** | India · US · UK/EU · Global | India | Sets salary unit, page size, which apply fields show, and whether Naukri appears, in one choice. People abroad need it on day one. |
| 2 | **Import review** | Review every item · Review only new and conflicting items · Accept everything (undo stays) | Review every item | Speed vs control is personal. Heavy importers find "every item" slow. |
| 3 | **Truth guard** | Strict (unproven keywords can't be added) · Warn (flagged, off until you tick) · Off | Warn | A trust choice, so the user owns it. |
| 4 | **Writing voice** for profile text | Tone: formal · friendly · concise. Person: first (I) · third (she/he/they) | Friendly, first person | People's taste differs most here. One setting covers LinkedIn, Naukri and AI drafts. |
| 5 | **PDF file name** | Pattern from {name} {company} {role} {date} {variant} | `{name}_Resume_{company}` | Many people follow a naming habit or a recruiter's instruction. |
| 6 | **Application stages** | Rename, add, reorder, recolour (e.g. Recruiter call, Onsite) | Applied · Interview · Offer · Closed | Everyone's pipeline is different. |
| 7 | **Extension: remember typed answers** | Remember, and Ascent asks to save · Never remember | Remember and ask | Privacy. Some people don't want form answers kept. |
| 8 | **Common-mistake rule** (profile) | Strict · Medium · Loose · Custom | Medium | You already approved this as a setting. |
| 9 | **AI summary of you in prompts** (profile) | On · Off | Off | You already approved this. It sends a short summary of weak spots to your AI provider. |
| 10 | **Usage insights** (profile, new) | On · Off | On | Whether Ascent records *how* you use it (times, session length, features). Learning results are always kept, because the core features need them. |
| 11 | **Sensitive insights** (profile, new) | Off · On | Off | Opt-in for wellbeing-type signals (late-night streaks, overload, burnout risk). See profile plan §3.4. |
| 12 | **Profile history kept** (profile, new) | Forever · 2 years · 1 year | Forever | How long raw evidence is kept. Older evidence is folded into totals, so the profile keeps working. |
| 13 | **ATS rules** (career, added by the user) | Each rule on/off with its threshold: real text, email, phone, standard headings, joined letters, unreadable symbols, page limit (1/2/off), share of bullets with numbers (default 50%), word range (default 250–900). Plus **Reset to defaults** | All on, with the current strong defaults | The user wants strong defaults that can be tuned, and a one-click way back. |

**One per-run control instead of a setting:** **tailoring strength** (light · medium · heavy) becomes a small switch inside the Tailor panel. You'd pick it per job, not once.

---

## B. Already in place (no global setting needed)

| Option | Where it already lives |
|---|---|
| Template, text size, margins, page size, date style, accent colour | Resume studio → Design, per resume. New resumes take page size from Region. |
| Code mode (your own template) | Resume studio → Code, per resume |
| Tailoring strength | Tailor panel, per run (to add, see above) |
| Models per AI step | Settings → AI (the existing AI task list; Career's five tasks are there) |
| Keyword weight (must / team / nice), removing and adding keywords | Keywords tab, per target |
| Which repos come in from GitHub | Import review (untick) |
| Conflict choice (keep mine / use imported) | Import review, per item |
| Portfolio layout, ambience, verified marks, cat on/off, cat behaviours, cat colour | Portfolio editor, per portfolio (req6) |
| First-visit checklist | Hidden with its × |

---

## C. Keep fixed (no setting)

| Option | Fixed at | Why |
|---|---|---|
| Visible Career tabs | All five | Tabs are cheap; hiding them adds a setting to explain. |
| Duplicate matching | Normal (ignores case, punctuation, date formats) | "Loose" risks merging two different jobs; "exact" creates duplicates. |
| Without an AI key | Heading rules + a note | Already says so and offers the key. |
| Synonym grouping | On | Turning it off only makes results worse. |
| Must-have threshold | 50% of a target's JDs | Weight is editable per keyword already. |
| Keywords shown | 40 + "Show all" | The button covers it. |
| What counts as proof | Work + education + learning, with learning shown separately as "practised" | The grid already tells them apart. |
| Rebuild delay | 0.3 s | Technical; Typst is fast enough. |
| Version every | 5 idle minutes + on leave + manual | Sensible; manual save is always there. |
| Freeze when logged | Automatic | It's the promise of the log ("you always know what they got"). |
| Bringing in base updates | Ask per change | Safety; it's a one-click review anyway. |
| Page-count warning | Over 1 page | Just a hint, never blocks. |
| Best resume for a job | Best keyword match | Others need more data; the choice is visible and changeable each time. |
| Copy format | Value only | "Copy all" already copies labels. |
| Interview countdown | 7 days ahead | Fine for everyone. |
| Headline formula | Three options shown | Showing options beats a setting. |
| Extension fill mode | Fill and highlight | The safest useful mode. Never submits, never ticks consent: not a setting, by design. |
| Extension clipper | Asks which target | One choice at the moment that matters. |

---

## D. Later (only if asked)

| Option | Note |
|---|---|
| Career data on this device only (no sync) † | Privacy mode; needs a sync switch in the stores. |
| Code editor: font size, Vim/Emacs keys, line wrap | Only for code-mode users. |
| Writing style for bullets (tense, numbers first, first person) | AI already follows good defaults. |
| Your own AI actions with your own prompts | Like Explain/Doubt prompts. |
| Keep the last N unnamed versions | Storage isn't a problem yet. |
| Naukri / LinkedIn refresh reminders † | Needs notifications. |
| Add a prep sprint to the roadmap automatically when an interview is logged † | Needs roadmap integration. |
| Compile on a server † | Only if the browser engine fails for someone. |
| Application log columns | Few columns today. |
| Extension: AI drafts in forms, which sites it works on † | AI in the extension needs the key flow. |

---

**What I need from you:** tick, change or strike rows in section A (and move anything between A–D). I'll then build the Career card in Settings and the Profile privacy rows exactly as agreed.
