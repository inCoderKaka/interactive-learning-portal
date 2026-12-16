=== collaborative-filtering
blurb: Recommending from behaviour alone: user–item matrices, neighbourhood methods, matrix factorisation derived (ALS and SGD), implicit feedback with confidence weights, and the content-based and hybrid alternatives.
signals: "Design recommendations for X" (the opening of every recsys round) | "Users who liked this also liked…" | "What is matrix factorisation?" | Sparse interaction data with millions of users and items
widgets: matrix-factorisation
prereq: linear-algebra-ml, word2vec

--- lesson
:::words
- **Recommender system**: software that picks items (videos, products, posts) a user is likely to want.
- **Interaction matrix**: a giant table with a row per user and a column per item, filled with ratings, clicks or watch time; almost all cells are empty.
- **Collaborative filtering (CF)**: recommending using only the pattern of who interacted with what, not what the items are.
- **Content-based filtering**: recommending items similar in content (genre, text, image) to what the user liked.
- **Matrix factorisation (MF)**: approximating the interaction matrix as the product of a user-factor matrix and an item-factor matrix.
- **Latent factor**: a hidden dimension MF discovers on its own (like "how much action" or "how kid-friendly").
- **Implicit feedback**: interactions such as views and purchases, with no explicit "dislike".
:::

## The problem in plain words

YouTube has billions of videos; you'll watch a handful today. Picking those few is the job of a recommender. The oldest and still powerful idea: people who behaved alike in the past will like similar things in the future. If you and I both loved the same five obscure films, my sixth favourite is a good bet for you. Collaborative filtering does this at scale, and its modern descendants (two-tower models, the next page) power most large recommenders.

:::eli5
A video shop clerk who remembers every rental: "people who rented the movies you rented also rented this one". They don't need to know what the movies are about, only who rented what. Matrix factorisation is that clerk compressing everyone's taste into a few sliders, like "loves action" or "likes slow dramas".
:::

## The interaction matrix

Rows are users, columns are items, entries are feedback. It's **extremely sparse**: a million users × a million items is $10^{12}$ cells, and a typical user touches a few hundred items. The task is to fill in the blanks: predict the missing entries and recommend the highest.

## Neighbourhood methods

