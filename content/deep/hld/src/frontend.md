=== fe-framework
blurb: What a frontend system design round asks and how it's scored, and a five-step framework (requirements, architecture, data model, interface, optimisations) that works for any UI prompt: a news feed, an autocomplete, a chat window, a dashboard.
signals: You're a frontend or full-stack candidate | The prompt is a user interface | You don't know what to draw for a UI design question | Your design answers only talk about servers
prereq: api-design

--- lesson
:::words
- **Frontend**: the part of an app that runs on the user's device: the web page or mobile screens.
- **Component**: a reusable piece of UI (a post card, a search box) with its own inputs, state and output.
- **State**: data the UI holds right now (the list of posts, whether a menu is open).
- **API contract**: the requests the client sends and the responses it expects from the server.
- **RADIO**: a mnemonic for a frontend design answer: Requirements, Architecture, Data model, Interface, Optimisations.
:::

## The problem in plain words

In a frontend design round the interviewer gives you a product ("design the news feed", "design an autocomplete widget", "design Google Docs' comment sidebar") and wants the **client-side** design: which components exist, what data each holds, how data is fetched and kept fresh, and how the UI stays fast, accessible and safe. The backend matters only as an API you depend on.

:::eli5
Designing a shop's front room: where shelves go, how customers find things, what happens when an item is out of stock, how fast the queue moves. The warehouse exists, but today you design what customers touch.
:::

## How it's scored

Interviewers look for the same things as in backend design (clear requirements, sensible trade-offs, depth where it matters) plus client-specific concerns: **perceived speed**, **resilience on bad networks**, **accessibility**, **security**, and **clean component boundaries**.

## The five steps (RADIO)

| Step | Minutes | What you produce |
|---|---|---|
| **R**equirements | 5 | Users, devices, core flows, non-functional needs: speed targets, offline, accessibility, internationalisation, scale (items on screen) |
| **A**rchitecture | 10 | A component tree (feed → post → comments), where state lives (server cache, client store, URL), rendering strategy |
| **D**ata model | 5 | Client-side entities and their fields; normalised by id; what's persisted locally |
| **I**nterface | 5 | The API calls (paginated feed with cursors, mutations, real-time channel) and component props/events |
| **O**ptimisations | 15 | Performance (virtualisation, code splitting, image loading), network (caching, retries, optimistic updates), a11y, security, i18n, testing |

## A worked mini example: autocomplete

- **R**: suggestions as you type, under 100 ms perceived; keyboard navigation; works on mobile; screen-reader friendly.
- **A**: `SearchBox` (input) → `SuggestionList` (popup) → `SuggestionItem`; a small cache of query → results.
- **D**: `Suggestion {id, text, type}`; cache keyed by query prefix with expiry.
- **I**: `GET /suggest?q=...&limit=8`; `onSelect(suggestion)`.
- **O**: debounce input (~150 ms), cancel stale requests (only show the latest), cache prefixes, highlight matches, ARIA combobox roles with arrow-key support, escape the HTML of suggestions (XSS).

## Mistakes interviewers see

- Drawing backend services for 40 minutes.
- Forgetting loading, empty and error states.
- No answer for "what if the network is slow or offline?".
- Ignoring accessibility and security until asked.

--- revise
? What does RADIO stand for? :: Requirements, Architecture, Data model, Interface, Optimisations.
? What does a frontend design round focus on? :: The client: components, state, data fetching, performance, a11y, security.
? Three client-specific non-functional needs? :: Perceived speed, resilience on bad networks, accessibility (also security, i18n).
? Two tricks to make autocomplete feel instant? :: Debounce input and cancel stale requests (plus prefix caching).

--- notes
## Round
Client side of a product; backend only as an API.
Scored: requirements, trade-offs, depth + speed, resilience, a11y, security, components.
## RADIO
R: users, devices, flows, NFRs (speed, offline, a11y, i18n).
A: component tree; where state lives; rendering strategy.
D: client entities, normalised by id; local persistence.
I: API calls (cursors, mutations, real-time), props/events.
O: perf, network, a11y, security, i18n, testing.
## Autocomplete
Debounce ~150 ms; cancel stale; prefix cache; ARIA combobox; escape HTML.
## Mistakes
Backend boxes only; no loading/empty/error states; no offline; a11y late.
## Remember
RADIO = Requirements, Architecture, Data model, Interface, Optimisations.
Client-specific needs: perceived speed, resilience on bad networks, accessibility (plus security, i18n).
Every view needs loading, empty and error states, not only the happy path.
Escape user and server text before inserting it as HTML (XSS).

