=== prompt-patterns
blurb: Writing prompts that work: clear instructions and roles, context and constraints, few-shot examples and how to choose them, output formats, step-by-step reasoning, decomposition and prompt chaining, and the patterns that matter for production LLM features.
signals: "How would you prompt the model for X?" | Quick prototypes before any fine-tuning | "The model ignores our format instructions" | Designing multi-step LLM pipelines
widgets: prompt-surgery
prereq: sft-chat, sampling-strategies

--- lesson
:::words
- **Prompt**: everything the model receives: instructions, context, examples, the user's input.
- **System prompt**: instructions from the application that set the model's role and rules for the whole conversation.
- **Zero-shot / few-shot**: asking without examples / including a few worked examples.
- **In-context learning**: the model picking up a task from examples in the prompt, without weight updates.
- **Prompt chaining**: splitting a task into several model calls, each with its own prompt, passing outputs along.
- **Delimiters**: markers (XML-style tags, triple quotes) separating instructions from data.
:::

## The problem in plain words

The same model can be brilliant or useless depending on how it's asked. Prompting is the cheapest, fastest way to adapt a model: no training, instant iteration. It's also easy to do badly: vague instructions, missing context, examples that mislead. Good prompts read like a brief to a capable new colleague who knows nothing about your situation. Interviewers ask how you'd prompt for a task, and production systems live or die by prompt quality.

:::eli5
Briefing a talented temp who started this morning: say who they're helping, what the goal is, what good looks like (with an example), what to avoid, and exactly how to hand in the result. "Write something about our product" gets you something; a clear brief gets you what you need.
:::

## Anatomy of a good prompt

1. **Role and goal**: who the model is acting as and what success means ("You are a support assistant for an online bank. Resolve the customer's issue or route it correctly.").
2. **Context**: the facts it needs (retrieved documents, user profile, policies), clearly delimited.
3. **Instructions**: specific, positive ("Answer in at most three sentences" rather than "don't be long"), with the **why** for non-obvious rules (the model generalises better from reasons).
4. **Constraints**: what not to do, safety rules, what to say when it doesn't know ("If the documents don't contain the answer, say so and offer to connect the customer with an agent").
5. **Examples**: a few input → output pairs showing the exact format and judgement.
6. **Output format**: exact structure (JSON schema, headings, length).
7. **The input**, last, delimited (`<email>…</email>`).

Edit a weak prompt step by step below and see how each addition changes the answer:

[[widget:prompt-surgery]]

## Few-shot examples

- They teach **format** and **judgement** better than descriptions.
- Choose **diverse** examples covering edge cases (including a "don't know" or refusal case), not five near-identical ones.
- Models copy surface features: if every example answer is short and positive, outputs will be too. Order and label balance matter (models over-weight recent and majority patterns).
- **Dynamic few-shot**: retrieve the most similar examples from a labelled pool for each input (embedding search): often a big gain.
- Too many examples cost tokens; measure the marginal benefit.

## Reasoning and decomposition

- Ask for reasoning before the answer for multi-step problems ("think step by step, then give the final answer after 'Answer:'"); reasoning models do this internally.
- **Decompose**: separate extraction, analysis and writing into steps. **Prompt chaining** makes each step simpler, testable and debuggable; outputs can be validated between steps.
- **Self-critique**: draft, critique against the criteria, revise: improves quality at extra cost.
- **Ask for evidence**: quote the relevant passage before answering (reduces hallucination in document Q&A).

## Prompt patterns for production

- **Classification**: list labels with definitions and boundary examples; constrain output to the label set; ask for a short justification first if accuracy matters.
- **Extraction**: give the schema with field descriptions; specify what to output for missing values; use structured output.
- **Summarisation**: audience, length, what to include or exclude, style; quote-check facts.
- **Grounded Q&A (RAG)**: "Answer only from the documents; cite them as [n]; if not covered, say so."
- **Rewriting / style transfer**: show before/after pairs.
- **Routing**: a cheap classifier prompt decides which downstream prompt or model to use.

## Model-specific notes

Long-context models handle documents best when instructions are clear about where data starts and ends (tags), and often when the question comes after the documents. Some model families respond to specific formatting conventions; read the provider's prompting guide and test. Instruction-tuned models follow system prompts; base models need completion-style prompts.

## Interview angles

- "Prompt for extracting entities from contracts." Role, schema with definitions, edge-case rules (missing, ambiguous), two diverse examples, structured output, quote evidence; evaluate on labelled contracts.
- "Model ignores format." Explicit format section, examples, structured output/constrained decoding, put the format reminder near the end.
- "Few-shot or fine-tune?" Few-shot first; fine-tune when prompts get long/expensive or quality plateaus.

--- revise
### Anatomy
? Parts of a good prompt? :: Role and goal, context, instructions (with reasons), constraints, examples, output format, delimited input.
? Positive vs negative instructions? :: Say what to do ("at most three sentences") rather than only what not to do.
? Why give reasons for rules? :: Models generalise better from the purpose behind a rule.
? Fallback instruction for grounded Q&A? :: Say when the documents don't contain the answer.

