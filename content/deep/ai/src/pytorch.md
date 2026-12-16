=== tensors-autograd
blurb: PyTorch tensors from the ground up: shapes, dtypes and devices, views versus copies, broadcasting rules, indexing and einsum, and how autograd records operations and computes gradients, including the leaf, detach and no_grad details interviews probe.
signals: ML coding rounds in PyTorch or NumPy | "What shape is this?" | "Why is my gradient None?" | Vectorising a loop
widgets: broadcasting
prereq: backpropagation, linear-algebra-ml

--- lesson
:::words
- **Tensor**: PyTorch's n-dimensional array, like a NumPy array that can live on a GPU and track gradients.
- **Shape**: the size along each axis, e.g. `(32, 3, 224, 224)` for 32 RGB images.
- **dtype**: the number format: `float32`, `bfloat16`, `int64`…
- **Device**: where the tensor lives: `cpu` or `cuda`.
- **View**: a tensor sharing memory with another, just reinterpreting its shape or strides.
- **Broadcasting**: automatically stretching size-1 axes so arrays of different shapes can be combined.
- **Autograd**: PyTorch's automatic differentiation: it records operations and computes gradients backward.
- **Leaf tensor**: a tensor created by you (like weights), not by an operation; gradients are stored on leaves.
:::

## The problem in plain words

Almost every ML coding interview and every real model is written as operations on tensors. The skills tested are practical: getting shapes right, writing loops as single vectorised operations, and understanding what autograd does so gradients actually flow. A candidate who reasons about shapes out loud and vectorises naturally is immediately more convincing.

:::eli5
A tensor is a stack of spreadsheets: a number is one cell, a list is a row, a table is a sheet, and a batch of images is a pile of coloured sheets. Broadcasting is the rule that lets you add one row to every row of a sheet without copying it by hand.
:::

## Shapes, dtypes, devices

```python
import torch

x = torch.randn(32, 3, 224, 224)              # batch, channels, height, width (NCHW)
x.shape, x.dtype, x.device                     # torch.Size([32, 3, 224, 224]) torch.float32 cpu
x = x.to("cuda", dtype=torch.bfloat16)         # move and convert
w = torch.zeros(10, requires_grad=True)        # a leaf that will receive .grad
```

- Integer class labels for `CrossEntropyLoss` are `int64` ("long").
- Operations require tensors on the **same device** and compatible dtypes.
- Memory: elements × bytes per element (`float32` 4, `bfloat16` 2, `int8` 1).

## Views, copies and memory layout

A tensor is a block of memory plus **strides** (how many elements to skip to move along each axis). `view`, `transpose`, `permute`, slicing and `expand` create **views**: no copy, shared memory. Consequences:

- Changing a view changes the original.
- `transpose`/`permute` produce **non-contiguous** tensors; `view` then fails and you need `.contiguous()` or `reshape` (which copies if needed).
- `view` versus `permute` is a classic bug: `x.view(B, W, H)` on a `(B, H, W)` tensor **reinterprets** memory (scrambling pixels), while `x.permute(0, 2, 1)` actually swaps axes.

## Broadcasting rules

Align shapes from the **right**; two dimensions are compatible if equal or one of them is 1; size-1 (or missing) dimensions are stretched. Examples:

| A | B | Result |
|---|---|---|
| `(32, 128)` | `(128,)` | `(32, 128)`: bias added to each row |
| `(32, 1)` | `(1, 10)` | `(32, 10)`: outer operation |
| `(n, 1)` | `(n,)` | `(n, n)`: **the silent bug** in `mse(pred, target)` |
| `(8, 1, 5)` | `(3, 1)` | `(8, 3, 5)` |

Try shapes below and see how the result shape is formed, and where it fails:

[[widget:broadcasting]]

Broadcasting makes pairwise computations one line: squared distances between $n$ queries and $m$ points are `((Q[:, None, :] - X[None, :, :]) ** 2).sum(-1)` (shape `(n, m)`), at the cost of an `(n, m, d)` intermediate; the expanded identity $\|q\|^2 - 2q^\top x + \|x\|^2$ avoids it.

## Indexing, reductions and einsum

- **Reductions** take `dim` and `keepdim`: `x.sum(dim=1, keepdim=True)` keeps a size-1 axis so the result broadcasts back.
- **Fancy indexing**: `logits[torch.arange(n), labels]` picks each row's true-class logit.
- **Masks**: `x[mask]`, `torch.where(cond, a, b)`, `masked_fill` (for attention masks).
- **Gather/scatter**: `torch.gather(x, 1, idx)` selects per-row positions; `scatter_add_` accumulates (used in embedding bags, message passing).
- **einsum** names axes explicitly: batched attention scores `torch.einsum("bhqd,bhkd->bhqk", Q, K)`; matrix multiply `"ij,jk->ik"`. Readable and hard to get wrong.
- **matmul** broadcasts batch dimensions: `(B, n, d) @ (d, k)` → `(B, n, k)`.

