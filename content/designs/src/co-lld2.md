=== d-lld-flight-booking
title: Flight booking with route search (machine coding)
topic: patterns-behavioral
tier: 2
est: 90
extra: true
prompt: Build (in 90 minutes, working code) a flight booking system: airlines add flights between cities with price and departure time; users search routes from A to B that are cheapest or have the fewest hops (with connection-time rules), filter by meal availability, and book seats.
--- words
- **Route**: a sequence of flights from source to destination.
- **Hop**: one flight in a route; fewest hops = fewest flights.
- **Layover**: waiting time between connecting flights (must be at least a minimum).
- **Machine coding**: building a runnable program with a demo in the round.
--- flow
1. **0–10**: requirements and scope; agree on an in-memory store and a CLI or main() demo.
2. **10–25**: model: City, Flight, Route, SearchCriteria, RouteStrategy, Booking.
3. **25–70**: code: add flights, search (Dijkstra for cheapest, BFS for fewest hops), filters, booking with seat counts.
4. **70–90**: demo, edge cases, an extension the interviewer adds.
--- req
**Use cases**: add flight (airline, from, to, departure, arrival, price, seats, meal); search cheapest route and fewest-hop route between two cities on a date; filter "meal on every flight"; book a route for N passengers (seats decremented on every leg atomically); cancel.

**Rules**: connections need ≥ 60 minutes layover; no cycles; ties broken by earliest arrival.
--- model
- `Flight` (id, airline, from, to, dep, arr, price, seatsLeft, hasMeal).
- `FlightRepository` (in-memory: map city → outgoing flights sorted by departure).
- `Route` (list of flights; totals).
- `SearchCriteria` (from, to, date, filters list).
- `RouteFinder` interface; `CheapestRouteFinder` (Dijkstra on price), `FewestHopsFinder` (BFS by hops then price).
- `FlightFilter` interface (meal, airline, max stops).
- `BookingService` (book, cancel) with per-flight locking.
--- patterns
- **Strategy** for route finding and filters; **repository** for storage; **facade** service for the demo; **template**-like shared search state (time-aware relaxation).
--- code
```java
final class CheapestRouteFinder implements RouteFinder {
  public Optional<Route> find(String from, String to, LocalDateTime earliest, Predicate<Flight> ok) {
    record S(Money cost, LocalDateTime readyAt, String city, Route route) {}
    PriorityQueue<S> pq = new PriorityQueue<>(Comparator.comparing(S::cost).thenComparing(S::readyAt));
    pq.add(new S(Money.ZERO, earliest, from, Route.empty()));
    Map<String, Money> best = new HashMap<>();
    while (!pq.isEmpty()) {
      S s = pq.poll();
      if (s.city().equals(to)) return Optional.of(s.route());
      if (best.containsKey(s.city()) && best.get(s.city()).compareTo(s.cost()) <= 0 && !s.city().equals(from)) continue;
      best.put(s.city(), s.cost());
      for (Flight f : repo.departures(s.city(), s.readyAt())) {          // departs at or after readyAt
        if (!ok.test(f) || f.seatsLeft() <= 0 || s.route().visits(f.to())) continue;
        pq.add(new S(s.cost().plus(f.price()), f.arr().plusMinutes(60), f.to(), s.route().plus(f)));
      }
    }
    return Optional.empty();
  }
}
final class BookingService {
  Booking book(Route r, int pax) {
    List<Flight> legs = r.flights().stream().sorted(Comparator.comparing(Flight::id)).toList(); // fixed lock order
    legs.forEach(f -> f.lock().lock());
    try {
      if (legs.stream().anyMatch(f -> f.seatsLeft() < pax)) throw new NoSeats();
      legs.forEach(f -> f.take(pax));
      return bookings.save(new Booking(r, pax));
    } finally { legs.forEach(f -> f.lock().unlock()); }
  }
}
```
--- ext
**Fewest hops**: BFS layer by layer over cities with the same time rule; among equal hops, the cheapest.

**Filters**: compose predicates (meal on every leg, airline, max price).

**Edge cases**: no route; same source and destination; overnight connections; full flights.

**Demo**: main() adds 8 flights, runs both searches with and without the meal filter, books, shows seats decremented.

