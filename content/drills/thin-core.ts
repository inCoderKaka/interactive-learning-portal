import type { Drill } from "@/lib/types";
import { blank, bug, guess, match, odd, order, pick, tf } from "@/lib/drills";

/**
 * More drills for the DSA and design chapters that had the fewest play questions (req4 #20 follow-up, 2026-12-06):
 * matrices, monotonic deques, tries and frontend design. Each `why` explains the idea so a miss teaches.
 */
export const thinCoreDrills: Record<string, Drill[]> = {
  matrix: [
    pick("Rotating an n×n matrix 90° clockwise: where does cell (i, j) go?", ["*(j, n − 1 − i)", "(n − 1 − j, i)", "(j, i)", "(n − 1 − i, n − 1 − j)"], "Check on [[1,2],[3,4]]: 1 at (0,0) moves to (0,1), giving [[3,1],[4,2]]. (j, i) is a transpose; (n−1−i, n−1−j) is 180°."),
    pick("Fastest in-place way to rotate a matrix 180°?", ["*Reverse each row, then reverse the order of the rows", "Transpose twice", "Transpose, then reverse each row", "Swap the two diagonals"], "Two clockwise rotations would also work, but reversing rows and row order is simpler and does half the swaps."),
    tf("Cells on the same anti-diagonal share the same value of r + c.", true, "Main diagonals share r − c. Bucketing by r + c drives Diagonal Traverse; by r − c, Sort the Matrix Diagonally."),
    pick("Matrix with 5 columns, flattened row by row. Where is flat index 17?", ["*Row 3, column 2", "Row 2, column 3", "Row 3, column 1", "Row 4, column 2"], "row = 17 ÷ 5 = 3, col = 17 mod 5 = 2. The same mapping drives binary search over a fully sorted matrix."),
    bug("Spiral order. Which line double-counts on a single-row matrix?", `
while top <= bottom and left <= right:
    for c in range(left, right + 1): out.append(m[top][c])
    top += 1
    for r in range(top, bottom + 1): out.append(m[r][right])
    right -= 1
    for c in range(right, left - 1, -1): out.append(m[bottom][c])
    bottom -= 1
    if left <= right:
        for r in range(bottom, top - 1, -1): out.append(m[r][left])
        left += 1`, 6, "The bottom leg needs a guard `if top <= bottom:`. On [[1,2,3]], top has already passed bottom, so the leg walks row 0 again backwards and appends 2, 1 a second time."),
    pick("Bit-encoded Game of Life: a cell holds 2 (binary 10). What does that mean?", ["*Dead now, alive in the next generation", "Alive now, dead next", "Alive now and next", "Dead now and next"], "Bit 0 is the current state, bit 1 the next. Count neighbours from bit 0 only, then shift every cell right by 1 at the end."),
    pick("Set Matrix Zeroes in O(1) space: why are the first row and column processed last?", ["*They hold the markers; zeroing them early would wipe the information and spread zeros wrongly", "They're always zero", "It's faster to scan them last", "They can't contain zeros"], "Two booleans remember whether row 0 and column 0 themselves had a zero."),
    tf("Staircase search in a row- and column-sorted matrix can start at the top-left corner.", false, "From the top-left, both moves (right and down) increase the value, so a comparison can't rule anything out. Start top-right or bottom-left, where one move goes up and the other down."),
    pick("Counting entries ≤ x in a row- and column-sorted matrix, starting bottom-left: when a[r][c] ≤ x…", ["*Add r + 1 (the whole column above is ≤ x) and move right", "Add 1 and move up", "Add c + 1 and move down", "Stop: you're done"], "Otherwise move up. O(R + C) per count, which drives 'k-th smallest' by binary searching on the value."),
    match("Match the sorted-matrix shape to its best search.", [["Fully sorted (row after row)", "One binary search over r·c flat indices"], ["Rows and columns sorted", "Staircase from the top-right: O(R + C)"], ["R much smaller than C, rows sorted", "Binary search each row: O(R log C)"], ["Rows of 0s then 1s; leftmost 1", "Top-right walk: on 1 go left, on 0 go down"]]),
  ],

  "mono-deque": [
    pick("Sliding-window minimum: when do you pop from the back?", ["*While a[back] ≥ a[i]", "While a[back] ≤ a[i]", "When the back index leaves the window", "Never"], "For a minimum, keep values increasing: an older, larger value can never be the minimum while the new smaller one is in the window."),
    pick("Window size k at index i: when does the front leave?", ["*When its index ≤ i − k", "When its value is the smallest", "When the deque has k items", "Every k steps"], "Only one index can expire per step, so a single if-check is enough."),
    order("Sliding-window maximum, for each new index i: put the steps in order.", ["Pop the back while its value ≤ a[i]", "Push i on the back", "Pop the front if it has left the window", "Once i ≥ k − 1, record a[front] as the window max"], "Each index is pushed and popped at most once: O(n) total."),
    pick("Why can't a plain two-pointer window solve 'shortest subarray with sum ≥ K' when negatives are allowed?", ["*With negatives, growing a window can lower its sum, so shrinking from the left isn't safe", "The array is too long", "Prefix sums don't work with negatives", "K could be zero"], "The fix: prefix sums plus an increasing deque of start indices (LC 862)."),
    pick("Longest subarray where max − min ≤ limit. Data structures?", ["*Two monotonic deques (one for max, one for min), shrinking the left edge when the gap exceeds limit", "One heap", "A sorted array rebuilt each step", "A trie"], "Both deques give their extreme in O(1), so the whole scan is O(n)."),
    pick("Constrained Subsequence Sum (LC 1425): the transition?", ["*dp[i] = nums[i] + max(0, max of dp over the last k indices)", "dp[i] = max(dp[i−1], nums[i])", "dp[i] = sum of the last k nums", "dp[i] = nums[i] × k"], "max(0, …) lets the subsequence start fresh at i. The window max comes from a deque in amortised O(1)."),
    pick("A max-heap instead of a deque for window-max DP costs…", ["*O(n log n), removing out-of-window entries lazily when they reach the top", "O(n)", "O(nk)", "O(n²)"], "Simpler to get right; slower. The deque is O(n) because dominated entries are dropped for good."),
    tf("In Python, list.pop(0) is O(1), so a list is fine as a BFS queue.", false, "pop(0) shifts every remaining element: O(n). Use collections.deque (or ArrayDeque in Java)."),
    pick("In a circular buffer, head == tail. How do you tell 'full' from 'empty'?", ["*Track the size (or always keep one slot empty)", "Check whether head is zero", "You can't", "Compare the first and last values"], "Positions wrap modulo the capacity, so the indices alone are ambiguous."),
    pick("When does the monotonic-deque speed-up stop working for DP?", ["*When the candidate's value depends on both i and j (e.g. a product), so candidates can't be ranked once", "When k is large", "When values are negative", "When the window moves forward"], "Then reach for the convex hull trick or a Li Chao tree."),
  ],

  tries: [
    pick("Maximum XOR with a binary trie: why is going greedy from the top bit always right?", ["*A higher bit is worth more than all lower bits together (2ᵏ > 2ᵏ − 1)", "Lower bits are usually zero", "The trie is sorted", "XOR is commutative"], "Winning bit k beats any combination of the bits below it, so fix bits top-down."),
    pick("Maximum XOR of any subarray: what goes in the binary trie?", ["*Prefix XORs, inserting 0 first", "The raw array values", "Pairwise XORs", "Suffix sums"], "XOR of a[i..j] = P[j+1] XOR P[i]. For each prefix, find the best earlier prefix in the trie. Inserting 0 covers subarrays starting at index 0."),
    pick("Minimum XOR of any pair in an array: simplest method?", ["*Sort, then check adjacent pairs", "A binary trie, walking toward the same bit", "Try every pair", "XOR everything together"], "The minimum XOR pair is always adjacent in sorted order. (A trie also works, but sorting is simpler.)"),
    pick("Word Search II: how do you avoid reporting the same word twice?", ["*Clear the word stored at its end node once it's found", "Keep a set of found words and check it on each step", "Search each word separately", "Sort the words first"], "Clearing it also lets you prune that node if it has no children left, shrinking the search."),
    pick("Stream of characters (LC 1032): after each new letter, does any word end here?", ["*Insert reversed words in a trie; walk it backwards from the newest letter", "Re-scan all words each time", "Use a hash set of every suffix", "Sort the stream"], "Keep only the last maxLen letters. Aho–Corasick is the general version for many patterns."),
    tf("A hash set of words answers startsWith(prefix) as efficiently as a trie.", false, "A hash set answers whole-word lookups only. For prefixes you'd have to store every prefix of every word; a trie gets them for free."),
    pick("Add-and-search with '.' wildcards (LC 211): what happens at a '.'?", ["*Try every child of the current node (DFS)", "Skip the character", "Match only 'a'", "Return false"], "Each '.' can branch into up to 26 paths, so many dots make searches slow."),
    pick("Replace Words (LC 648): replace each word by its shortest root from a dictionary. Trie walk?", ["*Walk down the word and stop at the first node marked as a word end", "Walk to the deepest match", "Check every root separately", "Sort the dictionary"], "The first end flag on the path is the shortest root."),
    match("Match the trie node design to its trade-off.", [["Array of 26 children", "Fastest; wastes memory on sparse nodes"], ["Hash-map children", "Compact; handles large alphabets like Unicode"], ["Radix (compressed) tree", "Merges single-child chains; fewer nodes"], ["Ternary search tree", "Three pointers per node; in between"]]),
  ],

  "frontend-design": [
    order("The RADIO framework: put the letters' steps in order.", ["Requirements: users, devices, flows, non-functional needs", "Architecture: component tree, where state lives, rendering", "Data model: client entities, normalised by id", "Interface: API calls, real-time, props and events", "Optimisations: performance, network, a11y, security, i18n"], "Frontend rounds score the client side; the backend is just an API."),
    pick("Autocomplete feels slow and shows results for old keystrokes. Fix?", ["*Debounce input (~150 ms) and cancel or ignore stale requests", "Fire a request on every keystroke", "Wait for Enter", "Raise the server timeout"], "A prefix cache makes repeated prefixes instant. Escape the suggestion text to avoid XSS."),
    odd("Three are common frontend-design-round mistakes. Which is not?", ["Drawing only backend boxes", "No loading, empty or error states", "Treating accessibility as an afterthought", "*Normalising client entities by id"], "Normalising is good practice: one update to an entity refreshes every view that shows it."),
    match("Match the rendering strategy to its best use.", [["SSG (static at build time)", "Docs and marketing pages"], ["CSR (client-side rendering)", "Logged-in dashboards with live data"], ["SSR + streaming", "Fresh, ranked pages that need SEO"], ["ISR", "Static pages rebuilt in the background"]]),
    pick("What is hydration?", ["*Attaching JavaScript behaviour to server-rendered HTML so it becomes interactive", "Loading images lazily", "Caching API responses", "Compressing HTML"], "It re-runs components in the browser, which is costly. Split and defer it (islands, server components)."),
    pick("What does streaming SSR improve?", ["*Users see the page's fast parts before slow data is ready", "SEO only", "Bundle size", "Server CPU use"], "HTML is sent in chunks as each part's data arrives, instead of waiting for the slowest query."),
    match("Match the state to where it should live.", [["Server data (lists, profiles)", "A query cache with keys and freshness rules"], ["Open/closed menus", "Component state or a small store"], ["Current filters and page", "The URL, so it can be shared"], ["Offline drafts", "IndexedDB"]]),
    pick("You need live updates from server to client only, e.g. a score ticker. Simplest channel?", ["*Server-Sent Events (one-way, reconnects automatically)", "WebSockets", "Polling every 100 ms", "Long-lived GraphQL mutations"], "Use WebSockets when the client must push frequently too (chat, presence, collaboration)."),
    tf("After a live connection reconnects, the client can trust that it missed no events.", false, "Events sent while disconnected are lost. Refetch the visible data after reconnecting."),
    pick("What does stale-while-revalidate do?", ["*Shows the cached data at once, then refreshes it in the background", "Blocks until fresh data arrives", "Deletes stale data", "Retries failed requests"], "Instant screens, eventually fresh: the default in query libraries."),
    order("Offline-capable writes: put the steps in order.", ["Save the change to a mutation queue in IndexedDB", "Show it in the UI right away", "When back online, replay the queue with idempotency keys", "Resolve conflicts using versions", "Remove confirmed entries from the queue"], "Idempotency keys make replays safe if a request was actually received before the connection dropped."),
    match("Match the Core Web Vital to its 'good' threshold (75th percentile).", [["LCP", "Under 2.5 s"], ["INP", "Under 200 ms"], ["CLS", "Under 0.1"]]),
    odd("Three of these improve LCP. Which hurts it?", ["Preloading the hero image", "Serving AVIF/WebP with srcset", "Serving from a CDN", "*Lazy-loading the hero image"], "Lazy-loading delays the largest visible element, which is exactly what LCP times."),
    pick("Clicks feel laggy (poor INP). Most likely culprit?", ["*Long JavaScript tasks blocking the main thread", "Slow images", "Missing alt text", "A slow CDN"], "Ship and split less JS, keep tasks under 50 ms, move heavy work to web workers, virtualise long lists."),
    pick("Lab (Lighthouse) and field (real-user) scores disagree. Which reflects users?", ["*Field data (RUM, CrUX)", "Lab data", "Whichever is higher", "Neither"], "Lab runs are repeatable for debugging; field data is what real devices and networks experience."),
    pick("A modal opens. What should happen to keyboard focus?", ["*Move into the modal, stay trapped inside, and return to the trigger on close", "Stay on the page behind", "Jump to the top of the page", "Nothing special"], "Otherwise keyboard and screen-reader users get lost behind the overlay."),
    guess("Minimum contrast ratio for normal body text under WCAG AA?", { min: 1, max: 10, answer: 4.5, tol: 0.3 }, "4.5:1 for normal text (3:1 for large text). Also: don't use colour alone to convey meaning."),
    tf("Automated tools like axe catch most accessibility problems.", false, "Roughly a third. Keyboard walkthroughs and screen-reader checks find the rest."),
    pick("Where should an access token live to resist XSS theft?", ["*In memory (short-lived), with the refresh token in an HttpOnly, Secure, SameSite cookie", "localStorage", "A global JS variable that never expires", "The URL"], "Any script on the page can read localStorage, including an injected one. HttpOnly cookies can't be read by scripts, but then you need CSRF defences."),
    pick("Which header stops your site being framed by another site (clickjacking)?", ["*CSP frame-ancestors (or X-Frame-Options)", "CORS Access-Control-Allow-Origin", "HSTS", "SRI"], "CORS controls who can read your responses; it doesn't stop framing."),
    blank("Subresource Integrity (SRI) checks a third-party script's ___ before running it.", ["*hash", "author", "size", "licence"], "If a CDN is compromised and the file changes, the browser refuses to run it."),
  ],
};