- **User-based**: find users similar to you (cosine similarity of rows), recommend what they liked.
- **Item-based** (Amazon's "customers who bought this also bought", 2003): compute item–item similarity from co-interactions (cosine of columns), then score an item by its similarity to items you engaged with. Item similarities are more stable than user similarities and can be precomputed, which is why item-based CF scaled first.

Simple, explainable ("because you watched X"), but struggles with sparsity and doesn't generalise beyond direct co-occurrence.

## Matrix factorisation

Represent each user $u$ by a vector $\mathbf{p}_u$ and each item $i$ by $\mathbf{q}_i$, both of $k$ dimensions (say 64), and predict

$$\hat r_{ui} = \mathbf{p}_u^\top\mathbf{q}_i + b_u + b_i + \mu$$

with global mean $\mu$ and user/item biases (some users rate everything high; some items are just popular). Fit only on observed entries $\mathcal{K}$ with L2 regularisation:

$$\min_{P, Q, b} \sum_{(u, i) \in \mathcal{K}} (r_{ui} - \hat r_{ui})^2 + \lambda\left(\|\mathbf{p}_u\|^2 + \|\mathbf{q}_i\|^2 + b_u^2 + b_i^2\right)$$

This is the model that won much of the Netflix Prize (2006–2009). Two ways to train:

- **SGD**: for each observed rating, compute the error $e = r_{ui} - \hat r_{ui}$ and update $\mathbf{p}_u \leftarrow \mathbf{p}_u + \eta(e\,\mathbf{q}_i - \lambda\mathbf{p}_u)$, $\mathbf{q}_i \leftarrow \mathbf{q}_i + \eta(e\,\mathbf{p}_u - \lambda\mathbf{q}_i)$.
- **Alternating least squares (ALS)**: fix $Q$ and the problem becomes an independent ridge regression per user (closed form); then fix $P$ and solve per item; alternate. Each step is embarrassingly parallel, which is why ALS was the workhorse on Spark.

Watch the factors of a small rating matrix train, and see the latent dimensions separate items into groups:

[[widget:matrix-factorisation]]

Why it works: a low-rank approximation (linear algebra page) forces the model to explain all of a user's ratings with only $k$ numbers, so it must discover shared structure (genres, tone, era) rather than memorise.

## Implicit feedback

Most products have clicks, views and purchases, not star ratings. Missing doesn't mean "dislike": the user may never have seen the item. **Weighted MF for implicit feedback** (Hu, Koren, Volinsky, 2008): treat every cell as a preference $p_{ui} \in \{0, 1\}$ (interacted or not) with a **confidence** $c_{ui} = 1 + \alpha \cdot (\text{count})$, and minimise $\sum_{u,i} c_{ui}(p_{ui} - \mathbf{p}_u^\top\mathbf{q}_i)^2 + \text{reg}$ over **all** cells (ALS makes the dense sum tractable). Alternatively sample negatives and train with a pairwise loss: **BPR** (Bayesian personalised ranking) maximises $\log\sigma(\hat r_{ui} - \hat r_{uj})$ for an observed item $i$ and an unobserved item $j$.

## Content-based and hybrid

CF knows nothing about **new items** (no interactions yet) or **new users** (cold start: problems page). **Content-based** models use item features (text, category, creator, image embeddings) and user profiles built from them: they handle new items but recommend only "more of the same". **Hybrids** feed both IDs and content features into one model; the next pages' two-tower and ranking models are hybrids by design (an item tower takes both the item ID embedding and content features).

## Limits of classic MF

- Only user and item IDs: no context (time, device, session), no features.
- Dot-product interactions only.
- Retraining in batch; new items wait for the next run.
- Trained on biased logs (exposure and position bias).

Modern systems generalise MF: the user vector becomes the output of a neural network over the user's history and context (a "user tower"), and the item vector a network over item features: the **two-tower** model.

## Interview angles

- "Design recommendations" usually starts with: candidate generation (CF/two-tower), ranking (rich features), re-ranking (diversity, policy). CF is the classic candidate source.
- "Explain matrix factorisation." Users and items as k-dimensional vectors; rating ≈ dot product + biases; fit on observed entries with regularisation via SGD or ALS.
- "Implicit feedback?" Confidence-weighted MF or sampled negatives with BPR; missing ≠ negative.

--- revise
### Basics
? Collaborative vs content-based filtering? :: Patterns of who-liked-what vs item features similar to past likes.
? Why item-based CF scaled better than user-based? :: Item similarities are more stable and can be precomputed.
? How sparse is an interaction matrix? :: Extremely: users touch a tiny fraction of items.

### Matrix factorisation
? MF prediction? :: $\hat r_{ui} = p_u^\top q_i + b_u + b_i + \mu$.
? MF objective? :: Squared error on observed entries + L2 on factors and biases.
? SGD update for p_u? :: $p_u \leftarrow p_u + \eta(e\,q_i - \lambda p_u)$.
? ALS? :: Fix items, solve each user's ridge regression; fix users, solve items; alternate; parallel.
? Why does low rank help? :: It forces shared structure instead of memorisation.

### Implicit feedback
? Problem with missing entries in implicit data? :: Missing ≠ dislike; often unseen.
? Hu–Koren–Volinsky approach? :: Preference 0/1 with confidence 1 + α·count over all cells.
? BPR loss? :: Maximise log σ(score of observed − score of unobserved item).

### Limits
? Classic MF limitations? :: IDs only, no context or features, cold start, batch retraining, biased logs.

--- notes
## Setup
Users × items matrix, extremely sparse. Fill blanks; recommend top predictions.
CF uses interactions only; content-based uses item features; hybrids combine.
## Neighbourhood
User-based (similar users). Item-based (Amazon 2003): item–item cosine, precomputable, explainable.
## MF
r̂ = pᵤᵀqᵢ + bᵤ + bᵢ + μ. Loss on observed + λ(‖p‖² + ‖q‖² + b²).
SGD: e = r − r̂; p += η(eq − λp); q += η(ep − λq).
ALS: alternate closed-form ridge per user / per item; parallel (Spark).
Low rank → shared latent structure (genres). Netflix Prize.
## Implicit
Missing ≠ negative. WMF: p ∈ {0,1}, c = 1 + α·count, all cells (ALS).
BPR: log σ(r̂ᵤᵢ − r̂ᵤⱼ) with sampled unobserved j.
## Limits → two-tower
No context/features, cold start, batch, biased logs → neural towers generalise MF.
## Remember
Item-based CF scales better: item similarities are stable and can be precomputed.
Low rank forces shared structure instead of memorising each cell.
Missing in implicit data ≠ dislike: usually just unseen.

--- doubts
Q: What do the latent factors actually mean?
A: Whatever helps explain the data. Some line up with interpretable traits (a film factor that correlates with "action vs romance"), many don't. They're also not unique: any rotation of the factor space gives the same predictions. Treat them as coordinates of taste, not labelled attributes.

Q: Why add bias terms when the dot product could learn them?
A: Biases capture the strongest, simplest effects (generous raters, universally popular items) with one number each, letting the factors focus on taste interactions. Without them, factors waste capacity on those effects and training is less stable.

Q: Is matrix factorisation still used?
A: Rarely alone at the largest companies, which use neural two-tower and sequence models. But it's a strong, cheap baseline, still common at smaller scale, and the conceptual ancestor of everything that followed. Interviewers expect you to know it.

--- exercises
[estimate] 50 million users, 5 million items, 128-dimensional factors in float32. How much memory for the factor tables? How many dot products to score every item for one user?
A: $(5\times10^7 + 5\times10^6) \times 128 \times 4 \approx 28$ GB. Scoring every item: 5 million dot products of length 128 (≈ 640M multiply-adds): feasible on a GPU per request but wasteful; use approximate nearest-neighbour search over item vectors instead (next page).

[design] Implement one epoch of SGD for MF with biases given a list of (user, item, rating) triples.
A: Shuffle triples. For each $(u, i, r)$: `pred = mu + bu[u] + bi[i] + P[u] @ Q[i]`; `e = r - pred`; `bu[u] += lr * (e - reg * bu[u])`; `bi[i] += lr * (e - reg * bi[i])`; `pu = P[u].copy()`; `P[u] += lr * (e * Q[i] - reg * P[u])`; `Q[i] += lr * (e * pu - reg * Q[i])`. Track RMSE on a held-out set each epoch; stop when it rises.

[break] A team trains implicit-feedback MF treating every unobserved user–item pair as a confident negative (weight 1, same as observed). Recommendations become almost all popular items. Why?
A: Most unobserved pairs are "never saw it", not "dislike". Weighting them as strongly as real interactions pushes every niche item's score down for nearly everyone (few users saw them), while popular items survive. Use low confidence for missing entries (Hu et al.) or sampled negatives, and consider popularity-aware sampling.

--- pitfalls
- Treating missing interactions as dislikes with full weight
- Forgetting bias terms
- Ignoring cold start for new items and users
- Evaluating with random splits instead of time-based ones
- Scoring all items per request instead of using ANN retrieval

--- quiz
Q: In matrix factorisation, the predicted rating for user u and item i is mainly?
- The item's average rating
- *The dot product of the user's and item's latent vectors (plus biases)
- The number of shared neighbours
- A decision tree's output
W: r̂ = pᵤᵀqᵢ + biases.

Q: Why is ALS easy to parallelise?
- It uses no matrices
- *With one side fixed, each user's (or item's) vector is an independent least-squares problem
- It needs no data
- It runs one example at a time
W: Each row solves on its own.

Q: In implicit feedback, an empty cell usually means?
- The user dislikes the item
- *The user hasn't interacted with it, possibly never saw it
- A data error
- A rating of 3
W: That's why confidence weighting or sampling is needed.

Q: Which method handles brand-new items best?
- Pure collaborative filtering
- *Content-based or hybrid models using item features
- User-based neighbourhoods
- Item-based CF
W: CF needs interactions that new items don't have.

