=== rnn-lstm
blurb: Recurrent networks for sequences: the hidden state recurrence, backpropagation through time and why gradients vanish or explode, LSTM gates derived step by step, GRUs, bidirectional and stacked RNNs, and where recurrence still matters next to transformers.
signals: "Why did transformers replace RNNs?" | "Explain the LSTM gates" | "Why do RNN gradients vanish?" | Streaming and on-device sequence models, time series
widgets: rnn-unroll
prereq: backpropagation, init-normalisation

--- lesson
:::words
- **Sequence**: ordered data such as words in a sentence, audio frames or daily sales.
- **Recurrent neural network (RNN)**: a network that reads a sequence one step at a time, carrying a **hidden state** (a memory vector) from step to step.
- **Unrolling**: drawing the RNN as one copy per time step, sharing the same weights.
- **Backpropagation through time (BPTT)**: backpropagation applied to the unrolled network.
- **LSTM** (long short-term memory): an RNN cell with gates that control what to remember, forget and output.
- **GRU** (gated recurrent unit): a simpler gated cell with two gates.
- **Gate**: a sigmoid-valued vector (0 to 1) multiplying another vector, letting information through or blocking it.
:::

## The problem in plain words

Many inputs are sequences whose meaning depends on order and on what came before: "not" changes the sentiment of the words after it; yesterday's sales help predict today's. A plain network takes a fixed-size input. A recurrent network reads one element at a time and keeps a running memory, so it can handle any length. RNNs and LSTMs powered translation, speech recognition and text generation until transformers took over around 2018; interviewers still ask about them because the vanishing-gradient story and the gating idea explain much of modern architecture design.

:::eli5
Reading a book one word at a time and keeping a mental summary. A basic RNN rewrites its whole summary at every word, so by chapter ten it has forgotten chapter one. An LSTM keeps a notebook and decides, word by word, what to cross out, what to write down and what to read back.
:::

## The recurrence

At each step $t$, with input $x_t$ and previous hidden state $h_{t-1}$:

$$h_t = \tanh(W_h h_{t-1} + W_x x_t + b), \qquad \hat y_t = W_y h_t$$

The **same** weights are used at every step (weight sharing across time). For language modelling, $\hat y_t$ gives next-token logits; for classification, the last hidden state (or a pooled one) feeds a classifier. Unroll a short sequence below and see the hidden state update step by step:

[[widget:rnn-unroll]]

## Training: backpropagation through time

Unroll the network over the sequence and backpropagate. The gradient from step $t$ back to step $k$ involves the product of Jacobians

