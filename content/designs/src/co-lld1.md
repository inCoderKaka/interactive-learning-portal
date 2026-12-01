=== d-lld-amazon-locker
title: Amazon Locker (object-oriented design)
topic: patterns-behavioral
tier: 2
est: 45
extra: true
prompt: Design the classes for an Amazon Locker location: compartments of different sizes, assigning a compartment to a package, generating a pickup code, opening the door on a valid code, and expiring packages that aren't collected.
--- words
- **Compartment**: one locker door, with a size (small, medium, large) and a state.
- **Assignment strategy**: the rule for choosing a compartment (smallest that fits).
- **Pickup code**: a one-time code tied to one package and compartment.
--- flow
1. **0–5**: clarify: sizes, codes, expiry, returns, concurrency of drivers and customers.
2. **5–12**: entities and states: Locker, Compartment, Package, Code, states of a compartment.
3. **12–30**: core code: assign (strategy), deposit, pickup with code validation, expiry.
4. **30–45**: extensions: returns, maintenance, concurrency, tests.
--- req
**Use cases**: driver deposits a package (system picks a compartment that fits and opens it); customer enters the code (opens the right door, frees the compartment); packages expire after N days (marked for return); staff mark compartments out of service.

**Rules**: one package per compartment; codes are single-use and expire; smallest fitting compartment preferred.
--- model
- `LockerLocation` (id, compartments, clock) — the facade.
- `Compartment` (id, size, state: FREE / OCCUPIED / OUT_OF_SERVICE) with `open()` via a `Door` hardware interface.
- `Package` (id, size, deliveredAt), `PickupCode` (hash, packageId, compartmentId, expiresAt, used).
- `AssignmentStrategy` interface; `SmallestFitStrategy`.
- `CodeGenerator` (random digits), `Notifier` for customers.
--- patterns
- **Strategy** for assignment; **state** for compartments (or an enum with guarded transitions); **facade** (`LockerLocation`) for clients; **adapter** for door hardware; **observer**/notifier for codes and reminders.
--- code
```java
enum Size { SMALL, MEDIUM, LARGE }
final class Compartment {
  final String id; final Size size; private State state = State.FREE; private String packageId;
  enum State { FREE, OCCUPIED, OUT_OF_SERVICE }
  synchronized boolean tryOccupy(String pkg) { if (state != State.FREE) return false; state = State.OCCUPIED; packageId = pkg; return true; }
  synchronized void release() { state = State.FREE; packageId = null; }
}
interface AssignmentStrategy { Optional<Compartment> pick(List<Compartment> all, Size need); }
final class SmallestFit implements AssignmentStrategy {
  public Optional<Compartment> pick(List<Compartment> all, Size need) {
    return all.stream().filter(c -> c.size.compareTo(need) >= 0)
      .sorted(Comparator.comparing(c -> c.size)).filter(c -> c.tryOccupy("pending")).findFirst();
  }
}
final class LockerLocation {
  private final Map<String, PickupCode> codes = new ConcurrentHashMap<>();
  String deposit(Package p) {
    Compartment c = strategy.pick(compartments, p.size()).orElseThrow(NoSpace::new);
    door.open(c.id);
    String code = codeGen.next();
    codes.put(hash(code), new PickupCode(p.id(), c.id, clock.now().plus(Duration.ofDays(3))));
    notifier.send(p.customer(), code);
    return c.id;
  }
  void pickup(String code) {
    PickupCode pc = codes.remove(hash(code));                   // single use
    if (pc == null || pc.expired(clock.now())) throw new InvalidCode();
    door.open(pc.compartmentId()); byId(pc.compartmentId()).release();
  }
}
```
--- ext
**Expiry**: a scheduled job scans codes past expiry, marks packages for return and frees compartments after the driver collects them.

**Concurrency**: two drivers at once: `tryOccupy` is atomic per compartment; the strategy skips taken ones.

**No space**: return a clear error; the delivery system reroutes to a nearby location.

**Tests**: smallest-fit selection; code single use; expired code rejected; concurrent deposits never share a compartment (fake clock, fake door).
--- variants
Q: Customer returns via the locker.
A: A drop-off code flow reserving a compartment for a return package.
Q: Compartments with temperature control.
A: Add a capability to Compartment; strategy filters on it.
Q: Bigger package than any free compartment.
A: Reject; suggest another location.
--- steer
Q: How do you choose a compartment?
A: A strategy (smallest that fits); swappable.
Q: Two drivers deposit simultaneously.
A: Atomic tryOccupy per compartment.
Q: How do codes stay safe?
A: Random, stored hashed, single-use, expiring.
--- pitfalls
- Choosing compartments with if-else chains in the facade
- Reusable or plain-text stored codes
- No expiry path
- Race between two deposits
--- level
- **L4**: Locker, Compartment, Package classes; assign and pickup.
- **L5**: strategy for assignment, atomic occupy, hashed single-use expiring codes, expiry job, hardware adapter, tests with fake clock.
- **L6**: returns and maintenance flows, fleet-level concerns (see the Lockers system design).
--- boxes
LockerLocation:class|compartments;codes;strategy|deposit(pkg);pickup(code)
Compartment:class|id;size;state|tryOccupy(pkg);release()
AssignmentStrategy:interface||pick(all, size)
SmallestFit:class||pick(all, size)
PickupCode:class|codeHash;packageId;compartmentId;expiresAt|expired(now)
Door:interface||open(id)
Notifier:interface||send(customer, code)
--- rels
LockerLocation>Compartment:has
LockerLocation>AssignmentStrategy:uses
SmallestFit>AssignmentStrategy:implements
LockerLocation>PickupCode:has
LockerLocation>Door:uses
LockerLocation>Notifier:uses
--- prereqs
encapsulation, strategy-template, state-pattern
--- paths
- [deep] Pick a compartment :: Strategy interface; smallest fit; swappable.
- [deep] Make codes safe :: Random, hashed, single-use, expiring.
- [failure] Two drivers deposit at once :: Atomic tryOccupy per compartment.
- [deep] Expire uncollected packages :: Scheduled scan; mark for return; free after collection.
- [variation] Returns through the locker :: Drop-off code flow.

