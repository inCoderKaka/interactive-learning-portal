/**
 * Free sites where the idea of a page can be seen moving, by page id: [address, what you do there, who made it].
 * Every address was opened on 2026-12-24. Only links that match the page's own subject belong here.
 */
export type SeeIt = [url: string, does: string, by: string];
const V = "VisuAlgo", M = "MLU-Explain", G = "David Galles, USFCA", W = "Sam Rose", P = "Polo Club, Georgia Tech", B = "Seeing Theory, Brown University";
const v = (p: string, does: string): SeeIt => [`https://visualgo.net/en/${p}`, does, V], m = (p: string, does: string): SeeIt => [`https://mlu-explain.github.io/${p}/`, does, M], g = (p: string, does: string): SeeIt => [`https://www.cs.usfca.edu/~galles/visualization/${p}.html`, does, G], w = (p: string, does: string): SeeIt => [`https://samwho.dev/${p}/`, does, W], b = (p: string, does: string): SeeIt => [`https://seeing-theory.brown.edu/${p}/index.html`, does, B];

const LLM: SeeIt = ["https://bbycroft.net/llm", "Fly through a small language model in 3D while it sorts letters", "Brendan Bycroft"], TRANSFORMER: SeeIt = ["https://poloclub.github.io/transformer-explainer/", "Type a sentence and follow it through a real GPT-2", P], PLAY: SeeIt = ["https://playground.tensorflow.org/", "Build a small network and watch it learn a shape", "TensorFlow"], RAFT: SeeIt = ["https://thesecretlivesofdata.com/raft/", "Watch servers elect a leader and copy a log, step by step", "The Secret Lives of Data"];

export const SEE_IT: Record<string, SeeIt[]> = {
  // coding
  recurrences: [v("recursion", "Type a recursive function and see its call tree")],
  "hash-tables": [v("hashtable", "Add keys and watch them collide and move"), g("ClosedHash", "Compare ways to find a free slot")],
  "ll-basics": [v("list", "Insert and remove nodes, pointer by pointer")],
  "bst-ops": [v("bst", "Insert, search and delete in a search tree")],
  "balanced-bst": [g("AVLtree", "Add numbers and watch the tree rotate"), g("RedBlack", "The same with red and black nodes")],
  "trie-basics": [g("Trie", "Add words letter by letter")],
  "heap-internals": [v("heap", "Watch values rise and sink in a heap")],
  "graph-representations": [v("dfsbfs", "Draw your own graph and run through it")],
  bfs: [v("dfsbfs", "Watch the search spread level by level")],
  dfs: [v("dfsbfs", "Watch the search go deep and come back")],
  "dsu-core": [v("ufds", "Join sets and watch the paths flatten")],
  dijkstra: [v("sssp", "Run Dijkstra on a graph you draw")],
  "bellman-ford": [v("sssp", "Compare Bellman-Ford with Dijkstra on one graph")],
  mst: [v("mst", "Run Kruskal and Prim on the same graph")],
  "network-flow": [v("maxflow", "Push flow through a network until it's full")],
  "dp-foundations": [v("recursion", "See which calls repeat, and what memory saves")],
  "two-sequence-dp": [g("DPLCS", "Fill the table for two words of your own")],
  "bit-basics": [v("bitmask", "Set, clear and flip bits")],
  fenwick: [v("fenwicktree", "See which cells an update touches")],
  "segment-tree": [v("segmenttree", "Ask for a range and see the nodes that answer")],
  "suffix-structures": [v("suffixarray", "Build the suffix array of your own word")],
  "comparison-sorts": [v("sorting", "Run sorting methods on your own numbers")],
  "linear-sorts": [g("RadixSort", "Watch numbers fall into buckets, digit by digit")],
  // system design
  queueing: [w("queueing", "See what different kinds of queues do to waiting")],
  "lb-algorithms": [w("load-balancing", "Watch the strategies handle the same traffic")],
  "consistent-hashing": [w("hashing", "See how evenly hash functions spread keys")],
  sketches: [w("bloom-filters", "Add words to a Bloom filter and find a false yes")],
  "consensus-raft": [RAFT],
  dns: [["https://dnsimple.com/comics/how-dns-works/", "How a name becomes an address, told as a comic", "DNSimple"]],
  // AI
  "linear-algebra-ml": [["https://setosa.io/ev/principal-component-analysis/", "Drag points and see the main directions turn", "Setosa"]],
  "probability-ml": [b("basic-probability", "Flip coins and roll dice until the odds appear"), b("bayesian-inference", "Watch a belief change with each new result")],
  "statistics-tests": [b("frequentist-inference", "Take samples and watch the intervals settle")],
  "bias-variance": [m("bias-variance", "Move between too simple and too complex"), m("double-descent", "See the error fall a second time")],
  "validation-leakage": [m("train-test-validation", "See why data is split in three")],
  "linear-regression": [m("linear-regression", "Fit a line by hand, then let it fit itself")],
  "logistic-regression": [m("logistic-regression", "Move the curve and see who changes side")],
  "decision-trees": [m("decision-tree", "Watch a tree choose its splits"), m("random-forest", "See many trees vote")],
  "clustering-pca": [["https://www.naftaliharris.com/blog/visualizing-k-means-clustering/", "Place the centres yourself and step through k-means", "Naftali Harris"]],
  "classification-metrics": [m("precision-recall", "Move the threshold and trade one for the other"), m("roc-auc", "Watch the curve being drawn")],
  "mlp-activations": [PLAY, m("neural-networks", "Build up a network one neuron at a time")],
  backpropagation: [PLAY],
  optimisers: [["https://distill.pub/2017/momentum/", "Change step size and momentum and watch the path", "Distill"]],
  "convolution-basics": [["https://setosa.io/ev/image-kernels/", "Slide a small filter over a photo", "Setosa"], ["https://poloclub.github.io/cnn-explainer/", "Follow a picture through a whole network", P]],
  "embedding-similarity": [["https://projector.tensorflow.org/", "Turn a cloud of words and find neighbours", "TensorFlow"]],
  "self-attention": [TRANSFORMER, LLM],
  "transformer-block": [LLM, TRANSFORMER],
  "sampling-strategies": [["https://poloclub.github.io/transformer-explainer/", "Change the temperature and see the next word shift", P]],
  "diffusion-models": [["https://poloclub.github.io/diffusion-explainer/", "Watch a picture come out of noise", P]],
  "reasoning-rl": [m("reinforcement-learning", "See a small agent learn by trying")],
  "fairness-privacy": [m("equality-of-odds", "Set thresholds for two groups and compare errors")],
};
