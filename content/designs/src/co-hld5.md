=== d-ab-testing
title: A/B experimentation platform
topic: stream-processing
tier: 3
est: 45
extra: true
prompt: Design an experimentation platform for a streaming service with 250 million members: teams define experiments, members are assigned to variants consistently, every app and service reads assignments with no added latency, and results (with statistics) are computed daily and in near real time.
--- words
- **Experiment / variant**: a test with a control (current behaviour) and one or more treatments.
- **Assignment**: deciding which variant a member gets; must be stable.
- **Allocation / layer**: the share of traffic in an experiment; layers let experiments run side by side without clashing.
- **Statistical significance**: confidence that a difference isn't luck.
--- flow
1. **0–5**: requirements: define, assign, expose, measure, analyse; guardrail metrics.
2. **5–10**: estimates: 250 M members, thousands of concurrent experiments, billions of events per day.
3. **10–20**: config service, assignment library (hashing), exposure logging, metrics pipeline.
4. **20–35**: deterministic hashing, overlapping experiments (layers), exposure vs assignment, statistics (variance reduction, sequential testing).
5. **35–45**: guardrails and automatic shutdown, failures, governance.
--- req
**Functional**: create experiments (audience filters, variants, allocation, metrics); stable assignment per member; record exposures; dashboards with lift, confidence intervals and guardrails; ramp up / stop.

**Non-functional**: assignment adds ~0 latency (local computation); consistent across devices; results correct and trustworthy; experiments don't interfere unexpectedly.
--- est
- 250 M members; thousands of experiments; assignment calls per request ~10 → millions per second, so compute locally.
- Events: ~10 B/day (plays, clicks) joined with exposures.
--- api
- Admin: `POST /experiments {layer, variants[{name, weight}], filters, metrics}`
- SDK: `variant = assign(experimentKey, memberId, attributes)` (local), `logExposure(...)`
- Results: `GET /experiments/{id}/results`
--- hl
1. **Experiment config service** stores definitions; publishes a versioned **config snapshot** to every service and app (CDN for clients).
2. **Assignment SDK** computes `hash(memberId, experiment salt) mod 10000` → bucket → variant, locally, deterministically; audience filters evaluated on attributes.
3. **Layers**: experiments in the same layer get disjoint bucket ranges (mutually exclusive); different layers are independent (orthogonal hashing with different salts).
4. **Exposure logging**: when a member actually sees the change, the SDK logs an exposure event to the event pipeline.
5. **Metrics pipeline**: joins exposures with outcome events per member; computes per-variant metrics daily (batch) and key metrics hourly (streaming).
6. **Analysis service**: statistics with confidence intervals, variance reduction (CUPED using pre-experiment behaviour), guardrails (crash rate, playback errors) with automatic alerts.
--- deep
**1. Deterministic assignment**: hashing makes assignment stable without storing it; changing allocation from 10% to 20% only adds buckets so existing members keep their variant.

**2. Interference**: mutually exclusive layers for experiments touching the same UI; independent layers otherwise; detect interactions statistically for important pairs.

**3. Exposure vs assignment**: analyse members who were actually exposed (triggered analysis) to reduce dilution, but keep intention-to-treat as a check against bias.

**4. Statistics**: pre-registered primary metric; variance reduction (CUPED); multiple-testing corrections; sequential testing if people peek daily; sample ratio mismatch checks (if 50/50 shows 52/48, something is broken).