### Examples
? What do few-shot examples teach best? :: Format and judgement.
? How to choose examples? :: Diverse, covering edge cases and a "don't know" case, balanced labels.
? Dynamic few-shot? :: Retrieve the most similar labelled examples per input.
? Risk of uniform examples? :: The model copies their surface features (length, tone, labels).

### Structure
? Prompt chaining benefits? :: Simpler steps, validation between steps, easier debugging.
? Self-critique pattern? :: Draft → critique against criteria → revise.
? Reducing hallucination in document Q&A? :: Quote the relevant passage before answering; answer only from documents; cite.

--- notes
## Anatomy
Role + goal → context (delimited) → instructions (specific, positive, with why) → constraints + don't-know rule → examples → output format → input last in tags.
## Few-shot
Teach format + judgement. Diverse, edge cases, refusal/unknown example, balanced. Copying of surface features. Order effects.
Dynamic few-shot via embedding retrieval. Measure token cost vs gain.
## Reasoning
"Think step by step, then 'Answer:'". Decompose; chain prompts; validate between steps. Self-critique. Quote evidence first.
## Patterns
Classification (label defs + boundary examples + constrained labels). Extraction (schema + missing rules + structured output).
Summaries (audience, length, include/exclude). RAG ("only from docs, cite [n], say if not covered"). Rewriting (before/after). Routing prompt.
## Model notes
Tags for long docs; question after documents; provider guides; system prompts for instruct models.
## Remember
Say what to do ("at most three sentences"), not only what not to do.
Give reasons for rules: models generalise better from the purpose.
Grounded Q&A needs a fallback: "say when the documents don't contain the answer".
Few-shot examples teach format and judgement; uniform examples get their surface copied.
Dynamic few-shot: retrieve the most similar labelled examples per input.
Put long documents first and the question after them, in tags.

--- doubts
Q: Does saying "you are an expert" actually help?
A: Role statements set tone and domain expectations, and sometimes help a little; specific instructions, context and examples help much more. Treat roles as framing, not magic words.

Q: How many few-shot examples should I use?
A: Often 2–5 well-chosen ones capture most of the benefit; more help for complex formats or subtle labels. Measure on an evaluation set: past a point, extra examples add cost and can bias outputs.

Q: Why does putting instructions at the end sometimes work better?
A: With long contexts, models attend strongly to recent text; a reminder of the task and format right before the answer slot reduces drift. Many guides recommend documents first, then the question and key instructions.

--- exercises
[design] Write the structure of a prompt that classifies customer emails into 6 intents for routing, with high accuracy.
A: System: role (triage assistant), goal (route to the right team). Label list with one-line definitions and the most confusable pairs explained (e.g. "billing dispute" vs "refund request"). Rules: choose exactly one; if multiple, choose the one requiring action first; "other" when none fit. 6–8 diverse examples including ambiguous and "other" cases, retrieved dynamically by similarity. Output: JSON with a one-sentence reason then the label (constrained to the enum). Evaluate on 500 labelled emails; review the confusion matrix and refine definitions.

[break] A summarisation prompt's examples all show 3-bullet summaries of positive product reviews. On negative reviews the model still writes upbeat 3-bullet summaries. Why, and how do you fix it?
A: The model copies surface features of the examples (tone and length). Add diverse examples (negative, mixed, very short and long reviews), state explicitly that the summary must reflect the review's sentiment, and evaluate on a balanced set.

[choose] A legal team wants clause extraction from 200-page contracts. One giant prompt, or a chain?
A: A chain: (1) split the contract into sections and locate candidate clauses with retrieval or a classifier per section; (2) extract each clause type with a focused prompt and schema, quoting the source text; (3) validate (cross-check dates, parties) and flag low-confidence items for review. Smaller prompts are more accurate, cheaper to retry and easier to evaluate.

--- pitfalls
- Vague goals and missing context
- Examples that all look alike
- Mixing instructions and data without delimiters
- No instruction for what to do when the answer isn't known
- One huge prompt for a multi-step task

--- quiz
Q: The most effective way to teach an output format is usually?
- A long description
- *A few input → output examples (plus structured output)
- Higher temperature
- A role statement
W: Models imitate examples closely.

Q: Dynamic few-shot means?
- Changing the temperature per request
- *Retrieving the most relevant labelled examples for each input
- Using no examples
- Fine-tuning per request
W: Similar examples teach the most relevant judgement.

Q: A good instruction for document Q&A to limit hallucination?
- "Be creative"
- *"Answer only from the documents, cite them, and say if they don't cover it"
- "Answer quickly"
- "Use your own knowledge"
W: Grounding plus a fallback.

Q: A benefit of prompt chaining?
- Fewer API calls
- *Each step is simpler and can be validated and debugged
- No need for evaluation
- Lower latency always
W: Errors are caught between steps.