--- sources
- paper :: Matrix Factorization Techniques for Recommender Systems :: Koren, Bell, Volinsky (IEEE Computer 2009) :: https://datajobs.com/data-science-repo/Recommender-Systems-%5BNetflix%5D.pdf
- paper :: Collaborative Filtering for Implicit Feedback Datasets :: Hu, Koren, Volinsky (ICDM 2008) :: https://ieeexplore.ieee.org/document/4781121
- paper :: BPR: Bayesian Personalized Ranking from Implicit Feedback :: Rendle et al. (UAI 2009) :: https://arxiv.org/abs/1205.2618
- course :: Recommendation Systems :: Google for Developers :: https://developers.google.com/machine-learning/recommendation

=== two-tower-retrieval
blurb: The multi-stage recommendation funnel and its first stage: two-tower models with user and item towers, in-batch softmax with sampling-bias correction, training data and negatives, serving with ANN indexes, and multiple candidate sources.
signals: "How do you pick 500 candidates out of a billion items in 50 ms?" | YouTube, Play, Ads and Search retrieval designs | "Why can't the ranking model score everything?" | Embedding-based retrieval
widgets: recsys-funnel
prereq: collaborative-filtering, contrastive-embeddings

--- lesson
:::words
- **Funnel**: the chain of stages that narrows billions of items to the dozen shown: retrieval → (pre-ranking) → ranking → re-ranking.
- **Candidate generation** (retrieval): the first stage, quickly picking a few hundred to a few thousand plausible items.
- **Two-tower model**: one neural network (tower) turns the user and context into a vector; another turns an item into a vector; the score is their dot product.
- **ANN index**: a data structure that finds the nearest vectors among millions without checking them all.
- **Sampling bias**: in-batch negatives over-represent popular items, which must be corrected.
- **Candidate source**: one of several retrievers (two-tower, co-watch graph, subscriptions, trending) whose outputs are merged.
:::

## The problem in plain words

A ranking model with hundreds of features might take a millisecond per item. Scoring all of YouTube's billions of videos for every home-page load would take weeks. So recommenders are built as a **funnel**: a cheap stage picks a few hundred plausible candidates from billions in tens of milliseconds, and the expensive model only ranks those. Retrieval must be fast and must not miss good items: whatever it drops, no ranker can bring back.

:::eli5
Finding a book for a friend in a giant library: first walk to the right few shelves (retrieval), pull out 50 promising books (candidates), read their back covers carefully (ranking), then pick a varied handful so they're not all the same author (re-ranking).
:::

## The funnel

| Stage | Input → output | Model | Budget |
|---|---|---|---|
| **Retrieval** | billions → ~1,000s (from several sources) | two-tower + ANN, graph, rules | ~10–30 ms |
| **Pre-ranking** (optional) | ~1,000s → ~500 | small model, light features | ~10 ms |
| **Ranking** | ~500 → scored list | large multi-task model, rich features | ~50–100 ms |
| **Re-ranking** | scored list → final page | diversity, freshness, policy, business rules | ~10 ms |

Explore how each stage narrows the set and what it costs:

[[widget:recsys-funnel]]

## The two-tower model

- **User (query) tower**: inputs such as user ID embedding, embeddings of recently watched items (averaged or run through a sequence model), search history, demographics, device, time of day → an MLP → vector $\mathbf{u}$ (e.g. 128-d).
- **Item (candidate) tower**: item ID embedding, content features (title text embedding, category, creator, upload age, thumbnail embedding) → an MLP → vector $\mathbf{v}$.
- **Score**: $s(u, i) = \mathbf{u}^\top\mathbf{v}$ (often on normalised vectors with a temperature).

The towers don't interact until the final dot product. That's the point: **item vectors can be computed offline** and put in an ANN index; at request time you compute one user vector and look up its nearest items. It's the bi-encoder idea from contrastive embeddings, applied to users and items. Matrix factorisation is the special case where each tower is just an ID embedding.

## Training

- **Positives**: logged engagements (watches beyond some threshold, purchases, installs). YouTube's 2016 paper framed it as extreme multi-class classification: predict which video is watched next out of millions.
- **Loss**: **in-batch softmax** (InfoNCE) over the batch's items, or a sampled softmax with extra random negatives.
- **Sampling-bias correction** (Yi et al., Google, 2019): popular items appear often in batches, so they're over-used as negatives and get unfairly pushed down. Correct each logit by the log of the item's sampling probability: $s_{ij} - \log p_j$ (logQ correction), with $p_j$ estimated by streaming frequency counts.
- **Hard negatives**: items shown but not clicked; items from the same category. Mixed negatives (in-batch + random from the corpus) cover the long tail.
- **Labels from implicit feedback** carry exposure and position bias (data-labels page).
- **Freshness**: retrain or fine-tune continuously; update item embeddings for new uploads quickly (content features let new items get vectors immediately: a cold-start benefit).

## Serving

1. Offline/nearline: run the item tower on all items; build an ANN index (ScaNN, FAISS, HNSW); refresh as items change.
2. Online: compute the user vector from the latest features (with fresh session data), query the index for the top $K$ (e.g. 500), apply filters (already watched, blocked, region, safety).
3. Merge with other **candidate sources**: subscriptions, co-watch item-to-item graphs, trending/fresh items, location-based, search-like retrieval for exploration. Each source fills a quota; deduplicate.

Evaluate retrieval with **recall@K** of later engagements (ranking-metrics page) and the coverage and freshness of candidates.

## Beyond the plain two-tower