## Autograd

```python
w = torch.randn(3, requires_grad=True)   # leaf
x = torch.tensor([1.0, 2.0, 3.0])
loss = ((w * x).sum() - 4) ** 2
loss.backward()                          # fills w.grad = 2(w·x − 4)·x
```

What happens: every operation on a tensor with `requires_grad=True` creates a node with a `grad_fn`, forming a graph (built dynamically each forward pass, "define-by-run"). `backward()` traverses it in reverse and **accumulates** into `.grad` of **leaf** tensors. Details interviews probe:

- `.grad` is only kept for leaves by default (call `.retain_grad()` on intermediates if you need theirs).
- Gradients **accumulate** across `backward()` calls: zero them each step (`optimizer.zero_grad(set_to_none=True)`). Accumulation is also a feature: **gradient accumulation** sums gradients over several micro-batches to simulate a large batch.
- `backward()` needs a scalar (or pass a gradient tensor); the graph is freed after backward unless `retain_graph=True`.
- `torch.no_grad()` / `torch.inference_mode()` turn off recording for evaluation (saves memory and time).
- `.detach()` returns a tensor cut from the graph (stop-gradient): used for targets in RL, momentum encoders, or logging.
- In-place operations (`x += 1`, `relu_`) on tensors needed for backward raise errors or corrupt gradients.
- Non-differentiable steps (argmax, sampling, integer casts) break the gradient path.
- Custom gradients: subclass `torch.autograd.Function` with `forward` and `backward`.

## Interview angles

- Narrate shapes on every line; assert them (`assert x.shape == (B, T, D)`).
- Replace Python loops with broadcasting, matmul or einsum.
- "Why is `.grad` None?" Not a leaf, `requires_grad` off, the tensor was detached or created under `no_grad`, or an operation converted it (e.g. `.numpy()`, `.item()`, integer casts).

--- revise
### Tensors
? Image batch layout in PyTorch? :: (N, C, H, W).
? dtype for CrossEntropyLoss labels? :: int64 (long).
? What is a view? :: A tensor sharing memory, with different shape/strides.
? view vs permute? :: view reinterprets memory order; permute swaps axes.
? Why .contiguous()? :: transpose/permute make strides non-contiguous; view needs contiguous memory.

### Broadcasting
? Broadcasting rule? :: Align from the right; dims equal or one is 1; size-1 dims stretch.
? (32,128) + (128,)? :: (32,128): bias added per row.
? The (n,1) vs (n,) bug? :: Broadcasts to (n, n); MSE silently wrong.
? Pairwise squared distances? :: ‖q‖² − 2qᵀx + ‖x‖², or broadcast difference (bigger memory).

### Autograd
? Where are gradients stored? :: .grad of leaf tensors with requires_grad=True.
? Why zero_grad? :: Gradients accumulate across backward calls.
? Gradient accumulation? :: Sum gradients of several micro-batches before stepping: simulate a big batch.
? no_grad / inference_mode? :: Disable graph recording for evaluation.
? detach? :: Cut a tensor from the graph (stop-gradient).
? Why is .grad None? :: Not a leaf, requires_grad off, detached, made under no_grad, or converted.

--- notes
## Basics
Shape, dtype, device. NCHW images. Labels int64. Same device/dtype for ops.
Bytes: fp32 4, bf16 2, int8 1.
## Views
Memory + strides. view/transpose/permute/slice/expand = views (shared).
permute → non-contiguous → .contiguous() or reshape.
view ≠ permute (scrambles data).
## Broadcasting
Right-align; equal or 1; stretch 1s.
(32,128)+(128,) ok. (n,1) vs (n,) → (n,n) bug.
Pairwise: Q[:,None]−X[None] or ‖q‖² − 2QXᵀ + ‖x‖².
## Ops
sum(dim, keepdim). x[arange(n), y]. where, masked_fill. gather/scatter_add.
einsum("bhqd,bhkd->bhqk"). matmul broadcasts batch dims.
## Autograd
Dynamic graph (grad_fn). backward() → accumulates .grad on leaves.
zero_grad(set_to_none=True). Grad accumulation for big batches.
Scalar backward; graph freed (retain_graph). no_grad/inference_mode for eval.
detach = stop-gradient. In-place on saved tensors breaks. argmax/sampling/int casts: no gradient.
Custom: autograd.Function.

--- doubts
Q: Why does PyTorch accumulate gradients instead of overwriting them?
A: Because a value can feed several branches (gradients must sum) and because accumulation enables gradient accumulation over micro-batches. The cost is remembering to zero gradients each step.

Q: When should I use reshape instead of view?
A: `reshape` works whether or not the tensor is contiguous (copying if needed); `view` never copies and errors on non-contiguous tensors. Use `view` when you want a guarantee of no copy (and an error if your assumption is wrong), `reshape` when you don't care.

