import type { Drill } from "@/lib/types";
import { blank, bug, guess, match, odd, order, pick, tf } from "@/lib/drills";

/**
 * More DSA drills for the harder chapters (req4 #20: "add more and more questions to the harder topics … meaningful
 * and useful for retaining concepts and question variations"). Each one targets a variation, a trap or a decision an
 * interviewer actually probes, not a definition the quiz already asks. Added on top of content/drills/dsa.ts.
 */
export const moreDsaDrills: Record<string, Drill[]> = {
  "sliding-window": [
    pick("Longest substring with at most K distinct characters. When does the left edge move?", ["At every step, together with the right edge", "*While the window holds more than K distinct characters", "Only when a character repeats", "When the window becomes longer than K characters"], "Grow right every step; shrink left only until the window is valid again (≤ K distinct). That is the 'variable window' template."),
    tf("Sliding window works for 'longest subarray with sum ≤ S' even when the array has negative numbers.", false, "With negatives, adding an element can lower the sum, so shrinking from the left no longer moves in one direction. Use prefix sums with a sorted structure or a monotonic deque instead."),
    blank("Minimum window containing all of t: keep a count of how many required characters are ___, and shrink while that count equals the number required.", ["*fully satisfied", "duplicated", "sorted", "missing twice"], "A 'formed' counter avoids comparing two whole maps on every step, keeping the scan O(n)."),
    match("Match the problem to its window type.", [["Max sum of any k consecutive elements", "Fixed size k"], ["Longest substring without repeating characters", "Variable, shrink on a repeat"], ["Count subarrays with exactly K distinct", "atMost(K) − atMost(K − 1)"], ["Sliding window maximum", "Monotonic deque"]], "'Exactly K' is the classic trick: two 'at most' windows subtracted."),
    bug("Longest substring without repeating characters. Which line is wrong?", `
def longest(s):
    last = {}
    left = best = 0
    for right, ch in enumerate(s):
        if ch in last:
            left = last[ch] + 1
        last[ch] = right
        best = max(best, right - left + 1)
    return best`, 6, "Left must never move backwards: use left = max(left, last[ch] + 1). On 'abba' the second 'a' would otherwise jump left back to 1."),
  ],
  stack: [
    pick("Next greater element for every index. What does the monotonic stack hold?", ["The values that have been seen so far, in increasing order from the bottom of the stack to its top", "*Indices still waiting for a greater value, their values decreasing from bottom to top", "The indices of all elements that have been seen so far, whether they have their answer already or not", "Only the current maximum"], "Each new value pops every waiting index with a smaller value (it is their answer), then waits itself. Every index is pushed and popped once: O(n)."),
    order("Largest rectangle in a histogram with a stack: put the steps in order.", ["Append a 0-height bar as a sentinel", "Scan bars left to right", "While the current bar is lower than the bar on top, pop it", "The popped bar's width runs from the new top + 1 to the current index − 1", "Update the best area, then push the current index"], "The sentinel flushes every bar left on the stack at the end."),
    tf("A valid-parentheses check on '([)]' succeeds if you only count each bracket type separately.", true, "Counts per type balance here (one of each), yet the string is invalid. That is exactly why you need a stack: order matters, not just counts."),
    match("Match the problem to the stack idea.", [["Daily temperatures", "Monotonic decreasing stack of indices"], ["Evaluate reverse Polish notation", "Operand stack"], ["Min stack in O(1)", "Store the running minimum with each entry"], ["Decode string k[abc]", "Stack of (previous string, repeat count)"]]),
    blank("Trapping rain water with a stack: when a taller bar arrives, the popped bar is the ___ and the new top is the left wall.", ["*floor of the trapped pool", "right wall of the trapped pool", "tallest bar seen up to now", "answer"], "Water above the floor = (min(left wall, right wall) − floor height) × width between the walls."),
  ],
  "binary-search": [
    pick("Koko eating bananas: what do you binary search over?", ["The index of the pile that Koko starts with each hour", "*The eating speed, from 1 to the largest pile", "The number of hours", "The piles, after sorting them from small to large"], "'Binary search on the answer': speed is monotonic. If speed v finishes in time, every faster speed does too."),
    bug("Find the first index with nums[i] ≥ target. Which line is wrong?", `
def lower_bound(nums, target):
    lo, hi = 0, len(nums) - 1
    while lo < hi:
        mid = (lo + hi) // 2
        if nums[mid] < target: lo = mid + 1
        else: hi = mid
    return lo`, 2, "hi must start at len(nums): when every value is smaller than target, the answer is len(nums), which this version can never return."),
    tf("In a rotated sorted array (no duplicates), at least one half around mid is always sorted.", true, "The rotation point lies in at most one half. Check which half is sorted, then whether the target falls inside it."),
    blank("Search a sorted matrix whose rows continue each other: treat it as one array; index i is at row i ___ cols and column i % cols.", ["*integer-divided by", "multiplied by", "plus", "minus"], "Integer division by the column count gives the row; the remainder gives the column. One binary search over m × n cells: O(log(mn))."),
    odd("Three of these are 'binary search on the answer'. Which is not?", ["Split array largest sum", "Capacity to ship packages within D days", "Minimum days to make m bouquets", "*Two Sum on a sorted array"], "Two Sum on a sorted array is two pointers. The others guess a value and check feasibility with a greedy pass."),
    guess("How many steps does binary search need, at most, on one billion sorted items?", { min: 5, max: 100, answer: 30, tol: 2 }, "log₂(10⁹) ≈ 30. Each step halves what's left."),
  ],
  heap: [
    pick("K closest points to the origin, n points, small k. The best fit?", ["Sort everything: O(n log n)", "*A max-heap of size k: O(n log k)", "A min-heap of all n, pop k: O(n + k log n)", "A hash map"], "Keep the k best seen so far in a max-heap; anything farther than its top is discarded at once. Quickselect is O(n) average if you don't need order."),
    order("Find the median of a data stream: put the steps for adding a number in order.", ["Push the number onto the max-heap (lower half)", "Move the max-heap's top to the min-heap (upper half)", "If the min-heap is now larger, move its top back to the max-heap", "The median is the max-heap's top, or the average of both tops when sizes are equal"], "Two heaps keep the halves balanced so the middle is always at a top: O(log n) per add, O(1) per median."),
    tf("Python's heapq is a max-heap.", false, "It is a min-heap. Push negated values (or tuples with a negated key) to get max-heap behaviour."),
    match("Match the problem to its heap pattern.", [["Merge k sorted lists", "Min-heap of each list's head"], ["Top k frequent words", "Count, then a heap of size k"], ["Task scheduler with cooldown", "Max-heap by remaining count, plus a cooldown queue"], ["Meeting rooms II", "Min-heap of end times"]]),
    blank("Building a heap from n items bottom-up costs O(___).", ["*n", "n log n", "log n", "n²"], "Most nodes are near the bottom and sift down only a level or two; the sum is linear."),
  ],
  trees: [
    pick("Diameter of a binary tree. What does the recursive helper return?", ["The diameter of the subtree", "*The height of the subtree", "The number of nodes", "The path itself"], "The height of the subtree, while updating a global best of left + right heights. A path through a node uses the left height plus the right height. Return height upward; track the best sum on the side."),
    bug("Check whether a tree is balanced. Which line is wrong?", `
def balanced(root):
    def h(n):
        if not n: return 0
        l, r = h(n.left), h(n.right)
        if abs(l - r) > 1: return -1
        return 1 + max(l, r)
    return h(root) != -1`, 5, "A child returning −1 (unbalanced) must propagate: check `if l == -1 or r == -1: return -1` first, or a deep imbalance can be hidden by the arithmetic."),
    match("Match the traversal to its classic use.", [["Inorder", "Visits a BST in sorted order"], ["Preorder", "Serialise a tree (root before children)"], ["Postorder", "Compute from children up: heights, deletes"], ["Level order (BFS)", "Right-side view, level averages"]]),
    tf("Lowest common ancestor in a plain binary tree: if both subtrees return a non-null node, the current node is the LCA.", true, "p was found on one side and q on the other, so this node is the deepest one above both."),
    order("Build a tree from preorder and inorder: put the steps in order.", ["Map each inorder value to its index", "Take the next preorder value as the root", "Find the root in inorder: left of it is the left subtree", "Recurse on the left subtree, then the right"], "The left subtree must be built first because preorder lists all of it before the right subtree."),
  ],
  backtracking: [
    order("The backtracking template: put the steps in order.", ["If the partial solution is complete, record a copy", "For each candidate choice", "Skip it if it breaks a constraint (prune)", "Make the choice", "Recurse", "Undo the choice"], "Undoing restores state so the next candidate starts clean; recording a copy avoids later mutations changing saved answers."),
    pick("Subsets II (input has duplicates). How do you avoid duplicate subsets?", ["Use a set of tuples at the end", "*Sort", "Remove duplicates from the input first", "Only take each value once overall"], "Sort, then skip a value equal to the previous one at the same depth. After sorting, picking the second '2' at the same level would rebuild a branch you already explored. Deeper levels may still take it."),
    tf("N-Queens can check 'is this square attacked' in O(1) with three sets: columns, row − col and row + col.", true, "Each diagonal has a constant row − col (one direction) or row + col (the other)."),
    guess("How many permutations does a list of 10 distinct items have?", { min: 1000, max: 1e8, answer: 3628800, tol: 0.5, log: true }, "10! = 3,628,800. That is why permutation backtracking is only fine for n up to about 10."),
    blank("Combination sum where each number can be reused: recurse with the start index ___ so the same number can be picked again.", ["*unchanged", "i + 1", "0", "n − 1"], "Unchanged (i). Passing i (not i + 1) allows reuse while still preventing reordered duplicates like [2,3] and [3,2]."),
    odd("Which of these is not usually solved by backtracking?", ["Word search in a grid", "Generate valid parentheses", "Sudoku solver", "*Longest increasing subsequence"], "LIS is DP (O(n²)) or patience sorting with binary search (O(n log n)), not an exhaustive search."),
  ],
  "graph-traversal": [
    pick("Shortest path in an unweighted grid. Which traversal?", ["DFS", "*BFS", "Either; they give the same distances", "Dijkstra is required"], "BFS visits cells in order of distance, so the first time it reaches a cell is the shortest. DFS can find a long path first."),
    bug("Number of islands with BFS. Which line is wrong?", `
def islands(g):
    seen, count = set(), 0
    for r in range(len(g)):
        for c in range(len(g[0])):
            if g[r][c] == "1" and (r, c) not in seen:
                count += 1
                q = deque([(r, c)])
                while q:
                    i, j = q.popleft()
                    seen.add((i, j))
                    for di, dj in DIRS:
                        ni, nj = i + di, j + dj
                        if inside(ni, nj) and g[ni][nj] == "1" and (ni, nj) not in seen:
                            q.append((ni, nj))
    return count`, 10, "Mark a cell as seen when you enqueue it, not when you pop it; otherwise the same cell is enqueued many times and the queue can blow up."),
    tf("Multi-source BFS (all rotten oranges at once) gives the same answer as running BFS from each source separately and taking the minimum per cell.", true, "Starting with every source in the queue at distance 0 computes the nearest-source distance for every cell in one O(cells) pass."),
    match("Match the problem to its traversal idea.", [["Rotting oranges", "Multi-source BFS"], ["Clone graph", "DFS or BFS with old → new node map"], ["Course schedule (is there a cycle?)", "DFS with three colours"], ["Word ladder", "BFS over words, one letter changed per step"]]),
    blank("Detecting a cycle in a directed graph with DFS: a node that is still ___ when you reach it again means a back edge, so a cycle.", ["*on the current recursion path (grey)", "unvisited (white)", "already finished and left for good (black)", "in the queue"], "Reaching a finished (black) node is fine: that's a cross or forward edge, not a cycle."),
  ],
  "topo-sort": [
    order("Kahn's algorithm: put the steps in order.", ["Count each node's in-degree", "Queue every node with in-degree 0", "Pop a node and add it to the order", "Decrement the in-degree of its neighbours; queue any that reach 0", "If the order has fewer than n nodes, there is a cycle"], "Nodes stuck with in-degree > 0 are exactly the ones on or behind a cycle."),
    pick("Alien dictionary: how do you get the ordering edges?", ["Compare every pair of words in the list; each letter that differs between them gives one edge", "*Compare each adjacent pair of words; the first differing letter gives one edge", "Count how often each letter occurs; the more frequent letter always comes before the other one", "Sort the words"], "Only adjacent words in a sorted list give reliable constraints. Watch the invalid case: a word followed by its own prefix ('abc' before 'ab')."),
    tf("A DAG can have more than one valid topological order.", true, "Any two nodes with no path between them can appear in either order. 'Is the order unique?' means the queue never holds more than one node."),
    blank("DFS-based topological sort: add a node to the list after all its descendants finish, then ___ the list.", ["*reverse", "sort", "shuffle", "deduplicate"], "Post-order puts each node after everything it points to; reversing puts it before them."),
    pick("Parallel courses: minimum number of semesters if any number of courses can be taken at once?", ["The number of courses divided by the number of courses without prerequisites", "*The number of BFS layers in Kahn's algorithm (the longest path in the DAG)", "The largest number of prerequisites that any single course has, plus one", "The number of edges"], "Each layer is everything whose prerequisites are done; the layer count is the critical path length."),
  ],
  "union-find": [
    pick("Union-Find with path compression and union by rank. Cost per operation?", ["O(log n)", "O(1) exactly", "*Almost constant", "O(n)"], "Almost constant: O(α(n)), the inverse Ackermann function. α(n) is at most 4 for any input size you could ever store, so it behaves like O(1)."),
    bug("Recursive find with path compression. Which line is wrong?", `
def find(x):
    if parent[x] != x:
        find(parent[x])
    return parent[x]`, 3, "The result is thrown away: write parent[x] = find(parent[x]). As written, x's parent never changes, so it returns the parent, not the root, and nothing is compressed."),
    match("Match the problem to the Union-Find use.", [["Redundant connection", "The first edge whose ends already share a root"], ["Accounts merge", "Union emails that appear in the same account"], ["Number of provinces", "Count distinct roots"], ["Kruskal's MST", "Add the cheapest edge that joins two components"]]),
    tf("Union-Find can easily undo a union (split a set again).", false, "Path compression destroys the history. If you need deletions, process offline in reverse, or use a rollback DSU without path compression."),
    blank("To count connected components online as edges arrive, start with n and ___ each time a union joins two different roots.", ["*subtract 1", "add 1", "double", "reset"], "A union of two separate components merges them into one."),
  ],
  "shortest-paths": [
    match("Match the graph to the algorithm.", [["Unweighted edges", "BFS"], ["Weights 0 or 1 only", "0-1 BFS with a deque"], ["Non-negative weights", "Dijkstra"], ["Negative weights, detect negative cycles", "Bellman-Ford"], ["All pairs, n ≤ 400", "Floyd-Warshall"]]),
    tf("Dijkstra works correctly with a negative edge as long as there is no negative cycle.", false, "Dijkstra finalises a node when it is popped; a later negative edge could still lower that distance. Use Bellman-Ford (or Johnson's reweighting)."),
    bug("Dijkstra with a heap. Which line is wrong?", `
def dijkstra(adj, src):
    dist = {src: 0}
    pq = [(0, src)]
    while pq:
        d, u = heappop(pq)
        for v, w in adj[u]:
            if d + w < dist.get(v, INF):
                dist[v] = d + w
                heappush(pq, (dist[v], v))
    return dist`, 5, "After popping, skip stale entries: `if d > dist[u]: continue`. Without it, outdated heap entries re-relax edges and the run can degrade badly."),
    pick("Cheapest flights within K stops. Which approach handles the stop limit cleanly?", ["Plain Dijkstra on the cost, stopping as soon as K cities have been popped from the heap", "*Bellman-Ford run for K + 1 rounds (copy the distances each round)", "DFS without memo", "Floyd-Warshall, with the number of stops as the length of each of the edges"], "Each Bellman-Ford round allows one more edge. Copying the previous round stops a round from using edges it relaxed itself."),
    guess("Floyd-Warshall on 500 nodes: about how many inner-loop steps?", { min: 1e6, max: 1e10, answer: 1.25e8, tol: 1, log: true }, "n³ = 1.25 × 10⁸, around a second in C++, too slow in plain Python."),
  ],
  "advanced-graphs": [
    pick("Kruskal vs Prim for a minimum spanning tree on a dense graph (edges ≈ n²).", ["Kruskal is always the better choice, because sorting the edges costs less than a heap does on any graph", "*Prim with an adjacency matrix runs in O(n²), beating Kruskal's O(E log E) here", "They can give trees with a different total weight, so Kruskal has to be used if the exact minimum matters", "Neither works on dense graphs"], "On dense graphs E log E ≈ n² log n, so the simple O(n²) Prim wins. Both always find the same total weight."),
    tf("A bridge is an edge whose removal disconnects the graph; Tarjan's algorithm finds all bridges in one DFS.", true, "Edge (u, v) is a bridge when low[v] > disc[u]: nothing in v's subtree can reach u or above without that edge."),
    match("Match the term to its meaning.", [["Strongly connected component", "Every node reaches every other, following edge directions"], ["Articulation point", "A node whose removal disconnects the graph"], ["Eulerian path", "Uses every edge exactly once"], ["Hamiltonian path", "Visits every node exactly once (NP-hard in general)"]]),
    blank("A directed graph has an Eulerian circuit when it is connected and every node's in-degree ___ its out-degree.", ["*equals", "is double", "is less than", "is one more than"], "For a path that is not a circuit: exactly one start node with out = in + 1 and one end with in = out + 1. Reconstruct Itinerary uses Hierholzer's algorithm."),
    order("Kosaraju's SCC algorithm: put the steps in order.", ["DFS the graph and record nodes by finish time", "Reverse every edge", "Take nodes in decreasing finish time", "DFS the reversed graph from each unvisited one: each tree is one SCC"], "The first DFS's finish order makes the second pass start from 'source' components, so it never leaks into another SCC."),
  ],
  "dp-1d": [
    pick("House robber on a circle (first and last houses are neighbours). The trick?", ["A 2D DP", "*Run the line version twice", "Greedy every other house", "Add a dummy house"], "Run the line version twice: without the first house, then without the last; take the max. The two houses can't both be robbed, so at least one of them is excluded: those two cases cover everything."),
    bug("Climbing stairs (1 or 2 steps). Which line is wrong?", `
def ways(n):
    a, b = 1, 1
    for _ in range(n):
        a, b = b, a + b
    return b`, 5, "After n iterations, a holds ways(n) and b holds ways(n + 1). Return a."),
    match("Match the problem to its recurrence.", [["Coin change (fewest coins)", "dp[x] = 1 + min(dp[x − c])"], ["Decode ways", "dp[i] = dp[i−1] (valid 1 digit) + dp[i−2] (valid 2 digits)"], ["Word break", "dp[i] = any(dp[j] and s[j:i] in words)"], ["Max product subarray", "Track both the max and the min ending here"]]),
    tf("Longest increasing subsequence can be found in O(n log n).", true, "Keep tails[k] = the smallest tail of any increasing subsequence of length k + 1; binary search where each value goes."),
    blank("Buy and sell stock with cooldown has three states per day: holding, just sold, and ___.", ["*resting (free to buy)", "borrowing", "shorting", "waiting for dividends"], "Write a transition for each state from yesterday's states; the answer is max(just sold, resting) on the last day."),
    odd("Three of these depend only on the previous one or two positions, so O(1) space works. Which needs more?", ["Fibonacci", "House robber", "Climbing stairs", "*Word break"], "Word break looks back at every earlier split point, so it needs the whole dp array."),
  ],
  "dp-2d": [
    pick("Edit distance: dp[i][j] when word1[i−1] ≠ word2[j−1]?", ["dp[i−1][j−1] + the distance between the two letters", "*1 + min(dp[i−1][j], dp[i][j−1], dp[i−1][j−1])", "max of the three neighbours", "dp[i−1][j] + dp[i][j−1] − dp[i−1][j−1] + 1"], "Delete, insert or replace, each costing one, from the matching smaller problem."),
    bug("Longest common subsequence. Which line is wrong?", `
def lcs(a, b):
    dp = [[0] * (len(b) + 1) for _ in range(len(a) + 1)]
    for i in range(1, len(a) + 1):
        for j in range(1, len(b) + 1):
            if a[i] == b[j]:
                dp[i][j] = dp[i-1][j-1] + 1
            else:
                dp[i][j] = max(dp[i-1][j], dp[i][j-1])
    return dp[-1][-1]`, 5, "dp is 1-indexed but the strings are 0-indexed: compare a[i − 1] and b[j − 1]."),
    tf("Unique paths in an m × n grid can be computed with a single row of size n.", true, "Each cell needs only the cell above (the row's old value) and the cell to the left (already updated): row[j] += row[j − 1]."),
    match("Match the string problem to the DP state.", [["Longest palindromic substring", "Expand around each centre (or dp[i][j] is s[i..j] a palindrome)"], ["Longest palindromic subsequence", "LCS of s and reversed s, or interval dp[i][j]"], ["Regular expression matching", "dp[i][j]: does s[:i] match p[:j]"], ["Interleaving string", "dp[i][j]: can s1[:i] and s2[:j] form s3[:i+j]"]]),
    blank("For 2D DP, fill order matters: each cell must be computed ___ the cells it reads.", ["*after", "before", "at the same time as", "independently of"], "Reading a cell that isn't filled yet is the most common 2D DP bug. Check the arrows of your recurrence."),
  ],
  "dp-knapsack": [
    pick("0/1 knapsack with a 1D array: which direction does the capacity loop run?", ["Increasing", "*Decreasing", "Either", "Random"], "Decreasing, so each item is used at most once. Going down, dp[c − w] still holds the previous item's value. Going up would let the same item add itself again (that's the unbounded version)."),
    match("Match the problem to its knapsack flavour.", [["Partition equal subset sum", "0/1, boolean: reach total / 2"], ["Coin change II (count ways)", "Unbounded, count; coins in the outer loop"], ["Combination sum IV (order matters)", "Amount in the outer loop"], ["Target sum (+/− signs)", "0/1 subset reaching (total + target) / 2"]]),
    tf("Coin change II gives the same answer whether you loop coins outside or amounts outside.", false, "Coins outside counts combinations (1+2 = 2+1). Amounts outside counts ordered sequences, which is Combination Sum IV."),
    guess("0/1 knapsack with 100 items and capacity 10,000: how many dp cell updates?", { min: 1e4, max: 1e9, answer: 1e6, tol: 1, log: true }, "items × capacity = 10⁶. Pseudo-polynomial: it depends on the capacity's value, not just the input size."),
    blank("Last stone weight II reduces to splitting stones into two groups whose sums are as ___ as possible.", ["*close", "far apart", "large", "even"], "The final stone equals |sum A − sum B|; find the reachable subset sum nearest total / 2."),
  ],
  "dp-advanced": [
    match("Match the problem to its DP family.", [["Burst balloons", "Interval DP: the last balloon burst in (i, j)"], ["Travelling salesman, n ≤ 16", "Bitmask DP over visited sets"], ["House robber III", "Tree DP: (rob this node, skip it)"], ["Stone game", "Game DP: score difference for the player to move"], ["Count numbers ≤ N with digit sum S", "Digit DP with a 'tight' flag"]]),
    pick("Bitmask DP over 20 items with an O(n) transition: about how much work?", ["2 × 10⁴", "*About 2 × 10⁷", "20!", "10¹²"], "About 2 × 10⁷ (2²⁰ × 20). 2²⁰ ≈ 10⁶ states times 20 transitions: fine in C++, tight in Python."),
    tf("In interval DP, you must fill dp by increasing interval length.", true, "dp[i][j] reads shorter intervals inside it, so iterate length from small to large (or recurse with memoisation)."),
    blank("In digit DP, the ___ flag says whether the prefix so far equals N's prefix, which limits the next digit.", ["*tight", "carry", "leading", "parity"], "While tight, the next digit can go up to N's digit; once below, anything 0–9 is allowed. A 'leading zero' flag is often needed too."),
    order("Tree DP for maximum independent set: put the steps in order.", ["Recurse into every child first (post-order)", "With = node value + sum of children's 'without'", "Without = sum over children of max(with, without)", "Return both values to the parent", "The answer is max(with, without) at the root"], "Returning a pair keeps it O(n) with no memo table."),
  ],
  greedy: [
    pick("Jump game: can you reach the last index?", ["BFS over the indices, with an edge to each index that can be reached from the current one", "*Track the farthest reachable index in one pass; fail if you stand beyond it", "DP over every jump", "Sort the jumps by their length and take the longest one first until the end is reached"], "If i > farthest, index i is unreachable. Otherwise farthest = max(farthest, i + nums[i]). O(n), O(1)."),
    tf("For coin systems like {1, 3, 4}, always taking the largest coin gives the fewest coins.", false, "For 6: greedy takes 4 + 1 + 1 (3 coins) but 3 + 3 is 2. Greedy is only safe for 'canonical' systems such as {1, 5, 10, 25}."),
    match("Match the problem to its greedy rule.", [["Activity selection", "Pick the meeting that ends earliest"], ["Gas station", "If the tank goes negative, restart after this station"], ["Partition labels", "Extend the cut to each letter's last occurrence"], ["Minimum arrows to burst balloons", "Sort by end; shoot at an end"]]),
    blank("To justify a greedy choice, use an ___ argument: any optimal solution can be changed to include the greedy choice without getting worse.", ["*exchange", "averaging", "induction-free", "amortised"], "If you can't make the exchange argument, try a small counterexample before trusting the greedy."),
    odd("Three of these are solved greedily. Which needs DP?", ["Assign cookies", "Jump game II (fewest jumps)", "Candy (two passes)", "*0/1 knapsack"], "Taking the best value-per-weight item first fails when items can't be split; fractional knapsack is the greedy one."),
  ],
  intervals: [
    order("Merge intervals: put the steps in order.", ["Sort by start", "Start the output with the first interval", "For each next interval, if it starts at or before the last end, extend that end", "Otherwise append it as a new interval"], "Sorting by start guarantees overlaps are always with the last merged interval."),
    pick("Minimum meeting rooms. Which is a correct O(n log n) method?", ["Sort by length and place the longest meeting first, each one in the first room that's free", "*Sort starts and ends separately; sweep, +1 at a start, −1 at an end, track the peak", "Count overlapping pairs", "Sort by end time and count how many meetings have to be removed until none of them overlap"], "The peak of the running count is the most meetings at once. A min-heap of end times works too."),
    tf("Non-overlapping intervals (remove the fewest): sort by end and keep each interval that starts after the last kept end.", true, "Keeping the earliest-ending interval leaves the most room, the same exchange argument as activity selection."),
    blank("Insert interval into a sorted, non-overlapping list in O(n): copy those ending before it, merge those that ___, then copy the rest.", ["*overlap it", "start after it", "are longer", "are shorter"], "No re-sort is needed: three phases in one pass."),
    bug("Do two intervals [a1, a2] and [b1, b2] overlap (closed ends)? Which line is wrong?", `
def overlap(a, b):
    a1, a2 = a
    b1, b2 = b
    return a1 < b2 and b1 < a2`, 4, "With closed ends, touching counts: use a1 <= b2 and b1 <= a2. Decide open or closed ends with the interviewer first."),
  ],
  bits: [
    match("Match the bit trick to what it does.", [["x & (x − 1)", "Clears the lowest set bit"], ["x & −x", "Keeps only the lowest set bit"], ["x ^ x", "Zero"], ["x >> 1", "Divides by 2, rounding down (non-negative x)"]]),
    pick("Single number: every value appears twice except one. O(1) space?", ["Sort", "A hash set", "*XOR everything", "Sum and subtract"], "XOR everything: pairs cancel. a ^ a = 0 and a ^ 0 = a, in any order."),
    tf("x & (x − 1) == 0 tells you a positive integer is a power of two.", true, "A power of two has one set bit; clearing it leaves zero. Check x > 0 separately."),
    blank("Counting bits for 0..n in O(n): bits[i] = bits[i >> 1] + (i ___ 1).", ["*&", "|", "^", "+"], "i >> 1 drops the last bit; (i & 1) adds it back if it was set."),
    guess("How many subsets does a set of 20 items have?", { min: 1e3, max: 1e9, answer: 1048576, tol: 0.5, log: true }, "2²⁰ = 1,048,576: each item is in or out, one bit each. That's why bitmask enumeration works up to about n = 20."),
  ],
  strings: [
    pick("KMP's failure (prefix) function stores, for each position…", ["The number of characters that have matched so far in the text, counted from its very beginning", "*The length of the longest proper prefix of the pattern that is also a suffix ending here", "The next character to compare", "A hash of the prefix up to this position, so that two prefixes can be compared in constant time"], "On a mismatch the pattern jumps back to that length instead of restarting, so the search is O(n + m)."),
    tf("Rabin-Karp can report a false match, so you verify a hash hit by comparing the substring.", true, "Different strings can share a hash. Comparing on a hit (or using two hashes) keeps it correct; expected time stays O(n + m)."),
    match("Match the problem to the string tool.", [["Find a pattern in text in O(n + m)", "KMP or Z-function"], ["Longest repeated substring", "Suffix array + LCP, or binary search + rolling hash"], ["Longest palindromic substring in O(n)", "Manacher's algorithm"], ["Many patterns at once", "Aho-Corasick automaton"]]),
    blank("The Z-function's z[i] is the length of the longest substring starting at i that matches a ___ of the string.", ["*prefix", "suffix", "palindrome", "reverse"], "Run it on pattern + '$' + text: positions where z equals the pattern length are matches."),
    odd("Which of these does not need a special string algorithm?", ["Repeated substring pattern", "Shortest palindrome by adding characters in front", "Find all anagram start indices (fixed window of counts)", "*Reverse the words in a sentence"], "Reversing words is splitting and joining. The anagram search is a sliding window; the others benefit from KMP or hashing."),
  ],
  "range-queries": [
    match("Match the need to the structure.", [["Prefix sums with point updates", "Fenwick tree (BIT)"], ["Range min with no updates, O(1) query", "Sparse table"], ["Range add and range sum", "Segment tree with lazy propagation"], ["Static range sums", "Plain prefix sum array"]]),
    tf("A sparse table answers range minimum in O(1) because two overlapping power-of-two blocks cover any range.", true, "Overlap is harmless for min and max (idempotent), but not for sums."),
    blank("In a Fenwick tree, i += i & −i moves to the next node to ___ during an update.", ["*update", "query", "delete", "split"], "Queries go the other way: i −= i & −i walks down through the prefix's blocks."),
    guess("A segment tree over 1,000,000 elements: about how many levels deep?", { min: 5, max: 60, answer: 20, tol: 2 }, "⌈log₂(10⁶)⌉ = 20, so each query or update touches O(log n) ≈ 20 to 40 nodes."),
    pick("Count of smaller numbers after self. A clean O(n log n) approach?", ["Two nested loops that stop as soon as an element larger than the current one has been found on the right", "*Scan right to left, inserting into a Fenwick tree over value ranks and querying the prefix below", "Sort the array once and take the difference between the old index and the new index of each of the elements", "A stack"], "Coordinate-compress the values to ranks first so the tree has n slots. Merge sort counting works too."),
  ],
  "design-ds": [
    pick("LRU cache with O(1) get and put. Which pair of structures?", ["A sorted array of keys + binary search, with a time stamp for each key", "*Hash map to list nodes + doubly linked list ordered by recent use", "A min-heap ordered by last use + a hash map from keys to positions", "Two stacks"], "The map finds the node; the list moves it to the front and evicts from the back, both in O(1)."),
    order("LRU put(key, value) when the cache is full: put the steps in order.", ["If the key exists, update it and move it to the front; stop", "Otherwise, if at capacity, remove the tail node", "Delete the tail's key from the map", "Create a node at the front and map the key to it"], "Forgetting to delete the evicted key from the map is the classic bug."),
    tf("LFU cache can be O(1) per operation by keeping a list of keys for each frequency and the current minimum frequency.", true, "On access, move the key to the next frequency's list; minFreq only resets to 1 on an insert."),
    match("Match the design to its key structure.", [["Insert, delete, getRandom in O(1)", "Array + value → index map; swap with last to delete"], ["Time-based key-value store", "Per key, a list of (time, value) + binary search"], ["Hit counter for the last 5 minutes", "Circular buffer of 300 (time, count) slots"], ["Snapshot array", "Per index, a list of (snap id, value)"]]),
    blank("For getRandom in O(1), deleting from the middle of the array is done by swapping with the ___ element and popping.", ["*last", "first", "smallest", "random"], "Then update the moved element's index in the map."),
  ],
};