- **Sequence models as user towers**: transformers over the watch history (SASRec, BERT4Rec-style) capture order and recency.
- **Multiple user vectors** (e.g. multi-interest models) for users with several distinct tastes.
- **Generative retrieval**: items represented as short "semantic ID" token sequences decoded by a transformer (Google's TIGER); an active research direction.
- **Graph-based** retrieval (PinSage at Pinterest): graph neural networks over the user–item graph.

## Interview angles

- Always draw the funnel with sizes and latency budgets before discussing models.
- "Why two towers for retrieval?" Item vectors precomputed + ANN = sublinear search; cross features can't be used, which is why ranking comes next.
- "How do new videos get recommended?" Item tower from content features gives a vector at upload; fresh-content candidate source; exploration.
- "Why logQ correction?" In-batch negatives over-sample popular items.

--- revise
### Funnel
? Stages of a recommendation funnel? :: Retrieval → pre-ranking → ranking → re-ranking.
? Why not rank all items with the big model? :: Too slow: billions × ms per item.
? Retrieval's job and metric? :: Don't miss good items; recall@K.

### Two-tower
? Two-tower score? :: Dot product of the user-tower and item-tower vectors.
? Why can't towers share features until the end? :: Item vectors must be precomputable for ANN search.
? How is MF related? :: MF is a two-tower model with ID-only towers.
? Typical user-tower inputs? :: User ID, recent item embeddings (averaged or sequential), search history, demographics, context.

### Training and serving
? Loss for two-tower training? :: In-batch (sampled) softmax / InfoNCE.
? logQ correction? :: Subtract log sampling probability of each item from its logit to undo popularity bias in negatives.
? How do new items get vectors? :: Item tower from content features at upload time.
? Serving steps? :: Precompute item vectors into an ANN index; compute user vector online; top-K; filter; merge with other sources.

--- notes
## Funnel
Retrieval (billions → 1000s, 10–30 ms) → pre-rank (→ 500) → rank (big multi-task, 50–100 ms) → re-rank (diversity, policy).
Retrieval misses are unrecoverable → recall@K.
## Two-tower
User tower: ID emb, recent items (avg/sequence), searches, demographics, context → MLP → u.
Item tower: ID emb, text/image/category/creator/age → MLP → v. Score uᵀv (normalised, τ).
Precompute v → ANN (ScaNN, FAISS, HNSW). MF = ID-only towers.
## Training
Positives: engagements (watch > threshold). YouTube 2016: next-watch extreme classification.
In-batch softmax; logQ correction s − log p_j (streaming frequency estimates).
Negatives: in-batch + random corpus + hard (shown-not-clicked). Biased logs. Continuous refresh.
## Serving
Item tower offline → index. User vector online → top-K → filters → merge sources (subscriptions, co-watch graph, trending, fresh, location) with quotas → dedupe.
## Beyond
Sequence user towers (SASRec), multi-interest vectors, generative retrieval (semantic IDs, TIGER), PinSage GNN.
## Remember
Towers can't share features until the score: item vectors must be precomputed for ANN search.
New items get vectors from the item tower's content features at upload time (cold start).
logQ correction: subtract log sampling probability from each logit to undo popularity bias in in-batch negatives.

--- doubts
Q: Why not put user–item cross features (like "has the user watched this creator?") into retrieval?
A: Any feature that depends on both the user and the item has to be computed per pair, which destroys the precompute-and-ANN trick. Retrieval keeps the towers separate and accepts lower precision; the ranking stage, which scores only ~500 pairs, uses rich cross features.

Q: How many candidates should retrieval return?
A: Enough that the good items are almost always included (high recall), few enough that ranking fits its latency budget. Typical numbers are a few hundred to a few thousand across all sources. Measure recall@K versus K and the ranking cost per candidate to pick.

Q: Is the two-tower model the same as a bi-encoder for search?
A: Yes, architecturally: two encoders, a dot product, contrastive training, ANN serving. In search the query is text; in recommendations the "query" is the user and their context.

--- exercises
[estimate] 2 billion items with 64-dimensional float16 embeddings. Index memory before compression, and with product quantisation to 16 bytes per vector?
A: $2\times10^9 \times 64 \times 2$ bytes $= 256$ GB. With PQ at 16 bytes: 32 GB plus index overhead: fits on a few machines; shard by item hash and query all shards in parallel.

[design] Design the candidate-generation stage for the Google Play app recommendations home page.
A: Sources: (1) two-tower model: user tower over installed apps (embeddings averaged with recency weights), recent searches, country, device, Android version; item tower over app ID, category, description embedding, developer, size, rating; trained on installs (with uninstalls within a day as negatives) with in-batch softmax + logQ; served from a ScaNN index filtered by device compatibility and country. (2) Item-to-item co-install graph from recently installed apps. (3) Trending and new apps by category for exploration. (4) Developer follow-ups (other apps by developers the user likes). Quotas per source, dedupe, ~1,000 candidates to ranking within 30 ms. Evaluate recall@1000 of next-day installs.

[break] After adding in-batch negatives, the two-tower model stops recommending popular apps almost entirely, though they're what most users install. Why?
A: Popular apps appear in many batches, so they're used as negatives far more often than their true "irrelevance" warrants and their scores are pushed down. Apply logQ correction (subtract the log of each item's sampling probability from its logit during training), or mix in uniformly sampled negatives.

--- pitfalls
- Skipping the funnel and proposing one heavy model over all items
- Putting user–item cross features into retrieval towers
- In-batch negatives without sampling-bias correction
- Evaluating retrieval with precision or NDCG instead of recall@K
- Only one candidate source (no freshness or exploration)

--- quiz
Q: Why can item embeddings be precomputed in a two-tower model?
- Items never change
- *The item tower doesn't depend on the user, so its output is fixed per item
- They are random
- The ranking model computes them
W: Independence of the towers enables offline computation and ANN search.

Q: What does logQ correction fix?
- Overfitting
- *Popular items being over-sampled as in-batch negatives
- Slow training
- Cold start
W: Subtract log sampling probability from each logit.

Q: Retrieval drops a great item. Can the ranker recover it?
- Yes, always
- *No: the ranker only sees retrieved candidates
- Only with re-ranking
- Only for new items
W: That's why retrieval is judged by recall.

Q: Which is a typical candidate source besides the two-tower model?
- The re-ranker
- *An item-to-item co-engagement graph
- The loss function
- The A/B test
W: Several retrievers are merged with quotas.

--- sources
- paper :: Deep Neural Networks for YouTube Recommendations :: Covington, Adams, Sargin, Google (RecSys 2016) :: https://research.google/pubs/deep-neural-networks-for-youtube-recommendations/
- paper :: Sampling-Bias-Corrected Neural Modeling for Large Corpus Item Recommendations :: Yi et al., Google (RecSys 2019) :: https://research.google/pubs/sampling-bias-corrected-neural-modeling-for-large-corpus-item-recommendations/
- paper :: Recommender Systems with Generative Retrieval (TIGER) :: Rajput et al., Google (NeurIPS 2023) :: https://arxiv.org/abs/2305.05065
- article :: Announcing ScaNN: Efficient Vector Similarity Search :: Google Research blog :: https://research.google/blog/announcing-scann-efficient-vector-similarity-search/

