/**
 * Concept (non-problem) videos → outline pages, by title. Every rule that matches adds its target, so a
 * "Dijkstra and Bellman-Ford" video lands on both pages. Applied to every channel; `SKIP` removes off-topic noise first.
 * Manual decisions per video id live in overrides.ts and always win.
 */
export type ConceptRule = [re: RegExp, to: string];

/** Titles that are never study material (career, vlogs, news, other languages' trivia). */
export const SKIP: RegExp[] = [
  /\b(vlog|unboxing|silver play button|weekend getaway|hotel|apartment|salary|layoffs?|resume|hiring|podcast|giveaway|q ?& ?a|ama\b|announcement|live stream|livestream|motivation|roadmap|placement|career|internship|offer letter|my (last|first) day|reaction|rant|interview experience|success stor|launching|course launch)/i,
  /\b(java interview question\?|small java|java awt|kali linux|fractal explorer|jes image|computer graphics|line drawing|circle drawing)/i,
  /#shorts?\b/i,
];

export const DSA_CONCEPTS: ConceptRule[] = [
  // complexity
  [/^(?!.*machine learning).*(big[- ]?o\b|asymptotic|time complexity|space complexity|frequency count|classes of functions|comparison of functions|best,? worst|priori analysis|characteristics of algorithm|introduction to algorithms|how write and analy)/i, "big-o"],
  [/amortized|amortised/i, "amortized"],
  [/recurrence relation|master'?s? theorem|root function/i, "recurrences"],
  [/recursion tree|call stack|tail recursion|recursion and stack|stack vs heap|space complexity/i, "space-recursion"],
  [/constraints? (to|and) (complexity|time)|judge from constraints|guess the complexity/i, "constraints-budget"],

  // arrays and hashing
  [/dynamic (and static )?arrays?|resizable array|abstract data types|data structures introduction/i, "dynamic-arrays"],
  [/^(?!.*(consistent|geo-?hash|secure hash|sha\d|password)).*(hash ?(table|map)s?\b|hashing (technique|in data|- simplified)|hash function|separate chaining|open addressing|linear probing|quadratic probing|double hashing)/i, "hash-tables"],
  [/prefix sum|difference array|2d prefix|range sum query - immutable/i, "prefix-sums"],
  [/kadane/i, "kadane"],

  // windows, pointers, stacks, queues
  [/two pointers?\b(?!.*linked)/i, "opposite-pointers"],
  [/dutch national flag|sort 0s,? 1s/i, "array-partition"],
  [/sliding window(?! (attention|protocol|log|counter))/i, "variable-window"],
  [/^(?!.*rate limit).*(window of size k|fixed (size )?window)/i, "fixed-window"],
  [/monotonic (data structures|stack)|next greater|next smaller|previous (greater|smaller)/i, "monotonic-stack"],
  [/monotonic (queue|deque)/i, "monotonic-deque"],
  [/stack (introduction|implementation|code)|reverse a stack|infix|postfix|prefix expression|balanced paren/i, "stack-parsing"],
  [/queue (introduction|implementation|code)|circular queue|reverse first k elements of queue/i, "queues-deques"],

  // binary search
  [/binary search (iterative|recursive|tutorial|introduction|explained|template)|lower bound|upper bound/i, "bs-boundaries"],
  [/binary search on (the )?answer/i, "bs-answer"],
  [/rotated sorted array|rotation count/i, "bs-rotated"],
  [/ternary search|bisection/i, "bs-real-ternary"],

  // lists
  [/linked lists? (introduction|basics)|doubly linked list|singly linked list/i, "ll-basics"],
  [/floyd'?s? cycle|tortoise and hare|fast (and|&) slow pointers?/i, "fast-slow"],

  // trees
  [/tree traversals?|inorder|preorder|postorder|morris traversal|level order/i, "tree-traversals"],
  [/introduction to tree algorithms|beginner tree algorithms|rooting a tree|tree center|isomorphic trees/i, "tree-dfs-returns"],
  [/lowest common ancestor|\blca\b|binary lifting/i, "lca"],
  [/binary search tree (introduction|insertion|removal|traversals|code)|bst (insert|delete)/i, "bst-ops"],
  [/avl|red[- ]black|balanced binary search tree|tree rotations/i, "balanced-bst"],
  [/b[- ]trees?\b|b\+ ?trees?/i, "databases"],
  [/optimal binary search tree/i, "interval-dp"],
  [/\btrie\b|prefix tree/i, "trie-basics"],

  // heaps
  [/heap ?sort|heapify|priority queue (introduction|code|min heaps|inserting|removing)|binary heap|min heap|max heap/i, "heap-internals"],
  [/^(?!.*(leaderboard|system design)).*(\btop[- ]k\b|k largest|k smallest|kth (largest|smallest))/i, "top-k"],
  [/indexed priority queue/i, "indexed-pq"],
  [/two heaps|running median|median of (a )?stream/i, "two-heaps"],

  // backtracking and recursion
  [/introduction to recursion|recursion (concepts|series|for beginners)|leap of faith|power set|subsets?\b.*recursion|backtracking tutorial: power set/i, "subsets-combinations"],
  [/backtracking (introduction|- brute)|introduction to backtracking|sum of subsets|branch and bound/i, "subsets-combinations"],
  [/n[- ]?queens?|sudoku|graph colou?ring problem|hamiltonian/i, "constraint-search"],
  [/rat in a maze/i, "grid-backtracking"],
  [/^(?!.*combination).*permutations?\b/i, "permutations"],
  [/permutations? (and|&) combinations?/i, "combinatorics"],
  [/tower of hanoi/i, "space-recursion"],

  // graphs
  [/^(?!.*cs224w).*(graph (theory )?introduction|graph representations?|adjacency (list|matrix)|overview of algorithms in graph|graph will no more|graph theory algorithms)/i, "graph-representations"],
  [/breadth first search|\bbfs\b/i, "bfs"],
  [/depth first search|\bdfs\b/i, "dfs"],
  [/detect(ing)? cycle|cycle detection/i, "cycle-detection"],
  [/multi[- ]source bfs|flood fill|grid (shortest|problems)/i, "grid-graphs"],
  [/bipartite (check|graph)|two[- ]colou?ring/i, "bipartite"],
  [/topological sort|kahn'?s/i, "kahn"],
  [/(shortest|longest) path on a directed acyclic|\bdag\b|multistage graph/i, "dag-dp"],
  [/union[- ]find|disjoint set/i, "dsu-core"],
  [/dijkstra/i, "dijkstra"],
  [/0[- ]1 bfs/i, "zero-one-bfs"],
  [/bellman[- ]?ford/i, "bellman-ford"],
  [/floyd[- ]?warshall|all pairs shortest/i, "floyd-warshall"],
  [/^(?!.*transformer).*(\ba\*|a star search|bidirectional search)/i, "a-star"],
  [/minimum spanning tree|prim'?s|kruskal'?s|\bmst\b/i, "mst"],
  [/articulation point|bridges? in (a )?graph|biconnected|critical connections|tarjan'?s? (bridge|articulation)/i, "bridges-ap"],
  [/strongly connected|\bscc\b|kosaraju|tarjan'?s? strongly/i, "scc"],
  [/eule?rian|euler (path|circuit)|hierholzer/i, "euler"],
  [/network flow|max(imum)? flow|ford[- ]fulkerson|edmonds[- ]karp|dinic|capacity scaling|bipartite matching|min(imum)? cut/i, "network-flow"],
  [/travel?ling sales(man|person)/i, "bitmask-dp"],
  [/np[- ]hard|np[- ]complete|clique decision/i, "big-o"],

  // DP
  [/^(?!.*(mlp|deep learning)).*(dynamic programming (introduction|1d|2d)|introduction to dynamic programming|principle of optimality|roadmap for dp|top 5 dynamic programming|memoization|tabulation)/i, "dp-foundations"],
  [/longest increasing subsequence|\blis\b/i, "lis"],
  [/longest common (subsequence|substring)|\blcs\b|edit distance|dp on strings/i, "two-sequence-dp"],
  [/dp on grids|grid dp|\btiling/i, "grid-dp"],
  [/0\/1 knapsack|0-1 knapsack|knapsack (problem|series)|fractional knapsack/i, "knapsack-01"],
  [/subset sum|count subsets with sum|partitions? with given difference|target sum/i, "subset-sum"],
  [/unbounded knapsack|coin change|rod cutting/i, "knapsack-unbounded"],
  [/matrix chain|interval dp|burst balloons|optimal binary search tree/i, "interval-dp"],
  [/bitmask dp|dp with bitmask/i, "bitmask-dp"],
  [/dp on trees|tree dp|rerooting/i, "tree-dp"],
  [/game theory|\bnim (game)?\b(?!.*nvidia)|game of nim|grundy|sprague|minimax(?! m\d)|alpha[- ]beta/i, "game-dp"],
  [/digit dp/i, "digit-dp"],
  [/convex hull trick|knuth optimi[sz]ation|divide and conquer dp|li chao/i, "dp-optimizations"],
  [/reliability design/i, "knapsack-variants"],

  // greedy and intervals
  [/greedy (method|algorithm)s?|exchange argument|job sequencing|optimal merge pattern|activity selection/i, "greedy-proofs"],
  [/huffman (cod|tree|encod)/i, "greedy-heap"],
  [/line sweep|sweep line/i, "sweep-line"],
  [/merge intervals|overlapping intervals/i, "merge-intervals"],

  // bits and maths
  [/bit manipulation|bitwise|two'?s complement/i, "bit-basics"],
  [/\bxor\b/i, "xor-tricks"],
  [/\bsieve\b|\bprime (number|factor)|\bprimes\b|primality|\bgcd\b|euclid'?s (algorithm|theorem)/i, "gcd-primes"],
  [/modular (arithmetic|inverse|exponentiation|ncr)|\bmodulo\b|binary exponentiation|fast (modulo )?exponentiation|fermat|matrix exponentiation/i, "modular"],
  [/\bncr\b|combinatorics|catalan|pascal'?s triangle|inclusion[- ]exclusion/i, "combinatorics"],
  [/convex hull|computational geometry|line intersection|closest pair/i, "geometry"],
  [/reservoir sampling|fisher[- ]yates|random(ized)? algorithm/i, "randomized"],
  [/strassen/i, "recurrences"],

  // strings
  [/rabin[- ]karp|rolling hash|string hashing/i, "rolling-hash"],
  [/\bkmp\b|knuth[- ]morris[- ]pratt|prefix function|lps array/i, "kmp"],
  [/z[- ]algorithm|z[- ]function/i, "z-algorithm"],
  [/manacher/i, "manacher"],
  [/suffix (array|tree|automaton)|aho[- ]corasick|longest repeated substring/i, "suffix-structures"],
  [/anagram|palindrome (check|recursion)|strings? & palindromes/i, "string-basics"],

  // range queries
  [/sparse table|range minimum query/i, "sparse-table"],
  [/fenwick tree|binary indexed tree/i, "fenwick"],
  [/segment tree/i, "segment-tree"],
  [/lazy propagation|range update/i, "lazy-propagation"],
  [/square root decomposition|sqrt decomposition|mo'?s algorithm/i, "sqrt-mo"],

  // design and sorting
  [/\blru\b|\blfu\b/i, "lru-lfu"],
  [/skip ?list/i, "skiplist"],
  [/merge ?sort|quick ?sort|heap ?sort|insertion sort|selection sort|bubble sort|sorting algorithms/i, "comparison-sorts"],
  [/counting sort|radix sort|bucket sort/i, "linear-sorts"],
  [/quickselect|quick select|order statistic/i, "quickselect"],
  [/^(?!.*ramda).*(comparators?|custom sort|stable sort|inversion count)/i, "custom-sort"],
  [/row[- ]major|column[- ]major|spiral (matrix|traversal)|anti diagonal|rotate (matrix|image)/i, "matrix-traversal"],
  [/meet in the middle/i, "meet-in-middle"],
  [/heavy[- ]light|centroid decomposition/i, "heavy-light"],
  [/persistent (segment|data)/i, "persistent"],
  [/\btreap\b|splay tree/i, "randomized-structures"],
];

/** Chapter-level fallbacks, tried only when no rule above matched (multi-problem lecture titles and the like). */
const NOT_DSA = /full course #|spring|javascript|html|kafka|rabbit|sqs|message queue|graphql|knowledge graph|graph neural|neural|computational graph|cs224w|stack overflow|tech stack|full[- ]stack|heap memory|memory management|garbage|system design|database|elastic|search engine|semantic|vector|rag\b|llm|ai\b/i;
export const DSA_FALLBACK: ConceptRule[] = [
  [/binary search tree|\bbst\b/i, "bst"],
  [/binary search/i, "binary-search"],
  [/linked ?lists?/i, "linked-list"],
  [/\bstacks?\b/i, "stack"],
  [/\bqueues?\b|\bdeque\b/i, "mono-deque"],
  [/binary trees?|\btrees?\b.*(problem|interview|traversal|view)|burning tree|introduction to trees/i, "trees"],
  [/\bheaps?\b|priority queue/i, "heap"],
  [/\bgraphs?\b/i, "graph-traversal"],
  [/recursion|subsequences?|generate parentheses/i, "backtracking"],
  [/dynamic programming|\bdp\b/i, "dp-1d"],
  [/greedy/i, "greedy"],
  [/2d arrays?|\bmatrix\b|spiral|wave form/i, "matrix"],
  [/subarray|arrays?\b.*(problem|interview)|introduction to arrays|master arrays/i, "arrays-hashing"],
  [/strings?\b.*(problem|interview|hard|coding round)|introductions? to strings|palindrome/i, "strings"],
  [/bit manipulation|binary numbers/i, "bits"],
  [/sorting|sort a/i, "sorting"],
  [/competitive programming|leetcode|dsa\b|coding interview|interview problems?/i, "complexity"],
].map(([re, to]) => [new RegExp(`^(?!.*(${NOT_DSA.source})).*(${(re as RegExp).source})`, "i"), to] as ConceptRule);

/**
 * HLD concept videos → HLD outline pages. Applied only to channels tagged "hld" (channels.ts). Broad product channels
 * (Google Cloud Tech, Google for Developers) only get the rules marked strict, so product demos don't flood pages.
 */
const H = (re: RegExp, to: string, strict = false) => [re, to, strict] as [RegExp, string, boolean];
export const HLD_CONCEPTS: [RegExp, string, boolean][] = [
  // the interview
  H(/system design (interview|round)s?\b.*(guide|framework|step|tips|mistakes|prepare|approach|delivery)|how to (answer|crack|approach|prepare for) (any )?system design|patterns to pass your system design|delivery framework|system design (mock|interview walkthrough)|why is system design interview important/i, "sd-round"),
  H(/functional (and|&|vs) non[- ]functional|requirements (gathering|clarification)|clarifying requirements/i, "sd-requirements"),
  H(/api design in system design|data model(l)?ing in system design/i, "sd-api-data"),
  H(/trade[- ]offs?\b.*system design|system design.*trade[- ]offs?|deep dives? in system design/i, "sd-deep-dives"),
  // estimation
  H(/latency numbers/i, "latency-numbers"),
  H(/back[- ]of[- ](the[- ])?envelope|capacity estimation|estimation (in|for) system design/i, "capacity-math"),
  H(/capacity planning|scalability (simply )?explained|vertical (and|vs\.?) horizontal scal|horizontal (and|vs\.?) vertical scal|^scalability\b/i, "capacity-planning"),
  H(/queu(e)?ing theory|little'?s law/i, "queueing"),
  // networking
  H(/\btcp\b|\budp\b|osi model|three[- ]way handshake|how the internet works|network protocols|computer networking/i, "tcp-udp"),
  H(/\bhttps?\b|\btls\b|\bssl\b|http ?\/? ?[123]\b|\bquic\b|status codes/i, "http-tls"),
  H(/\bdns\b|domain name system|type a url/i, "dns"),
  H(/\brest(ful)? api|rest vs|graphql|\bgrpc\b|\brpc\b|remote procedure call|api (protocols|architecture styles)|webhooks?|api vs sdk|apis explained/i, "api-styles"),
  H(/api (design|pagination|versioning|security|performance)|good apis|idempoten(t|cy) (api|key)|pagination/i, "api-design"),
  H(/websockets?|long[- ]polling|server[- ]sent events|push vs pull|live comments|real[- ]time (updates|notifications)/i, "realtime-push"),
  // load balancing
  H(/layer ?[47]\b|\bl[47]\b load|reverse proxy|forward proxy|proxy vs/i, "l4-l7"),
  H(/load balanc(er|ing|ers)\b/i, "lb-algorithms"),
  H(/health ?checks?/i, "lb-health"),
  H(/api gateways?/i, "api-gateway"),
  H(/anycast|geo ?dns|global (load balanc|traffic)|edge network/i, "global-lb"),
  // caching
  H(/^(?!.*(stampede|penetration|avalanche|invalidat|eviction|\blru\b|\blfu\b|cache hits)).*(cach(e|ing)\b(?! pitfalls)|write[- ]through|write[- ]back|cache[- ]aside|read[- ]through)/i, "cache-patterns"),
  H(/eviction|\blru\b|\blfu\b/i, "cache-eviction"),
  H(/cache (invalidation|consistency|coherence)|memcache at facebook|cache consistency/i, "cache-invalidation"),
  H(/cache (stampede|penetration|avalanche|pitfalls|breakdown)|thundering herd|caching pitfalls/i, "cache-failures"),
  H(/\bredis\b|memcached?/i, "redis-memcached"),
  H(/\bcdns?\b|content delivery network/i, "cdn", true),
  // databases
  H(/sql vs\.? nosql|nosql vs\.? sql|(choose|choosing|pick) (the right|a) database|which database|database (selection|types)|types of databases/i, "sql-nosql"),
  H(/data model(l)?ing|normali[sz]ation|denormali[sz]/i, "data-modeling"),
  H(/database index|\bindex(es|ing)?\b.*(database|sql|postgres|mysql)|clustered index|composite index|covering index/i, "db-indexes"),
  H(/\blsm\b|lsm[- ]tree|b[- ]?\+?[- ]?trees?|storage engines?|sstables?/i, "btree-lsm"),
  H(/\bolap\b|column(ar)?[- ](store|database|storage)|data warehouse|bigquery|data lake(house)?|clickhouse|parquet/i, "olap-columnar", true),
  H(/cassandra|dynamodb|mongodb|nosql|wide[- ]column|document (database|store)|graph database|key[- ]value (store|database)s?/i, "nosql-families"),
  // replication
  H(/replication(?! factor)|master[- ]slave|leader[- ]follower|primary[- ]backup|read replicas?|failover|split[- ]brain/i, "leader-replication"),
  H(/multi[- ](leader|master)|leaderless/i, "multi-leader-leaderless"),
  H(/quorums?/i, "quorums"),
  H(/consistency (models?|levels|patterns)|linearizab|eventual(ly)? consisten|strong consistency|causal consistency|^consistency\b/i, "consistency-models"),
  H(/read[- ]your[- ](own[- ])?writes|monotonic reads|session guarantees|stale reads|replication lag/i, "session-guarantees"),
  H(/\bcap\b theorem|\bcap\b,|pacelc|base vs acid/i, "cap-pacelc"),
  // partitioning
  H(/shard(ing|s)?\b|database partition|data partition|partitioning (strateg|in)/i, "partition-schemes"),
  H(/consistent hash/i, "consistent-hashing"),
  H(/hot (key|partition|spot|shard)s?|celebrity problem/i, "hot-keys"),
  H(/secondary index(es)?|global index/i, "partitioned-indexes"),
  H(/rebalanc|re-?sharding|dynamic partitioning/i, "rebalancing"),
  H(/unique ids?|snowflake id|id generat|uuids?|ticket server/i, "unique-ids"),
  // transactions
  H(/\bacid\b|write[- ]ahead log|\bwal\b|^atomicity|^durability/i, "acid-wal"),
  H(/isolation levels?|dirty (read|write)|phantom|read committed|serializab|repeatable read|^isolation\b/i, "isolation-anomalies"),
  H(/\bmvcc\b|two[- ]phase locking|\b2pl\b|optimistic (lock|concurrency)|pessimistic lock/i, "mvcc-2pl"),
  H(/two[- ]phase commit|\b2pc\b|distributed transactions?/i, "two-phase-commit"),
  H(/\bsagas?\b(?! of)|outbox|compensating transaction/i, "sagas-outbox"),
  H(/\braft\b|paxos|consensus|leader election|byzantine|two generals|state machine replication/i, "consensus-raft"),
  H(/(vector|logical|physical|lamport|hybrid) (clocks?|time)|happens[- ]before|truetime|clock synchroni[sz]ation|which clock counts|event time/i, "clocks-ordering"),
  H(/distributed locks?|redlock|fencing tokens?/i, "distributed-locks"),
  // messaging
  H(/message (queue|broker)s?|rabbitmq|\bsqs\b|pub[- ]?sub|queue vs|messaging middleware/i, "queue-vs-log"),
  H(/kafka/i, "kafka-internals"),
  H(/exactly[- ]once|at[- ]least[- ]once|at[- ]most[- ]once|delivery (semantics|guarantees)/i, "delivery-semantics"),
  H(/event sourcing|\bcqrs\b|event[- ]driven/i, "event-patterns"),
  H(/dead[- ]letter|\bdlq\b|message ordering|retry (queue|topic)/i, "retries-dlq"),
  // streams
  H(/mapreduce|map[- ]reduce|hadoop|\bspark\b|batch processing|data pipelines?/i, "batch-processing"),
  H(/stream processing|windowing|watermarks?|event vs arrival|\bflink\b|real[- ]time (data )?processing|real[- ]time analytics/i, "stream-windows"),
  H(/stateful (and|vs) stateless processing|stateful stream|checkpointing/i, "stateful-streams"),
  H(/lambda architecture|kappa architecture/i, "lambda-kappa"),
  H(/change data capture|\bcdc\b|debezium/i, "cdc"),
  // protection
  H(/rate[- ]limit|token bucket|leaky bucket|sliding (window )?(log|counter)/i, "rl-algorithms"),
  H(/distributed rate limit/i, "rl-distributed"),
  H(/load shedding|back[- ]?pressure|admission control|fail[- ](open|closed)|millions of checkout/i, "load-shedding"),
  // storage and search
  H(/object storage|blob storage|\bs3\b|erasure cod|where does google store/i, "object-storage", true),
  H(/video (streaming|transcod|encod|processing)|adaptive bit ?rate|\bhls\b|transcod/i, "media-delivery"),
  H(/inverted index|elasticsearch|search engine|full[- ]text search|lucene|how search (really )?works|post search|searches one document/i, "inverted-index"),
  H(/geohash|quad[- ]?trees?|geospatial|proximity search|location[- ]based service/i, "geo-indexes", true),
  H(/bloom filters?|hyperloglog|count[- ]min|probabilistic data structures|data structures for big data/i, "sketches"),
  H(/time[- ]series/i, "time-series"),
  // reliability
  H(/\bsl[aoi]s?\b|service level (agreement|objective|indicator)|error budget/i, "slos", true),
  H(/circuit breaker|bulkhead|resilien(ce|cy)|fault[- ]toleran(t|ce)|cascading failure|single point of failure|\bspof\b|timeouts?,? retries|retries (and|with) backoff|exponential backoff/i, "resilience-patterns"),
  H(/observability|distributed tracing|opentelemetry|why logging|logging (is|in) system design|monitoring (system|and alerting)/i, "observability"),
  H(/canary (release|deploy)|blue[- ]green|feature flags?|deployment strateg|ci ?\/ ?cd|ships code to production|mobile apps are released/i, "safe-deploys"),
  H(/failure detection|heartbeats?|gossip protocol|phi accrual/i, "failure-detection"),
  // security
  H(/authenticat|\bjwt\b|session vs|oauth|openid|\bsso\b|single sign[- ]on|store passwords|passkeys?/i, "authn", true),
  H(/authori[sz]ation|\brbac\b|\babac\b|access control|zanzibar|permissions? system/i, "authz", true),
  H(/encrypt|key management|\bkms\b|ssl, tls|end[- ]to[- ]end/i, "encryption"),
  H(/multi[- ]tenan/i, "multi-tenancy", true),
  H(/\bddos\b|bot detection|captcha|abuse|content moderation/i, "abuse-ddos"),
  // multi-region
  H(/active[- ](passive|active)|multi[- ]region|geo[- ]replication|replication at global scale/i, "region-topologies", true),
  H(/\bcrdts?\b|conflict resolution|automerge|last[- ]write[- ]wins|collaboration software|peritext/i, "conflict-resolution"),
  H(/disaster recovery|backups? (and|&) restore|\brpo\b|\brto\b/i, "disaster-recovery", true),
  H(/data residency|gdpr|data sovereignty/i, "data-residency", true),
  // manual pass over unmatched titles
  H(/\bdapper\b|monitoring basics/i, "observability"),
  H(/\bdremel\b/i, "olap-columnar"),
  H(/merkle trees?/i, "dynamo"),
  H(/\baurora\b/i, "quorums"),
  H(/high availability|99\.9+%|nines of|^reliability\b/i, "slos"),
  H(/power of the log|data structures that power (modern )?databases/i, "btree-lsm"),
  H(/data consistency and trade[- ]?offs/i, "consistency-models"),
  H(/publisher[- ]subscriber|^synchronous vs\.? asynchronous/i, "queue-vs-log"),
  H(/what is an api and how|how do you design (an|the) api/i, "api-design"),
  H(/code search/i, "inverted-index"),
  H(/broadcast (algorithms|ordering)/i, "consensus-raft"),
  H(/system models|faults? (and|&) failures?/i, "resilience-patterns"),
  H(/^proxies\b/i, "l4-l7"),
  H(/service discovery/i, "chubby-zookeeper"),
  H(/side ?car pattern|service mesh/i, "api-gateway"),
  H(/event[- ]based communication|communication (&|and) coupling/i, "event-patterns"),
  H(/performance metrics/i, "capacity-planning"),
  H(/^cap\b/i, "cap-pacelc"),
  H(/^latency\b/i, "latency-numbers"),
  H(/scale (your )?databases?|scaling databases?/i, "partition-schemes"),
  // papers
  H(/\bgfs\b|google file system|colossus|distributed file systems?|\bhdfs\b/i, "gfs-colossus", true),
  H(/bigtable|\bhbase\b/i, "bigtable", true),
  H(/spanner|truetime/i, "spanner", true),
  H(/chubby|zookeeper|\betcd\b/i, "chubby-zookeeper", true),
  H(/\bdynamo\b|dynamodb/i, "dynamo"),
  H(/\bborg\b|why is kubernetes|kubernetes explained|what is kubernetes|k8s architecture/i, "borg-kubernetes", true),
];

/** HLD-only noise: setup tutorials, framework how-tos, contest problems, LLD and AI videos. */
export const HLD_SKIP = /\b(install(ing|ation)?|set ?up\b|setup|spring ?boot|spring (security|data|cloud|propagation|transactions)|\bjpa\b|hibernate|mongotemplate|node ?js|windows 1[01]|ubuntu|kibana console|step[- ]by[- ]step tutorial|\$project|date queries|aktu|blockchain|codeforces|codechef|leetcode|\bdiv ?\d\b|\blld\b|low[- ]level (system )?design|\brag\b|llm|agentic|langchain|chain of responsibility|design patterns?\b)/i;
/** Product channels must also look explanatory, and not be news round-ups or very old talks. */
export const BROAD_OK = /what is|what'?s|how\b|explained|deep dive|internals|architecture|under the hood|introduction|overview|in a minute|at scale|\b101\b|why\b|behind/i;
export const BROAD_NO = /google i\/o 20(0\d|1[0-5])|dev news|, and more|this week|in this episode|gdd-|hackathon|codelab/i;

/** "Design X" videos → HLD design exercises (always shown on the design page). Title must look like a design video. */
const DESIGNISH = /design|architecture|system|how\b|explained|works|working|internals?|breakdown|interview|deep dive|scaled|built/i;
export const HLD_DESIGNS: ConceptRule[] = ([
  [/url shorten|tiny ?url|\bbit\.?ly\b/i, "d-url-shortener"],
  [/rate limiter|rate limiting (system|service)/i, "d-rate-limiter"],
  [/^(?!.*(messenger|whatsapp|search)).*(news ?feed|(twitter|instagram|facebook|fb)\b.*(design|feed|timeline)|design (twitter|instagram)|twitter (system|software))/i, "d-news-feed"],
  [/whatsapp|chat (system|app|application|service)|messenger|discord stores|slack (system|architecture)/i, "d-chat"],
  [/^(?!.*recommend).*((design|rebuilds?) youtube|youtube (system|architecture)|netflix.{0,4}youtube|youtube.{0,4}netflix|netflix (system|api|architecture)|video streaming (system|platform|service)|prime video|live stream(ing)? (platform|events)|video processing at scale)/i, "d-youtube"],
  [/dropbox|google drive|file (sync|sharing|share) (system|service)/i, "d-drive"],
  [/web crawler|crawl(ing|er)? billions/i, "d-web-crawler"],
  [/type[- ]?ahead|auto[- ]?complete|auto[- ]?suggest|search suggestions/i, "d-typeahead"],
  [/design (an? )?(uber|lyft|ola)\b|uber\/lyft|uber\/google maps|(uber|ola|lyft) (system design|architecture)|\buber\b.*\bola\b|ride[- ]hailing|ride[- ]sharing|cab booking/i, "d-ride-hailing"],
  [/^(?!.*\baws\b).*notifications? (system|service|engine)/i, "d-notification"],
  [/ticketmaster|bookmyshow|ticket booking|movie ticket|fandango|seat (booking|reservation)|booking system/i, "d-ticketing"],
  [/key[- ]value stores?|distributed kv/i, "d-kv-store"],
  [/distributed cach(e|ing)|design (a )?(distributed )?cache|redis system design|caching strategies/i, "d-distributed-cache"],
  [/load balancer (system )?design|design (a )?load balancer|load balanc(er|ing) (algorithms|explained)/i, "d-load-balancer"],
  [/api gateway/i, "d-api-gateway"],
  [/what is a cdn|design (a )?cdn|content delivery network|cache purge/i, "d-cdn"],
  [/pastebin/i, "d-pastebin"],
  [/comments? (system|section)|commenting system/i, "d-comments"],
  [/google docs|collaborative (edit|document)|real[- ]time collaboration|operational transformation/i, "d-collab-docs"],
  [/\byelp\b|proximity|nearby (places|friends)|location based service|google maps|places search|tinder/i, "d-proximity"],
  [/job scheduler|task scheduler|\bcron\b|distributed scheduler/i, "d-job-scheduler"],
  [/metrics (and )?monitoring|monitoring system|logging system|time[- ]series database|log collection/i, "d-metrics"],
  [/ad click|click aggregat/i, "d-ad-click"],
  [/^(?!.*crypto).*(payments? (system|gateway|service)|payments at|processing payments|apple ?\/? ?google pay|scan to pay|\bupi\b)/i, "d-payment"],
  [/top[- ]k\b.*(system|leaderboard|design)|trending|heavy hitters|leaderboard|hashtags ordered by count/i, "d-trending"],
  [/fraud|bot detection/i, "d-fraud-detection"],
  [/single sign[- ]on|\bsso\b|oauth/i, "d-auth-sso"],
  [/zanzibar|authori[sz]ation (system|service)|permission(s)? system/i, "d-authz"],
  [/e-?commerce (platform|system|design)|amazon\/flipkart|flipkart like e-?commerce|shopping cart|inventory reservation|checkout requests/i, "d-global-cart"],
  [/\bledger\b|double[- ]entry/i, "d-dr-ledger"],
  [/google maps|navigation system|uber\/google maps|eta (prediction|calculation)/i, "d-google-maps"],
  [/\bgmail\b|email (service|system)|mail server/i, "d-gmail"],
  [/google photos|photo (storage|sharing|backup)/i, "d-google-photos"],
  [/tiktok|youtube shorts|\breels\b|google news|short video/i, "d-news-shorts"],
  [/view count|like (button|count)|youtube views|counting (views|likes)|distributed counter/i, "d-view-counter"],
  [/\bzoom\b|video (call|chat|conferenc)|google meet|webrtc|skype/i, "d-video-call"],
  [/ad serving|contextual advertising|ad auction|google ads|banners are shown/i, "d-ad-serving"],
  [/recommendation (engine|system)s?|recommender/i, "d-news-shorts"],
  [/upgrade .*servers|deployment strateg|rolling (update|deploy)|canary (release|deploy)|ships code to production/i, "d-server-upgrade"],
  [/search engine|google search|searches one document|code search/i, "d-search-engine"],
  [/online judge|leetcode \(online|code editor|coding contests?/i, "d-online-judge"],
  [/live comments?|live chat/i, "d-live-comments"],
  [/stock (exchange|broker|trading)|trading platform|robinhood|zerodha|matching engine/i, "d-stock-exchange"],
  [/distributed messag(e|ing) queue|design kafka|pub-sub model like kafka|message queue system design/i, "d-message-queue"],
  [/calendar|meeting schedul/i, "d-calendar"],
  [/inventory (management|system)/i, "d-inventory"],
] as ConceptRule[]).map(([re, to]) => [new RegExp(`^(?=.*(${DESIGNISH.source}))(?=.*(${re.source}))`, "i"), to] as ConceptRule);

// ───────────────────────── LLD ─────────────────────────
/** Titles on LLD channels that are not LLD study material (frameworks, cloud, tools, other languages' courses). */
export const LLD_SKIP = /spring ?boot|spring (security|data|cloud|ai|bean)|\bjpa\b|hibernate|\baws\b|terraform|\bgit\b|github|kafka|redis|elasticsearch|react(js)?\b|vue\.?js|ramda|\bvim\b|blockchain|leetcode|\bdsa\b|dynamic programming|binary search|\bgraph|linked ?list|\bheap\b|\bbst\b|maven|lombok|devops|docker|kubernetes|forward deployed|genai|\brag\b|\bllm\b|interview experience|cracked|laid ?off|resume|referral|work life|studio tour|kilimanjaro|questions? (&|and) answers/i;

/** Titles that are LLD despite matching LLD_SKIP (e.g. "Pub-Sub like Kafka | LLD + Multithreading"). */
export const LLD_ALLOW = /\blld\b|low[- ]level|multi[- ]?thread|concurrency|threadpoolexecutor/i;
const L = (re: RegExp, to: string) => [re, to] as ConceptRule;
export const LLD_CONCEPTS: ConceptRule[] = [
  // the interview
  L(/lld vs hld|what is (lld|low level design)|introduction to (lld|low level design)|lld (roadmap|crash course|101)|low[- ]level (system )?design (interviews? )?roadmap|approach (to solve )?(lld|low level design)|types of low level designs|machine coding|do we have to create each and every class|chatgpt mock lld|mock low level system design interview/i, "ood-at-google"),
  L(/approach (to solve )?(lld|low level design)|requirements? (gathering|clarif)|use case diagram/i, "ood-requirements"),
  L(/class diagram|\buml\b|association,? aggregation|composition vs aggregation|aggregation vs composition/i, "class-diagrams"),
  L(/sequence diagram|state (machine|diagram)|diagrams every software developer/i, "behaviour-diagrams"),
  L(/remove hardcodings|extensibility in low level design|design choices, solid/i, "ood-core-code"),
  // OOP & SOLID
  L(/encapsulation|oops? concepts?|4 pillars|pillars of (object|oop)|master oops|\boop(s)? in java|object oriented programming|classes,? objects|java classes in depth|immutable class|access modifiers|constructors? in (java|depth)|objects deep dive/i, "encapsulation"),
  L(/inheritance|composition over inheritance|preferring composition/i, "inheritance-composition"),
  L(/polymorphism|abstract class|interfaces? (in depth|deep dive)|java interface|generics|wildcards|always use interfaces|covariance|functional interface|pattern matching for (switch|instanceof)|switch expressions|sealed classes/i, "polymorphism"),
  L(/\bsolid\b|single responsibility|open[- ]closed/i, "srp-ocp"),
  L(/\bsolid\b|liskov|square[- ]rectangle|interface segregation/i, "lsp-isp"),
  L(/\bsolid\b|dependency (inversion|injection)|depend on abstractions|inversion of control|\bioc\b/i, "dip-di"),
  L(/\b(dry|kiss|yagni)\b|design principles|law of demeter/i, "design-heuristics"),
  // patterns I
  L(/factory|creational design patterns?|become a master developer by using creational/i, "factory-patterns"),
  L(/builder (design )?pattern|prototype|creational design patterns?/i, "builder-prototype"),
  L(/singleton|object pool|double[- ]checked locking|creational design patterns?/i, "singleton-pool"),
  L(/adapter|facade|structural design patterns?/i, "adapter-facade"),
  L(/decorator|proxy (design )?pattern|structural design patterns?/i, "decorator-proxy"),
  L(/composite|bridge (design )?pattern|flyweight|structural design patterns?/i, "composite-bridge-flyweight"),
  // patterns II
  L(/strategy (design )?pattern|template (method )?(design )?pattern|behavio(u)?ral design patterns?/i, "strategy-template"),
  L(/observer|behavio(u)?ral design patterns?|cricbuzz|cricinfo/i, "observer-pattern"),
  L(/state (design )?pattern|behavio(u)?ral design patterns?/i, "state-pattern"),
  L(/command (design )?pattern|memento|undo,? redo/i, "command-memento"),
  L(/chain of responsibility/i, "chain-of-responsibility"),
  L(/iterator (design )?pattern|visitor/i, "iterator-visitor"),
  L(/mediator|null object|interpreter (design )?pattern/i, "mediator-null-object"),
  // clean code
  L(/api design|java optional|exception handling|exceptions? vs errors|custom exceptions|idempotent (post )?api/i, "library-api"),
  L(/\benums?\b|pojo|record class|immutable (class|objects)|value objects?|sealed classes/i, "modelling-data"),
  L(/unit test|junit|mockito|mock vs stub|test doubles?|write just enough tests/i, "testability"),
  L(/code smells?|refactor/i, "smells-refactoring"),
  L(/\bmvc\b|layered architecture|hexagonal|clean architecture|repository pattern/i, "code-layers"),
  // concurrency
  L(/multithreading (basics|in java|introduction)|introduction to multithreading|process vs thread|threads?,? process|thread (creation|lifecycle|methods)|thread vs runnable|create threads?|daemon thread|cpu, core, program|how jvm h[a]?ndles multithreading|concurrency (&|and) multithreading/i, "threads-basics"),
  L(/race condition|thread safety|synchroniz(ed|ation)|problems in multithreading|monitor locks/i, "race-conditions"),
  L(/volatile|memory model|visibility, ordering/i, "memory-visibility"),
  L(/reentrant ?lock|read ?write ?lock|stamped ?lock|java locks|locks and condition|lock'?s?'? fairness|monitor locks/i, "locks"),
  L(/wait\(\)|notify|inter[- ]?thread communication|thread communication|locks and condition/i, "condition-variables"),
  L(/deadlock/i, "deadlock"),
  L(/atomic|compare[- ]and[- ]swap|\bcas\b|lock[- ]free/i, "atomics-cas"),
  L(/producer[- ]consumer|blocking ?queue|bounded buffer|multi[- ]threaded message queue|pub[- ]?sub model like kafka/i, "producer-consumer"),
  L(/semaphore|count ?down ?latch|cyclic ?barrier|phaser/i, "sync-primitives"),
  L(/thread ?pools?|executor|threadpoolexecutor|fork ?join|work ?stealing|future and callable|cachedthreadpool|fixedthreadpool/i, "thread-pools"),
  L(/concurrent ?hash ?map|concurrent ?skip ?list|copy ?on ?write|concurrent collections|hashtable explained/i, "concurrent-collections"),
  L(/completable ?future|virtual ?threads?|async(hronous)? (programming|await)|event loop|threadlocal/i, "async-virtual-threads"),
  L(/scheduled ?thread ?pool|scheduled ?executor|\bscheduler\b|cron job|fixed ?rate|fixed ?delay|timing wheel/i, "timers-scheduling"),
  L(/print (n|1 to n) numbers via 2 threads|odd[- ]even (using )?threads|dining philosophers|print in order|\bh2o\b|fizz ?buzz multithreaded/i, "concurrency-puzzles"),
];

/** LLD "design X" videos → LLD design questions (always shown on the design page). */
export const LLD_DESIGNS: ConceptRule[] = ([
  [/parking lot/i, "d-lld-parking-lot"],
  [/elevator/i, "d-lld-elevator"],
  [/vending machine/i, "d-lld-vending-machine"],
  [/splitwise|expense sharing/i, "d-lld-splitwise"],
  [/lru cache|low level design of cache|multi level cache|cache\| low level|design (a )?cache/i, "d-lld-lru-concurrent"],
  [/rate limiter/i, "d-lld-rate-limiter-lld"],
  [/logging (system|framework)|design logging|distributed logging|logger/i, "d-lld-logger"],
  [/file system/i, "d-lld-file-system"],
  [/pub[- ]?sub|message queue like kafka|messaging queue/i, "d-lld-pub-sub"],
  [/tic[- ]?tac[- ]?toe|chess|battleship|board game|snake (and|&) food|snake game/i, "d-lld-board-game"],
  [/text editor|undo,? redo|word processor/i, "d-lld-text-editor"],
  [/key[- ]value store/i, "d-lld-kv-transactions"],
  [/meeting (scheduler|room)|calendar/i, "d-lld-meeting-scheduler"],
  [/task scheduler|job scheduler|distributed scheduler/i, "d-lld-task-scheduler-lld"],
  [/circuit breaker|retry pattern|bulkhead|fault tolerance/i, "d-lld-resilient-client"],
  [/library management/i, "d-lld-library"],
  [/bookmyshow|movie ticket|ticket booking|booking system/i, "d-lld-movie-booking"],
  [/hotel (management|booking|reservation)/i, "d-lld-hotel-booking"],
  [/\batm\b/i, "d-lld-atm"],
  [/snake (and|&|n) ladder/i, "d-lld-snake-ladder"],
  [/car rental|zoomcar/i, "d-lld-car-rental"],
  [/auction/i, "d-lld-auction"],
  [/coupons?.*cart|shopping cart/i, "d-lld-cart-coupons"],
  [/payment gateway|payments app/i, "d-lld-payment-gateway"],
  [/spreadsheet|excel/i, "d-lld-spreadsheet"],
  [/deck of cards|blackjack|card game/i, "d-lld-card-game"],
  [/stack ?overflow|q ?& ?a (site|platform)/i, "d-lld-qa-site"],
  [/(uber|ola|cab|taxi).*(low level|lld)|(low level|lld).*(uber|ola|cab|taxi)/i, "d-lld-ride-matching"],
  [/web crawler/i, "d-lld-web-crawler-mt"],
  [/connection pool/i, "d-lld-connection-pool"],
  [/notify[- ]?me|notification (system|service)/i, "d-lld-notification"],
  [/inventory management|inventory system/i, "d-lld-inventory"],
] as ConceptRule[]);

// ───────── AI (req3 AI pass): channels with area "ai" ─────────
/** AI-channel titles that are never study material: news, demos, product tours, course promos, career talk. */
export const AI_SKIP = /\bml news\b|\bai buzz\b|\bnews\b|\bdemo\b|\bunboxing|\bmerch\b|song|lyric|bloopers|behind the scenes|course review|student feedback|\budemy\b|bootcamp|specialisation|specialization|new course|course launch|enrol|enroll|admission|discount|coupon|job|career|resume|salary|cracked|offer|hiring|interview with|fireside|human stories|podcast|webinar|info(rmation)? session|our learners|is here\b|is lit\b|better than|vs (chatgpt|gemini|claude)|hands on with|first look|released|announc|launch(es|ed)?\b|trailer|welcome to|keynote|i\/o 20|supercharges|customer stor|(task|week) \d+ solutions|paid (session|recording)|sql\b|javascript|\bexcel\b|power bi|tableau/i;
/** Specific AI topics only: titles must name the concept, not just "AI". */
const A = (re: RegExp, to: string) => [re, to] as ConceptRule;
export const AI_CONCEPTS: ConceptRule[] = [
  // foundations
  A(/history of (ai|artificial intelligence|deep learning|neural networks)|alexnet moment|perceptron (history|1958)|ai winter/i, "ai-history"),
  A(/essence of linear algebra|linear algebra (for|in) (ml|machine learning|deep learning)|matrix (algebra|math|multiplication)|eigenvectors?|eigenvalues?|singular value decomposition|\bsvd\b|dot product|vectors? (and|&) (matrices|spaces)|linear transformations?|determinant|change of basis|cramer'?s rule/i, "linear-algebra-ml"),
  A(/essence of calculus|derivatives?\b|chain rule|partial derivative|gradient (vector|of a function)|jacobian|hessian|taylor (series|polynomial)|calculus (for|in) (ml|machine learning|deep learning)/i, "calculus-gradients"),
  A(/probability (distribution|for ml|for machine learning)|bayes'? theorem|conditional probabilit|maximum likelihood|\bmle\b|likelihood vs probability|normal distribution|gaussian distribution|binomial distribution|poisson distribution|entropy|cross[- ]entropy|kl divergence|information theory|expected value|random variables?/i, "probability-ml"),
  A(/hypothesis test|\bp[- ]values?|p-hacking|t[- ]test|chi[- ]square|\banova\b|confidence intervals?|central limit theorem|standard error|false discovery|statistical (power|significance)|bootstrap(ping)?\b|z[- ]test|sample size|mean, variance|variance and standard deviation/i, "statistics-tests"),
  A(/what is machine learning|types of machine learning|supervised (vs|and) unsupervised|introduction to machine learning|machine learning (basics|for beginners|explained)|online (machine learning|ml) vs offline|batch vs online learning/i, "ml-framing"),
  A(/bias[- ]variance|overfitting|underfitting|generali[sz]ation (error|gap)|double descent/i, "bias-variance"),
  A(/cross[- ]validation|train[- ]test split|k[- ]fold|data leakage|validation set|holdout/i, "validation-leakage"),
  A(/loss functions?|mean squared error|\bmse\b|hinge loss|huber loss|log loss|cost function/i, "loss-functions"),
  A(/regulari[sz]ation|ridge regression|lasso regression|elastic ?net|\bl1\b.*\bl2\b|weight decay|early stopping/i, "regularisation"),
  A(/data (collection|labell?ing|annotation)|labell?ing (data|tools)|sampling (techniques|methods|bias)|stratified sampling|weak supervision|active learning|synthetic data/i, "data-labels"),
  A(/imbalanced (data|dataset|classes)|class imbalance|\bsmote\b|oversampling|undersampling/i, "class-imbalance"),
  A(/feature (engineering|scaling|construction|splitting|selection|extraction|store)|one[- ]hot encod|label encod|target encod|standardi[sz]ation|normali[sz]ation (vs|and) standardi|handling missing (values|data)|outliers?\b|exploratory data analysis|\beda\b|training[- ]serving skew/i, "feature-engineering"),
  // classic models
  A(/linear regression|least squares|gradient descent (for|in) linear|polynomial regression|r[- ]squared/i, "linear-regression"),
  A(/logistic regression|softmax regression|sigmoid function|odds ratio|log[- ]odds/i, "logistic-regression"),
  A(/decision trees?|classification trees?|regression trees?|random forests?|\bbagging\b|gini (index|impurity)|information gain|entropy and information gain/i, "decision-trees"),
  A(/gradient boost|xgboost|lightgbm|catboost|adaboost|\bboosting\b|\bgbdt\b|\bgbm\b/i, "gradient-boosting"),
  A(/support vector|\bsvms?\b|kernel trick|rbf kernel|k[- ]nearest|\bknn\b|naive bayes/i, "svm-knn-bayes"),
  A(/k[- ]means|clustering|dbscan|hierarchical cluster|gaussian mixture|\bgmms?\b|principal component|\bpca\b|t-?sne|\bumap\b|dimensionality reduction|expectation[- ]maximi[sz]ation|latent dirichlet|\blda\b/i, "clustering-pca"),
  // metrics
  A(/confusion matrix|precision (and|&|vs) recall|f1[- ]score|\broc\b|\bauc\b|sensitivity and specificity|calibration (curve|plot)|threshold (tuning|moving)/i, "classification-metrics"),
  A(/ranking metrics|\bndcg\b|mean average precision|\bmrr\b|precision@k|recall@k/i, "ranking-metrics"),
  A(/regression metrics|\bmae\b|\brmse\b|\bmape\b|r2 score|adjusted r/i, "regression-business-metrics"),
  A(/a\/b test|ab test|online experiment|bandits?\b|thompson sampling|multi[- ]armed/i, "ab-testing-ml"),
  // neural nets
  A(/neural networks? (demystified|explained|from scratch|part|basics|clearly|introduction|intro)|what is a neural network|perceptron|activation functions?|\brelu\b|\bgelu\b|swiglu|universal approximation|forward propagation|multi[- ]?layer perceptron|\bmlp\b|how neural networks (learn|bend)|deep learning chapter 1/i, "mlp-activations"),
  A(/backprop|back[- ]propagation|micrograd|autograd engine|backprop ninja|gradient descent, how neural networks learn|what is backpropagation really doing|softmax derivative/i, "backpropagation"),
  A(/optimi[sz]ers?\b|stochastic gradient descent|\bsgd\b|sgd with momentum|momentum (optimi[sz]er|in (sgd|gradient descent|deep learning))|\badam\b|adagrad|rmsprop|learning rate (schedul|decay|warm)|mini[- ]batch gradient/i, "optimisers"),
  A(/weight initiali[sz]ation|xavier|he initiali|batch ?norm|layer ?norm|rms ?norm|normali[sz]ation layers?|residual (connection|network)|skip connection|vanishing gradient|exploding gradient|activations (&|and) gradients/i, "init-normalisation"),
  A(/dropout|debugging (neural|deep|training)|training (tips|tricks|recipe)|recipe for training|data augmentation/i, "training-debugging"),
  A(/pytorch (tensors?|for beginners|basics|tutorial|crash course)|tensors? in pytorch|autograd|broadcasting|introduction to pytorch/i, "tensors-autograd"),
  A(/training loop|pytorch (training|dataloader|dataset)|dataloader|nn\.module|torch\.nn/i, "training-loop"),
  A(/mixed precision|\bamp\b|\bfp16\b|\bbf16\b|gpu (memory|performance|programming)|\bcuda\b|triton|torch\.compile|kernel fusion|flops/i, "pytorch-performance"),
  // CNN, RNN
  A(/convolution(al)?\b|\bcnns?\b|padding and stride|pooling layer|feature maps?|kernels? and filters?/i, "convolution-basics"),
  A(/\blenet\b|\balexnet\b|\bvgg\b|\bresnet\b|inception (net|v\d)|efficientnet|mobilenet|cnn architectures|image classification models/i, "cnn-architectures"),
  A(/object detection|\byolo\b|r-?cnn|faster r-cnn|segmentation|u-?net|\bnms\b|non[- ]max|intersection over union|\biou\b|anchor boxes|segment anything/i, "detection-segmentation"),
  A(/recurrent neural|\brnns?\b|\blstms?\b|\bgrus?\b|long short[- ]term memory|backpropagation through time|sequence models?/i, "rnn-lstm"),
  A(/seq2seq|sequence[- ]to[- ]sequence|encoder[- ]decoder (architecture|model)|bahdanau|luong attention|beam search|attention mechanism (in|for) (rnn|seq|nlp)/i, "seq2seq-attention"),
  // embeddings & recsys
  A(/word2vec|word embeddings?|\bglove\b|skip[- ]gram|\bcbow\b|fasttext|what (are|is an?) embeddings?/i, "word2vec"),
  A(/contrastive (learning|loss)|sentence[- ]?(bert|transformers|embeddings)|\bsimclr\b|triplet loss|siamese networks?|infonce/i, "contrastive-embeddings"),
  A(/cosine similarity|embedding (similarity|dimensions?|models? (explained|comparison))|matryoshka|semantic similarity/i, "embedding-similarity"),
  A(/collaborative filtering|matrix factori[sz]ation|recommend(er|ation) systems?|content[- ]based filtering/i, "collaborative-filtering"),
  A(/two[- ]tower|retrieval (and|&) ranking|candidate generation|youtube recommendations?/i, "two-tower-retrieval"),
  A(/learning to rank|click[- ]through (rate|prediction)|\bctr\b prediction|wide (&|and) deep|\bdlrm\b|ranking models?/i, "ranking-models"),
  A(/cold start|exploration (vs|and) exploitation|position bias|feedback loops? (in|of) recommend|filter bubble/i, "recsys-problems"),
  // LLM foundations
  A(/tokeni[sz](er|ation)|byte[- ]pair|\bbpe\b|wordpiece|sentencepiece|gpt tokenizer/i, "bpe-wordpiece"),
  A(/self[- ]attention|attention in transformers|keys?, quer(y|ies),? (and )?values?|scaled dot[- ]product|attention is all you need|query, key,? value/i, "self-attention"),
  A(/multi[- ]head attention|transformer (block|architecture|explained|neural network|model explanation|from scratch)|coding a transformer|let'?s build gpt|matrix math behind transformer|how transformers work|transformers?, explained|transformers \(how llms work\)/i, "transformer-block"),
  A(/positional (encoding|embedding)|rotary|\brope\b|alibi/i, "positional-encodings"),
  A(/\bbert\b|encoder[- ]only|decoder[- ]only|\bt5\b|\bgpt[- ]?[1-4]?\b (architecture|explained|from scratch)|reproduce gpt|llama (explained|from scratch|2 from scratch)|coding llama/i, "transformer-families"),
  A(/flash ?attention|grouped[- ]query|multi[- ]query attention|\bgqa\b|\bmqa\b|sliding window attention|long[- ]?context|longnet|linear attention|sparse attention|ring attention|mamba|state space models?|\bs4\b/i, "efficient-attention"),
  A(/mixture of experts|\bmoe\b|mixtral|switch transformer|sparse experts/i, "mixture-of-experts"),
  A(/pre[- ]?training data|data (curation|filtering|deduplication) for llms|common crawl|the pile|fineweb/i, "pretraining-data"),
  A(/scaling laws?|chinchilla|compute[- ]optimal|emergent abilities/i, "scaling-laws"),
  A(/(training|activation) memory|gradient checkpointing|activation checkpointing|memory (of|for) (training|llm)/i, "training-memory"),
  A(/distributed (data parallel|training)|\bddp\b|\bfsdp\b|\bzero\b (optimi|stage)|deepspeed|tensor parallel|pipeline parallel|model parallel|megatron/i, "distributed-training"),
  A(/supervised fine[- ]?tuning|\bsft\b|instruction (tuning|following)|chat templates?/i, "sft-chat"),
  A(/\brlhf\b|reinforcement learning from human feedback|reward models?|\bppo\b|proximal policy/i, "rlhf-ppo"),
  A(/\bdpo\b|direct preference|preference optimi[sz]ation|\borpo\b|\bkto\b|bradley[- ]terry/i, "dpo-preferences"),
  A(/chain[- ]of[- ]thought|\bcot\b prompting|test[- ]time (compute|scaling)|reasoning models?|thinking models?|self[- ]consistency|tree of thoughts/i, "chain-of-thought"),
  A(/\bgrpo\b|reinforcement learning (for|with) (reasoning|verifiable)|verifiable rewards|process reward|deepseek[- ]?r1|o1 (explained|reasoning)/i, "reasoning-rl"),
  A(/fine[- ]?tun(e|ing) (llms?|large language|bert|gpt|llama|mistral|gemma)|peft|parameter[- ]efficient|full fine[- ]?tuning|adapters? (layers|tuning)|prefix tuning|prompt tuning/i, "peft-vs-full"),
  A(/\blora\b|\bqlora\b|low[- ]rank adaptation/i, "lora-qlora"),
  A(/knowledge distillation|distil(l)?ing (a )?(model|llm)|teacher[- ]student|distilbert/i, "distillation"),
  A(/sampling (strategies|methods) (for|in) llm|top[- ]?[kp] sampling|nucleus sampling|temperature (in|of) llms?|greedy decoding|decoding strategies/i, "sampling-strategies"),
  A(/structured output|json mode|constrained (decoding|generation)|function calling|tool calling|pydantic (ai|output)|outlines library/i, "structured-output"),
  A(/speculative decoding|draft model|medusa/i, "speculative-decoding"),
  A(/kv[- ]?cache|key[- ]value cache/i, "kv-cache"),
  A(/\bvllm\b|paged ?attention|continuous batching|llm (serving|inference) (engine|server|optimization)|tensorrt[- ]llm|\btgi\b|text generation inference|\bsglang\b/i, "llm-serving-engines"),
  A(/quanti[sz]ation|\bint8\b|\bint4\b|\bgptq\b|\bawq\b|\bgguf\b|\bfp8\b|1[- ]bit llm|bitnet/i, "quantization"),
  A(/llm (latency|cost|throughput|inference cost)|tokens per second|time to first token|inference (optimi[sz]ation|at scale)|cost of (running|serving) llms/i, "latency-cost"),
  // applications
  A(/prompt engineering|prompting (techniques|guide|101|tips)|few[- ]shot prompt|zero[- ]shot prompt|system prompts?|role prompting/i, "prompt-patterns"),
  A(/prompt (versioning|management|testing|evaluation)|prompts in production|promptops|llmops/i, "prompts-production"),
  A(/context (window|engineering|length)|lost in the middle|context compression|long prompts?/i, "context-window"),
  A(/memory (for|in) (llm|agents?|chatbots?)|conversational memory|chat history|long[- ]term memory|mem0|langgraph memory/i, "assistant-memory"),
  A(/\bhnsw\b|approximate nearest|\bann\b (index|search)|\bfaiss\b|\bivf\b|product quantization|\bscann\b|vector (search|index(ing)?) (explained|algorithms)/i, "ann-indexes"),
  A(/vector (database|db|store)s?|pinecone|chroma ?db|weaviate|milvus|qdrant|pgvector|hybrid search|\bbm25\b/i, "vector-db-production"),
  A(/\brag\b|retrieval[- ]augmented|chat with (your|multiple)? ?(pdf|docs?|documents)|document q ?&? ?a|chunking (strateg|methods)/i, "rag-pipeline"),
  A(/re-?rank(ing|er)|cross[- ]encoder|query (rewriting|expansion|transformation)|\bhyde\b|advanced retrieval/i, "retrieval-quality"),
  A(/advanced rag|agentic rag|graph ?rag|corrective rag|self[- ]rag|adaptive rag|multimodal rag|knowledge graph (rag|and llm)/i, "advanced-rag"),
  A(/rag (evaluation|eval|metrics)|ragas|evaluating rag/i, "rag-evaluation"),
  A(/knowledge graphs?/i, "ai-kg-rag-case"),
  A(/ai agents?|agentic ai|\breact\b (agent|prompting)|tool use|langchain agents?|crewai|autogen|langgraph|build(ing)? (an? )?agents?|what are agents/i, "agent-loop-tools"),
  A(/agent (planning|memory|reflection)|plan[- ]and[- ]execute|reflexion|self[- ]reflection|task decomposition/i, "agent-planning-memory"),
  A(/multi[- ]agent|agent orchestration|supervisor agent|swarm of agents|agent[- ]to[- ]agent|\ba2a\b/i, "multi-agent"),
  A(/agent (evals?|evaluation|reliability|safety|security|sandbox|permissions)|agentops|guardrails (for|with) (ai )?agents|human[- ]in[- ]the[- ]loop/i, "agent-reliability"),
  A(/\bmcp\b|model context protocol/i, "ai-mcp"),
  A(/vision transformers?|\bvit\b|\bclip\b|siglip|image embeddings?/i, "vit-clip"),
  A(/speech (recognition|to text|synthesis)|text[- ]to[- ]speech|\btts\b|\basr\b|whisper (model|explained)|wav2vec|spectrogram|audio (models?|deep learning)|voice (ai|agents?)/i, "speech-models"),
  A(/multimodal (llms?|models?|language models?)|vision[- ]language|\bvlms?\b|\bllava\b|gemini (vision|multimodal)|image (captioning|understanding)/i, "multimodal-llms"),
  A(/\bgans?\b|generative adversarial|\bvaes?\b|variational auto[- ]?encoder|auto[- ]?encoders?|\belbo\b/i, "gans-vaes"),
  A(/diffusion models?|stable diffusion|denoising diffusion|\bddpm\b|latent diffusion|classifier[- ]free guidance|flow matching|text[- ]to[- ]image|\bdall-?e\b|imagen|midjourney/i, "diffusion-models"),
  A(/llm (evaluation|eval|benchmarks?)|evaluat(e|ing) llms?|llm[- ]as[- ]a?[- ]?judge|benchmarking|\bmmlu\b|chatbot arena|perplexity metric/i, "llm-eval-methods"),
  A(/eval(uation)? pipelines?|evals? (for|in) production|golden (dataset|set)|regression tests? for llm|observability (for|of) llm|langsmith|langfuse/i, "eval-pipelines"),
  A(/prompt injection|jailbreak|llm security|adversarial (prompts?|attacks? on llm)|red[- ]?teaming|ai virus/i, "prompt-injection"),
  A(/hallucinat|guardrails|grounding|fact[- ]?check(ing)? llm|nemo guardrails|content moderation/i, "hallucination-guardrails"),
  A(/fairness|bias in (ai|machine learning|ml)|responsible ai|differential privacy|federated learning|model cards?|ai ethics|explainab(le|ility)|interpretab(le|ility)|\bshap\b|\blime\b/i, "fairness-privacy"),
  A(/deploy(ing)? (a |an )?(ml|machine learning|deep learning) model|model (serving|deployment)|\bonnx\b|tensorflow serving|torchserve|triton inference|on[- ]device (ml|ai)|edge (ai|ml)|bentoml|flask (api|app) (for|ml)|fastapi.*(model|ml)/i, "model-serving"),
  A(/model monitoring|data drift|concept drift|model drift|retraining (strateg|pipeline)|evidently/i, "monitoring-drift"),
  A(/\bmlops\b|ml pipelines?|\bmlflow\b|kubeflow|\btfx\b|vertex ai pipelines|feature stores?|\bdvc\b|experiment tracking|weights (&|and) biases|end to end (ml|machine learning) project/i, "ml-pipelines"),
  A(/ml system design|machine learning system design|ml design interview|design (a|an) (ml|machine learning)|how (uber|netflix|airbnb|spotify|youtube|tiktok|linkedin|instagram|pinterest|doordash) uses (machine learning|ml|ai)|machine learning case study/i, "ml-design-framework"),
  A(/genai system design|llm system design|design (a|an) (llm|genai|chatgpt)|designing llm (apps|applications|systems)/i, "genai-design-framework"),
  A(/ml coding (interview|round)|machine learning coding interview|implement .* from scratch|from scratch in (python|numpy|pytorch)/i, "ml-coding-round"),
  A(/alphago|alphafold|alphazero|alphacode|alphageometry|gemini (paper|technical report|architecture)|\bpalm\b|lamda|google brain|deepmind (lecture|x ucl)/i, "ai-at-google"),
];

// ───────────── Interview Craft (req3 Craft pass) ─────────────
// Career and interview-process videos appear across many channels, so these rules run for every channel.
// At most 3 Craft pages per video; product demos, tutorials and problem walkthroughs are skipped.
const C = (re: RegExp, to: string) => [re, to] as ConceptRule;
export const CRAFT_SKIP = /\bpip (freeze|install)|data science interview questions?|announcing|leetcode \d|\bdp\b|dynamic programming|binary tree|linked list|spring boot|design pattern|\blld\b|low level design|tutorial|course #|full course|playlist|explained in|chat feature|agent chats/i;
/**
 * Company rules (req3 Craft part 2): a company name followed within three words by an interview, hiring or culture word,
 * or "cracked / joined / offer from / interview at" just before the name. Titles about system design, LLD/HLD or LeetCode
 * are left to the concept rules, so design walkthroughs that mention a company keep their HLD and LLD pages.
 */
const CO_WORDS = "interview(?:s|ing)?|hiring|hired|recruit(?:ing|ment)?|culture|behaviou?ral|offer|rounds?|loop|bar raiser|values|principles|questions";
const CO = (name: string, to: string, words = CO_WORDS, flags = "i") => {
  const pre = words === CO_WORDS ? `|.*\\b(?:cracked|cracking|survived|joined|joining|hired by|offers? from|interview(?:ed|ing) at|job at)\\b[^|]{0,30}\\b(?:${name})\\b` : "";
  return C(new RegExp(`^(?!.*(?:system design|design (?:a|an|the)\\b|leetcode|\\blld\\b|\\bhld\\b|low level|high level|interview question(?!s)|\\bbs-\\d|search in|\\bgrid\\b|sub(?:array|string|sequence)|\\bmatrix\\b|\\barray\\b|code ?jam|kick ?start|contest))(?:.*\\b(?:${name})(?:'?s)?\\s+(?:(?!design|coding)[\\w&-]+[:,]?\\s+){0,3}(?:${words})\\b${pre})`, flags), to);
};
const CO_RULES: ConceptRule[] = [
  CO("google", "google-googleyness", "googl[ey]+ness|leadership|behaviou?ral"),
  C(/googl[ey]+ness/i, "google-googleyness"),
  CO("google", "google-process"),
  C(/amazon.{0,40}leadership principles?|leadership principles?.{0,40}amazon|amazon (bar raiser|lp)s?\b/i, "amazon-lps"),
  CO("amazon", "amazon-lps", "behaviou?ral|leadership|bar raiser|questions|principles"),
  CO("amazon|aws", "amazon-process"),
  CO("meta|facebook", "meta-behavioural-offers", "behaviou?ral|questions|culture|values"),
  CO("meta|facebook", "meta-process"),
  CO("microsoft", "microsoft-culture-ml", "behaviou?ral|questions|culture|growth mindset|ai"),
  CO("microsoft", "microsoft-process"),
  CO("apple", "apple-rounds", "behaviou?ral|questions|principles|interviews?"),
  CO("apple", "apple-process"),
  CO("netflix", "netflix-culture", "culture|behaviou?ral|questions|values"),
  CO("netflix", "netflix-process"),
  CO("uber", "uber-process"),
  CO("adobe", "adobe-guide"), CO("intuit", "intuit-guide"),
  CO("goldman(?: sachs)?", "goldman-process"), CO("morgan stanley", "morgan-stanley-process"), CO("d\\.? ?e\\.? shaw", "deshaw-process"),
  CO("nvidia", "nvidia-guide"), CO("linkedin", "linkedin-guide", "interviews?|hiring|engineer(?:ing)? interview|culture"),
  CO("salesforce", "salesforce-guide"), CO("oracle|oci", "oracle-guide"), CO("atlassian", "atlassian-guide"),
  CO("walmart", "walmart-guide"), CO("qualcomm", "qualcomm-guide"), CO("broadcom|vmware", "broadcom-guide"),
  CO("stripe", "stripe-guide"), CO("databricks", "databricks-guide"), CO("airbnb", "airbnb-guide"),
  CO("coinbase", "coinbase-guide"), CO("snowflake", "snowflake-guide"), CO("rubrik", "rubrik-guide"),
  CO("rippling|glean", "rippling-guide"), CO("openai", "openai-guide"), CO("anthropic", "anthropic-guide"),
  CO("flipkart", "flipkart-guide"), CO("phonepe", "phonepe-guide"), CO("razorpay", "razorpay-guide"),
  CO("swiggy", "swiggy-guide"), CO("zomato|blinkit", "zomato-guide"), CO("meesho", "meesho-guide"),
  CO("CRED", "cred-guide", "Interview(?:s)?|interview(?:s)?|Hiring|hiring|Offer|offer|Rounds?|rounds?", ""),
  CO("groww|zepto|dream11|juspay", "india-startups-guide"), CO("sarvam", "india-ai-labs"),
  CO("jane street", "jane-street-guide"), CO("citadel", "citadel-guide"), CO("optiver", "optiver-guide"),
  CO("tower research", "tower-guide"), CO("graviton", "graviton-guide"), CO("quadeye", "quadeye-guide"),
  CO("hudson river(?: trading)?|hrt", "hrt-guide"), CO("two sigma", "two-sigma-guide"),
  CO("imc|alphagrep|squarepoint|millennium|jump trading", "trading-more-firms"),
  C(/\b(hft|high[- ]frequency trading|quant(itative)? (firm|developer|trading firm)|trading firms?)\b.{0,40}\binterviews?\b/i, "trading-loops"),
];
export const CRAFT_CONCEPTS: ConceptRule[] = [
  ...CO_RULES,
  C(/(software|sde|swe|engineering|tech|google|amazon|meta|microsoft|faang) (hiring|interview) process|what happens inside a .*interview|hiring committee|how (google|amazon|meta|microsoft) hires/i, "hiring-pipeline"),
  C(/\b(sde|swe) ?(i{1,3}|[123])\b.*\b(vs|to|level)|levels? (at|in) (google|amazon|meta|microsoft|big tech)|down[- ]?level(l?ing|ed)?|engineering levels/i, "level-map"),
  C(/\bresume (tips|mistakes|review|building|template|writing|that)|\bcv tips|resume (for|that got)|best resume|good resume|resume.*shortlist|shortlisted.*resume|ats[- ]friendly/i, "resume"),
  C(/referral|cold (message|msg|email|outreach)|linkedin (outreach|message|cold)/i, "referrals-outreach"),
  C(/how (i|to) (prepare|prep) for (coding |tech |technical |sde |faang |product[- ]based )?(interviews?|faang|google|amazon|meta|microsoft|placements?|sde)|(interview|sde\d?) preparation (strategy|plan|roadmap)|interview prep(aration)? (plan|roadmap|strategy|guide)|study plan for (faang|interviews?)|how (i|to) crack(ed)? (google|amazon|meta|microsoft|faang|product)/i, "prep-timeline"),
  C(/online assessment|\boa\b (round|questions)|hackerrank test|codesignal/i, "online-assessments"),
  C(/coding interview (tips|mistakes|framework|strategy|advice)|how to (ace|pass|approach|solve) (a |the |any |your )?coding interview|think(ing)? out loud/i, "coding-out-loud"),
  C(/how to (prepare for|ace|pass|answer) (a |the |any |your )?system design interview|system design interview (tips|framework|mistakes|guide)|delivery framework/i, "design-round-craft"),
  C(/machine coding (round|interview)/i, "lld-machine-coding"),
  C(/(machine learning|\bml\b|deep learning) (engineer )?interviews? (tips|prep|preparation|guide|process)|ml (engineer )?interview prep|ml system design interview (tips|guide|framework)/i, "ml-rounds"),
  C(/\bai (in|during) (job )?interviews?|cheat(ing)? (in|on|with ai in) (coding )?interviews?|in[- ]person interviews?|ai[- ](assisted|enabled) (coding )?interview/i, "ai-tools-policy"),
  C(/behaviou?ral interview|tell me about yourself|star (method|technique|format)|leadership principles?|googleyness/i, "star-stories"),
  C(/conflict with (your|a) (manager|colleague|teammate)|tell me about a time|biggest weakness|why (do you want to|should we hire)/i, "common-prompts"),
  C(/career gaps?|employment gaps?|after (getting |being )?laid[- ]?off|after (a )?layoff|got fired|performance improvement plan/i, "awkward-questions"),
  C(/interview (anxiety|nerves|stress)|nervous (in|during|before) (an |the )?interviews?|fear of interviews?|blank (in|during) (an |the )?interview/i, "nerves-energy"),
  C(/questions to ask (at the end|your interviewer|the interviewer|in an interview)/i, "closing-questions"),
  C(/rejected (by|from|at|in)|interview rejection|failed (my|the) (google|amazon|meta|microsoft) interview/i, "interviewer-variance"),
  C(/salary (structure|breakdown|slip)|\bctc\b|in[- ]hand salary|offer letter|\brsus?\b|\besops?\b|stock options/i, "offer-anatomy"),
  C(/(offer|salary) negotiat|negotiat(e|ing|ion) (your |an |the )?(offer|salary|job)|counter[- ]?offer|rules for offer/i, "negotiation"),
  C(/notice period|notice buy ?out|serving notice|relieving letter|background (verification|check)/i, "india-offer-norms"),
  C(/(product|service)[- ]based (vs|or|company)|which offer|startup vs (big|mnc|faang)|faang vs|junior makes|should i (quit|switch|join)/i, "comparing-offers"),
];

/** Broader Craft rules, applied only to the Craft-only channels (their uploads are all about interviewing and careers). */
export const CRAFT_CHANNEL_CONCEPTS: ConceptRule[] = [
  C(/story banks?|star (answers?|overhaul|method)|fix your star|behaviou?ral (question|loop|round|interview)|stop rambling|rambling|speak like|communication skills|selling yourself|sell yourself|5th grader|write your answers/i, "star-stories"),
  C(/trick questions|questions that get you stuck|top \d+ (interview )?questions|hardest behaviou?ral questions|most common .*questions|hypothetical (questions?|answers?|interview)|q ?& ?a|question (&|and) answer|interview question/i, "common-prompts"),
  C(/palantir|(compar|across|different) (compan|firm)|company values|values (of|at) (big tech|faang)/i, "values-map"),
  C(/senior (candidates|interview loops?|interviews?|roles?)|directors? (&|and) senior managers|over-?qualified|skip lead|leadership interviews?/i, "senior-behavioural"),
  C(/rejection (email|reasons)|why did they reject|candidates (secretly )?fail|why you fail|can'?t pass (your )?(job )?interviews|serial losers|interviews aren'?t fair|went well\. but|great candidates fail|hard to pass interviews/i, "interviewer-variance"),
  C(/read (your|the) interviewer|interviewer'?s agenda|disinterested interviewer|underestimate your interviewer|win the panel/i, "difficult-interviewers"),
  C(/anxiety|emotions in (job )?interviews|pressure cooker|stress or pressure|right before an interview|focus on your upcoming/i, "nerves-energy"),
  C(/questions for them|golden questions|asking questions during an interview|stay in touch after (job )?rejection|after (job )?rejection/i, "closing-questions"),
  C(/\bai\b.*\binterviews?\b|\binterviews?\b.*\bai\b|chatgpt (interview|advice)|cheat(ing)? in .*interviews|use ai to speed up/i, "ai-tools-policy"),
  C(/layoffs?|laid off|topics to never touch|things to hide|never get personal|flight risk|job hoppers?|toxic candidates/i, "awkward-questions"),
  C(/linkedin profile|stop applying to hundreds|get a new job|easiest way to network|networking|cold (email|message)|referral/i, "referrals-outreach"),
  C(/resume|\bcv\b|ats\b/i, "resume"),
  C(/job offer|compensation (model|package)|refresher stocks?|salary|negotiat/i, "negotiation"),
  C(/how many hours|interview prep checklist|get good at interviewing|prepare .* in \d+ days|interview in 48 hours|preparing the wrong interview|interview prep/i, "prep-timeline"),
  C(/on camera|body language|use your hands|visuals in a job interview/i, "onsite-logistics"),
  C(/internal transfer|30, 60, 90 day plan|first 90 days/i, "comparing-offers"),
];