**5. Guardrails**: near-real-time monitoring of errors and engagement drops; automatic stop of harmful variants.
--- wrap
**Failures**: config service down → SDKs keep last snapshot; logging pipeline lag → late results but no data loss (durable log). **Monitoring**: sample ratio mismatch, exposure logging health, guardrail alerts.
--- variants
Q: Interleaving for ranking experiments.
A: Mix results from two rankers in one list and attribute clicks: more sensitive than A/B for ranking.
Q: Switchback tests for marketplaces.
A: Randomise by time and region, not user, when users interact (pricing, dispatch).
Q: Feature flags without experiments.
A: Same config and SDK; no analysis.
--- steer
Q: How do you keep a member in the same variant?
A: Deterministic hash of member id and experiment salt into buckets.
Q: Two experiments change the same screen.
A: Put them in the same layer: mutually exclusive buckets.
Q: Results show 51/49 instead of 50/50.
A: Sample ratio mismatch: investigate assignment or logging bugs before trusting results.
Q: The PM checks results every day.
A: Sequential testing or a fixed horizon; avoid peeking bias.
--- pitfalls
- Storing assignments per user in a database on the request path
- Overlapping experiments without layers
- Analysing assigned users who never saw the change, or only those who did, without checks
- Ignoring sample ratio mismatch
--- level
- **L4**: hash-based assignment, events, compare averages.
- **L5**: config snapshots, layers, exposure logging, batch + streaming metrics, confidence intervals, guardrails, SRM checks.
- **L6**: variance reduction, sequential testing, interleaving and switchbacks, governance of thousands of experiments.
--- nodes
admin|Experiment UI|client|0|40|Define experiments and metrics.
cfg|Config service|service|190|40|Versioned snapshots of experiments.
app|Apps + services (SDK)|client|0|200|Assign locally; log exposures.
cdn|Config CDN|edge|190|200|Snapshots for clients.
ev|Event pipeline|queue|420|200|Exposures and outcome events.
batch|Metrics jobs|worker|420|40|Daily joins of exposures and outcomes.
stream|Guardrail stream|worker|420|320|Near-real-time key metrics.
ana|Analysis service|service|620|120|Statistics, SRM checks, dashboards.
--- edges
admin>cfg|define
cfg~cdn|snapshot
cdn~app|config
app~ev|exposures, events
ev~batch|daily
ev~stream|real time
batch>ana|metrics
stream>ana|guardrails
--- prereqs
stream-windows, ab-testing-ml
--- paths
- [deep] Assign members stably with no latency :: Local deterministic hashing with salts; config snapshots.
- [deep] Run many experiments at once :: Layers: exclusive within, independent across.
- [deep] Trust the results :: SRM checks, CUPED, pre-registered metrics, sequential tests.
- [failure] A variant crashes the app :: Real-time guardrails; automatic stop.
- [variation] Marketplace pricing tests :: Switchback randomisation by time and region.

=== d-config-service
title: Configuration management service (feature flags and dynamic config)
topic: reliability
tier: 2
est: 45
extra: true
prompt: Design a configuration service used by hundreds of services and millions of client apps: teams change settings and feature flags without deploying, changes reach every service within seconds, every change is validated, audited and reversible, and a bad change can't take everything down.
--- words
- **Dynamic configuration**: settings read at runtime that can change without a deploy.
- **Feature flag**: a switch turning a feature on or off, often per user group.
- **Scope / override**: global value overridden for a region, service or user segment.
- **Staged rollout**: applying a change to a small part first.
--- flow
1. **0–5**: requirements: who changes what, scopes, latency of propagation, validation, audit, rollback.
2. **5–10**: estimates: 10 k config keys, 100 k service instances, 50 M clients.
3. **10–20**: store with versions, change pipeline, distribution, client SDK with cache.
4. **20–35**: safe changes (validation, staged rollout, automatic rollback), consistency, fail-safe defaults.
5. **35–45**: LLD view (classes and patterns), failures, auditing.
--- req
**Functional**: typed keys (bool, number, JSON) with schema; scopes (global → region → service → segment); change with review; staged rollout; history and one-click rollback; SDK `get(key, context)`.

**Non-functional**: reads are local and fast; changes propagate in seconds; config service outages never break apps (last known good); every change audited.
--- est
- 10 k keys × ~1 KB = 10 MB total: tiny; fully cached on every instance.
- 100 k instances watching for changes; 50 M clients fetching on start and periodically via CDN.
- Change rate: tens per hour.
--- api
- `PUT /configs/{key} {value, scope, reason}` → change request (needs approval for sensitive keys)
- `POST /changes/{id}/rollout {stages}`; `POST /changes/{id}/rollback`
- SDK: `get(key, ctx)`, `onChange(key, cb)`; watch stream `GET /watch?since=version`
--- hl
1. **Config store**: strongly consistent, versioned (a Raft-based store or a database with a change log); each change is a new version with author, reason, diff.
2. **Change pipeline**: schema validation, policy checks (who may change what), optional approval, then **staged rollout** (canary hosts or a % of clients) with health checks before widening.
3. **Distribution**: services hold long-lived watch connections (or a sidecar) receiving deltas by version; clients fetch signed snapshots from a CDN.
4. **SDK**: in-memory cache, evaluates scopes and targeting rules locally; persists the last known good snapshot to disk; defaults compiled in.
5. **Audit log** and dashboards; automatic rollback when error metrics spike after a change.
--- deep
**1. Safety first**: most outages from config come from bad values: typed schemas, range checks, linting, diff review, canary + metrics gates, automatic rollback, and kill switches with fast paths.

