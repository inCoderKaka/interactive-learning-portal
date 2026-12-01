=== d-ml-indoor-nav
title: Design an app that helps blind people navigate indoors
topic: ai-multimodal
tier: 3
est: 45
extra: true
prompt: Design an ML-powered phone app that helps blind and low-vision people navigate inside buildings (stations, malls, offices): it should know where the user is, guide them to a destination with audio and haptics, and warn about obstacles in real time, working with no GPS indoors and often poor connectivity.
--- words
- **Visual positioning**: estimating where you are by matching what the camera sees to a stored map of the place.
- **Obstacle detection**: finding things in the path (people, poles, stairs) from camera frames.
- **On-device model**: a model running on the phone itself (fast, private, works offline).
- **False negative**: missing an obstacle that is there (the dangerous error here).
--- flow
1. **0–5, framing**: users, safety, what "success" means (reach destination, no collisions), constraints (latency, battery, privacy, offline).
2. **5–12, data**: indoor maps, labelled obstacle images, positioning signals (Wi-Fi, BLE beacons, IMU, camera).
3. **12–25, models**: localisation (sensor fusion + visual positioning), obstacle detection and depth, path planning, guidance policy.
4. **25–35, evaluation**: offline metrics weighted for safety, then supervised field trials with blind testers.
5. **35–45, serving and deep dives**: on-device inference budget, fallbacks, accessibility of the interface itself.
--- frame
**Goal**: get the user from A to B safely and confidently. **Primary metrics**: task success rate, collisions or near misses per km (must be ~0), time to destination, user confidence ratings. **Guardrails**: battery drain, latency of warnings (< 200 ms), false-alarm rate (too many warnings and users turn the app off).

**ML tasks**: (1) indoor localisation (regression of position + heading), (2) obstacle detection with distance (detection + depth), (3) optional: sign and text reading (room numbers), (4) guidance as a planning problem over a map graph.

**Constraints**: must work offline, on-device for privacy (camera frames of public spaces), on mid-range phones.
--- data
- **Maps**: venue floor plans converted to walkable graphs (corridors, doors, stairs, lifts); partner venues provide plans; crowdsourced refinements.
- **Positioning**: Wi-Fi and BLE beacon fingerprints collected per venue, IMU traces (steps, turns), and a visual map (keyframes + features) built by scanning the venue.
- **Obstacles**: labelled images and video from chest/hand-held cameras indoors (people, poles, open doors, stairs down, wet-floor signs), with depth from phone depth sensors where available. Hard negatives: posters of people, reflections.
- **Label quality**: safety-critical classes (stairs down) get double annotation and audits.
- **Privacy**: blur faces in collected data; consent; on-device processing in production.
--- model
- **Localisation**: sensor fusion (a particle or Kalman filter) combining step counting and heading from the IMU, Wi-Fi/BLE fingerprints, and periodic **visual positioning** (match camera keyframes to the venue map) to correct drift.
- **Obstacle detection**: a small, quantised detector (MobileNet/YOLO-style) on camera frames at 10–15 fps plus monocular depth or LiDAR depth; output "obstacle, direction, distance".
- **Path planning**: shortest accessible path (avoid stairs if asked) on the walkable graph (A*), re-planned as position updates.
- **Guidance**: rules + learned timing for when to speak ("in 5 metres, turn left"), haptic patterns for direction, prioritising safety warnings over navigation.
--- eval
- **Offline**: localisation error (metres, p90) per venue; detection recall per safety class at fixed false-alarm rates (optimise recall for stairs-down and moving people); end-to-end latency on target phones.
- **Simulation and replay**: replay recorded walks to test guidance timing.
- **Field trials**: supervised sessions with blind and low-vision testers; measure task success, interventions by the supervisor, subjective confidence; iterate with them (co-design).
- **Monitoring**: opt-in anonymous telemetry: reroutes, warnings per minute, user-reported misses.
--- serve
- Everything safety-critical **on device**: quantised models (int8) with a battery budget; camera at lower resolution and frame rate when the path is clear.
- **Venue packs** (map graph, fingerprints, visual map) downloaded before arrival; small enough for mobile.
- **Fallbacks**: if localisation confidence drops, tell the user honestly and switch to step-by-step guidance from the last known point or suggest asking for help; never guess silently.
- Interface: screen-reader friendly, audio + haptics, minimal speech.
--- deep
**1. Safety-weighted errors**: a missed stair is far worse than a false warning; set class-specific thresholds; ensemble depth sensors and models for stairs; test in many lighting conditions.