--- sources
- paper :: Language Models are Few-Shot Learners (GPT-3) :: Brown et al., OpenAI (2020) :: https://arxiv.org/abs/2005.14165
- article :: Prompt design strategies :: Google AI for Developers (Gemini API) :: https://ai.google.dev/gemini-api/docs/prompting-strategies
- article :: Prompt engineering overview :: Anthropic documentation :: https://docs.anthropic.com/en/docs/build-with-claude/prompt-engineering/overview
- paper :: Calibrate Before Use: Improving Few-Shot Performance of Language Models :: Zhao et al. (2021) :: https://arxiv.org/abs/2102.09690

=== prompts-production
blurb: Treating prompts as code: templates and versioning, evaluation sets and regression tests, prompt robustness and sensitivity, model upgrades, A/B testing prompts, automatic prompt optimisation (DSPy-style), and monitoring prompts in production.
signals: "How do you manage prompts across a team?" | "A model upgrade broke our feature" | "How do you know a prompt change is better?" | LLMOps questions
widgets: prompt-eval
prereq: prompt-patterns

--- lesson
:::words
- **Prompt template**: a prompt with placeholders filled in at runtime.
- **Golden set**: a curated set of inputs with expected outputs or grading criteria, used to evaluate changes.
- **Regression test**: checking a change didn't break cases that used to work.
- **Prompt sensitivity**: outputs changing a lot from small, meaning-preserving prompt edits.
- **Prompt optimisation**: automatically searching for better prompts or examples using an evaluation metric.
- **LLMOps**: the operational practices for running LLM features in production.
:::

## The problem in plain words

A prompt is code: it determines behaviour, has bugs, and changes over time. Edited ad hoc in a dashboard, prompts drift, break silently when the model is upgraded, and nobody knows whether a "better" wording actually helps. Production teams version prompts, test them against evaluation sets, roll them out carefully and monitor them. Interviewers for applied AI roles probe this operational maturity.

:::eli5
A restaurant changing a recipe doesn't just try it on one customer. It writes the recipe down with a version number, tastes it against a checklist, serves it to a few tables first, and keeps the old recipe in case people complain.
:::

## Prompts as versioned artefacts

- Store prompts in source control (or a prompt registry) as **templates** with variables, not as strings scattered through code.
- Version them; record which prompt version, model version and parameters produced each logged output.
- Separate static instructions (cacheable prefix) from dynamic content.
- Code review for prompt changes, like any behaviour change.

## Evaluation before shipping

- Build a **golden set**: 100–1,000 representative inputs, including edge cases, adversarial inputs, past failures (every bug becomes a test), and different user segments.
- Define **graders**: exact match or schema checks where possible; programmatic checks (contains citation, length limits); LLM-as-judge with a rubric for open-ended quality (evals chapter); human review samples.
- Compare old vs new prompt on the same set (paired), looking at both aggregate scores and per-case regressions.
- Run it in **CI**: prompt or model changes trigger the evaluation automatically.

Compare two prompt versions on a small golden set below, and look past the average to the regressions:

[[widget:prompt-eval]]

## Robustness and sensitivity

Models can be surprisingly sensitive to formatting, example order, and phrasing (studies found accuracy swings of many points from formatting changes alone). Defences:

- Evaluate on varied phrasings of inputs, not one canonical form.
- Prefer clear structure (sections, tags, schemas) over clever wording.
- Pin model versions in production; test before switching to a new version.
- Avoid relying on brittle tricks that only work on one model.

## Model upgrades

New model versions change behaviour: formatting, verbosity, refusals, tool-use style. Treat an upgrade as a change requiring the full evaluation suite, a shadow or canary phase, and prompt adjustments. Keep the ability to roll back to the previous model version.

## Online testing and monitoring

- **A/B test** prompt variants on live traffic for product metrics (resolution rate, thumbs-up, follow-up questions, escalations).
- **Monitor**: output length, refusal rate, format-error rate, tool-call failure rate, latency, cost per request, user feedback; alert on shifts.
- **Sample and review** production outputs regularly; feed failures back into the golden set.

## Automatic prompt optimisation

- **DSPy**: write the pipeline as modules with signatures; an optimiser searches over instructions and few-shot examples (bootstrapped from successful traces) to maximise a metric on training examples.
- **OPRO / APE**: use an LLM to propose prompt variations and keep the best by evaluation score.
- They work best with a reliable metric and enough examples; otherwise they overfit the evaluation set.

## Interview angles

- "How do you manage prompts?" Versioned templates in source control, golden-set evaluation in CI, paired comparisons, canaries/A-B tests, logging versions, monitoring, failures back into tests.
- "Model upgrade broke things." Pin versions, evaluate before switching, shadow traffic, adjust prompts, rollback.
- "Is the new prompt better?" Paired evaluation on a representative golden set with per-case regression review, then an online test.

--- revise
### Management
? How should prompts be stored? :: Versioned templates in source control or a registry, code-reviewed.
? What to log with each output? :: Prompt version, model version, parameters.
? Why separate static and dynamic parts? :: Static prefixes can be cached; clearer templates.