$$\frac{\partial h_t}{\partial h_k} = \prod_{j=k+1}^{t} \text{diag}\big(\tanh'(\cdot)\big)\,W_h$$

The same matrix $W_h$ is multiplied again and again, so the product behaves like $W_h^{t-k}$ (linear-algebra page): if its largest singular value is below 1 (and $\tanh' \le 1$ shrinks things further), gradients **vanish** exponentially and the network can't learn long-range dependencies; above 1, they **explode**.

- Exploding: fixed with **gradient clipping**.
- Vanishing: needs architectural change: **gating** (LSTM, GRU), careful initialisation (orthogonal $W_h$), or attention.
- **Truncated BPTT**: backpropagate only $k$ steps (e.g. 100) to save memory, carrying the hidden state forward.
- Sequential computation: step $t$ needs step $t-1$, so training can't be parallelised across time (a key reason transformers won on GPUs/TPUs).

## The LSTM

An LSTM keeps a separate **cell state** $c_t$, a conveyor belt that information can ride along with only small, controlled changes. Gates are sigmoids of the current input and previous hidden state:

$$\begin{aligned}
f_t &= \sigma(W_f[h_{t-1}, x_t] + b_f) & \text{forget gate: what to erase from } c\\
i_t &= \sigma(W_i[h_{t-1}, x_t] + b_i) & \text{input gate: what to write}\\
\tilde c_t &= \tanh(W_c[h_{t-1}, x_t] + b_c) & \text{candidate content}\\
c_t &= f_t \odot c_{t-1} + i_t \odot \tilde c_t & \text{update the cell}\\
o_t &= \sigma(W_o[h_{t-1}, x_t] + b_o) & \text{output gate}\\
h_t &= o_t \odot \tanh(c_t) & \text{exposed hidden state}
\end{aligned}$$

Why it fixes vanishing gradients: $\partial c_t / \partial c_{t-1} = f_t$ (element-wise). When the forget gate is near 1, gradients flow back through many steps almost unchanged: an additive path, like a residual connection through time. Initialising the forget-gate bias to 1 or 2 helps memory early in training. An LSTM has 4× the parameters of a vanilla RNN cell of the same size: $4(d_h(d_h + d_x) + d_h)$.

## GRU and variants

- **GRU**: an **update gate** $z_t$ (how much to replace) and a **reset gate** $r_t$ (how much past to use when proposing new content); no separate cell state; $h_t = (1 - z_t)\odot h_{t-1} + z_t \odot \tilde h_t$. Fewer parameters, often similar accuracy.
- **Bidirectional RNNs**: one RNN reads left-to-right, another right-to-left; concatenate states. Great for tagging and encoding (not for generation, which can't see the future).
- **Stacked RNNs**: several layers, each feeding the next.

## Where recurrence still matters

- **Streaming and on-device**: constant memory and compute per step (no growing attention cache) suits keyboards, speech recognition on phones (RNN-T), and sensors.
- **Time series**: LSTMs/GRUs remain solid baselines alongside gradient-boosted trees and temporal convolutions.
- **Modern recurrent revivals**: state-space models (Mamba) and linear-attention RNNs (RWKV) recover parallel training with recurrent inference (efficient-attention page).

## RNNs vs transformers

| | RNN/LSTM | Transformer |
|---|---|---|
| Training parallelism | Sequential over time | Parallel over positions |
| Long-range dependencies | Hard (bounded by gating) | Direct (any position attends to any other) |
| Inference memory | Constant per step | KV cache grows with length |
| Cost in length | Linear | Quadratic attention |

## Interview angles

- "Why do RNN gradients vanish?" Repeated multiplication by $W_h$ and tanh derivatives across time steps.
- "Explain the LSTM." Cell state with forget/input/output gates; the additive cell update gives a gradient highway.
- "Why did transformers win?" Parallel training and direct long-range attention; RNNs still useful for streaming and constant-memory inference.

--- revise
### RNN
? RNN update? :: h_t = tanh(W_h h_{t−1} + W_x x_t + b), same weights every step.
? BPTT? :: Backprop through the unrolled sequence.
? Why do gradients vanish/explode? :: Products of the same Jacobian over many steps scale like W_h^{t−k}.
? Fix for exploding gradients? :: Gradient clipping.
? Truncated BPTT? :: Backprop only k steps while carrying state forward.

### LSTM / GRU
? LSTM gates? :: Forget, input, output (+ candidate content).
? Cell update? :: c_t = f_t ⊙ c_{t−1} + i_t ⊙ c̃_t.
? Why LSTMs remember longer? :: ∂c_t/∂c_{t−1} = f_t: an additive, gated gradient path.
? Forget-gate bias trick? :: Initialise to 1–2 so the cell remembers early in training.
? GRU gates? :: Update and reset; no separate cell state.
? Bidirectional RNN limitation? :: Can't be used for left-to-right generation.

### Context
? Why transformers replaced RNNs? :: Parallel training and direct long-range attention.
? Where RNNs still help? :: Streaming, on-device constant-memory inference, time-series baselines.

--- notes
## RNN
h_t = tanh(W_h h_{t−1} + W_x x_t + b); ŷ_t = W_y h_t. Weight sharing across time.
BPTT: ∂h_t/∂h_k = Π diag(tanh′)W_h ~ W_h^{t−k} → vanish (σ_max < 1) / explode (> 1).
Clipping for explosion; gating/orthogonal init/attention for vanishing. Truncated BPTT. Sequential → no time parallelism.
## LSTM
f, i, o = σ(W[h_{t−1}, x_t] + b); c̃ = tanh(...); c_t = f⊙c_{t−1} + i⊙c̃; h_t = o⊙tanh(c_t).
∂c_t/∂c_{t−1} = f_t → gradient highway. Forget bias 1–2. Params 4(d_h(d_h + d_x) + d_h).
## GRU etc.
GRU: update z, reset r; h_t = (1−z)⊙h_{t−1} + z⊙h̃. Bidirectional (encode/tag only). Stacked.
## Still used
Streaming/on-device (RNN-T, keyboards), time series; Mamba/RWKV revival.
## vs transformer
Sequential vs parallel training · hard vs direct long range · constant vs growing inference memory · linear vs quadratic length cost.

--- doubts
Q: If the LSTM's forget gate can stay at 1, why do LSTMs still struggle with very long sequences?
A: Gates are learned and rarely stay exactly at 1; information still decays over hundreds of steps, the hidden state has fixed capacity, and training is sequential and slow. Attention sidesteps all three by looking back directly.

Q: Are RNNs and LSTMs completely obsolete?
A: Not completely. They're less used for large language models, but recurrent ideas are back in state-space models, they remain good for streaming and resource-constrained settings, and they're still reasonable time-series baselines.

Q: Why is the LSTM's hidden state passed through tanh again?
A: The cell state can grow beyond [−1, 1] as content accumulates; tanh squashes it before the output gate selects what to expose, keeping the hidden state in a stable range for the next layer and step.

--- exercises
[estimate] An LSTM layer has input size 300 and hidden size 512. How many parameters? A GRU of the same sizes?
A: LSTM: $4 \times (512 \times (512 + 300) + 512) = 4 \times (415{,}744 + 512) = 1{,}665{,}024$. GRU has 3 gate sets: $3 \times 416{,}256 \approx 1.25$M.

[design] Implement one LSTM step in NumPy for a batch.
A: Concatenate `z = np.concatenate([h_prev, x], 1)` (B, h+d). With `W` of shape (h+d, 4h) and `b` (4h,): `g = z @ W + b`; split into four (B, h) blocks; `f, i, o = sigmoid(g_f), sigmoid(g_i), sigmoid(g_o)`; `c_hat = np.tanh(g_c)`; `c = f * c_prev + i * c_hat`; `h = o * np.tanh(c)`; return h, c. Test shapes and that f ≈ 1, i ≈ 0 keeps c unchanged.

[choose] On-device next-word prediction on low-end phones: small transformer or LSTM?
A: Historically LSTMs (Gboard used them) because inference is constant memory and compute per keystroke and models are tiny; today small quantised transformers also run on-device. Choose by measured latency, memory and accuracy on target devices; an LSTM or small state-space model remains a strong option for the lowest-end hardware.

--- pitfalls
- Training RNNs without gradient clipping
- Expecting vanilla RNNs to learn long-range dependencies
- Bidirectional models for generation
- Forgetting the forget-gate bias initialisation
- Comparing RNNs and transformers without considering inference memory

--- quiz
Q: Why do vanilla RNN gradients vanish over long sequences?
- Too few parameters
- *Repeated multiplication by the same Jacobian across time steps shrinks them exponentially
- The learning rate is too high
- Tokens are too long
W: It behaves like W_h raised to a large power.

Q: In an LSTM, which gate decides what to erase from the cell state?
- Input gate
- Output gate
- *Forget gate
- Reset gate
W: c_t = f_t ⊙ c_{t−1} + …

Q: What gives the LSTM its gradient highway?
- The output gate
- *The additive cell-state update controlled by the forget gate
- Bidirectional reading
- Dropout
W: ∂c_t/∂c_{t−1} = f_t.

Q: A key advantage transformers have over RNNs in training?
- Fewer parameters
- *Parallel computation across all positions
- Constant memory
- No need for embeddings
W: RNNs must process steps in order.

--- sources
- paper :: Long Short-Term Memory :: Hochreiter, Schmidhuber (1997) :: https://www.bioinf.jku.at/publications/older/2604.pdf
- article :: Understanding LSTM Networks :: Christopher Olah :: https://colah.github.io/posts/2015-08-Understanding-LSTMs/
- paper :: On the difficulty of training recurrent neural networks :: Pascanu, Mikolov, Bengio (2013) :: https://arxiv.org/abs/1211.5063
- paper :: Learning Phrase Representations using RNN Encoder–Decoder (GRU) :: Cho et al. (2014) :: https://arxiv.org/abs/1406.1078

=== seq2seq-attention
blurb: Sequence-to-sequence models for translation and summarisation: encoder–decoder RNNs and the bottleneck problem, teacher forcing and exposure bias, Bahdanau and Luong attention as the bridge to transformers, and beam search for decoding.
signals: "How did attention start?" | "What is teacher forcing / exposure bias?" | "Explain the encoder–decoder bottleneck" | Translation and summarisation designs
widgets: seq2seq-align
prereq: rnn-lstm

--- lesson
:::words
- **Sequence-to-sequence (seq2seq)**: mapping an input sequence to an output sequence of possibly different length (French → English).
- **Encoder**: reads the input and produces representations. **Decoder**: generates the output one token at a time.
- **Context vector**: the summary of the input that the decoder uses.
- **Teacher forcing**: during training, feeding the decoder the true previous token rather than its own prediction.
- **Exposure bias**: the mismatch when, at test time, the decoder must consume its own (possibly wrong) predictions.
- **Attention (Bahdanau)**: letting the decoder look at all encoder states at each step, weighting them by relevance.
:::

## The problem in plain words

Translation, summarisation and speech recognition turn one sequence into another of different length. The 2014 seq2seq model did it with two RNNs: one reads the input into a single vector, the other writes the output from that vector. Squeezing a whole sentence into one fixed vector was the weak point. **Attention** fixed it by letting the decoder look back at every input word at each step, and that idea, generalised, became the transformer.

:::eli5
Translating a long sentence after reading it once and writing a single sticky note about it is hard. Translating while being allowed to glance back at the original sentence, focusing on the words relevant to what you're writing now, is much easier. That glance is attention.
:::

## The encoder–decoder

- **Encoder**: an RNN/LSTM reads $x_1 \dots x_n$; its final hidden state is the **context vector** $c$.
- **Decoder**: an RNN initialised with $c$ generates $y_1, y_2, \dots$, each step taking the previous output token, until an end token.
- Training maximises $\sum_t \log p(y_t \mid y_{<t}, x)$ (cross-entropy per output token).

**The bottleneck**: all input information must fit in one fixed-size vector, so quality drops sharply for long sentences (Cho et al. showed BLEU falling with length).

## Teacher forcing and exposure bias

With **teacher forcing**, the decoder receives the correct previous token during training: fast, stable learning. At inference it receives its own predictions; one early mistake shifts it into states never seen in training (**exposure bias**). Mitigations: scheduled sampling (gradually feeding model predictions during training), sequence-level training, beam search at inference. The same issue appears in LLMs and motivates on-policy training (distillation and RL pages).

## Attention

Bahdanau et al. (2014): keep **all** encoder hidden states $h_1 \dots h_n$. At each decoder step $t$ with state $s_{t-1}$:

1. Score each encoder state: $e_{t,j} = v^\top\tanh(W s_{t-1} + U h_j)$ (additive attention), or Luong's dot/bilinear $e_{t,j} = s_t^\top W h_j$.
2. Normalise: $\alpha_{t,j} = \text{softmax}_j(e_{t,j})$.
3. Context for this step: $c_t = \sum_j \alpha_{t,j} h_j$.
4. Decode using $c_t$ together with the decoder state.

Each output step builds its own context, so no single bottleneck vector is needed; long sentences translate well, and the weights $\alpha$ give a soft **alignment** between output and input words (visualised as a heat map). Watch the alignment form for a translation below:

[[widget:seq2seq-align]]

## From here to transformers

Transformers kept the attention and dropped the recurrence: queries (decoder states), keys and values (encoder states) became separate projections; **self-attention** applied the same idea within one sequence; multiple heads and parallel training followed (self-attention page). Bahdanau's additive scores became scaled dot products for speed.

## Beam search

Decoding the single most likely output exactly is intractable; greedy decoding commits too early. **Beam search** keeps the $B$ best partial outputs (by total log-probability) at each step, with length normalisation (sampling-strategies page). It was the standard for translation and speech recognition and still is for such single-answer tasks.

## Evaluation for seq2seq

- **BLEU** (translation): n-gram precision overlap with reference translations with a brevity penalty.
- **ROUGE** (summarisation): n-gram recall overlap.
- Both correlate imperfectly with human judgement; modern evaluation adds learned metrics (BLEURT, COMET) and human or LLM judges (llm-eval-methods page).

## Interview angles

- "What problem did attention solve?" The fixed-vector bottleneck of encoder–decoder RNNs; each output step gets its own weighted context.
- "Teacher forcing / exposure bias?" Train on true previous tokens; at test time errors compound; scheduled sampling, beam search, sequence-level training.
- "How do seq2seq and transformers relate?" Transformers are attention-only encoder–decoders (or decoder-only) without recurrence.

--- revise
### Seq2seq
? Encoder–decoder RNN? :: Encoder RNN produces a context vector; decoder RNN generates output tokens from it.
? The bottleneck? :: The whole input must fit into one fixed-size vector; long inputs suffer.
? Training objective? :: Sum of log p(y_t | y_<t, x).

### Teacher forcing
? Teacher forcing? :: Feed the true previous token during training.
? Exposure bias? :: At test time the model sees its own errors, unlike training.
? Mitigations? :: Scheduled sampling, sequence-level/on-policy training, beam search.

### Attention
? Bahdanau attention steps? :: Score each encoder state against the decoder state, softmax, weighted sum as the step's context.
? Additive vs dot-product scores? :: v^T tanh(Ws + Uh) vs s^T W h (dot products are faster).
? What do attention weights show? :: A soft alignment between output and input tokens.
? Link to transformers? :: Keep attention, drop recurrence; Q/K/V projections; self-attention.

### Evaluation
? BLEU vs ROUGE? :: n-gram precision with brevity penalty (translation) vs n-gram recall (summarisation).

--- notes
## Seq2seq (2014)
Encoder LSTM → context c (final state) → decoder LSTM generates until EOS. Loss Σ −log p(y_t | y_<t, x).
Bottleneck: one fixed vector → long-sentence quality drops.
## Teacher forcing
True previous tokens in training; own predictions at test → exposure bias. Scheduled sampling, sequence-level training, beam search.
## Attention
e_{t,j} = vᵀtanh(W s_{t−1} + U h_j) (Bahdanau) or s_tᵀ W h_j (Luong). α = softmax. c_t = Σ α_{t,j} h_j.
Per-step context, alignment heat maps, long sentences fixed.
→ Transformer: Q/K/V projections, self-attention, multi-head, no recurrence, parallel.
## Decoding
Beam search B, length normalisation.
## Evaluation
BLEU (n-gram precision + brevity), ROUGE (n-gram recall), BLEURT/COMET, humans/judges.
## Remember
Exposure bias: trained on true previous tokens, tested on its own (possibly wrong) ones.
Attention weights = a soft alignment between output and input tokens.
Dot-product scores are faster than additive (Bahdanau) scores.
Length normalisation stops beam search preferring short outputs.

--- doubts
Q: Is Bahdanau attention the same as transformer attention?
A: Same idea (weight inputs by relevance to the current query, take a weighted sum), different details: Bahdanau used an additive scoring network between an RNN decoder state and RNN encoder states; transformers use scaled dot products between learned query and key projections, apply attention within a sequence too (self-attention), use many heads, and have no recurrence.

Q: Why is teacher forcing still used if it causes exposure bias?
A: It makes training fast, stable and parallelisable (all positions trained at once in transformers). The mismatch is managed at inference (beam search, sampling settings) and, for LLMs, partly addressed by on-policy fine-tuning and RL.

Q: Why are BLEU scores criticised?
A: They reward word overlap with a few references, so valid paraphrases score poorly, and small BLEU differences often don't reflect human-perceived quality. They're still useful for tracking progress on the same test set, alongside human or learned metrics.

--- exercises
[estimate] For a decoder step, attention scores over 4 encoder states are [2.0, 0.5, 0.5, −1.0]. Compute the attention weights.
A: Exponentials: e² ≈ 7.39, e^0.5 ≈ 1.65 (×2), e^−1 ≈ 0.37; sum ≈ 11.06. Weights ≈ [0.668, 0.149, 0.149, 0.033]: most attention on the first input token.

[design] Implement Luong (dot-product) attention for one decoder step in NumPy, given encoder states H (n, d) and decoder state s (d,).
A: `scores = H @ s` (n,); `scores -= scores.max()`; `a = np.exp(scores); a /= a.sum()`; `context = a @ H` (d,); return context and weights. Batched version: H (B, n, d), s (B, d) → `scores = np.einsum("bnd,bd->bn", H, s)`, mask padded positions with −inf before softmax.

[break] A summarisation model trained with teacher forcing produces fluent first sentences but degenerates into repetition after a mistake. Explain and propose fixes.
A: Exposure bias: once it emits an unusual token, it's in states never seen in training and falls into high-probability loops. Fixes: beam search with no-repeat n-gram blocking or repetition penalties, scheduled sampling or sequence-level fine-tuning, a transformer architecture with better context use, and evaluation on full generations rather than teacher-forced loss.

--- pitfalls
- Using the final encoder state alone for long inputs
- Confusing teacher-forced validation loss with generation quality
- Forgetting to mask padding in attention
- Relying on BLEU/ROUGE alone
- Greedy decoding for translation

--- quiz
Q: What problem does attention solve in seq2seq RNNs?
- Slow tokenization
- *The fixed-size context-vector bottleneck
- Overfitting
- Vanishing gradients in the decoder only
W: Each output step gets its own weighted view of the input.

Q: Exposure bias arises because?
- The encoder is too small
- *Training feeds true previous tokens but inference feeds the model's own predictions
- Attention weights are wrong
- BLEU is imperfect
W: Errors at test time lead to unseen states.

Q: In Bahdanau attention, the context vector at step t is?
- The last encoder state
- *A weighted sum of all encoder states with softmax attention weights
- The decoder state
- The average of output tokens
W: c_t = Σ α_{t,j} h_j.

Q: BLEU primarily measures?
- Recall of reference n-grams
- *Precision of n-grams against reference translations, with a brevity penalty
- Human preference
- Perplexity
W: ROUGE is the recall-oriented cousin.

--- sources
- paper :: Sequence to Sequence Learning with Neural Networks :: Sutskever, Vinyals, Le, Google (2014) :: https://arxiv.org/abs/1409.3215
- paper :: Neural Machine Translation by Jointly Learning to Align and Translate :: Bahdanau, Cho, Bengio (2014) :: https://arxiv.org/abs/1409.0473
- paper :: Effective Approaches to Attention-based Neural Machine Translation :: Luong, Pham, Manning (2015) :: https://arxiv.org/abs/1508.04025
- paper :: Scheduled Sampling for Sequence Prediction with Recurrent Neural Networks :: Bengio et al., Google (2015) :: https://arxiv.org/abs/1506.03099
