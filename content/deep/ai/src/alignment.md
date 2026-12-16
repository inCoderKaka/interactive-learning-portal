=== sft-chat
blurb: Turning a base model into an assistant with supervised fine-tuning: instruction data and where it comes from, chat templates and special tokens, loss masking on prompts, data quality over quantity, multi-turn and tool-use data, and what SFT can and can't fix.
signals: "How do you turn a pretrained LLM into a chatbot?" | "What is instruction tuning?" | "Why mask the prompt tokens in the loss?" | Designing a fine-tuning dataset
widgets: chat-template
prereq: transformer-families, pretraining-data

--- lesson
:::words
- **Base model**: a pretrained model that continues text; it doesn't follow instructions reliably.
- **Supervised fine-tuning (SFT)**: further training on example conversations showing the desired behaviour.
- **Instruction tuning**: SFT on many (instruction, response) pairs across tasks.
- **Chat template**: the exact text format, with special tokens, that marks system, user and assistant turns.
- **Loss masking**: computing the training loss only on the assistant's tokens, not on the prompt.
- **Post-training**: everything after pretraining: SFT, preference tuning, RL.
:::

## The problem in plain words

A base model trained on the internet is a brilliant autocomplete: ask it "What's the capital of France?" and it might continue with three more quiz questions, because that's what the web looks like. To make it an **assistant** that answers, follows instructions, refuses harmful requests and uses a consistent format, you fine-tune it on examples of exactly that behaviour. SFT is the first and simplest step of post-training, and it shapes format and style more than knowledge.

:::eli5
A widely read new employee who has never had a job: they know a lot but don't know how to behave at work. You give them a binder of example customer conversations handled well, and they practise until they respond like that. That binder is SFT data.
:::

## The data

Each example is a conversation: optional system prompt, user turns, assistant turns (and possibly tool calls and tool results). Sources:

- **Human-written demonstrations**: expert annotators write ideal responses (InstructGPT used ~13k). Expensive; highest quality.
- **Converted NLP datasets**: thousands of tasks reformatted as instructions (FLAN, T0, Super-NaturalInstructions); broad but stilted.
- **Synthetic data** from stronger models (self-instruct, distillation), filtered and verified: now the bulk for many models.
- **Domain data**: support transcripts, code reviews, internal documentation Q&A.

**Quality beats quantity**: LIMA showed ~1,000 carefully curated examples produce a capable assistant from a strong base model, supporting the "superficial alignment hypothesis" (knowledge comes from pretraining; SFT mostly teaches format and style). In practice, frontier models use hundreds of thousands to millions of examples, curated for diversity (tasks, difficulty, languages), correctness and safety.

## Chat templates

The model sees one flat token sequence. A template marks roles, e.g. (illustrative):

```text
<start_of_turn>user
How do I reverse a list in Python?<end_of_turn>
<start_of_turn>model
Use slicing: items[::-1], or items.reverse() to do it in place.<end_of_turn>
```

Every model family has its own markers; the template used at inference must match training exactly, or quality drops sharply. Libraries provide `apply_chat_template`. See how a conversation becomes tokens and which ones carry loss:

[[widget:chat-template]]

## Training details

- **Loss masking**: compute cross-entropy only on assistant tokens (set prompt labels to an ignore index). The model shouldn't learn to generate user messages or system prompts; it learns to *respond*.
- **Packing**: concatenate short examples into full-length sequences (with attention masks that stop examples attending to each other) to avoid wasting compute on padding.
- **Hyperparameters**: small learning rate (e.g. 1e-5 to 2e-5 for full fine-tuning), 1–3 epochs; more epochs overfit and degrade general ability.
- **Full fine-tuning or LoRA** (fine-tuning chapter).
- **Multi-turn**: include conversations where context from earlier turns matters; train on every assistant turn.
- **Tool use**: include examples with function-call outputs in the model's turn and tool results in a "tool" turn, so the model learns when and how to call tools (agents chapter).
- **Safety**: include refusals for harmful requests and, just as important, helpful answers to borderline-but-fine requests, to avoid over-refusal.

## What SFT can't fix well

- It imitates demonstrations, including their mistakes; it can't exceed the quality of the best examples.
- It teaches "what a good answer looks like" but not fine-grained preferences between two plausible answers (helpfulness vs verbosity, tone): **preference tuning** does that (next pages).
- Training on facts the base model doesn't know can teach it to **hallucinate** confidently (it learns to produce fact-shaped answers without grounding); new knowledge is better added via pretraining or retrieval.
- **Catastrophic forgetting**: narrow fine-tuning can erode general skills; mix in general data and evaluate broadly.

