/**
 * Where each chapter-level "Watch and go deeper" reference really belongs. The chapter refs in refs.ts were written
 * when every chapter was one page; once chapters were split into subtopic pages, a link about one technique (say
 * "Subarray Sum Equals K") sat on the folder page instead of the page that teaches it. Listed titles move to that
 * page; everything not listed (introductions, books, playlists, general papers) stays on the chapter.
 * Keys are chapter ids; values map an exact ref title to the page id it moves to.
 */
export const REF_HOMES: Record<string, Record<string, string>> = {
  complexity: { "Asymptotic notations: Big-O, Omega, Theta": "big-o", "Master theorem for dividing functions": "recurrences" },
  "arrays-hashing": { "Subarray Sum Equals K with prefix sums": "prefix-hash", "Maximum Subarray: Kadane's algorithm": "kadane", "Hashing technique": "hash-tables", "Prefix sums": "prefix-sums" },
  "two-pointers": { "Two Sum II: the converging-pointers argument": "opposite-pointers", "3Sum": "opposite-pointers" },
  "sliding-window": { "A sliding window template (Subarray Product Less Than K)": "count-windows", "Minimum Window Substring in 5 improvements": "variable-window" },
  stack: { "Monotonic stack: what, why and a template": "monotonic-stack", "Daily Temperatures with a monotonic stack": "monotonic-stack", "Monotonic stack explained": "monotonic-stack" },
  "mono-deque": { "Sliding window maximum with a monotonic queue": "monotonic-deque", "Monotonic queue: template and dry runs": "monotonic-deque", "Minimum stack / minimum queue": "queues-deques" },
  "binary-search": { "Koko Eating Bananas: binary search on the answer": "bs-answer", "Binary search: iterative method and analysis": "bs-boundaries", "Binary search on the answer": "bs-answer" },
  "linked-list": { "Floyd's cycle detection (Find the Duplicate Number)": "fast-slow" },
  trees: { "Tree traversals": "tree-traversals" },
  bst: { "Binary search tree removal": "bst-ops", "AVL tree: insertion and rotations": "balanced-bst" },
  tries: { "Implement Trie (prefix tree)": "trie-basics", "Aho-Corasick (trie with failure links)": "trie-search" },
  heap: { "Indexed priority queue": "indexed-pq" },
  backtracking: { Subsets: "subsets-combinations", "Permutations: a backtracking template, two ways": "permutations" },
  "graph-traversal": { "BFS shortest path on a grid": "grid-graphs" },
  "topo-sort": { "Topological sort: Kahn's algorithm": "kahn", "Topological sort with DFS": "dfs-topo", "Kahn's algorithm, step by step": "kahn", "Topological sorting": "dfs-topo" },
  "union-find": { "Union find path compression": "dsu-core", "Disjoint sets: weighted union and collapsing find": "dsu-core" },
  "shortest-paths": {
    "Dijkstra's shortest path algorithm": "dijkstra", "Dijkstra: single source shortest path": "dijkstra", "Bellman-Ford: single source shortest path": "bellman-ford",
    "Floyd-Warshall: all pairs shortest path": "floyd-warshall", "Dijkstra: why a plain queue is not enough": "dijkstra", "0-1 BFS": "zero-one-bfs", Dijkstra: "dijkstra",
  },
  "advanced-graphs": {
    "Tarjan's strongly connected components": "scc", "Prim's and Kruskal's minimum spanning tree": "mst", "Articulation points and biconnected components": "bridges-ap",
    "Eulerian path and circuit: Hierholzer's algorithm": "euler", "Kosaraju's strongly connected components": "scc", "Finding bridges": "bridges-ap", "Strongly connected components": "scc",
  },
  "dp-1d": { "Introduction to dynamic programming": "dp-foundations", "5 simple steps for solving dynamic programming problems": "dp-foundations" },
  "dp-2d": { "Longest common subsequence: recursion to DP": "two-sequence-dp", "Edit distance": "two-sequence-dp" },
  "dp-knapsack": { "0/1 knapsack: two methods": "knapsack-01", "0/1 knapsack": "knapsack-01", "Coin Change 2: unbounded knapsack": "knapsack-unbounded" },
  "dp-advanced": {
    "Travelling salesman with bitmask DP": "bitmask-dp", "Matrix chain multiplication (interval DP)": "interval-dp", "Introduction to digit DP": "digit-dp",
    "Rerooting DP on trees": "tree-dp", "Bitmask DP": "bitmask-dp",
  },
  greedy: { "Huffman coding": "greedy-heap", "Interval scheduling with an exchange-argument proof": "greedy-proofs" },
  intervals: { "Merge intervals": "merge-intervals", "Line sweep technique: introduction": "sweep-line", "Line sweep vs difference array": "sweep-line", "Sweep line": "sweep-line" },
  math: { "Computations modulo p": "modular", "Pow(x, n): fast exponentiation": "modular", "Binary exponentiation": "modular", "Modular inverse": "modular", "Sieve of Eratosthenes": "gcd-primes" },
  strings: {
    "KMP string matching": "kmp", "KMP, implemented step by step": "kmp", "Rabin-Karp with single and double hashing": "rolling-hash", "Rabin-Karp string matching": "rolling-hash",
    "Suffix array introduction": "suffix-structures", "Z algorithm": "z-algorithm", "Prefix function (KMP)": "kmp", "String hashing": "rolling-hash",
  },
  "range-queries": {
    "Segment tree: introduction and build": "segment-tree", "Segment tree: range updates with lazy propagation": "lazy-propagation", "Fenwick tree range queries": "fenwick",
    "Fenwick tree crash course": "fenwick", "Sparse table": "sparse-table", "Segment tree crash course with lazy propagation": "lazy-propagation", "Segment tree": "segment-tree", "Fenwick tree": "fenwick",
  },
  "design-ds": { "LRU cache": "lru-lfu", "LFU cache": "lru-lfu", "Low-level design of a cache with multithreading": "lru-lfu" },
  matrix: { "Spiral matrix": "matrix-traversal", "Rotate image": "matrix-in-place" },
  sorting: { Quicksort: "comparison-sorts", "Merge sort": "comparison-sorts", "Quickselect visualised": "quickselect" },
  "advanced-techniques": { "Meet in the middle: introduction": "meet-in-middle" },

  estimation: { "Latency numbers every programmer should know": "latency-numbers" },
  networking: { "HTTP/1 vs HTTP/2 vs HTTP/3": "http-tls", "Long polling, WebSockets, server-sent events": "realtime-push" },
  "load-balancing": { "Top 6 load balancing algorithms": "lb-algorithms" },
  caching: { "What is a CDN?": "cdn", "Scaling Memcache at Facebook": "redis-memcached" },
  databases: { "Database indexing: B-tree, geospatial, inverted": "db-indexes", "LSM trees and SSTables": "btree-lsm", "How to choose the right database": "sql-nosql", "Use The Index, Luke": "db-indexes" },
  replication: { "Database replication in 5 minutes": "leader-replication", "Consistency models": "consistency-models" },
  partitioning: { "Consistent hashing": "consistent-hashing" },
  transactions: { "Distributed transactions: two-phase commit vs saga": "two-phase-commit", "Isolation levels": "isolation-anomalies", "Saga pattern": "sagas-outbox", "How to do distributed locking": "distributed-locks" },
  messaging: { "Kafka deep dive": "kafka-internals", "Kafka design": "kafka-internals" },
  "stream-processing": { "Event time and watermarks": "stream-windows" },
  "rate-limiting-concept": { "Five rate limiting algorithms": "rl-algorithms", "How we built rate limiting capable of scaling to millions of domains": "rl-distributed" },
  "storage-search": { "Elasticsearch deep dive": "inverted-index", "Inverted index: the data structure behind search engines": "inverted-index", "Object storage in system design interviews": "object-storage" },
  reliability: { "Circuit breaker pattern": "resilience-patterns", "Timeouts, retries and backoff with jitter": "resilience-patterns" },
  security: { "An illustrated guide to OAuth and OpenID Connect": "authn", "Session vs JWT": "authn", "SSL, TLS, HTTPS explained": "encryption", "Zanzibar: Google's consistent, global authorization system": "authz" },
  "multi-region": { "CRDTs: the hard parts": "conflict-resolution", "Disaster recovery: RTO, RPO and failover": "disaster-recovery", "CRDT resources": "conflict-resolution" },
  "google-papers": {
    "Google File System: the paper that inspired Hadoop": "gfs-colossus", "Google's Spanner": "spanner", "The Google File System": "gfs-colossus", Bigtable: "bigtable",
    Spanner: "spanner", "The Chubby lock service": "chubby-zookeeper",
  },
  "frontend-design": {
    "Cross-site scripting explained, and preventing XSS with Content Security Policy": "browser-security", "Long polling and how it differs from push, poll and SSE": "client-state-sync",
    "10 frontend performance tips to improve your application": "web-performance", "Rendering on the web": "rendering-strategies", "Web Vitals": "web-performance",
    "ARIA Authoring Practices Guide": "web-accessibility",
  },

  "oop-solid": { "The flaws of inheritance": "inheritance-composition" },
  "patterns-creational-structural": { "Factory pattern": "factory-patterns", "Builder pattern": "builder-prototype", "Decorator pattern": "decorator-proxy" },
  "patterns-behavioral": { "Strategy pattern": "strategy-template", "Observer pattern": "observer-pattern", "State pattern": "state-pattern", "Strategy pattern, in depth": "strategy-template" },
  "lld-quality": { "Unit tests and test doubles: mocks, stubs and fakes": "testability", "Mocks aren't stubs": "testability", "Google engineering practices: code review": "smells-refactoring" },
  concurrency: { "Race conditions and how to prevent them": "race-conditions" },

  "craft-search": {
    "Stop applying to hundreds of jobs: do this first": "referrals-outreach", "The resume that got me into Google": "resume",
    "LinkedIn cold message for an SDE referral: the right and wrong way": "referrals-outreach", "Talent Trends Report: referrals": "referrals-outreach", "Coding interview preparation study plan": "prep-timeline",
  },
  "craft-situations": { "How to overcome pacing and performance anxiety in job interviews": "nerves-energy", "How to handle career gaps in job interviews": "awkward-questions", "Dealing with bad interviewers": "difficult-interviewers" },
  "craft-offers": { "CTC vs in-hand salary: understanding the components": "offer-anatomy", "Ten rules for negotiating a job offer": "negotiation" },
  "craft-amazon": { "Amazon Leadership Principles": "amazon-lps" },
  "craft-more-bigtech": {
    "I cracked Atlassian: P4 interview experience": "atlassian-guide", "What's it like going through 11 interview rounds with Nvidia?": "nvidia-guide",
    "Mock low-level design interview with a Qualcomm senior engineer: meeting scheduler": "qualcomm-guide", "10 questions asked in 97% of Salesforce interviews": "salesforce-guide",
    "Engineering interview guide": "atlassian-guide", "Explore your interview roadmap (software engineers)": "salesforce-guide", "Responsible AI usage in hiring": "linkedin-guide",
  },
  "craft-product-ai": {
    "What nobody tells you about Coinbase interview rounds": "coinbase-guide", "Anthropic's 7 core behavioural interview questions": "anthropic-guide",
    "OpenAI's 7 core behavioural interview questions": "openai-guide", "Databricks' 6 culture principles for job interviews": "databricks-guide", "Interview guide": "openai-guide",
    "Candidate AI guidance": "anthropic-guide", "Engineering interview prep (PDF, 2025)": "databricks-guide",
  },
  "craft-india-product": {
    "Laid off from VMware, hired by Flipkart four months later: SDE interview experience": "flipkart-guide", "Laid off from OLA, hired by PhonePe: SDE 1 interview experience": "phonepe-guide",
    "Cracked Flipkart, Simpl and Techmojo after a layoff": "flipkart-guide",
  },
  "craft-trading": {
    "VTable and vpointers: virtual functions and runtime polymorphism in C++": "trading-loops", "Lock-free concurrency: compare-and-swap, atomic and volatile variables": "trading-loops",
    "Engineering and interviewing at HRT": "hrt-guide", "Preparing for a software engineering interview": "jane-street-guide", "Optiver interview tips for software engineers": "optiver-guide",
    "Interviewing for software engineering": "two-sigma-guide",
  },

  "ai-math": {
    "Eigenvectors and eigenvalues | Essence of linear algebra, chapter 14": "linear-algebra-ml", "Bayes theorem, the geometry of changing beliefs": "probability-ml",
    "Maximum Likelihood, clearly explained": "probability-ml", "p-values: what they are and how to interpret them": "statistics-tests",
  },
  "ai-ml-basics": { "Machine learning fundamentals: bias and variance": "bias-variance" },
  "ai-data": { "Imbalanced data: undersampling, oversampling, SMOTE": "class-imbalance", "Session on data leakage": "validation-leakage" },
  "ai-classic-models": {
    "Random forests, part 1": "decision-trees", "Support vector machines, part 1": "svm-knn-bayes", "Principal component analysis, step by step": "clustering-pca",
    "XGBoost documentation: introduction to boosted trees": "gradient-boosting",
  },
  "ai-metrics": { "ROC and AUC, clearly explained": "classification-metrics", "Classification: accuracy, precision, recall": "classification-metrics" },
  "ai-neural-nets": {
    "Gradient descent, how neural networks learn": "optimisers", "Backpropagation, intuitively": "backpropagation",
    "The spelled-out intro to neural networks and backpropagation: building micrograd": "backpropagation", "Adam: a method for stochastic optimization": "optimisers",
  },
  "ai-cnn": { "But what is a convolution?": "convolution-basics", "Deep residual learning for image recognition (ResNet)": "cnn-architectures" },
  "ai-rnn": {
    "Long short-term memory (LSTM), clearly explained": "rnn-lstm", "Understanding LSTM networks": "rnn-lstm", "Sequence to sequence learning with neural networks": "seq2seq-attention",
    "Neural machine translation by jointly learning to align and translate": "seq2seq-attention",
  },
  "ai-embeddings": {
    "Word embedding and word2vec, clearly explained": "word2vec", "The illustrated word2vec": "word2vec",
    "Efficient estimation of word representations in vector space (word2vec)": "word2vec", "GloVe: global vectors for word representation": "word2vec",
  },
  "ai-recsys": { "Wide & Deep Learning for Recommender Systems": "ranking-models", "Sampling-bias-corrected neural modeling for large corpus item recommendations": "two-tower-retrieval" },
  "ai-tokenization": { "Let's build the GPT tokenizer": "bpe-wordpiece" },
  "ai-transformers": { "Attention in transformers, step by step": "self-attention" },
  "ai-llm-training": { "Training compute-optimal large language models (Chinchilla)": "scaling-laws", "Scaling laws for neural language models": "scaling-laws" },
  "ai-alignment": {
    "Reinforcement learning from human feedback: from zero to ChatGPT": "rlhf-ppo", "Training language models to follow instructions with human feedback (InstructGPT)": "rlhf-ppo",
    "Direct preference optimization": "dpo-preferences",
  },
  "ai-reasoning": {
    "Chain-of-thought prompting elicits reasoning in large language models": "chain-of-thought", "Self-consistency improves chain of thought reasoning": "chain-of-thought",
    "DeepSeek-R1: incentivizing reasoning capability in LLMs via reinforcement learning": "reasoning-rl", "Tree of thoughts": "chain-of-thought",
  },
  "ai-fine-tuning": {
    "LoRA and QLoRA fine-tuning explained in depth": "lora-qlora", "LoRA: low-rank adaptation of large language models": "lora-qlora",
    "QLoRA: efficient finetuning of quantized LLMs": "lora-qlora", "Distilling the knowledge in a neural network": "distillation", "PEFT documentation": "peft-vs-full",
  },
  "ai-decoding": { "How to generate text: using different decoding methods": "sampling-strategies", "The curious case of neural text degeneration (nucleus sampling)": "sampling-strategies" },
  "ai-inference": {
    "LLaMA explained: KV cache, rotary embeddings, RMSNorm, grouped-query attention": "kv-cache", "Efficient memory management for LLM serving with PagedAttention (vLLM)": "llm-serving-engines",
    "Fast inference from transformers via speculative decoding": "speculative-decoding", "GQA: training generalized multi-query transformer models": "kv-cache", "vLLM documentation": "llm-serving-engines",
  },
  "ai-prompting": { "Prompt design strategies": "prompt-patterns" },
  "ai-context-engineering": {
    "Lost in the middle: how language models use long contexts": "context-window", "Needle in a haystack: pressure-testing LLMs": "context-window", "Long context": "context-window",
  },
  "ai-vector-search": {
    "HNSW for vector search explained and implemented with Faiss": "ann-indexes", "Vector databases are so hot right now. WTF are they?": "vector-db-production",
    "Efficient and robust approximate nearest neighbor search using HNSW graphs": "ann-indexes",
    "Accelerating large-scale inference with anisotropic vector quantization (ScaNN)": "ann-indexes", "pgvector: open-source vector similarity search for Postgres": "vector-db-production",
  },
  "ai-rag": {
    "Chunking strategies for LLM applications": "rag-pipeline", "Introducing contextual retrieval": "retrieval-quality", "Understanding TF-IDF": "retrieval-quality",
    "Precise zero-shot dense retrieval without relevance labels (HyDE)": "advanced-rag",
  },
  "ai-agents": {
    "ReAct: synergizing reasoning and acting in language models": "agent-loop-tools", "Reflexion: language agents with verbal reinforcement learning": "agent-planning-memory",
    "LangGraph documentation": "agent-orchestration", "LangChain overview": "agent-orchestration",
  },
  "ai-multimodal": {
    "OpenAI CLIP: connecting text and images (paper explained)": "vit-clip", "Learning transferable visual models from natural language supervision (CLIP)": "vit-clip",
    "Gemini 1.5: unlocking multimodal understanding across millions of tokens of context": "multimodal-llms", "Robust speech recognition via large-scale weak supervision (Whisper)": "speech-models",
  },
  "ai-generative-images": {
    "How AI image generators work (Stable Diffusion / DALL-E)": "diffusion-models", "What are diffusion models?": "diffusion-models", "Generative adversarial networks": "gans-vaes",
    "Denoising diffusion probabilistic models (DDPM)": "diffusion-models", "High-resolution image synthesis with latent diffusion models": "diffusion-models",
  },
  "ai-evals": {
    "Judging LLM-as-a-judge with MT-Bench and Chatbot Arena": "llm-eval-methods", "SWE-bench: can language models resolve real-world GitHub issues?": "llm-eval-methods",
    "Measuring massive multitask language understanding (MMLU)": "llm-eval-methods",
  },
  "ai-safety": {
    "Intro to large language models (the last part covers jailbreaks and prompt injection)": "prompt-injection",
    "Not what you've signed up for: compromising real-world LLM-integrated applications with indirect prompt injection": "prompt-injection",
    "Universal and transferable adversarial attacks on aligned language models": "prompt-injection", "Extrinsic hallucinations in LLMs": "hallucination-guardrails",
  },
  "ai-production": {
    "How to build an ML pipeline with TFX": "ml-pipelines", "Evidently AI tutorial: open-source ML model monitoring": "monitoring-drift",
    "MLOps: continuous delivery and automation pipelines in machine learning": "ml-pipelines", "TFX: a TensorFlow-based production-scale machine learning platform": "ml-pipelines",
  },
};

/** References that are simply wrong and are dropped. */
export const REF_DROP = new Set([
  // a paper on natural-gas pipeline leaks, listed under "data leakage" by mistake
  "Early detection of pipeline natural gas leakage from hyperspectral imaging by vegetation indicators and deep neural networks",
]);
