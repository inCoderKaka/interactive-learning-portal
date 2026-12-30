# ADR 0008: Three free AI resumes a month, paid by Ascent through the AI Gateway

- Status: Accepted
- Date: 2026-12-30
- Builds on: [ADR 0004](0004-byok-first-platform-credentials-later.md)

## Context

Someone new to Career has no AI key, and the first thing they want is a resume that fits a job. Ascent pays for a few of those, within a fixed amount.

## Decision

- **Three a month for each signed-in person, five dollars a month in all.** The count is kept in Postgres (`free_resumes`), taken under a lock, and given back when the AI fails.
- **The gateway, signed in as the project.** Vercel gives each request a short-lived token, so there is no provider key to store. The model is Claude Haiku 5.5: a resume costs well under a cent.
- **The server writes the prompt.** The browser sends lines, facts and keywords, each capped in number and length, so the route can't be used for anything else.
- **It turns itself on and off.** The route asks the gateway for one word and remembers the answer. With no card on the Vercel account, or no credit left, the option isn't shown.
- **Settling needs a secret.** `settle_free_resume` writes the cost or gives one back only for a caller with `FREE_RESUMES_SECRET`; its hash is in `private.app_secrets`. Without it people could give themselves back what they used.

## Consequences

- What is sent: the resume's points, the matching facts, and an excerpt of the posting. Name, email, phone and links are not. Nothing is stored apart from who, when and the cost.
- A person's own key still comes first and has no limit. With neither, a resume is made without AI, from their own words.
- Changing the numbers means changing the two functions in the migration.