**Tests**: cheapest vs fewest hops differ; layover rule; no cycles; atomic multi-leg booking.
--- variants
Q: Round trips.
A: Two searches, combined; return date criteria.
Q: Dynamic pricing by seats left.
A: Pricing strategy per flight.
Q: Top 3 cheapest routes.
A: Continue popping from the priority queue (k shortest paths, simple variant).
--- steer
Q: Cheapest vs fewest hops?
A: Dijkstra on price vs BFS on hops; strategies behind one interface.
Q: Connections must be feasible in time.
A: Edges valid only if departure ≥ arrival + layover.
Q: Book a 2-leg route for 3 people.
A: Lock legs in a fixed order; check all; decrement all.
--- pitfalls
- Ignoring departure times in the graph search
- Booking legs one by one without atomicity
- One giant method with mode flags
- No runnable demo
--- level
- **L4**: flights in memory, a search that works for direct and one-stop.
- **L5**: time-aware Dijkstra and BFS strategies, composable filters, atomic multi-leg booking, demo and tests.
- **L6**: k-best routes, pricing strategies, scaling to real inventory (GDS).
--- boxes
Flight:class|id;from;to;dep;arr;price;seatsLeft;hasMeal|take(n)
FlightRepository:interface||add(f);departures(city, after)
RouteFinder:interface||find(from, to, earliest, filter)
CheapestRouteFinder:class|repo|find()
FewestHopsFinder:class|repo|find()
Route:class|flights|totalPrice();hops()
BookingService:class|bookings|book(route, pax);cancel(id)
--- rels
CheapestRouteFinder>RouteFinder:implements
FewestHopsFinder>RouteFinder:implements
CheapestRouteFinder>FlightRepository:uses
FewestHopsFinder>FlightRepository:uses
Route>Flight:has
BookingService>Flight:uses
--- prereqs
strategy-template, ood-core-code, deadlock
--- paths
- [deep] Find the cheapest route :: Time-aware Dijkstra on price; layover rule.
  - Fewest hops instead :: BFS by layers, cheapest among equal hops.
- [deep] Filter by meal :: Composable predicates passed to finders.
- [failure] Two users book the last seats :: Lock legs in fixed order; check and decrement atomically.
- [variation] Top 3 routes :: Keep popping the priority queue.

=== d-lld-train-reservation
title: Train seat reservation (IRCTC-style, with segments)
topic: patterns-behavioral
tier: 2
est: 45
extra: true
prompt: Design the classes and database schema for train seat booking: a train runs through stations, a passenger books from station A to station B, the same seat can be sold for non-overlapping segments of the journey, and when seats run out passengers go on a waiting list with automatic confirmation on cancellations.
--- words
- **Segment**: the part of the route between two stations.
- **Berth / seat**: a physical place in a coach; reusable for different segments.
- **Waiting list (WL)**: queued bookings confirmed when seats free up.
- **RAC**: reservation against cancellation (a shared berth), an Indian Railways concept.
--- flow
1. **0–5**: clarify: classes, segments, quotas, waiting list, cancellations, concurrency.
2. **5–15**: model: Train, Station, Run (train on a date), Coach, Seat, Booking, Segment occupancy, WaitingList.
3. **15–35**: code: availability for a segment, seat allocation, waiting list, cancellation promotion; schema.
4. **35–45**: concurrency (Tatkal rush), extensions, tests.
--- req
**Use cases**: search availability for (train, date, class, from, to); book N passengers; allocate seats free for the whole segment; waiting list when none; cancel and auto-promote waitlisted bookings; show PNR status.

**Rules**: a seat is free for [i, j) if no booking on it overlaps stations i..j; waiting list in order; no double allocation.
--- model
- `Train` (route: ordered stations with index), `TrainRun` (train, date, coaches).
- `Seat` (coach, number, class) with an occupancy bitset over segments (station index i to i+1).
- `Booking` (PNR, run, from, to, passengers, status: CONFIRMED / WAITLIST / CANCELLED, seats).
- `SeatAllocator` strategy (first fit, prefer lower berths, keep families together).
- `WaitingList` per (run, class): FIFO of bookings.
- **Schema**: `train_run(id, train_id, date)`, `seat(id, run_id, coach, number, class)`, `seat_segment(seat_id, segment_index, booking_id)` (unique on seat_id, segment_index), `booking(pnr, run_id, from_idx, to_idx, status, created_at)`, `booking_seat(pnr, passenger_no, seat_id)`.
--- patterns
- **Strategy** for seat allocation; **state** for booking status; **observer** to promote waiting lists on cancellation; repository interfaces.
--- code
```java
final class Seat {
  final String id; private final BitSet used;           // bit k = segment k (station k to k+1) taken
  Seat(String id, int segments) { this.id = id; used = new BitSet(segments); }
  synchronized boolean freeFor(int from, int to) { return used.get(from, to).isEmpty(); }
  synchronized boolean take(int from, int to) { if (!freeFor(from, to)) return false; used.set(from, to); return true; }
  synchronized void release(int from, int to) { used.clear(from, to); }
}
final class ReservationService {
  Booking book(TrainRun run, CabinClass cls, int from, int to, List<Passenger> pax) {
    synchronized (run.lockFor(cls)) {                         // one booking at a time per run+class
      List<Seat> picked = allocator.pick(run.seats(cls), from, to, pax.size());
      if (picked.size() == pax.size()) { picked.forEach(s -> s.take(from, to)); return repo.save(Booking.confirmed(run, from, to, pax, picked)); }
      Booking b = repo.save(Booking.waitlisted(run, from, to, pax));
      waitlist(run, cls).add(b);
      return b;
    }
  }
  void cancel(String pnr) {
    Booking b = repo.get(pnr);
    synchronized (b.run().lockFor(b.cls())) {
      b.seats().forEach(s -> s.release(b.from(), b.to())); b.cancel();
      promote(b.run(), b.cls());                             // try waiting list in order
    }
  }
}
```
--- ext
**Promotion**: walk the waiting list in order; confirm the first bookings that now fit their segments (a later short-segment booking may fit before an earlier long one: policy decides strict order vs best fit).