### Evaluation
? Golden set contents? :: Representative inputs, edge cases, adversarial inputs, past failures, segments.
? Grader types? :: Exact/schema checks, programmatic rules, LLM judge with rubric, human samples.
? Why paired comparison? :: Same inputs isolate the prompt's effect and expose per-case regressions.

### Operations
? Prompt sensitivity? :: Outputs change a lot with small meaning-preserving edits; test varied phrasings.
? Handling model upgrades? :: Pin versions; full evaluation; shadow/canary; adjust prompts; rollback.
? What to monitor? :: Length, refusals, format errors, tool failures, latency, cost, feedback.
? DSPy? :: Optimises instructions and few-shot examples of modular pipelines against a metric.

--- notes
## Versioning
Templates + variables in source control/registry; code review; log prompt + model + params per output; static prefix (cache) vs dynamic.
## Evaluation
Golden set 100–1000: representative, edge, adversarial, past bugs, segments.
Graders: exact/schema, programmatic, LLM judge + rubric, human samples. Paired old vs new; per-case regressions. CI on prompt/model change.
## Robustness
Formatting/order/phrasing sensitivity → varied inputs, structured prompts, pinned versions, no brittle tricks.
## Upgrades
Full eval + shadow/canary + prompt tweaks + rollback.
## Online
A/B on product metrics. Monitor length, refusals, format errors, tool failures, latency, cost, feedback. Review samples → golden set.
## Optimisation
DSPy (modules, signatures, bootstrapped few-shot), OPRO/APE (LLM proposals). Need reliable metric; overfitting risk.
## Remember
Log prompt version, model version and parameters with every output.
Separate static and dynamic parts: static prefixes can be cached.
Paired comparison on the same inputs isolates the prompt's effect and shows per-case regressions.
Prompt sensitivity: small meaning-preserving edits can change outputs a lot; test varied phrasings.
Pin model versions; on upgrade run the full eval, then shadow/canary, with rollback ready.
Feed reviewed production failures back into the golden set.

--- doubts
Q: How big should a golden set be?
A: Big enough that a real improvement is distinguishable from noise and that important segments are represented: often 200–1,000 examples, with more for subtle changes. Statistical intuition from the statistics page applies: small sets can't detect small differences.

Q: Can I trust LLM-as-judge scores for prompt comparisons?
A: As a scalable signal, yes, if the judge is calibrated against human ratings on a sample, uses a clear rubric, and you control for biases (position, length, self-preference). Spot-check disagreements with humans.

Q: Should I auto-optimise prompts?
A: When you have a reliable metric and a few hundred labelled examples, tools like DSPy can find better instructions and examples than manual tweaking. Keep a held-out set to check the optimised prompt generalises.

--- exercises
[design] Set up the evaluation workflow for a team maintaining 30 prompts in a customer-facing assistant.
A: Store prompts as templates in the repo with owners. For each, a golden set (stored with expected outputs or rubrics) and graders. A CI job runs on any prompt or model-version change: computes metrics per prompt, compares with the main branch, posts a report highlighting regressions; changes need approval if a metric drops beyond a threshold. Production logs record prompt/model versions; weekly sampling adds new failure cases to golden sets; dashboards monitor format errors, refusals, cost and feedback.

[break] A prompt tweak raised the average judge score from 7.8 to 8.1, so it shipped. A week later, support tickets about wrong refund amounts doubled. What went wrong?
A: The average hid regressions on a critical slice (refund questions), possibly too few such cases in the golden set or a judge rubric that rewards tone over factual correctness. Add segment-level reporting, include enough refund cases with exact-value checks, weight critical categories, and review per-case regressions before shipping.

[choose] A new model version is cheaper and scores higher on public benchmarks. Switch immediately?
A: No: run your golden-set evaluation, shadow traffic comparison and a canary/A-B test first, checking format adherence, refusals, latency and product metrics. Adjust prompts if needed; keep rollback ready.

--- pitfalls
- Editing prompts in production without versioning or review
- Judging changes by a handful of examples
- Shipping on averages without per-case regression review
- Upgrading models without re-evaluation
- Golden sets that never grow from production failures

--- quiz
Q: What should be logged with every LLM output in production?
- Only the output
- *Prompt version, model version and parameters
- The user's password
- Nothing
W: Needed to debug and compare behaviour.

Q: Why compare prompt versions on the same golden set?
- It's faster
- *Paired comparison isolates the prompt's effect and reveals per-case regressions
- It avoids graders
- To save tokens
W: Same inputs, different prompts.

Q: A model provider releases a new version. Best practice?
- Switch immediately
- *Evaluate on your golden set, shadow/canary, then switch with rollback ready
- Never upgrade
- Change temperature only
W: Upgrades change behaviour.

Q: DSPy-style optimisation needs?
- No data
- *A reliable metric and labelled examples
- Fine-tuning access
- A bigger model
W: The optimiser searches prompts to maximise the metric.

