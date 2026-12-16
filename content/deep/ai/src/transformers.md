=== self-attention
blurb: Scaled dot-product attention built up from intuition to formula: queries, keys and values, why we scale by the square root of the key dimension, softmax weights, causal masking, the shapes and the quadratic cost, and a from-scratch implementation.
signals: "Implement self-attention in NumPy/PyTorch" (the most common LLM coding question) | "Why divide by √d_k?" | "What does the causal mask do?" | "What's the complexity of attention?"
widgets: attention, causal-mask
prereq: seq2seq-attention, linear-algebra-ml

--- lesson
:::words
- **Attention**: a way for each token to gather information from other tokens, weighting each by relevance.
- **Query (Q)**: what a token is looking for. **Key (K)**: what a token offers to be matched against. **Value (V)**: the information a token passes on if attended to.
- **Self-attention**: queries, keys and values all come from the same sequence.
- **Attention weights**: the softmax of query–key scores; for each token they sum to 1.
- **Causal (masked) attention**: each token may only attend to itself and earlier tokens, as needed for generating text left to right.
- **$d_k$**: the dimension of queries and keys.
:::

## The problem in plain words

In "The animal didn't cross the street because **it** was too tired", understanding "it" requires looking back at "animal", not "street". Recurrent networks passed information along one step at a time, so distant words faded and training couldn't be parallelised. **Self-attention** lets every token look directly at every other token in one step and decide how much each matters. It's the core operation of every transformer, and implementing it is the single most common LLM coding question.

:::eli5
Each word holds up a question card ("I'm a pronoun: who do I refer to?") and every word holds up a label card ("I'm a noun, an animal"). Each word compares its question with everyone's label, gives the best matches the most attention, and collects a mix of their information, weighted by how well they matched.
:::

## Step by step

Input: a sequence of $n$ token vectors stacked as $X \in \mathbb{R}^{n \times d}$.

1. **Project** into queries, keys and values with learned matrices: $Q = XW_Q$, $K = XW_K$, $V = XW_V$ (each $n \times d_k$, with $d_v = d_k$ usually).
2. **Score** every query against every key: $S = QK^\top$ ($n \times n$). Entry $S_{ij}$ is how relevant token $j$ is to token $i$.
3. **Scale**: divide by $\sqrt{d_k}$.
4. **Mask** (for decoders): set $S_{ij} = -\infty$ for $j > i$.
5. **Normalise** each row with softmax: $A = \text{softmax}(S/\sqrt{d_k})$; each row sums to 1.
6. **Mix** values: output $= AV$ ($n \times d_k$): each token's output is a weighted average of all value vectors.

$$\text{Attention}(Q, K, V) = \text{softmax}\!\left(\frac{QK^\top}{\sqrt{d_k}} + M\right)V$$

Click a word below to see its attention weights, and how a sharper or flatter softmax changes what it pulls in:

[[widget:attention]]

## Why scale by $\sqrt{d_k}$?

If the entries of $\mathbf{q}$ and $\mathbf{k}$ are independent with mean 0 and variance 1, their dot product $\sum_{m=1}^{d_k} q_m k_m$ has variance $d_k$. With $d_k = 128$, scores have a standard deviation of about 11, so the softmax is extremely peaked: nearly all weight on one token, and gradients through the softmax become tiny (it's saturated). Dividing by $\sqrt{d_k}$ restores unit variance, keeping the softmax in a trainable range.

## The causal mask

When generating text, token $i$ must not see tokens after it (they don't exist yet at inference, and seeing them in training would be cheating). The mask adds $-\infty$ above the diagonal so those weights become exactly 0 after softmax. This lets a decoder train on all positions of a sequence in parallel (teacher forcing) while each position only uses its past. Toggle the mask and watch which cells of the attention matrix are allowed:

[[widget:causal-mask]]

Padding masks do the same for padded positions in batched sequences of different lengths.

## Implementation

```python
import numpy as np

def softmax(x, axis=-1):
    x = x - x.max(axis=axis, keepdims=True)
    e = np.exp(x)
    return e / e.sum(axis=axis, keepdims=True)

def self_attention(X, Wq, Wk, Wv, causal=True):
    Q, K, V = X @ Wq, X @ Wk, X @ Wv                  # (n, d_k) each
    S = Q @ K.T / np.sqrt(K.shape[-1])                 # (n, n)
    if causal:
        n = S.shape[0]
        S = np.where(np.tril(np.ones((n, n), dtype=bool)), S, -np.inf)
    A = softmax(S, axis=-1)                            # rows sum to 1
    return A @ V, A                                    # (n, d_k)
```

Batched PyTorch version: `S = Q @ K.transpose(-2, -1) / math.sqrt(d_k)`, `S = S.masked_fill(mask == 0, float("-inf"))`, `out = S.softmax(-1) @ V`; or call `F.scaled_dot_product_attention(Q, K, V, is_causal=True)`, which dispatches to fused FlashAttention kernels.

## Cost

- **Compute**: $QK^\top$ and $AV$ each cost about $2n^2 d_k$ FLOPs per head: **quadratic in sequence length**.
- **Memory**: the $n \times n$ attention matrix per head; at $n = 32{,}768$ that's a billion entries per head per layer if materialised. FlashAttention avoids storing it (efficient-attention page).
- For short sequences the projections and the feed-forward block dominate; attention dominates as $n$ grows past roughly the model width.

## What attention is (and isn't)

- A **content-based, differentiable lookup**: soft retrieval of values whose keys match the query.
- **Permutation-equivariant**: shuffle the input tokens and the outputs shuffle the same way. Attention alone has no idea of order, which is why transformers add **positional information** (positional-encodings page).
- **Cross-attention**: queries come from one sequence (a decoder), keys and values from another (an encoder's output or an image): used in translation, encoder–decoder models and multimodal models.

## Interview angles

- Write the formula and the code with shapes; mention numerically stable softmax and the mask with $-\infty$.
- "Why √d_k?" Dot-product variance grows with $d_k$; scaling keeps softmax unsaturated.
- "Complexity?" $O(n^2 d)$ time and $O(n^2)$ memory per head (unless fused).
- "Why do transformers need positional encodings?" Attention is order-blind.

--- revise
### Mechanics
? Attention formula? :: softmax(QKᵀ/√d_k + M) V.
? Roles of Q, K, V? :: Query: what I'm looking for; key: what I offer for matching; value: what I pass on.
? Shapes for n tokens? :: Q, K, V: n × d_k; scores and weights: n × n; output: n × d_k.
? Why divide by √d_k? :: q·k has variance d_k; scaling keeps softmax from saturating.
? Causal mask? :: −∞ above the diagonal so token i only attends to positions ≤ i.

### Cost and properties
? Attention compute and memory in n? :: O(n² d) compute, O(n²) memory per head.
? Is attention order-aware? :: No: permutation-equivariant; needs positional information.
? Cross-attention? :: Queries from one sequence, keys/values from another.
? Fused PyTorch call? :: F.scaled_dot_product_attention(..., is_causal=True).

--- notes
## Steps
Q = XW_Q, K = XW_K, V = XW_V (n × d_k). S = QKᵀ (n × n). S/√d_k. Mask (−∞ future/pad). A = softmax rows. Out = AV.
## √d_k
Var(q·k) = d_k (unit-variance entries) → peaked softmax, tiny gradients → divide by √d_k.
## Mask
Causal: tril; parallel teacher-forced training with no peeking. Padding masks for batches.
## Code
Stable softmax (subtract max). np.where(tril, S, −inf). PyTorch masked_fill + softmax(-1) @ V, or F.scaled_dot_product_attention.
## Cost
~4n²d_k FLOPs per head (QKᵀ + AV). n×n memory per head → FlashAttention avoids storing.
Attention dominates when n ≳ model width.
## Properties
Soft differentiable lookup. Permutation-equivariant → positional encodings. Cross-attention: Q from decoder, K/V from encoder/image.
## Remember
Formula: softmax(QKᵀ/√d_k + M) V.
Q = what I'm looking for; K = what I offer for matching; V = what I pass on.
Shapes for n tokens: Q, K, V are n × d_k; scores and weights n × n; output n × d_k.
Causal mask: −∞ above the diagonal, so token i sees only positions ≤ i.
Cost per head: O(n²d) compute, O(n²) memory.
Fused call: F.scaled_dot_product_attention(q, k, v, is_causal=True).

--- doubts
Q: Why do we need separate Q, K and V matrices instead of using the token vectors directly?
A: Different roles need different representations: what a token looks for (query) isn't the same as what makes it findable (key), and neither is necessarily the information worth passing on (value). Separate learned projections let each head specialise, and they also let attention be asymmetric (i attending to j doesn't imply j attends to i).

Q: Does a token attend to itself?
A: Yes, the diagonal is included (the causal mask allows $j = i$). Often a token puts significant weight on itself or on special tokens like the first token ("attention sinks").

Q: Why −∞ in the mask rather than 0?
A: The mask is applied before softmax. Setting a score to 0 still gives that position $e^0 = 1$ weight relative to others; $-\infty$ gives $e^{-\infty} = 0$, removing it completely. In practice a large negative number is used to avoid NaNs when a whole row is masked.

Q: Is attention the same as "the model understands context"?
A: It's the mechanism for moving information between positions. Understanding emerges from many layers and heads of attention plus the feed-forward blocks that transform the gathered information.

--- exercises
[design] Implement batched causal self-attention in PyTorch for input (B, T, D) with one head, and state the output shape.
A: `Q, K, V = x @ Wq, x @ Wk, x @ Wv` (each B, T, d). `S = Q @ K.transpose(-2, -1) / d ** 0.5` (B, T, T). `mask = torch.tril(torch.ones(T, T, dtype=torch.bool, device=x.device))`; `S = S.masked_fill(~mask, float("-inf"))`; `A = S.softmax(-1)`; `out = A @ V` → (B, T, d). Test: with T = 1 output equals V; rows of A sum to 1; future positions have zero weight.

[estimate] One attention head with d_k = 128 over a 32k-token sequence: FLOPs for QKᵀ and AV, and memory for the score matrix in bf16?
A: Each matmul ≈ $2 \times 32768^2 \times 128 \approx 2.7\times10^{11}$ FLOPs, so ≈ 5.5×10¹¹ per head per layer. Scores: $32768^2 \times 2$ bytes ≈ 2.1 GB per head per layer: far too big to store for 32 heads × 80 layers, hence fused, tiled attention.

[break] A teammate's attention gives NaN for the first row when using a padding mask on a sequence whose first query position is padding. Why?
A: That row has every key masked to −∞, so softmax computes $e^{-\infty}/\sum e^{-\infty} = 0/0$ = NaN. Use a large finite negative value instead of −∞, or ensure fully masked rows are zeroed after softmax (and excluded from the loss).

--- pitfalls
- Forgetting the √d_k scaling
- Masking with 0 instead of −∞ (or a large negative) before softmax
- Softmax over the wrong axis (columns instead of rows)
- Materialising n × n matrices for long sequences
- Forgetting that attention alone ignores order

--- quiz
Q: In self-attention, each output token is?
- The token's own value only
- *A weighted average of all (allowed) value vectors, weighted by softmaxed query–key scores
- The sum of all keys
- The query vector
W: Out = softmax(QKᵀ/√d_k)V.

Q: Why divide scores by √d_k?
- To save memory
- *Dot products' variance grows with d_k, which would saturate the softmax
- To make attention causal
- To normalise the values
W: Scaling restores roughly unit variance.

Q: What does the causal mask prevent?
- Attending to padding
- *Attending to later positions
- Attending to itself
- Attending to the first token
W: Generation must not see the future.

Q: Time complexity of self-attention in sequence length n?
- O(n)
- O(n log n)
- *O(n²)
- O(n³)
W: Every token scores every other token.

--- sources
- paper :: Attention Is All You Need :: Vaswani et al., Google (2017) :: https://arxiv.org/abs/1706.03762
- article :: The Illustrated Transformer :: Jay Alammar :: https://jalammar.github.io/illustrated-transformer/
- course :: Let's build GPT: from scratch, in code, spelled out :: Andrej Karpathy :: https://www.youtube.com/watch?v=kCc8FmEb1nY
- article :: Attention in transformers, visually explained :: 3Blue1Brown :: https://www.3blue1brown.com/lessons/attention

=== transformer-block
blurb: From one attention head to a full transformer layer: multi-head attention and why heads specialise, the feed-forward block, residual stream and normalisation, the full decoder stack with embeddings and output head, parameter and FLOP counting, and a GPT block in PyTorch.
signals: "Draw and explain a transformer block" | "Why multiple heads?" | "Count the parameters of a 7B model" | "Implement multi-head attention"
widgets: transformer-flow
prereq: self-attention, init-normalisation

--- lesson
:::words
- **Head**: one independent attention computation with its own Q, K, V projections.
- **Multi-head attention (MHA)**: several heads in parallel, each on a slice of the model's width, with outputs concatenated and mixed.
- **Feed-forward network (FFN / MLP block)**: a two-layer network applied to each token separately, usually 4× wider inside.
- **Residual stream**: the running vector for each token that every block reads from and adds to.
- **$d_{\text{model}}$**: the model's width (the size of each token's vector).
- **Unembedding / LM head**: the final layer turning each token's vector into scores over the vocabulary.
:::

## The problem in plain words

One attention head can only express one pattern of "who looks at whom" per layer, and attention only *moves* information between tokens; it doesn't process it much. A transformer block pairs **multi-head attention** (many lookups in parallel) with a **feed-forward network** (per-token processing, where much of the model's knowledge is stored), wrapped in residual connections and normalisation so dozens of blocks can be stacked. Knowing this block cold, including how to count its parameters and FLOPs, is standard for LLM roles.