--- doubts
Q: Should I talk about React or a specific framework?
A: Talk about concepts first (components, state, rendering). Mention a framework only to make a point concrete; interviewers care about the reasoning.

Q: How much backend should I cover?
A: Just the API you need and its behaviour (pagination, latency, errors). If the interviewer wants more, they'll ask.

--- exercises
[design] Apply RADIO to an image carousel in five minutes.
A: R: swipe and arrows, autoplay optional, works on mobile, accessible. A: `Carousel` with `Slide` items and controls; state = current index. D: slides {id, src, alt}. I: props (slides, autoplay, interval), onChange. O: lazy-load off-screen images, preload next, pause autoplay on hover and focus, keyboard arrows, `aria-roledescription="carousel"`, respect reduced motion.

[say] Open a frontend design round.
A: "Before drawing anything, can I confirm who uses this and on which devices, the key flows, and targets for speed, offline use and accessibility? Then I'll go through components, data, the API, and spend most of the time on performance and edge cases."

--- pitfalls
- Spending the round on servers
- No loading, empty or error states
- Accessibility only when prompted
- No plan for slow networks

--- quiz
Q: In RADIO, what does the D stand for?
- Deployment
- *Data model
- Debouncing
- Design system
W: Client-side entities, normalised by id.

Q: Which is a frontend-specific concern interviewers score?
- Database sharding
- *Perceived speed on slow networks
- Kafka partitions
- Disk RAID levels
W: Plus accessibility and security.

--- sources
- article :: Front-end system design: RADIO framework :: GreatFrontEnd :: https://www.greatfrontend.com/front-end-system-design-playbook/framework
- article :: Web Vitals :: web.dev (Google) :: https://web.dev/articles/vitals

=== rendering-strategies
blurb: Where and when HTML gets made: client-side rendering, server-side rendering with hydration, static generation, incremental regeneration, streaming and islands; what each does to first paint, interactivity, SEO, cost and freshness, and how to choose per page.
signals: You must choose how a page is rendered | SEO matters for the page | The page is blank until JavaScript loads | You hear hydration, SSR, SSG or streaming
prereq: fe-framework

--- lesson
:::words
- **CSR (client-side rendering)**: the server sends a nearly empty page and JavaScript builds it in the browser.
- **SSR (server-side rendering)**: the server builds the HTML for each request, so content shows immediately.
- **Hydration**: the browser attaching JavaScript behaviour to server-made HTML so it becomes interactive.
- **SSG (static site generation)**: HTML built ahead of time (at deploy) and served from a CDN.
- **ISR (incremental static regeneration)**: static pages rebuilt in the background after some time or on demand.
- **Streaming**: sending HTML in pieces as each part is ready, instead of waiting for all of it.
:::

## The problem in plain words

A page needs HTML before a user can see anything. Who makes that HTML, and when, decides how fast the first content appears, how soon buttons work, whether search engines see the content, how fresh the data is, and how much your servers do.

:::eli5
Furniture: build it yourself at home from a flat pack (CSR), have the shop assemble it before delivery (SSR), or keep a showroom of ready-made pieces (SSG). Ready-made is fastest to sit on but can't be custom.
:::

## The options

| Strategy | First content | Interactive | SEO | Freshness | Server cost |
|---|---|---|---|---|---|
| CSR | Slow (after JS loads and fetches) | When JS runs | Weak | Live | Low |
| SSR + hydration | Fast | After hydration | Strong | Per request | Higher |
| SSG | Fastest (CDN) | After hydration | Strong | Build time | Lowest |
| ISR | Fast (CDN) | After hydration | Strong | Minutes | Low |
| Streaming SSR | Fast, in pieces | Progressive | Strong | Per request | Higher |

**Islands / partial hydration** ship JavaScript only for interactive parts; the rest stays static HTML. **Server components** render on the server and send no JS for non-interactive parts.

