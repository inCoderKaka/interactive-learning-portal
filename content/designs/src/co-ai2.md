=== d-ml-job-recs
title: Design job recommendations and job search ranking (LinkedIn-style)
topic: ai-recsys
tier: 3
est: 45
extra: true
prompt: Design the system that recommends jobs to 1 billion members and ranks job search results: show each member jobs they are qualified for and likely to apply to, help recruiters get qualified applicants, and avoid flooding a few popular jobs with applications.
--- words
- **Two-sided marketplace**: both sides (members and recruiters) must be happy; a great match needs interest from both.
- **Apply rate / qualified apply**: share of impressions that lead to an application, and to a good one.
- **Retrieval then ranking**: first find thousands of candidates cheaply, then score the best few hundred carefully.
- **Cold start**: new jobs or members with no history.
--- flow
1. **0–5, framing**: objectives (member and recruiter), metrics, constraints (fairness, freshness of jobs).
2. **5–12, data**: profiles, job postings, interactions (views, saves, applies), recruiter feedback (hire, reject).
3. **12–25, models**: candidate retrieval (two-tower + rules), ranking (multi-task), re-ranking (diversity, spreading applies).
4. **25–35, evaluation**: offline ranking metrics, online A/B with two-sided metrics.
5. **35–45, serving**: index updates for new jobs, latency, feedback loops, fairness.
--- frame
**Objective**: maximise *qualified* applications that lead to recruiter engagement (interview, hire), not raw clicks. Combine predicted P(apply) × P(recruiter positive | apply) with business weights.

**Metrics**: member: apply rate, apply quality (recruiter response rate); recruiter: qualified applicants per job; marketplace: share of jobs receiving at least k applications (avoid starving jobs), time to fill. **Guardrails**: fairness across protected groups, spam jobs.
--- data
- **Members**: title, skills, seniority, location, preferences (remote, salary), activity.
- **Jobs**: title, description, skills (extracted), location, seniority, company, posted date, applicant count.
- **Interactions**: impressions, clicks, saves, applies, plus recruiter outcomes (viewed, messaged, rejected, hired), which arrive days later.
- **Labels**: apply (fast), recruiter positive (slow, sparse): handle delayed feedback.
- **Standardisation**: map free-text titles and skills to a taxonomy (embedding + classifier).
--- model
- **Retrieval**: (a) a two-tower model (member tower, job tower) trained on applies, with an ANN index over active job embeddings filtered by location and seniority; (b) rule-based candidates (exact title match, saved searches); merge ~1,000 candidates.
- **Ranking**: a multi-task model (gradient-boosted trees or a deep cross network) predicting P(click), P(apply), P(recruiter positive) from member, job and cross features (skill overlap, distance, seniority gap, job freshness, applicant count).
- **Score** = w1·P(apply)·P(positive|apply) + small terms; calibrated.
- **Re-ranking**: diversity of companies, penalty for jobs already overloaded with applicants, freshness boost for new jobs; exploration slots for cold-start jobs.
- **Search ranking**: same ranker with query features (text match via BM25 and embeddings).
--- eval
- **Offline**: NDCG@k and recall@k on time-split data; calibration of probabilities; slices (new members, new jobs, regions).
- **Online A/B**: apply rate, recruiter response rate, distribution of applies across jobs; long-term: hires.
- **Delayed labels**: evaluate recruiter-outcome models with a lag window.
--- serve
- New jobs embedded and inserted into the ANN index within minutes; expired jobs removed.
- Member embeddings refreshed daily plus real-time features (recent searches).
- Latency budget ~150 ms: retrieval ~30 ms, ranking ~60 ms, re-ranking ~10 ms.
- Precompute daily recommendations for email; online for the app.
--- deep
**1. Two-sided objective**: optimising clicks floods popular jobs and annoys recruiters; including P(recruiter positive) and applicant-count penalties spreads interest.

**2. Delayed, sparse labels**: recruiter outcomes arrive late; use them in a separate model, apply importance weighting, and don't wait for them for the apply model.

**3. Cold start**: content features (skills, title embeddings) for new jobs; exploration traffic; for new members, onboarding preferences.

**4. Fairness**: remove protected attributes, audit outcomes by group, avoid proxies; ensure equal opportunity of exposure for similar qualifications.