Q: What's the difference between torch.no_grad() and model.eval()?
A: Unrelated switches. `no_grad` stops autograd from recording (memory and speed). `eval()` changes layer behaviour (dropout off, batch norm uses running statistics). For evaluation you normally use both.

Q: Is einsum slower than matmul?
A: For standard patterns it dispatches to the same optimised kernels, so usually not noticeably. Complex contractions can be slower if the chosen order is poor; `torch.einsum` can optimise contraction order when the `opt_einsum` package is installed.

--- exercises
[design] Given logits `(B, T, V)` and target token ids `(B, T)` with padding id 0, compute the mean cross-entropy over non-padding tokens without loops.
A: `loss = F.cross_entropy(logits.reshape(-1, V), targets.reshape(-1), ignore_index=0)`. Manually: `logp = logits.log_softmax(-1)`; `nll = -logp.gather(-1, targets.unsqueeze(-1)).squeeze(-1)`; `mask = targets != 0`; `loss = (nll * mask).sum() / mask.sum()`.

[break] `loss = ((model(x) - y) ** 2).mean()` with `model(x)` of shape `(64, 1)` and `y` of shape `(64,)` trains but converges to predicting the mean. Why?
A: Broadcasting makes `(64, 1) - (64,)` a `(64, 64)` matrix: every prediction is compared with every target, so the best each prediction can do is the average target. Squeeze the prediction (`model(x).squeeze(-1)`) or reshape `y` to `(64, 1)`; assert shapes.

[estimate] A batch of 64 images, 3×512×512, in float32 on GPU: how much memory for the input tensor? And the activations of one conv layer with 64 output channels at full resolution?
A: Input: $64 \times 3 \times 512 \times 512 \times 4 \approx 201$ MB. One 64-channel activation map: $64 \times 64 \times 512 \times 512 \times 4 \approx 4.3$ GB. Activations, not weights, dominate memory for high-resolution vision models.

--- pitfalls
- Using view where permute is needed
- Silent broadcasting between (n, 1) and (n,)
- Forgetting zero_grad or calling backward twice without retain_graph
- In-place operations on tensors needed for the backward pass
- Converting to NumPy or Python numbers in the middle of a differentiable computation

--- quiz
Q: Shapes (8, 1, 5) and (3, 1) broadcast to?
- Error
- (8, 3, 1)
- *(8, 3, 5)
- (3, 5)
W: Right-align: (8,1,5) and (1,3,1) → (8,3,5).

Q: Why might w.grad be None after loss.backward()?
- The loss is a scalar
- *w is not a leaf with requires_grad=True (or was detached)
- The optimiser wasn't created
- The model is in eval mode
W: Gradients are stored only on leaves that require grad.

Q: What does .detach() do?
- Deletes the tensor
- Moves it to CPU
- *Returns a tensor that shares data but is cut from the autograd graph
- Freezes the model
W: A stop-gradient.

Q: Which call reinterprets memory without moving data between axes?
- permute
- transpose
- *view
- flip
W: view only changes the shape metadata.

--- sources
- article :: Autograd mechanics :: PyTorch documentation :: https://pytorch.org/docs/stable/notes/autograd.html
- article :: Broadcasting semantics :: PyTorch documentation :: https://pytorch.org/docs/stable/notes/broadcasting.html
- article :: PyTorch internals :: Edward Z. Yang :: http://blog.ezyang.com/2019/05/pytorch-internals/
- book :: Dive into Deep Learning: Preliminaries :: Zhang et al. :: https://d2l.ai/chapter_preliminaries/index.html

=== training-loop
blurb: Writing a correct PyTorch training loop: Dataset and DataLoader, nn.Module, the five-line step, train and eval modes, validation, checkpointing, gradient accumulation and clipping, schedulers, and the structure interviewers expect in an ML coding round.
signals: "Write a training loop for this model" | "Fine-tune this classifier in PyTorch" | Debugging a provided training script | "How do you resume training?"
prereq: tensors-autograd, optimisers

--- lesson
:::words
- **Dataset**: an object that returns one example by index (`__getitem__`) and knows its size (`__len__`).
- **DataLoader**: batches, shuffles and loads examples in parallel worker processes.
- **nn.Module**: PyTorch's building block for models; holds parameters and defines `forward`.
- **Step**: one optimiser update. **Epoch**: one pass over the data.
- **Checkpoint**: a saved copy of model and optimiser state to resume or deploy.
- **Collate function**: how individual examples are combined into a batch (padding variable-length sequences).
:::

## The problem in plain words

Every model, from logistic regression to an LLM, trains with the same loop: get a batch, compute predictions, compute the loss, compute gradients, update. Small mistakes in this loop (forgetting to zero gradients, evaluating in training mode, shuffling validation data) are the most common real bugs and the most common interview traps. Knowing the canonical loop cold lets you spend interview time on the interesting parts.