## How to choose

- Marketing and docs pages: **SSG/ISR**.
- Logged-in dashboards: **CSR** or **SSR** for the shell plus client fetching; SEO doesn't matter.
- Product or article pages that must rank and be fresh: **SSR or ISR**, streaming slow parts (reviews) later.
- Mixed pages: render the shell and above-the-fold content on the server, stream or lazy-load the rest.

## Hydration costs

Hydration runs your components again in the browser; big pages hydrate slowly, hurting interactivity (INP). Reduce JS, split code, hydrate islands only, and defer below-the-fold widgets.

--- revise
? What is hydration? :: Attaching JS behaviour to server-rendered HTML so it becomes interactive.
? Which strategy gives the fastest first content? :: SSG from a CDN (ISR is close).
? Why might a dashboard use CSR? :: SEO doesn't matter; data is per-user and live.
? What does streaming SSR improve? :: Users see parts of the page before slow parts are ready.

--- notes
## Options
CSR: empty HTML → JS builds page; slow first paint; weak SEO.
SSR: server HTML per request; fast paint; hydration needed.
SSG: built at deploy; CDN; fastest; stale until rebuild.
ISR: static + background rebuild after time/on demand.
Streaming: HTML in chunks as data arrives.
Islands / server components: less JS.
## Choose
Docs/marketing → SSG/ISR.
Dashboards → CSR or SSR shell + client fetch.
Ranked fresh pages → SSR/ISR + streaming.
## Hydration
Re-runs components in browser; costly; split and defer.
## Remember
Fastest first content: SSG from a CDN (ISR close behind).
Dashboard → CSR is fine: no SEO need, data is per user and live.
Streaming SSR: users see the page's fast parts before the slow parts are ready.

--- doubts
Q: Is SSR always better than CSR?
A: No. SSR costs server time per request and still needs hydration. For logged-in apps with no SEO needs, CSR with a fast shell can be simpler and cheaper.

Q: What happens if hydration fails or mismatches?
A: The browser may re-render the page or show broken behaviour; keep server and client rendering deterministic (no random values or time-dependent output during render).

--- exercises
[choose] Pick a rendering strategy for an e-commerce product page with stock that changes often.
A: SSR or ISR with a short revalidation for the page content (SEO and fast paint), and fetch live price and stock on the client (or stream them) so they're always fresh.

[break] A page is fully SSR'd but buttons don't respond for 3 seconds on phones. Why?
A: Hydration of a large JavaScript bundle blocks the main thread. Fix with code splitting, fewer client components, islands or deferring non-critical widgets.

--- pitfalls
- One strategy for every page
- Forgetting hydration cost
- Non-deterministic render output causing mismatches
- SSR for pages that don't need SEO or speed

--- quiz
Q: Which strategy builds HTML once at deploy time?
- CSR
- SSR
- *SSG
- Streaming
W: Served from a CDN.

Q: A logged-in analytics dashboard with no SEO needs most often uses…
- *Client-side rendering (or SSR shell + client fetching)
- Static generation only
- No JavaScript
- Email
W: Data is per user and live.

--- sources
- article :: Rendering on the web :: web.dev (Google) :: https://web.dev/articles/rendering-on-the-web
- article :: Patterns: islands architecture :: patterns.dev :: https://www.patterns.dev/vanilla/islands-architecture

=== client-state-sync
blurb: Where data lives in a client app (server cache, UI state, URL, local storage), normalised caches so one change updates every view, optimistic updates and rollback, offline queues, and keeping data fresh with polling, SSE or WebSockets.
signals: The same data appears in several places on screen | Users edit data and want instant feedback | The app must work offline | You must choose polling, SSE or WebSockets
prereq: rendering-strategies

--- lesson
:::words
- **Server state**: data owned by the server that the client caches (posts, profile).
- **UI state**: data only the client cares about (which tab is open).
- **Normalised cache**: storing each entity once by id, with lists holding ids, so updating one entity updates every view.
- **Optimistic update**: changing the UI immediately before the server confirms, rolling back on failure.
- **Stale-while-revalidate**: show cached data instantly, fetch fresh data in the background, then update.
:::