=== d-lld-find-command
title: Linux find command API (extensible file search)
topic: patterns-creational-structural
tier: 2
est: 45
extra: true
prompt: Design an API like the Linux `find` command: search a directory tree for files matching criteria such as name pattern, size, type and modified time, combined with AND, OR and NOT, so new criteria can be added without changing existing code.
--- words
- **Filter / predicate**: a yes/no test on a file.
- **Composite**: an object that combines other objects of the same type (AND of filters).
- **Specification pattern**: business rules as combinable predicate objects.
--- flow
1. **0–5**: clarify: criteria, combinations, recursion depth, symlinks, output.
2. **5–12**: model: FileEntry, Filter interface, concrete filters, composites, searcher.
3. **12–30**: code the filters and the traversal.
4. **30–45**: extensions (new filters, depth limits, parallel search, large trees), tests.
--- req
**Use cases**: find files by name (glob/regex), size (>, <), type (file/dir), extension, modified time; combine with AND, OR, NOT; limit depth; follow or skip symlinks; return paths.

**Rules**: adding a new criterion must not modify existing filters or the searcher (open–closed).
--- model
- `FileEntry` (path, name, size, isDirectory, modifiedAt) — abstraction over the file system (testable).
- `Filter` interface `boolean matches(FileEntry)`.
- Concrete: `NameFilter`, `ExtensionFilter`, `SizeFilter(op, bytes)`, `TypeFilter`, `ModifiedAfterFilter`.
- Composites: `AndFilter(List)`, `OrFilter(List)`, `NotFilter(Filter)`.
- `FileSystem` interface (`list(dir)`) and `FileSearcher(fs, options)` doing the traversal.
- A fluent `Filters` builder for readability.
--- patterns
- **Composite / specification** for combinable filters; **strategy** for traversal (DFS vs BFS); **builder** for queries; **iterator** for streaming results lazily.
--- code
```java
interface Filter { boolean matches(FileEntry f);
  default Filter and(Filter o) { return new AndFilter(List.of(this, o)); }
  default Filter or(Filter o) { return new OrFilter(List.of(this, o)); }
  default Filter not() { return new NotFilter(this); } }
record SizeFilter(Op op, long bytes) implements Filter {
  public boolean matches(FileEntry f) { return op.test(f.size(), bytes); } }
record ExtensionFilter(String ext) implements Filter {
  public boolean matches(FileEntry f) { return f.name().endsWith("." + ext); } }
record AndFilter(List<Filter> fs) implements Filter {
  public boolean matches(FileEntry f) { return fs.stream().allMatch(x -> x.matches(f)); } }

final class FileSearcher {
  private final FileSystem fs;
  List<Path> find(Path root, Filter filter, int maxDepth) {
    List<Path> out = new ArrayList<>(); Deque<Map.Entry<Path, Integer>> stack = new ArrayDeque<>();
    Set<Path> seen = new HashSet<>(); stack.push(Map.entry(root, 0));
    while (!stack.isEmpty()) {
      var e = stack.pop(); Path dir = e.getKey();
      if (!seen.add(fs.realPath(dir))) continue;                 // symlink loops
      for (FileEntry f : fs.list(dir)) {
        if (filter.matches(f)) out.add(f.path());
        if (f.isDirectory() && e.getValue() < maxDepth) stack.push(Map.entry(f.path(), e.getValue() + 1));
      }
    }
    return out;
  }
}
// usage: searcher.find(root, new ExtensionFilter("xml").and(new SizeFilter(Op.GT, 5_000_000)), 10)
```
--- ext
**New criteria**: owner, permissions, content contains: new Filter classes only.

**Huge trees**: stream results with an iterator instead of building a list; parallel traversal with a work queue; short-circuit when a limit is reached.

**Performance**: put cheap filters first in AND (name before content); cache stat calls.