**Concurrency at Tatkal time**: per (run, class) serialisation in one process is fine for a demo; at scale, the database's unique (seat, segment) constraint is the real guard; inventory counters per segment speed up availability.

**Availability query**: count seats with free bitsets for [from, to); cache per (run, class, from, to) briefly.

**Tests**: seat reused for non-overlapping segments; overlapping rejected; waiting list promotion on cancel; partial cancellations.
--- variants
Q: RAC (two passengers share a berth).
A: A seat type with capacity 2 for RAC; promotion RAC → confirmed.
Q: Quotas (ladies, senior citizen, Tatkal).
A: Seats tagged by quota; allocator respects quotas; release unused quota near departure.
Q: Group bookings together.
A: Allocator strategy preferring same coach and adjacent numbers.
--- steer
Q: Can one seat be sold twice on the same run?
A: Yes for non-overlapping segments: bitset per seat over segments.
Q: Schema for segment occupancy?
A: seat_segment with a unique (seat, segment) constraint.
Q: A cancellation frees a seat.
A: Promote waiting list in order (policy for fit).
Q: Thousands book at 10 am Tatkal.
A: Serialise per run+class or rely on DB unique constraints; counters for availability.
--- pitfalls
- Treating a seat as either free or booked for the whole journey
- No unique constraint guarding double allocation
- Waiting list without a promotion path
- Availability computed by scanning bookings every time
--- level
- **L4**: train, seat, booking classes; whole-journey seats.
- **L5**: segment bitsets, allocation strategy, waiting list with promotion, schema with unique seat-segment rows, concurrency.
- **L6**: quotas and RAC, availability caching at national scale, fairness at Tatkal.
--- boxes
TrainRun:class|train;date;coaches|seats(cls);lockFor(cls)
Seat:class|id;used: BitSet|freeFor(a, b);take(a, b);release(a, b)
Booking:class|pnr;from;to;status;seats|cancel()
SeatAllocator:interface||pick(seats, from, to, n)
ReservationService:class|repo;allocator;waitlists|book();cancel();promote()
WaitingList:class|queue|add(b);candidates()
--- rels
TrainRun>Seat:has
ReservationService>SeatAllocator:uses
ReservationService>WaitingList:has
ReservationService>Booking:has
Booking>Seat:uses
--- prereqs
modelling-data, strategy-template, locks
--- paths
- [deep] Reuse seats across segments :: Bitset of segments per seat; overlap check.
- [deep] Schema :: seat_segment with unique (seat, segment); booking and booking_seat.
- [deep] Waiting list :: FIFO; promotion on cancellation by policy.
- [failure] Tatkal rush double-books :: Serialise per run+class; DB unique constraint.
- [variation] RAC berths :: Capacity-2 seats; promotion RAC→confirmed.