## The problem in plain words

A client app shows data that lives on a server, may change at any time, and may be shown in several places at once. You need it to feel instant, stay correct, and survive bad networks.

:::eli5
A shop assistant with a notebook of stock: they answer from the notebook instantly, phone the warehouse to check in the background, and if they promise an item that turns out to be gone, they apologise and fix it.
:::

## Where state lives

| Kind | Where | Example |
|---|---|---|
| Server state | A query cache (fetch library) | Feed, profile |
| UI state | Component state or a small store | Open menus, form drafts |
| Shareable state | The URL | Filters, selected tab, search |
| Persistent | IndexedDB / local storage | Offline drafts, cached feed |

Keep **server state** in a cache with clear keys and freshness rules; don't copy it into global stores by hand.

## Normalisation

Store `posts[id]`, `users[id]`, and lists of ids. A "like" updates `posts[42].likes` once; the feed, the post page and the notification all re-render from the same entity.

## Optimistic updates

1. Apply the change locally and show it.
2. Send the mutation with an idempotency key.
3. On success: reconcile with the server's version. On failure: roll back and tell the user.

## Freshness: polling, SSE, WebSockets

- **Polling**: simple; wasteful and laggy; fine for slow-changing data.
- **Long polling**: the server holds the request until there's news.
- **SSE (server-sent events)**: one-way push over HTTP; simple; reconnects automatically.
- **WebSockets**: two-way; needed for chat, presence, collaboration.

Subscribe only to what's on screen; on reconnect, refetch the visible data (events may have been missed).

## Offline

Queue mutations in IndexedDB while offline, replay on reconnect with idempotency keys, and resolve conflicts with versions (last-writer-wins or merge prompts). A service worker can serve the app shell offline.

--- revise
? Why normalise a client cache? :: So one entity update re-renders every view that shows it.
? Steps of an optimistic update? :: Apply locally, send with idempotency key, reconcile on success or roll back on failure.
? When do you need WebSockets instead of SSE? :: When the client must also push frequent messages (chat, presence, collaboration).
? What must a client do after reconnecting a live stream? :: Refetch visible data, since events may have been missed.

--- notes
## Where state lives
Server state → query cache with keys + freshness.
UI state → component/small store.
Shareable → URL. Persistent → IndexedDB.
## Normalise
Entities by id; lists of ids; one update, all views.
## Optimistic
Apply → send (idempotency key) → reconcile or roll back.
## Freshness
Polling (simple, wasteful); long polling; SSE (1-way, auto-reconnect); WebSockets (2-way).
Subscribe to on-screen data; refetch after reconnect.
## Offline
Mutation queue in IndexedDB; replay with keys; versions for conflicts; service worker shell.
## SWR
Show cache, revalidate in background.
## Remember
Normalised cache: one entity update re-renders every view showing it.
WebSockets over SSE only when the client must also push often (chat, presence, collaboration).
After reconnecting a live stream, refetch visible data: events may have been missed.
Optimistic updates send an idempotency key so a retried send doesn't apply twice.

--- doubts
Q: Do I need a global state library?
A: Often not. Use a server-state cache for server data, component state for UI, and the URL for shareable state; add a global store only for genuinely shared client state.

Q: Optimistic updates for payments?
A: No: for irreversible or high-stakes actions, wait for confirmation and show progress.

--- exercises
[design] Make a "like" button feel instant and stay correct.
A: Toggle the count and icon immediately in the normalised cache; send the mutation with an idempotency key; on failure, revert and show a small error; debounce rapid toggles; reconcile with the server's count on success.

[choose] A stock-price widget updates every second; a settings page rarely changes. Push or poll?
A: Stock widget: SSE (one-way push). Settings: fetch on open with stale-while-revalidate; no live channel.

--- pitfalls
- Copying server data into many global stores
- Optimistic updates without rollback
- Not refetching after reconnect
- Live channels for data nobody is viewing

--- quiz
Q: Stale-while-revalidate means…
- Never cache
- *Show cached data now, refresh in the background
- Block until fresh
- Cache forever
W: Fast and eventually fresh.

Q: Which channel is one-way server push over HTTP?
- WebSockets
- *Server-sent events (SSE)
- Polling
- FTP
W: Simple and auto-reconnecting.