=== ranking-models
blurb: The ranking stage: pointwise, pairwise and listwise learning to rank, CTR prediction models from logistic regression to Wide & Deep, DCN and DLRM, sequence features, multi-task heads (MMoE) and combining their predictions into one score, plus calibration and serving.
signals: "Design the ranking model for the home feed / ads / search" | "How do you combine clicks, likes and watch time?" | "What is MMoE?" | Feature-interaction models in CTR prediction
widgets: multitask-score
prereq: two-tower-retrieval, ranking-metrics, loss-functions

--- lesson
:::words
- **Learning to rank (LTR)**: training models whose goal is a good order of items.
- **CTR**: click-through rate; **pCTR**: the model's predicted probability of a click.
- **Feature interaction**: an effect that depends on two features together (young users × gaming videos).
- **Multi-task learning**: one model predicting several outcomes (click, watch time, like, share) at once.
- **MMoE**: multi-gate mixture of experts, a multi-task design where each task mixes shared "expert" networks with its own gate.
- **Value model**: the formula combining task predictions into one ranking score.
:::

## The problem in plain words

Retrieval hands over a few hundred candidates. Ranking decides the order users see, using everything known about the user, the item, their history together, and the moment. It's where most of the modelling effort goes and where most ML design interviews spend their deep-dive time: what does the model predict, from which features, with what architecture, and how do several predictions become one order?

:::eli5
A personal shopper with 500 items in the trolley: for each, they estimate "will she like it, will she keep it, will she tell her friends?", combine those into one score with weights that reflect what the store cares about, and line the items up best-first.
:::

## Pointwise, pairwise, listwise

- **Pointwise**: predict a label per item (P(click), expected watch time) and sort by it. Simple, calibrated, combinable; the dominant approach for feeds and ads.
- **Pairwise**: learn that $i$ should beat $j$ (RankNet, BPR, LambdaRank). Directly optimises order; loses calibration.
- **Listwise**: optimise a loss over the whole list (ListNet softmax, LambdaMART weighting by NDCG change). Classic in web search with human relevance grades.

Production feed rankers are mostly pointwise multi-task models; search rankers often add pairwise/listwise components.

## CTR models: a short history