**2. Drift**: IMU dead reckoning drifts metres per minute; periodic visual positioning and beacon fixes reset it; the particle filter keeps uncertainty explicit.

**3. Venue coverage**: start with partner venues (transit hubs); crowdsourced mapping with sighted volunteers later.

**4. Latency and battery**: obstacle path at 10+ fps under 200 ms; dynamic frame rate; NPU acceleration.

**5. Responsible design**: involve blind users from the start; explain limitations; never replace a cane or guide dog, complement them.
--- variants
Q: Outdoor navigation too.
A: GPS plus map matching outdoors; hand-off to indoor mode at entrances.
Q: Smart glasses instead of a phone.
A: Head-mounted camera gives a better view; tighter compute and battery budgets.
Q: Read room numbers and signs.
A: On-device OCR on detected sign regions; spoken on request.
--- steer
Q: How do you know where the user is without GPS?
A: Sensor fusion: IMU dead reckoning + Wi-Fi/BLE + visual positioning against a venue map.
Q: Which error matters most?
A: Missing a hazard (stairs down); tune recall per safety class.
Q: Why on-device?
A: Latency, offline use, and privacy of camera frames.
Q: How do you evaluate before launch?
A: Offline safety metrics, replayed walks, supervised field trials with blind testers.
--- pitfalls
- Treating all detection errors equally
- Relying on network calls for warnings
- No honest fallback when localisation is uncertain
- Designing without blind users in the loop
--- level
- **L4**: obstacle detector + navigation on a map.
- **L5**: sensor fusion localisation with visual positioning, safety-weighted evaluation, on-device optimisation, venue packs, fallbacks, field trials.
- **L6**: coverage strategy, partnerships, responsible-AI process, hardware choices.
--- nodes
phone|Phone (camera, IMU, radios)|client|0|150|Sensors; audio and haptics.
loc|Localisation (fusion filter)|service|200|40|IMU + Wi-Fi/BLE + visual fixes.
det|Obstacle detector + depth|service|200|260|Quantised on-device model.
plan|Path planner + guidance|service|420|150|A* on walkable graph; speech timing.
pack|Venue pack (maps, fingerprints)|store|420|20|Downloaded before arrival.
tele|Opt-in telemetry|queue|620|260|Reroutes, misses, warnings.
train|Training + evaluation|worker|620|80|Safety-weighted metrics; field trials.
--- edges
phone>loc|sensors
phone>det|frames
loc>plan|position
det>plan|hazards
pack~loc|maps
plan>phone|audio / haptics
phone~tele|events
tele~train|feedback
train~det|new model
--- prereqs
detection-segmentation, model-serving, classification-metrics
--- paths
- [deep] Locate the user indoors :: Particle/Kalman fusion of IMU, beacons and visual positioning.
  - IMU drift :: Periodic visual and beacon fixes.
- [deep] Detect hazards safely :: Recall-first thresholds per safety class; depth fusion.
- [deep] Evaluate responsibly :: Offline safety metrics, replays, supervised trials with blind testers.
- [failure] Localisation confidence drops :: Tell the user; step-by-step fallback; never guess.
- [variation] Smart glasses :: Better viewpoint; tighter budgets.