--- sources
- article :: Stale-while-revalidate :: web.dev (Google) :: https://web.dev/articles/stale-while-revalidate
- article :: Server-sent events :: MDN :: https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events

=== web-performance
blurb: What users feel and how Google measures it: Core Web Vitals (LCP, INP, CLS) and their targets, lab vs field data, and the fixes that matter most: smaller JavaScript, code splitting, image and font loading, caching, virtualised lists and avoiding layout shifts.
signals: A page feels slow | You're asked about Core Web Vitals | A long list makes scrolling janky | Images make the page jump while loading
prereq: client-state-sync

--- lesson
:::words
- **LCP (Largest Contentful Paint)**: when the biggest visible element (hero image, headline) appears. Good: under 2.5 s.
- **INP (Interaction to Next Paint)**: how long the page takes to respond visually to clicks and taps. Good: under 200 ms.
- **CLS (Cumulative Layout Shift)**: how much content jumps around while loading. Good: under 0.1.
- **Main thread**: the single browser thread that runs JavaScript and draws the page; if it's busy, the page can't respond.
- **Code splitting**: shipping only the JavaScript a page needs, loading the rest later.
- **Field vs lab data**: measurements from real users vs from a test machine.
:::

## The problem in plain words

Users don't feel milliseconds of server time; they feel the blank screen, the button that doesn't respond, and the text that jumps as an ad loads. Core Web Vitals turn those feelings into three numbers, measured on real users (75th percentile).

:::eli5
A café: how long until your coffee is on the table (LCP), how quickly the waiter reacts when you wave (INP), and whether the table keeps getting moved while you sit (CLS).
:::

## The biggest wins

**For LCP**: serve HTML fast (CDN, caching, SSR/SSG); preload the hero image; use modern formats (AVIF/WebP) and correct sizes (`srcset`); avoid render-blocking CSS and fonts (`font-display: swap`); don't lazy-load the hero.

**For INP**: ship less JavaScript; split code by route; break long tasks (> 50 ms) into chunks; move heavy work to web workers; avoid re-rendering huge component trees; virtualise long lists.

**For CLS**: always reserve space (width/height or aspect-ratio for images and ads); don't insert content above what the user is reading; load fonts without big swaps.

## Lists of 10,000 items

Render only visible rows (**virtualisation/windowing**) plus a small buffer; keep row heights predictable; paginate or infinite-scroll with cursors.

## Measuring

Use field data (real-user monitoring, Chrome UX Report) to know what users feel, and lab tools (Lighthouse, performance profiler) to find causes. Set a **performance budget** (e.g. JS < 200 KB compressed on a route) and check it in CI.

--- revise
? What do LCP, INP and CLS measure? :: Main content appearing, response to interactions, and layout jumping.
? Good thresholds for LCP, INP, CLS? :: Under 2.5 s, under 200 ms, under 0.1 (at the 75th percentile).
? Two fixes for poor INP? :: Ship/split less JS; break long tasks or use web workers (also virtualise lists).
? How do you prevent CLS from images? :: Reserve space with width/height or aspect-ratio.

--- notes
## Core Web Vitals (p75, field)
LCP < 2.5 s: biggest element visible.
INP < 200 ms: response to interactions.
CLS < 0.1: layout stability.
## LCP fixes
CDN/caching/SSR; preload hero; AVIF/WebP + srcset; no render-blocking CSS; font-display swap; don't lazy-load hero.
## INP fixes
Less JS; route splitting; long tasks < 50 ms; web workers; avoid big re-renders; virtualise lists.
## CLS fixes
Reserve space; no inserts above; stable fonts.
## Measure
Field (RUM, CrUX) vs lab (Lighthouse); budgets in CI.
## Remember
LCP = main content appears; INP = response to taps and keys; CLS = layout jumping.
Thresholds are judged at the 75th percentile of real users (field data), not on your laptop.
Images: give width/height or aspect-ratio so space is reserved (prevents CLS).
Lazy-load images below the fold, never the hero image (hurts LCP).
Lab tools (Lighthouse) find causes; field data (RUM, CrUX) shows what users really get.
Set performance budgets (JS size, LCP) and check them in CI so regressions fail the build.