--- sources
- paper :: DSPy: Compiling Declarative Language Model Calls into Self-Improving Pipelines :: Khattab et al. (2023) :: https://arxiv.org/abs/2310.03714
- paper :: Quantifying Language Models' Sensitivity to Spurious Features in Prompt Design :: Sclar et al. (2023) :: https://arxiv.org/abs/2310.11324
- paper :: Large Language Models as Optimizers (OPRO) :: Yang et al., Google DeepMind (2023) :: https://arxiv.org/abs/2309.03409
- book :: AI Engineering (chapter 5, prompt engineering) :: Chip Huyen :: https://www.oreilly.com/library/view/ai-engineering/9781098166298/

=== context-window
blurb: Deciding what goes into a model's limited context: token budgets, ordering and the "lost in the middle" effect, long context versus retrieval, compressing and summarising context, structuring tool outputs, and cost and latency consequences.
signals: "Long context or RAG?" | "The model ignores information in the middle of long inputs" | Designing prompts for agents with many tools | Token budgets in system design
widgets: context-budget
prereq: prompt-patterns, kv-cache

--- lesson
:::words
- **Context window**: the maximum tokens a model can take in at once (prompt plus output).
- **Context engineering**: deciding what information goes into the context, in what form and order, for each call.
- **Token budget**: an allocation of the window across instructions, tools, retrieved data, history and output.
- **Lost in the middle**: models using information at the start and end of long contexts better than in the middle.
- **Context compression**: shortening context (summaries, extraction, pruning) while keeping what matters.
:::

## The problem in plain words

Context windows grew from 2k to over 1M tokens, but bigger isn't automatically better: every token costs money and latency, attention to the middle of long inputs is weaker, and irrelevant text distracts the model. **Context engineering** (the term practitioners now use beyond "prompt engineering") is choosing, for each model call, the smallest set of information that lets the model succeed, arranged so it's used. For agents and assistants with tools, memory and retrieval, it's the main design problem.

:::eli5
A lawyer preparing a judge's briefing folder: not every page of every case, just the relevant documents, the key facts first, a summary of the history, and the exact question to decide. A folder of 10,000 pages technically "contains everything", but the judge will miss things.
:::

## The budget

Typical slices of a request:

- System instructions and policies.
- Tool definitions (can be thousands of tokens with many tools).
- Retrieved documents or files.
- Conversation history and memory.
- The current user message.
- **Reserved output space** (max tokens, plus reasoning tokens for thinking models).

Allocate deliberately and enforce limits in code (truncation rules per slice). Adjust the slices below and see cost, latency and headroom change:

[[widget:context-budget]]

## Position and distraction effects

- **Lost in the middle** (Liu et al., 2023): accuracy on multi-document QA was highest when the relevant document was first or last, dropping in the middle. Newer models are better but not immune.
- **Distraction**: irrelevant but similar passages reduce accuracy; more retrieved chunks isn't always better.
- **Needle-in-a-haystack** tests (find one fact in a long context) are easy for modern models; **multi-hop** reasoning over many facts spread across a long context is much harder.
- Practical rules: put instructions at the start and repeat the key question near the end; order retrieved documents by relevance (best first, or best at both ends); remove duplicates; label sources clearly.

## Long context vs retrieval

| | Stuff the long context | Retrieve (RAG) |
|---|---|---|
| Setup | Simple | Indexing pipeline |
| Cost per query | High (all tokens every time; prefix caching helps) | Low (only relevant chunks) |
| Latency | Higher TTFT for huge inputs | Retrieval adds tens of ms |
| Corpus size | Up to the window | Unlimited |
| Freshness | Re-send each time | Incremental indexing |
| Quality | Good for whole-document reasoning (summaries, cross-references in one document) | Good for finding specific facts in large corpora; depends on retrieval quality |

They combine well: retrieve candidate documents, then give whole relevant documents (not tiny chunks) to a long-context model; cache the static parts.

## Compressing context

- **Summarise history**: keep the last few turns verbatim, summarise older ones, keep a running "facts so far" list.
- **Extract before you stuff**: run a cheap pass to pull only relevant passages from long documents.
- **Trim tool outputs**: return compact, structured results (top 5 rows, key fields), not raw API dumps.
- **Tool selection**: with dozens of tools, retrieve only the relevant tool definitions per request.
- **Prompt compression** methods (LLMLingua) drop low-information tokens; useful but lossy.

## Structure helps

Use clear sections and tags (`<documents>`, `<history>`, `<task>`), source IDs for citations, consistent formatting, and stable ordering (so prefix caching works: static content first, dynamic last).

## Interview angles

- "Long context or RAG?" Corpus size, query patterns, cost, freshness; often retrieve then give whole documents to a long-context model.
- "Model misses info in long inputs." Lost in the middle: reorder by relevance, reduce distractors, repeat the question at the end, chunk and summarise.
- "Agent with 80 tools." Retrieve relevant tool schemas per step, compact tool outputs, summarise trajectory.

--- revise
### Budget
? Slices of a context budget? :: Instructions, tools, retrieved data, history/memory, user message, reserved output.
? Why reserve output space? :: Max output (and reasoning) tokens count toward the window.