=== d-ml-feature-store
title: Design a feature store for ML
topic: ai-production
tier: 3
est: 45
extra: true
prompt: Design a feature store used by many ML teams: define features once, compute them in batch and streaming, serve them online with low latency for real-time models, and produce point-in-time correct training data so models see in training exactly what they will see in serving.
--- words
- **Feature**: an input value for a model (a user's purchases in the last 7 days).
- **Online store**: a fast key-value store serving the latest feature values at prediction time.
- **Offline store**: historical feature values for building training sets.
- **Point-in-time correctness**: training rows only use feature values that existed at the label's timestamp (no peeking into the future).
- **Training–serving skew**: when features are computed differently in training and in serving.
--- flow
1. **0–5, framing**: users (ML teams), feature types (batch, streaming, on-demand), latency needs, scale.
2. **5–12, data**: sources (event logs, databases), feature definitions, entity keys.
3. **12–25, architecture**: registry, transformation pipelines, offline and online stores, serving API.
4. **25–35, deep dives**: point-in-time joins, skew prevention, freshness, backfills.
5. **35–45**: governance, monitoring, cost.
--- frame
**Goal**: let teams build and ship models faster and more safely by reusing correct features. **Success**: time from idea to production model; number of reused features; incidents from skew or leakage (target zero); online p99 latency (< 10 ms).

**Not an ML model itself**: an ML platform system; but evaluation includes model quality impact (offline/online parity).
--- data
- **Sources**: event streams (clicks, orders), databases (user profiles via CDC), batch tables in the warehouse.
- **Entities**: user, item, merchant, session; features keyed by entity id and event time.
- **Definitions**: declarative (SQL or Python transformation, window, entity, owner, freshness SLA), versioned in a **registry**.
- **Volumes**: billions of events/day; thousands of features; online reads 1 M/s.
--- model
**Components (instead of a model)**:
- **Registry**: feature definitions, versions, owners, lineage, documentation.
- **Batch pipelines** (Spark) compute features on schedules into the **offline store** (columnar tables with event-time) and publish latest values to the **online store**.
- **Streaming pipelines** (Flink) compute windowed features (counts in last 10 minutes) and update the online store within seconds; also logged to offline.
- **On-demand features** computed at request time from request data (distance between user and store), using the same code library in training.
- **Online store**: low-latency KV (Redis/Bigtable-style) keyed by entity.
- **Training set builder**: point-in-time join of labels with offline feature history.
--- eval
- **Correctness tests**: point-in-time join tests with synthetic data that would leak if wrong; offline/online parity checks (compute features both ways for sampled entities, compare).
- **Freshness**: lag per feature vs SLA.
- **Model impact**: A/B models using store features vs hand-rolled ones; track skew-related incidents.
--- serve
- `getFeatures(entityIds, featureList)` batched, p99 < 10 ms; co-located with model servers; local caches for hot entities.
- Default values and staleness flags when a feature is missing.
- Logging of served feature values with prediction ids, so training can use **exactly what was served** (log-and-wait) for the most skew-sensitive models.
--- deep
**1. Point-in-time joins**: for each label (entity, timestamp), take the latest feature value with event time ≤ label time (as-of join); handle late-arriving events with watermarks.

**2. Skew**: one transformation definition compiles to both batch and streaming; on-demand features share a library; parity monitoring catches drift.

**3. Backfills**: new features need history: recompute from raw logs over the past N days in batch; mark when online values became available.

**4. Freshness vs cost**: streaming only for features that need seconds; daily batch for slow-changing ones.

**5. Governance**: owners, PII tags and access control, deprecation of unused features, cost attribution per team.
--- variants
Q: Embedding features (user vectors).
A: Store vectors in the online store; nearest-neighbour search lives in a vector index elsewhere.
Q: A small team without streaming.
A: Batch features plus on-demand features; online store fed daily.
Q: Real-time fraud model needing 50 features in 5 ms.
A: Co-located online store, batched reads, precomputed aggregates.
--- steer
Q: What is point-in-time correctness and why does it matter?
A: Use only feature values known at the label time; otherwise training leaks future data and offline metrics lie.
Q: How do you prevent training–serving skew?
A: One definition for batch and streaming, shared on-demand code, logged served features, parity checks.
Q: A feature must be seconds fresh.
A: Streaming pipeline updating the online store.
Q: A new feature needs a year of history.
A: Batch backfill from raw logs.
--- pitfalls
- Joining latest feature values onto old labels (leakage)
- Separate code for training and serving features
- Streaming everything regardless of need
- No ownership or deprecation of features
--- level
- **L4**: offline tables and an online cache of features.
- **L5**: registry, batch + streaming pipelines, online/offline stores, point-in-time joins, parity checks, logged features, backfills.
- **L6**: multi-team governance and cost, embeddings, platform adoption strategy.
--- nodes
src|Event logs + DBs|ext|0|150|Raw events and CDC.
reg|Feature registry|db|200|20|Definitions, versions, owners.
batch|Batch pipelines|worker|200|150|Scheduled feature computation.
stream|Streaming pipelines|worker|200|290|Windowed real-time features.
off|Offline store|store|420|220|Feature history with event time.
on|Online store|cache|420|80|Latest values, p99 < 10 ms.
tsb|Training set builder|worker|620|220|Point-in-time joins with labels.
ms|Model servers|service|620|80|Fetch features; log served values.
--- edges
src~batch|tables
src~stream|events
reg~batch|definitions
reg~stream|definitions
batch>off|history
batch>on|latest
stream>on|updates
stream>off|history
off>tsb|as-of join
ms>on|getFeatures
ms~off|logged features
--- prereqs
feature-engineering, ml-pipelines, validation-leakage
--- paths
- [deep] Point-in-time training data :: As-of joins with event times; watermarks for late events.
- [deep] Prevent skew :: Shared definitions; logged served features; parity checks.
- [deep] Real-time features :: Streaming windows into the online store.
- [failure] A streaming job lags :: Staleness flags, defaults, alerts on freshness SLA.
- [variation] Embedding features :: Vectors in online store; ANN index separately.

=== d-ml-scene-text
title: Design reading text from photos (street signs, licence plates)
topic: ai-cnn
tier: 3
est: 45
extra: true
prompt: Design an ML system that extracts semi-structured text from arbitrary user photos, such as street names on signs, shop names and licence plates, so it can enrich maps and place data, at the scale of hundreds of millions of photos, while protecting privacy.
--- words
- **Scene text recognition**: reading text "in the wild" (photos), unlike scanning clean documents.
- **Text detection**: finding where text is (boxes or polygons).
- **Text recognition**: turning a cropped text region into characters.
- **Character error rate (CER)**: share of characters read wrong.
--- flow
1. **0–5, framing**: the product use (maps enrichment), what text matters, privacy (plates), success metrics.
2. **5–12, data**: labelled photos, synthetic text, multiple scripts.
3. **12–25, models**: detection + recognition (two-stage) vs end-to-end; post-processing with structure (plate formats).
4. **25–35, evaluation**: detection and recognition metrics, end-to-end usefulness for maps.
5. **35–45, serving**: batch pipeline over photos, on-device options, privacy handling.
--- frame
**Goal**: extract useful text (street names, business names, opening hours) to improve maps, and recognise plates only where policy allows (often: detect plates in order to blur them). **Metrics**: end-to-end extraction precision (wrong data on maps is costly) and recall of useful text; CER per script; business metric: map edits accepted, place accuracy.

**Privacy**: plates and faces are personal data: the default use is **detect and blur**, not store.
--- data
- **Real labelled data**: photos with polygons and transcriptions across scripts (Latin, Devanagari, etc.); active learning to pick hard cases (blur, angle, night).
- **Synthetic data**: render text in many fonts onto real backgrounds with perspective, blur and lighting (cheap and huge).
- **Weak labels**: match detected text to known place names nearby (map data) to auto-label.
- **Balance**: scripts and countries proportionally to product needs; rare scripts oversampled.
--- model
- **Detector**: a segmentation-style text detector (DB-net-like) producing polygons, robust to curved and rotated text.
- **Recogniser**: a CNN encoder + transformer (or CTC) decoder over the rectified crop; a script classifier routes to per-script heads.
- **Alternative**: an end-to-end vision-language model reading text directly (simpler pipeline, heavier compute); use for hard cases.
- **Post-processing**: language models and lexicons (street-name dictionaries per city); structured parsers (plate formats, opening hours).
- **Fusion**: multiple photos of the same place vote on the final text with confidences.
--- eval
- **Detection**: precision/recall at IoU thresholds; **recognition**: CER/WER per script; **end-to-end**: F1 of (text, location) pairs.
- **Product eval**: precision of map edits proposed (human review sample); impact on search success for places.
- **Slices**: night, motion blur, angle, script, device type.
--- serve
- **Batch pipeline** over uploaded photos (queue → GPU workers), not real time; results stored with confidence and provenance.
- **Privacy step first**: detect faces and plates and blur them in stored images; plates never stored as text unless a lawful use exists.
- **Human-in-the-loop**: low-confidence or high-impact edits (renaming a street) go to review.
- On-device variant for live camera translation: small quantised models.
--- deep
**1. Two-stage vs end-to-end**: two-stage is modular and debuggable (improve detector or recogniser separately); end-to-end VLMs handle odd layouts but cost more; use a cascade.

**2. Multi-script**: script identification then per-script recognisers, or one multilingual recogniser with a large vocabulary.

**3. Precision for maps**: aggregate across photos and require agreement before editing; compare to existing data; review risky edits.

**4. Privacy**: blur by default; access controls on raw images; retention limits.

**5. Hard cases**: active learning on low-confidence outputs; synthetic augmentation for rare fonts.
--- variants
Q: Real-time translation in the camera app.
A: On-device detection + recognition + translation, latency budget ~100 ms.
Q: Licence plate recognition for parking (lawful use).
A: Fixed cameras, controlled angles; plate-format constraints; strict retention.
Q: Menus and opening hours.
A: Layout understanding and structured parsing.
--- steer
Q: How do you get enough labelled data in many scripts?
A: Synthetic rendering plus real labels and weak labels from map data; active learning.
Q: Two-stage or end-to-end?
A: Two-stage for most, VLM cascade for hard cases.
Q: How do you avoid wrong street names on the map?
A: Multi-photo agreement, confidence thresholds, human review for risky edits.
Q: Privacy of plates and faces.
A: Detect and blur by default; don't store plate text.
--- pitfalls
- Ignoring privacy for plates and faces
- Evaluating only character accuracy, not map impact
- One script only
- Auto-applying low-confidence edits
--- level
- **L4**: OCR model on photos.
- **L5**: detector + recogniser with synthetic data, multi-script handling, lexicon post-processing, multi-photo fusion, privacy blurring, product-level evaluation.
- **L6**: VLM cascades, global data strategy, policy and legal constraints.
--- nodes
up|Photo uploads|client|0|150|User and fleet imagery.
q|Processing queue|queue|190|150|Batch jobs.
priv|Privacy blur (faces, plates)|worker|190|20|Detect and blur first.
det|Text detector|service|400|80|Polygons of text.
rec|Recogniser (per script)|service|400|220|Characters with confidence.
fuse|Fusion + validation|worker|600|150|Agreement across photos; lexicons.
rev|Human review|client|600|290|Risky or low-confidence edits.
maps|Map / place data|db|600|20|Accepted updates.
--- edges
up~q|photos
q>priv|blur
priv>det|images
det>rec|crops
rec>fuse|text
fuse>maps|confident edits
fuse>rev|uncertain
rev>maps|approved
--- prereqs
detection-segmentation, seq2seq-attention, fairness-privacy
--- paths
- [deep] Data for many scripts :: Synthetic text + real + weak labels; active learning.
- [deep] Pipeline choice :: Detector + recogniser; VLM for hard cases.
- [deep] Keep the map correct :: Multi-photo agreement, thresholds, review.
- [failure] A blurry night photo :: Low confidence → discard or review; slice metrics.
- [variation] Live camera translation :: On-device small models.