--- doubts
Q: Is a 95 Lighthouse score enough?
A: It's a lab score on one machine. Check field data from real users; a fast lab score can hide slow real devices and networks.

Q: Should I lazy-load all images?
A: Not the hero (LCP) image: lazy-load below-the-fold images only.

--- exercises
[fix] A product page has LCP of 4.5 s on phones; the hero image is a 2 MB JPEG loaded by JavaScript. Fix it.
A: Put the image in the server HTML, serve a responsive AVIF/WebP with srcset (around 100–200 KB for phones), preload it, serve from a CDN, and remove render-blocking scripts before it.

[estimate] A list of 10,000 rows, each 5 DOM nodes. How many nodes with and without virtualisation (20 visible + 10 buffer)?
A: Without: 50,000 nodes. With: about 30 rows × 5 = 150 nodes.

--- pitfalls
- Optimising lab scores while real users suffer
- Lazy-loading the LCP image
- Images without reserved space
- One giant JavaScript bundle

--- quiz
Q: Which metric captures text jumping as ads load?
- LCP
- INP
- *CLS
- TTFB
W: Reserve space to fix it.

Q: Long tasks on the main thread mainly hurt…
- CLS
- *INP
- Disk usage
- SEO only
W: The page can't respond while busy.

--- sources
- article :: Web Vitals :: web.dev (Google) :: https://web.dev/articles/vitals
- article :: Optimize Interaction to Next Paint :: web.dev (Google) :: https://web.dev/articles/optimize-inp

=== web-accessibility
blurb: Making UIs work for everyone: semantic HTML first, keyboard navigation and focus management, screen-reader names and ARIA only when needed, colour contrast, zoom and reduced motion, and testing with tools and assistive technology, the part of frontend design candidates rarely raise unprompted.
signals: You're building any interactive UI | You use a div as a button | A popup or modal traps or loses focus | You're asked about WCAG
prereq: web-performance

--- lesson
:::words
- **Accessibility (a11y)**: designing so people with disabilities can use the product (blind, low vision, deaf, motor, cognitive).
- **Screen reader**: software that reads the screen aloud and lets users navigate by headings, links and controls.
- **Semantic HTML**: using elements for their meaning (`button`, `nav`, `h1`) so assistive tools understand them.
- **ARIA**: attributes that add roles and states for assistive tech when HTML alone can't express them.
- **WCAG**: the Web Content Accessibility Guidelines; level AA is the common target.
- **Focus**: which element receives keyboard input right now.
:::

## The problem in plain words

About one in six people has a disability. If your app only works with a mouse and perfect eyesight, you exclude them, often break laws, and lose users. In interviews, raising accessibility unprompted is a strong, rare signal.

:::eli5
Building a shop with only stairs at the entrance. Adding a ramp (and doors that open easily) helps wheelchair users, parents with prams and delivery people alike.
:::

## The checklist that covers most of it

1. **Semantic HTML first**: real `<button>`, `<a href>`, `<label for>`, headings in order, lists, landmarks (`header`, `nav`, `main`).
2. **Keyboard**: everything reachable with Tab; visible focus outline; Enter/Space activate; Escape closes popups; no keyboard traps.
3. **Focus management**: move focus into a modal when it opens, keep it inside, and return it to the trigger on close; announce route changes in single-page apps.
4. **Names and states**: every control has an accessible name (label, `aria-label`); states (`aria-expanded`, `aria-selected`) are kept in sync.
5. **ARIA only when needed**: complex widgets (combobox, tabs, tree) follow the WAI-ARIA authoring practices. "No ARIA is better than bad ARIA."
6. **Visuals**: text contrast at least 4.5:1; don't use colour alone to convey meaning; support 200% zoom and reflow; respect `prefers-reduced-motion`.
7. **Media**: alt text for meaningful images (empty alt for decorative), captions for video.
8. **Dynamic updates**: live regions (`aria-live`) announce toasts and async results.

## Testing

Automated checks (axe, Lighthouse) catch about a third of issues; add keyboard-only walkthroughs and screen-reader testing (VoiceOver, NVDA, TalkBack) on key flows. Include a11y in design reviews and CI.