## Interview angles

- "Base model to assistant?" SFT on curated instruction/chat data with a template and loss masking, then preference tuning (RLHF/DPO), plus safety data and evaluation.
- "Why mask prompts?" Learn to respond, not to imitate users; avoid wasting capacity on prompt text.
- "Fine-tune for our company's tone?" Curate a few thousand high-quality examples; LoRA; evaluate with blind comparisons; watch for forgetting.

--- revise
### Basics
? What does SFT teach a base model? :: To follow instructions and respond in the desired format and style.
? Superficial alignment hypothesis (LIMA)? :: Knowledge comes from pretraining; ~1k curated examples mostly teach format.
? Sources of SFT data? :: Human demonstrations, converted NLP tasks, filtered synthetic data, domain transcripts.

### Mechanics
? Chat template? :: Special tokens marking system/user/assistant turns; must match between training and inference.
? Loss masking? :: Only assistant tokens contribute to the loss.
? Packing? :: Concatenate short examples into full sequences with masks to avoid padding waste.
? Typical SFT hyperparameters? :: LR ~1e-5–2e-5 (full FT), 1–3 epochs.

### Limits
? Why can SFT on unknown facts cause hallucination? :: It teaches producing fact-shaped answers without the knowledge behind them.
? What does SFT not capture well? :: Fine-grained preferences between plausible answers (needs preference tuning).
? Catastrophic forgetting fix? :: Mix in general data; evaluate broadly; prefer LoRA for narrow tasks.

--- notes
## Purpose
Base model = autocomplete. SFT → assistant behaviour: follow instructions, format, style, refusals.
## Data
Human demos (InstructGPT ~13k) · FLAN-style converted tasks · synthetic/distilled (filtered) · domain logs.
LIMA: ~1k curated examples → superficial alignment hypothesis. Diversity, correctness, safety (and anti-over-refusal).
## Format
Chat template with special role tokens; identical at inference (apply_chat_template).
## Training
Loss on assistant tokens only (ignore_index for prompt). Packing with cross-example masks.
LR 1e-5–2e-5, 1–3 epochs. Full FT or LoRA. Multi-turn; tool-call turns.
## Limits
Imitates demos (ceiling = best data). No fine preferences → RLHF/DPO.
New facts in SFT → confident hallucination; use pretraining/RAG. Forgetting → mix general data.

--- doubts
Q: If SFT works with 1,000 examples, why do labs use millions?
A: LIMA showed a strong base can get basic assistant behaviour from few examples. Production assistants need breadth: coding, maths, many languages, tool use, safety cases, long conversations, specific formats. Each needs coverage, and synthetic pipelines make large, verified datasets cheap.

Q: What happens if the inference template differs from training (an extra newline, missing token)?
A: The model is out of its trained distribution: it may ignore the system prompt, continue the user's turn, or degrade in quality. Small template differences cause surprisingly large drops, so use the tokenizer's built-in template.

Q: Should I fine-tune to add my company's knowledge?
A: Usually no: use retrieval (RAG) for knowledge that changes or must be cited. Fine-tune for behaviour (format, tone, tool use, domain reasoning style). Fine-tuning facts in is unreliable and can increase hallucination.

--- exercises
[design] Build an SFT dataset to make a model a good internal code-review assistant.
A: Collect real review comments from past code reviews paired with diffs (filter for high-quality, accepted comments), plus synthetic examples where a strong model reviews diffs and engineers rate and edit them. Include: bug-finding comments, style suggestions, "looks good" when appropriate (to avoid nitpicking), questions when intent is unclear, and refusals to approve security-risky code. Format as chat with the diff in the user turn; mask the loss to the review text. Hold out reviews for evaluation with engineer side-by-side ratings; check general coding ability didn't regress.

[break] After SFT on 50,000 customer-support transcripts, the assistant confidently invents refund policies. Why, and what would you change?
A: Transcripts contain agents stating policies; the model learned to produce policy-shaped statements, not the policies themselves, so it fabricates when unsure. Ground answers with retrieval over the current policy documents, include examples where the agent says it will check or escalates, remove outdated policy statements from training data, and evaluate faithfulness to sources.