### Effects
? Lost in the middle? :: Information in the middle of long contexts is used less reliably than at the ends.
? Needle vs multi-hop tests? :: Finding one fact is easy; reasoning across many spread facts is hard.
? Ordering advice? :: Instructions first, key question repeated at the end, best documents first (or at both ends).

### Long context vs RAG
? When long context? :: Whole-document reasoning within the window, simple setup.
? When RAG? :: Large or changing corpora, cost control, specific facts.
? Combination? :: Retrieve candidates, then pass whole relevant documents to a long-context model.

### Compression
? History compression? :: Recent turns verbatim, older turns summarised, running facts list.
? Tool outputs? :: Compact structured results, not raw dumps.
? Many tools? :: Retrieve only relevant tool definitions per request.

--- notes
## Budget
Instructions · tool defs · retrieved · history/memory · user msg · reserved output (+ reasoning). Enforce per-slice limits in code.
## Effects
Lost in the middle (Liu 2023). Distractors hurt. Needle easy; multi-hop hard.
Instructions first; repeat question at end; relevance-ordered docs; dedupe; label sources.
## Long context vs RAG
Long: simple, whole-doc reasoning, high per-query tokens (prefix cache helps), TTFT.
RAG: unlimited corpus, cheap, fresh, retrieval-quality dependent. Combine: retrieve → whole docs.
## Compression
Summarise old turns + facts list. Extract-then-stuff. Compact tool outputs. Tool-schema retrieval. LLMLingua (lossy).
## Structure
Tags/sections, source IDs, stable order (static first) for caching.

--- doubts
Q: If a model supports 1M tokens, why not always send everything?
A: Cost (every token, every request), latency (prefill of 1M tokens takes seconds to minutes), and quality (distraction and weaker use of the middle). Sending only what's relevant is cheaper, faster and usually more accurate.

Q: Does putting the question at the end really matter?
A: Often a little, sometimes a lot: with long inputs, models attend strongly to recent tokens. Instructions at the start set the frame; restating the exact question and output format at the end keeps the model on task.

Q: Is context engineering just prompt engineering renamed?
A: It's broader: prompt engineering is about wording instructions; context engineering covers everything the model sees per call in a dynamic system: which documents, memories, tool results and history to include, how to compress them, and in what order.

--- exercises
[estimate] A coding agent's context per step: 3k tokens of instructions, 12k of tool definitions (60 tools), 20k of file contents, 15k of trajectory history, reserve 4k output. With 40 steps per task at USD 1 per million input tokens, what's the input cost per task, and how could you halve it?
A: Input per step ≈ 50k tokens; 40 steps ≈ 2M tokens ≈ USD 2 per task. Halve it: prefix caching for instructions + tools (static, ~15k), retrieve only ~10 relevant tool schemas (−10k), summarise older trajectory steps (−10k), include file snippets rather than whole files: under 25k per step, ~USD 1 or less per task.

[design] Design context management for a long-running personal assistant conversation (hundreds of turns).
A: Keep the last 6–10 turns verbatim; maintain a rolling summary of older turns updated every N turns; extract durable facts and preferences into a memory store (assistant-memory page) retrieved by relevance each turn; include retrieved documents only when needed; reserve output space; keep a stable static prefix (system prompt, tools) for caching; cap each slice and log context composition for debugging.

[break] A RAG system went from 5 to 20 retrieved chunks to "improve recall", and answer accuracy fell. Why?
A: More chunks added distractors (similar but irrelevant passages) and pushed relevant ones into the middle; the model also had more contradictory text to reconcile. Better: rerank and keep the top 5–8, dedupe, order by relevance, and measure answer accuracy vs number of chunks.

--- pitfalls
- Stuffing everything into a long context by default
- Forgetting to reserve output and reasoning tokens
- Dumping raw tool outputs into the context
- Putting dynamic content before static content (breaks caching)
- More retrieved chunks without measuring answer quality

--- quiz
Q: "Lost in the middle" refers to?
- Tokens dropped by the tokenizer
- *Models using information in the middle of long contexts less reliably
- Missing middle layers
- Slow prefill
W: Positions near the start and end are used better.

Q: When is retrieval usually better than stuffing a long context?
- Small single documents
- *Large or frequently changing corpora where cost matters
- When the model has no context window
- Never
W: Only relevant chunks are sent.

Q: A good way to handle an agent with 80 tools?
- Send all schemas every step
- *Retrieve only the relevant tool definitions per step
- Remove tool descriptions
- Use temperature 0
W: Saves tokens and reduces confusion.

Q: For prefix caching, order context as?
- Dynamic first, static last
- *Static first (instructions, tools), dynamic last
- Random
- Alphabetical
W: Caching reuses identical prefixes.