**2. Precedence**: resolve value = most specific matching scope (segment > service > region > global); deterministic and explainable ("why do I see this value?").

**3. Fail-safe reads**: the SDK never blocks on the network; on startup it uses the disk snapshot or compiled defaults; staleness is visible in metrics.

**4. Consistency**: versions let a service know exactly which config it runs; for multi-key changes, publish atomically as one version.

**5. LLD view (Adobe-style question)**: `ConfigKey<T>` with `Validator<T>` (strategy), `ScopeResolver` (chain of responsibility over scopes), `ConfigStore` interface, `ChangeListener` (observer), `RolloutPolicy` (strategy), `ConfigClient` facade.
--- wrap
**Failures**: store unavailable → reads unaffected; changes blocked; watch disconnect → reconnect with last version; bad change → automatic rollback. **Monitoring**: propagation lag, instances on old versions, changes per day, rollback count.
--- variants
Q: Secrets (passwords, API keys).
A: A separate secret manager with encryption, access control and rotation; never in plain config.
Q: Per-user feature targeting at scale.
A: Rules evaluated in the SDK on user attributes; percentage rollouts by hashing user id.
Q: Configs for mobile apps offline for weeks.
A: Long-lived cached snapshots; server-side gates for critical features.
--- steer
Q: A bad config value took down the site once. How do you prevent it?
A: Schemas and validation, review, canary rollout with metric gates, automatic rollback.
Q: How do services get changes in seconds?
A: Watch streams with versioned deltas; CDN snapshots for clients.
Q: The config service is down.
A: SDK serves last known good from memory/disk; defaults.
Q: Which value applies when several scopes match?
A: Most specific scope wins; explainable resolution.
--- pitfalls
- Fetching config over the network on every read
- No validation or staged rollout
- Mixing secrets into config
- No audit trail or rollback
--- level
- **L4**: key-value store, polling clients, caching.
- **L5**: versioned store, validation and approvals, staged rollout with metric gates, watch-based push, fail-safe SDK, precedence rules.
- **L6**: org-wide change safety, automatic rollback, governance at thousands of teams.
--- nodes
eng|Engineers (UI / API)|client|0|40|Propose and approve changes.
pipe|Change pipeline|service|190|40|Validate, approve, stage, rollback.
store|Versioned config store|db|400|40|Raft-backed; change log.
watch|Watch / distribution|service|400|180|Streams deltas by version.
svc|Services (SDK cache)|client|190|300|Local evaluation; disk snapshot.
cdn|CDN snapshots|edge|620|180|Signed snapshots for apps.
apps|Client apps|client|620|300|Fetch and cache snapshots.
mon|Health metrics|worker|190|180|Gate rollouts; trigger rollback.
--- edges
eng>pipe|change
pipe>store|new version
store~watch|deltas
watch~svc|push
store~cdn|snapshot
cdn~apps|fetch
svc~mon|errors
mon>pipe|rollback
--- prereqs
safe-deploys, consensus-raft, strategy-template
--- paths
- [deep] Stop bad config from causing outages :: Schemas, review, canary with metric gates, automatic rollback.
- [deep] Propagate in seconds :: Versioned watch streams; CDN for clients.
- [failure] Config service down :: SDK uses last known good and defaults.
- [deep] Resolve overrides :: Most specific scope wins; explainable.
- [variation] Secrets :: Separate secret manager with rotation.

=== d-drm-license
title: Playback licensing service (DRM keys at 99.99% availability)
topic: security
tier: 3
est: 45
extra: true
prompt: Design the service that lets a streaming app play protected video: before playback, the player requests a licence (the decryption key plus rules), the service checks the member's entitlement, device and concurrency limits, and returns a licence within ~100 ms, globally, at 99.99% availability, especially when a hit show launches.
--- words
- **DRM (digital rights management)**: technology that keeps video encrypted so only authorised players can decrypt it (Widevine, FairPlay, PlayReady).
- **Licence**: a message with the content key, encrypted for the device's secure module, plus rules (expiry, resolution limit).
- **Entitlement**: whether this member's plan allows this title, in this country, on this device.
- **Concurrent stream limit**: how many screens may play at once for one account.
--- flow
1. **0–5**: requirements: licence request flow, entitlements, device limits, offline downloads, availability target.
2. **5–10**: estimates: 10 M concurrent streams at peak, a licence per play plus renewals.
3. **10–20**: licence API, entitlement checks, key store, DRM vendor modules, multi-region.
4. **20–35**: availability (multi-region active-active, graceful degradation), key security, concurrency counting, launch spikes.
5. **35–45**: monitoring, fraud, failures.
--- req
**Functional**: issue licences for a title to an authenticated member's device; enforce plan (HD/4K), region rights, device type, concurrent streams; renewals during long sessions; offline download licences with expiry.