=== d-lld-food-ordering
title: Food ordering system (FoodKart machine coding)
topic: patterns-behavioral
tier: 2
est: 90
extra: true
prompt: Build (working code, 90 minutes) an in-memory food ordering system: restaurants register with menus, serviceable pincodes, ratings and a maximum number of orders they can process at once; users browse restaurants serving their area sorted by rating or price, place orders, and orders are assigned to restaurants that can fulfil them; restaurants mark orders delivered to free capacity.
--- words
- **Serviceable area**: pincodes a restaurant delivers to.
- **Processing capacity**: how many orders a restaurant can cook at once.
- **Selection strategy**: the rule for choosing a restaurant when several can serve (lowest cost, highest rating).
--- flow
1. **0–10**: requirements; in-memory; demo via main().
2. **10–25**: model: User, Restaurant, MenuItem, Order, RestaurantSelector, Rating.
3. **25–70**: code: register, update menu, show restaurants, place order (selection + capacity), complete order, rate.
4. **70–90**: demo, edge cases, extension.
--- req
**Use cases**: register user (with pincode) and restaurant (pincodes, menu with prices and quantities, capacity); update menu prices and stock; list restaurants serving the user's pincode sorted by rating or price; place an order for items: system selects a restaurant that has all items and free capacity by strategy (lowest cost / highest rating); mark order completed; rate restaurant (1–5, average updated).

**Rules**: an order goes to one restaurant; capacity can't be exceeded; item quantities decrease.
--- model
- `User` (id, name, pincode), `Restaurant` (id, name, pincodes, menu map item → (price, qty), capacity, inProgress, rating stats).
- `Order` (id, user, items, restaurant, status: ACCEPTED / COMPLETED / CANCELLED, amount).
- `RestaurantSelector` interface: `LowestCostSelector`, `HighestRatingSelector`.
- `RestaurantSorter` (comparators) for browsing.
- `FoodKartService` facade with repositories (maps).
--- patterns
- **Strategy** for selection and sorting; **facade** for the API; **state** (enum with transitions) for orders; synchronised capacity per restaurant.
--- code
```java
final class Restaurant {
  final String id, name; final Set<String> pincodes; private final Map<String, Item> menu = new HashMap<>();
  private final int capacity; private int inProgress; private double ratingSum; private int ratings;
  synchronized boolean canServe(Map<String, Integer> want) {
    return inProgress < capacity && want.entrySet().stream().allMatch(e -> menu.containsKey(e.getKey()) && menu.get(e.getKey()).qty() >= e.getValue());
  }
  synchronized Money accept(Map<String, Integer> want) {
    if (!canServe(want)) throw new CannotServe(id);
    inProgress++;
    return want.entrySet().stream().map(e -> menu.get(e.getKey()).take(e.getValue())).reduce(Money.ZERO, Money::plus);
  }
  synchronized void complete() { inProgress--; }
  synchronized void rate(int stars) { ratingSum += stars; ratings++; }
  double rating() { return ratings == 0 ? 0 : ratingSum / ratings; }
}
interface RestaurantSelector { Optional<Restaurant> select(List<Restaurant> eligible, Map<String, Integer> want); }
final class LowestCostSelector implements RestaurantSelector {
  public Optional<Restaurant> select(List<Restaurant> rs, Map<String, Integer> want) {
    return rs.stream().min(Comparator.comparing(r -> r.quote(want)));
  }
}
final class FoodKartService {
  Order place(String userId, Map<String, Integer> items, RestaurantSelector sel) {
    User u = users.get(userId);
    List<Restaurant> eligible = restaurants.values().stream().filter(r -> r.pincodes.contains(u.pincode()) && r.canServe(items)).toList();
    for (Restaurant r : sel.rank(eligible, items)) {        // try in strategy order; capacity may change concurrently
      try { Money amt = r.accept(items); return orders.save(new Order(u, r, items, amt)); } catch (CannotServe ignored) {}
    }
    throw new NoRestaurantAvailable();
  }
}
```
--- ext
**Edge cases**: unknown items; restaurant at capacity; pincode not served; rating out of range; completing twice.

**Extensions**: cancel order (restore quantities and capacity); order history per user; split order across restaurants (if allowed).

**Demo**: main() registers 3 restaurants and 2 users, shows sorting, places orders with both strategies, hits capacity, completes an order, rates.