**Tests**: an in-memory FileSystem fake with a small tree; each filter; combinations; symlink loop; depth limit.
--- variants
Q: Add "-exec" (run a command on matches).
A: An `Action` interface applied to each match (visitor-like); separate from filtering.
Q: Search inside file contents.
A: `ContentFilter` reading files lazily; run after cheap filters.
Q: Distributed search over many machines.
A: Fan out the query; merge streams.
--- steer
Q: How do you add a new criterion?
A: A new Filter class; nothing else changes.
Q: How do you express (A AND B) OR NOT C?
A: Composite filters: Or(And(A, B), Not(C)).
Q: Symlinks create loops.
A: Track visited real paths.
--- pitfalls
- One big method with flags for every criterion
- No file-system abstraction (untestable)
- Recursion without depth limits or loop detection
- Expensive filters evaluated first
--- level
- **L4**: a search method taking several optional criteria.
- **L5**: Filter interface with composites (specification), FileSystem abstraction, iterative traversal with loop detection, streaming results, tests with fakes.
- **L6**: parallel and distributed traversal, cost-based filter ordering, actions as plug-ins.
--- boxes
Filter:interface||matches(file);and(f);or(f);not()
SizeFilter:class|op;bytes|matches(file)
ExtensionFilter:class|ext|matches(file)
AndFilter:class|filters|matches(file)
OrFilter:class|filters|matches(file)
NotFilter:class|filter|matches(file)
FileSearcher:class|fs|find(root, filter, depth)
FileSystem:interface||list(dir);realPath(p)
--- rels
SizeFilter>Filter:implements
ExtensionFilter>Filter:implements
AndFilter>Filter:implements
OrFilter>Filter:implements
NotFilter>Filter:implements
AndFilter>Filter:has:children
FileSearcher>FileSystem:uses
FileSearcher>Filter:uses
--- prereqs
srp-ocp, composite-bridge-flyweight, iterator-visitor
--- paths
- [deep] Add new criteria without edits :: Filter interface; one class per criterion.
- [deep] Combine criteria :: Composite And/Or/Not (specification pattern).
- [failure] Symlink loop :: Track visited real paths; depth limit.
- [deep] Millions of files :: Stream results lazily; cheap filters first; parallel traversal.
- [variation] -exec actions :: Action interface applied to matches.

=== d-lld-package-manager
title: Package system with dependencies (install order and conflicts)
topic: patterns-behavioral
tier: 2
est: 45
extra: true
prompt: Design a small package manager: packages declare dependencies on other packages (with versions); installing a package installs its dependencies first, detects cycles, avoids reinstalling what's there, and uninstalling removes packages nothing else needs.
--- words
- **Dependency graph**: packages as nodes, "needs" as edges.
- **Topological order**: an order where every package comes after its dependencies.
- **Cycle**: A needs B needs A, so no valid order exists.
- **Reference counting**: tracking how many installed packages depend on each one.
--- flow
1. **0–5**: clarify: versions (exact or ranges), conflicts, uninstall rules.
2. **5–12**: model: Package, Version, Registry, Installer, InstalledState.
3. **12–30**: code: resolve (DFS with colours), install in order, uninstall with reference counts.
4. **30–45**: version ranges, conflicts, rollback on failure, tests.
--- req
**Use cases**: register packages with dependencies; `install(p)` installs p and all transitive dependencies in a valid order, skipping installed ones; `uninstall(p)` removes p and dependencies no longer needed (unless explicitly installed); report cycles and missing packages.
--- model
- `PackageSpec` (name, version, dependencies: list of (name, constraint)).
- `Registry` (lookup specs by name and constraint).
- `Resolver` produces an install plan (topological order) or an error.
- `InstalledState` (installed packages, explicit flag, dependants count).
- `Installer` executes a plan through an `ArtifactStore`/`Fetcher` with rollback.
--- patterns
- **Command** for install/uninstall steps (undo on failure); **strategy** for version selection (latest matching); **template method** for the install step lifecycle (fetch, verify, unpack, register).
--- code
```java
final class Resolver {
  private final Registry reg;
  List<PackageSpec> plan(String name, InstalledState st) {
    List<PackageSpec> order = new ArrayList<>(); Map<String, Integer> colour = new HashMap<>(); // 1 = visiting, 2 = done
    visit(name, Constraint.any(), st, colour, order, new ArrayDeque<>());
    return order;                                    // dependencies before dependants
  }
  private void visit(String n, Constraint c, InstalledState st, Map<String, Integer> col, List<PackageSpec> out, Deque<String> path) {
    if (st.satisfies(n, c)) return;
    Integer k = col.get(n);
    if (k != null && k == 2) return;
    if (k != null && k == 1) throw new CycleException(path, n);
    col.put(n, 1); path.push(n);
    PackageSpec spec = reg.best(n, c).orElseThrow(() -> new MissingPackage(n, c));
    for (Dependency d : spec.deps()) visit(d.name(), d.constraint(), st, col, out, path);
    path.pop(); col.put(n, 2); out.add(spec);
  }
}
final class Installer {
  void install(String name) {
    List<PackageSpec> plan = resolver.plan(name, state); Deque<PackageSpec> done = new ArrayDeque<>();
    try { for (PackageSpec p : plan) { store.install(p); state.add(p); done.push(p); } state.markExplicit(name); }
    catch (RuntimeException e) { while (!done.isEmpty()) { PackageSpec p = done.pop(); store.remove(p); state.remove(p); } throw e; }
  }
}
```
--- ext
**Uninstall**: remove the package if no installed package depends on it; then walk its dependencies and remove those with zero dependants and not explicitly installed (garbage collection).