:::eli5
Practising free throws: take a ball (batch), shoot (forward), see how far off you were (loss), figure out how to adjust (backward), adjust your stance (step), clear your head (zero gradients), repeat. Every so often, take a few shots that don't count to see how you're really doing (validation).
:::

## The pieces

```python
import torch
from torch import nn
from torch.utils.data import Dataset, DataLoader

class Tabular(Dataset):
    def __init__(self, X, y):
        self.X = torch.as_tensor(X, dtype=torch.float32)
        self.y = torch.as_tensor(y, dtype=torch.long)
    def __len__(self):
        return len(self.y)
    def __getitem__(self, i):
        return self.X[i], self.y[i]

class MLP(nn.Module):
    def __init__(self, d, h, k, p=0.1):
        super().__init__()
        self.net = nn.Sequential(nn.Linear(d, h), nn.ReLU(), nn.Dropout(p), nn.Linear(h, k))
    def forward(self, x):
        return self.net(x)                       # logits

train_dl = DataLoader(Tabular(Xtr, ytr), batch_size=128, shuffle=True, num_workers=4, pin_memory=True)
val_dl = DataLoader(Tabular(Xva, yva), batch_size=512, shuffle=False)
```

## The loop

```python
device = "cuda" if torch.cuda.is_available() else "cpu"
model = MLP(d, 256, k).to(device)
opt = torch.optim.AdamW(model.parameters(), lr=3e-4, weight_decay=0.01)
sched = torch.optim.lr_scheduler.OneCycleLR(opt, max_lr=3e-3, total_steps=epochs * len(train_dl))
loss_fn = nn.CrossEntropyLoss()
best = float("inf")

for epoch in range(epochs):
    model.train()
    for xb, yb in train_dl:
        xb, yb = xb.to(device), yb.to(device)
        logits = model(xb)                       # 1. forward
        loss = loss_fn(logits, yb)               # 2. loss
        opt.zero_grad(set_to_none=True)          # 3. clear old gradients
        loss.backward()                          # 4. backward
        nn.utils.clip_grad_norm_(model.parameters(), 1.0)
        opt.step()                               # 5. update
        sched.step()

    model.eval()
    total, n, correct = 0.0, 0, 0
    with torch.no_grad():
        for xb, yb in val_dl:
            xb, yb = xb.to(device), yb.to(device)
            logits = model(xb)
            total += loss_fn(logits, yb).item() * len(yb)
            correct += (logits.argmax(1) == yb).sum().item()
            n += len(yb)
    val_loss = total / n
    if val_loss < best:                          # keep the best checkpoint (early stopping)
        best = val_loss
        torch.save({"model": model.state_dict(), "opt": opt.state_dict(),
                    "sched": sched.state_dict(), "epoch": epoch}, "best.pt")
    print(f"epoch {epoch}: val loss {val_loss:.4f}, acc {correct / n:.3f}")
```

Things interviewers look for:

- `model.train()` before training and `model.eval()` + `torch.no_grad()` for validation.
- `zero_grad` every step; `backward` then `step`; scheduler stepping at the right granularity (per step for OneCycle/cosine-with-warmup, per epoch for some others).
- Validation loss averaged by **example count**, not by batch count (the last batch is smaller).
- Moving batches to the device; no shuffling for validation.
- Saving **state dicts** (not whole pickled models), including optimiser and scheduler state, so training can resume exactly.

## Variable-length data

Sequences need padding: a `collate_fn` pads each batch to its longest item and returns a mask (or lengths). Sort or **bucket** by length to reduce padding waste. Losses use `ignore_index` or masks so padding doesn't count.

## Gradient accumulation and clipping

To train with an effective batch of 1,024 when only 128 fits in memory:

```python
accum = 8
for i, (xb, yb) in enumerate(train_dl):
    loss = loss_fn(model(xb.to(device)), yb.to(device)) / accum   # scale so the sum is a mean
    loss.backward()
    if (i + 1) % accum == 0:
        nn.utils.clip_grad_norm_(model.parameters(), 1.0)
        opt.step(); opt.zero_grad(set_to_none=True)
```