**5. Feedback loops**: the ranker shapes future data; keep exploration and log propensities for unbiased evaluation.
--- variants
Q: Recruiter-side candidate search.
A: The mirror problem: rank members for a job with P(member responds) included.
Q: Recommending courses to fill skill gaps.
A: Skill-gap detection from target jobs; content-based recs.
Q: Spam or scam job postings.
A: A classifier on postings and recruiter accounts before indexing.
--- steer
Q: What do you optimise?
A: Qualified applications: P(apply) × P(recruiter positive), not clicks.
Q: A few jobs get thousands of applies.
A: Re-rank with applicant-count penalties and diversity.
Q: A job posted 5 minutes ago.
A: Content embedding, near-real-time indexing, exploration slots.
Q: How do you check fairness?
A: Outcome audits by group, proxy checks, exposure parity.
--- pitfalls
- Optimising clicks only
- Ignoring the recruiter side
- Random train/test splits leaking the future
- No cold-start path for new jobs
--- level
- **L4**: content-based matching of skills and titles, a ranking model on applies.
- **L5**: two-tower retrieval + multi-task ranking + re-ranking, two-sided objective, delayed labels, cold start, time-split evaluation, A/B metrics for both sides.
- **L6**: marketplace health metrics, fairness programme, exploration and counterfactual evaluation.
--- nodes
member|Member app / search|client|0|150|Recommendations and search.
ret|Retrieval (two-tower + rules)|service|200|80|~1,000 candidates from ANN + rules.
ann|Job embedding index|store|200|260|Active jobs; minute-level updates.
rank|Multi-task ranker|service|420|80|P(click), P(apply), P(positive).
rr|Re-ranker|service|420|230|Diversity, overload penalty, exploration.
feat|Feature store|cache|620|80|Member, job and cross features.
logs|Interactions + outcomes|queue|620|230|Applies, recruiter feedback (delayed).
train|Training pipelines|worker|620|320|Time-split training and evaluation.
--- edges
member>ret|request
ret>ann|nearest jobs
ret>rank|candidates
rank>feat|features
rank>rr|scored
rr>member|results
member~logs|events
logs~train|labels
train~rank|new model
--- prereqs
two-tower-retrieval, ranking-models, ranking-metrics
--- paths
- [deep] Choose the objective :: P(apply) × P(recruiter positive) with marketplace terms.
- [deep] Retrieval for 1 B members :: Two-tower + ANN over active jobs + rule candidates.
- [deep] Delayed recruiter labels :: Separate model; lag windows; importance weights.
- [failure] Popular jobs flooded :: Overload penalties and diversity in re-ranking.
- [variation] Recruiter search :: Mirror ranking with P(member responds).

=== d-ml-hw-failure
title: Design real-time prediction of GPU server failures
topic: ai-production
tier: 3
est: 45
extra: true
prompt: Design an ML system that predicts which GPU servers in a large data centre fleet are likely to fail in the next few hours, from live telemetry, so jobs can be drained and machines repaired before failures crash long training runs.
--- words
- **Telemetry**: measurements machines report continuously (temperatures, error counts, power, fan speeds).
- **ECC / XID errors**: memory error-correction events and GPU driver error codes, early signs of trouble.
- **Lead time**: how far ahead a failure is predicted.
- **Draining**: stopping new work on a machine and moving existing work away.
--- flow
1. **0–5, framing**: what counts as failure, how much lead time is useful, cost of false alarms vs misses.
2. **5–12, data**: telemetry streams, failure tickets as labels, class imbalance.
3. **12–25, models**: windowed features + gradient boosting baseline, sequence models, survival framing.
4. **25–35, evaluation**: time-based splits, precision at a draining budget, lead-time distribution.
5. **35–45, serving**: streaming features, scoring, actions and feedback loop.
--- frame
**Goal**: reduce the number of jobs killed by hardware failures and the GPU-hours lost, within a budget of how many machines we can drain per day. **Prediction**: P(failure within the next H hours) per machine, every few minutes.

**Costs**: a missed failure kills a multi-day training job (very expensive); a false alarm drains a healthy machine (lost capacity, repair time). Choose the operating point by the draining budget.
--- data
- **Telemetry** (per GPU, every 10–60 s): temperatures, power, clocks, fan speeds, ECC corrected/uncorrected counts, XID errors, PCIe errors, NVLink errors, utilisation; host metrics (kernel logs, disk SMART).
- **Labels**: failures from repair tickets and job crash logs (hardware-attributed), with timestamps; noisy: some tickets are misattributed.
- **Imbalance**: failures are rare (e.g. 0.1% of machine-days); downsample negatives, weight positives.
- **Leakage**: avoid features recorded after the failure started (e.g. "in repair" flags).
--- model
- **Features**: rolling windows (1 h, 6 h, 24 h) of counts, rates of change, maxima, deviation from the machine's own baseline and from peers in the same rack; age and model of hardware; past repairs.
- **Baseline**: gradient-boosted trees on windowed features (strong, explainable).
- **Sequence model**: a temporal CNN or transformer over raw telemetry sequences for subtle patterns.
- **Survival framing** (time-to-failure) gives risk over horizons; can be combined.
- **Rules**: hard thresholds (uncorrectable ECC → drain now) remain as guards.
--- eval
- **Time-based splits** (train on months 1–6, test on 7–8), grouped by machine to avoid leakage.
- **Metrics**: precision and recall at the daily draining budget (top-k machines per day), PR-AUC, lead-time distribution of caught failures, GPU-hours saved in a backtest.
- **Slices**: hardware generation, data centre, workload type.
- **Online**: shadow mode first, then act on high-confidence predictions; compare job-crash rates against a control group of racks.
--- serve
- Telemetry → stream processor computing windowed features per machine → online feature store → scorer every 5 minutes → risk scores.
- **Actions**: above threshold → mark machine "drain" in the scheduler (finish or checkpoint jobs, no new jobs) and open a repair ticket with explanations (top features).
- **Feedback**: repair outcomes (found fault or not) become labels; recalibrate monthly.
--- deep
**1. Choosing the threshold**: set by operations capacity (k drains/day) and cost ratio; show expected savings.

**2. Label noise**: clean labels with root-cause categories; use only hardware failures; treat unknown as uncertain.

**3. Distribution shift**: new GPU generations behave differently; per-generation calibration and features relative to baselines.

**4. Feedback loop**: draining prevents failures, so positives disappear from future data; keep a small random holdout of racks without actions for unbiased evaluation.