**Non-functional**: 99.99% availability (playback must start); p99 ~100 ms; keys never exposed; burst handling when a show launches (5–10× normal).
--- est
- 10 M concurrent streams; a licence at play start and renewals every ~10 minutes → ~20 k licences/s average, 100 k/s at a launch spike.
- Content keys: a few per title (per resolution) × 20 k titles: small; held in HSM-backed key stores.
--- api
- Player: `POST /license {drmType, challenge, titleId, deviceInfo, sessionToken}` → licence blob
- `POST /playback/heartbeat {sessionId}` (concurrency tracking)
--- hl
1. The player gets a **playback manifest** and a session token from the playback service, then sends a DRM **challenge** to the **licence service** (stateless, in every region).
2. Licence service checks **entitlements** (member plan, region, title rights) from a replicated cache, and **concurrency** (active sessions for the account) from a fast store.
3. It fetches the content key from the **key service** (keys encrypted at rest, decrypted in an HSM or secure enclave), and builds the licence with the DRM vendor module for that device's DRM type.
4. Sessions send heartbeats; licences are short-lived and renewed.
5. Deployed **active-active in several regions** behind global load balancing; each region can serve everyone.
--- deep
**1. Four nines**: stateless licence servers in multiple regions; dependencies (entitlements, keys) replicated per region; no synchronous cross-region calls; regional failover through DNS/anycast; load shedding of non-critical work (analytics) before licences.

**2. Degradation**: if the concurrency store is down, allow playback (fail open) with logging rather than block everyone; if entitlements cache is stale, trust it for minutes. Decide per check which way to fail.

**3. Launch spikes**: pre-scale before known launches; cache entitlement and key lookups for the launching title; renewals can be stretched temporarily.

**4. Key security**: keys never in logs or plain memory outside the secure module; access audited; separate keys per resolution so a leaked HD key doesn't expose 4K.

**5. Concurrency limits**: per-account session counter with TTL refreshed by heartbeats (like presence); counted per region with eventual merge, tolerant of brief overshoot.
--- wrap
**Failures**: one region down → others absorb; key service hiccup → short-lived cached keys; DRM vendor module bug → per-device-type canary deploys. **Monitoring**: licence success rate by device and region, p99 latency, play-start failures.
--- variants
Q: Offline downloads.
A: Persistent licences with expiry and download count limits; renewal when online.
Q: Live sports.
A: Key rotation during the event; licence requests spike at kick-off.
Q: Ad-supported tier.
A: Entitlement includes plan rules (resolution, downloads).
--- steer
Q: How do you reach 99.99%?
A: Stateless multi-region active-active, regional replicas of dependencies, no cross-region sync calls, load shedding.
Q: The concurrency store is down.
A: Fail open for playback, with logging; it's cheaper than blocking members.
Q: How are content keys protected?
A: HSM / secure enclave, per-resolution keys, audit, never logged.
Q: A huge show launches at 8 pm.
A: Pre-scale, warm caches for that title, temporary renewal stretching.
--- pitfalls
- A single region or a cross-region dependency on the play path
- Failing closed on non-critical checks
- Keys in application logs or plain storage
- No plan for launch spikes
--- level
- **L4**: licence API checking subscription and returning a key.
- **L5**: entitlement and concurrency checks, key service with HSM, short-lived licences with renewal, multi-region active-active, failure modes per check.
- **L6**: four-nines engineering (error budgets, degradation policies), per-device DRM complexity, launch readiness.
--- nodes
player|Player (device DRM)|client|0|150|Sends challenge; plays.
glb|Global load balancer|edge|190|150|Routes to the nearest healthy region.
lic|Licence service (stateless)|service|400|150|Builds licences per DRM type.
ent|Entitlements cache|cache|400|20|Plan, region, title rights.
conc|Session / concurrency store|cache|620|20|TTL sessions per account.
keys|Key service (HSM)|store|620|150|Content keys, audited.
pb|Playback service|service|190|290|Manifests and session tokens.
mon|Play-start monitoring|worker|620|290|Success rate by device and region.
--- edges
player>pb|start playback
player>glb|licence request
glb>lic|route
lic>ent|entitled?
lic>conc|session count
lic>keys|content key
lic~mon|results
--- prereqs
encryption, region-topologies, slos
--- paths
- [deep] Reach 99.99% availability :: Multi-region active-active; local replicas; no cross-region calls; shedding.
- [deep] Decide fail open vs closed :: Per check: concurrency fail open, entitlement cached, keys must succeed.
- [deep] Protect content keys :: HSM, per-resolution keys, audit.
- [failure] A whole region fails during a launch :: Global LB shifts; others pre-scaled.
- [variation] Offline downloads :: Persistent licences with expiry and limits.

