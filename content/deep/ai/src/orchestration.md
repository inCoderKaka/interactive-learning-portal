=== agent-orchestration
blurb: How production agent systems are wired: fixed workflows vs autonomous agents, graph orchestration with explicit state, checkpointing for pause, resume and human approval, the evaluator–optimizer loop with bounded retries, routing and parallel fan-out, controlling cost and context in long loops, and when not to use a model at all.
signals: Your agent sometimes loops forever or burns tokens | A step needs human approval before continuing | You must choose between a workflow and a free-roaming agent | An interviewer asks how you'd make an agent reliable in production
prereq: agent-reliability

--- lesson
:::words
- **Workflow**: steps and their order are fixed in code; the model fills in each step.
- **Agent**: the model decides which step or tool comes next, in a loop, until it decides it's done.
- **Graph orchestration**: steps as nodes and transitions as edges (some conditional), with a shared state object passed along.
- **Checkpoint**: a saved copy of the state after a step, so a run can pause, resume, or be replayed.
- **Evaluator–optimizer**: one model (or check) grades an output and another revises it, repeated until it passes or a limit is hit.
- **Human in the loop (HITL)**: pausing for a person to approve, edit or reject before the run continues.
:::

## The problem in plain words

A demo agent is a model in a loop with tools. A production agent must also be **predictable** (no endless loops), **resumable** (survive crashes and wait for approvals), **affordable** (tokens grow with every step) and **debuggable** (you can see why it did something). Orchestration is the structure around the model that gives you these.

:::eli5
A new intern can either follow a written checklist (workflow) or be told "sort it out" (agent). For routine work you hand them the checklist; for messy problems you let them improvise, but you still ask them to save their notes, check in before spending money, and stop after a few tries.
:::

## Workflow or agent?

Start with the **simplest structure that works**:

| Pattern | Use when |
|---|---|
| Single call (+ retrieval) | One step answers it |
| Prompt chain | Fixed steps, each feeding the next (outline → draft → polish) |
| Router | Different inputs need different handlers (billing vs tech support) |
| Parallel fan-out | Independent subtasks (check 5 documents at once), then combine |
| Orchestrator–workers | The model splits a task into dynamic subtasks |
| Evaluator–optimizer | Output quality can be judged and improved by feedback |
| Autonomous agent | Open-ended tasks where steps can't be predicted |

Each step down the table adds flexibility and adds cost, latency and failure modes.

## Graphs with explicit state

Model the run as a **state object** (messages, retrieved docs, intermediate results, counters) and **nodes** that read and update it. Edges can be conditional ("if the evaluator passed → finish, else → revise"). Benefits: every transition is visible, testable and logged; you can unit-test nodes; and you can cap loops by counting visits.

## Checkpointing, pause and resume

Save the state after each node to durable storage (a database keyed by run id). This lets you:

- **Resume after a crash** from the last completed node, not from scratch.
- **Pause for approval**: a node marks "needs human approval" (refund over ₹5,000, sending an email); the run stops; when a person approves, it resumes from the checkpoint.
- **Replay and debug**: rerun a step with a changed prompt on the saved state.

Side effects (payments, emails) need **idempotency keys**, because a resumed run may repeat the last step.

## Evaluator–optimizer with bounded retries

1. Generate a draft.
2. Evaluate against explicit criteria (a rubric, unit tests, schema validation, a grounding check).
3. If it fails, revise using the evaluator's feedback.
4. Stop after N attempts (often 2–3) and return the best attempt with a flag, or escalate to a person.

Prefer **deterministic checks** (does the code compile, does the JSON match the schema, are all citations from retrieved text) over another model's opinion when you can.

## Cost and context control

- Cap steps, tool calls and total tokens per run; stop with a useful partial answer.
- Keep the prompt prefix stable and use **prompt caching** for long system prompts and tool definitions.
- **Summarise or trim** old turns and tool outputs; store full outputs outside the prompt and pass references.
- Route easy steps to smaller models; save the large model for planning or final answers.
- Run independent tool calls in parallel to cut latency.

## When not to use a model