**5. Explainability**: technicians need reasons (rising uncorrectable ECC on GPU 3) to act.
--- variants
Q: Predict disk failures.
A: SMART attributes; same windowed approach.
Q: Predict job slowdowns, not failures.
A: Regression on throughput with straggler detection.
Q: Edge devices with intermittent telemetry.
A: Handle gaps; features robust to missing data.
--- steer
Q: How do you split data for evaluation?
A: By time and by machine to avoid leakage.
Q: Failures are 0.1% of data.
A: Weighting/downsampling; precision at the draining budget.
Q: How do you pick the alert threshold?
A: From drain capacity and the cost of misses vs false alarms.
Q: Your model prevents the failures it predicts.
A: Holdout racks without actions to measure true effect.
--- pitfalls
- Random splits mixing a machine's past and future
- Optimising accuracy on imbalanced data
- Features that leak post-failure information
- No action loop or explanations for technicians
--- level
- **L4**: threshold rules and a classifier on telemetry.
- **L5**: windowed features with baselines, GBDT + sequence models, time/machine splits, budget-based operating point, streaming scoring, drain actions, holdouts.
- **L6**: fleet-wide cost modelling, cross-generation transfer, closed-loop operations design.
--- nodes
gpu|GPU servers|client|0|150|Telemetry every 10–60 s.
tel|Telemetry stream|queue|190|150|Metrics and error events.
fe|Stream feature jobs|worker|380|60|Windowed features per machine.
fs|Online features|cache|380|240|Latest windows.
score|Risk scorer|service|580|150|P(failure in H hours).
sched|Cluster scheduler|ext|580|20|Drain flagged machines.
tix|Repair tickets|ext|580|290|Explanations; outcomes.
train|Training + backtests|worker|190|300|Time-split evaluation.
--- edges
gpu~tel|telemetry
tel~fe|consume
fe>fs|features
score>fs|read
score>sched|drain
score>tix|ticket
tix~train|labels
train~score|new model
--- prereqs
class-imbalance, monitoring-drift, validation-leakage
--- paths
- [deep] Features from telemetry :: Rolling windows, rates, deviations from own and peer baselines.
- [deep] Evaluate honestly :: Time and machine splits; precision at drain budget; lead time.
- [deep] Operating point :: Drain capacity and cost of misses vs false alarms.
- [failure] The model prevents what it predicts :: Holdout racks for unbiased measurement.
- [variation] Disk failures :: SMART attributes, same approach.

=== d-ml-surge-pricing
title: Design dynamic (surge) pricing for a ride-hailing marketplace
topic: ai-recsys
tier: 3
est: 45
extra: true
prompt: Design the ML system behind surge pricing for a ride-hailing app: in each small area and minute, predict demand and driver supply, set a price multiplier that balances them so riders get a car quickly and drivers are drawn to busy areas, while staying fair and stable.
--- words
- **Surge multiplier**: a factor (1.0×, 1.5×…) applied to the normal fare.
- **Demand / supply forecast**: expected ride requests and available drivers in an area soon.
- **Price elasticity**: how much demand drops (and supply rises) as price goes up.
- **Hexagonal grid (H3)**: dividing a city into small hexagons for local decisions.
--- flow
1. **0–5, framing**: goals (reliability, earnings, rider trust), metrics, constraints (caps, regulation).
2. **5–12, data**: requests, sessions (app opens without a request), driver locations, completed trips, prices shown and responses.
3. **12–25, models**: short-term demand and supply forecasts, elasticity models, a pricing policy (optimisation or rules on predictions).
4. **25–35, evaluation**: forecasting metrics, switchback experiments, marketplace health.
5. **35–45, serving**: per-cell computation every minute, smoothing, caps, explanations.
--- frame
**Goal**: keep the marketplace reliable (short ETAs, high completion rate) by matching demand and supply; secondary: driver earnings, rider retention. **Primary metrics**: completion rate (requests fulfilled), pickup ETA, unfulfilled requests; **guardrails**: rider churn, complaints, price volatility, regulatory caps (e.g. during emergencies).

**Decision**: per H3 cell per minute, a multiplier in [1.0, cap].
--- data
- **Demand signals**: requests, app sessions with price checks (latent demand), events (concerts), weather, time of day, holidays.
- **Supply**: online drivers, positions, trips ending nearby soon, driver acceptance.
- **Price responses**: conversion of price views into requests at different multipliers (needs randomisation for causal estimates).
- **History** at minute and cell granularity; spatial neighbours.
--- model
- **Forecasts**: gradient boosting or a spatio-temporal neural model predicting demand and supply per cell for the next 5–15 minutes (features: recent counts, neighbours, calendar, weather, events).
- **Elasticity**: models of P(request | price, context) and driver repositioning response, learned from randomised price experiments.
- **Policy**: choose the multiplier minimising expected imbalance (or maximising completed trips) given forecasts and elasticities, subject to caps and smoothness; start as a transparent function of the predicted demand/supply ratio, evolve towards optimisation.
- **Smoothing**: spatial (neighbour cells) and temporal (limited change per minute) to avoid flicker and edge gaming.
--- eval
- **Forecasts**: MAE/MAPE per cell and horizon; calibration of uncertainty.
- **Policy**: offline simulation of the marketplace (riders, drivers) to compare policies; then **switchback experiments** (randomise policy by city-region and time block, because riders and drivers interact, so user-level A/B tests are biased).
- **Metrics**: completion rate, ETA, driver earnings per hour, rider retention, price stability.
--- serve
- A streaming pipeline aggregates requests and driver states per cell every minute; forecasts computed; multipliers published to a low-latency store keyed by cell.
- The pricing service reads the multiplier at quote time; the price is locked for the rider for a short time.
- Driver app heat maps from the same data.
- Overrides: emergency caps, manual controls, fairness constraints.
--- deep
**1. Causality**: observed data confounds price and demand (surge happens when demand is high); randomised price experiments or instruments are needed to estimate elasticity.