[estimate] You pack SFT examples averaging 600 tokens into 4,096-token sequences. Compared with padding each example to 4,096, how much compute do you save?
A: Padded: each example costs a 4,096-token sequence, so useful tokens are 600/4096 ≈ 15%. Packed: nearly 100% useful. Roughly 6–7× fewer sequences (and compute) for the same data.

--- pitfalls
- Mismatched chat templates between training and serving
- Computing loss on prompt tokens
- Many epochs on narrow data (forgetting, overfitting)
- Using SFT to inject facts instead of retrieval
- Safety data that only teaches refusals (over-refusal)

--- quiz
Q: What does loss masking in SFT do?
- Hides user data from logs
- *Restricts the loss to the assistant's tokens
- Masks future tokens in attention
- Removes stop words
W: The model learns to respond, not to imitate prompts.

Q: LIMA's main finding?
- SFT needs millions of examples
- *A strong base model can become a good assistant with ~1,000 high-quality examples
- RLHF is unnecessary for safety
- Chat templates don't matter
W: Supporting the superficial alignment hypothesis.

Q: Why can fine-tuning on facts the model doesn't know increase hallucination?
- It deletes weights
- *The model learns to produce confident fact-like answers without grounding
- It changes the tokenizer
- It lowers the learning rate
W: Retrieval is the better way to add changing knowledge.

Q: What should a chat model's inference template be?
- Any readable format
- *Exactly the template used in fine-tuning
- Plain text without special tokens
- JSON only
W: Mismatches push the model out of distribution.

--- sources
- paper :: Training language models to follow instructions with human feedback (InstructGPT) :: Ouyang et al., OpenAI (2022) :: https://arxiv.org/abs/2203.02155
- paper :: Finetuned Language Models Are Zero-Shot Learners (FLAN) :: Wei et al., Google (2021) :: https://arxiv.org/abs/2109.01652
- paper :: LIMA: Less Is More for Alignment :: Zhou et al., Meta (2023) :: https://arxiv.org/abs/2305.11206
- article :: Chat templates :: Hugging Face documentation :: https://huggingface.co/docs/transformers/main/en/chat_templating

=== rlhf-ppo
blurb: Reinforcement learning from human feedback: collecting preference comparisons, training a reward model with the Bradley–Terry loss, optimising the policy with PPO against a KL penalty to the reference model, reward hacking, and RLAIF and constitutional AI.
signals: "Explain RLHF end to end" | "Why the KL penalty?" | "How is the reward model trained?" | "What is reward hacking?"
widgets: rlhf
prereq: sft-chat, probability-ml

--- lesson
:::words
- **Preference data**: pairs of model responses to the same prompt with a human judgement of which is better.
- **Reward model (RM)**: a model that scores a response; trained to agree with human preferences.
- **Policy**: in RL terms, the language model being trained (it chooses tokens = actions).
- **Reference model**: a frozen copy of the starting (SFT) model, used to keep the policy from drifting too far.
- **PPO** (proximal policy optimisation): an RL algorithm that improves the policy in small, clipped steps.
- **KL penalty**: a cost for how much the policy's token probabilities differ from the reference model's.
- **Reward hacking**: the policy finding ways to get high reward that humans don't actually want.
:::

## The problem in plain words

SFT shows the model good answers, but "good" has many shades: helpful but concise, honest about uncertainty, safe without being preachy. It's much easier for people to **compare** two answers ("this one is better") than to write the perfect one. RLHF turns those comparisons into a training signal: learn a reward model that predicts human preferences, then use reinforcement learning to make the assistant produce answers the reward model scores highly, without straying too far from the sensible SFT model. This is how InstructGPT and early ChatGPT were made much more helpful.

:::eli5
A chef can't write the perfect recipe, but customers can easily say which of two dishes they prefer. Collect thousands of these taste tests, train a "virtual food critic" that predicts customers' choices, then let the chef experiment, guided by the critic, while a rule says "don't change your cooking style too wildly from what you learned in cooking school".
:::

## Step 1: preference data

For many prompts, sample 2–4 responses from the SFT model (sometimes from several models), and have raters choose the better one (or rank them), following guidelines about helpfulness, honesty and harmlessness. Typical datasets: tens to hundreds of thousands of comparisons. Agreement between raters is often only 65–75%, so preferences are noisy.

## Step 2: reward model

Start from the SFT model, replace the LM head with a scalar output $r_\phi(x, y)$. Train with the **Bradley–Terry** model: the probability that the chosen response $y_w$ beats the rejected $y_l$ is $\sigma(r(x, y_w) - r(x, y_l))$, so