**Tests**: selection strategies; capacity limit; quantity decrement; average rating.
--- variants
Q: Delivery partner assignment.
A: A DeliveryAssigner strategy (nearest free rider) after acceptance.
Q: Restaurant opening hours.
A: Eligibility filter by time.
Q: Coupons.
A: Discount strategies at checkout.
--- steer
Q: Several restaurants can serve the order.
A: A selection strategy (lowest cost, highest rating), passed in.
Q: Capacity is reached concurrently.
A: Synchronised accept on the restaurant; fall back to the next in strategy order.
Q: Add a new selection rule.
A: A new strategy class.
--- pitfalls
- Selection logic hard-coded with flags
- Capacity check and accept not atomic
- No demo of the main flows
- Floats for money
--- level
- **L4**: classes and maps; place order to the first eligible restaurant.
- **L5**: strategies for selection and sorting, atomic accept with capacity, order states, clean facade, demo and tests.
- **L6**: split orders, delivery assignment, persistence and concurrency at scale.
--- boxes
FoodKartService:class|users;restaurants;orders|registerUser();registerRestaurant();place();complete();rate()
Restaurant:class|id;pincodes;menu;capacity;inProgress|canServe(items);accept(items);complete();rate(s)
RestaurantSelector:interface||select(eligible, items)
LowestCostSelector:class||select()
HighestRatingSelector:class||select()
Order:class|id;user;restaurant;items;status;amount|complete();cancel()
User:class|id;pincode|
--- rels
FoodKartService>Restaurant:has
FoodKartService>Order:has
FoodKartService>RestaurantSelector:uses
LowestCostSelector>RestaurantSelector:implements
HighestRatingSelector>RestaurantSelector:implements
Order>Restaurant:uses
--- prereqs
strategy-template, ood-core-code, race-conditions
--- paths
- [deep] Choose the restaurant :: Selection strategies; eligible by pincode, items, capacity.
- [failure] Capacity changes between check and accept :: Synchronised accept; try next.
- [deep] Ratings :: Running sum and count; average on read.
- [variation] Split an order across restaurants :: Partition items; accept per restaurant atomically or roll back.

=== d-lld-issue-resolution
title: Customer issue resolution system (machine coding + schema)
topic: lld-quality
tier: 2
est: 90
extra: true
prompt: Build a customer issue resolution system for an e-commerce company: customers raise issues against orders (payment, delivery, refund, other), issues are assigned to agents by expertise with a strategy, agents work and resolve them, and admins see agent workloads and history. Design the schema so new issue types and fields can be added without migrations.
--- words
- **Issue type**: payment, delivery, refund, etc., each with its own extra fields.
- **Assignment strategy**: the rule for picking an agent (free agent with the expertise, least loaded).
- **Extensible schema**: core columns plus typed extra attributes, so new types need no table changes.
--- flow
1. **0–10**: requirements and scope; ask what "extensible" must cover.
2. **10–25**: model and schema: Issue (core + attributes), IssueType registry, Agent (expertise, status), Assignment strategy, history.
3. **25–70**: code: create, assign (or queue), update, resolve, agent history, workload view.
4. **70–90**: demo; add a new issue type live to show extensibility.
--- req
**Use cases**: create issue (order id, type, subject, description, customer email); search issues by email/type/status; assign to an agent with matching expertise who is free (else queue); agent updates status and resolution; on resolve, the agent takes the next waiting issue; view agent's work history.

**Rules**: an agent works one issue at a time (configurable); type-specific fields validated by the type's schema.
--- model
- `Issue` (id, orderId, typeId, status: OPEN / ASSIGNED / IN_PROGRESS / RESOLVED, customerEmail, attributes: Map<String, Object>, timestamps).
- `IssueType` (id, name, attribute schema with required fields and types, version) in an `IssueTypeRegistry`.
- `Agent` (id, name, expertise set, current issue, history).
- `AssignmentStrategy` (`FirstFreeAgent`, `LeastLoaded`); `WaitingQueue` per type.
- `IssueService` facade; repositories.
- **Schema**: `issue(id, order_id, type_id, status, customer_email, created_at, updated_at, attributes JSON)`, `issue_type(id, name, schema JSON, version)`, `agent(id, name)`, `agent_expertise(agent_id, type_id)`, `issue_event(issue_id, at, actor, from_status, to_status, note)`.
--- patterns
- **Strategy** for assignment; **state** for issue status; **registry** + validator for types; **observer** to pull the next issue when an agent frees up; event log for history.
--- code
```java
record AttributeSpec(String name, Class<?> type, boolean required) {}
record IssueType(String id, String name, List<AttributeSpec> attrs) {
  void validate(Map<String, Object> a) {
    for (AttributeSpec s : attrs) {
      Object v = a.get(s.name());
      if (v == null && s.required()) throw new InvalidIssue("missing " + s.name());
      if (v != null && !s.type().isInstance(v)) throw new InvalidIssue(s.name() + " must be " + s.type().getSimpleName());
    }
  }
}
final class IssueService {
  Issue create(String orderId, String typeId, String email, Map<String, Object> attrs) {
    IssueType t = types.get(typeId); t.validate(attrs);
    Issue i = repo.save(new Issue(orderId, typeId, email, attrs));
    assign(i);
    return i;
  }
  private void assign(Issue i) {
    strategy.pick(agents.withExpertise(i.typeId()))
      .ifPresentOrElse(a -> { a.take(i); i.assignTo(a.id()); events.log(i, "ASSIGNED", a.id()); },
                       () -> waiting.get(i.typeId()).add(i));
  }
  void resolve(String issueId, String resolution) {
    Issue i = repo.get(issueId); Agent a = agents.get(i.agentId());
    i.resolve(resolution); a.free(i); events.log(i, "RESOLVED", a.id());
    a.expertise().stream().map(waiting::get).filter(q -> !q.isEmpty()).findFirst().ifPresent(q -> { Issue next = q.poll(); a.take(next); next.assignTo(a.id()); });
  }
}
```
--- ext
**New issue type live**: register `IssueType("warranty", attrs: [serialNumber: String required, purchaseDate: LocalDate])`; no code changes elsewhere; schema unchanged (attributes JSON).