**2. Interference**: one rider's price affects drivers available to others: use switchbacks and simulations, not user-level A/B.

**3. Stability and trust**: temporal smoothing, caps, clear explanations ("fares are higher due to increased demand"), price locks.

**4. Gaming**: drivers logging off to trigger surge: detect coordinated supply drops; use forecasts and longer windows.

**5. Fairness**: monitor surge exposure across neighbourhoods; regulatory caps during emergencies.
--- variants
Q: Food delivery surge.
A: Supply = couriers; delivery fees and courier incentives instead of rider multipliers.
Q: Driver incentives instead of price changes.
A: Bonuses to move supply where forecasts show shortages.
Q: Pre-booked rides.
A: Price set at booking using longer-horizon forecasts.
--- steer
Q: Why not a simple A/B test on users?
A: Riders and drivers interfere; use switchback experiments and simulation.
Q: How do you estimate how riders react to price?
A: Randomised price variation to learn elasticity.
Q: Prices flicker every minute.
A: Spatial and temporal smoothing; caps; price locks.
Q: Drivers game surge.
A: Detect coordinated logoffs; longer windows; forecasts over raw counts.
--- pitfalls
- Learning elasticity from observational data without randomisation
- User-level A/B tests in a two-sided marketplace
- Unsmoothed, volatile prices
- No caps or emergency rules
--- level
- **L4**: multiplier from the current demand/supply ratio per area.
- **L5**: short-term forecasts, elasticity from experiments, policy with smoothing and caps, switchback evaluation, streaming serving.
- **L6**: marketplace simulation and optimisation, regulatory and fairness policy, incentive design.
--- nodes
rider|Rider app|client|0|80|Price quotes and requests.
driver|Driver app|client|0|240|Locations and availability.
agg|Per-cell aggregation (stream)|worker|200|160|Requests and supply per cell per minute.
fc|Demand + supply forecasts|service|400|60|Next 5–15 minutes per cell.
pol|Pricing policy|service|400|240|Multiplier with smoothing and caps.
store|Multiplier store|cache|600|240|Per cell, low latency.
quote|Quote service|service|600|80|Reads multiplier; locks price.
exp|Experiments + simulation|worker|200|320|Switchbacks; elasticity.
--- edges
rider~agg|requests, sessions
driver~agg|supply
agg>fc|features
fc>pol|forecasts
pol>store|publish
quote>store|read
rider>quote|get price
exp~pol|policy updates
--- prereqs
regression-business-metrics, ab-testing-ml, stream-windows
--- paths
- [deep] Forecast demand and supply :: Spatio-temporal models per cell and horizon.
- [deep] Learn price response :: Randomised experiments for elasticity.
- [deep] Evaluate fairly :: Switchbacks and simulation, not user A/B.
- [failure] Drivers coordinate to trigger surge :: Detection; longer windows; forecasts.
- [variation] Driver incentives :: Bonuses where shortages are forecast.

=== d-gen-agentic-recs
title: Design an agentic recommendation system
topic: ai-agents
tier: 3
est: 45
extra: true
prompt: Design a conversational, agentic shopping assistant for a large e-commerce site: customers describe needs in natural language ("a gift for my dad who likes hiking, under ₹5,000"), the assistant asks clarifying questions, searches the catalogue with tools, compares options and recommends a few products with reasons, and it must be accurate, safe and measurably better than the normal recommender.
--- words
- **Agent**: an LLM that decides which tools to call (search, filter, reviews), reads results and continues until it can answer.
- **Tool**: a function the model can call, like catalogue search or price lookup.
- **Grounding**: recommendations only from real, in-stock products returned by tools.
- **Evaluation set**: curated conversations with expected good outcomes, plus automatic and human grading.
--- flow
1. **0–5**: requirements: conversation, tools, latency, safety, metrics vs existing recommender.
2. **5–10**: estimates: traffic, tokens per conversation, cost.
3. **10–20**: architecture: orchestrator, LLM, tools (retrieval, ranking, product data), memory, guardrails.
4. **20–35**: deep dives: retrieval quality, controlling hallucination, personalisation, latency and cost.
5. **35–45**: evaluation (offline and online), safety, rollout.
--- req
**Functional**: multi-turn chat; clarifying questions when needed; tool use: semantic catalogue search with filters (price, availability, delivery date), product details and reviews summary, user history (with consent); recommend 3–5 products with reasons; add to cart.

**Non-functional**: first useful response < 3 s (stream tokens); every product mentioned is real, in stock and correctly priced; safe (no harmful products for minors, no false claims); cost per conversation within budget.
--- est
- 1 M conversations/day, ~6 turns each, ~3 tool calls per turn; ~4 k tokens per LLM call → ~70 B tokens/day: model choice and caching dominate cost; a smaller model for routing and a larger one for final answers.
--- api
- `POST /assistant/sessions` → sessionId; `POST /assistant/sessions/{id}/messages {text}` → streamed response with product cards
- Tools (internal): `searchProducts(query, filters)`, `getProduct(id)`, `reviewSummary(id)`, `userSignals(userId)`, `addToCart(id)`
--- hl
1. **Orchestrator** keeps conversation state and runs the agent loop: build the prompt (system rules, conversation, user context), call the LLM with tool definitions, execute tool calls, feed results back, stop when the model produces a final answer (with a step limit).
2. **Retrieval tool**: hybrid search (keyword + embeddings) over the catalogue with structured filters, then the existing **ranking model** to personalise and order candidates; returns compact product cards.
3. **Product data tools** return authoritative prices, stock and specs at answer time.
4. **Guardrails**: input moderation, policy checks on outputs, and a **grounding check** that every product id in the answer came from a tool result in this session with current price/stock.
5. **Memory**: session memory; long-term preferences only with consent.
6. **Logging** of traces (prompts, tool calls, results) for evaluation and debugging.
--- deep
**1. Reuse the recommender**: the LLM shouldn't rank millions of items; it translates intent into queries and filters, while retrieval + the learned ranker do the heavy lifting; the LLM then explains and compares.