**Version conflicts**: two dependants need incompatible versions of C: either fail with a clear message, or allow side-by-side versions (like npm) depending on the ecosystem.

**Parallel install**: independent branches of the DAG can install in parallel (Kahn's algorithm by levels).

**Tests**: chain, diamond (A→B, A→C, B→D, C→D installs D once), cycle error, missing package, rollback on failure, uninstall leaves shared dependencies.
--- variants
Q: Version ranges like ^1.2.
A: A constraint solver picks the highest version satisfying all constraints; backtrack on conflicts (SAT-like in general).
Q: Build systems (targets with dependencies).
A: Same DAG; rebuild only targets whose inputs changed.
Q: Course prerequisites.
A: Same topological order (course schedule).
--- steer
Q: In what order do you install?
A: Topological order from a DFS (dependencies first).
Q: A depends on B depends on A.
A: Colouring detects the back edge; report the cycle path.
Q: Uninstall without breaking others.
A: Dependants counts; remove only unused, non-explicit packages.
Q: Installation fails halfway.
A: Roll back completed steps (commands with undo).
--- pitfalls
- Installing in arbitrary order
- No cycle detection (infinite recursion)
- Uninstalling shared dependencies
- Partial installs left behind on failure
--- level
- **L4**: recursive install of dependencies.
- **L5**: DFS with colours for order and cycles, installed state with explicit flags, rollback, uninstall garbage collection, tests for diamonds.
- **L6**: version constraint solving, parallel installs, reproducible lock files.
--- boxes
PackageSpec:class|name;version;deps|
Registry:interface||best(name, constraint)
Resolver:class|registry|plan(name, state)
InstalledState:class|installed;explicit;dependants|satisfies(n, c);add(p);remove(p)
Installer:class|resolver;store;state|install(name);uninstall(name)
ArtifactStore:interface||install(p);remove(p)
--- rels
Resolver>Registry:uses
Installer>Resolver:uses
Installer>ArtifactStore:uses
Installer>InstalledState:has
Registry>PackageSpec:has
--- prereqs
command-memento, strategy-template, dip-di
--- paths
- [deep] Compute the install order :: DFS post-order (topological), skip installed.
  - Cycle in dependencies :: Colour states; report the cycle path.
- [deep] Uninstall safely :: Dependants counts; explicit flags; garbage-collect unused.
- [failure] Install fails midway :: Roll back completed steps.
- [variation] Version ranges :: Constraint solving with backtracking.

=== d-lld-pizza-billing
title: Pizza billing system (toppings and pricing)
topic: patterns-creational-structural
tier: 1
est: 45
extra: true
prompt: Design the billing for a pizza shop: a customer picks a base pizza (size and crust), adds any toppings (each with a price, some size-dependent), may apply offers, and gets an itemised bill with taxes. New toppings and offers must be easy to add.
--- words
- **Decorator**: an object that wraps another object of the same interface and adds behaviour (a topping wrapping a pizza and adding cost).
- **Line item**: one row on the bill.
- **Offer / discount rule**: a rule that reduces the price (buy one get one, 20% off large).
--- flow
1. **0–5**: clarify: sizes, crusts, toppings, offers, taxes, combos.
2. **5–12**: model: Pizza interface, base pizzas, topping decorators, Order, Bill, Offer.
3. **12–30**: code decorators and bill computation.
4. **30–45**: offers as strategies, extensions, tests.
--- req
**Use cases**: choose base (Margherita, Farmhouse) with size (S/M/L) and crust; add toppings (cheese, olives…) multiple times; order several pizzas and sides; apply the best valid offer; bill with tax lines.

**Rules**: topping price can depend on size; adding a topping must not need edits to existing classes.
--- model
- `Pizza` interface: `description()`, `price()`, `size()`.
- `BasePizza` (name, size, crust, price table).
- `ToppingDecorator` (abstract) wrapping a `Pizza`; concrete `ExtraCheese`, `Olives`, `Jalapeno` with a size-based price table.
- `Order` (items), `Offer` interface (`apply(Order) → Discount`), `BillCalculator` (subtotal, best offer, taxes).
- Menu/catalogue for prices (data, not hard-coded).
--- patterns
- **Decorator** for toppings; **strategy** for offers; **factory** (or builder) to create pizzas from menu choices; **chain** or "best of" to pick offers.
--- code
```java
interface Pizza { String description(); Money price(); Size size(); }
record BasePizza(String name, Size size, Crust crust, Money price) implements Pizza {
  public String description() { return size + " " + name + " (" + crust + ")"; } }
abstract class Topping implements Pizza {
  protected final Pizza inner;
  Topping(Pizza p) { inner = p; }
  public Size size() { return inner.size(); }
  public String description() { return inner.description() + " + " + name(); }
  public Money price() { return inner.price().plus(cost(size())); }
  abstract String name(); abstract Money cost(Size s);
}
final class ExtraCheese extends Topping {
  ExtraCheese(Pizza p) { super(p); }
  String name() { return "extra cheese"; }
  Money cost(Size s) { return switch (s) { case SMALL -> Money.of(40); case MEDIUM -> Money.of(60); case LARGE -> Money.of(80); }; }
}
interface Offer { Money discount(Order o); String label(); }
final class BillCalculator {
  Bill bill(Order o, List<Offer> offers) {
    Money sub = o.items().stream().map(Pizza::price).reduce(Money.ZERO, Money::plus);
    Offer best = offers.stream().max(Comparator.comparing(of -> of.discount(o))).orElse(null);
    Money disc = best == null ? Money.ZERO : best.discount(o);
    Money tax = sub.minus(disc).times(taxRate);
    return new Bill(o.items(), sub, best, disc, tax, sub.minus(disc).plus(tax));
  }
}
// new ExtraCheese(new Olives(new BasePizza("Margherita", MEDIUM, THIN, Money.of(299))))
```
--- ext
**Prices as data**: load base and topping prices from a menu so marketing changes don't need code.

**Offers**: "BOGO on mediums", "20% off orders above ₹999", combos; choose the best single offer or allow stacking by rules.

**Half-and-half pizzas**: a composite of two halves with toppings per half.

**Tests**: price of decorated pizza by size; best offer chosen; tax; description string.
--- variants
Q: Toppings limited to 5 per pizza.
A: Validation in a builder that counts decorators.
Q: Loyalty points.
A: Another Offer-like strategy or post-bill rule.
Q: Different tax rates for items.
A: Tax category per item; tax lines grouped.
--- steer
Q: How do you add a new topping?
A: A new decorator class (or a data-driven generic topping); no edits elsewhere.
Q: Topping price depends on size.
A: Cost(size) table per topping.
Q: Several offers apply.
A: Offer strategies; pick the best (or stack by rules).
--- pitfalls
- A subclass per combination (PizzaWithCheeseAndOlives)
- Hard-coded prices in conditionals
- Offers inside the bill method as if-else chains
- Floating-point money
--- level
- **L4**: classes for pizzas and toppings with prices, a bill.
- **L5**: decorator for toppings, strategy offers, size-based pricing, Money type, data-driven menu, tests.
- **L6**: rule engine for promotions, half-and-half composites, extensibility for new product lines.
--- boxes
Pizza:interface||description();price();size()
BasePizza:class|name;size;crust;price|
Topping:abstract|inner: Pizza|price();cost(size)
ExtraCheese:class||cost(size)
Offer:interface||discount(order);label()
BillCalculator:class|taxRate|bill(order, offers)
Order:class|items|
--- rels
BasePizza>Pizza:implements
Topping>Pizza:implements
Topping>Pizza:has:wraps
ExtraCheese>Topping:extends
BillCalculator>Offer:uses
Order>Pizza:has
--- prereqs
polymorphism, decorator-proxy, strategy-template
--- paths
- [deep] Add toppings without subclass explosion :: Decorator wrapping a Pizza.
- [deep] Size-dependent topping prices :: cost(size) per topping; data-driven menu.
- [deep] Apply offers :: Offer strategies; best-of or stacking rules.
- [variation] Half-and-half pizzas :: Composite with toppings per half.
- [failure] Money rounding errors :: Money type with integer paise.

=== d-lld-battleship
title: Battleship game (object-oriented design)
topic: oop-solid
tier: 1
est: 45
extra: true
prompt: Design a two-player Battleship game: each player places ships on a 10×10 grid, players take turns firing at coordinates, the game reports hit, miss or sunk, and declares a winner when all of one player's ships are sunk. Support a computer opponent.
--- words
- **Fleet**: the set of ships a player places.
- **Shot**: a target coordinate; result is miss, hit or sunk.
- **Player strategy**: how a player (human or computer) chooses shots.
--- flow
1. **0–5**: clarify: board size, ship sizes, placement rules (no overlap, straight lines), turn rules, AI.
2. **5–12**: model: Game, Player, Board, Ship, Coordinate, ShotResult.
3. **12–30**: code placement validation, firing, sinking detection, win check.
4. **30–45**: AI strategy (hunt/target), extensions, tests.
--- req
**Use cases**: place ships (validate in-bounds and no overlap); take turns; fire at a coordinate (reject repeats); report miss/hit/sunk; end when a fleet is destroyed; computer player.
--- model
- `Coordinate` (row, col) value object.
- `Ship` (name, cells set, hits set): `isSunk()`.
- `Board` (size, ships, map cell → ship, shots taken): `place(ship)`, `receiveShot(c)`.
- `Player` (name, board, `ShotStrategy`).
- `Game` (players, current turn, state: SETUP / PLAYING / FINISHED).
- `ShotStrategy` interface: `HumanInput`, `RandomStrategy`, `HuntTargetStrategy`.
--- patterns
- **Strategy** for players' shot choice; **state** (or enum) for game phase; **factory** for standard fleets; value objects for coordinates.
--- code
```java
record Coordinate(int r, int c) {}
final class Ship {
  final String name; final Set<Coordinate> cells; private final Set<Coordinate> hits = new HashSet<>();
  Ship(String name, Set<Coordinate> cells) { this.name = name; this.cells = Set.copyOf(cells); }
  boolean hit(Coordinate x) { return cells.contains(x) && hits.add(x); }
  boolean isSunk() { return hits.size() == cells.size(); }
}
final class Board {
  private final int n; private final Map<Coordinate, Ship> occupied = new HashMap<>(); private final Set<Coordinate> shots = new HashSet<>();
  private final List<Ship> ships = new ArrayList<>();
  void place(Ship s) {
    for (Coordinate c : s.cells) if (c.r() < 0 || c.c() < 0 || c.r() >= n || c.c() >= n || occupied.containsKey(c)) throw new InvalidPlacement(s.name);
    s.cells.forEach(c -> occupied.put(c, s)); ships.add(s);
  }
  ShotResult receive(Coordinate c) {
    if (!shots.add(c)) throw new AlreadyShot(c);
    Ship s = occupied.get(c);
    if (s == null) return ShotResult.MISS;
    s.hit(c);
    return s.isSunk() ? ShotResult.sunk(s.name) : ShotResult.HIT;
  }
  boolean allSunk() { return ships.stream().allMatch(Ship::isSunk); }
}
final class Game {
  ShotResult fire(Coordinate c) {
    if (state != State.PLAYING) throw new IllegalStateException();
    ShotResult r = opponent().board().receive(c);
    if (opponent().board().allSunk()) { state = State.FINISHED; winner = current(); }
    else turn = 1 - turn;                     // or extra turn on hit, by rule
    return r;
  }
}
```
--- ext
**AI**: hunt mode fires on a checkerboard pattern (ships of length ≥ 2 must cover one of those cells); after a hit, target mode tries neighbours, then extends along the line.

**Rules variants**: extra turn on hit; salvo (several shots per turn); different board sizes.

**Networked play**: each player's board hidden; the server is authoritative.

**Tests**: invalid placements; repeat shot; sinking detection; winner; AI never fires twice at a cell.
--- variants
Q: Online multiplayer.
A: Server holds both boards; clients send shots; hidden information never leaves the server.
Q: Ships of irregular shapes.
A: Ships already hold arbitrary cell sets; placement validation unchanged.
Q: Replay a game.
A: Store the shot log (command list) and replay.
--- steer
Q: How does the board know a ship sank?
A: Ship tracks hits; sunk when hits = cells.
Q: How do you add a smarter computer player?
A: A new ShotStrategy (hunt/target).
Q: Validate placement.
A: In bounds and no overlap via the occupied map.
--- pitfalls
- Board logic inside the Game class
- Allowing repeat shots
- No hidden-information boundary in multiplayer
- AI hard-wired into the game loop
--- level
- **L4**: Board, Ship, Game with turns and win check.
- **L5**: value objects, placement validation, strategy for players (with hunt/target AI), game state, tests.
- **L6**: networked authoritative server, replay via command log, rule variants as strategies.
--- boxes
Game:class|players;turn;state|fire(coord);winner()
Player:class|name;board;strategy|nextShot()
Board:class|size;occupied;shots;ships|place(ship);receive(coord);allSunk()
Ship:class|name;cells;hits|hit(coord);isSunk()
Coordinate:class|r;c|
ShotStrategy:interface||next(view)
HuntTargetStrategy:class|targets|next(view)
--- rels
Game>Player:has
Player>Board:has
Player>ShotStrategy:uses
HuntTargetStrategy>ShotStrategy:implements
Board>Ship:has
Ship>Coordinate:has
--- prereqs
encapsulation, polymorphism, strategy-template
--- paths
- [deep] Detect hits and sinking :: Occupied map cell→ship; ship hit set.
- [deep] Computer opponent :: Hunt (checkerboard) and target (neighbours, line) strategy.
- [failure] Repeat shot :: Shots set; reject.
- [variation] Online multiplayer :: Authoritative server; hidden boards.
- [variation] Salvo rules :: Several shots per turn via rule strategy.

=== d-lld-music-player
title: Music streaming player (Spotify / Amazon Music, low-level design)
topic: patterns-behavioral
tier: 2
est: 45
extra: true
prompt: Design the core classes of a music app: a library of songs, albums, artists and playlists; a player with play, pause, next, previous, shuffle and repeat; a play queue that can be edited; and listening history. Keep playback modes and sources extensible.
--- words
- **Play queue**: the ordered list of upcoming songs.
- **Shuffle / repeat modes**: rules for choosing the next song.
- **Player state**: stopped, playing, paused.
--- flow
1. **0–5**: clarify: features in scope (library, playlists, player, queue, history), offline, users.
2. **5–12**: model: Song, Album, Artist, Playlist, Library, Player, PlayQueue, PlaybackMode.
3. **12–30**: code player state machine and queue navigation with modes.
4. **30–45**: extensions (podcasts, offline downloads, recommendations), tests.
--- req
**Use cases**: browse and search library; create and edit playlists; play a song, album or playlist; pause/resume; next/previous; shuffle; repeat one / all; add to queue ("play next"); history of played songs.
--- model
- `Track` (id, title, duration, artist ids, album id) — `Song` and `PodcastEpisode` implement a `Playable` interface.
- `Album`, `Artist`, `Playlist` (ordered track ids, owner).
- `Library` (repository interfaces for lookups and search).
- `PlayQueue` (current index, items, "play next" inserts).
- `PlaybackOrder` strategy: `Sequential`, `Shuffle` (a shuffled index order), with `RepeatMode` (OFF, ONE, ALL).
- `Player` with `PlayerState` (Stopped, Playing, Paused) and an `AudioOutput` interface.
- `HistoryListener` (observer) recording plays.
--- patterns
- **State** for the player; **strategy** for ordering; **observer** for history, UI and scrobbling; **iterator** over the queue; **adapter** for audio backends.
--- code
```java
interface Playable { String id(); Duration length(); }
interface PlaybackOrder { int next(int current, int size, RepeatMode repeat); int prev(int current, int size); }
final class ShuffleOrder implements PlaybackOrder {
  private List<Integer> perm; private int pos;
  ShuffleOrder(int size, Random rnd) { perm = new ArrayList<>(IntStream.range(0, size).boxed().toList()); Collections.shuffle(perm, rnd); }
  public int next(int cur, int size, RepeatMode r) {
    if (r == RepeatMode.ONE) return cur;
    if (++pos >= perm.size()) { if (r == RepeatMode.OFF) return -1; pos = 0; }
    return perm.get(pos);
  }
  public int prev(int cur, int size) { return perm.get(Math.max(0, --pos)); }
}
final class Player {
  private PlayerState state = PlayerState.STOPPED; private final PlayQueue queue; private PlaybackOrder order;
  private final List<PlayListener> listeners = new ArrayList<>();
  void play(List<Playable> items, int start) { queue.replace(items, start); startCurrent(); }
  void pause() { if (state == PlayerState.PLAYING) { audio.pause(); state = PlayerState.PAUSED; } }
  void next() {
    int n = order.next(queue.index(), queue.size(), repeat);
    if (n < 0) { stop(); return; }
    queue.moveTo(n); startCurrent();
  }
  private void startCurrent() { audio.play(queue.current()); state = PlayerState.PLAYING; listeners.forEach(l -> l.onPlay(queue.current())); }
  void onTrackEnded() { next(); }   // called by the audio backend
}
```
--- ext
**Play next / add to queue**: PlayQueue keeps a user-added segment before the context items.

**Offline**: a `TrackSource` strategy (stream vs downloaded file); licence checks for downloads.

**History and recommendations**: listeners publish play events; history stored; recommendations elsewhere.

**Tests**: next/prev with each mode; repeat one; queue insertions; state transitions (pause when stopped is a no-op); listeners called.
--- variants
Q: Collaborative playlists.
A: Playlist edits by several users with ordering conflicts (versioned edits).
Q: Podcasts with resume position.
A: Playable episodes store last position; player resumes.
Q: Crossfade.
A: An audio output decorator mixing the end of one track with the start of the next.
--- steer
Q: How do you implement shuffle without repeats?
A: A shuffled permutation of indices; walk it; reshuffle on repeat-all.
Q: Where do playback modes live?
A: PlaybackOrder strategies plus RepeatMode; Player delegates.
Q: Record history without coupling.
A: Observers on play events.
--- pitfalls
- if-else for every mode inside next()
- Random next song that repeats immediately
- History written directly by the player
- No state machine for play/pause/stop
--- level
- **L4**: Song, Playlist, Player with play/next/pause.
- **L5**: state pattern, ordering strategies with repeat modes, queue with play-next, observers, audio adapter, tests.
- **L6**: offline and licensing, collaborative playlists, cross-device playback handoff.
--- boxes
Player:class|state;queue;order;repeat|play(items, i);pause();next();prev()
PlayQueue:class|items;index|replace();moveTo(i);current()
PlaybackOrder:interface||next(cur, size, repeat);prev(cur, size)
ShuffleOrder:class|perm;pos|next();prev()
Playable:interface||id();length()
Playlist:class|id;owner;trackIds|add();remove();move()
PlayListener:interface||onPlay(item)
AudioOutput:interface||play(item);pause()
--- rels
Player>PlayQueue:has
Player>PlaybackOrder:uses
ShuffleOrder>PlaybackOrder:implements
Player>PlayListener:uses
Player>AudioOutput:uses
PlayQueue>Playable:has
--- prereqs
state-pattern, strategy-template, observer-pattern
--- paths
- [deep] Shuffle without repeats :: Shuffled permutation of indices; reshuffle on repeat-all.
- [deep] Playback modes :: Ordering strategies + repeat mode.
- [deep] Player states :: State pattern: stopped, playing, paused.
- [deep] Listening history :: Observer on play events.
- [variation] Podcasts that resume :: Stored positions per episode.

=== d-lld-leave-manager
title: Leave management application
topic: lld-quality
tier: 1
est: 45
extra: true
prompt: Design a leave management system for a company: employees apply for leave of different types (casual, sick, earned), managers approve or reject, balances are tracked with yearly accrual and carry-forward rules, and holidays and weekends are excluded when counting days.
--- words
- **Leave type**: a category with its own rules (annual quota, carry-forward cap, documents needed).
- **Accrual**: earning leave over time (1.5 days per month).
- **Approval workflow**: who must approve a request (manager, then HR for long leaves).
--- flow
1. **0–5**: clarify: leave types and rules, approvals, half days, holidays, cancellations.
2. **5–12**: model: Employee, LeaveType (policy), LeaveRequest (state), LeaveBalance, HolidayCalendar, ApprovalChain.
3. **12–30**: code: apply (validate, count working days, check balance), approve/reject, cancel.
4. **30–45**: accrual and year-end, extensions, tests.
--- req
**Use cases**: apply for leave (type, dates, half-day); see balances; manager approves/rejects with comments; cancel (restore balance); accrual monthly; year-end carry-forward; notify people; reports.

**Rules**: working days only (exclude weekends and holidays of the employee's location); no overlapping requests; balance can't go below zero except for allowed types (unpaid).
--- model
- `Employee` (id, manager, location).
- `LeavePolicy` per type: quota, accrual rule, carry-forward cap, allowsNegative, needsDocument — rules as strategies.
- `LeaveBalance` (employee, type, available, pending).
- `LeaveRequest` with state: PENDING → APPROVED | REJECTED | CANCELLED.
- `WorkingDayCalculator` (weekends + `HolidayCalendar` by location).
- `ApprovalChain` (handlers: manager, HR if > 5 days).
- `LeaveService` facade; `Notifier` observer.
--- patterns
- **Strategy** for leave policies and accrual; **state** for requests; **chain of responsibility** for approvals; **observer** for notifications; **repository** interfaces for persistence.
--- code
```java
final class LeaveService {
  LeaveRequest apply(String empId, LeaveType type, LocalDate from, LocalDate to, boolean halfDay) {
    Employee e = employees.get(empId);
    double days = halfDay ? 0.5 : calc.workingDays(from, to, e.location());
    if (days == 0) throw new InvalidRequest("no working days");
    if (requests.overlaps(empId, from, to)) throw new InvalidRequest("overlaps an existing request");
    LeavePolicy p = policies.of(type);
    LeaveBalance b = balances.get(empId, type);
    if (!p.allowsNegative() && b.available() - b.pending() < days) throw new InsufficientBalance();
    b.addPending(days);
    LeaveRequest r = requests.save(new LeaveRequest(empId, type, from, to, days));
    chain.route(r).forEach(approver -> notifier.approvalNeeded(approver, r));
    return r;
  }
  void approve(String reqId, String approverId) {
    LeaveRequest r = requests.get(reqId);
    r.approve(approverId);                         // state check inside; may need next approver
    if (r.isFullyApproved()) { LeaveBalance b = balances.get(r.empId(), r.type()); b.commit(r.days()); notifier.approved(r); }
  }
}
final class WorkingDayCalculator {
  double workingDays(LocalDate a, LocalDate b, String loc) {
    return a.datesUntil(b.plusDays(1)).filter(d -> d.getDayOfWeek().getValue() < 6 && !holidays.isHoliday(loc, d)).count();
  }
}
```
--- ext
**Accrual**: a monthly job applies each policy's accrual strategy; year-end applies carry-forward caps and expires the rest.

**Cancellations**: cancelling pending releases pending days; cancelling approved future leave restores balance (state transitions guard what's allowed).

**Concurrency**: two requests at once could overspend: lock per (employee, type) or optimistic version on the balance.

**Tests**: working days across weekends and holidays; insufficient balance; overlap; approval chain for long leaves; accrual and carry-forward.
--- variants
Q: Different policies per country.
A: Policy lookup by (type, location); holidays per location.
Q: Leave encashment at year end.
A: A policy rule converting unused days to pay.
Q: Team calendar showing who's off.
A: Query approved requests by team and date range.
--- steer
Q: How do you count leave days?
A: Working-day calculator excluding weekends and location holidays; half days.
Q: Long leave needs HR approval too.
A: Approval chain of handlers by rule.
Q: New leave type with different rules.
A: New policy strategy; no changes elsewhere.
Q: Two requests race on the balance.
A: Lock or version per balance.
--- pitfalls
- Counting calendar days
- Hard-coded rules per type in if-else
- Deducting balance at apply time with no pending state
- No overlap check
--- level
- **L4**: employees, requests, balances, approve/reject.
- **L5**: policy strategies, request state machine, approval chain, working-day calculator, pending vs committed balances, accrual jobs, tests.
- **L6**: multi-country rules engine, audit and compliance, calendar integrations.
--- boxes
LeaveService:class|policies;balances;requests;chain|apply();approve();reject();cancel()
LeavePolicy:interface||quota();accrue(month);allowsNegative()
LeaveRequest:class|id;empId;type;from;to;days;state|approve(by);reject(by);cancel()
LeaveBalance:class|available;pending|addPending(d);commit(d);release(d)
WorkingDayCalculator:class|holidays|workingDays(a, b, loc)
ApprovalChain:class|handlers|route(request)
Notifier:interface||approvalNeeded();approved()
--- rels
LeaveService>LeavePolicy:uses
LeaveService>LeaveRequest:has
LeaveService>LeaveBalance:uses
LeaveService>WorkingDayCalculator:uses
LeaveService>ApprovalChain:uses
LeaveService>Notifier:uses
--- prereqs
state-pattern, chain-of-responsibility, modelling-data
--- paths
- [deep] Count leave days correctly :: Working days excluding weekends and location holidays; half days.
- [deep] Approval rules :: Chain of handlers (manager, HR for long leave).
- [deep] Balances :: Pending vs committed; release on cancel; accrual jobs.
- [failure] Two requests race :: Lock or optimistic version per balance.
- [variation] Per-country policies :: Policy lookup by type and location.