**Searching by attributes**: index only attributes used for filtering (generated columns or a search index).

**Edge cases**: invalid type; missing required field; resolving an unassigned issue; agent without expertise.

**Tests**: validation per type; assignment strategy; queue and pull-next; history events.
--- variants
Q: SLA timers and escalation.
A: Timers per issue; escalate to senior agents (see the support platform design).
Q: Multiple issues per agent.
A: Capacity per agent; least-loaded strategy.
Q: Auto-resolve simple refund issues.
A: Workflow handlers per type before assignment.
--- steer
Q: How do you add a new issue type without a migration?
A: Core columns + attributes JSON validated by a type registry schema.
Q: No agent is free.
A: Queue per type; agents pull next when they resolve.
Q: Assignment rules change.
A: Strategy interface.
--- pitfalls
- A column per type-specific field (non-extensible schema)
- No validation of type-specific fields
- Busy-looping to find free agents
- No history of status changes
--- level
- **L4**: issue and agent classes with assignment.
- **L5**: extensible typed attributes with a registry, strategy assignment, queues with pull-next, status state machine, event history, working demo.
- **L6**: SLAs, skill routing at scale, analytics over events.
--- boxes
IssueService:class|repo;types;agents;strategy;waiting|create();resolve();history(agent)
Issue:class|id;orderId;typeId;status;attributes|assignTo(a);resolve(text)
IssueType:class|id;attrs|validate(attributes)
IssueTypeRegistry:class|types|get(id);register(t)
Agent:class|id;expertise;current|take(i);free(i)
AssignmentStrategy:interface||pick(agents)
--- rels
IssueService>IssueTypeRegistry:uses
IssueTypeRegistry>IssueType:has
IssueService>Issue:has
IssueService>Agent:has
IssueService>AssignmentStrategy:uses
--- prereqs
modelling-data, strategy-template, observer-pattern
--- paths
- [deep] Extensible schema :: Core columns + attributes JSON + type registry validation.
  - Search by an attribute :: Index selected attributes (generated columns or search index).
- [deep] Assign issues :: Strategy over agents with expertise; queue when none free.
- [deep] Agent frees up :: Pull next issue from matching queues.
- [variation] SLAs :: Timers and escalation.

=== d-lld-todo
title: To-do list app (machine coding)
topic: lld-quality
tier: 1
est: 60
extra: true
prompt: Build a to-do list application in code: add, update, complete and delete tasks with due dates, priorities and tags; list tasks with filters and sorting; undo the last actions; and see an activity log. Clean, extensible design is the main thing being judged.
--- words
- **Filter / sort strategy**: interchangeable rules for which tasks to show and in what order.
- **Command with undo**: each action stored as an object that can reverse itself.
- **Repository**: the interface that stores and loads tasks.
--- flow
1. **0–10**: requirements; agree on in-memory store and a demo.
2. **10–20**: model: Task, TaskRepository, TaskService, filters, sorters, commands.
3. **20–50**: code core operations, filters, sorting, undo, activity log.
4. **50–60**: demo and an extension (recurring tasks or reminders).
--- req
**Use cases**: add task (title, description, due date, priority, tags); edit; complete / reopen; delete; list with filters (status, tag, overdue, due today) and sorting (due date, priority, created); undo last N actions; activity log.
--- model
- `Task` (id, title, description, due, priority, tags, status, createdAt, completedAt).
- `TaskRepository` interface + `InMemoryTaskRepository`.
- `TaskFilter` interface (status, tag, overdue, composite AND).
- `TaskSorter` (comparators).
- `Command` interface (`execute`, `undo`): Add, Update, Complete, Delete.
- `TaskService` facade with a command history stack and an `ActivityLog` listener.
--- patterns
- **Command** for undo; **strategy** for filters and sorters; **repository**; **observer** for the activity log.
--- code
```java
interface Command { void execute(); void undo(); String describe(); }
final class CompleteTask implements Command {
  private final TaskRepository repo; private final String id; private Status before;
  CompleteTask(TaskRepository repo, String id) { this.repo = repo; this.id = id; }
  public void execute() { Task t = repo.get(id); before = t.status(); repo.save(t.withStatus(Status.DONE)); }
  public void undo() { repo.save(repo.get(id).withStatus(before)); }
  public String describe() { return "completed " + id; }
}
final class TaskService {
  private final Deque<Command> history = new ArrayDeque<>();
  void run(Command c) { c.execute(); history.push(c); log.record(c.describe()); }
  void undo() { if (!history.isEmpty()) { Command c = history.pop(); c.undo(); log.record("undo " + c.describe()); } }
  List<Task> list(TaskFilter f, Comparator<Task> sort) { return repo.all().stream().filter(f::test).sorted(sort).toList(); }
}
// filters: TaskFilter overdue = t -> t.due() != null && t.due().isBefore(clock.today()) && t.status() != Status.DONE;
```
--- ext
**Recurring tasks**: a recurrence rule; completing creates the next occurrence.