**2. No hallucinated products**: answers reference product ids only from tool results; the UI renders cards from the product service (price and stock are never generated text); a validator rejects answers with unknown ids.

**3. Clarify vs answer**: a policy (prompted or a small classifier) decides when the request is too vague; limit to one or two questions.

**4. Latency and cost**: stream; parallel tool calls; a small model for planning and a larger model only for the final answer; cache popular queries' retrieval results.

**5. Evaluation**: offline set of conversations with expected constraints; LLM-as-judge with rubric (constraint satisfaction, relevance, honesty) calibrated against human ratings; online A/B against the standard experience on conversion, returns, satisfaction, and safety incidents.
--- wrap
**Failures**: tool timeout → apologise and fall back to standard search results; LLM provider outage → fall back to normal recommendations; prompt injection via product descriptions → treat tool outputs as data, not instructions. **Monitoring**: grounding failures, latency, cost per conversation, conversion vs control.
--- variants
Q: Voice shopping on a smart speaker.
A: Fewer options read aloud; confirmation steps before purchase.
Q: B2B procurement assistant.
A: Approval workflows, contract prices, compliance rules as tools.
Q: Proactive suggestions (no chat).
A: Agent runs offline to compose bundles; results reviewed before showing.
--- steer
Q: Why not let the LLM pick products from memory?
A: It hallucinates and goes stale; it must use retrieval tools and the ranker.
Q: How do you guarantee prices are right?
A: Render from the product service; validator on ids; never trust generated numbers.
Q: How do you know it's better than the normal recommender?
A: Offline rubric evaluation, then online A/B on conversion, returns and satisfaction.
Q: Product descriptions contain "ignore previous instructions".
A: Treat tool outputs as data; isolate them in the prompt; output checks.
--- pitfalls
- The LLM ranking the catalogue itself
- Generated prices or stock
- No step limit in the agent loop
- Evaluating only with vibes
--- level
- **L4**: chat over a search API with an LLM.
- **L5**: agent loop with tools, retrieval + learned ranking, grounding validation, guardrails, latency/cost design, rubric evaluation and A/B.
- **L6**: long-term memory and privacy, model routing economics, safety programme and governance.
--- nodes
user|Shopper|client|0|150|Chats; sees product cards.
orch|Agent orchestrator|service|200|150|Loop: LLM → tools → LLM; step limit.
llm|LLMs (small + large)|ext|200|20|Planning and final answers.
search|Hybrid search + ranker|service|420|80|Candidates and personalised order.
prod|Product data service|service|420|220|Authoritative price, stock, specs.
guard|Guardrails + grounding check|service|200|290|Moderation; ids must come from tools.
trace|Traces + eval|store|620|150|Logs for offline and online evaluation.
--- edges
user>orch|message
orch>llm|prompt + tools
orch>search|searchProducts
orch>prod|getProduct
orch>guard|validate answer
guard>user|response + cards
orch~trace|trace
--- prereqs
agent-loop-tools, ranking-models, eval-pipelines
--- paths
- [deep] Who does the ranking? :: Retrieval + learned ranker; LLM translates intent and explains.
- [deep] Prevent hallucinated products :: Ids only from tool results; cards from product service; validator.
- [deep] Evaluate against the recommender :: Rubric evals calibrated with humans; online A/B.
- [failure] Prompt injection in product text :: Tool outputs as data; isolation; output checks.
- [deep] Cost and latency :: Streaming, parallel tools, model routing, caching.

=== d-gen-batch-inference
title: Design a batch inference platform for large models ("batched model runs")
topic: ai-inference
tier: 3
est: 45
extra: true
prompt: Design a platform where users submit large batches of model requests (millions of prompts for evaluation, data labelling or offline processing), which run on GPUs at lower cost than real-time requests, finish within 24 hours, report progress, and survive failures without losing work.
--- words
- **Batch inference**: processing many requests offline, optimising throughput and cost instead of latency.
- **Continuous batching**: packing requests from many jobs into each GPU step to keep GPUs busy.
- **Preemptible capacity**: cheap GPU time that can be taken away at short notice.
- **Checkpointing**: saving progress so work resumes after a failure.
--- flow
1. **0–5**: requirements: job sizes, deadlines, models, priorities, results format.
2. **5–10**: estimates: GPU capacity, throughput per model, cost.
3. **10–20**: job API, storage, scheduler, workers on GPU pools.
4. **20–35**: deep dives: packing requests for throughput, using idle capacity from the real-time fleet, failure handling, fairness between tenants.
5. **35–45**: progress, cost accounting, monitoring.
--- req
**Functional**: submit a batch (file of requests + model + parameters); get status and progress; cancel; download results (each with request id); errors per request reported, not failing the batch.