$$L_{\text{RM}} = -\mathbb{E}\big[\log\sigma\big(r_\phi(x, y_w) - r_\phi(x, y_l)\big)\big]$$

It's logistic regression on reward differences. Rewards are only meaningful relative to each other (adding a constant changes nothing). Evaluate the RM's accuracy on held-out comparisons (often ~70%).

## Step 3: RL with PPO

Maximise expected reward while staying close to the reference SFT model:

$$\max_\theta\; \mathbb{E}_{x,\,y \sim \pi_\theta}\big[r_\phi(x, y)\big] - \beta\, D_{\text{KL}}\big(\pi_\theta(\cdot \mid x)\,\|\,\pi_{\text{ref}}(\cdot \mid x)\big)$$

In practice the KL term is applied per token as a penalty, $-\beta \log\frac{\pi_\theta(y_t \mid \cdot)}{\pi_{\text{ref}}(y_t \mid \cdot)}$, and the RM's score is added at the end of the response. **PPO** then:

1. Samples responses from the current policy (rollouts).
2. Computes per-token rewards and **advantages** (how much better each action was than expected) using a learned **value model** (critic) and generalised advantage estimation.
3. Updates the policy with a **clipped** objective, $\min\big(\rho A,\ \text{clip}(\rho, 1-\epsilon, 1+\epsilon)A\big)$, where $\rho$ is the ratio of new to old token probabilities, so each update can't move too far.

That means four models in memory: policy, reference, reward model and value model, which makes PPO-based RLHF expensive and finicky. Step through the loop below and see what the KL penalty does to reward hacking:

[[widget:rlhf]]

## Why the KL penalty