Batch-norm statistics still see only the micro-batch (one reason transformers' layer norm fits better).

## Fine-tuning a pretrained model

Load weights, replace the head, and either **freeze** the backbone (`p.requires_grad_(False)`) and train only the head, or fine-tune everything with a **smaller learning rate** for the backbone than the head (parameter groups in the optimiser). Pass only trainable parameters to the optimiser.

## Speed

`num_workers` and `pin_memory` so the GPU never waits for data; mixed precision (`torch.autocast` with bf16); `torch.compile(model)`; larger batches; profiling with `torch.profiler` (pytorch-performance page). Check GPU utilisation: below ~80% usually means a data-loading bottleneck.

## Interview angles

- Write the loop from memory, then say what you'd add: scheduler, clipping, early stopping, checkpointing, logging, mixed precision.
- "Resume training exactly": save and load model, optimiser, scheduler and RNG states and the step count.
- "Validation accuracy fluctuates wildly": small validation set, eval mode not set, or validation shuffled with augmentation.

--- revise
### Structure
? Dataset must implement? :: __len__ and __getitem__.
? DataLoader settings for training vs validation? :: shuffle=True for training, False for validation; num_workers, pin_memory.
? The five lines of a step? :: forward, loss, zero_grad, backward, step.
? Evaluation needs? :: model.eval() and torch.no_grad().
? Averaging validation loss correctly? :: Weight each batch by its size (sum of loss × batch size / total).
? What to checkpoint? :: Model, optimiser and scheduler state dicts, epoch/step (and RNG states).

### Techniques
? Variable-length batches? :: collate_fn pads + mask; bucket by length; ignore_index in the loss.
? Gradient accumulation? :: Divide loss by accum steps, backward each micro-batch, step every accum.
? Fine-tuning learning rates? :: Smaller for the pretrained backbone, larger for the new head (parameter groups).
? Low GPU utilisation usually means? :: Data loading bottleneck.

--- notes
## Pieces
Dataset: __len__, __getitem__. DataLoader: batch, shuffle (train only), num_workers, pin_memory.
nn.Module: params + forward (return logits).
## Step
model.train(); xb,yb → device; logits = model(xb); loss; zero_grad(set_to_none); backward; clip; step; sched.step().
## Eval
model.eval() + no_grad; loss × batch size / N; metrics; keep best checkpoint (early stopping).
Save state_dicts: model, opt, sched, epoch, RNG.
## Sequences
collate_fn pad + mask; bucket by length; ignore_index.
## Accumulation
loss/accum; backward each; step every accum. BN still sees micro-batches.
## Fine-tune
Replace head; freeze (requires_grad_(False)) or param groups with lower backbone LR; optimiser gets trainable params only.
## Speed
Workers, pin_memory, autocast bf16, torch.compile, profiler; GPU util < 80% → data bottleneck.
## Remember
The five lines of a step: forward, loss, zero_grad, backward, step.
Shuffle the training loader only; validation stays in order.
Average validation loss by weighting each batch by its size (last batch is smaller).
Fine-tuning: smaller LR for the pretrained backbone, larger for the new head (param groups).
Low GPU utilisation usually means the data loader is the bottleneck.

--- doubts
Q: Should I call scheduler.step() every batch or every epoch?
A: It depends on the scheduler's design. Warmup/cosine/OneCycle schedules defined in steps are stepped every batch; `StepLR` with epoch-based milestones and `ReduceLROnPlateau` (which needs the validation metric) are stepped per epoch. Mismatches silently give a wrong schedule.

Q: Why save state_dict instead of the whole model?
A: `torch.save(model)` pickles the class by reference to your code's file layout, which breaks when code moves or changes. A state dict is just named tensors; you rebuild the model from code and load the weights, which is robust and portable.

Q: Do I need model.eval() if my model has no dropout or batch norm?
A: Functionally not, but it's a good habit: models change, and some layers (and libraries) check the mode. It costs nothing.

--- exercises
[design] Modify the loop to stop training when validation loss hasn't improved for 5 epochs and restore the best weights.
A: Track `best` and `bad_epochs`. After validation: if `val_loss < best - 1e-4`, update `best`, save the state dict, reset `bad_epochs = 0`; else `bad_epochs += 1`, and if it reaches 5, break. After the loop, `model.load_state_dict(torch.load("best.pt")["model"])`.

[break] A fine-tuning script freezes the backbone with `requires_grad_(False)` but creates the optimiser with `model.parameters()` before freezing, using AdamW with weight decay 0.1. Training accuracy improves but the backbone's weights drift. Why?
A: AdamW's decoupled weight decay is applied to every parameter the optimiser holds, even with zero or None gradients in some implementations, or the optimiser was created before freezing so the frozen tensors are still registered. Create the optimiser after freezing with only `filter(lambda p: p.requires_grad, model.parameters())`.

[estimate] Your loader gives 400 batches/s from 4 workers, and the GPU processes 1,000 batches/s. What's the training throughput and what would you change?
A: About 400 batches/s: data loading is the bottleneck and the GPU idles 60% of the time. Increase `num_workers`, preprocess and cache data (store decoded tensors), move augmentation to the GPU, use faster formats (WebDataset, memory-mapped arrays), or use larger batches.

--- pitfalls
- Validating in training mode or with gradients on
- Averaging validation loss per batch instead of per example
- Shuffling or augmenting the validation set
- Saving whole pickled models instead of state dicts
- Creating the optimiser before freezing or replacing layers

--- quiz
Q: The correct order inside a training step is?
- step, backward, zero_grad, forward
- forward, step, backward
- *forward, loss, zero_grad, backward, step
- backward, forward, step
W: Clear old gradients before computing new ones, then update.

Q: With gradient accumulation over 4 micro-batches, why divide the loss by 4?
- To speed up training
- *So the summed gradients equal the gradient of the mean over the full effective batch
- To reduce memory
- It isn't needed
W: Otherwise the gradient is 4× too large.

Q: What does a collate_fn usually do for text batches?
- Tokenise the whole dataset
- *Pad sequences in the batch to the same length and build a mask
- Shuffle the data
- Compute the loss
W: Batching needs equal shapes.

Q: What should a checkpoint for resuming training contain?
- Only model weights
- *Model, optimiser and scheduler states plus the step or epoch
- The DataLoader
- The training data
W: Optimiser and scheduler state are needed to resume exactly.

--- sources
- article :: Training a classifier (tutorial) :: PyTorch :: https://pytorch.org/tutorials/beginner/blitz/cifar10_tutorial.html
- article :: Saving and loading models :: PyTorch :: https://pytorch.org/tutorials/beginner/saving_loading_models.html
- article :: Datasets and DataLoaders :: PyTorch :: https://pytorch.org/tutorials/beginner/basics/data_tutorial.html
- course :: Practical Deep Learning for Coders :: fast.ai :: https://course.fast.ai/

=== pytorch-performance
blurb: Making training and inference fast and fit in memory: how GPUs work at a high level, compute-bound versus memory-bound operations and arithmetic intensity, mixed precision (fp16, bf16, loss scaling), torch.compile and kernel fusion, profiling, and memory-saving tricks.
signals: "Training is slow: how do you speed it up?" | "Why bf16 and not fp16?" | "The model doesn't fit in GPU memory" | Estimating throughput or utilisation (MFU)
widgets: roofline
prereq: training-loop

--- lesson
:::words
- **GPU / TPU**: chips with thousands of simple cores built for doing the same arithmetic on many numbers at once.
- **FLOPs**: floating-point operations; **FLOP/s**: how many per second.
- **Memory bandwidth**: how many bytes per second the chip can read from its memory (HBM).
- **Arithmetic intensity**: FLOPs done per byte moved. High = compute-bound; low = memory-bound.
- **Mixed precision**: doing most maths in 16-bit formats while keeping critical values in 32-bit.
- **Kernel**: one function launched on the GPU. **Kernel fusion**: merging several operations into one kernel to avoid re-reading memory.
- **MFU** (model FLOPs utilisation): the share of the chip's peak FLOP/s the model actually achieves.
:::

## The problem in plain words

Big models are limited by two physical things: how fast the chip can multiply numbers, and how fast it can move numbers between memory and the cores. Most training-speed problems are moving data, not doing maths: waiting on the data loader, reading the same tensor five times for five small operations, or using 32-bit numbers where 16 would do. L5 ML engineers are expected to reason about this with rough numbers and know the standard fixes.

:::eli5
A brilliant chef (the GPU cores) with a slow waiter (memory bandwidth). If every dish needs a trip to the pantry for each ingredient, the chef mostly waits. Bring everything for several steps in one trip (fusion), use smaller containers (16-bit numbers), and the chef stays busy.
:::

## Compute-bound vs memory-bound

A chip has peak compute $P$ (FLOP/s) and bandwidth $B$ (bytes/s). An operation doing $F$ FLOPs and moving $M$ bytes takes at least $\max(F/P, M/B)$. Its **arithmetic intensity** $I = F/M$ decides which limit applies: below the chip's **ridge point** $P/B$ it's memory-bound; above, compute-bound. That's the **roofline model**:

[[widget:roofline]]

Numbers for an NVIDIA H100 (SXM): about 990 TFLOP/s dense bf16 and 3.35 TB/s HBM, so the ridge point is about 300 FLOPs/byte.

- **Large matrix multiplies** ($n \times n$ by $n \times n$): $2n^3$ FLOPs over $3n^2$ values moved: intensity grows with $n$, so they're compute-bound. Good.
- **Element-wise ops** (ReLU, adding a bias, layer norm, dropout, softmax): about 1 FLOP per element read and written: intensity ~0.25–1. Badly memory-bound.
- **LLM decoding at batch size 1**: each token reads all weights once and does 2 FLOPs per parameter: intensity ~1 (bf16): memory-bound. That's why serving batches many requests (inference pages).

So: keep the tensor cores busy with big matmuls; fuse or eliminate the small element-wise operations between them.

## Mixed precision

| Format | Bits (sign/exponent/mantissa) | Range | Notes |
|---|---|---|---|
| fp32 | 1/8/23 | ~1e±38 | Default, slow on tensor cores |
| fp16 | 1/5/10 | ~6e-5 to 65,504 | Precise but narrow range → overflow/underflow; needs **loss scaling** |
| bf16 | 1/8/7 | Same as fp32 | Less precise, but no overflow; no loss scaling needed; standard on TPUs and modern GPUs |
| fp8 (E4M3/E5M2) | 8 | narrow | Newest GPUs; needs per-tensor scaling; used for large-scale training and inference |

**Automatic mixed precision**: run matmuls and convolutions in bf16/fp16, keep reductions, softmax, norms and the loss in fp32, and keep an fp32 **master copy** of weights for the update (small updates would vanish in 16-bit). With fp16, multiply the loss by a scale factor before backward so small gradients don't underflow, unscale before the step, and lower the scale when overflow is detected (`GradScaler`).

```python
with torch.autocast(device_type="cuda", dtype=torch.bfloat16):
    loss = loss_fn(model(xb), yb)
loss.backward()
```

Benefits: roughly 2× (or more) faster matmuls on tensor cores, half the activation memory.

## Fusion and compilation

PyTorch runs eagerly: each operation is a separate kernel that reads inputs from memory and writes outputs back. `torch.compile(model)` traces the model into a graph and generates fused kernels (via TorchInductor/Triton), cutting memory traffic and Python overhead: often 1.3–2× faster for training. Hand-fused kernels matter most where memory traffic is quadratic: **FlashAttention** computes attention in tiles without writing the $n \times n$ score matrix to memory (efficient-attention page). XLA does the same for JAX/TPU.

## Finding the bottleneck

- **Profile** (`torch.profiler`, Nsight): time in data loading vs forward vs backward vs optimiser; kernels with low utilisation; CPU–GPU synchronisation points.
- **Hidden synchronisations**: `.item()`, `.cpu()`, printing tensors, or `if tensor > 0:` force the CPU to wait for the GPU. Avoid them in the hot loop.
- **MFU**: achieved model FLOP/s ÷ peak. For a transformer, model FLOP/s ≈ $6 \times \text{params} \times \text{tokens/s}$. Good LLM training reaches 40–60% MFU; below 20% means something is wrong.

## Fitting in memory

- Mixed precision (halves activations).
- **Gradient accumulation** (smaller micro-batches).
- **Activation checkpointing** (`torch.utils.checkpoint`): recompute activations in the backward pass; ~30% more compute, much less memory.
- Optimiser choices (8-bit Adam, Adafactor) and **sharding** optimiser state across GPUs (ZeRO/FSDP; distributed-training page).
- CPU or NVMe offloading of optimiser state (slow but works).
- Smaller sequence length or image resolution while developing.

## Interview angles

- "Training is slow." Measure first: data loading (GPU utilisation), then mixed precision, `torch.compile`, bigger batches, fewer syncs; then distributed training.
- "bf16 vs fp16?" bf16 has fp32's exponent range, so no overflow and no loss scaling; fp16 is more precise but needs scaling.
- "Why is batch-1 LLM decoding slow?" Memory-bound: reading all weights per token; batch requests to raise arithmetic intensity.

--- revise
### Bottlenecks
? Arithmetic intensity? :: FLOPs per byte moved.
? Roofline: when is an op memory-bound? :: When its intensity is below the chip's FLOP/s ÷ bandwidth (ridge point).
? H100 ridge point roughly? :: ~990 TFLOP/s ÷ 3.35 TB/s ≈ 300 FLOPs/byte.
? Are element-wise ops compute- or memory-bound? :: Memory-bound (~1 FLOP per element moved).
? Why is batch-1 LLM decoding memory-bound? :: Reads every weight per token for only ~2 FLOPs each.

### Precision
? fp16 vs bf16? :: fp16: 5-bit exponent, narrow range, needs loss scaling. bf16: 8-bit exponent (fp32 range), less precise, no scaling.
? What stays in fp32 under mixed precision? :: Master weights, reductions, softmax, norms, the loss.
? Loss scaling? :: Multiply the loss before backward so small fp16 gradients don't underflow; unscale before the step.

### Speed and memory
? What does torch.compile do? :: Captures a graph and generates fused kernels: less memory traffic and overhead.
? Hidden sync points? :: .item(), .cpu(), printing tensors, Python ifs on tensors.
? MFU? :: Achieved model FLOP/s ÷ peak; ~6·params·tokens/s for transformers; 40–60% is good.
? Activation checkpointing trade-off? :: ~30% more compute for much less activation memory.

--- notes
## Roofline
Time ≥ max(F/P, M/B). Intensity I = F/M. Ridge = P/B.
H100: ~990 TFLOP/s bf16, 3.35 TB/s → ridge ~300 FLOP/byte.
Big matmul: 2n³/3n² → compute-bound. Elementwise/norm/softmax: ~1 → memory-bound.
LLM decode batch 1: ~1 → memory-bound → batch requests.
## Precision
fp32 1/8/23. fp16 1/5/10 (range 6e-5–65504) → loss scaling (GradScaler). bf16 1/8/7: fp32 range, no scaling (TPU/modern GPU). fp8 E4M3/E5M2 + per-tensor scales.
AMP: matmul/conv in 16-bit; reductions, softmax, norms, loss in fp32; fp32 master weights.
~2× speed, ½ activation memory.
## Fusion
Eager = kernel per op. torch.compile (Inductor/Triton) fuses: 1.3–2×. FlashAttention: tiled, no n² matrix. XLA for JAX/TPU.
## Profiling
torch.profiler/Nsight. Avoid syncs (.item, .cpu, print, tensor ifs).
MFU = 6·N·tokens/s ÷ peak; good 40–60%; <20% suspicious.
## Memory
AMP, grad accumulation, activation checkpointing, 8-bit Adam/Adafactor, ZeRO/FSDP sharding, offload, shorter sequences.

--- doubts
Q: If bf16 is less precise than fp16, why is it preferred for training?
A: Training cares more about range than precision: gradients and activations span many orders of magnitude, and fp16 overflows above 65,504 or underflows small gradients to zero. bf16 keeps fp32's range, so training "just works" without loss scaling; the lost precision is mostly noise that SGD tolerates, and fp32 master weights keep the updates accurate.

Q: Does mixed precision change model accuracy?
A: With fp32 master weights and fp32 for sensitive operations, final accuracy is essentially the same as fp32 for nearly all models. That's why it's the default for large-scale training.

Q: Why does an attention layer take so long when its FLOPs are small compared with the MLP?
A: Its softmax, masking and dropout operate on the $n \times n$ score matrix, which is memory-bound and grows quadratically with sequence length. Without fusion it's written to and read from memory several times. FlashAttention fixes exactly this.

--- exercises
[estimate] A 7B-parameter model trains at 3,000 tokens/s per H100. What's its MFU?
A: Model FLOP/s $\approx 6 \times 7\times10^9 \times 3000 = 1.26\times10^{14}$ = 126 TFLOP/s. Peak ~990 TFLOP/s (bf16 dense), so MFU ≈ 13%: poor. Look for data loading stalls, small micro-batches, missing FlashAttention, communication overhead or fp32 paths.

[estimate] Decoding one token of a 7B model in bf16 at batch size 1 on an H100: what's the lower bound on latency, and the throughput if you batch 64 requests?
A: Weights: 14 GB read per token at 3.35 TB/s ≈ 4.2 ms, so ≤ ~240 tokens/s. With 64 requests per step the weight read is shared: still ~4–5 ms per step (plus KV-cache reads), so ~13,000–15,000 tokens/s total. Batching is almost free throughput until compute or KV-cache memory becomes the limit.

[break] After switching to fp16 autocast, training loss becomes NaN after a few hundred steps, but bf16 works. Why, and how do you fix fp16?
A: Overflow: some activation or gradient exceeded 65,504 (often attention logits or a large loss), producing inf then NaN; or tiny gradients underflowed. Use `GradScaler` (dynamic loss scaling, which skips steps with overflow), keep softmax and the loss in fp32, or simply use bf16 if the hardware supports it.

--- pitfalls
- Optimising maths when the data loader is the bottleneck
- fp16 without loss scaling
- Calling .item() or printing tensors every step
- Measuring speed without warmup (first iterations include compilation and allocation)
- Ignoring activation memory when choosing batch size

--- quiz
Q: An operation with arithmetic intensity 5 FLOPs/byte on an H100 is?
- Compute-bound
- *Memory-bound
- Network-bound
- Unaffected by either
W: 5 is far below the ~300 ridge point.

Q: Why does fp16 training need loss scaling but bf16 doesn't?
- bf16 is more precise
- *fp16's narrow exponent range underflows small gradients; bf16 has fp32's range
- fp16 can't do matmuls
- Loss scaling is for inference
W: Scaling lifts gradients into fp16's representable range.

Q: What does torch.compile mainly speed up?
- Data loading
- *Memory-bound sequences of small ops, by fusing kernels and reducing overhead
- Disk reads
- The optimiser's maths only
W: Fusion avoids repeated memory traffic.

Q: Which call causes a CPU–GPU synchronisation?
- torch.matmul
- *loss.item()
- model.train()
- torch.relu
W: Getting a Python number forces the CPU to wait for the GPU.

--- sources
- paper :: Mixed Precision Training :: Micikevicius et al., NVIDIA/Baidu (ICLR 2018) :: https://arxiv.org/abs/1710.03740
- article :: Making Deep Learning Go Brrrr From First Principles :: Horace He :: https://horace.io/brrr_intro.html
- paper :: Roofline: An Insightful Visual Performance Model :: Williams, Waterman, Patterson (2009) :: https://dl.acm.org/doi/10.1145/1498765.1498785
- book :: How to Scale Your Model :: Google DeepMind (Austin et al.) :: https://jax-ml.github.io/scaling-book/