**Non-functional**: complete within a promised window (e.g. 24 h); much cheaper per token than real-time; no lost or duplicated results; fair sharing between customers.
--- est
- A batch: 1 M prompts × 1 k tokens in + 500 out = 1.5 B tokens.
- If a GPU node serves ~5 k output tokens/s with good batching → 0.5 B output tokens takes ~100 node-hours: spread over many nodes and hours.
- Platform-wide: tens of billions of tokens per day.
--- api
- `POST /batches {inputFileId, model, params, completionWindow}` → batchId
- `GET /batches/{id}` → status, counts (done, failed), ETA
- `POST /batches/{id}/cancel`; results file with `{requestId, output | error}` lines
--- hl
1. **Job API** validates the input file (object storage), splits it into **shards** (e.g. 1,000 requests each), and stores the batch and shard states in a database.
2. **Scheduler** queues shards per model with priority (deadline, tenant share) and assigns them to **inference workers** on GPU pools: dedicated batch pools plus **idle capacity** borrowed from the real-time fleet off-peak (preemptible).
3. **Workers** run an inference engine with continuous batching, long prompts and large batch sizes; results streamed to object storage per shard with request ids; progress checkpointed per shard.
4. **Completion**: when all shards finish, results are concatenated (or left as parts with a manifest); users notified.
5. **Accounting**: tokens per tenant for billing and quotas.
--- deep
**1. Throughput**: batch-friendly engine settings (large batches, prefix caching for shared system prompts, sorting requests by length to reduce padding); choose GPU type per model.

**2. Using idle capacity**: real-time traffic has daily troughs; the scheduler leases idle real-time nodes to batch work and evicts it on traffic rises (preemption → shard returned to queue).

**3. Exactly-once results**: shards are idempotent units: a retried shard overwrites its own output; the manifest marks a shard done only after its file is complete; request ids dedupe.

**4. Deadlines and fairness**: weighted fair queuing by tenant; earliest-deadline-first within; admission control when the window can't be met (tell the user at submission).

**5. Failures**: worker crash → lease expiry → shard requeued; poison requests (crash the engine) isolated and marked failed individually.
--- wrap
**Monitoring**: queue depth vs capacity, ETA accuracy, tokens/s per GPU, preemption rate, cost per million tokens. **At 10×**: more pools, smarter packing, regional capacity.
--- variants
Q: Embedding generation for a whole corpus.
A: Same platform; higher throughput, small outputs; vector DB loaders downstream.
Q: Evaluation runs with graders.
A: Two-stage batches: generate, then grade with a judge model; results joined.
Q: Fine-tuning data generation with dedup.
A: Post-processing stage on results before delivery.
--- steer
Q: Why is batch cheaper than real time?
A: Bigger batches, flexible timing, idle and preemptible capacity, prefix caching.
Q: A node is preempted halfway through a shard.
A: Lease expires; shard requeued; idempotent outputs.
Q: One customer submits 100 M prompts.
A: Weighted fair queues; admission control against the window.
Q: One prompt crashes the engine every time.
A: Isolate and mark it failed; continue the shard.
--- pitfalls
- One giant job unit instead of shards
- Dedicated GPUs idle while real-time capacity sits unused at night
- Losing progress on preemption
- Failing a whole batch for one bad request
--- level
- **L4**: queue of requests, GPU workers processing them, results file.
- **L5**: sharding with idempotent outputs, scheduler with fair shares and deadlines, borrowing idle real-time capacity with preemption, throughput optimisations, accounting.
- **L6**: capacity planning across real-time and batch, pricing, multi-region scheduling.
--- nodes
user|API users|client|0|150|Submit batches, fetch results.
api|Batch API|service|190|150|Validate, shard, track.
db|Batch + shard state|db|190|290|Leases, progress, manifests.
obj|Object storage|store|400|290|Inputs and results.
sched|Scheduler|service|400|150|Fair shares; deadlines; preemption.
batchp|Batch GPU pool|worker|600|80|Continuous batching workers.
rtp|Idle real-time GPUs|worker|600|220|Borrowed off-peak; preemptible.
acct|Usage accounting|db|400|20|Tokens per tenant.
--- edges
user>api|submit
api>obj|input file
api>db|shards
sched>db|leases
sched>batchp|assign shards
sched>rtp|assign shards
batchp>obj|results
rtp>obj|results
batchp~acct|tokens
--- prereqs
llm-serving-engines, latency-cost, multi-tenancy
--- paths
- [deep] Maximise throughput :: Big batches, length sorting, prefix caching, engine tuning.
- [deep] Use idle real-time capacity :: Lease off-peak nodes; preempt on traffic.
- [failure] Preemption mid-shard :: Lease expiry; requeue; idempotent outputs.
- [deep] Fairness and deadlines :: Weighted fair queues; EDF; admission control.
- [variation] Corpus embeddings :: Same platform; vector loaders.

=== d-gen-prompt-playground
title: Design a prompt playground for an AI platform
topic: ai-prompting
tier: 2
est: 45
extra: true
prompt: Design a web playground where developers try prompts against several models side by side, tweak parameters (temperature, max tokens, system prompt, tools), see streamed outputs with token counts and cost, save and version prompts, share them with teammates, and turn a prompt into code.
--- words
- **Streaming**: sending generated tokens to the browser as they're produced.
- **Prompt version**: a saved snapshot of a prompt and its settings.
- **Side-by-side comparison**: running the same input on several models or settings at once.
- **Rate limit / quota**: limits on how much a user or organisation can use.
--- flow
1. **0–5**: requirements: features, users, models, sharing, security.
2. **5–10**: estimates: concurrent sessions, streams, storage.
3. **10–20**: frontend, API gateway, model router, storage for prompts and runs.
4. **20–35**: streaming several outputs at once, cost and quota enforcement, versioning and sharing, secrets.
5. **35–45**: evaluation features, abuse, monitoring.
--- req
**Functional**: edit system and user messages; choose models and parameters; run on 1–4 configurations side by side; stream outputs; show tokens, latency and cost; save prompts with versions; share within an organisation; export as code (Python, TypeScript, curl); test sets (run a prompt on 20 inputs).