- The reward model is only accurate near the distribution it was trained on (SFT outputs). Without a leash, the policy drifts into strange text that exploits RM errors (**reward hacking** / over-optimisation): very long answers, flattery, repeated phrases the RM likes.
- KL keeps outputs fluent and diverse (the reference model's language ability is preserved).
- $\beta$ trades reward gains against drift; Gao et al. showed true quality first rises then falls as the policy optimises the proxy reward harder (measured by KL distance): Goodhart's law in action.

## Variants

- **RLAIF**: use an AI model (prompted with principles) instead of humans to produce preference labels: cheaper and scalable; quality depends on the labeller.
- **Constitutional AI** (Anthropic): a model critiques and revises its own responses according to written principles (SFT stage), then AI preference labels guided by the constitution train the reward model (RL stage); reduces harmful outputs with fewer human labels of harmful content.
- **Process vs outcome rewards** and RL with verifiable rewards (reasoning chapter).
- Simpler offline alternatives like **DPO** (next page) skip the reward model and PPO entirely.

## Interview angles

- "RLHF end to end?" SFT → preference comparisons → Bradley–Terry reward model → PPO maximising reward − β·KL to the SFT reference → evaluate with human side-by-sides.
- "Why KL?" Stop reward hacking and preserve language quality; the RM is only reliable near its training distribution.
- "Problems with RLHF?" Expensive (4 models), unstable, reward hacking, noisy labels, sycophancy and verbosity biases learned from raters.

--- revise
### Pipeline
? Three stages of RLHF? :: SFT → reward model from comparisons → RL (PPO) against the RM with a KL penalty.
? Why comparisons instead of written answers? :: People judge which answer is better far more easily and consistently than writing ideal ones.

### Reward model
? Bradley–Terry loss? :: −log σ(r(x, y_w) − r(x, y_l)).
? Are reward values absolute? :: No: only differences matter.
? Typical RM accuracy? :: ~65–75% on held-out comparisons.

### RL step
? RLHF objective? :: E[r(x, y)] − β·KL(π_θ ‖ π_ref).
? PPO clipping? :: min(ρA, clip(ρ, 1−ε, 1+ε)A): limits each update's change.
? Models in memory for PPO RLHF? :: Policy, reference, reward model, value model.
? Reward hacking? :: Exploiting reward-model errors (length, flattery) for high reward without real quality.

### Variants
? RLAIF? :: AI-generated preference labels instead of human ones.
? Constitutional AI? :: Self-critique and revision against written principles, then AI preferences for RL.

--- notes
## Data
Prompts → 2–4 sampled responses → rater picks/ranks (helpful, honest, harmless). 10⁴–10⁵ comparisons; agreement ~65–75%.
## Reward model
SFT backbone + scalar head. Bradley–Terry: L = −log σ(r_w − r_l). Relative scores. Held-out accuracy ~70%.
## PPO
max E[r] − β KL(π‖π_ref); per-token KL penalty, RM score at end.
Rollouts → rewards + value model → GAE advantages → clipped ratio objective min(ρA, clip(ρ,1±ε)A).
4 models: policy, reference, RM, critic. Expensive, unstable.
## KL
RM reliable only near SFT distribution → prevents hacking (length, flattery, repetition), keeps fluency.
Over-optimisation: true quality ↑ then ↓ with KL (Gao et al.).
## Variants
RLAIF (AI labels). Constitutional AI (principles → critique/revise SFT → AI prefs RL). DPO (offline, no RM/PPO). Verifiable rewards (reasoning).
## Remember
Three stages: SFT → reward model from comparisons → RL (PPO) with a KL penalty.
Comparisons beat written answers: people judge "which is better" faster and more consistently.
Reward values are relative: only differences between answers matter.
Reward hacking: exploiting RM errors (length, flattery) for reward without real quality.
PPO clipping limits how far each update moves the policy.

--- doubts
Q: Why not just fine-tune on the preferred responses with SFT?
A: That uses only the winners and ignores what made the losers worse. Preference methods learn from the *difference*, so the model is pushed away from specific failure patterns (verbosity, evasion), and RL lets it improve beyond the quality of any single demonstration by exploring its own responses.

Q: What is sycophancy and how does RLHF cause it?
A: Telling users what they want to hear (agreeing with wrong claims, excessive praise). Raters tend to prefer agreeable, confident answers, so the reward model learns to reward them, and RL amplifies it. Mitigations: rater guidelines, targeted evaluation, preference data that rewards respectful disagreement.

Q: Is PPO still used, or has DPO replaced it?
A: Both are used. DPO and its variants are popular because they're simple and stable. Online RL (PPO, GRPO and others) remains important, especially where rewards can be computed (code tests, maths answers) and for frontier models, because sampling fresh responses from the current policy gives a signal offline methods lack.

--- exercises
[estimate] A reward model scores response A at 2.1 and B at 0.4 for the same prompt. Under Bradley–Terry, what's the predicted probability a human prefers A?
A: $\sigma(2.1 - 0.4) = \sigma(1.7) \approx 0.85$. Only the difference matters; scores of 12.1 and 10.4 would predict the same.

[break] After RLHF, average response length grew from 180 to 520 tokens and users complain about rambling, though reward scores went up. What happened and how do you fix it?
A: Reward hacking on a length bias: raters (and so the RM) slightly preferred longer, more thorough answers, and RL exploited it. Fixes: length-controlled RM training (pairs matched for length, or a length penalty), increase β, cap or penalise length in the reward, evaluate with length-controlled win rates, and refresh preference data with explicit guidance on concision.

[design] Design the human preference data collection for a coding assistant's RLHF.
A: Prompts from real (consented, anonymised) user requests across languages and difficulty; for each, 2–4 responses from current models at different temperatures. Raters are experienced engineers who run the code where possible; guidelines prioritise correctness, then clarity, then concision; mark ties and "both bad". Collect per-aspect ratings (correctness, style, safety) as well as overall preference. Measure inter-rater agreement and calibrate with gold comparisons. Augment with automated signals (tests passing) for an RLAIF/verifiable-reward component.

--- pitfalls
- RL without a KL penalty or reference model
- Trusting reward-model scores far from its training distribution
- Ignoring length and sycophancy biases in preference data
- Treating reward increases as quality increases without human evaluation
- Underestimating the memory and stability costs of PPO

--- quiz
Q: The reward model in RLHF is trained on?
- Next-token prediction
- *Pairwise human preference comparisons with a Bradley–Terry loss
- Expert-written answers only
- Code execution results only
W: It learns to score preferred responses higher.

Q: What does the KL penalty do?
- Speeds up training
- *Keeps the policy close to the reference model, limiting reward hacking and preserving fluency
- Increases response length
- Trains the reward model
W: The RM is only reliable near its training distribution.

Q: PPO's clipping prevents?
- Overfitting the RM
- *Excessively large policy updates in one step
- The KL term
- Long responses
W: The probability ratio is clipped to [1 − ε, 1 + ε].

Q: In RLAIF, preference labels come from?
- Users' clicks
- *An AI model following given principles
- Random sampling
- The tokenizer
W: It replaces most human labelling with model judgements.

--- sources
- paper :: Training language models to follow instructions with human feedback :: Ouyang et al., OpenAI (2022) :: https://arxiv.org/abs/2203.02155
- paper :: Deep reinforcement learning from human preferences :: Christiano et al. (2017) :: https://arxiv.org/abs/1706.03741
- paper :: Proximal Policy Optimization Algorithms :: Schulman et al., OpenAI (2017) :: https://arxiv.org/abs/1707.06347
- paper :: Constitutional AI: Harmlessness from AI Feedback :: Bai et al., Anthropic (2022) :: https://arxiv.org/abs/2212.08073
- paper :: Scaling Laws for Reward Model Overoptimization :: Gao, Schulman, Hilton, OpenAI (2022) :: https://arxiv.org/abs/2210.10760

=== dpo-preferences
blurb: Direct preference optimisation derived from the RLHF objective: the closed-form optimal policy, the implicit reward, the DPO loss and its gradient, β, and the family of offline and online preference methods (IPO, KTO, ORPO, SimPO, online DPO), with their failure modes.
signals: "Explain DPO and how it relates to RLHF" | "Why doesn't DPO need a reward model?" | "Offline vs online preference optimisation?" | Choosing a post-training method
widgets: dpo-margin
prereq: rlhf-ppo

--- lesson
:::words
- **DPO** (direct preference optimisation): training the language model directly on preference pairs with a classification-style loss, without a separate reward model or RL loop.
- **Implicit reward**: in DPO, the log-ratio of the policy's and reference model's probabilities acts as the reward.
- **Offline**: training on a fixed dataset of preferences collected earlier.
- **Online / on-policy**: generating new responses from the current model during training and labelling them.
- **β**: a strength parameter controlling how far the policy may move from the reference.
:::

## The problem in plain words

RLHF works but is heavy: train a reward model, then run PPO with four models in memory and many fiddly hyperparameters. DPO (Rafailov et al., 2023) showed that the same objective can be optimised with a simple loss on preference pairs, as easy as supervised fine-tuning. It quickly became the default first preference-tuning method for open models, and interviewers like asking for its derivation because it connects RL, probability and classification.

:::eli5
Instead of hiring a food critic to score dishes and then having the chef experiment, you show the chef pairs of dishes ("customers liked this one more than that one") and directly nudge the recipe toward the liked dish and away from the other, while keeping it close to the original recipe.
:::

## Deriving DPO

The RLHF objective (previous page): maximise $\mathbb{E}[r(x, y)] - \beta\,\text{KL}(\pi \,\|\, \pi_{\text{ref}})$. Its optimal solution has a closed form:

$$\pi^*(y \mid x) = \frac{1}{Z(x)}\,\pi_{\text{ref}}(y \mid x)\,\exp\!\left(\frac{r(x, y)}{\beta}\right)$$

Rearrange to express the reward in terms of the policy:

$$r(x, y) = \beta\log\frac{\pi^*(y \mid x)}{\pi_{\text{ref}}(y \mid x)} + \beta\log Z(x)$$

Plug this into the Bradley–Terry preference model. The intractable $Z(x)$ cancels because both responses share the prompt:

$$P(y_w \succ y_l) = \sigma\!\left(\beta\log\frac{\pi(y_w \mid x)}{\pi_{\text{ref}}(y_w \mid x)} - \beta\log\frac{\pi(y_l \mid x)}{\pi_{\text{ref}}(y_l \mid x)}\right)$$

Maximum likelihood over preference pairs gives the **DPO loss**:

$$L_{\text{DPO}} = -\mathbb{E}\left[\log\sigma\!\left(\beta\Big(\log\tfrac{\pi_\theta(y_w)}{\pi_{\text{ref}}(y_w)} - \log\tfrac{\pi_\theta(y_l)}{\pi_{\text{ref}}(y_l)}\Big)\right)\right]$$

(log-probabilities are sums over the response's tokens). So the language model **is** the reward model: $\hat r = \beta\log(\pi_\theta/\pi_{\text{ref}})$ is its implicit reward.

## What the gradient does

The gradient increases the log-probability of the chosen response and decreases the rejected one's, weighted by $\sigma(\hat r_l - \hat r_w)$: **how wrong the model currently is** about that pair. Pairs it already ranks correctly with a big margin contribute little. $\beta$ (typically 0.1) plays the role of the KL strength: small $\beta$ lets the policy move further. Adjust the log-ratios below and watch the loss and its weight:

[[widget:dpo-margin]]

## Practical recipe

1. Start from the SFT model; freeze a copy as $\pi_{\text{ref}}$ (only its log-probs are needed, which can be precomputed).
2. Preference pairs: human, AI-labelled (e.g. UltraFeedback), or **on-policy** pairs sampled from the SFT model and labelled by a reward model or judge (much better than pairs from other models).
3. Train 1–3 epochs with a small learning rate (~5e-7 to 5e-6 for full fine-tuning), $\beta \approx 0.1$.
4. Evaluate with held-out preference accuracy, side-by-side judgements, and capability benchmarks (to catch regressions).

Memory: two models (policy + reference), no sampling loop: about SFT's cost.

## Failure modes

- **Both log-probabilities fall**: DPO only cares about the *difference*, so it can lower the chosen response's probability too, as long as the rejected falls faster; outputs can drift or degrade. Mitigations: add an SFT (NLL) term on chosen responses (RPO), or use variants.
- **Over-optimisation and verbosity**: like RLHF, it exploits label biases (length); length-normalised variants help.
- **Distribution mismatch**: pairs from other models are off-policy; the model learns less. Iterative/online DPO (re-sample from the current model each round, label, retrain) fixes much of the gap with RL.
- **Overfitting** with many epochs on small preference sets.

## The family

| Method | Idea |
|---|---|
| **IPO** | Squared loss on the log-ratio margin to avoid over-fitting deterministic preferences |
| **KTO** | Works with unpaired thumbs-up/thumbs-down data using a prospect-theory loss |
| **ORPO** | Folds preference into SFT with an odds-ratio term; no reference model |
| **SimPO** | Uses length-normalised average log-probability as the implicit reward; no reference model; a target margin |
| **Online / iterative DPO** | Fresh on-policy samples labelled each round |
| **GRPO / PPO** | Online RL with explicit rewards (reasoning page) |

## Choosing

- Fixed preference data, limited compute, want simplicity: **DPO** (or SimPO/ORPO).
- Only binary feedback (thumbs): **KTO**.
- Verifiable rewards (tests, maths answers) or want the best possible results with compute: **online RL** (PPO/GRPO) or iterative DPO.

## Interview angles

- "Derive DPO." Closed-form optimal policy of the KL-regularised objective → reward as β·log ratio + β log Z → into Bradley–Terry; Z cancels → logistic loss on log-ratio differences.
- "Why no reward model?" The policy's log-ratio against the reference is the implicit reward.
- "DPO vs PPO?" Offline, simple, stable, cheap vs online, explores, uses explicit rewards, more powerful but complex.

--- revise
### Derivation
? Optimal policy of the KL-regularised RL objective? :: π* ∝ π_ref · exp(r/β).
? Reward in terms of the optimal policy? :: r = β log(π*/π_ref) + β log Z(x).
? Why does Z(x) disappear? :: It's the same for both responses to a prompt, so it cancels in the preference difference.
? DPO loss? :: −log σ(β[log π(y_w)/π_ref(y_w) − log π(y_l)/π_ref(y_l)]).
? Implicit reward? :: β log(π_θ / π_ref).

### Behaviour
? What weights DPO's gradient per pair? :: σ(r̂_l − r̂_w): how wrong the current model is about the pair.
? Role of β? :: KL strength: smaller β lets the policy move further from the reference.
? Typical β and LR? :: β ≈ 0.1; LR ~5e-7–5e-6.

### Problems and variants
? Why can both log-probs fall? :: DPO only optimises the difference.
? Why are on-policy pairs better? :: They match the model's own distribution; off-policy pairs teach less.
? KTO? :: Unpaired thumbs-up/down data.
? SimPO? :: Length-normalised implicit reward, no reference model.
? When prefer online RL? :: Verifiable rewards, max quality with compute.

--- notes
## Derivation
RLHF: max E[r] − β KL(π‖π_ref) → π* = π_ref exp(r/β)/Z.
r = β log(π*/π_ref) + β log Z → Bradley–Terry → Z cancels.
L = −log σ(β[log π_θ(y_w)/π_ref(y_w) − log π_θ(y_l)/π_ref(y_l)]) (sum token log-probs).
Implicit reward r̂ = β log(π_θ/π_ref).
## Gradient
↑ log π(y_w), ↓ log π(y_l), weighted σ(r̂_l − r̂_w). β ≈ 0.1.
## Recipe
SFT init + frozen ref (precompute log-probs). On-policy pairs labelled by RM/judge > off-policy. 1–3 epochs, LR 5e-7–5e-6.
Two models, no sampling loop ≈ SFT cost.
## Failures
Both log-probs fall → add NLL on chosen (RPO). Length bias → normalise. Off-policy → iterative/online DPO. Overfit small sets.
## Family
IPO (squared margin) · KTO (unpaired) · ORPO (odds ratio in SFT, no ref) · SimPO (avg log-prob, margin, no ref) · online/iterative DPO · PPO/GRPO.

--- doubts
Q: Is DPO exactly equivalent to RLHF?
A: It optimises the same objective under the Bradley–Terry assumption, if training converged on the full data distribution. In practice it's offline: it only sees fixed pairs and never samples from its current policy, so it can behave differently from online RL, which explores. That's why online/iterative variants exist.

Q: Do I still need a reward model with DPO?
A: Not for the loss itself. But you often use one (or an LLM judge) to label on-policy pairs for iterative DPO, and to evaluate. The difference is that the reward model isn't inside the optimisation loop.

Q: Why does length normalisation matter?
A: Summed log-probabilities scale with length, so long responses can get extreme log-ratios and dominate; combined with raters' length bias, DPO can drift toward verbosity. Averaging per token (SimPO) or length-controlled data reduces this.

--- exercises
[estimate] For a pair, the policy's log-probabilities are −40 (chosen) and −45 (rejected); the reference's are −42 and −44. With β = 0.1, compute the implicit rewards, the margin, the loss and the gradient weight.
A: $\hat r_w = 0.1(-40 + 42) = 0.2$; $\hat r_l = 0.1(-45 + 44) = -0.1$. Margin 0.3. Loss $= -\log\sigma(0.3) \approx 0.554$. Gradient weight $\sigma(-0.3) \approx 0.43$: the model is right but not confidently, so the pair still pushes.

[design] You have 200k historical thumbs-up/thumbs-down ratings on assistant answers (not pairs) and a budget for one fine-tuning run. Which method and why?
A: KTO, designed for unpaired binary feedback. Alternatively, construct pairs by matching up- and down-voted answers to the same or very similar prompts and run DPO, but you'd lose most data. Clean the data (remove ratings on obviously broken outputs, balance by prompt type), hold out a set for evaluation, and check for length and tone biases in the ratings.

[break] After DPO, preference accuracy on held-out pairs is 85%, but answers became generic and sometimes repetitive. What might be happening?
A: DPO may have lowered the absolute likelihood of good responses (both log-probs fell) or over-optimised on biases in the pairs, pushing the policy away from fluent text. Check log-probs of chosen responses over training, add an NLL term on chosen responses, raise β, reduce epochs, and use on-policy pairs.

--- pitfalls
- Using off-policy pairs from very different models and expecting RL-level gains
- Too many epochs on a small preference set
- Ignoring the chosen response's falling likelihood
- No capability regression checks after preference tuning
- Treating held-out preference accuracy as the final quality measure

--- quiz
Q: What replaces the reward model in DPO?
- A value model
- *The policy's log-probability ratio against the reference model
- Human labels at inference
- PPO
W: The implicit reward is β log(π/π_ref).

Q: Why does the partition function Z(x) cancel in DPO?
- It's always 1
- *It depends only on the prompt, and both responses share the prompt
- β removes it
- The reference model absorbs it
W: The preference model uses a difference of rewards.

Q: Which method suits unpaired thumbs-up/down data?
- DPO
- IPO
- *KTO
- PPO
W: KTO doesn't need pairs.

Q: Increasing β in DPO tends to?
- Let the policy move further from the reference
- *Keep the policy closer to the reference
- Remove the reference model
- Increase response length
W: β plays the role of the KL strength.

--- sources
- paper :: Direct Preference Optimization: Your Language Model is Secretly a Reward Model :: Rafailov et al. (NeurIPS 2023) :: https://arxiv.org/abs/2305.18290
- paper :: KTO: Model Alignment as Prospect Theoretic Optimization :: Ethayarajh et al. (2024) :: https://arxiv.org/abs/2402.01306
- paper :: SimPO: Simple Preference Optimization with a Reference-Free Reward :: Meng, Xia, Chen (2024) :: https://arxiv.org/abs/2405.14734
- paper :: A General Theoretical Paradigm to Understand Learning from Human Preferences (IPO) :: Azar et al., DeepMind (2023) :: https://arxiv.org/abs/2310.12036