**Reminders**: a scheduler checks due tasks and notifies (inject a clock for testing).

**Persistence**: swap the repository for a file or database implementation.

**Tests**: each command and its undo; filters; sorting; activity log entries; immutable Task updates.
--- variants
Q: Shared lists between users.
A: List entity with members and permissions; per-task assignee.
Q: Redo.
A: A second stack for undone commands.
Q: Subtasks.
A: Composite tasks; completion rules.
--- steer
Q: How does undo work?
A: Commands with undo; a history stack.
Q: Add a new filter.
A: A new TaskFilter strategy; combine with AND.
Q: Testing due dates.
A: Inject a clock.
--- pitfalls
- Undo implemented with snapshots of everything
- Filters as boolean parameters on one method
- Using the system clock directly
- Mutable shared Task objects without care
--- level
- **L4**: task CRUD and listing.
- **L5**: commands with undo, filter and sort strategies, repository interface, activity observer, injected clock, demo.
- **L6**: sharing and sync, recurrence engine, persistence choices.
--- boxes
Task:class|id;title;due;priority;tags;status|withStatus(s)
TaskRepository:interface||save(t);get(id);all();delete(id)
TaskService:class|repo;history;log|run(cmd);undo();list(filter, sort)
Command:interface||execute();undo();describe()
CompleteTask:class|id;before|execute();undo()
TaskFilter:interface||test(task)
ActivityLog:class|entries|record(text)
--- rels
TaskService>TaskRepository:uses
TaskService>Command:uses
CompleteTask>Command:implements
CompleteTask>TaskRepository:uses
TaskService>TaskFilter:uses
TaskService>ActivityLog:uses
--- prereqs
command-memento, strategy-template, testability
--- paths
- [deep] Implement undo :: Command objects with undo; history stack.
  - Redo :: Second stack.
- [deep] Flexible listing :: Filter and sorter strategies, composable.
- [deep] Make it testable :: Repository interface; injected clock.
- [variation] Recurring tasks :: Recurrence rule; next occurrence on complete.