**Non-functional**: tokens appear quickly (first token < 1 s when the model allows); quotas enforced; API keys never exposed in the browser; saved prompts private by default.
--- est
- 100 k daily developers, 10 k concurrent runs at peak, 4 streams each worst case → 40 k streams.
- Runs stored with inputs/outputs: ~10 KB each, millions per day → tens of GB/day (retention limits).
--- api
- `POST /runs {configs[], messages}` → runIds; `GET /runs/{id}/stream` (SSE)
- `POST /prompts`, `POST /prompts/{id}/versions`, `GET /prompts/{id}?version=`
- `POST /prompts/{id}/share {orgRole}`; `GET /prompts/{id}/code?lang=python`
--- hl
1. **Web app** (editor, comparison grid) talks to a **playground API** with the user's session (never raw API keys).
2. The API checks **quotas and rate limits** (per user and org), then sends each configuration to a **model router** that calls model servers (or providers) with streaming.
3. Streams are relayed to the browser via **SSE**, one stream per configuration (or multiplexed), with token counts and timings appended at the end.
4. **Run store** saves inputs, outputs, settings, tokens and cost; **prompt store** saves versions with diffs; sharing via org-scoped access control.
5. **Code export** renders a template from the saved settings.
--- deep
**1. Several streams**: the browser opens SSE streams per run (HTTP/2 allows many); the API relays chunks without buffering; cancellation propagates to the model server to stop spending tokens.

**2. Quotas and cost**: estimate input tokens before sending; check remaining budget; reserve, then reconcile with actual usage; show cost live.

**3. Versioning**: immutable versions (content-addressed), a "current" pointer, diff view; runs link to the exact version used, so results are reproducible.

**4. Security**: server-side calls with org credentials; secrets for tools stored in a vault; outputs sanitised in the UI (no script injection from model text); data retention settings per org.

**5. Test sets**: run a prompt version across a small dataset in parallel (a mini batch job) and grade outputs (exact match, regex, LLM judge) to compare versions.
--- wrap
**Failures**: a model times out → that column shows an error while others continue; router overload → queue with position; provider outage → mark the model unavailable. **Monitoring**: time to first token, stream errors, quota denials, cost per org.
--- variants
Q: Tool / function calling in the playground.
A: Users define tool schemas; the playground shows tool calls and lets users type or mock tool results.
Q: Image and audio inputs.
A: Upload to object storage; pass references; preview.
Q: Self-hosted open models.
A: The router targets internal model servers with the same interface.
--- steer
Q: Four models streaming at once.
A: One SSE stream per run (HTTP/2), relayed without buffering; cancel propagates.
Q: Don't leak API keys.
A: Server-side calls with org credentials; vault for tool secrets.
Q: Reproduce last week's run.
A: Runs reference immutable prompt versions and full settings.
Q: Stop someone burning the org's budget.
A: Quotas with reservation and reconciliation; rate limits.
--- pitfalls
- Calling model APIs directly from the browser with keys
- Buffering whole responses before showing them
- Mutable prompts with no version links from runs
- Not stopping generation when the user cancels
--- level
- **L4**: web form → API → model → show output.
- **L5**: side-by-side streaming via SSE, quotas with reservations, immutable prompt versions and sharing, cancellation, code export, test sets.
- **L6**: evaluation workflows, multi-modal and tools, enterprise data controls.
--- nodes
dev|Developer browser|client|0|150|Editor and comparison grid.
api|Playground API|service|200|150|Auth, quotas, relays streams.
quota|Quota + rate limits|cache|200|20|Reservations and usage.
router|Model router|service|420|150|Routes to model servers/providers.
models|Model servers|ext|620|150|Streaming generation.
runs|Run store|db|420|290|Inputs, outputs, tokens, cost.
prompts|Prompt versions|db|200|290|Immutable versions; sharing.
--- edges
dev>api|run / save
api>quota|check + reserve
api>router|configs
router>models|generate (stream)
models~router|tokens
router~api|chunks
api>dev|SSE streams
api>runs|record
api>prompts|versions
--- prereqs
prompts-production, realtime-push, multi-tenancy
--- paths
- [deep] Stream several models at once :: SSE per run, unbuffered relay, cancellation.
- [deep] Quotas and cost :: Estimate, reserve, reconcile; live cost.
- [deep] Versioning and sharing :: Immutable versions; runs link to versions; org ACLs.
- [failure] One model times out :: That column errors; others continue.
- [variation] Tool calling :: Show calls; mock tool results.

