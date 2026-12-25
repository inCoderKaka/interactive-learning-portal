// Big-O blitz (session 11): read a snippet, pick its time complexity (some ask for space). n is the input size unless
// the question says otherwise. Each entry: [question, code, options (first marked "*" is right), why].
import { mix } from "@/lib/options";
import type { Drill } from "@/lib/types";

const B = (q: string, code: string, options: string[], why: string): Drill => {
  code = code.replace(/^\n/, "").replace(/\n\s*$/, "");
  return { kind: "pick", q, code, ...mix(q + code, options), why };
};

export const BIGO: Drill[] = [
  B("Time complexity?", `
for (int i = 0; i < n; i++)
  for (int j = 0; j < n; j++)
    sum += a[i][j];`, ["O(n)", "*O(n²)", "O(n log n)", "O(2ⁿ)"], "Two nested loops of n each: n × n steps."),
  B("Time complexity?", `
for (int i = 0; i < n; i++)
  for (int j = i + 1; j < n; j++)
    if (a[i] + a[j] == k) count++;`, ["O(n)", "O(n log n)", "*O(n²)", "O(n³)"], "About n²/2 pairs; constants drop, so O(n²)."),
  B("Time complexity?", `
int i = n;
while (i > 1) i = i / 2;`, ["*O(log n)", "O(n)", "O(√n)", "O(1)"], "Halving each step reaches 1 after about log₂ n steps."),
  B("Time complexity?", `
for (int i = 1; i < n; i *= 2)
  for (int j = 0; j < n; j++)
    work();`, ["O(n²)", "*O(n log n)", "O(log n)", "O(n)"], "The outer loop runs log n times; the inner n times each."),
  B("Time complexity?", `
for (int i = 1; i <= n; i++)
  for (int j = 1; j <= n; j += i)
    work();`, ["O(n²)", "O(n)", "*O(n log n)", "O(n √n)"], "n/1 + n/2 + n/3 + … = n × (harmonic number) ≈ n ln n."),
  B("Time complexity?", `
for (int i = 0; i * i < n; i++)
  work();`, ["O(n)", "*O(√n)", "O(log n)", "O(n²)"], "The loop stops when i reaches √n."),
  B("Time complexity?", `
int fib(int n) {
  if (n < 2) return n;
  return fib(n - 1) + fib(n - 2);
}`, ["O(n)", "O(n²)", "*O(2ⁿ)", "O(n log n)"], "O(2ⁿ) (more exactly about 1.6ⁿ). Each call branches twice without memoisation: exponential."),
  B("Time complexity with the memo?", `
long fib(int n, long[] memo) {
  if (n < 2) return n;
  if (memo[n] != 0) return memo[n];
  return memo[n] = fib(n - 1, memo) + fib(n - 2, memo);
}`, ["*O(n)", "O(2ⁿ)", "O(n²)", "O(log n)"], "Each value is computed once; every other call is a memo hit."),
  B("Time complexity?", `
Arrays.sort(a);               // n elements
for (int x : a) set.add(x);   // HashSet`, ["O(n)", "*O(n log n)", "O(n²)", "O(log n)"], "Sorting dominates: O(n log n); the loop adds O(n) on average."),
  B("Time complexity?", `
int lo = 0, hi = n - 1;
while (lo <= hi) {
  int mid = (lo + hi) >>> 1;
  if (a[mid] == t) return mid;
  if (a[mid] < t) lo = mid + 1; else hi = mid - 1;
}`, ["O(n)", "*O(log n)", "O(1)", "O(n log n)"], "Binary search halves the range each step."),
  B("Time complexity of building the heap?", `
PriorityQueue<Integer> pq = new PriorityQueue<>();
for (int x : a) pq.add(x);     // n adds`, ["O(n)", "*O(n log n)", "O(log n)", "O(n²)"], "Each add is O(log n); n adds. (Bottom-up heapify of an array would be O(n).)"),
  B("Time complexity?", `
// a heap holding k elements, n items streamed
for (int x : a) {
  pq.add(x);
  if (pq.size() > k) pq.poll();
}`, ["O(n log n)", "*O(n log k)", "O(k log n)", "O(n k)"], "The heap never exceeds k + 1 items, so each operation costs log k."),
  B("Time complexity? (V vertices, E edges, adjacency lists)", `
void bfs(int s) {
  queue.add(s); seen[s] = true;
  while (!queue.isEmpty()) {
    int u = queue.poll();
    for (int v : adj[u]) if (!seen[v]) { seen[v] = true; queue.add(v); }
  }
}`, ["O(V²)", "*O(V + E)", "O(E log V)", "O(V E)"], "Each vertex is dequeued once and each edge looked at once (twice if undirected)."),
  B("Time complexity? (Dijkstra with a binary heap)", `
pq.add(new int[]{0, s});
while (!pq.isEmpty()) {
  int[] cur = pq.poll();
  if (cur[0] > dist[cur[1]]) continue;
  for (int[] e : adj[cur[1]]) relax(e);   // may push to pq
}`, ["O(V + E), as each edge is seen once", "*O((V + E) log V)", "O(V²) for every kind of graph", "O(E²)"], "Each edge can push once into the heap; each push/pop costs log of the heap size."),
  B("Time complexity? (s has length n)", `
String r = "";
for (int i = 0; i < n; i++) r += s.charAt(i);   // Java String`, ["O(n)", "*O(n²)", "O(n log n)", "O(1)"], "Strings are immutable: each += copies the whole string so far. Use a StringBuilder for O(n)."),
  B("Time complexity?", `
StringBuilder sb = new StringBuilder();
for (int i = 0; i < n; i++) sb.append(s.charAt(i));`, ["*O(n) amortised", "O(n²)", "O(n log n)", "O(log n)"], "Appending is amortised O(1): the buffer doubles occasionally."),
  B("Amortised time per push?", `
// dynamic array: when full, allocate 2× and copy
void push(int x) {
  if (size == cap) grow();   // copies size items
  a[size++] = x;
}`, ["O(n)", "*O(1) amortised", "O(log n)", "O(√n)"], "Copies total n + n/2 + n/4 + … < 2n over n pushes."),
  B("Time complexity?", `
void permute(int k) {            // array of n
  if (k == n) { record(); return; }
  for (int i = k; i < n; i++) { swap(k, i); permute(k + 1); swap(k, i); }
}`, ["O(2ⁿ)", "O(n²)", "*O(n · n!)", "O(n³)"], "n! permutations, each recorded in O(n)."),
  B("Time complexity?", `
void subsets(int i, List<Integer> cur) {
  if (i == n) { out.add(new ArrayList<>(cur)); return; }
  subsets(i + 1, cur);
  cur.add(a[i]); subsets(i + 1, cur); cur.remove(cur.size() - 1);
}`, ["O(n!)", "*O(n · 2ⁿ)", "O(n²)", "O(2ⁿ / n)"], "2ⁿ subsets, each copied in O(n)."),
  B("Time complexity? (two pointers on a sorted array)", `
int i = 0, j = n - 1;
while (i < j) {
  if (a[i] + a[j] < t) i++;
  else if (a[i] + a[j] > t) j--;
  else return true;
}`, ["*O(n)", "O(n²)", "O(log n)", "O(n log n)"], "Each step moves one pointer inward; at most n steps."),
  B("Time complexity? (sliding window)", `
for (int r = 0, l = 0; r < n; r++) {
  add(a[r]);
  while (bad()) remove(a[l++]);
  best = Math.max(best, r - l + 1);
}`, ["O(n²)", "*O(n)", "O(n log n)", "O(log n)"], "l and r each move forward at most n times in total, despite the inner loop."),
  B("Time complexity? (monotonic stack)", `
for (int i = 0; i < n; i++) {
  while (!st.isEmpty() && a[st.peek()] < a[i]) ans[st.pop()] = i;
  st.push(i);
}`, ["O(n²)", "O(n log n)", "*O(n)", "O(log n)"], "Every index is pushed once and popped at most once."),
  B("Space complexity?", `
int depth(Node t) {
  if (t == null) return 0;
  return 1 + Math.max(depth(t.left), depth(t.right));
}`, ["O(1)", "*O(h), the tree height", "O(n²)", "O(log n) always"], "O(h), the tree height (O(n) worst case). The call stack holds one frame per level of the current path."),
  B("Time complexity? (union–find with path compression and union by rank, m operations)", `
int find(int x) { return p[x] == x ? x : (p[x] = find(p[x])); }
void union(int a, int b) { /* by rank */ }`, ["O(m log n), because of the tree's height", "*O(m α(n)), practically O(m)", "O(m n)", "O(n²)"], "α is the inverse Ackermann function, below 5 for any real n."),
  B("Time complexity? (DP over a grid of m × n)", `
for (int i = 1; i <= m; i++)
  for (int j = 1; j <= n; j++)
    dp[i][j] = Math.min(dp[i-1][j], dp[i][j-1]) + g[i][j];`, ["O(m + n)", "*O(m n)", "O(m n log n)", "O(2^(m+n))"], "Each cell is filled once in O(1)."),
  B("Time complexity? (0/1 knapsack, n items, capacity W)", `
for (int i = 0; i < n; i++)
  for (int w = W; w >= wt[i]; w--)
    dp[w] = Math.max(dp[w], dp[w - wt[i]] + val[i]);`, ["O(n)", "O(2ⁿ)", "*O(n W)", "O(W log n)"], "n × W states; pseudo-polynomial because W is a number, not a size."),
  B("Time complexity? (LIS with patience sorting)", `
for (int x : a) {
  int i = lowerBound(tails, len, x);
  tails[i] = x; if (i == len) len++;
}`, ["O(n²)", "*O(n log n)", "O(n)", "O(log n)"], "One binary search per element."),
  B("Time complexity? (merge sort)", `
void sort(int lo, int hi) {
  if (hi - lo < 2) return;
  int mid = (lo + hi) / 2;
  sort(lo, mid); sort(mid, hi); merge(lo, mid, hi);   // merge is O(hi - lo)
}`, ["O(n²)", "*O(n log n)", "O(n)", "O(log n)"], "T(n) = 2T(n/2) + O(n) → O(n log n) (master theorem)."),
  B("Average time complexity? (quickselect for the k-th smallest)", `
int select(int lo, int hi, int k) {
  int p = partition(lo, hi);          // random pivot, O(hi - lo)
  if (p == k) return a[p];
  return p < k ? select(p + 1, hi, k) : select(lo, p - 1, k);
}`, ["*O(n) average, O(n²) worst", "O(n log n) in every case, like sorting", "O(log n)", "O(k log n) with a heap of size k"], "Expected n + n/2 + n/4 + … = 2n; a bad pivot sequence gives n²."),
  B("Time complexity? (building a trie of m words, total length L)", `
for (String w : words) {
  Node cur = root;
  for (char c : w.toCharArray()) cur = cur.next.computeIfAbsent(c, k -> new Node());
  cur.end = true;
}`, ["O(m log m)", "*O(L)", "O(m²)", "O(L log L)"], "One step per character across all words."),
  B("Time complexity? (prefix sums, q range queries)", `
for (int i = 0; i < n; i++) pre[i + 1] = pre[i] + a[i];
for (int[] q : queries) out.add(pre[q[1] + 1] - pre[q[0]]);`, ["O(n q)", "*O(n + q)", "O(q log n)", "O(n²)"], "O(n) to build, O(1) per query."),
  B("Time complexity? (segment tree, q point updates and range queries)", `
for (Op op : ops) {
  if (op.update) tree.update(op.i, op.v);     // O(log n)
  else out.add(tree.query(op.l, op.r));       // O(log n)
}`, ["O(q n)", "O(q)", "*O(n + q log n)", "O(n log n + q n)"], "Build O(n), each operation O(log n)."),
  B("Time complexity? (topological sort, Kahn's algorithm)", `
for (int u = 0; u < V; u++) if (indeg[u] == 0) q.add(u);
while (!q.isEmpty()) {
  int u = q.poll(); order.add(u);
  for (int v : adj[u]) if (--indeg[v] == 0) q.add(v);
}`, ["O(V²)", "*O(V + E)", "O(E log V)", "O(V E)"], "Each vertex and edge processed once."),
  B("Time complexity? (n-queens backtracking)", `
void place(int row) {
  if (row == n) { count++; return; }
  for (int c = 0; c < n; c++) if (safe(row, c)) { mark(row, c); place(row + 1); unmark(row, c); }
}`, ["O(n²), one check for each square", "*O(n!) roughly", "O(2ⁿ)", "O(n³)"], "Each row tries fewer columns than the last: about n! in the worst case (pruning helps a lot in practice)."),
  B("Time complexity? (HashMap, n inserts then n lookups)", `
for (int x : a) map.put(x, map.getOrDefault(x, 0) + 1);
for (int x : a) if (map.get(x) == 1) unique++;`, ["*O(n) average", "O(n log n)", "O(n²) always", "O(log n)"], "Hash operations are O(1) on average (O(n) worst case with many collisions)."),
  B("Time complexity? (TreeMap, n inserts)", `
TreeMap<Integer, Integer> tm = new TreeMap<>();
for (int x : a) tm.merge(x, 1, Integer::sum);`, ["O(n)", "*O(n log n)", "O(n²)", "O(log n)"], "Balanced BST: O(log n) per insert."),
  B("Time complexity? (matrix multiplication, n × n)", `
for (int i = 0; i < n; i++)
  for (int j = 0; j < n; j++)
    for (int k = 0; k < n; k++)
      c[i][j] += a[i][k] * b[k][j];`, ["O(n²)", "*O(n³)", "O(n² log n)", "O(2ⁿ)"], "Three nested loops of n."),
  B("Space complexity?", `
int[][] dp = new int[m + 1][n + 1];   // only row i-1 is read when filling row i`, ["*O(m n) as written", "O(1)", "O(m + n) as written", "O(2ⁿ)"], "O(m n) as written; O(n) with two rolling rows. The full table is m × n; keeping just the previous row cuts it to O(n)."),
  B("Time complexity? (fast exponentiation)", `
long pow(long b, long e) {
  long r = 1;
  while (e > 0) { if ((e & 1) == 1) r = r * b % M; b = b * b % M; e >>= 1; }
  return r;
}`, ["O(e)", "*O(log e)", "O(√e)", "O(1)"], "The exponent halves each step."),
  B("Time complexity? (sieve of Eratosthenes up to n)", `
for (int i = 2; i * i <= n; i++)
  if (!comp[i]) for (int j = i * i; j <= n; j += i) comp[j] = true;`, ["O(n²)", "O(n log n)", "*O(n log log n)", "O(n)"], "Sum of n/p over primes p ≤ √n is n log log n."),
];