=== d-realtime-dashboard
title: Real-time admin dashboard (frontend system design)
topic: networking
tier: 2
est: 45
extra: true
prompt: Design the frontend and its backend contract for a content-management dashboard used by thousands of editors: a list of 100,000 items with filters, live updates when others edit, per-user access control, and fast performance on modest laptops.
--- words
- **Polling vs WebSockets**: asking the server repeatedly for changes vs keeping a connection open so the server can push.
- **List virtualisation (windowing)**: rendering only the rows visible on screen.
- **Optimistic update**: showing a change immediately in the UI before the server confirms, undoing on failure.
- **BFF (backend for frontend)**: a small server layer shaped for one UI's needs.
--- flow
1. **0–5**: requirements: views, filters, live updates, editing, permissions, performance targets.
2. **5–10**: estimates: 100 k items, thousands of concurrent editors, change rate.
3. **10–20**: component architecture, data fetching (pagination, caching), state management.
4. **20–35**: live updates (WebSockets vs polling vs SSE), rendering 100 k rows, conflicts, access control in UI and API.
5. **35–45**: performance budgets, accessibility, error states, testing.
--- req
**Functional**: table of content items with search, filters, sorting; detail and edit panes; see others' edits live; presence ("Asha is editing"); bulk actions; access control (who sees and edits what).

**Non-functional**: first load < 2 s on a mid laptop; interactions < 100 ms; updates visible within ~1–2 s; works on flaky networks.
--- est
- 100 k items: never ship them all; pages of 50–100 rows; server-side filtering and sorting.
- Changes: maybe 50/s across the system, but each user cares about the visible rows and open item.
--- api
- `GET /items?filter&sort&cursor&limit=100` → rows + next cursor
- `PATCH /items/{id} {fields, version}` → updated item or 409 conflict
- WebSocket: `subscribe({view: filterHash} | {item: id})` → `itemChanged {id, version, fields}`, presence events
--- hl
1. **Frontend**: a shell with routes (list, detail); a data layer (query cache like React Query) keyed by request; normalised entity cache by item id so a change updates the row and the detail pane together.
2. **List**: server-side pagination with cursors; a virtualised table renders ~40 visible rows; infinite scroll fetches next pages.
3. **Live updates**: one WebSocket per tab to a **real-time gateway**; the client subscribes to the current view and the open item; the server pushes small change events; the client patches its cache (fetching the full item if needed).
4. **Editing**: optimistic update with version numbers; on 409 conflict, show a merge or reload prompt.
5. **Access control**: the API enforces permissions; the UI hides or disables actions based on capabilities returned with data (never trust the UI).
6. A **BFF** aggregates calls and shapes payloads for the dashboard.
--- deep
**1. Polling vs WebSockets vs SSE**: polling is simple but wasteful and laggy; SSE is one-way push over HTTP (simple, good through proxies); WebSockets are two-way (presence, typing). For thousands of editors with presence, WebSockets via a gateway; fall back to polling when blocked.

**2. Rendering 100 k rows**: virtualisation keeps DOM nodes ~constant; memoised rows; avoid re-rendering the whole table on one change (entity-level subscriptions).

**3. Consistency**: version numbers on items; out-of-order events ignored if older than the cache; reconnect resyncs by fetching the current page.

**4. Performance budget**: code-split routes, lazy-load heavy editors, cache API responses, prefetch on hover.