--- revise
? First rule of accessible UI? :: Use semantic HTML before ARIA.
? What should happen to focus when a modal opens and closes? :: Move into it, stay trapped inside, return to the trigger on close.
? Minimum text contrast for WCAG AA? :: 4.5:1 for normal text.
? How much do automated a11y tools catch? :: Roughly a third of issues; manual keyboard and screen-reader tests are needed.

--- notes
## Checklist
Semantic HTML; landmarks; heading order.
Keyboard: Tab reach, visible focus, Enter/Space, Escape, no traps.
Focus mgmt: into modal, trap, return; announce route changes.
Names + states (aria-expanded etc.) in sync.
ARIA only when needed (WAI-ARIA practices).
Contrast ≥ 4.5:1; not colour alone; 200% zoom; reduced motion.
Alt text; captions; aria-live for updates.
## Testing
axe/Lighthouse (~1/3) + keyboard + screen readers.
## WCAG
Target AA.
## Remember
First rule: semantic HTML before ARIA (a real button element beats a div with role="button").
Modal focus: move in, trap inside, return to the trigger on close.
Automated tools catch roughly a third of issues; test with keyboard and a screen reader too.

--- doubts
Q: Is a div with an onClick handler a button?
A: Not for assistive tech or keyboards. Use a real `<button>`; otherwise you must add role, tabindex and key handlers yourself, and usually get it wrong.

Q: How do I make a custom dropdown accessible?
A: Prefer a native `<select>`. If custom, follow the combobox/listbox pattern: roles, `aria-expanded`, `aria-activedescendant`, arrow keys, Escape, and focus return.

--- exercises
[fix] A modal dialog opens, but keyboard users keep tabbing behind it. Fix it.
A: On open, move focus to the first control (or the dialog), trap Tab within the dialog, mark the background inert (or `aria-modal="true"` with `role="dialog"`), close on Escape, and return focus to the button that opened it.

[say] Raise accessibility in a design interview in one sentence.
A: "For accessibility I'd use semantic elements, full keyboard support with visible focus, ARIA only for the custom combobox, AA contrast, and test key flows with a screen reader."

--- pitfalls
- Divs as buttons
- Removing focus outlines
- Colour as the only signal
- ARIA attributes that don't match real state

--- quiz
Q: What's the best way to make a clickable control accessible?
- A div with onClick
- *A native button element
- An image
- A span with a tooltip
W: Native semantics come with keyboard and screen-reader support.

Q: When a modal closes, focus should…
- Go to the top of the page
- *Return to the element that opened it
- Disappear
- Stay inside the closed modal
W: Users continue where they were.

--- sources
- article :: Web Content Accessibility Guidelines (WCAG) 2.2 :: W3C :: https://www.w3.org/TR/WCAG22/
- article :: ARIA Authoring Practices Guide :: W3C WAI :: https://www.w3.org/WAI/ARIA/apg/

=== browser-security
blurb: The attacks that hit frontends and the defences: cross-site scripting (escaping, sanitising, CSP), CSRF (SameSite cookies, tokens), CORS and what it does and doesn't protect, where to keep auth tokens (cookies vs storage), clickjacking and third-party scripts.
signals: User content is shown on a page | You're deciding where to store a login token | A cross-origin request is blocked | You add a third-party script
prereq: web-accessibility