1. **Logistic regression** on hashed sparse features and hand-made crosses, trained online (Google's FTRL, 2013). Calibrated, fast, but crosses are manual.
2. **GBDT + LR** (Facebook, 2014): boosted trees produce leaf indices as features for a logistic regression.
3. **Factorisation machines**: every pair of features interacts through the dot product of their embeddings: $\hat y = w_0 + \sum w_i x_i + \sum_{i<j}\langle\mathbf{v}_i, \mathbf{v}_j\rangle x_i x_j$: automatic pairwise crosses.
4. **Wide & Deep** (Google Play, 2016): a wide linear part memorises specific crosses; a deep MLP over embeddings generalises; trained jointly.
5. **DeepFM, DCN / DCN-v2** (Google): explicit cross layers $\mathbf{x}_{l+1} = \mathbf{x}_0 \odot (W\mathbf{x}_l + \mathbf{b}) + \mathbf{x}_l$ learn bounded-degree feature interactions efficiently, alongside an MLP.
6. **DLRM** (Meta, 2019): embedding tables for sparse features, an MLP for dense ones, pairwise dot-product interactions, a top MLP. Embedding tables reach terabytes and are sharded (model parallelism) while MLPs are replicated.
7. **Sequence/attention features**: Deep Interest Network (Alibaba) attends over the user's behaviour history with the candidate as the query ("which past items are relevant to *this* candidate?"); transformers over long histories.

## Features for ranking

Everything from the feature-engineering page, and now **cross features** are allowed: user–item affinity (similarity of user and item tower vectors), past engagement with this creator, time since the user last saw this topic, candidate's retrieval source and score, position (for bias correction, below), plus real-time features (session clicks). Ranking models typically use hundreds to thousands of features.

## Multi-task learning and the value model

Users can click, watch long, like, share, comment, subscribe, hide, or report. One shared model predicts all of them (shared bottom layers, task-specific heads), which is cheaper than separate models and lets sparse tasks (shares) learn from dense ones (clicks). When tasks conflict, a single shared bottom suffers **negative transfer**; **MMoE** (Google, 2018) gives each task a softmax gate over several expert networks so tasks can share selectively; YouTube's 2019 ranker used MMoE plus a shallow tower to model position bias.

The final score is a **value model** combining predictions, e.g.

$$\text{score} = \text{pCTR}\cdot\mathbb{E}[\text{watch time}] + w_1\,\text{pLike} + w_2\,\text{pShare} - w_3\,\text{pHide}$$

The weights encode product priorities and are tuned with online experiments, not offline loss. Play with the weights below and see how the order of candidates changes:

[[widget:multitask-score]]

## Position bias in training

Items shown higher get clicked more regardless of quality. If position isn't modelled, the ranker learns to favour whatever was previously ranked high. Common fix: include position as a feature (or a separate shallow "position tower" whose output is added to the logit) during training, and set it to a fixed value (e.g. position 1) at serving. Randomised position experiments measure the bias directly.

## Calibration and serving

- **Calibration** matters when predictions are combined (value model) or priced (ads: $\text{bid} \times \text{pCTR}$). Correct for negative downsampling, monitor calibration by segment, recalibrate with isotonic/Platt layers.
- **Freshness**: models retrained daily or updated continuously from streaming data (online learning); embeddings for new items warm up quickly.
- **Latency**: ~500 candidates × a large model must fit in ~50–100 ms: batch candidates into one GPU/TPU call, cache user-side computations once per request, distil a big model into a smaller serving model, use a cheap pre-ranker.

## Interview angles

- State the labels (multi-task), the features (grouped by source, with crosses), the architecture (embeddings + DCN/MLP + MMoE heads), the value model, position-bias handling, and calibration.
- "How do you combine objectives?" Multi-task predictions combined by a value model whose weights are tuned through A/B tests on long-term metrics.
- "Pairwise vs pointwise?" Pointwise for calibrated, combinable scores (feeds, ads); pairwise/listwise for pure ordering with graded relevance (search).

--- revise
### LTR
? Pointwise vs pairwise vs listwise? :: Per-item labels; ordered pairs; whole-list loss.
? Why do feeds and ads prefer pointwise? :: Calibrated, combinable probabilities (value models, auctions).

### CTR models
? Factorisation machine interaction term? :: Σ⟨vᵢ, vⱼ⟩xᵢxⱼ: pairwise crosses via embedding dot products.
? Wide & Deep? :: Wide linear part memorises crosses; deep MLP over embeddings generalises; joint training.
? DCN cross layer? :: x_{l+1} = x₀ ⊙ (W x_l + b) + x_l: explicit bounded-degree crosses.
? DLRM? :: Sparse embeddings + dense MLP + pairwise dot interactions + top MLP; sharded tables.
? Deep Interest Network? :: Attention over the user's history with the candidate as query.

### Multi-task
? Why multi-task? :: One model for many engagement signals; sparse tasks borrow from dense ones.
? Negative transfer and the fix? :: Conflicting tasks hurt a shared bottom; MMoE gates let tasks share selectively.
? Value model? :: A weighted combination of task predictions into one ranking score, tuned online.

### Practice
? Position bias fix? :: Position as a feature or shallow tower in training; fixed at serving.
? Why calibration matters in ranking? :: Combining predictions and pricing ads (bid × pCTR).
? Meeting latency with 500 candidates? :: Batch scoring, cache user-side work, distillation, pre-ranker.

--- notes
## LTR
Pointwise (P(click), watch time; calibrated) · pairwise (RankNet, BPR, LambdaRank) · listwise (ListNet, LambdaMART).
Feeds/ads: pointwise multi-task. Search: + pairwise/listwise.
## CTR lineage
LR + hashed crosses (FTRL online) → GBDT + LR (FB 2014) → FM (Σ⟨vᵢ,vⱼ⟩xᵢxⱼ) → Wide & Deep (Play 2016)
→ DeepFM, DCN/DCN-v2 (x_{l+1} = x₀ ⊙ (Wx_l + b) + x_l) → DLRM (sharded embeddings) → DIN / transformer histories.
## Features
Hundreds–thousands; cross features allowed (user–item affinity, creator history, recency), retrieval source/score, position, real-time session.
## Multi-task
Shared bottom + heads. Negative transfer → MMoE (gated experts per task). YouTube 2019: MMoE + position shallow tower.
Value model: pCTR·E[watch] + w₁pLike + w₂pShare − w₃pHide; weights by A/B on long-term metrics.
## Position bias
Position feature/tower in training, fixed at serving; randomised experiments.
## Serve
Calibrate (downsampling correction, isotonic). Daily/continuous training. Batch 500 candidates, cache user side, distil, pre-rank. 50–100 ms.

--- doubts
Q: Why not just predict one thing, like watch time?
A: A single objective is easy to game and misses parts of user value: watch time rewards long videos and autoplay; clicks reward clickbait; likes are sparse. Several predictions combined in a value model give finer control, and the weights can be changed without retraining.

Q: How are the value-model weights chosen?
A: Initially by product judgement and offline analysis, then by online experiments that measure long-term metrics (retention, satisfaction surveys). Some teams learn them with constrained optimisation or reinforcement learning, but A/B-tuned weights are most common.

Q: What is negative transfer in multi-task learning?
A: When training on one task makes another worse because they pull shared parameters in conflicting directions (e.g. clicks vs satisfaction). Separate towers, MMoE gating, task-loss weighting and gradient-balancing methods reduce it.

--- exercises
[design] Design the ranking model for a news feed: labels, features, architecture, value model.
A: Labels: click, dwell > 30 s, like, comment, share, hide/report (multi-task). Features: user (embeddings, topic affinities, activity level), item (text/image embeddings, author, age, current engagement velocity), user × item (author affinity, topic match, two-tower similarity, already-seen), context (time, device, position), session (recent topics). Architecture: embeddings + DCN-v2 + MLP shared bottom, MMoE with 6 experts, one head per task, plus a position tower in training. Value model: pClick·pDwell + 3·pComment + 5·pShare − 20·pHide, tuned with A/B tests on 7-day retention. Calibrate, correct downsampling, evaluate offline with NDCG and per-task AUC/log-loss.

[estimate] 500 candidates, a ranking model of 50 MFLOPs per candidate (excluding embedding lookups). At 30% utilisation of a 100 TFLOP/s accelerator, what's the compute time per request? What dominates in practice?
A: $500 \times 5\times10^7 = 2.5\times10^{10}$ FLOPs ÷ $3\times10^{13}$ ≈ 0.8 ms. Compute is small; feature fetching (dozens of lookups per candidate from feature stores), embedding-table lookups across shards and network round trips usually dominate the 50–100 ms budget.

[break] A team adds "position in the previous feed load" as a ranking feature and sees offline AUC jump, but online engagement falls. Why?
A: Position is a strong predictor of clicks because of position bias, not quality, so the model leans on it. At serving, the feature reflects the old ranking, making the model reproduce previous orders (a feedback loop), and it doesn't reflect what users would like in a new order. Use position only to explain bias during training (fixed at serving), not as a quality signal.

--- pitfalls
- Single-objective ranking on clicks
- Using position as a quality feature at serving
- Uncalibrated scores fed into a value model or auction
- Value-model weights set once and never validated online
- Ignoring feature-fetch latency in the serving budget

--- quiz
Q: What does a DCN cross layer add over a plain MLP?
- Dropout
- *Explicit, efficient feature interactions of bounded degree
- A larger embedding table
- Position bias
W: Each cross layer multiplies by the original input x₀.

Q: MMoE is used to?
- Speed up retrieval
- *Let multiple tasks share expert networks selectively through per-task gates
- Remove position bias
- Compress embeddings
W: Gates reduce negative transfer between conflicting tasks.

Q: Why must ads ranking predictions be calibrated?
- To improve AUC
- *Ranking and pricing use bid × pCTR, so probabilities must be real
- To reduce latency
- To remove duplicates
W: Mis-calibration distorts auctions.

Q: How is position bias usually handled?
- Ignored
- *Position as a training feature or shallow tower, set to a fixed value at serving
- Removing top positions from training data
- Randomising all feeds
W: The model learns the bias separately from item quality.

--- sources
- paper :: Wide & Deep Learning for Recommender Systems :: Cheng et al., Google (2016) :: https://arxiv.org/abs/1606.07792
- paper :: DCN V2: Improved Deep & Cross Network :: Wang et al., Google (WWW 2021) :: https://arxiv.org/abs/2008.13535
- paper :: Modeling Task Relationships in Multi-task Learning with Multi-gate Mixture-of-Experts :: Ma et al., Google (KDD 2018) :: https://research.google/pubs/modeling-task-relationships-in-multi-task-learning-with-multi-gate-mixture-of-experts/
- paper :: Recommending What Video to Watch Next: A Multitask Ranking System :: Zhao et al., Google (RecSys 2019) :: https://research.google/pubs/recommending-what-video-to-watch-next-a-multitask-ranking-system/
- paper :: Deep Learning Recommendation Model for Personalization and Recommendation Systems (DLRM) :: Naumov et al., Meta (2019) :: https://arxiv.org/abs/1906.00091

=== recsys-problems
blurb: The problems that make recommenders hard in production: cold start for users and items, exploration with bandits, position and popularity bias, feedback loops and filter bubbles, diversity and re-ranking, freshness, and long-term objectives.
signals: "How do you recommend to a brand-new user?" | "How does a new creator's video get any views?" | "The feed has become repetitive" | "How do you optimise for long-term satisfaction, not just clicks?"
widgets: explore-exploit
prereq: ranking-models, ab-testing-ml

--- lesson
:::words
- **Cold start**: recommending for a user or item with little or no history.
- **Exploration**: deliberately showing some items whose value is uncertain, to learn about them.
- **Exploitation**: showing what currently looks best.
- **Popularity bias**: popular items get recommended more, which makes them more popular.
- **Filter bubble**: a user only ever seeing a narrow slice of content because the system keeps reinforcing it.
- **Diversity**: how different the items in one list are from each other.
- **Re-ranking**: a final pass adjusting the ranked list for diversity, freshness and policies.
:::

## The problem in plain words

A recommender that only exploits what it already knows gets worse over time: new items never get a chance, users see the same kinds of things, popular items crowd out everything else, and the training data narrows to the system's own past choices. Interviewers probe these problems because handling them separates a textbook design from a production one.

:::eli5
A restaurant that only serves yesterday's best-seller never learns whether a new dish would be a hit, and regulars get bored. Good restaurants keep the favourites but also put a few new specials on the menu each night, and watch which ones people order again.
:::

## Cold start

**New users** (no history):
- Onboarding: ask for a few interests, or infer from the signup context (country, language, device, the link they arrived from).
- Popular and trending items in their region and language as a baseline; quickly personalise from the first few interactions (session-based models adapt within minutes).
- Models whose user tower uses features that exist from the start, not just a user ID.

**New items** (no interactions):
- Content-based item tower: text, image, audio and creator features give a vector at upload.
- A **fresh-content candidate source** with a quota, and exploration traffic to collect early signals.
- Use the creator's history as a prior; reuse embeddings of similar items.
- Update quickly: near-real-time training or feature updates as the first interactions arrive.

## Exploration and bandits

Pure exploitation never learns about uncertain items. Options:

- **ε-greedy**: randomly replace a small share of slots with exploratory items.
- **Upper confidence bound (UCB)**: score $= \hat\mu + c\sqrt{\ln t / n}$: items with few impressions get an optimism bonus.
- **Thompson sampling**: sample each item's click rate from its posterior (Beta($\alpha$ + clicks, $\beta$ + non-clicks)) and rank by the samples; uncertain items sometimes sample high.
- **Contextual bandits** (LinUCB, neural bandits): uncertainty per user context.
- Budgeted exploration slots (e.g. 5% of impressions) with measured cost.

Try ε-greedy and Thompson sampling against each other on hidden click rates, and see how much each "regrets":

[[widget:explore-exploit]]

Exploration data is also valuable for **unbiased evaluation**: randomised slots with logged propensities let you evaluate new policies offline (inverse propensity scoring).

## Biases and feedback loops

- **Position bias**: handled in training (ranking-models page).
- **Popularity bias**: popular items dominate training data and in-batch negatives; correct with logQ, cap per-item exposure, boost long-tail items in re-ranking.
- **Feedback loops**: the model trains on data its own recommendations created; errors and narrowness compound. Exploration, holdout traffic served by simpler policies, and propensity-weighted training break the loop.
- **Filter bubbles / echo chambers**: personalisation narrows exposure over time. Diversity constraints and explicit "explore new topics" surfaces help; it's also a policy and responsibility question for news and social platforms.

## Diversity and re-ranking

After scoring, a re-ranker builds the final page:

- **Maximal marginal relevance (MMR)**: greedily pick the next item maximising $\lambda\cdot\text{score} - (1-\lambda)\cdot\max_{j \in \text{picked}}\text{sim}(i, j)$.
- **Determinantal point processes (DPP)**: choose a set balancing quality and dissimilarity (YouTube published a DPP re-ranker).
- **Rules**: at most $k$ items per creator or topic per page; interleave formats (shorts, long videos); freshness quotas; remove already-watched or blocked items; policy and safety filters (borderline content demotion).
- **Business constraints**: ads load, promoted content, creator fairness.

## Long-term objectives

Optimising immediate clicks can hurt retention ("clickbait spiral"). Approaches:

- Multi-task labels that capture satisfaction (survey responses, long dwell, return visits) in the value model.
- Measuring long-term effects with **holdback** groups and long experiments.
- **Reinforcement learning** for slate recommendations that optimise cumulative reward (YouTube's REINFORCE recommender with off-policy correction, Chen et al. 2019).
- Proxy metrics validated against long-term outcomes.

## Interview angles

- Always cover: cold start (user and item), exploration, position/popularity bias, diversity re-ranking, freshness, long-term metrics.
- "New creator's video?" Content-based vector at upload, fresh-content source with quota, exploration slots with Thompson sampling, fast feature updates.
- "Feed is repetitive." Diversity re-ranking (MMR/DPP, per-creator caps), exploration, check the value model isn't over-weighting easy engagement.

--- revise
### Cold start
? New-user strategies? :: Onboarding interests, context (country, device, referrer), regional popular items, fast session-based personalisation.
? New-item strategies? :: Content-based vectors at upload, fresh-content source with quota, exploration, creator priors, fast updates.

### Exploration
? UCB score? :: Estimated reward + c√(ln t / n): optimism for rarely shown items.
? Thompson sampling for CTR? :: Sample from Beta(α + clicks, β + non-clicks) per item; rank by samples.
? Why log propensities in exploration traffic? :: To evaluate other policies offline with inverse propensity scoring.

### Biases
? Popularity bias fixes? :: logQ correction, exposure caps, long-tail boosts.
? How do feedback loops arise? :: The model trains on data created by its own recommendations.
? Breaking feedback loops? :: Exploration, holdout policies, propensity-weighted training.

### Re-ranking and long term
? MMR? :: Pick next item maximising λ·score − (1−λ)·max similarity to already picked items.
? DPP re-ranking? :: Choose a set balancing quality and diversity.
? Optimising long-term value? :: Satisfaction labels, holdbacks, long experiments, RL (REINFORCE with off-policy correction).

--- notes
## Cold start
User: onboarding, context features, regional popular, session models adapt fast.
Item: content tower at upload, fresh source quota, exploration, creator prior, near-real-time updates.
## Explore
ε-greedy slots · UCB μ̂ + c√(ln t/n) · Thompson Beta(α+clicks, β+non-clicks) · contextual (LinUCB, neural).
Exploration budget (~5%); propensity logging → offline IPS evaluation.
## Bias / loops
Position (ranking page). Popularity: logQ, exposure caps, long-tail boost.
Feedback loops: exploration, holdouts, IPS training. Filter bubbles: diversity, explore surfaces, policy.
## Re-rank
MMR: λ·score − (1−λ)·max sim. DPP (YouTube). Caps per creator/topic, format interleave, freshness quota, seen/blocked filters, safety demotion, ads load, fairness.
## Long term
Satisfaction labels in value model, holdbacks, long A/Bs, RL (REINFORCE + off-policy correction), validated proxies.

--- doubts
Q: Doesn't exploration hurt users by showing worse recommendations?
A: Slightly, in the short term, on a small share of slots. Without it, the system can't learn about new items or changing tastes, and quality decays. Good designs cap the budget, explore intelligently (uncertainty-driven, not uniformly random), and measure the cost and benefit.

Q: Is diversity always good?
A: No: too much diversity shows irrelevant items. The goal is relevant variety: avoiding near-duplicates and monotony while staying on-target. Tune the diversity weight with online experiments on satisfaction and retention.

Q: Why is reinforcement learning not used everywhere in recommendations?
A: It's hard to train and evaluate safely: rewards are delayed and noisy, offline evaluation of new policies is biased, and exploration has real user costs. Most systems use supervised multi-task models with bandit-style exploration and only some apply full RL to parts of the pipeline.

--- exercises
[design] A short-video app gets 2 million new uploads a day. Design how new videos get their first impressions fairly and safely.
A: At upload: safety classifiers (block or limit), content embeddings (video, audio, text), creator features → item-tower vector immediately. Fresh-content candidate source: a pool of new videos per topic, served to users whose interests match, with a fixed exploration budget (say 5% of impressions). Thompson sampling on early engagement (completion rate, likes, skips) to allocate more impressions to promising videos; graduate winners into the main retrieval index within hours; cap impressions for low performers. Monitor creator-side fairness (share of new creators reaching 1,000 views) and user satisfaction in exploration slots.

[estimate] A Thompson-sampling bandit: item A has 30 clicks in 1,000 impressions, item B has 2 clicks in 40. Roughly what are their posterior means and uncertainties (Beta(1,1) prior)?
A: A: Beta(31, 971): mean ≈ 3.1%, std ≈ $\sqrt{0.031 \times 0.969/1002} \approx 0.55\%$. B: Beta(3, 39): mean ≈ 7.1%, std ≈ $\sqrt{0.071 \times 0.929/42} \approx 4\%$. B's estimate is higher but very uncertain, so Thompson sampling will still show it often until more data accumulates.

[break] After launching per-creator caps (max 2 videos per creator per page), heavy fans of one creator complain. What went wrong and how would you adjust?
A: A global cap ignores strong, explicit preferences. Make diversity personalised: relax caps for users with high affinity to a creator (subscriptions, repeated long watches), cap only near-duplicate content, and A/B test with satisfaction metrics per user segment.

--- pitfalls
- No plan for new users and new items
- Exploration without a budget or without measuring its cost
- Ignoring feedback loops when retraining on the model's own logs
- Diversity rules that ignore strong personal preferences
- Optimising short-term clicks while retention falls

--- quiz
Q: Which helps a brand-new item get recommended?
- Pure collaborative filtering
- *A content-based item vector plus a fresh-content candidate source
- Larger batch size
- Position bias
W: Content features exist before any interactions.

Q: Thompson sampling ranks items by?
- Their mean CTR
- *A random sample from each item's posterior over CTR
- Their age
- Their number of impressions
W: Uncertain items occasionally sample high, giving exploration.

Q: What does MMR balance?
- Latency and cost
- *Relevance score and similarity to items already selected
- Clicks and impressions
- Training and serving
W: It penalises picking items similar to ones already in the list.

Q: A recommender trained only on its own past recommendations risks?
- Underfitting
- *A feedback loop that narrows and amplifies its existing choices
- Faster training
- Better calibration
W: Exploration and propensity weighting break the loop.

--- sources
- paper :: Top-K Off-Policy Correction for a REINFORCE Recommender System :: Chen et al., Google (WSDM 2019) :: https://arxiv.org/abs/1812.02353
- paper :: Practical Diversified Recommendations on YouTube with Determinantal Point Processes :: Wilhelm et al., Google (CIKM 2018) :: https://research.google/pubs/practical-diversified-recommendations-on-youtube-with-determinantal-point-processes/
- paper :: A Contextual-Bandit Approach to Personalized News Article Recommendation (LinUCB) :: Li et al., Yahoo (WWW 2010) :: https://arxiv.org/abs/1003.0146
- book :: Recommender Systems: The Textbook :: Charu Aggarwal :: https://link.springer.com/book/10.1007/978-3-319-29659-3