**5. Access control**: capabilities per item from the API; the gateway only pushes events for items the user can see.
--- wrap
**Failures**: socket drops → exponential reconnect, show "offline" banner, resync on reconnect; API errors → retries with user-visible states. **Monitoring**: Web Vitals, error rates, socket connection counts. **Testing**: component tests, contract tests with the BFF, load tests on the gateway.
--- variants
Q: Collaborative editing of the same document.
A: Operational transforms or CRDTs (see the collaborative editor design).
Q: Mobile app version.
A: Push notifications for important changes; smaller pages; offline cache.
Q: Analytics charts on the dashboard.
A: Pre-aggregated endpoints; streaming updates only for key numbers.
--- steer
Q: Polling or WebSockets?
A: WebSockets via a gateway for push and presence; SSE or polling as fallbacks.
Q: The list has 100,000 rows.
A: Server-side pagination with cursors and a virtualised table.
Q: Two editors save at once.
A: Versioned PATCH; 409 on conflict; merge or reload.
Q: Where is access enforced?
A: In the API and gateway; the UI only reflects capabilities.
--- pitfalls
- Loading all rows into the browser
- Polling every second for everything
- Trusting UI-only permission checks
- Ignoring out-of-order and reconnect states
--- level
- **L4**: paginated table, edit forms, polling.
- **L5**: normalised cache, virtualisation, WebSocket subscriptions per view, optimistic updates with versions, API-enforced capabilities, performance budget.
- **L6**: real-time gateway scaling, offline-first behaviour, design system and accessibility at scale.
--- nodes
ui|Dashboard (SPA)|client|0|150|Virtualised table; entity cache.
bff|BFF / API|service|220|80|Paginated queries; versioned edits; capabilities.
rt|Real-time gateway|edge|220|260|WebSockets; view and item subscriptions.
svc|Content service|service|440|80|Source of truth; permissions.
db|Content DB|db|640|80|Items with versions.
bus|Change events|queue|440|260|Item changed events.
--- edges
ui>bff|fetch pages, PATCH
bff>svc|queries
svc>db|read / write
svc~bus|changed
bus~rt|fan out
rt>ui|push changes
--- prereqs
realtime-push, api-design
--- paths
- [deep] Push live updates :: WebSocket gateway; subscribe to view and item; patch cache.
  - Corporate proxy blocks WebSockets :: SSE or polling fallback.
- [deep] Render 100 k rows fast :: Server pagination + virtualisation + memoised rows.
- [deep] Handle edit conflicts :: Versions, 409, merge or reload.
- [failure] The socket keeps dropping :: Backoff reconnect, offline banner, resync.
- [deep] Enforce access :: API and gateway checks; UI reflects capabilities.