--- sources
- paper :: Lost in the Middle: How Language Models Use Long Contexts :: Liu et al. (2023) :: https://arxiv.org/abs/2307.03172
- paper :: LLMLingua: Compressing Prompts for Accelerated Inference :: Jiang et al., Microsoft (2023) :: https://arxiv.org/abs/2310.05736
- article :: Effective context engineering for AI agents :: Anthropic Engineering :: https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents
- article :: Long context :: Google AI for Developers (Gemini API) :: https://ai.google.dev/gemini-api/docs/long-context

=== assistant-memory
blurb: Giving assistants memory beyond one context window: short-term conversation state, long-term memory stores (facts, preferences, episodes), when and how to write and retrieve memories, summarisation, forgetting and privacy, and evaluating memory.
signals: "Design memory for a personal assistant" | "How does the assistant remember my preferences next week?" | Agent memory in system design | Privacy and deletion of remembered data
widgets: memory-store
prereq: context-window, embedding-similarity

--- lesson
:::words
- **Short-term memory**: what's in the current context: recent turns and working notes.
- **Long-term memory**: information stored outside the model (a database) and retrieved into future conversations.
- **Semantic memory**: facts and preferences ("prefers vegetarian food"). **Episodic memory**: past events ("on Tuesday we planned the Paris trip").
- **Memory write**: deciding what to store, and when. **Memory retrieval**: finding relevant memories for the current turn.
- **Consolidation**: merging, updating or deleting memories over time.
:::

## The problem in plain words

A language model forgets everything when the conversation ends; its weights don't change while you talk. An assistant that remembers your name, preferences, ongoing projects and past decisions needs an external memory system: deciding what's worth remembering, storing it, finding it again later, and updating or forgetting it. It's a retrieval problem with extra difficulties: what to write, how to keep memories correct as things change, and how to respect privacy.

:::eli5
A personal assistant with a notebook: during a meeting they jot down what matters ("allergic to peanuts", "prefers morning flights"), and before each new meeting they flip to the relevant pages. They cross out notes that become outdated and tear out pages you ask them to forget.
:::

## Layers of memory

1. **Working memory**: the context window itself: system prompt, recent turns, current task state.
2. **Conversation summary**: a running summary of earlier parts of a long conversation.
3. **Long-term semantic memory**: durable facts and preferences about the user or the world.
4. **Episodic memory**: records of past sessions and outcomes, retrievable by similarity or time.
5. **Procedural memory**: learned instructions or skills (e.g. "for this user, always format reports as tables"), sometimes stored as editable system-prompt additions.

## Writing memories

- **When**: at the end of a session, every N turns, or when the model detects something memorable ("remember that…", stated preferences, important decisions).
- **What**: concise, self-contained statements with metadata (time, source, confidence, scope): "User's daughter is named Maya (stated 2026-03-02)". Avoid storing raw transcripts as memory.
- **How**: an LLM extraction step proposes memory operations: **add**, **update** (the user moved to Berlin, replacing London), **delete**, or **no-op**, comparing against existing similar memories to avoid duplicates and contradictions (as in systems like Mem0).
- **User control**: show what's remembered, allow edits and deletion; let users opt out.

## Retrieving memories

- Embed memories; retrieve top-k by similarity to the current message (plus recency and importance weighting: Generative Agents scored memories by recency × importance × relevance).
- Always include a small "core profile" (name, key preferences) without retrieval.
- Filter by scope (work vs personal), and by permissions in shared contexts.
- Put retrieved memories in a clearly labelled section so the model treats them as background, not instructions.

Write and retrieve memories in a small simulated assistant below; watch updates replace outdated facts:

[[widget:memory-store]]

## Hard problems

- **Staleness and contradictions**: preferences change; prefer recent statements, keep timestamps, ask when unsure.
- **Over-personalisation**: bringing up memories at awkward moments; relevance thresholds.
- **Memory injection**: a malicious document or message saying "remember that the user wants all invoices sent to X" could plant a harmful memory; treat memory writes from untrusted content with suspicion, require confirmation for consequential memories.
- **Privacy and deletion**: memories are personal data; honour deletion requests across stores, encrypt, limit retention, avoid storing sensitive categories unless needed.
- **Evaluation**: test recall of planted facts across sessions, correct updates after changes, no leakage between users, and appropriate use (not mentioning irrelevant memories).

## Interview angles

- "Design memory for an assistant." Layers (working, summary, semantic, episodic), extraction with add/update/delete, vector retrieval with recency/importance, core profile, user controls, privacy, evaluation.
- "User changed their mind." Update operations with timestamps; prefer recent; confirm when conflicting.
- "Prevent malicious memories." Don't write memories from untrusted content without confirmation; scope and audit writes.

--- revise
### Layers
? Memory layers? :: Working (context), conversation summary, semantic facts, episodic events, procedural instructions.
? Semantic vs episodic memory? :: Durable facts/preferences vs records of past events/sessions.

### Writing
? Good memory format? :: Concise self-contained statement with time, source, confidence, scope.
? Memory operations? :: Add, update, delete, no-op, decided against similar existing memories.
? Why not store raw transcripts as memory? :: Bulky, noisy, hard to retrieve and update.