--- lesson
:::words
- **Origin**: scheme + host + port (https://app.example.com:443); browsers isolate origins from each other.
- **XSS (cross-site scripting)**: an attacker getting their script to run on your page, usually through user content.
- **CSRF (cross-site request forgery)**: another site tricking the browser into sending a request to yours with the user's cookies.
- **CSP (Content Security Policy)**: a header telling the browser which scripts and resources may load and run.
- **CORS (cross-origin resource sharing)**: rules letting a server allow specific other origins to read its responses.
- **HttpOnly / SameSite cookies**: cookies JavaScript can't read / cookies not sent on cross-site requests.
:::

## The problem in plain words

The browser runs code from many places on one page and sends cookies automatically. Attackers exploit both: injecting scripts into your page (XSS) or making the user's browser act for them on your site (CSRF). Frontend designs must show how they prevent these.

:::eli5
A shared office: XSS is a stranger slipping a forged memo into your inbox that your assistant obeys; CSRF is someone tricking your assistant into signing a cheque because it carries your badge everywhere.
:::

## XSS

- **Escape output by default** (frameworks do this for text); never inject raw HTML from users; if you must render rich text, **sanitise** with a vetted library.
- Avoid dangerous sinks (`innerHTML`, `eval`, `javascript:` URLs).
- **CSP** with nonces or hashes (`script-src 'self' 'nonce-…'`) limits damage if something slips through.

## CSRF

- **SameSite=Lax or Strict** cookies stop most cross-site sends.
- For state-changing requests, require a CSRF token or a custom header plus checking the Origin header.
- Never change state on GET requests.

## Tokens: where to keep them

- **HttpOnly, Secure, SameSite cookies**: unreadable by JavaScript (safe from XSS theft), need CSRF defences.
- **localStorage**: readable by any script on the page: an XSS steals it. Prefer cookies for long-lived sessions; keep in-memory short-lived access tokens with refresh via HttpOnly cookie.

## CORS

CORS lets *your server* allow another origin to read responses. It's not a defence against attackers calling your API directly (curl ignores CORS). Allow specific origins, never `*` with credentials.

## Other

- **Clickjacking**: `frame-ancestors` in CSP (or X-Frame-Options) to stop others framing you.
- **Third-party scripts**: they run with your page's power: limit them, use Subresource Integrity (SRI) for fixed files, isolate in iframes when possible.
- **HTTPS everywhere** and HSTS.

--- revise
? What's the main XSS defence? :: Escape output by default; sanitise any rich HTML; add CSP.
? How do SameSite cookies help? :: The browser doesn't send them on cross-site requests, blocking most CSRF.
? Why is localStorage risky for tokens? :: Any script on the page (including an XSS) can read it.
? Does CORS stop attackers calling your API? :: No; it only controls which browser origins may read responses.

--- notes
## XSS
Escape by default; sanitise rich HTML; avoid innerHTML/eval/javascript: URLs.
CSP with nonces/hashes.
## CSRF
SameSite Lax/Strict; CSRF token or custom header + Origin check; no state change on GET.
## Tokens
HttpOnly + Secure + SameSite cookies (XSS-safe, need CSRF defence).
localStorage readable by any script.
Short-lived in-memory access token + HttpOnly refresh cookie.
## CORS
Server allows origins to read; not an auth control; no * with credentials.
## Other
frame-ancestors (clickjacking); SRI + few third-party scripts; HTTPS + HSTS.

--- doubts
Q: If I use React, am I safe from XSS?
A: Mostly for text, because it escapes by default, but not with `dangerouslySetInnerHTML`, unsafe URLs in `href`, or third-party scripts.

Q: Cookies or tokens in headers?
A: For browser apps, HttpOnly cookies with SameSite plus CSRF protection are usually safest; bearer tokens in headers suit APIs called by non-browser clients.

--- exercises
[fix] Comments allow formatting and an attacker posts `<img src=x onerror=steal()>`. Fix it.
A: Sanitise comment HTML with an allowlist (no event handlers or scripts), render through a safe component, and add a CSP that blocks inline scripts so even a miss can't run.

[choose] Where should a single-page app keep its session?
A: An HttpOnly, Secure, SameSite=Lax cookie (refresh) plus a short-lived access token in memory; add CSRF protection for state-changing calls.

--- pitfalls
- Rendering user HTML without sanitising
- Long-lived tokens in localStorage
- Treating CORS as authentication
- State changes on GET

--- quiz
Q: Which header limits where scripts can load from?
- CORS
- *Content-Security-Policy
- Cache-Control
- ETag
W: CSP blocks injected scripts.

Q: SameSite=Strict cookies mainly defend against…
- XSS
- *CSRF
- SQL injection
- DDoS
W: They aren't sent on cross-site requests.

--- sources
- article :: Cross Site Scripting prevention cheat sheet :: OWASP :: https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html
- article :: Cross-site request forgery prevention cheat sheet :: OWASP :: https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html
- article :: Content Security Policy (CSP) :: MDN :: https://developer.mozilla.org/en-US/docs/Web/HTTP/CSP