=== d-tagging
title: Tagging content across products (Atlassian-style)
topic: storage-search
tier: 2
est: 45
extra: true
prompt: Design a tagging service shared by several products (issue tracker, wiki, code host): users add tags to any piece of content, see all content with a tag across products, get tag suggestions, and see popular tags, while each product keeps its own permissions.
--- words
- **Tag**: a short label (like `payments` or `q4-launch`) attached to content.
- **Content reference**: a pointer to an item in another product (product, type, id), not a copy.
- **Fan-in query**: "everything with tag X" across many products.
- **Permission filtering**: showing only items the viewer may see.
--- flow
1. **0–5**: requirements: add/remove tags, browse by tag, suggestions, popular tags, cross-product.
2. **5–10**: estimates: 100 M content items, 1 B tag links, multi-tenant.
3. **10–20**: tags and links model, APIs, product integration.
4. **20–35**: querying by tag at scale, permission filtering across products, counts and trending, consistency with deletions.
5. **35–45**: multi-tenancy, failures, abuse.
--- req
**Functional**: add or remove tags on any content (via each product's UI); list content by tag across products; tag autocomplete; tag counts and popular tags; rename or merge tags (admins).

**Non-functional**: tag pages load fast (~300 ms); respect each product's permissions; tenant isolation; deleted content disappears from tag pages.
--- est
- 1 B (tag, content) links × ~60 B ≈ 60 GB + indexes.
- Writes: ~1 k tags/s; reads: 10 k tag-page views/s; autocomplete 20 k/s.
--- api
- `POST /tags/{tenant}/links {tag, contentRef}`; `DELETE ...`
- `GET /tags/{tenant}/{tag}/content?cursor` (permission-filtered)
- `GET /tags/{tenant}/suggest?prefix=pay`; `GET /tags/{tenant}/popular`
--- hl
1. **Tag service** stores `tag(tenant, id, name)` and `link(tenant, tag_id, content_ref, created_at)` with indexes both ways (tag → content, content → tags), partitioned by tenant.
2. Products call the service when users tag; products send **content events** (deleted, moved, permission changed) to keep links clean.
3. **Tag page**: fetch candidate content refs by tag (newest first, paginated), then **filter by permissions** by calling each product's batch permission API (or a shared authorisation service), and hydrate titles from products.
4. **Autocomplete**: a per-tenant prefix index (trie or search index) ranked by usage.
5. **Popular tags**: counts per tag updated via streaming aggregation; top-k per tenant.
--- deep
**1. Permission filtering**: post-filtering can return empty pages if most items are hidden: over-fetch and batch permission checks; for big tenants, keep a permission-aware search index (documents carry access lists) to filter at query time.

**2. Hot tags**: a tag on millions of items: paginate by time cursor; cache first pages; counts precomputed.

**3. Consistency with deletions**: content events remove links asynchronously; a tag page also drops refs that fail to hydrate (deleted).

**4. Rename and merge**: tags have ids; names are attributes; merging rewrites links in the background while reads union both ids.

**5. Multi-tenancy**: partition by tenant; per-tenant rate limits; noisy tenants isolated.
--- wrap
**Failures**: a product's permission API is down → hide its items (fail closed for privacy) with a notice; event lag → stale links filtered at hydrate time. **Monitoring**: tag page latency, filtered-out ratio, event lag.
--- variants
Q: Tags with hierarchy (`team/payments`).
A: Store paths; prefix queries; inherit counts.
Q: Auto-tagging with ML.
A: Suggest tags from content embeddings; users confirm.
Q: A file-tagging feature inside one product (coding round).
A: In-memory maps tag → set of files and file → set of tags; queries by AND/OR of tags.
--- steer
Q: How do you list everything tagged X across products?
A: Link table indexed by tag; paginate; permission filter; hydrate.
Q: Most items on the page are private.
A: Over-fetch and batch checks; or a permission-aware index.
Q: A tag is renamed.
A: Ids with name attribute; merges rewritten in the background.
Q: Content is deleted.
A: Content events remove links; hydration drops missing items.
--- pitfalls
- Copying content into the tag service
- Ignoring product permissions
- Tags keyed by name instead of id
- No pagination for huge tags
--- level
- **L4**: tags and links tables, list by tag.
- **L5**: two-way indexes per tenant, permission filtering strategies, autocomplete index, streaming counts, event-driven cleanup.
- **L6**: permission-aware search for big tenants, tenant isolation, ML suggestions.
--- nodes
prod|Products (Jira, Confluence…)|client|0|150|Tag UI; content events; permission APIs.
tag|Tag service|service|220|150|Links, tags, queries.
db|Tags + links DB (by tenant)|db|440|150|Indexes tag→content and content→tag.
ac|Autocomplete index|cache|440|20|Prefixes ranked by usage.
cnt|Counts / popular|worker|440|290|Streaming aggregation.
authz|Permission checks|service|640|150|Batch checks per product.
ev|Content events|queue|220|290|Deleted, moved, permission changes.
--- edges
prod>tag|add / remove / query
tag>db|links
tag>ac|suggest
tag>authz|filter
prod~ev|content events
ev~tag|clean links
db~cnt|link events
--- prereqs
data-modeling, inverted-index, authz
--- paths
- [deep] Query by tag across products :: Link index by tag; paginate; permission filter; hydrate.
  - Most results are private :: Over-fetch, batch checks, or permission-aware index.
- [deep] Autocomplete tags :: Per-tenant prefix index ranked by usage.
- [failure] A product's permission API is down :: Hide its items; notice.
- [variation] File tag system in a coding round :: Two in-memory maps; AND/OR queries.

=== d-big-table-viewer
title: Browsing millions of records in a web UI (pagination, search, export)
topic: databases
tier: 2
est: 45
extra: true
prompt: Design a system that lets users of a financial app browse, filter, sort and export their transaction history, which can be millions of records per business account, from a web UI that stays fast.
--- words
- **Offset pagination**: "skip 10,000 rows, take 50" (slow at depth, unstable with inserts).
- **Cursor (keyset) pagination**: "rows after this (timestamp, id)" (fast and stable).
- **Composite index**: an index on several columns in order (account, created_at, id).
- **Async export**: a background job that builds a file and notifies the user.
--- flow
1. **0–5**: requirements: filters, sorting, page size, search, export, freshness.
2. **5–10**: estimates: 50 M records for the biggest account; thousands of concurrent viewers.
3. **10–20**: API with cursors, indexes, read replicas.
4. **20–35**: deep pagination, flexible filters and sorting (search index), exports of millions, consistency.
5. **35–45**: UI (virtualised table), caching, failures.
--- req
**Functional**: list transactions with filters (date range, amount, status, counterparty), sort by date or amount, free-text search, jump to date, export CSV/Excel of the full filtered set.

**Non-functional**: first page < 300 ms even for 50 M-row accounts; scrolling deep stays fast; exports don't hurt the primary database.
--- est
- Biggest account 50 M rows × 300 B = 15 GB; total across accounts many TB, partitioned by account.
- Reads: 5 k pages/s; exports: hundreds per hour, some with millions of rows.
--- api
- `GET /accounts/{id}/transactions?from&to&status&minAmount&sort=created_at:desc&limit=100&cursor=...`
- `GET /accounts/{id}/transactions/search?q=...`
- `POST /exports {filters, format}` → exportId; `GET /exports/{id}` → status, download URL
--- hl
1. **Primary store** partitioned by account; index `(account_id, created_at DESC, id)` and a few more for common filters.
2. **Read API** uses keyset pagination: `WHERE account_id = ? AND (created_at, id) < (?, ?) ORDER BY created_at DESC, id DESC LIMIT 100`; served from **read replicas**.
3. Rich filters, amount sorts and text search go to a **search index** (Elasticsearch-style) fed by change data capture, with search-after cursors.
4. **Exports**: an async job streams the filtered set from a replica or snapshot, writes the file to object storage in chunks, and notifies with a signed download link.
5. **UI**: virtualised table with infinite scroll; filters change the query and reset the cursor.
--- deep
**1. Why offset fails**: `OFFSET 1,000,000` reads and throws away a million rows; results shift when new rows arrive. Keyset cursors use the index directly and are stable.

**2. Sorting by arbitrary columns**: each sort needs a matching index; limit the sortable columns, or use the search index for flexible sorts.

**3. Totals and counts**: exact counts on 50 M rows are slow: show approximate counts or cached aggregates per day.

**4. Exports**: stream, never load into memory; chunk to object storage; rate-limit per account; resumable.

**5. Freshness**: replicas lag slightly; show recent transactions from the primary for the first page if necessary; search index lags seconds (CDC).
--- wrap
**Failures**: replica lag spikes → route to primary for small queries; export job fails → resume from last chunk. **Monitoring**: p95 page latency by account size, export durations, index lag.
--- variants
Q: Jump to a specific date.
A: A cursor built from the date (created_at < date) is just another keyset query.
Q: Group by month with sums.
A: Pre-aggregated tables updated incrementally; not computed on the fly.
Q: Real-time new rows appearing at the top.
A: Push "new rows available" notices; user clicks to refresh.
--- steer
Q: Users scroll to page 10,000.
A: Keyset cursors on an index, not OFFSET.
Q: Filter by amount and sort by counterparty.
A: Search index for flexible queries; limited indexes in the database.
Q: Export 5 million rows.
A: Async streaming job to object storage, notify with a link.
Q: Show the total count.
A: Approximate or pre-aggregated counts.
--- pitfalls
- OFFSET pagination at depth
- Exports built in memory on the request path
- Exact COUNT(*) on huge tables per page load
- Indexes for every possible sort
--- level
- **L4**: paginated API with indexes.
- **L5**: keyset cursors, replicas, search index via CDC, async streamed exports, approximate counts, virtualised UI.
- **L6**: per-account partitioning strategy, cost of indexes vs flexibility, SLA per account size.
--- nodes
ui|Web UI (virtualised)|client|0|150|Filters, infinite scroll, exports.
api|Transactions API|service|200|150|Keyset queries; routes search.
rep|Read replicas|db|420|40|Index (account, created_at, id).
prim|Primary DB (by account)|db|420|150|Writes; source of truth.
srch|Search index|store|420|290|Flexible filters and text.
cdc|Change data capture|queue|620|200|Feeds the search index.
exp|Export jobs|worker|200|300|Stream to object storage; notify.
obj|Object storage|store|620|300|Export files.
--- edges
ui>api|page / search
api>rep|keyset query
api>srch|search
prim~cdc|changes
cdc~srch|index
prim~rep|replicate
ui>exp|export
exp>rep|stream rows
exp>obj|write file
--- prereqs
db-indexes, cdc
--- paths
- [deep] Page through millions of rows :: Keyset cursors on a composite index; replicas.
- [deep] Flexible filters and search :: Search index fed by CDC; search-after cursors.
- [deep] Export everything :: Async streaming job, chunked to object storage, signed link.
- [failure] Replicas lag :: Primary for first page; show freshness.
- [variation] Monthly totals :: Pre-aggregated incremental tables.