If a rule, a SQL query, a regular expression or a lookup does the job reliably, use it. Use models for language, judgement and messy inputs, not for arithmetic, exact matching or anything that must be deterministic and auditable.

## In an interview

Say which pattern you chose and why the simpler ones don't fit; draw the graph with state; show where checkpoints, approvals, retries and limits are; and name the metrics (task success, cost per task, steps per task, escalation rate).

--- revise
### Patterns
? Workflow vs agent? :: Workflow: code fixes the steps; agent: the model chooses the next step in a loop.
? Which pattern fits independent subtasks? :: Parallel fan-out, then combine.
? What is the evaluator–optimizer pattern? :: Generate, evaluate against criteria, revise with feedback, stop after a bounded number of tries.
? Rule for choosing a pattern? :: The simplest structure that works; add autonomy only when needed.

### Production
? What does checkpointing enable? :: Resume after crashes, pause for human approval, replay and debug.
? Why do resumed runs need idempotency keys? :: The last step (e.g. a payment) may run again.
? Three ways to control agent cost? :: Step/token caps, prompt caching with stable prefixes, summarising context (also smaller models for easy steps).
? When shouldn't you use a model? :: When a rule, query or lookup does the job reliably and deterministically.

--- notes
## Patterns (simplest first)
Single call → chain → router → parallel → orchestrator-workers → evaluator-optimizer → agent.
More autonomy = more cost, latency, failure modes.
## Graphs
State object + nodes + conditional edges; testable; loop caps by visit counts.
## Checkpoints
Save state per node (by run id).
Resume after crash; HITL approval pauses; replay/debug.
Idempotency keys for side effects.
## Evaluator–optimizer
Draft → evaluate (rubric/tests/schema/grounding) → revise → max 2–3 tries → best + flag or escalate.
Prefer deterministic checks.
## Cost/context
Caps; prompt caching; summarise/trim; references not blobs; small models for easy steps; parallel tools.
## Don't use a model
Rules, SQL, regex, lookups when reliable.
## Metrics
Task success, cost/task, steps/task, escalation rate.
## Remember
Independent subtasks → parallel fan-out, then combine.
Resumed runs need idempotency keys: the last step (e.g. a payment) may run again.

--- doubts
Q: Isn't an autonomous agent always more capable?
A: More flexible, not more reliable. For known processes a workflow is cheaper, faster and easier to test; use autonomy where steps genuinely can't be predicted.

Q: Can the evaluator be the same model as the generator?
A: It can, with a different prompt and criteria, but it tends to agree with itself; deterministic checks or a different model give more independent signal.

--- exercises
[design] Design a refund agent that needs approval above ₹5,000.
A: Graph: classify request → fetch order (tool) → check policy (rules) → if amount ≤ 5,000 issue refund (idempotent tool) → else checkpoint and pause with a summary for an agent; on approval resume and issue; on rejection reply with reasons. Caps: 8 steps, 20k tokens. Metrics: correct refunds, escalation rate, cost per case.

[fix] An agent sometimes loops calling the same search tool forever. Fix it.
A: Count visits per node and stop after a limit; detect repeated identical tool calls; give the model the previous results and a "you already searched for X" note; return the best partial answer or escalate when the cap is hit.

[choose] Turning support emails into tickets with fields: workflow or agent?
A: A workflow: classify, extract fields with a schema, validate, create the ticket. Steps are known; an agent adds cost and unpredictability.

--- pitfalls
- Reaching for a free-roaming agent when a workflow would do
- No step or token caps
- Side effects without idempotency on resume
- Evaluating with the same prompt that generated the output

--- quiz
Q: Which pattern fits "check five documents independently, then summarise"?
- Autonomous agent
- *Parallel fan-out, then combine
- Single call
- Evaluator–optimizer only
W: Independent subtasks run in parallel.

Q: Why checkpoint after each node?
- To speed up the model
- *To resume after crashes and pause for human approval
- To reduce tokens
- To train the model
W: Also for replay and debugging.

--- sources
- article :: Building effective agents :: Anthropic :: https://www.anthropic.com/engineering/building-effective-agents
- article :: Prompt caching :: Anthropic :: https://docs.anthropic.com/en/docs/build-with-claude/prompt-caching