=== d-lld-product-search
title: In-memory product search with filters (machine coding)
topic: patterns-behavioral
tier: 2
est: 90
extra: true
prompt: Build an in-memory product (or document / book) search service: index products with title, brand, category, price, rating and attributes; search by keywords with filters (category, brand, price range, rating) and sorting (relevance, price, rating), with pagination. Adding new filters and sort orders should be easy.
--- words
- **Inverted index**: word → list of product ids containing it.
- **Relevance score**: a number saying how well a product matches the query (e.g. how many words match, in the title or not).
- **Facet**: counts per filter value (brand: Nike 120, Puma 80).
--- flow
1. **0–10**: requirements: fields, query types, filters, sort, pagination, updates.
2. **10–25**: model: Product, Index (inverted index + attribute indexes), Query, Filter, Sorter, SearchResult.
3. **25–70**: code: add/update products, tokenise, search (intersection), filters, scoring, sort, paginate.
4. **70–90**: demo, facets or typo tolerance as extension.
--- req
**Use cases**: add / update / remove products; keyword search (all words must match; title matches score higher); filters: category, brand list, price range, min rating, in stock; sort by relevance, price asc/desc, rating; paginate; show facet counts (extension).
--- model
- `Product` (id, title, description, brand, category, price, rating, stock, attributes).
- `Tokenizer` (lowercase, split, stop words).
- `InvertedIndex` (token → set of ids, with field info for scoring).
- `SearchQuery` (text, filters, sort, page, size).
- `ProductFilter` interface (CategoryFilter, BrandFilter, PriceRangeFilter, RatingFilter).
- `SortStrategy` (comparators incl. relevance).
- `SearchService` facade.
--- patterns
- **Strategy** for filters and sorting; **builder** for queries; **composite** for AND of filters; repository for products.
--- code
```java
final class InvertedIndex {
  private final Map<String, Map<String, Integer>> postings = new HashMap<>();   // token -> (productId -> weight)
  void add(Product p) {
    tokenizer.tokens(p.title()).forEach(t -> postings.computeIfAbsent(t, k -> new HashMap<>()).merge(p.id(), 3, Integer::sum));
    tokenizer.tokens(p.description()).forEach(t -> postings.computeIfAbsent(t, k -> new HashMap<>()).merge(p.id(), 1, Integer::sum));
  }
  Map<String, Integer> match(List<String> tokens) {                 // AND semantics, summed weights
    Map<String, Integer> acc = null;
    for (String t : tokens) {
      Map<String, Integer> post = postings.getOrDefault(t, Map.of());
      if (acc == null) acc = new HashMap<>(post);
      else { acc.keySet().retainAll(post.keySet()); acc.replaceAll((id, w) -> w + post.get(id)); }
    }
    return acc == null ? Map.of() : acc;
  }
}
final class SearchService {
  SearchResult search(SearchQuery q) {
    Map<String, Integer> scores = q.text().isBlank() ? allIds() : index.match(tokenizer.tokens(q.text()));
    List<Product> hits = scores.keySet().stream().map(products::get)
      .filter(p -> q.filters().stream().allMatch(f -> f.test(p))).toList();
    Comparator<Product> cmp = q.sort().comparator(scores);
    List<Product> sorted = hits.stream().sorted(cmp).toList();
    int from = Math.min(q.page() * q.size(), sorted.size());
    return new SearchResult(sorted.subList(from, Math.min(from + q.size(), sorted.size())), sorted.size());
  }
}
```
--- ext
**Updates**: remove old postings for a product before re-adding (keep product → tokens map).

**Facets**: counts by brand and category over the filtered hits (before pagination).

**Typos**: an edit-distance or n-gram index for suggestions.

**Scale**: this is a tiny search engine; at scale see inverted indexes and search systems.

**Tests**: AND matching; title weighting; each filter; sort orders; pagination bounds; update removes stale tokens.
--- variants
Q: Autocomplete as you type.
A: A trie of prefixes with top results per node.
Q: Ratings and reviews summary in results.
A: Join with a ratings service; cached averages.
Q: Synonyms (tee → t-shirt).
A: Expand tokens at query time with a synonym map.
--- steer
Q: How do you find products with all the words?
A: Intersect posting sets from an inverted index.
Q: Add a new filter.
A: A new ProductFilter strategy.
Q: Rank title matches higher.
A: Field weights in postings.
Q: A product's title changes.
A: Remove old postings, add new.
--- pitfalls
- Scanning all products with contains() for each query
- Filters as a long if-else chain
- Stale postings after updates
- Paginating before filtering
--- level
- **L4**: list products and filter with streams.
- **L5**: inverted index with weights, filter and sort strategies, pagination, updates, facets, demo and tests.
- **L6**: typo tolerance, synonyms, ranking signals, distributed search.
--- boxes
SearchService:class|index;products;tokenizer|search(query);add(p);update(p)
InvertedIndex:class|postings|add(p);remove(p);match(tokens)
Tokenizer:class|stopWords|tokens(text)
SearchQuery:class|text;filters;sort;page;size|
ProductFilter:interface||test(product)
SortStrategy:interface||comparator(scores)
Product:class|id;title;brand;category;price;rating|
--- rels
SearchService>InvertedIndex:has
SearchService>Tokenizer:uses
SearchService>ProductFilter:uses
SearchService>SortStrategy:uses
InvertedIndex>Product:uses
--- prereqs
strategy-template, builder-prototype, ood-core-code
--- paths
- [deep] Keyword matching :: Inverted index; intersect postings; weights per field.
- [deep] Filters and sorting :: Strategies; filter before paginating.
- [failure] Stale results after an update :: Remove old postings first.
- [variation] Autocomplete :: Prefix trie with top results.
- [variation] Facet counts :: Counts over filtered hits.