:::eli5
A team meeting: in the attention step, everyone listens to everyone else, each person paying attention to several things at once (that's the heads). In the feed-forward step, each person goes back to their desk and thinks about what they heard. Repeat the meeting-then-think cycle 30 times and the team has a sophisticated shared understanding.
:::

## Multi-head attention

With $h$ heads and $d_k = d_{\text{model}}/h$ (e.g. 32 heads × 128 = 4,096):

$$\text{head}_i = \text{Attention}(XW_Q^{(i)}, XW_K^{(i)}, XW_V^{(i)}), \qquad \text{MHA}(X) = \text{Concat}(\text{head}_1, \dots, \text{head}_h)\,W_O$$

In code, one big projection $XW_Q$ ($d \times d$) is reshaped into $(B, h, T, d_k)$; attention runs per head in parallel; the outputs are reshaped back to $(B, T, d)$ and multiplied by the output projection $W_O$. Different heads learn different relations: previous-token heads, syntactic heads (verb → subject), **induction heads** that copy patterns ("A B … A → B"), which underlie in-context learning. Cost is the same as one big head; the benefit is several independent attention patterns.

## The feed-forward block

Applied to each token independently:

$$\text{FFN}(x) = W_2\,\phi(W_1 x + b_1) + b_2, \quad W_1 \in \mathbb{R}^{4d \times d}$$

With GELU, or SwiGLU (three matrices, hidden width ≈ $\tfrac{8}{3}d$) in modern LLMs. FFNs hold about two-thirds of a dense transformer's parameters, and interpretability research finds they act like key–value memories storing facts. **Mixture-of-experts** replaces this block with many FFNs and a router (mixture-of-experts page).

## The full block and stack (decoder-only, pre-norm)

```python
class Block(nn.Module):
    def __init__(self, d, h):
        super().__init__()
        self.n1, self.n2 = nn.RMSNorm(d), nn.RMSNorm(d)
        self.qkv, self.proj = nn.Linear(d, 3 * d, bias=False), nn.Linear(d, d, bias=False)
        self.ff = nn.Sequential(nn.Linear(d, 4 * d, bias=False), nn.GELU(), nn.Linear(4 * d, d, bias=False))
        self.h = h
    def forward(self, x):                                   # x: (B, T, d)
        B, T, d = x.shape
        q, k, v = self.qkv(self.n1(x)).split(d, dim=-1)
        q, k, v = (t.view(B, T, self.h, d // self.h).transpose(1, 2) for t in (q, k, v))  # (B, h, T, dk)
        a = F.scaled_dot_product_attention(q, k, v, is_causal=True)
        x = x + self.proj(a.transpose(1, 2).reshape(B, T, d))    # attention + residual
        return x + self.ff(self.n2(x))                            # FFN + residual
```

The whole model: **token embedding** (+ positional information, often applied inside attention as RoPE) → $L$ blocks → final norm → **LM head** (a $d \times V$ matrix, often tied to the embedding) → logits for the next token at every position. Step through one token's journey through a layer:

[[widget:transformer-flow]]

## Counting parameters

Per block (ignoring norms and biases): attention $4d^2$ ($W_Q, W_K, W_V, W_O$) + FFN $8d^2$ (two $d \times 4d$ matrices) = **$12d^2$**. Total ≈ $12Ld^2 + Vd$ (embeddings).

Check on a 7B-class model ($d = 4096$, $L = 32$): $12 \times 32 \times 4096^2 \approx 6.4$B, plus a 32k vocabulary's embedding and head (≈ 0.26B) ≈ 6.7B. (Llama 2 7B uses SwiGLU with hidden 11,008, giving about the same count.)

## Counting FLOPs and memory

- **Forward FLOPs per token** ≈ $2 \times$ parameters (one multiply-add per weight), plus attention's $\approx 4 L T d$ for context length $T$ (small unless $T$ is large).
- **Training** ≈ $6 \times$ parameters × tokens (forward + backward: backpropagation page).
- **Weights memory** at bf16: 2 bytes × parameters (7B → 14 GB). Inference also needs the KV cache (kv-cache page); training needs optimiser state and activations (training-memory page).

## Interview angles

- Draw: embedding → [norm → MHA → +residual → norm → FFN → +residual] × L → norm → LM head.
- "Why multiple heads?" Several independent attention patterns at the cost of one wide head.
- "Where are the parameters?" ~⅓ attention, ~⅔ FFN; $12d^2$ per layer.
- "FLOPs to generate a token from a 70B model?" ≈ 140 GFLOPs plus attention.

--- revise
### Multi-head attention
? MHA formula? :: Concat(head₁…head_h) W_O, each head attention on its own projections.
? Head dimension? :: d_k = d_model / h.
? Why multiple heads? :: Independent attention patterns in parallel at the same cost.
? Induction heads? :: Heads that copy continuations of earlier patterns (A B … A → B); behind in-context learning.

### FFN and block
? FFN? :: Per-token two-layer MLP, inner width ~4d (SwiGLU ~8d/3 with three matrices).
? Share of parameters in FFNs? :: About two-thirds in dense transformers.
? Pre-norm decoder block? :: x + Attn(Norm(x)); then x + FFN(Norm(x)).
? Model pipeline? :: Embed → L blocks → final norm → LM head (often tied) → next-token logits.

### Counting
? Parameters per block? :: ≈ 12d² (4d² attention + 8d² FFN).
? 7B check? :: 12 × 32 × 4096² ≈ 6.4B + embeddings ≈ 6.7B.
? Forward FLOPs per token? :: ≈ 2 × parameters (+ attention ≈ 4LTd).
? Training FLOPs? :: ≈ 6 × parameters × tokens.

--- notes
## MHA
d_k = d/h. One big QKV projection → reshape (B, h, T, d_k) → attention per head → concat → W_O.
Heads specialise: previous token, syntax, induction (copying) → in-context learning.
## FFN
W₂ φ(W₁x) with 4d inner (SwiGLU 8d/3, 3 matrices). ~⅔ of params; key–value memories. MoE replaces it.
## Block (pre-norm)
x += W_O·MHA(Norm(x)); x += FFN(Norm(x)). RMSNorm, no biases in modern LLMs.
Model: embed (+RoPE in attention) → L blocks → norm → LM head (tied) → logits each position.
## Counts
Params/block ≈ 12d². Total ≈ 12Ld² + Vd. 7B: d 4096, L 32.
Forward ≈ 2N FLOPs/token (+4LTd attention). Train ≈ 6ND.
bf16 weights = 2N bytes (7B → 14 GB).
## Remember
Head dimension d_k = d_model / h; more heads = more independent patterns at the same cost.
Induction heads copy continuations of earlier patterns (A B … A → B): behind in-context learning.
FFNs hold about two-thirds of a dense transformer's parameters.
7B check: 12 × 32 × 4096² ≈ 6.4B + embeddings ≈ 6.7B.
Inference weights in bf16 = 2 bytes per parameter (7B → 14 GB).

--- doubts
Q: If the heads are computed in parallel from one big projection, are they really independent?
A: Yes: each head uses its own slice of the projection matrices, so it computes its own attention pattern over its own subspace. They only combine in the output projection $W_O$, which mixes all heads' results.

Q: Why is the FFN 4× wider than the model?
A: It's an empirical choice from the original transformer that works well: a wider hidden layer gives the per-token computation more capacity. SwiGLU models shrink the factor to about 8/3 because they use three matrices, keeping parameters roughly equal.

Q: What is the residual stream, intuitively?
A: Each token's vector is a shared workspace. Every attention and FFN block reads it (through a norm), computes something, and adds its result back. Information written by early layers can be read directly by much later ones, because nothing overwrites the stream; blocks only add to it.

--- exercises
[estimate] A model has d = 8192, L = 80, vocabulary 128k, standard (non-gated) FFN. Estimate parameters, bf16 weight memory and forward FLOPs per token.
A: $12 \times 80 \times 8192^2 \approx 64.4$B plus embeddings $128\text{k} \times 8192 \approx 1.05$B (×2 if untied) ≈ 66–67B parameters (a 70B-class model). Weights ≈ 134 GB in bf16. Forward ≈ 2 × 67B ≈ 134 GFLOPs per token, plus attention.

[design] Write multi-head attention's reshape steps for input (B, T, d) with h heads, starting from a fused QKV projection.
A: `qkv = x @ W_qkv` → (B, T, 3d); `q, k, v = qkv.split(d, -1)`; each `.view(B, T, h, d//h).transpose(1, 2)` → (B, h, T, d_k); `a = softmax(q @ k.transpose(-2,-1) / sqrt(d_k) + mask) @ v` → (B, h, T, d_k); `a.transpose(1, 2).contiguous().view(B, T, d)` → `@ W_o`. Note `contiguous()` before `view` after a transpose.

[break] A student's transformer trains well with 2 layers but diverges at 24 layers. Their block is `x = norm(x + attn(x)); x = norm(x + ffn(x))` with no learning-rate warmup. What would you change?
A: That's post-norm, which is unstable at depth without careful warmup. Switch to pre-norm (`x = x + attn(norm(x))`), add a final norm, warm up the learning rate, scale residual-branch initialisation by 1/√(2L), and clip gradients.

--- pitfalls
- Forgetting the output projection W_O after concatenating heads
- view after transpose without contiguous()
- Counting parameters but forgetting the embedding and LM head
- Post-norm in deep stacks without warmup
- Assuming attention holds most of the parameters (FFNs do)

--- quiz
Q: A model has d_model 4096 and 32 heads. Each head's dimension?
- 4096
- 32
- *128
- 512
W: 4096 / 32.

Q: Roughly how many parameters per transformer layer (standard FFN)?
- 4d²
- 8d²
- *12d²
- 24d²
W: 4d² attention + 8d² FFN.

Q: Where are most of a dense transformer's parameters?
- Attention projections
- *Feed-forward blocks
- Layer norms
- Positional encodings
W: About two-thirds sit in the FFNs.

Q: Forward-pass FLOPs per generated token for a 13B model, roughly?
- 13 MFLOPs
- 1.3 GFLOPs
- *26 GFLOPs
- 13 TFLOPs
W: About 2 FLOPs per parameter.

--- sources
- paper :: Attention Is All You Need :: Vaswani et al., Google (2017) :: https://arxiv.org/abs/1706.03762
- article :: A Mathematical Framework for Transformer Circuits :: Elhage et al., Anthropic (2021) :: https://transformer-circuits.pub/2021/framework/index.html
- paper :: Transformer Feed-Forward Layers Are Key-Value Memories :: Geva et al. (2021) :: https://arxiv.org/abs/2012.14913
- article :: Transformer Math 101 :: EleutherAI :: https://blog.eleuther.ai/transformer-math/

=== positional-encodings
blurb: How transformers know word order: absolute sinusoidal and learned position embeddings, relative positions, rotary position embedding (RoPE) derived as rotations, ALiBi linear biases, and extending context length with RoPE scaling.
signals: "How does a transformer know word order?" | "Explain RoPE" | "How do you extend a model's context from 8k to 128k?" | Length generalisation questions
widgets: rope
prereq: self-attention

--- lesson
:::words
- **Positional encoding**: information about each token's position added to (or applied inside) the model so order matters.
- **Absolute position**: the token's index in the sequence (0, 1, 2…).
- **Relative position**: the distance between two tokens (3 positions back).
- **Sinusoidal encoding**: fixed sine and cosine waves of different frequencies added to token embeddings.
- **RoPE** (rotary position embedding): rotating query and key vectors by an angle proportional to position, so their dot product depends on relative position.
- **ALiBi**: adding a penalty to attention scores proportional to distance.
- **Context extension**: making a model work on longer sequences than it was trained on.
:::

## The problem in plain words

Attention treats its input as a set: "dog bites man" and "man bites dog" would give the same outputs, just shuffled. Language depends on order, so the model needs to know where each token is. The design choice matters more than it sounds: it decides whether a model can handle sequences longer than it saw in training, and how cheaply its context window can be extended, a live topic for long-context LLMs.

:::eli5
Give each word a clock hand that turns a little for every position. Two words' hands differ by an angle that only depends on how far apart they are. When words compare notes, they can tell "you're three steps behind me" from the angle, wherever they are in the sentence. That's RoPE.
:::

## Absolute encodings

- **Sinusoidal** (original transformer): add to each token embedding a vector with $PE(p, 2i) = \sin(p/10000^{2i/d})$, $PE(p, 2i+1) = \cos(p/10000^{2i/d})$. Each pair of dimensions is a wave of a different frequency, from fast (fine position) to very slow (coarse position). No parameters; a fixed offset corresponds to a fixed linear transformation, which helps relative reasoning.
- **Learned absolute** (BERT, GPT-2): a trainable vector per position, up to a maximum length. Simple; cannot handle positions beyond what it trained on.

Both add position to the input once; later layers must carry it along.

## Relative positions

What usually matters is distance ("the adjective right before the noun"), not absolute index. Relative schemes (Shaw et al.; T5's learned buckets of distances added as attention biases) build distance directly into attention scores.

## RoPE: rotations that encode relative position

Treat each query and key vector as $d/2$ two-dimensional pairs. At position $m$, rotate pair $i$ by angle $m\theta_i$ with $\theta_i = 10000^{-2i/d}$:

$$\begin{pmatrix} q'_{2i} \\ q'_{2i+1} \end{pmatrix} = \begin{pmatrix} \cos m\theta_i & -\sin m\theta_i \\ \sin m\theta_i & \cos m\theta_i \end{pmatrix}\begin{pmatrix} q_{2i} \\ q_{2i+1} \end{pmatrix}$$

and the same for keys at position $n$. Because rotations compose, $R_m^\top R_n = R_{n-m}$, so

$$\langle R_m\mathbf{q},\, R_n\mathbf{k}\rangle = \langle\mathbf{q},\, R_{n-m}\mathbf{k}\rangle$$

The attention score depends on content and on the **relative** offset $n - m$ only. RoPE is applied to Q and K inside every attention layer (not to V), adds no parameters, and is used by Llama, Gemma, Qwen, Mistral and most modern LLMs. Rotate the vectors below and see that the score depends only on the distance between positions:

[[widget:rope]]

## ALiBi

Attention with Linear Biases adds $-m\cdot|i - j|$ to each attention score, with a different slope $m$ per head (a geometric sequence), and uses no positional embeddings at all. Nearby tokens are favoured; it extrapolates to longer sequences than trained on fairly gracefully. Used in BLOOM and MPT.

## Extending context length

A model trained on 8k tokens sees unfamiliar rotation angles beyond 8k and degrades badly. Fixes for RoPE models, usually followed by a short fine-tune on long data:

- **Position interpolation** (Meta): squeeze positions, $m \to m \cdot L_{\text{train}}/L_{\text{new}}$, so all angles stay in the trained range; works with a little fine-tuning.
- **NTK-aware scaling / increasing the RoPE base** (e.g. 10,000 → 500,000 in Llama 3): stretch low frequencies more than high ones, preserving fine local resolution.
- **YaRN**: frequency-dependent interpolation plus an attention temperature adjustment; extends 4–32× with little fine-tuning.
- Long-context training stages at the end of pretraining (gradually increasing sequence length) and evaluation with "needle in a haystack" and long-document tasks.

Practical note: a long context window doesn't guarantee the model *uses* the middle of it well ("lost in the middle"), and attention cost grows quadratically (efficient-attention page).

## Interview angles

- "How do transformers know order?" Attention is permutation-equivariant; add absolute (sinusoidal/learned) or relative (T5 bias, ALiBi, RoPE) information.
- "Explain RoPE." Rotate Q and K pairs by position-dependent angles; the dot product then depends only on relative position.
- "Extend context 8k → 128k." Increase RoPE base / NTK or YaRN scaling, fine-tune on long sequences, evaluate needle-in-haystack and real long tasks, use efficient attention.

--- revise
### Why
? Why do transformers need positional information? :: Attention is order-blind (permutation-equivariant).

### Absolute
? Sinusoidal encoding? :: Sine/cosine waves of geometrically spaced frequencies added to embeddings.
? Learned absolute embeddings' limit? :: No positions beyond the trained maximum.

### Relative
? RoPE idea? :: Rotate each 2-D pair of q and k by position × frequency.
? Why does RoPE encode relative position? :: ⟨R_m q, R_n k⟩ = ⟨q, R_{n−m} k⟩.
? Does RoPE touch V or add parameters? :: Neither: only Q and K, no parameters.
? ALiBi? :: Add −slope × distance to attention scores; per-head slopes; no embeddings.

### Context extension
? Position interpolation? :: Scale positions down into the trained range, then fine-tune briefly.
? NTK / RoPE base scaling? :: Increase the base (e.g. 500k) to stretch low frequencies; keep local resolution.
? YaRN? :: Frequency-dependent interpolation plus attention temperature: large extensions with little fine-tuning.
? "Lost in the middle"? :: Long-context models often under-use information in the middle of the context.

--- notes
## Need
Attention is a set operation → add order.
## Absolute
Sinusoidal: PE(p,2i) = sin(p/10000^{2i/d}), cos for odd. Fixed; offsets = linear maps.
Learned (BERT, GPT-2): per-position vectors; no extrapolation.
## Relative
T5 bucketed distance biases. ALiBi: −m·|i−j| per head (BLOOM, MPT), extrapolates.
RoPE: rotate pairs by mθᵢ, θᵢ = 10000^{−2i/d}; ⟨R_m q, R_n k⟩ = ⟨q, R_{n−m}k⟩; Q and K only; no params; Llama/Gemma/Qwen/Mistral.
## Extension
Position interpolation (m·L_train/L_new) + fine-tune. NTK/base increase (10k → 500k, Llama 3). YaRN (freq-dependent + temperature).
Long-context training stage; needle-in-haystack + real tasks. Lost in the middle; quadratic cost.
## Remember
Learned absolute positions can't go beyond the trained maximum.
RoPE touches only Q and K (not V) and adds no parameters.
ALiBi: add −slope × distance to attention scores, a different slope per head; no position embeddings.
Position interpolation: scale positions into the trained range, then fine-tune briefly.
YaRN: frequency-dependent interpolation + attention temperature → big extensions, little fine-tuning.
Lost in the middle: long-context models under-use information in the middle of the context.

--- doubts
Q: Why do RoPE frequencies vary across dimensions?
A: High-frequency pairs rotate fast, distinguishing nearby positions precisely; low-frequency pairs rotate slowly, distinguishing far-apart positions without wrapping around. Together they encode position at many scales, like the hands of a clock showing seconds, minutes and hours.

Q: If RoPE is relative, why can't models handle longer sequences automatically?
A: Because they've never seen large relative distances during training: the rotation angles for big offsets (especially in low-frequency dimensions) are out of distribution, so attention patterns break. Scaling methods map new lengths onto familiar angle ranges.

Q: Does position information get lost in deep layers?
A: With absolute encodings added at the input, layers must preserve it in the residual stream. RoPE re-injects relative position in every attention layer, which is one reason it works well.

--- exercises
[estimate] A RoPE model with d_k = 128 and base 10,000: what are the rotation periods (in tokens) of the fastest and slowest frequency pairs?
A: $\theta_0 = 1$ rad/token → period $2\pi \approx 6.3$ tokens. $\theta_{63} = 10000^{-126/128} \approx 1.15\times10^{-4}$ rad/token → period ≈ 54,600 tokens. Positions far beyond the trained length mostly confuse the slow pairs, which never completed a cycle in training.

[design] You have a 7B model trained at 8k context and need 64k for document analysis. Outline the plan.
A: Increase the RoPE base (or apply YaRN) so 64k positions map into familiar angles; continue pretraining for a few billion tokens on long documents (books, code repositories, concatenated papers) at 64k with the same data mix otherwise; use FlashAttention and sequence parallelism for memory. Evaluate needle-in-a-haystack retrieval across depths, long-document QA, and check that short-context benchmarks didn't regress. Budget the KV cache: 64k tokens per request is a large serving cost (kv-cache page).

[choose] For a new model expected to run on inputs much longer than its training length, would you pick learned absolute embeddings, RoPE or ALiBi?
A: Not learned absolute (no extrapolation). RoPE with a scaling plan (YaRN, base increase) is the mainstream choice and works well with brief long-context fine-tuning; ALiBi extrapolates somewhat without fine-tuning but is less common in current strong models. Most teams choose RoPE and train a final long-context stage.

--- pitfalls
- Assuming attention knows order without positional information
- Applying RoPE to values
- Expecting a model to work beyond its trained context without scaling or fine-tuning
- Confusing a long context window with effective use of long context
- Ignoring KV-cache cost when extending context

--- quiz
Q: RoPE makes the attention score depend on?
- Absolute positions only
- *Content and the relative offset between positions
- Only the distance
- Nothing positional
W: Rotations compose so only n − m remains.

Q: Which method adds a distance penalty directly to attention scores?
- Sinusoidal
- RoPE
- *ALiBi
- Learned absolute
W: −slope × |i − j| per head.

Q: Position interpolation extends context by?
- Training a new model
- *Scaling positions down so new lengths map into the trained range
- Removing positional encodings
- Adding more heads
W: Then a short fine-tune adapts the model.

Q: Learned absolute position embeddings fail beyond the training length because?
- They are too large
- *There are no learned vectors for unseen positions
- They rotate too fast
- They use too much compute
W: Each position has its own trained vector.

--- sources
- paper :: RoFormer: Enhanced Transformer with Rotary Position Embedding :: Su et al. (2021) :: https://arxiv.org/abs/2104.09864
- paper :: Train Short, Test Long: Attention with Linear Biases (ALiBi) :: Press, Smith, Lewis (2021) :: https://arxiv.org/abs/2108.12409
- paper :: Extending Context Window of LLMs via Positional Interpolation :: Chen et al., Meta (2023) :: https://arxiv.org/abs/2306.15595
- paper :: YaRN: Efficient Context Window Extension of LLMs :: Peng et al. (2023) :: https://arxiv.org/abs/2309.00071
- paper :: Lost in the Middle: How Language Models Use Long Contexts :: Liu et al. (2023) :: https://arxiv.org/abs/2307.03172

=== transformer-families
blurb: The three transformer families and their training objectives: encoder-only (BERT, masked language modelling), decoder-only (GPT, next-token prediction) and encoder–decoder (T5, span corruption), with what each is good at and why decoder-only won for LLMs.
signals: "BERT vs GPT?" | "Which architecture for classification, search or translation?" | "What is masked language modelling?" | Choosing an encoder for embeddings or classification
widgets: transformer-families
prereq: transformer-block

--- lesson
:::words
- **Encoder**: a stack of transformer blocks with bidirectional attention: every token sees every other token.
- **Decoder**: a stack with causal attention: each token sees only earlier tokens; used to generate text.
- **Masked language modelling (MLM)**: hiding some tokens and training the model to fill them in.
- **Causal language modelling (CLM)**: predicting the next token from the previous ones.
- **Encoder–decoder**: an encoder reads the input; a decoder generates the output while attending to the encoder (cross-attention).
- **Pretraining / fine-tuning**: learning general language from huge text first, then adapting to a task.
:::

## The problem in plain words

The same transformer block can be wired in three ways, each trained with a different self-supervised game. Which one you pick decides what the model is good at: understanding a whole input at once (classification, search), generating text (chat, code), or turning one sequence into another (translation, summarisation). Interviewers ask about this to see whether you can choose the right model for a product rather than defaulting to "use an LLM".

:::eli5
Three students. One reads a page with some words blacked out and fills them in, seeing the whole page (encoder). One writes stories one word at a time, never peeking ahead (decoder). One reads a passage in French and writes it in English (encoder–decoder).
:::

## Encoder-only: BERT

- **Architecture**: bidirectional self-attention.
- **Pretraining**: **MLM**: mask 15% of tokens (80% replaced with [MASK], 10% random, 10% unchanged) and predict them from both sides; BERT also used next-sentence prediction (later shown unnecessary; RoBERTa dropped it and trained longer on more data).
- **Output**: a contextual vector per token (and a [CLS] vector for the whole input).
- **Good for**: classification, named-entity recognition, extractive question answering, embeddings and retrieval, reranking (cross-encoders). Small, fast, cheap to fine-tune.
- **Can't** generate text naturally.
- Family: BERT, RoBERTa, DistilBERT, ELECTRA (replaced-token detection: a discriminator predicts which tokens were swapped, more sample-efficient), DeBERTa, ModernBERT.

## Decoder-only: GPT

- **Architecture**: causal self-attention.
- **Pretraining**: **CLM**: maximise $\sum_t \log p(x_t \mid x_{<t})$ over huge corpora. Every position is a training example, so one sequence gives thousands of predictions.
- **Generation**: sample a token, append it, repeat (decoding pages).
- **Good for**: open-ended generation, chat, code, reasoning, and, with enough scale, almost any task through prompting (in-context learning).
- Family: GPT series, PaLM, Llama, Gemini (decoder-based), Claude, Mistral, Qwen.

## Encoder–decoder: T5

- **Architecture**: a bidirectional encoder over the input; a causal decoder over the output with **cross-attention** to the encoder's outputs.
- **Pretraining**: **span corruption** (T5): replace random spans of the input with sentinel tokens and train the decoder to output the missing spans. Everything is framed as text-to-text ("translate English to German: …").
- **Good for**: translation, summarisation, structured transformations, where the input is fully available and the output is a different sequence. Efficient: the input is encoded once, bidirectionally.
- Family: T5, Flan-T5, BART, mT5, UL2, original transformer for translation; speech models like Whisper.

Compare how information flows in each family, including the attention masks:

[[widget:transformer-families]]

## Why decoder-only won for LLMs

- **One objective** that scales: next-token prediction uses every token, needs no special corruption scheme, and the same model does every task via prompting.
- **Simplicity at scale**: one stack, one attention pattern; efficient KV caching at inference.
- **Emergent in-context learning** and instruction following after tuning.
- Encoder–decoders can match quality on some tasks for a given compute (UL2, Flan-T5 were strong), but the ecosystem converged on decoders. Encoders remain the best value for embeddings, classification and reranking at low latency.

## Choosing in practice

| Task | Good default |
|---|---|
| Classify support tickets, 50 ms budget | Fine-tuned encoder (BERT-class) |
| Semantic search embeddings | Contrastively trained encoder |
| Rerank top-100 results | Cross-encoder (encoder) |
| Translate or summarise at scale, cheaply | Encoder–decoder or small decoder |
| Chat, coding, open-ended reasoning | Large decoder-only LLM |
| Zero/few-shot on a new task, no data | Prompted decoder-only LLM |

## Interview angles

- "BERT vs GPT?" Bidirectional MLM encoder for understanding vs causal LM decoder for generation.
- "Why not use an LLM for everything?" Cost and latency: a 100M-parameter encoder classifies in milliseconds at a fraction of the cost and often matches accuracy with fine-tuning data.
- "Why does MLM replace some masked tokens with random or unchanged ones?" So the model can't learn that [MASK] (absent at fine-tuning time) is the only signal: it must model every token.

--- revise
### Families
? Encoder-only attention and objective? :: Bidirectional; masked language modelling.
? Decoder-only attention and objective? :: Causal; next-token prediction.
? Encoder–decoder? :: Bidirectional encoder + causal decoder with cross-attention; e.g. T5 span corruption.

### Details
? BERT masking recipe? :: Mask 15%: 80% [MASK], 10% random, 10% unchanged.
? ELECTRA? :: Replaced-token detection: predict which tokens a generator swapped; sample-efficient.
? T5's framing? :: Every task as text-to-text with a prefix.
? Why is CLM data-efficient per sequence? :: Every position is a prediction target.

### Choosing
? Best for low-latency classification or embeddings? :: Encoders.
? Best for translation/summarisation with full input? :: Encoder–decoder (or decoder).
? Why did decoder-only win for LLMs? :: One scalable objective, simplicity, KV caching, in-context learning.

--- notes
## Encoder (BERT)
Bidirectional. MLM 15% (80/10/10). NSP dropped (RoBERTa). [CLS] vector.
Classification, NER, extractive QA, embeddings, cross-encoder rerank. Small, fast.
ELECTRA (replaced-token detection), DeBERTa, ModernBERT, DistilBERT.
## Decoder (GPT)
Causal. CLM Σ log p(x_t | x_<t). Every token a target.
Generation, chat, code, reasoning, in-context learning. GPT, PaLM, Llama, Gemini, Claude.
## Encoder–decoder (T5)
Bidirectional encoder + causal decoder + cross-attention.
Span corruption with sentinels; text-to-text. Translation, summarisation, Whisper. BART, mT5, UL2, Flan-T5.
## Why decoders won
One scalable objective, simple, KV cache, prompting for all tasks.
## Choose
Latency-bound classification/embeddings → encoder. Seq2seq at scale → enc-dec/small decoder. Open-ended → LLM.
## Remember
BERT masking: 15% of tokens → 80% [MASK], 10% random, 10% unchanged.
ELECTRA: detect which tokens a small generator replaced; sample-efficient.
T5: every task as text-to-text with a task prefix.
Next-token training is data-efficient: every position is a target.

--- doubts
Q: Can a decoder-only model produce embeddings?
A: Yes, by pooling hidden states (last token or mean) and fine-tuning contrastively; several strong embedding models are built on decoder LLMs. Causal attention means earlier tokens can't see later ones, so recipes use the final token, add bidirectional attention during fine-tuning, or repeat the input.

Q: Is BERT obsolete?
A: For generation, yes. For fast classification, tagging, retrieval and reranking it's still widely deployed because it's cheap and accurate after fine-tuning; modernised encoders (DeBERTa, ModernBERT) keep it competitive.

Q: Why does an encoder–decoder encode the input only once?
A: The encoder processes the whole input in one bidirectional pass; the decoder then attends to those fixed outputs at every generation step. A decoder-only model instead keeps the input in its KV cache as part of one long sequence. Both are efficient; the difference is mainly architecture and training objective.

--- exercises
[choose] You need to tag 50 million product titles per day with one of 2,000 categories, with 20,000 labelled examples. Encoder, encoder–decoder, or prompted LLM?
A: Fine-tuned encoder (e.g. a DeBERTa/BERT-base classifier): ~100M parameters, milliseconds per title on modest GPUs, high accuracy with 20k labels. A prompted LLM would cost orders of magnitude more per title and be slower; use an LLM at most to generate extra labels for rare categories or to adjudicate low-confidence cases.

[design] Describe how you'd pretrain a small encoder for a specialised domain (legal contracts) and use it.
A: Continue MLM pretraining from a general encoder on a large corpus of contracts (domain-adaptive pretraining), with a tokenizer check for domain terms (or a domain tokenizer if training from scratch). Then fine-tune for clause classification and NER, and contrastively for clause retrieval embeddings. Evaluate against the general encoder and a prompted LLM baseline on labelled clauses.

[break] A team fine-tunes BERT for sentiment and uses the [MASK] token at inference to "ask" the model for the label, but accuracy is poor. What's a more standard approach?
A: Add a classification head on the [CLS] (or mean-pooled) representation and fine-tune it on labelled examples. MLM-style prompting of encoders exists (pattern-exploiting training), but a fine-tuned head is the standard, reliable approach.

--- pitfalls
- Using a huge LLM where a fine-tuned encoder suffices
- Trying to generate long text with an encoder-only model
- Forgetting cross-attention when describing encoder–decoders
- Confusing MLM with next-token prediction
- Using a decoder's last-token state as an embedding without contrastive fine-tuning

--- quiz
Q: BERT is pretrained with?
- Next-token prediction
- *Masked language modelling
- Span corruption
- Contrastive image–text pairs
W: Predict masked tokens using context from both sides.

Q: Which family uses cross-attention from decoder to encoder?
- Encoder-only
- Decoder-only
- *Encoder–decoder
- None
W: The decoder's queries attend to the encoder's outputs.

Q: For millisecond-latency text classification with labelled data, the usual choice is?
- A 70B decoder LLM
- *A fine-tuned encoder like BERT
- An image model
- A diffusion model
W: Small encoders are fast and accurate when fine-tuned.

Q: Why does BERT replace 10% of chosen tokens with random words?
- To add noise to gradients
- *So the model must model every token, not just rely on [MASK], which never appears in fine-tuning
- To speed up training
- To reduce vocabulary
W: It reduces the mismatch between pretraining and fine-tuning.

--- sources
- paper :: BERT: Pre-training of Deep Bidirectional Transformers :: Devlin et al., Google (2018) :: https://arxiv.org/abs/1810.04805
- paper :: Language Models are Unsupervised Multitask Learners (GPT-2) :: Radford et al., OpenAI (2019) :: https://cdn.openai.com/better-language-models/language_models_are_unsupervised_multitask_learners.pdf
- paper :: Exploring the Limits of Transfer Learning with a Unified Text-to-Text Transformer (T5) :: Raffel et al., Google (2019) :: https://arxiv.org/abs/1910.10683
- paper :: ELECTRA: Pre-training Text Encoders as Discriminators :: Clark et al., Google (2020) :: https://arxiv.org/abs/2003.10555

=== efficient-attention
blurb: Making attention fast and long: FlashAttention's tiling and online softmax, multi-query and grouped-query attention to shrink the KV cache, sliding-window and sparse attention, linear-attention and state-space alternatives, and how long-context models are actually built.
signals: "Why is attention slow for long sequences?" | "What does FlashAttention do?" | "MQA vs GQA?" | "Design for 1M-token context"
widgets: gqa-heads
prereq: transformer-block, pytorch-performance

--- lesson
:::words
- **FlashAttention**: an exact attention algorithm that computes in small tiles in fast on-chip memory, never writing the full score matrix to slow memory.
- **SRAM / HBM**: tiny, very fast on-chip memory vs large, slower main GPU memory.
- **Online softmax**: computing softmax in pieces by keeping running maxima and sums.
- **MQA** (multi-query attention): all query heads share one key head and one value head.
- **GQA** (grouped-query attention): query heads are grouped; each group shares a key/value head.
- **Sliding-window attention**: each token attends only to the last $w$ tokens.
- **State-space model (SSM)**: a recurrent-style layer (like Mamba) with linear cost in sequence length.
:::

## The problem in plain words

Attention compares every token with every other: cost grows with the square of the sequence length. Doubling a document's length quadruples attention work and memory. And at inference, every past token's keys and values must be kept around (the KV cache), which for long contexts and many users becomes the real limit on serving. A family of techniques attacks both problems, some exactly (FlashAttention), some by sharing (MQA/GQA), some by approximation (windows, sparsity, linear attention).

:::eli5
Comparing every guest at a party with every other guest takes forever as the party grows. FlashAttention does the same comparisons, but in small groups at a table near the kitchen instead of running to the far storeroom for every pair. GQA lets several guests share one name tag. Sliding windows only let you chat with the people next to you.
:::

## FlashAttention: same maths, less memory traffic

Standard attention writes the $n \times n$ score matrix to HBM, reads it for softmax, writes the probabilities, reads them again for $AV$: memory-bound and $O(n^2)$ memory. **FlashAttention** (Dao et al., 2022):

1. Splits Q, K, V into blocks that fit in on-chip SRAM.
2. For each query block, loops over key/value blocks, computing scores, updating a **running maximum** and **running sum** for the softmax and rescaling the partial output (**online softmax**), so the final result equals the exact softmax.
3. Writes only the output ($n \times d$) to HBM. In the backward pass it recomputes scores instead of storing them.

Result: **exact** attention, $O(n)$ memory, 2–4× faster, enabling long contexts. FlashAttention-2/3 improve parallelism and use newer GPU features (FP8, asynchronous copies). It's the default inside `scaled_dot_product_attention`.

## Shrinking the KV cache: MQA and GQA

At inference, each layer stores keys and values for every past token: $2 \times n_{\text{kv heads}} \times d_{\text{head}} \times \text{bytes}$ per token per layer. With 32 heads of 128 dims in bf16 that's 16 KB per token per layer; × 32 layers = 0.5 MB per token: 64 GB for a single 128k-token context.

- **MQA** (Shazeer, 2019): all query heads share **one** K and V head: KV cache shrinks by the number of heads (32×). Faster decoding; some quality loss and training instability.
- **GQA** (Ainslie et al., Google, 2023): groups of query heads share K/V heads (e.g. 32 query heads, 8 KV heads: 4× smaller cache). Quality close to full multi-head attention; used by Llama 2 70B, Llama 3, Mistral, Gemma 2 and most current LLMs. Existing MHA checkpoints can be "uptrained" to GQA.
- **MLA** (multi-head latent attention, DeepSeek-V2): compress K and V into a small latent vector per token, decompressed per head: even smaller caches.

See how heads map to shared KV heads and how the cache size changes:

[[widget:gqa-heads]]

## Attending to less: windows and sparsity

- **Sliding-window attention**: each token attends to the previous $w$ tokens (Mistral 7B used $w = 4096$). Cost $O(nw)$; stacked layers still propagate information further (receptive field grows by $w$ per layer). Often **interleaved** with full-attention layers (Gemma 2/3 alternate local and global layers) to keep long-range ability while cutting the KV cache for local layers.
- **Sparse patterns** (Longformer, BigBird): local windows + a few global tokens + random links.
- **Attention sinks / StreamingLLM**: keep the first few tokens (which absorb attention mass) plus a recent window to stream indefinitely.

## Alternatives to quadratic attention

- **Linear attention**: replace softmax with a kernel feature map so $(\phi(Q)\phi(K)^\top)V = \phi(Q)(\phi(K)^\top V)$ costs $O(nd^2)$. Historically weaker at recall.
- **State-space models** (S4, **Mamba**): a learned linear recurrence with input-dependent (selective) parameters; linear time, constant memory per step at inference. Strong on long sequences; weaker at exact copying/retrieval than attention.
- **Hybrids** (Jamba, some recent models) mix SSM or linear layers with a few attention layers, getting most of the efficiency with attention's recall.

## How long-context models are built in practice

Efficient kernels (FlashAttention), GQA/MLA for cache size, RoPE scaling and a long-context training stage (positional-encodings page), sequence/context parallelism to split one long sequence across GPUs (ring attention), sometimes local/global layer interleaving, and evaluation on needle-in-a-haystack and real long-document tasks. Serving then leans on paged KV-cache management and prefix caching (inference pages).

## Interview angles

- "Why is attention slow?" $O(n^2)$ compute and, worse, memory traffic for the score matrix; FlashAttention fixes the memory, not the FLOPs.
- "MQA vs GQA?" Share K/V across all heads (smallest cache, some quality loss) vs across groups (most of the saving, near-MHA quality).
- "Design a 1M-token model." FlashAttention + context parallelism for training, GQA/MLA + windowed layers for KV memory, RoPE scaling, long-context data, and honest evaluation; consider retrieval instead.

--- revise
### FlashAttention
? What does FlashAttention change? :: Memory traffic: tiles in SRAM, online softmax, never materialises n×n; exact result.
? Online softmax? :: Running max and sum per row, rescaling partial outputs as new blocks arrive.
? FlashAttention memory in n? :: O(n) instead of O(n²).
? Does it reduce FLOPs? :: No (recomputes in backward); it's faster because it's no longer memory-bound.

### KV-cache sharing
? KV cache per token per layer? :: 2 × KV heads × head dim × bytes.
? MQA? :: One shared K/V head for all query heads: cache ÷ number of heads.
? GQA? :: Groups of query heads share K/V heads; near-MHA quality, much smaller cache.
? MLA? :: Compress K/V into a small latent per token (DeepSeek).

### Less attention
? Sliding-window attention cost? :: O(n·w); receptive field grows w per layer.
? Local/global interleaving? :: Alternate windowed and full layers (Gemma 2/3).
? Attention sinks? :: Initial tokens absorb attention; keep them plus a recent window to stream.
? Mamba/SSMs? :: Selective linear recurrences: linear time, constant inference memory; weaker exact recall.

--- notes
## FlashAttention
Tiles Q/K/V in SRAM; online softmax (running max, sum, rescale); write only output; recompute in backward.
Exact, O(n) memory, 2–4× faster. FA-2/3 (parallelism, FP8, async). Default in SDPA.
## KV cache
Per token per layer = 2 · n_kv · d_head · bytes. 32×128 bf16 = 16 KB; ×32 layers = 0.5 MB/token; 128k → 64 GB.
MQA: 1 KV head (÷h). GQA: groups (e.g. 32q/8kv = 4×). Llama 2 70B, Llama 3, Mistral, Gemma 2. Uptraining from MHA.
MLA: latent KV compression (DeepSeek-V2).
## Less attention
Sliding window w (Mistral 4096): O(nw); stacked reach.
Local/global interleave (Gemma). Longformer/BigBird (local + global + random). StreamingLLM sinks.
## Alternatives
Linear attention φ(Q)(φ(K)ᵀV): O(nd²), weaker recall. SSM/Mamba: linear, constant state. Hybrids (Jamba).
## Long context recipe
FlashAttention, context/ring parallelism, GQA/MLA, RoPE scaling + long data stage, local/global, needle tests, paged KV + prefix cache.

--- doubts
Q: If FlashAttention computes the same thing, why is it faster?
A: Standard attention spends most of its time moving the huge score matrix between GPU main memory and the compute units; the arithmetic is cheap by comparison (pytorch-performance page). Keeping everything in on-chip memory removes that traffic, so the same FLOPs finish much faster.

Q: Does GQA hurt quality?
A: Slightly compared with full multi-head attention at the same size, but much less than MQA, and the saved memory lets you serve longer contexts and bigger batches, which usually matters more. Most modern LLMs use it.

Q: Will state-space models replace transformers?
A: Not so far. Pure SSMs struggle with tasks needing precise recall of earlier tokens (copying, retrieval in context). Hybrids that keep some attention layers are a promising compromise; transformers with efficient attention remain dominant.

--- exercises
[estimate] A 70B model with 80 layers, 64 query heads, 8 KV heads of dimension 128, bf16. KV cache per token, and for 32 concurrent users at 32k tokens each?
A: Per token: $2 \times 8 \times 128 \times 2 \times 80 = 327{,}680$ bytes ≈ 0.33 MB. Per user at 32k: ≈ 10.7 GB. 32 users: ≈ 343 GB, more than the model's own 140 GB of weights. With full MHA (64 KV heads) it would be 8× larger: 2.7 TB. GQA is what makes this servable.

[design] Explain how online softmax lets you process key blocks one at a time and still get the exact result.
A: For a query row keep running max $m$, running sum $\ell$ and running output $o$. For a new block with scores $s$: $m' = \max(m, \max s)$; rescale old values: $\ell \leftarrow \ell e^{m - m'} + \sum e^{s - m'}$; $o \leftarrow o\,e^{m - m'} + \sum_j e^{s_j - m'} v_j$; $m \leftarrow m'$. After all blocks, output $o/\ell$. Rescaling by $e^{m - m'}$ makes earlier partial sums consistent with the new maximum, so the result equals the full softmax.

[choose] You serve a chat model where most conversations are under 8k tokens but some users paste 100k-token documents. Full attention with GQA, sliding window, or local/global interleaving?
A: GQA with full attention preserves quality for long documents; add local/global interleaving if memory is the bottleneck (local layers only cache the window). Pure sliding-window attention risks losing long-range details in pasted documents. Combine with paged KV management and consider RAG for very long inputs.

--- pitfalls
- Believing FlashAttention reduces attention's FLOPs (it reduces memory traffic)
- Ignoring the KV cache when sizing long-context serving
- MQA without checking quality on your tasks
- Pure sliding-window attention for tasks needing long-range recall
- Assuming a long context window means good long-context performance

--- quiz
Q: FlashAttention gets its speed-up mainly from?
- Fewer FLOPs
- An approximate softmax
- *Avoiding reads and writes of the n×n matrix to main GPU memory
- Using CPUs
W: It's exact and IO-aware.

Q: A model has 32 query heads and 8 KV heads. How much smaller is its KV cache than full MHA?
- 2×
- *4×
- 8×
- 32×
W: 32 / 8.

Q: Sliding-window attention with window w has cost?
- O(n²)
- *O(n·w)
- O(w²)
- O(log n)
W: Each token attends to w others.

Q: Mamba is an example of?
- Sparse attention
- *A selective state-space model with linear-time sequence processing
- A tokenizer
- A KV-cache compressor
W: It replaces attention with a learned recurrence.

--- sources
- paper :: FlashAttention: Fast and Memory-Efficient Exact Attention with IO-Awareness :: Dao et al. (2022) :: https://arxiv.org/abs/2205.14135
- paper :: GQA: Training Generalized Multi-Query Transformer Models from Multi-Head Checkpoints :: Ainslie et al., Google (2023) :: https://arxiv.org/abs/2305.13245
- paper :: Fast Transformer Decoding: One Write-Head is All You Need (MQA) :: Noam Shazeer, Google (2019) :: https://arxiv.org/abs/1911.02150
- paper :: Mamba: Linear-Time Sequence Modeling with Selective State Spaces :: Gu, Dao (2023) :: https://arxiv.org/abs/2312.00752

=== mixture-of-experts
blurb: Sparse mixture-of-experts transformers: replacing the feed-forward block with many experts and a router, top-k gating, load-balancing losses and capacity, expert parallelism, active versus total parameters, and the serving trade-offs.
signals: "Explain mixture of experts" | "Why does a 'big' MoE model run as fast as a small dense one?" | "How do you keep experts balanced?" | Serving MoE models on GPUs
widgets: moe-router
prereq: transformer-block

--- lesson
:::words
- **Expert**: one of several feed-forward networks in an MoE layer.
- **Router** (gate): a small layer that decides which experts each token is sent to.
- **Top-k routing**: each token goes to its k highest-scoring experts (often 1 or 2).
- **Sparse activation**: only a few experts run per token, so most parameters are idle for any one token.
- **Active vs total parameters**: parameters used per token vs parameters stored.
- **Load balancing**: keeping tokens spread evenly across experts.
- **Expert parallelism**: placing different experts on different devices.
:::

## The problem in plain words

Bigger models know more, but every parameter in a dense model is used for every token, so compute grows with size. **Mixture of experts** stores many feed-forward "experts" but runs only a couple per token, chosen by a router. You get a model with the knowledge capacity of hundreds of billions of parameters at the per-token compute of a much smaller one. Several frontier models (GPT-4 was widely reported to be one, Mixtral, DeepSeek-V3, Gemini 1.5, Llama 4) use MoE.

:::eli5
A hospital with 64 specialists. A receptionist (the router) looks at each patient and sends them to the two most suitable doctors. The hospital has enormous combined expertise, but each patient only takes up two doctors' time. The receptionist must also avoid sending everyone to the same two doctors.
:::

## How an MoE layer works

Replace each (or every other) transformer FFN with $E$ experts $f_1, \dots, f_E$ and a router $W_r \in \mathbb{R}^{E \times d}$. For a token vector $x$:

1. Router logits $g = W_r x$; probabilities $p = \text{softmax}(g)$.
2. Pick the top-$k$ experts $T$.
3. Output $y = \sum_{i \in T} \frac{p_i}{\sum_{j \in T} p_j}\, f_i(x)$ (weights renormalised over the chosen experts).

Example: Mixtral 8×7B has 8 experts per layer, top-2 routing: about 47B total parameters but ~13B active per token. DeepSeek-V3 has 671B total, ~37B active, with many small "fine-grained" experts plus shared experts that every token uses. Send tokens through the router below and watch load and capacity:

[[widget:moe-router]]

## Keeping experts balanced

Left alone, routers collapse: a few experts get most tokens (they improve, so they get picked more), the rest starve. Fixes:

- **Auxiliary load-balancing loss** (Switch Transformer): $L_{\text{aux}} = \alpha E\sum_{i=1}^{E} f_i P_i$, where $f_i$ is the fraction of tokens routed to expert $i$ and $P_i$ the average router probability for it; minimised when both are uniform. $\alpha \approx 0.01$.
- **Router z-loss**: penalise large router logits for numerical stability.
- **Capacity factor**: each expert accepts at most $C \cdot (\text{tokens}/E)$ tokens per batch (C ≈ 1.0–1.25); overflow tokens skip the layer (pass through the residual). Too low drops tokens; too high wastes memory.
- **Auxiliary-loss-free balancing** (DeepSeek-V3): per-expert bias terms adjusted online to steer routing, avoiding the quality cost of the auxiliary loss.
- **Expert-choice routing**: experts pick their top tokens instead (perfect balance; some tokens get none).

## Systems: expert parallelism

Experts are spread across GPUs. Each MoE layer needs an **all-to-all** exchange: send each token's vector to the devices holding its chosen experts, compute, send results back. Communication, not FLOPs, often limits MoE throughput, so interconnect bandwidth and placement matter. Training combines expert parallelism with data, tensor and pipeline parallelism (distributed-training page).

## Trade-offs

**Pros**: much better quality per training FLOP than dense models of the same active size; lower inference FLOPs per token.

**Cons**:
- **Memory**: all experts must be loaded: a 47B-total MoE needs the memory of a 47B model even though it computes like 13B. Serving at small batch is memory-bound, so MoE's FLOP savings help most at large batch.
- **Communication** overhead and load imbalance at serving time.
- **Training instability** and fine-tuning sensitivity (experts can overfit small fine-tuning sets).
- Harder to deploy on a single device; quantisation and offloading of rarely used experts help.

## Interview angles

- "Explain MoE." Many FFN experts, a router choosing top-k per token, weighted sum; sparse activation decouples total parameters from per-token compute.
- "Why do MoE models need load balancing?" Router collapse; auxiliary loss, capacity limits, bias-based balancing.
- "Serving an MoE." Memory for all experts, all-to-all communication, batch to use the FLOP savings, expert parallelism.

--- revise
### Mechanism
? What does an MoE layer replace? :: The feed-forward block with E experts and a router.
? Top-k routing output? :: Weighted sum of the chosen experts' outputs, weights from renormalised router probabilities.
? Mixtral 8×7B active vs total? :: ~13B active, ~47B total (top-2 of 8).
? Shared experts? :: Experts every token uses, alongside routed ones (DeepSeek).

### Balance
? Router collapse? :: A few experts get most tokens and the rest starve.
? Switch auxiliary loss? :: α·E·Σ f_i P_i, minimised by uniform routing.
? Capacity factor? :: Max tokens per expert = C × tokens/E; overflow tokens skip the layer.
? Expert-choice routing? :: Experts choose tokens: perfect balance, some tokens unprocessed.

### Systems
? MoE communication pattern? :: All-to-all exchanges to send tokens to their experts' devices.
? MoE memory vs compute? :: Memory of total parameters; compute of active parameters.
? When do MoE FLOP savings matter most at serving? :: At large batch sizes (small batches are memory-bound).

--- notes
## Layer
Router g = W_r x → softmax → top-k → y = Σ (p_i/Σp_T) f_i(x).
Mixtral 8×7B: top-2 of 8, 47B total, ~13B active. DeepSeek-V3: 671B / 37B active, fine-grained + shared experts.
Often every other layer is MoE.
## Balance
Collapse risk. Aux loss α·E·Σ f_i P_i (α ≈ 0.01). Router z-loss. Capacity factor 1.0–1.25 (overflow skips).
Aux-loss-free bias balancing (DeepSeek-V3). Expert-choice routing.
## Systems
Expert parallelism: all-to-all dispatch/combine; bandwidth-bound. Combine with DP/TP/PP.
## Trade-offs
+ Quality per training FLOP; fewer inference FLOPs.
− All experts in memory; communication; instability; fine-tuning overfit; single-device deployment hard.
Serve at large batch; quantise/offload cold experts.

--- doubts
Q: Do experts specialise in topics, like "a maths expert"?
A: Mostly not in human-interpretable ways. Studies of routing find experts often specialise by token type or syntax (punctuation, certain word pieces) more than by subject, and routing can differ layer by layer. The specialisation is whatever reduces the loss.

Q: If only 13B parameters are active, why can't I run Mixtral on a GPU that fits 13B?
A: Every token may route to any experts, and different tokens in a batch use different ones, so all experts must be in memory (or swapped in, which is slow). Memory follows total parameters; only compute follows active ones.

Q: Is an MoE model better than a dense model with the same total parameters?
A: Usually not at equal total size: a dense 47B model uses all its parameters on every token and is typically somewhat stronger, but costs ~3.5× more compute per token. MoE wins on quality per FLOP, not per parameter.

--- exercises
[estimate] An MoE has 64 experts per layer, top-2 routing, a batch of 4,096 tokens, capacity factor 1.25. What's each expert's capacity, and how many tokens are dropped if one expert receives 300?
A: Average tokens per expert $= 4096 \times 2 / 64 = 128$ (each token goes to two experts); capacity $= 1.25 \times 128 = 160$. An expert receiving 300 drops 140 token-assignments, which skip that expert (only the residual and the other chosen expert contribute). Balancing losses aim to prevent this.

[design] Sketch the forward pass of a top-2 MoE layer for a batch in PyTorch-like pseudocode.
A: `logits = x @ W_r.T` (N, E); `p = logits.softmax(-1)`; `w, idx = p.topk(2, -1)`; `w = w / w.sum(-1, keepdim=True)`. For each expert e: `mask = (idx == e).any(-1)`; `tok = x[mask]` (truncate to capacity); `out = experts[e](tok)`; scatter-add `out * w_for_e` into `y[mask]`. Add the auxiliary loss from `f = fraction of tokens with e in idx` and `P = p.mean(0)`. Real systems use grouped matmuls and all-to-all communication instead of a Python loop.

[choose] You can train either a 13B dense model or an MoE with 13B active / 100B total parameters for the same compute budget. Serving will be at high batch on a cluster with fast interconnect. Which?
A: The MoE: for the same training FLOPs it typically reaches noticeably lower loss, and with high-batch serving and fast interconnect, its extra memory and all-to-all costs are manageable. If serving were small-batch on single GPUs (edge, low traffic), the dense model's lower memory would win.

--- pitfalls
- Confusing active parameters with memory requirements
- Training without load balancing (router collapse)
- Capacity factors so low that many tokens are dropped
- Ignoring all-to-all communication costs
- Fine-tuning MoE models on tiny datasets without regularisation

--- quiz
Q: In a top-2 MoE layer, how many experts process each token?
- All of them
- *Two
- One
- Half
W: Only the router's top-2 choices.

Q: What does the Switch Transformer auxiliary loss encourage?
- Larger experts
- *Uniform distribution of tokens across experts
- Fewer experts
- Higher learning rates
W: It's minimised when routing fractions and probabilities are uniform.

Q: An MoE has 200B total and 20B active parameters. Its weight memory in bf16 is about?
- 40 GB
- *400 GB
- 20 GB
- 4 TB
W: All experts must be stored: 200B × 2 bytes.

Q: What communication pattern does expert parallelism require?
- None
- All-reduce only
- *All-to-all exchanges to route tokens to experts and back
- Broadcast of weights
W: Tokens travel to the devices holding their experts.

--- sources
- paper :: Outrageously Large Neural Networks: The Sparsely-Gated Mixture-of-Experts Layer :: Shazeer et al., Google (2017) :: https://arxiv.org/abs/1701.06538
- paper :: Switch Transformers: Scaling to Trillion Parameter Models :: Fedus, Zoph, Shazeer, Google (2021) :: https://arxiv.org/abs/2101.03961
- paper :: Mixtral of Experts :: Jiang et al., Mistral AI (2024) :: https://arxiv.org/abs/2401.04088
- paper :: DeepSeek-V3 Technical Report :: DeepSeek-AI (2024) :: https://arxiv.org/abs/2412.19437