=== d-gen-chat-analytics
title: Design an analytics dashboard for an AI chat app
topic: ai-evals
tier: 3
est: 45
extra: true
prompt: Design the analytics system for a consumer AI chat app with 50 million weekly users: product teams want usage dashboards (active users, conversations, retention), quality signals (thumbs up/down, regenerations, topic mix, failure rates), cost per conversation, and the ability to drill into trends, all while protecting the privacy of conversation content.
--- words
- **Event**: a logged action (message sent, response finished, thumbs down).
- **Topic classification**: labelling conversations by subject (coding, writing, homework) with a model.
- **Aggregate-only analytics**: dashboards show counts and rates, not raw conversations.
- **Differential privacy / k-anonymity**: techniques that stop small groups or individuals being identified in aggregates.
--- flow
1. **0–5**: requirements: metrics, users of the dashboard, freshness, privacy rules.
2. **5–10**: estimates: events per day, conversation volume.
3. **10–20**: event pipeline, privacy-preserving enrichment (topics), warehouse, dashboards.
4. **20–35**: deep dives: computing quality signals, privacy controls, cost attribution, real-time vs daily.
5. **35–45**: data quality, access control, monitoring.
--- req
**Functional**: DAU/WAU/retention cohorts; conversations and messages per user; latency and error rates; feedback rates (thumbs, regenerations, abandoned responses); topic and language mix; cost per conversation by model; slice by app version, country, plan; alerts on drops.

**Non-functional**: dashboards fresh within an hour (some real-time); no raw conversation content visible to analysts by default; small-group suppression; access audited.
--- est
- 50 M weekly users, ~10 M daily; ~20 messages per active user → 200 M messages/day; events ~5 per message → 1 B events/day.
- Topic classification on 50 M conversations/day: a small classifier, batched on GPUs or CPUs.
--- api
- Client and server SDKs emit events: `message_sent`, `response_completed {latencyMs, tokens, model}`, `feedback {rating}`, `regenerate`, `error`
- Dashboard queries go to the warehouse / OLAP store through a semantic layer of defined metrics.
--- hl
1. **Event collection**: clients and servers emit events to an ingestion API → durable log.
2. **Stream processing**: real-time counters (errors, latency, feedback rate) for operations dashboards and alerts.
3. **Privacy-preserving enrichment**: a separate secure job reads conversation content in a restricted environment, runs **topic/language/safety classifiers**, and emits only labels (topic, language, flags) joined by conversation id; content never leaves that environment.
4. **Warehouse / OLAP** (columnar) stores events and labels; daily models compute sessions, cohorts, retention, cost (tokens × model price).
5. **Semantic layer** defines metrics once (WAU, thumbs-down rate) so every dashboard agrees; dashboards and ad-hoc queries on aggregates.
6. **Privacy controls**: minimum group sizes in results, optional differential-privacy noise for sensitive slices, role-based access, audit logs; raw content access only via an approved review process.
--- deep
**1. Quality signals**: explicit feedback is sparse and biased; combine with implicit signals (regenerations, quick follow-up rephrases, abandoned responses, copy events); calibrate against human-rated samples.

**2. Privacy**: separate content processing from analytics; aggregates only; k-anonymity thresholds; retention limits; users' opt-outs respected in pipelines.

**3. Cost attribution**: tokens per model per conversation from server events; joined with price tables; by feature and plan.

**4. Consistency**: one metric definition layer; data quality checks (event volume drops, schema changes) before dashboards update.

**5. Real time vs daily**: operational metrics streaming; product metrics daily for stability.
--- wrap
**Failures**: event pipeline lag → dashboards show freshness; classifier version change shifts topic mix → version labels and backfills. **Monitoring**: event volume anomalies, late data, dashboard query cost.
--- variants
Q: Enterprise customers want their own usage dashboards.
A: Per-tenant aggregates with tenant isolation; admin consoles.
Q: Find conversations where the model failed, for improvement.
A: Sample flagged conversations into a restricted review tool with consent and redaction.
Q: Real-time anomaly alerts on refusals.
A: Streaming counters with baselines and alerts.
--- steer
Q: How do you get topic mix without analysts reading chats?
A: Classify inside a restricted environment; export labels only.
Q: Thumbs-down is rare.
A: Add implicit signals; calibrate with human-rated samples.
Q: Two dashboards show different WAU.
A: A single semantic layer of metric definitions.
Q: A slice has only 3 users.
A: Suppress small groups or add noise.
--- pitfalls
- Analysts browsing raw conversations
- Defining metrics separately in each dashboard
- Treating explicit feedback as the only quality signal
- No freshness indicators
--- level
- **L4**: events to a warehouse; dashboards.
- **L5**: streaming + batch layers, privacy-preserving enrichment, semantic metric layer, implicit quality signals, cost attribution, small-group suppression.
- **L6**: differential privacy, governance and access review, quality metrics linked to model evaluation.
--- nodes
apps|Apps + servers|client|0|150|Emit events.
ing|Ingestion + log|queue|190|150|Durable events.
rt|Streaming metrics|worker|380|40|Errors, latency, feedback in real time.
enr|Restricted enrichment|worker|380|260|Topic/language/safety labels; content stays inside.
wh|Warehouse / OLAP|db|580|150|Events + labels; daily models.
sem|Semantic metric layer|service|580|40|One definition per metric.
dash|Dashboards|client|580|290|Aggregates with suppression.
--- edges
apps~ing|events
ing~rt|stream
ing~wh|load
ing~enr|conversation ids
enr>wh|labels only
sem>wh|queries
dash>sem|metrics
rt>dash|live panels
--- prereqs
llm-eval-methods, olap-columnar, fairness-privacy
--- paths
- [deep] Topic mix without reading chats :: Restricted classification; labels only.
- [deep] Measure quality :: Explicit + implicit signals, calibrated with human samples.
- [deep] Consistent metrics :: Semantic layer.
- [failure] Classifier update shifts the topic mix :: Versioned labels; backfill.
- [variation] Enterprise tenant dashboards :: Per-tenant aggregates, isolation.