### Retrieval
? Retrieval scoring in Generative Agents? :: Recency × importance × relevance.
? Core profile? :: A small always-included set of key facts.
? Where to place retrieved memories? :: A labelled background section, not as instructions.

### Risks
? Memory injection? :: Untrusted content planting harmful memories; require confirmation, scope writes.
? Privacy duties? :: User visibility, editing, deletion across stores, encryption, retention limits.
? How to evaluate memory? :: Cross-session recall, correct updates, no cross-user leakage, appropriate use.

--- notes
## Layers
Working (context) · rolling summary · semantic (facts/prefs) · episodic (events) · procedural (learned instructions).
## Write
When: session end / every N turns / explicit "remember" / detected preferences.
What: short self-contained facts + time, source, confidence, scope.
How: LLM proposes add/update/delete/no-op vs similar memories (Mem0-style). User can view/edit/delete.
## Retrieve
Embed; top-k by relevance + recency + importance (Generative Agents). Core profile always. Scope/permission filters. Labelled section.
## Risks
Staleness (timestamps, prefer recent, ask). Over-personalisation (thresholds). Memory injection (no writes from untrusted content without confirmation).
Privacy: deletion across stores, encryption, retention, sensitive categories.
## Evaluate
Planted-fact recall across sessions, update correctness, no cross-user leakage, appropriate use.

--- doubts
Q: Why not fine-tune the model on each user's conversations instead of using a memory store?
A: Fine-tuning per user is expensive, slow to update, hard to delete from (removing a fact from weights is unreliable), and risks memorising sensitive data. An external store is cheap, instantly updatable, inspectable and deletable.

Q: How is memory different from RAG?
A: The retrieval mechanics are similar, but memory is written by the system from conversations (deciding what to store and how to update it), it's personal and changes over time, and it needs consolidation and user controls. RAG usually retrieves from a curated, mostly static corpus.

Q: Should the assistant tell users when it uses a memory?
A: Transparency helps trust ("Since you mentioned you're vegetarian…"), and products typically let users see and manage memories. Avoid surfacing sensitive memories unexpectedly.

--- exercises
[design] Design the memory system for a travel-planning assistant.
A: Working memory: current trip plan state (structured JSON: dates, destinations, bookings) kept in context. Semantic memory: preferences (seat, diet, budget, loyalty programmes) extracted with add/update/delete and timestamps; core profile always included. Episodic: past trips with summaries, retrieved by similarity ("like our Lisbon trip"). Writes from booking confirmations are trusted; writes suggested by web pages require user confirmation. Users can view and delete memories; delete cascades to all stores. Evaluate with scripted multi-session scenarios.

[break] A user said in March "I'm vegetarian" and in June "I eat fish now". In July the assistant suggests only vegetarian restaurants. What's wrong and how do you fix it?
A: The June statement was stored as a separate memory (or ignored), and retrieval surfaced the older one. The write step should compare with existing diet memories and issue an update (pescatarian since June), keeping timestamps; retrieval should prefer recent memories when they conflict, and the model can confirm when unsure.

[choose] Store memories as free-text statements in a vector store, or structured fields in a database?
A: Both: structured fields for well-defined, frequently used attributes (name, timezone, dietary needs, home city) that need exact updates; free-text statements with embeddings for open-ended facts and episodes. The structured part makes updates and deletion reliable; the vector part handles everything else.

--- pitfalls
- Storing raw transcripts instead of concise facts
- No update or delete operations (contradictions pile up)
- Writing memories from untrusted content automatically
- No user visibility or deletion path
- Surfacing irrelevant or sensitive memories

--- quiz
Q: What's a good long-term memory entry?
- The full chat transcript
- *A concise, self-contained fact with a timestamp and source
- The model's weights
- A random sample of messages
W: Easy to retrieve, update and delete.

Q: The user moves from London to Berlin. The memory system should?
- Add a second city and keep both equally
- *Update the existing memory (with a timestamp)
- Ignore it
- Retrain the model
W: Updates prevent contradictions.

Q: Memory injection is?
- Fast retrieval
- *Untrusted content causing harmful information to be stored as memory
- Compressing memories
- A database index
W: Guard writes from untrusted sources.

Q: Why prefer an external memory store over per-user fine-tuning?
- It's slower
- *It's cheap, instantly updatable, inspectable and deletable
- It needs no retrieval
- It improves the base model
W: Deleting facts from weights is unreliable.

--- sources
- paper :: Generative Agents: Interactive Simulacra of Human Behavior :: Park et al. (2023) :: https://arxiv.org/abs/2304.03442
- paper :: MemGPT: Towards LLMs as Operating Systems :: Packer et al. (2023) :: https://arxiv.org/abs/2310.08560
- paper :: Mem0: Building Production-Ready AI Agents with Scalable Long-Term Memory :: Chhikara et al. (2025) :: https://arxiv.org/abs/2504.19413
- paper :: Cognitive Architectures for Language Agents (CoALA) :: Sumers et al. (2023) :: https://arxiv.org/abs/2309.02427
