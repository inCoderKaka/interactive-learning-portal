=== strategy-template
blurb: Strategy (put an interchangeable algorithm behind an interface and inject it: pricing, routing, eviction, ranking) and template method (fix the steps of an algorithm in a base class and let subclasses fill in some of them), when to choose which, and how lambdas made strategies one line.
signals: "Pricing / discount / fee rules differ and change" | "Support LRU, LFU and FIFO eviction" | Several algorithms for one job chosen by config or user | A fixed sequence of steps where only some steps differ

--- lesson
:::words
- **Strategy**: one of several interchangeable algorithms for the same job, each behind a common interface, chosen and injected at run time.
- **Context**: the class that uses a strategy (`ParkingLot` uses a `PricingStrategy`).
- **Template method**: a method in a base class that runs a fixed sequence of steps, some of which are abstract "hooks" that subclasses implement.
- **Hook**: a step in a template that subclasses may or must override.
- **Functional interface**: a Java interface with exactly one abstract method, which a lambda can implement (`Comparator`, `Function`, your own `PricingStrategy`).
- **Higher-order function**: a function that takes or returns another function.
:::

## The problem in plain words

A parking lot charges hourly on weekdays, a flat fee at weekends, and surge pricing during events. Written as `if (weekend) ... else if (event) ... else ...` inside `exit()`, every new pricing idea means editing and retesting the exit logic. **Strategy** pulls each rule out into its own small class behind one interface, so the lot asks "what's the fee?" and doesn't care which rule answers.

**Template method** solves a related problem: several processes share the same **steps in the same order** (read a file, validate rows, transform, save, report), but a few steps differ per variant. Instead of copying the whole sequence, write it once and let each variant fill in its own steps.

:::eli5
Strategy: a satnav lets you choose "fastest", "shortest" or "avoid tolls". The trip is the same; you swap the route-picking brain. Template method: every recipe for a cake follows "prepare tin, mix, bake, cool, decorate". The order is fixed; each cake fills in its own mix and decoration.
:::

## Strategy

```java
@FunctionalInterface
interface PricingStrategy { Money fee(Ticket t, Instant exit); }

final class HourlyPricing implements PricingStrategy {
  private final Money perHour;
  HourlyPricing(Money perHour) { this.perHour = perHour; }
  public Money fee(Ticket t, Instant exit) {
    long minutes = Duration.between(t.entry(), exit).toMinutes();
    long hours = Math.max(1, (minutes + 59) / 60);              // round up, minimum 1 hour
    return perHour.times(hours);
  }
}
final class FlatPricing implements PricingStrategy { /* same fee whatever the duration */ }

final class ParkingLot {
  private PricingStrategy pricing;                              // injected; can be swapped at run time
  ParkingLot(PricingStrategy pricing, ...) { this.pricing = pricing; }
  Money exit(String ticketId) { /* ... */ return pricing.fee(ticket, clock.instant()); }
}
```

With a functional interface, small strategies are just lambdas:

```java
PricingStrategy free = (t, exit) -> Money.ZERO;
PricingStrategy weekend = (t, exit) -> Money.of(200, INR);
```

**Choosing the strategy** is a separate job: a factory, a configuration value, or a **selector** strategy that picks by context:

```java
final class CalendarPricing implements PricingStrategy {          // a strategy made of strategies
  private final PricingStrategy weekday, weekend; private final Set<LocalDate> eventDays; private final PricingStrategy event;
  public Money fee(Ticket t, Instant exit) {
    LocalDate d = LocalDate.ofInstant(t.entry(), zone);
    if (eventDays.contains(d)) return event.fee(t, exit);
    return isWeekend(d) ? weekend.fee(t, exit) : weekday.fee(t, exit);
  }
}
```

Where strategies show up in LLD interviews: pricing and fees, discounts, spot or seat assignment, elevator scheduling (nearest car, SCAN), cache eviction (LRU, LFU, FIFO), rate-limiting algorithms (token bucket, sliding window), split rules in expense sharing (equal, exact, percentage), ranking and matching (ride hailing), retry and backoff policies.

## Template method

```java
abstract class ImportJob {
  public final Report run(Path file) {              // final: the order of steps is fixed
    List<Row> rows = parse(file);                   // hook
    List<Row> valid = new ArrayList<>(); List<String> errors = new ArrayList<>();
    for (Row r : rows) { String e = validate(r); if (e == null) valid.add(r); else errors.add(e); }
    save(transform(valid));                         // hooks
    return new Report(valid.size(), errors);
  }
  protected abstract List<Row> parse(Path file);
  protected abstract String validate(Row r);        // null if valid
  protected List<Row> transform(List<Row> rows) { return rows; }   // optional hook with a default
  protected abstract void save(List<Row> rows);
}
final class CsvProductImport extends ImportJob { /* parse CSV, validate SKU and price, save to products */ }
```

The base class owns the **invariant parts** (order of steps, error collection, the report); subclasses own the **variant parts**. Marking `run` as `final` stops subclasses from breaking the sequence. Classic uses: game loops (`initialise`, `takeTurn`, `isOver`), test frameworks (`setUp`, test, `tearDown`), `AbstractList` (implement `get` and `size`, get everything else), servlet `doGet`/`doPost`.

## Strategy vs template method

| | Strategy | Template method |
|---|---|---|
| Mechanism | Composition: the context holds a strategy | Inheritance: subclasses override hooks |
| Varies | The whole algorithm | Some steps of a fixed algorithm |
| Chosen | At run time; can be swapped | At compile time, by choosing the subclass |
| Combinations | Combine several strategies freely | One subclass per combination |

The modern preference leans to strategy: a template method can usually be rewritten as a class that takes its steps as injected strategies (`new ImportJob(csvParser, productValidator, productSaver)`), which avoids inheritance and lets steps combine. Template method remains natural when the steps share a lot of state and the variants are few and stable.

## What breaks

- **A strategy interface with one implementation forever:** speculative.
- **Strategies that need half the context's internals** passed in: the boundary is in the wrong place.
- **`if`-chains selecting the strategy** copied around instead of one factory or selector.
- **Template base classes with many optional hooks** and subclasses overriding the sequence itself.
- **Strategies with hidden state** shared across calls and threads.

## Interview angles

- "Support three eviction policies." `EvictionPolicy` strategy with `onAccess`, `onInsert`, `victim()`; the cache delegates.
- "Weekend pricing and event surcharges." Composite or selector strategy; the lot never changes.
- "How would a new split type be added in Splitwise?" A `SplitStrategy` that validates and computes shares.

--- revise
### Strategy
? Strategy pattern? :: Interchangeable algorithms for one job behind an interface, injected into a context and swappable at run time.
? How do lambdas change strategy? :: A functional interface lets a small strategy be a one-line lambda.
? Who chooses the strategy? :: A factory, configuration, or a selector strategy that delegates by context (weekday/weekend/event).
? Five LLD places strategies appear? :: Pricing, assignment (spots/seats/cars), eviction, rate-limit algorithms, split rules (also ranking, retry policies).

### Template method
? Template method pattern? :: A final base-class method fixes the steps; subclasses implement hook steps.
? Why mark the template method final? :: So subclasses can't reorder or skip the invariant steps.
? Strategy vs template method mechanism? :: Composition (hold a strategy) vs inheritance (override hooks).
? How to turn a template method into strategies? :: Inject each varying step as a strategy into one class: ImportJob(parser, validator, saver).
? Real template-method examples? :: AbstractList (get, size), test setUp/tearDown, game loops, servlet doGet/doPost.

--- notes
## Strategy
interface PricingStrategy { Money fee(Ticket, Instant) } → Hourly, Flat, lambdas.
Context holds and calls it; can swap at run time.
Selection: factory / config / selector strategy (CalendarPricing).
LLD uses: pricing, discounts, assignment, scheduling, eviction, rate limiting, splits, ranking, retries.
## Template method
final run(): parse → validate → transform → save → report.
Abstract hooks + optional hooks with defaults.
Uses: AbstractList, test lifecycle, game loop, servlets.
## Choosing
Strategy: composition, whole algorithm, run time, combinable. Preferred today.
Template: inheritance, some steps, compile time, one subclass per combination.
## Smells
One-implementation strategies; strategies needing context internals; duplicated selection ifs; hook-heavy bases; stateful shared strategies.
## Remember
A small strategy can be a one-line lambda (functional interface).
Template method is final so subclasses can't reorder or skip the fixed steps.
Template → strategies: inject each varying step, e.g. ImportJob(parser, validator, saver).

--- doubts
Q: How is strategy different from state?
A: Structurally they are the same (the context holds an interface and delegates). The difference is who changes it and why. A strategy is chosen from outside (configuration, the caller) and usually stays put. A state object changes itself as events happen ("after payment, move to Paid"), and the context's behaviour changes as a result. The next pages cover state.

Q: Should strategies be stateless?
A: Ideally yes: then one instance can be shared by every caller and every thread. If a strategy needs state (an LRU policy tracking access order), make it clear that each context gets its own instance, and make it thread-safe if the context is shared.

Q: When is an enum with a method per constant enough?
A: When the set of algorithms is small, closed and needs no configuration: `enum Rounding { UP { long apply(...) }, DOWN { ... } }`. It's a compact strategy. As soon as strategies need parameters (a rate, a list of event days) or are added by other teams, use an interface.

Q: Isn't template method just "inheritance for reuse", which we said to avoid?
A: It is inheritance designed for extension: the base class documents exactly which hooks subclasses may implement and protects the sequence with `final`. That is the safe form *Effective Java* allows ("design and document for inheritance"). The risky form is subclassing a class that was never designed for it.

--- exercises
[design] Design eviction for an in-memory cache that supports LRU, LFU and FIFO, chosen at construction. What methods does the policy interface need, and what does the cache call when?
A: interface EvictionPolicy<K> { void onInsert(K k); void onAccess(K k); void onRemove(K k); K victim(); }. The cache calls onInsert on put of a new key, onAccess on every get hit and update, onRemove on explicit delete or expiry, and victim() when full before inserting. LRU: a linked hash set or doubly linked list + map, move to front on access. LFU: frequency buckets (map freq → linked set, plus minFreq) for O(1). FIFO: a queue; onAccess does nothing. Each policy is its own class, unit-tested alone.

[choose] Strategy or template method? (a) A report generator where every report runs "fetch data → aggregate → render", and only fetch and render differ per report. (b) Ride matching that may use nearest driver, highest-rated nearby driver, or a batch-optimised matcher, switched per city. (c) Splitting an expense equally, by exact amounts, or by percentages.
A: (a) Template method fits (a fixed pipeline with hook steps), or equally a class taking a Fetcher and a Renderer strategy. (b) Strategy: whole algorithm, chosen at run time per city. (c) Strategy: SplitStrategy with validate() and shares(); new split types are new classes.

[break] `Money fee(Ticket t) { if (pricingType.equals("HOURLY")) {...} else if (pricingType.equals("FLAT")) {...} else if (pricingType.equals("WEEKEND")) {...} }` sits in ParkingLot, and a copy in the receipt printer recomputes the fee for display. What is wrong?
A: The pricing algorithms are inside the lot (an OCP and SRP problem: every new rule edits ParkingLot), selection uses strings, and the duplicated logic in the receipt printer will drift (DRY). Fix: a PricingStrategy interface with one class per rule, chosen once by a factory from configuration and injected; the fee is computed once at exit and stored on the payment or receipt, never recomputed elsewhere.

--- pitfalls
- Pricing or ranking rules written as if-chains inside the coordinating class
- The same strategy-selection switch copied into several places
- Strategies that require large parts of the context's private state
- Template base classes whose subclasses override the sequence itself
- Shared strategy instances holding mutable per-call state

--- quiz
Q: Which pattern uses composition to swap a whole algorithm at run time?
- Template method
- *Strategy
- Singleton
- Composite
W: The context holds a strategy interface.
Q: Why is a template method usually declared final?
- For speed
- *So subclasses can't change the order of the fixed steps
- Java requires it
- To allow lambdas
W: The base class protects the invariant sequence.
Q: A Java interface with exactly one abstract method can be implemented by…
- Only an anonymous class
- *A lambda
- An enum only
- Nothing else
W: That's a functional interface.

--- sources
- book :: Design Patterns: Elements of Reusable Object-Oriented Software (Strategy, Template Method) :: Gamma, Helm, Johnson, Vlissides :: https://www.oreilly.com/library/view/design-patterns-elements/0201633612/
- book :: Effective Java (3rd ed.), item 42 "Prefer lambdas to anonymous classes" and item 34 (constant-specific methods in enums) :: Joshua Bloch :: https://www.oreilly.com/library/view/effective-java-3rd/9780134686097/
- article :: Strategy and Template Method :: Refactoring Guru :: https://refactoring.guru/design-patterns/strategy

=== observer-pattern
blurb: Observer (a subject keeps a list of listeners and notifies them when something changes) for display boards, alerts and UI updates; push versus pull, synchronous versus asynchronous delivery, the memory-leak and slow-listener traps, and how it grows into an in-process event bus and publish/subscribe.
signals: "When X changes, several other parts must react" (display boards, notifications, caches) | "Notify me when the item is back in stock" | Decoupling a core flow from side effects (email, analytics) | Designing an in-memory pub/sub broker
widgets: seq-observer

--- lesson
:::words
- **Subject** (or observable, publisher): the object whose changes others care about.
- **Observer** (or listener, subscriber): an object that wants to be told about those changes.
- **Subscribe / unsubscribe**: register or remove an observer with the subject.
- **Notify**: the subject calls each registered observer when something happens.
- **Push model**: the notification carries the data ("spot R-17 is now free"). **Pull model**: it only says "something changed" and observers ask for what they need.
- **Event bus**: a shared object that routes events by type or topic from any publisher to any subscriber, so they don't know about each other at all.
- **Publish/subscribe (pub/sub)**: the general idea of publishers sending events to topics and subscribers receiving them, in-process or across machines (Kafka, Pub/Sub).
:::

## The problem in plain words

When a car parks, the display board at the entrance must update, the floor's sign must update, the mobile app's availability must update, and maybe an analytics counter too. If `ParkingSpot.occupy()` calls each of them directly, the spot (a core domain object) now depends on screens, apps and analytics, and every new screen means editing the spot. **Observer** inverts it: the spot announces "I changed"; whoever cares has subscribed and reacts. The spot doesn't know who is listening.

:::eli5
A YouTube channel doesn't phone each viewer when a video is out. Viewers press "subscribe", and the channel's single act of uploading notifies all of them. New subscribers join without the channel doing anything; people who leave just unsubscribe.
:::

## Observer in code

```java
interface AvailabilityListener { void changed(FloorId floor, SpotSize size, int free); }

final class ParkingFloor {
  private final List<AvailabilityListener> listeners = new CopyOnWriteArrayList<>();
  public void subscribe(AvailabilityListener l)   { listeners.add(l); }
  public void unsubscribe(AvailabilityListener l) { listeners.remove(l); }

  void occupy(ParkingSpot s, Vehicle v) {
    s.occupy(v);
    int free = freeCount(s.size());
    for (var l : listeners) {
      try { l.changed(id, s.size(), free); }               // push model
      catch (RuntimeException e) { log.warn("listener failed", e); }   // one bad listener can't break parking
    }
  }
}

floor.subscribe(entranceBoard);          // DisplayBoard implements AvailabilityListener
floor.subscribe((f, size, free) -> metrics.gauge("free." + size, free));
```

Points that interviewers check:

- **Isolation:** one listener throwing must not stop the others or fail the parking operation.
- **Thread safety of the list:** `CopyOnWriteArrayList` lets subscribers come and go while a notification loop runs (iteration works on a snapshot); fine because subscriptions are rare and notifications frequent.
- **Order:** don't promise listeners run in any order unless you must.

Step through normal delivery, a slow listener, and a forgotten unsubscribe:

[[widget:seq-observer]]

## Push vs pull

- **Push** (send the data): simple for listeners, but the subject must guess what they need, and payloads can grow.
- **Pull** (send "floor 2 changed", listeners query): flexible, but listeners call back into the subject, possibly while it's mid-update. Push an immutable event object to get the best of both: `record SpotFreed(FloorId floor, SpotId spot, Instant at)`.

## Synchronous vs asynchronous delivery

Calling listeners inline means the parking operation **waits** for every listener, including a slow push-notification call. Options:

- Keep listeners **fast** and do slow work elsewhere (the listener enqueues a job).
- Notify through an **executor**: `executor.execute(() -> l.changed(...))`. The core flow no longer waits, but ordering and error handling become asynchronous, and if the process crashes, queued notifications are lost.
- For anything that must not be lost (emails, billing), write the event durably first (an outbox table or a message broker), which is where in-process observer hands over to the HLD messaging chapters.

## The two classic traps

- **Lapsed listener (memory leak):** the subject holds a strong reference to every observer. A screen that subscribed and was closed without unsubscribing stays in memory forever and keeps receiving events. Fix: always pair subscribe with unsubscribe (return a `Subscription` handle with `close()`, use try-with-resources or lifecycle hooks); weak references are a last resort.
- **Cascades and re-entrancy:** a listener that changes the subject triggers another notification inside the first, possibly infinitely, or observes half-updated state. Fix: notify after the change is complete, and avoid listeners that write back synchronously.

## From observer to event bus

When many publishers and subscribers exist, a direct observer list per subject becomes a web. An **event bus** sits in the middle:

```java
interface EventBus {
  <E> Subscription subscribe(Class<E> type, Consumer<? super E> handler);
  void publish(Object event);
}
bus.subscribe(SpotFreed.class, board::onSpotFreed);
bus.publish(new SpotFreed(floor, spot, clock.instant()));
```

Publishers and subscribers now know only the bus and the event types. Guava's `EventBus` is a well-known in-process version (Guava's own docs now recommend explicit dependencies or reactive streams for new code, because a global bus hides who reacts to what). Across machines, the same idea is a message broker; the "Design an in-memory pub/sub" question is this page plus topics, ordering and delivery guarantees.

## What breaks

- **Subjects that know concrete observers** (`board.refresh()` called from the spot).
- **No error isolation:** one listener's exception aborts the business operation.
- **Slow listeners on the critical path.**
- **Lapsed listeners** leaking memory.
- **Listeners mutating the subject** during notification.
- **Using an in-memory observer for must-not-lose side effects** like billing.

## Interview angles

- "Display boards must show free spots per floor." Floors (or the availability index) are subjects; boards subscribe.
- "Notify users when an out-of-stock item returns." `StockSubject` per product with a waitlist of subscribers; on restock, notify and remove (one-shot subscriptions).
- "What if the email provider is slow?" The observer enqueues; a worker sends with retries; a durable outbox if emails must not be lost.

--- revise
### Basics
? What does observer decouple? :: The subject from whoever reacts: it announces changes; subscribed observers react, and the subject doesn't know them.
? Push vs pull model? :: Push sends the data in the notification; pull just signals a change and observers query. Immutable event objects combine the benefits.
? Why wrap each listener call in try/catch? :: So one failing listener can't stop others or fail the business operation.
? Why CopyOnWriteArrayList for listeners? :: Iteration uses a snapshot, so subscribe/unsubscribe during notification is safe; good when subscriptions are rare.

### Traps and growth
? Lapsed listener problem? :: The subject's strong reference keeps an observer alive after it should be gone (memory leak, ghost updates); always unsubscribe (Subscription.close()).
? Sync vs async notification trade-off? :: Sync: core flow waits for every listener. Async (executor): no waiting, but ordering/errors are async and events can be lost on crash.
? What to use for side effects that must not be lost? :: A durable outbox or message broker, not in-memory observers.
? What is an event bus? :: A hub routing events by type/topic so publishers and subscribers only know the bus and event types.
? Danger of a global event bus? :: Hidden control flow: it's hard to see who reacts to what.

--- notes
## Observer
Subject: list of listeners; subscribe/unsubscribe; notify on change.
Subject depends on the listener interface only.
Isolation: try/catch per listener. CopyOnWriteArrayList for the list.
## Push / pull
Push data vs signal-then-query. Prefer immutable event records.
## Delivery
Sync: simple, blocks the core flow. Async via executor: non-blocking, lossy on crash.
Must-not-lose effects → outbox / broker (HLD messaging).
## Traps
Lapsed listener leak → Subscription handle, always close.
Re-entrancy/cascades → notify after the change completes; no synchronous write-backs.
## Event bus
subscribe(Class<E>, Consumer<E>) / publish(event). Guava EventBus (now discouraged for new code).
In-memory pub/sub question = this + topics, ordering, delivery guarantees.
## Remember
Push sends data in the notification; pull just signals and observers query back.
CopyOnWriteArrayList iterates a snapshot: subscribing or unsubscribing during notify is safe.
A global event bus hides control flow: hard to see who reacts to what.

--- doubts
Q: Observer vs pub/sub: are they the same?
A: Pub/sub is the generalisation. In classic observer, observers subscribe to a specific subject object and know it. In pub/sub, publishers and subscribers both talk to a broker or bus and know only topics or event types, which decouples them further and allows delivery across threads, processes or machines.

Q: Should notifications happen inside the subject's lock?
A: Avoid it. Calling unknown code (listeners) while holding a lock invites deadlocks (a listener takes another lock, or calls back into the subject) and makes the lock held for as long as the slowest listener. Take a snapshot of the state and the listener list inside the lock, release it, then notify.

Q: How does Java's own library support observer?
A: `java.util.Observable` existed but was deprecated in Java 9 (it was a class, not an interface, and its model was too limited). Today you write a small listener interface, use `PropertyChangeSupport` for JavaBeans-style properties, or use `java.util.concurrent.Flow` / reactive libraries for asynchronous streams with backpressure.

Q: How do I guarantee a listener sees every event exactly once?
A: In-process with synchronous delivery and no crashes, it does. Once delivery is asynchronous or crosses processes, you get at-least-once delivery at best, so listeners must be idempotent (ignore an event id they've already handled). The HLD messaging chapter covers delivery guarantees in depth.

--- exercises
[design] Design "notify me when back in stock" for an online store. A product can have thousands of waiting users; each must be notified once, by email, when stock goes from 0 to positive.
A: A BackInStockService subscribes to Inventory events (StockChanged(productId, before, after)). On before == 0 && after > 0 it loads the product's waitlist (stored durably, not just in memory) and enqueues one notification job per user (or a batched job), then clears the waitlist. Subscriptions are one-shot. Email sending happens in workers with retries and an idempotency key (productId + userId + restock event id), so a retried job doesn't email twice. The Inventory class only publishes StockChanged; it knows nothing about emails.

[break] A UI screen subscribes to `PriceTicker` in its constructor and never unsubscribes. Users open and close the screen many times a day. What happens, and what is the fix?
A: Each closed screen stays referenced by the ticker's listener list, so it is never garbage-collected (memory grows) and keeps receiving and processing price updates (CPU wasted, possible errors touching disposed UI). Fix: subscribe returns a Subscription; the screen closes it in its dispose/onDestroy hook (or uses a lifecycle-aware helper); optionally the ticker holds weak references, though explicit unsubscription is clearer.

[choose] Synchronous observer, asynchronous observer, or durable event (outbox/broker)? (a) Updating an in-memory "free spots" counter shown on a board. (b) Sending a receipt email after payment. (c) Recording a billing event that charges a customer monthly.
A: (a) Synchronous: fast, in-memory, losing it on crash is harmless (recomputed on restart). (b) Asynchronous at least, ideally durable: a slow email provider shouldn't slow payment, and losing receipts is bad. (c) Durable (outbox or broker): it must never be lost, and consumers must be idempotent.

--- pitfalls
- Domain objects calling concrete screens or services directly instead of notifying
- Letting one listener's exception fail the business operation
- Slow listeners running inline on the critical path
- Subscribing without ever unsubscribing
- Notifying listeners while holding the subject's lock

--- quiz
Q: What is the lapsed listener problem?
- Listeners run too fast
- *Observers that were never unsubscribed stay referenced, leaking memory and receiving events
- Events arrive out of order
- The subject forgets its state
W: Subjects hold strong references to their observers.
Q: Why use CopyOnWriteArrayList for the listener list?
- It's the fastest list for writes
- *Notification iterates a snapshot, so subscribe/unsubscribe during notification is safe
- It sorts listeners
- It removes duplicates
W: Copy-on-write suits rare writes and frequent iteration.
Q: Which side effect should not rely on an in-memory observer?
- Updating a display counter
- Refreshing a UI label
- *Recording a billing event
- Logging a debug line
W: Must-not-lose effects need durable delivery.

--- sources
- book :: Design Patterns: Elements of Reusable Object-Oriented Software (Observer) :: Gamma, Helm, Johnson, Vlissides :: https://www.oreilly.com/library/view/design-patterns-elements/0201633612/
- article :: EventBusExplained (and its caveats) :: Guava (Google) :: https://github.com/google/guava/wiki/EventBusExplained
- article :: java.util.concurrent.Flow :: Oracle Java SE 21 API :: https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/Flow.html
- article :: Transactional outbox pattern :: microservices.io (Chris Richardson) :: https://microservices.io/patterns/data/transactional-outbox.html

=== state-pattern
blurb: The state pattern (each state of an object is its own class that handles every event its own way, and decides the next state) for vending machines, elevators, orders and game turns; when it beats an enum with checks, how transitions are made thread-safe, and how a transition table helps when states are data.
signals: "The same button does different things depending on the machine's state" | Vending machine, ATM, elevator, traffic light, document workflow | Methods full of `if (state == X) ... else if (state == Y)` | "What happens if X is pressed while Y?"
widgets: vending-state

--- lesson
:::words
- **State machine**: a model where an object is always in exactly one of a set of states, and events move it between them (see the behaviour-diagrams page).
- **State pattern**: a design where each state is a class implementing a common interface with one method per event; the object (the context) delegates every event to its current state object.
- **Context**: the object whose behaviour changes with its state (the vending machine).
- **Transition**: moving from one state to another in response to an event.
- **Transition table**: the state machine written as data: (current state, event) → (next state, action).
- **Guard**: a condition that must hold for a transition (balance ≥ price).
:::

## The problem in plain words

A vending machine's "select" button means "please insert money" when idle, "dispense" when enough money is in, "sold out" when empty, and "wait" while dispensing. Write that with flags and every method grows a ladder of `if (state == IDLE) ... else if (state == HAS_MONEY) ...`; four events times four states is sixteen branches spread across four methods, and adding a "maintenance" state means editing all of them. The **state pattern** turns it inside out: one class per state, each handling all events its own way. Adding a state is adding a class.

:::eli5
A traffic officer behaves differently depending on their shift: on directing-traffic duty, a raised hand means "stop"; on break, it means "hello". Instead of one officer constantly checking "which duty am I on?", give each duty its own rulebook and just swap the rulebook when the shift changes.
:::

Try the machine first: the same events, different reactions per state.

[[widget:vending-state]]

## The pattern in code

```java
interface VendingState {
  VendingState insert(Machine m, Coin c);
  VendingState select(Machine m, String code);
  VendingState cancel(Machine m);
}

final class Idle implements VendingState {
  public VendingState insert(Machine m, Coin c) { m.addBalance(c); return HAS_MONEY; }
  public VendingState select(Machine m, String code) { m.display("Insert money first"); return this; }
  public VendingState cancel(Machine m) { return this; }
}

final class HasMoney implements VendingState {
  public VendingState insert(Machine m, Coin c) { m.addBalance(c); return this; }
  public VendingState select(Machine m, String code) {
    Slot s = m.slot(code);
    if (s.isEmpty()) { m.display("Sold out"); return this; }
    if (m.balance() < s.price()) { m.display("Need " + (s.price() - m.balance())); return this; }
    m.dispense(s); m.returnChange(m.balance() - s.price()); m.resetBalance();
    return m.allEmpty() ? SOLD_OUT : IDLE;
  }
  public VendingState cancel(Machine m) { m.returnChange(m.balance()); m.resetBalance(); return IDLE; }
}

final class Machine {
  private VendingState state = IDLE;
  public synchronized void insert(Coin c)      { state = state.insert(this, c); }
  public synchronized void select(String code) { state = state.select(this, code); }
  public synchronized void cancel()            { state = state.cancel(this); }
  // balance, slots, dispense(), returnChange()… (package-private helpers the states use)
}
```

Design decisions inside this code:

- **States return the next state** rather than calling `m.setState(...)`. Transitions are visible in one place per handler, and the context applies them.
- **States are stateless** (all data lives in the machine), so one shared instance of each is enough (constants `IDLE`, `HAS_MONEY`). If a state needs its own data (a `Dispensing` state with a timer), create a new instance per entry.
- **Thread safety lives in the context:** the machine's public methods are `synchronized`, so each event is handled completely (read state, act, set next state) before the next one starts. Without that, two buttons pressed at once could both see `HAS_MONEY` and dispense twice.
- **Unsupported events are handled explicitly** in every state (a message, a no-op or an exception), never by falling through.

## Enum, pattern or table?

| Situation | Best fit |
|---|---|
| Few states, each operation valid in only one or two states (an order) | **Enum + checks** in each method |
| Several states, each event behaves differently in most of them (vending machine, ATM, elevator door) | **State pattern** |
| States and transitions defined by configuration or change often (approval workflows) | **Transition table** in data, interpreted by a small engine |

A Java middle ground: an **enum whose constants implement the state interface**, giving one class-like body per state with the compactness of an enum.

```java
enum Light implements Signal {
  RED    { public Light next() { return GREEN; } },
  GREEN  { public Light next() { return YELLOW; } },
  YELLOW { public Light next() { return RED; } };
}
```

## State machines in LLD interviews

- **Vending machine:** Idle, HasMoney, Dispensing, SoldOut (+ Maintenance).
- **ATM:** Idle, CardInserted, PinVerified (with attempts guard), Transaction, OutOfCash.
- **Elevator car:** Idle, MovingUp, MovingDown, DoorsOpen, Maintenance; plus the door's own machine.
- **Order / booking:** Created, Held (seats held with expiry), Confirmed, Cancelled, Refunded.
- **Board games:** whose turn, check, checkmate, draw.

In each, interviewers ask "what happens if X arrives in state Y?". A state class per state gives a complete, reviewable answer.

## What breaks

- **State spread across flags** (`isPaid`, `isShipped`, `isCancelled`) that can contradict each other.
- **Transitions from anywhere** via a public `setState`.
- **States with hidden shared mutable data** reused across machines.
- **Unsynchronised event handling** in a shared object.
- **Missing events in some states** that fall through to wrong behaviour.

## Interview angles

- "Add a maintenance mode that rejects purchases." One new state class; operator events move in and out of it.
- "Two customers press buttons at once." Handle each event atomically in the context (lock or a single event-processing thread).
- "Show me the transitions." Draw the diagram and point at the `return` statements.

--- revise
### The pattern
? State pattern in one line? :: One class per state implementing every event; the context delegates to its current state, which returns the next state.
? Why return the next state instead of calling setState? :: Transitions stay explicit per handler and the context applies them in one place.
? Can state objects be shared? :: Yes if stateless (data lives in the context): one constant per state. Per-entry instances if a state has its own data.
? Where does thread safety go? :: In the context: handle each event atomically (synchronized methods or one event-processing thread).
? How must unsupported events be handled? :: Explicitly in every state: message, no-op or exception, never fall-through.

### Choosing
? Enum + checks vs state pattern vs table? :: Enum: few states, simple rules. Pattern: many state-dependent behaviours. Table: states/transitions as configuration.
? Compact Java form of the pattern? :: An enum whose constants implement the state interface with per-constant bodies.
? Five LLD questions that are state machines? :: Vending machine, ATM, elevator, order/booking lifecycle, board-game turns.
? Smell of state as booleans? :: Flags like isPaid/isShipped/isCancelled can contradict each other.

--- notes
## Pattern
interface VendingState { insert, select, cancel } each returning next state.
Idle, HasMoney, SoldOut… one class each; context: state = state.event(this, …).
Stateless states → shared constants; data stays in context.
synchronized event methods in context: read-act-transition atomically.
Every state handles every event explicitly.
## Choosing
Enum + checks: few states, few behaviours (order).
State pattern: many state × event behaviours (vending, ATM, elevator door).
Transition table: configurable workflows.
Enum constants implementing the interface: compact middle ground.
## Interview machines
Vending: Idle/HasMoney/Dispensing/SoldOut/Maintenance.
ATM: Idle/CardInserted/PinVerified(attempts)/Transaction/OutOfCash.
Elevator: Idle/MovingUp/MovingDown/DoorsOpen/Maintenance.
Booking: Created/Held(expiry)/Confirmed/Cancelled/Refunded.
## Smells
Contradicting boolean flags; public setState; shared mutable state objects; unsynchronised events; fall-through events.

--- doubts
Q: Doesn't the state pattern create too many classes?
A: It creates one per state, each small and focused, instead of one class with a branch per state in every method. For two or three states with simple behaviour, an enum is better. The pattern pays off when the state-by-event grid is large and each cell has real logic.

Q: Where should the data (balance, stock) live: in the context or the state?
A: Usually in the context: it outlives any one state, and keeping states stateless lets you share them. State-specific data (a retry count in `PinEntry`, a deadline in `Held`) can live in a state instance created on entry.

Q: How do timeouts fit in (a seat hold that expires after 10 minutes)?
A: A timeout is just another event. Schedule it when entering the state (`scheduler.schedule(() -> booking.expire(), 10, MINUTES)`), and make the `expire` event a no-op in every state except `Held`. If the booking was confirmed first, the late timeout does nothing, which is exactly what you want.

Q: How do I test a state machine?
A: Table-driven tests: for each (state, event) pair, set the context into the state, fire the event, and assert the next state and side effects. Include every "invalid" pair. This is also a great way to show completeness in an interview.

--- exercises
[design] Design the states and events of an ATM session: insert card, enter PIN (3 attempts), choose withdraw, enter amount, dispense, eject card; the ATM may run out of cash.
A: States: Idle, CardInserted, Authenticated, AmountEntry, Dispensing, OutOfService. Events: insertCard, enterPin, selectWithdraw, enterAmount, cancel, cashLow. Idle.insertCard → CardInserted (attempts = 0). CardInserted.enterPin: correct → Authenticated; wrong → attempts+1, stay; third wrong → retain card, Idle. Authenticated.selectWithdraw → AmountEntry. AmountEntry.enterAmount [amount ≤ balance ∧ amount ≤ cash in machine ∧ multiple of note size] → Dispensing (debit account first, then dispense; on dispenser fault, reverse the debit). Dispensing done → eject card, Idle (or OutOfService if cash below threshold). cancel from any session state ejects the card → Idle. Every state rejects events that don't apply with a screen message.

[break] `class Order { boolean paid, shipped, cancelled; void ship() { if (!cancelled) shipped = true; } void cancel() { if (!shipped) cancelled = true; } }`. Find a reachable invalid combination and redesign.
A: ship() on an unpaid order sets shipped = true (paid = false, shipped = true is reachable); calling cancel() then ship() concurrently can produce cancelled = true and shipped = true. Three booleans allow 8 combinations, only some valid. Redesign: one status field (enum Created/Paid/Shipped/Delivered/Cancelled) with whitelisted transitions in each method, done atomically (synchronized or compareAndSet), or the state pattern if each status needs much behaviour.

[choose] Enum + checks, state pattern, or transition table? (a) A blog post: draft, published, archived. (b) An elevator door with open, opening, closed, closing, blocked (sensor), and buttons, timers and sensor events behaving differently in each. (c) An HR approval flow where each company configures its own steps.
A: (a) Enum + checks. (b) State pattern: many events with state-specific behaviour. (c) Transition table loaded from configuration.

--- pitfalls
- Representing state with several booleans that can contradict each other
- A public setState that lets any code jump to any state
- Leaving some events unhandled in some states
- Handling events on a shared object without making each one atomic
- Using the full state pattern for two trivial states

--- quiz
Q: In the state pattern, adding a new state usually means…
- Editing every method of the context
- *Adding one new state class (and the transitions into it)
- Changing the interface for all events
- Nothing
W: Each state's behaviour lives in its own class.
Q: Why make the vending machine's event methods synchronized?
- To make them faster
- *So each event's read-act-transition completes before another event runs, preventing double dispensing
- Because states are mutable
- Java requires it
W: Concurrent events must not both act on the same state.
Q: A seat hold expires after 10 minutes. How does that fit a state machine?
- It can't
- *The timeout is an event, a no-op in every state except Held
- Poll the clock in every method
- Delete the booking directly
W: Timers become events; late timeouts are harmless.

--- sources
- book :: Design Patterns: Elements of Reusable Object-Oriented Software (State) :: Gamma, Helm, Johnson, Vlissides :: https://www.oreilly.com/library/view/design-patterns-elements/0201633612/
- article :: State pattern :: Refactoring Guru :: https://refactoring.guru/design-patterns/state
- tool :: Spring Statemachine reference :: Spring :: https://docs.spring.io/spring-statemachine/docs/current/reference/

=== command-memento
blurb: Command (turn a request into an object that can be queued, logged, undone or retried) and memento (capture an object's state as a snapshot without exposing its insides), and how they combine into undo/redo stacks for editors, drawing apps and transactions.
signals: "Support undo and redo" | Queues of operations to run later, retry or replay | Macro recording, audit logs of actions | "Restore the previous version" / checkpoints
widgets: undo-redo

--- lesson
:::words
- **Command**: an object that represents one request ("insert 'hello' at position 5") with an `execute()` method, and usually an `undo()`.
- **Invoker**: the object that runs commands and keeps their history (the editor's undo manager).
- **Receiver**: the object the command acts on (the document).
- **Memento**: a snapshot of an object's state, created by the object itself and opaque to everyone else.
- **Originator**: the object whose state is snapshotted. **Caretaker**: whoever stores mementos (the history) without looking inside.
- **Undo stack / redo stack**: two stacks of commands; undo pops from one and pushes onto the other.
:::

## The problem in plain words

A text editor must undo "the last thing you did", then redo it, then undo three steps back. If edits are just method calls (`doc.insert(5, "hello")`), they vanish once done: there's nothing to undo. **Command** makes each edit an object that remembers what it did and how to reverse it, so the editor can keep a history. **Memento** is the alternative for operations that are hard to reverse: take a snapshot before, restore it to undo.

:::eli5
Command: writing each change on a sticky note ("added 'hello' at 5") and stacking the notes. To undo, take the top note and do the opposite. Memento: photographing the whiteboard before each change; to undo, wipe it and redraw from the photo.
:::

## Command in code

```java
interface Command { void execute(); void undo(); }

final class InsertText implements Command {
  private final Document doc; private final int pos; private final String text;
  InsertText(Document doc, int pos, String text) { this.doc = doc; this.pos = pos; this.text = text; }
  public void execute() { doc.insert(pos, text); }
  public void undo()    { doc.delete(pos, text.length()); }
}

final class DeleteText implements Command {
  private final Document doc; private final int pos, len; private String removed;   // captured on execute
  public void execute() { removed = doc.substring(pos, pos + len); doc.delete(pos, len); }
  public void undo()    { doc.insert(pos, removed); }
}

final class History {                                  // the invoker
  private final Deque<Command> undo = new ArrayDeque<>(), redo = new ArrayDeque<>();
  private final int limit;
  void run(Command c) {
    c.execute();
    undo.push(c);
    redo.clear();                                      // a new action invalidates the redo branch
    if (undo.size() > limit) undo.removeLast();        // bounded history
  }
  void undo() { if (!undo.isEmpty()) { Command c = undo.pop(); c.undo(); redo.push(c); } }
  void redo() { if (!redo.isEmpty()) { Command c = redo.pop(); c.execute(); undo.push(c); } }
}
```

Type, delete, undo and redo below, and watch both stacks:

[[widget:undo-redo]]

Key rules:

- **A new action clears the redo stack.** After undoing twice and typing, the old "future" no longer makes sense.
- **Commands capture what they need to undo at execute time** (`DeleteText` stores the removed text).
- **Bound the history** (memory), and consider **merging** small commands (typing "hello" as one command, not five) for a natural undo.

## Other uses of command

- **Queues and scheduling:** a `Runnable` submitted to an executor is a command; job queues store commands to run later or elsewhere.
- **Retries:** a failed command can be retried as is; make it idempotent.
- **Audit and replay:** log commands to rebuild state or answer "who did what" (event sourcing is the persistent cousin).
- **Macros and transactions:** a `CompositeCommand` executes a list and undoes it in reverse order; if one step fails, undo the ones already done.
- **UI actions:** a menu item, a toolbar button and a keyboard shortcut all trigger the same command object.

## Memento in code

```java
final class Canvas {
  private List<Shape> shapes = new ArrayList<>(); private Color background = Color.WHITE;

  public Snapshot save() { return new Snapshot(List.copyOf(shapes), background); }   // deep enough copy
  public void restore(Snapshot s) { shapes = new ArrayList<>(s.shapes()); background = s.background(); }

  public record Snapshot(List<Shape> shapes, Color background) {}   // in real code: opaque to outsiders
}

// caretaker
Deque<Canvas.Snapshot> history = new ArrayDeque<>();
history.push(canvas.save());
canvas.applyFilter(blur);            // hard to reverse precisely
canvas.restore(history.pop());       // undo
```

The originator decides what goes into the snapshot, so its privacy is kept: the history stores snapshots without reading them.

## Command or memento?

| | Command (reverse the operation) | Memento (restore a snapshot) |
|---|---|---|
| Memory | Small: only the change | Large: whole state per step |
| Needs | An exact inverse for every operation | Only save/restore |
| Good for | Text edits, moves, small reversible changes | Filters, complex transformations, game checkpoints |

Many real editors combine them: commands for ordinary edits, periodic snapshots as checkpoints so undoing far back doesn't replay thousands of commands.

## What breaks

- **Not clearing redo after a new action:** redo applies a stale future.
- **Commands that don't capture enough to undo** (deleting text without remembering it).
- **Unbounded history** eating memory.
- **Undo across collaborators:** in a shared document, your undo must not revert other people's edits; that needs transformation (operational transforms, CRDTs), a jump into the HLD collaborative-editing design.
- **Mementos that share mutable objects** with the live state, so the "snapshot" changes too.

## Interview angles

- "Design a text editor with undo/redo." Commands + two stacks; merge typing bursts; bounded history; cursor position stored per command.
- "Undo in a drawing app with filters." Commands for shapes; mementos (or checkpoints) for filters.
- "Make bulk operations atomic." A composite command that undoes completed steps on failure.

--- revise
### Command
? Command pattern? :: A request turned into an object with execute() (and usually undo()), so it can be queued, logged, retried or undone.
? Invoker, receiver, command? :: Invoker runs and records commands (History); receiver is acted on (Document); command holds the request.
? What happens to the redo stack on a new action? :: It is cleared: the old future no longer applies.
? What must a delete command capture? :: The removed text (captured at execute time) so undo can reinsert it.
? Four other uses of commands? :: Job queues/executors (Runnable), retries, audit/replay logs, macros/composite transactions.

### Memento
? Memento pattern? :: The originator saves its state into an opaque snapshot; a caretaker stores it; restore() reverts.
? Command vs memento trade-off? :: Command: small memory, needs exact inverses. Memento: simple, but stores whole state per step.
? How do editors combine them? :: Commands for edits plus periodic snapshot checkpoints.
? Undo in a collaborative document needs what extra? :: Transforming against others' edits (OT/CRDT) so you don't revert their work.

--- notes
## Command
interface Command { execute(); undo(); }. InsertText, DeleteText (captures removed text).
History: run → execute, push undo, clear redo, bound size. undo → pop, undo(), push redo. redo → pop, execute(), push undo.
Merge typing bursts; store cursor.
Also: executors (Runnable), job queues, retries (idempotent), audit/replay, CompositeCommand (undo completed steps in reverse).
## Memento
Originator.save() → opaque Snapshot; restore(snapshot). Caretaker stores, never reads.
Copy deep enough that the snapshot doesn't share mutable state.
## Choosing
Command: small, needs inverse. Memento: big, easy. Combine with checkpoints.
## Traps
Redo not cleared; commands missing undo data; unbounded history; collaborative undo; shared mutable mementos.
## Remember
Roles: invoker runs and records (History), receiver is acted on (Document), command holds the request.
New action → clear the redo stack: the old future no longer applies.
Delete command captures the removed text at execute time, so undo can reinsert it.
Memento caretaker stores snapshots but never reads them.
Collaborative undo must transform against others' edits (OT/CRDT) so it doesn't revert their work.

--- doubts
Q: Why two stacks rather than one list with a pointer?
A: Both work. Two stacks make the rules obvious: undo moves the top command from the undo stack to the redo stack, redo moves it back, and a new action empties the redo stack. A list with an index is the same thing, with "truncate after the index" playing the role of clearing redo.

Q: How are typing bursts merged into one undo step?
A: When a new `InsertText` arrives right after another at the adjacent position and within a short time (say a second), extend the previous command's text instead of pushing a new one. Many editors also break bursts at whitespace or cursor jumps.

Q: Is a `Runnable` really the command pattern?
A: Yes, in its simplest form: an object representing work to do later, which the executor (the invoker) runs without knowing what it does. It lacks undo, which most queued work doesn't need.

Q: How does this relate to database transactions and event sourcing?
A: A database's undo log is a sequence of inverse operations used to roll back, much like command undo. Event sourcing stores every state change as an event and rebuilds state by replaying them, which is the command log made permanent. Snapshots in event-sourced systems are mementos that avoid replaying from the beginning.

--- exercises
[design] Design undo/redo for a spreadsheet where a user can edit a cell, paste a 100×100 block, and sort a column range. Which operations are commands with inverses, and which need a snapshot?
A: EditCell: command storing old and new value (inverse: write old value). PasteBlock: command storing the previous values of the covered range (inverse: write them back), so a memento of just that range. SortRange: an inverse is awkward to compute, so store the permutation applied (or the range's previous contents) at execute time; undo restores it. Recalculation of dependent formulas happens after execute and undo. History is bounded (e.g. 100 steps) and a new edit clears redo.

[break] `void undo() { Command c = undo.pop(); c.undo(); }` and `void run(Command c) { c.execute(); undo.push(c); }` with a `redo()` that pops from `redoStack`. Users report that redo sometimes re-applies edits they discarded. Why?
A: undo() never pushes the undone command onto the redo stack (so redo uses stale entries pushed elsewhere), and run() never clears the redo stack, so after undo → new edit, redo can re-apply the discarded future on top of the new edit. Fix: undo pushes to redo; run clears redo; redo pushes back to undo.

[choose] Command with undo, memento, or neither? (a) Moving a chess piece. (b) Applying an AI "enhance photo" filter. (c) Sending an email.
A: (a) Command: store from, to and any captured piece (and castling/en passant state) for an exact inverse. (b) Memento (snapshot of the image or the affected layer): the filter has no practical inverse. (c) Neither in the usual sense: a sent email can't be unsent. Offer a delayed send (queue the command and allow cancel within N seconds) instead of undo.

--- pitfalls
- Forgetting to clear the redo stack when a new action is performed
- Commands that discard the data needed to undo them
- Unbounded undo history
- Mementos that share mutable objects with the live state
- Promising undo for actions with external effects (emails, payments)

--- quiz
Q: After undoing two edits, the user types a new character. What happens to the redo stack?
- It keeps both edits
- It keeps one edit
- *It is cleared
- It is merged
W: A new action makes the old future invalid.
Q: Which is the better fit for undoing a complex image filter?
- Command with an exact inverse
- *Memento: snapshot before, restore to undo
- Singleton
- Observer
W: Hard-to-reverse operations are undone by restoring state.
Q: A `Runnable` submitted to an executor is an example of…
- Memento
- *Command
- Facade
- Composite
W: Work captured as an object and run later by an invoker.

--- sources
- book :: Design Patterns: Elements of Reusable Object-Oriented Software (Command, Memento) :: Gamma, Helm, Johnson, Vlissides :: https://www.oreilly.com/library/view/design-patterns-elements/0201633612/
- article :: Event Sourcing :: Martin Fowler :: https://martinfowler.com/eaaDev/EventSourcing.html
- article :: Command and Memento :: Refactoring Guru :: https://refactoring.guru/design-patterns/command

=== chain-of-responsibility
blurb: Chain of responsibility (pass a request along a line of handlers, each of which may handle it, change it, or stop it): middleware pipelines, logging levels, approval chains and request validation, with ordering, short-circuiting and how servlet filters and interceptors implement it.
signals: "Requests go through authentication, rate limiting, validation, then the handler" | Approval by amount (manager → director → CFO) | Logging with levels and multiple appenders | "Add a new check without touching the others"
widgets: seq-chain

--- lesson
:::words
- **Handler**: one link in the chain; it looks at a request and decides to handle it, pass it on, or stop it.
- **Chain**: the ordered list of handlers a request travels through.
- **Short-circuit**: a handler stopping the request early (rejecting it, or answering from a cache) so later handlers never run.
- **Middleware / filter / interceptor**: names web frameworks use for handlers that wrap request processing (Express middleware, servlet filters, Spring interceptors, gRPC interceptors).
- **Escalation chain**: a chain where each handler has more authority and passes on what it can't approve.
:::

## The problem in plain words

Before an API request reaches the code that places an order, it must be authenticated, rate-limited, validated, and logged. Writing all of that at the top of every handler duplicates it and mixes concerns. Writing it as one big `preProcess()` makes adding a step mean editing a long method. **Chain of responsibility** turns each check into its own small handler and lines them up; each one either stops the request or passes it to the next. A new check is a new handler inserted in the line.

:::eli5
Airport security: check-in desk, then passport control, then the scanner, then the gate. Each station does one job and either waves you on or stops you. Adding a new check means adding a station, not retraining every officer.
:::

## Two styles of chain

**Pipeline style** (every handler runs unless one stops the request): middleware, filters, validation.

```java
interface Middleware { Response handle(Request req, Next next); }
interface Next { Response proceed(Request req); }

final class Pipeline {
  private final List<Middleware> chain; private final Handler endpoint;
  Response serve(Request req) { return step(0, req); }
  private Response step(int i, Request req) {
    if (i == chain.size()) return endpoint.handle(req);
    return chain.get(i).handle(req, r -> step(i + 1, r));
  }
}

final class Auth implements Middleware {
  public Response handle(Request req, Next next) {
    var user = tokens.verify(req.header("Authorization"));
    if (user.isEmpty()) return Response.status(401);            // short-circuit
    return next.proceed(req.withUser(user.get()));              // pass on, enriched
  }
}
final class RateLimit implements Middleware { /* 429 when over the limit */ }
final class Timing implements Middleware {
  public Response handle(Request req, Next next) {
    long t0 = System.nanoTime();
    try { return next.proceed(req); } finally { metrics.record(System.nanoTime() - t0); }   // wraps the rest
  }
}
```

Because each handler calls `next`, it can act **before and after** the rest of the chain (timing, transactions, error handling), just like decorators. Step through a request and the ways it can be stopped:

[[widget:seq-chain]]

**Classic GoF style** (exactly one handler handles it): escalation chains.

```java
abstract class Approver {
  private Approver next;
  Approver then(Approver n) { this.next = n; return n; }
  final Decision approve(Expense e) {
    if (canApprove(e)) return decide(e);
    if (next == null) return Decision.reject("no one can approve " + e.amount());
    return next.approve(e);
  }
  protected abstract boolean canApprove(Expense e);
  protected abstract Decision decide(Expense e);
}
// manager (≤ ₹10k) → director (≤ ₹1L) → CFO (anything)
```

## Ordering is part of the design

The order of handlers changes behaviour and cost:

- **Cheap rejections first:** rate limiting before an expensive database lookup; authentication before validation that reveals details about resources.
- **Context-producing handlers before consumers:** authentication sets the user; authorisation and per-user rate limits need it.
- **Outer wrappers for timing and error handling** so they see everything.
- **Caching after authorisation** (as on the proxy page).

Make the order explicit in one place (a list in configuration or code), not implied by registration side effects.

## Where you meet it

Servlet filters and Spring interceptors, Express/Koa middleware, gRPC interceptors, OkHttp interceptors (client side), logging frameworks (a logger passes events to its parent's appenders), event handling in UI trees (an event bubbles up from a button to its container until someone handles it), and exception handling itself (a thrown exception travels up the call stack until a matching `catch`).

## What breaks

- **Handlers that know about each other** (auth calling validation directly).
- **Hidden order dependencies** with no single place that defines the order.
- **Requests that fall off the end** of an escalation chain without a decision.
- **Handlers that swallow errors** and pass a half-processed request on.
- **Very long chains** where each request pays for twenty handlers it rarely needs: group or route by path.

## Interview angles

- "Design a logging framework." Loggers in a hierarchy, levels filtering, appenders as a chain/collection; events bubble to parent loggers.
- "Add an IP blocklist to the API." One new middleware at the front of the chain.
- "Expense approvals by amount." Escalation chain with a guaranteed final handler.

--- revise
### Pattern
? Chain of responsibility? :: A request passes along ordered handlers; each may handle, modify, pass on, or stop it.
? Pipeline style vs GoF escalation style? :: Pipeline: every handler runs unless one short-circuits (middleware). Escalation: the first capable handler handles it (approvals).
? How can a middleware act before and after the rest of the chain? :: It calls next.proceed(req) inside its own code (timing, try/finally, transactions).
? What is short-circuiting? :: A handler answering or rejecting early so later handlers never run (401, 429, cache hit).

### Ordering and uses
? Four ordering rules? :: Cheap rejections first; context producers (auth) before consumers; timing/error wrappers outermost; cache after authorisation.
? Where does chain of responsibility appear in real systems? :: Servlet filters, Spring/gRPC/OkHttp interceptors, Express middleware, logger hierarchies, UI event bubbling, exception propagation.
? Escalation chain must guarantee what? :: A final handler or explicit rejection, so no request falls off the end.

--- notes
## Chain
Ordered handlers; each handles, enriches, passes on, or stops.
Pipeline: Middleware.handle(req, next); Pipeline.step(i).
Wrap around next for before/after behaviour (timing, transactions).
Escalation: Approver.then(next); canApprove → decide, else next; final handler guaranteed.
## Order
Cheap rejects first; auth before authz/per-user limits; timing/errors outermost; cache after authz.
One explicit place defines order.
## Real uses
Servlet filters, Spring/gRPC/OkHttp interceptors, Express/Koa middleware.
Logger hierarchy + appenders; UI event bubbling; exception propagation.
## Smells
Handlers calling each other; implicit order; requests falling off the end; swallowed errors; overlong chains.
## Remember
Pipeline style: every handler runs unless one short-circuits. Escalation style: the first capable handler takes it.
Short-circuit = answer or reject early (401, 429, cache hit); later handlers never run.
Escalation chains need a final handler or an explicit rejection.
Before/after behaviour: call next.proceed(req) inside try/finally (timing, transactions).

--- doubts
Q: How is chain of responsibility different from decorator?
A: The structure can be identical (each wraps the next). The intent differs: a decorator adds behaviour to every call of one object; a chain lets each handler decide whether the request continues at all, and handlers are usually assembled as a list. Web middleware is both at once.

Q: Should each handler know the next one directly?
A: In the classic version, yes (a linked list). In modern pipelines, a runner holds the list and passes a `next` continuation, so handlers don't know their neighbours and the order is configured in one place. That is easier to test and reorder.

Q: How do I test a chain?
A: Each handler alone, with a fake `next` that records whether it was called and with what request. Then a few tests of the assembled pipeline for ordering (for example, that a rate-limited request never reaches validation).

--- exercises
[design] Design the request pipeline for a public API: request id and timing, IP blocklist, authentication, per-user rate limit, request validation, then the endpoint. Give the order and what each handler does on failure.
A: 1) RequestId + Timing (outermost: assigns an id, times and logs every request including rejected ones). 2) IP blocklist (403, cheapest rejection, no auth work for blocked IPs). 3) Authentication (401 if the token is missing/invalid; attaches the user). 4) Per-user rate limit (429 with Retry-After; needs the user from step 3; a per-IP limit could sit before auth to protect the token check). 5) Validation (400 with field errors). 6) Endpoint. Errors from inner steps are converted to responses by an outer error-handling middleware so the format is consistent.

[break] An approval chain is manager (≤ 10k) → director (≤ 100k). An expense of 250k is submitted. The code returns `null` and the UI shows "Approved". What is wrong and how do you fix it?
A: The expense fell off the end of the chain: no handler could approve it, the base class returned null, and the caller treated null as approval. Fix: a guaranteed terminal handler (CFO for any amount, or an explicit Reject handler), never return null (return a Decision with APPROVED/REJECTED/ESCALATED), and the caller must handle every outcome.

[choose] Chain of responsibility, decorator or observer? (a) Every log event goes to the console and a file, and errors also go to a pager. (b) Only one support tier should handle a ticket, escalating from L1 to L3. (c) Measuring latency of every repository call.
A: (a) Observer-like fan-out (multiple appenders all receive the event), filtered by level per appender. Some frameworks call it a chain because events also bubble to parent loggers. (b) Chain of responsibility (escalation). (c) Decorator around the repository interface.

--- pitfalls
- Handlers that call other specific handlers directly
- Order of handlers implied by registration side effects instead of defined in one place
- Escalation chains with no terminal handler
- Handlers that catch errors and pass a half-processed request on
- Expensive handlers placed before cheap rejections

--- quiz
Q: Why put rate limiting before an expensive validation that queries the database?
- Rate limiters must be first by rule
- *Cheap rejections first protect expensive later steps from floods
- Validation needs the rate limit's result
- Order doesn't matter
W: Short-circuit as early and cheaply as possible.
Q: A timing middleware records the latency of everything after it by…
- Running last
- *Calling next.proceed() inside try/finally and measuring around it
- Reading logs
- Using a global variable
W: Handlers that call next can act before and after.
Q: In an escalation chain, what must be guaranteed?
- That every handler runs
- *A final decision (a terminal handler or explicit rejection)
- That handlers know each other
- Parallel execution
W: Otherwise requests fall off the end.

--- sources
- book :: Design Patterns: Elements of Reusable Object-Oriented Software (Chain of Responsibility) :: Gamma, Helm, Johnson, Vlissides :: https://www.oreilly.com/library/view/design-patterns-elements/0201633612/
- article :: Interceptors (gRPC Java) :: gRPC Authors :: https://grpc.io/docs/guides/interceptors/
- article :: Interceptors :: OkHttp (Square) :: https://square.github.io/okhttp/features/interceptors/

=== iterator-visitor
blurb: Iterator (walk through a collection without knowing how it is stored: lazily, one element at a time, with hasNext/next) including fail-fast behaviour, and visitor (add new operations over a fixed set of node types without editing them, via double dispatch), with modern alternatives (generators, streams, sealed types with pattern matching).
signals: "Implement an iterator over a nested list / a tree / a paginated API" | "Flatten, zigzag, peeking iterator" questions | Many operations over an AST, a document model or a shape set | ConcurrentModificationException in loops

--- lesson
:::words
- **Iterator**: an object that walks through a collection one element at a time, with `hasNext()` and `next()`.
- **Iterable**: something that can give you an iterator (in Java, anything usable in a for-each loop).
- **Lazy**: producing each element only when asked, instead of building the whole result up front.
- **Fail-fast**: an iterator that throws `ConcurrentModificationException` if the collection is changed behind its back during iteration.
- **Visitor**: an object with one method per node type (`visitCircle`, `visitSquare`) that is passed through a structure so each node calls the right method on it.
- **Double dispatch**: choosing behaviour by the run-time types of two objects (the node and the visitor), done with two polymorphic calls.
- **AST (abstract syntax tree)**: the tree a compiler builds from source code; the classic home of visitors.
:::

## The problem in plain words

**Iterator:** code that loops over a playlist shouldn't care whether songs are in an array, a linked list, a tree or a paginated web API. An iterator hides the storage and hands out elements one by one, which also lets you walk huge or infinite sequences without loading everything.

**Visitor:** a document model has paragraphs, images and tables. You need to export to HTML, export to Markdown, count words, and spell-check. Putting each operation as a method in every node class means every new operation edits every class. A visitor bundles one operation (all its per-node-type logic) into one class, and the nodes only need one generic `accept(visitor)` method.

:::eli5
Iterator: a museum audio guide. It doesn't matter how the rooms are laid out; you press "next" and it takes you to the next exhibit. Visitor: an inspector touring a building. The building lets any inspector in (fire, electrical, health); each inspector knows what to check in each kind of room. A new kind of inspection is a new inspector, not a rebuilt building.
:::

## Writing iterators

Iterators are a staple of Google coding rounds ("flatten nested list iterator", "zigzag iterator", "peeking iterator", "BST iterator"). The pattern: keep **just enough state** to produce the next element, and do the work lazily in `hasNext()`.

```java
// Flatten List<List<Integer>> lazily
final class Flatten implements Iterator<Integer> {
  private final Iterator<List<Integer>> outer;
  private Iterator<Integer> inner = Collections.emptyIterator();
  Flatten(List<List<Integer>> lists) { outer = lists.iterator(); }

  public boolean hasNext() {
    while (!inner.hasNext() && outer.hasNext()) inner = outer.next().iterator();   // skip empty lists
    return inner.hasNext();
  }
  public Integer next() {
    if (!hasNext()) throw new NoSuchElementException();
    return inner.next();
  }
}

// In-order BST iterator: O(h) memory, amortised O(1) per next()
final class BstIterator implements Iterator<Integer> {
  private final Deque<Node> stack = new ArrayDeque<>();
  BstIterator(Node root) { pushLeft(root); }
  private void pushLeft(Node n) { for (; n != null; n = n.left) stack.push(n); }
  public boolean hasNext() { return !stack.isEmpty(); }
  public Integer next() { Node n = stack.pop(); pushLeft(n.right); return n.val; }
}
```

Contract details interviewers check: `hasNext()` must be **idempotent** (calling it twice doesn't skip anything), `next()` without a next element throws `NoSuchElementException`, and the iterator should not copy the whole collection up front.

**Fail-fast:** Java's `ArrayList` iterator remembers a modification count and throws `ConcurrentModificationException` if the list is changed outside the iterator during the loop. Remove elements with `iterator.remove()` or `list.removeIf(...)`, not `list.remove(x)` inside a for-each. Concurrent collections instead give **weakly consistent** iterators that never throw but may or may not show concurrent changes.

**External vs internal iteration:** the caller pulling with `next()` is external; passing a function (`list.forEach(...)`, streams) is internal. Streams add laziness and composition (`filter`, `map`, `limit`) on top.

## Visitor

```java
interface Node { <R> R accept(Visitor<R> v); }
record Paragraph(String text) implements Node { public <R> R accept(Visitor<R> v) { return v.visit(this); } }
record Image(String url, String alt) implements Node { public <R> R accept(Visitor<R> v) { return v.visit(this); } }
record Table(List<List<String>> rows) implements Node { public <R> R accept(Visitor<R> v) { return v.visit(this); } }

interface Visitor<R> { R visit(Paragraph p); R visit(Image i); R visit(Table t); }

final class ToHtml implements Visitor<String> {
  public String visit(Paragraph p) { return "<p>" + escape(p.text()) + "</p>"; }
  public String visit(Image i)     { return "<img src=\"" + i.url() + "\" alt=\"" + escape(i.alt()) + "\">"; }
  public String visit(Table t)     { /* rows → <tr><td> */ }
}
final class WordCount implements Visitor<Integer> { /* ... */ }

int words = doc.nodes().stream().mapToInt(n -> n.accept(new WordCount())).sum();
```

How it works: `node.accept(v)` dispatches on the **node's** type (first dispatch); inside, `v.visit(this)` picks the overload for the node's static type and dispatches on the **visitor's** type (second dispatch). Together they choose "WordCount for a Table".

**The trade-off:** new **operations** are cheap (a new visitor class); new **node types** are expensive (every visitor gains a method). Use it when the node types are stable and operations keep growing: compilers, document exporters, tax rules over a fixed set of item types.

**Modern alternative:** a `sealed` interface with records and a `switch` with pattern matching gives the same "operations as functions" benefit with less ceremony, and the compiler still checks completeness:

```java
static String toHtml(Node n) {
  return switch (n) {
    case Paragraph p -> "<p>" + escape(p.text()) + "</p>";
    case Image i     -> "<img src=\"" + i.url() + "\">";
    case Table t     -> renderTable(t);
  };
}
```

## What breaks

- **Iterators that do work in `next()` but not `hasNext()`**, so `hasNext()` lies when there are empty sub-lists.
- **Non-idempotent `hasNext()`** that advances state.
- **Copying everything into a list in the constructor** (defeats laziness, O(n) memory).
- **Modifying a collection while iterating it** with a for-each.
- **Visitors over unstable hierarchies**: every new node type edits every visitor.

## Interview angles

- "Implement a peeking iterator." Cache one element: `peek()` fills the cache, `next()` returns and clears it.
- "Iterate a paginated API lazily." `hasNext()` fetches the next page when the current one is exhausted and a page token remains.
- "Add an export format to the document editor." A new visitor (or a new function over the sealed node types).

--- revise
### Iterator
? What does an iterator hide? :: How the collection is stored; it hands out elements one at a time, lazily.
? Where should the lazy work happen in a flatten iterator? :: In hasNext(), skipping empty sub-lists, so it never lies.
? hasNext() contract? :: Idempotent: calling it repeatedly doesn't advance or skip.
? next() with no element? :: Throws NoSuchElementException.
? BST iterator memory and cost? :: O(h) stack; amortised O(1) per next() (push left spine).
? Fail-fast iterator? :: Throws ConcurrentModificationException if the collection changes outside the iterator; remove via iterator.remove() or removeIf.
? Weakly consistent iterators? :: Concurrent collections' iterators never throw and may or may not reflect concurrent changes.

### Visitor
? What problem does visitor solve? :: Adding operations over a stable set of node types without editing the node classes.
? How does double dispatch work in visitor? :: node.accept(v) dispatches on the node; v.visit(this) dispatches on the visitor.
? Visitor trade-off? :: New operations cheap; new node types expensive (every visitor changes).
? Modern alternative? :: Sealed interface + records + switch pattern matching with completeness checks.

--- notes
## Iterator
hasNext/next; lazy; constant extra state.
Flatten: advance inner in hasNext() while empty and outer has more.
BST: stack of left spine; next pops and pushes left spine of right child.
Peeking: cache one element. Paginated: fetch page in hasNext().
Contract: idempotent hasNext; NoSuchElementException; no full copy.
Fail-fast (modCount → CME) vs weakly consistent (concurrent collections).
Remove with iterator.remove() / removeIf.
External (next) vs internal (forEach, streams) iteration.
## Visitor
Node.accept(Visitor<R>) → v.visit(this). Visitor has visit per node type.
Double dispatch. Cheap new operations, expensive new node types.
Uses: compilers/ASTs, document exporters, fixed item types.
Alternative: sealed + pattern-matching switch.

--- doubts
Q: Why do iterator questions appear in coding rounds?
A: They test exactly the OOD skills of this course in a small space: a clean API (`hasNext`/`next`), invariants (what state you keep between calls), laziness and memory, edge cases (empty inner lists, exhaustion), and follow-ups (thread safety, `remove()`, supporting `peek`).

Q: Can an iterator be used by two threads at once?
A: Not safely in general: `hasNext()` followed by `next()` is a check-then-act sequence, and another thread can take the element in between. Either give each thread its own iterator over a thread-safe source, or design a single atomic method (`Optional<T> tryNext()`, or a `BlockingQueue.poll`).

Q: When is visitor better than pattern matching on sealed types?
A: When you need to work in a language or codebase without pattern matching, when the traversal itself is complex and you want a reusable "walker" that calls the visitor at each node (compiler frameworks do this), or when you want each operation as a named class with its own state (a symbol table builder). Otherwise, pattern matching is simpler.

Q: Does visitor break encapsulation?
A: Somewhat: visitors need access to the nodes' data to do their work, so nodes must expose it (records do this naturally). That's acceptable for data-like structures (ASTs, documents) and a reason to avoid visitors for rich domain objects with private invariants.

--- exercises
[design] Implement a `ZigzagIterator` over k lists that returns elements round-robin (first of each list, then second of each, ...), skipping exhausted lists. What state do you keep?
A: A queue of the k lists' iterators, initialised with only the non-empty ones. next(): poll an iterator from the front, take its next element, and if it still hasNext, add it to the back; return the element. hasNext(): queue not empty. O(1) per next, O(k) memory, lazy, and naturally handles lists of different lengths.

[break] `class FlattenIterator { int i = 0, j = 0; boolean hasNext() { return i < lists.size(); } Integer next() { Integer x = lists.get(i).get(j++); if (j == lists.get(i).size()) { i++; j = 0; } return x; } }`. Find the bugs with input `[[1], [], [2, 3], []]`.
A: hasNext() returns true when i points at an empty list ([] at index 1 after taking 1, or the trailing []), so next() calls get(0) on an empty list and throws IndexOutOfBoundsException. It also returns true at the end when only empty lists remain. Fix: in hasNext(), advance i past empty lists (while i < size && j >= lists.get(i).size() → i++, j = 0) before answering; next() checks hasNext() and throws NoSuchElementException when exhausted.

[choose] Visitor, sealed-type switch, or ordinary polymorphic methods? (a) A compiler adding new optimisation passes every month over a stable AST. (b) A game with frequently added enemy types, each with its own update() behaviour. (c) A small tax calculator over three fixed item kinds in modern Java.
A: (a) Visitor (or a walker + visitors): operations grow, node types are stable. (b) Ordinary polymorphic methods: types grow, operations are stable. (c) Sealed interface + switch pattern matching: concise and checked.

--- pitfalls
- hasNext() that doesn't skip empty sub-collections
- hasNext() that changes state
- Materialising the whole sequence in the iterator's constructor
- Removing from a collection inside a for-each over it
- Using visitor when node types change more often than operations

--- quiz
Q: What should `next()` do when no elements remain?
- Return null
- Return -1
- *Throw NoSuchElementException
- Restart from the beginning
W: That's the Iterator contract.
Q: Why does `for (x : list) if (bad(x)) list.remove(x);` often throw?
- Lists can't remove
- *The fail-fast iterator detects the outside modification and throws ConcurrentModificationException
- for-each is read-only by syntax
- Because of generics
W: Use iterator.remove() or removeIf.
Q: Visitor makes which kind of change cheap?
- Adding node types
- *Adding operations over a stable set of node types
- Changing node fields
- Parallel iteration
W: Each new operation is one visitor class.

--- sources
- book :: Design Patterns: Elements of Reusable Object-Oriented Software (Iterator, Visitor) :: Gamma, Helm, Johnson, Vlissides :: https://www.oreilly.com/library/view/design-patterns-elements/0201633612/
- article :: Iterator (and ConcurrentModificationException) :: Oracle Java SE 21 API :: https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/ConcurrentModificationException.html
- article :: Data-oriented programming in Java (records, sealed types, pattern matching) :: Brian Goetz (InfoQ) :: https://www.infoq.com/articles/data-oriented-programming-java/

=== mediator-null-object
blurb: Three smaller patterns that come up in LLD rounds: mediator (objects talk through one coordinator instead of to each other: chat rooms, auctions, air-traffic control, UI forms), null object (a do-nothing implementation instead of null checks), and interpreter (a tiny language as a tree of expression objects: rules, filters, formulas).
signals: Many objects that would otherwise all reference each other (users in a chat room, bidders, UI widgets) | `if (x != null)` before every call | User-defined rules or filters ("price > 100 AND category = books") | Spreadsheet formulas

--- lesson
:::words
- **Mediator**: an object that coordinates how a group of objects interact, so they refer only to the mediator, not to each other.
- **Colleague**: one of the objects coordinated by a mediator (a chat user, a bidder, a form field).
- **Null object**: an implementation of an interface that does nothing (or something harmless), used instead of `null`.
- **Interpreter**: a pattern that represents sentences of a small language as a tree of objects, each of which knows how to evaluate itself.
- **Grammar**: the rules of a small language (`expr := number | expr + expr | ...`).
- **DSL (domain-specific language)**: a small language for one job, such as search filters or pricing rules.
:::

## Mediator

### The problem in plain words

In a chat room, if every user object held references to every other user to deliver messages, ten users means ninety links, and adding mute, blocking or moderation means touching every user. In an auction, every bidder would need to tell every other bidder about new bids. A **mediator** sits in the middle: users and bidders talk only to the room or the auction, which applies the rules and delivers.

:::eli5
An air-traffic controller. Planes don't radio each other to agree who lands first; they all talk to the tower, and the tower tells each plane what to do. Without the tower, every pilot would need to coordinate with every other pilot.
:::

```java
interface ChatRoom { void join(User u); void leave(User u); void send(User from, String text); }

final class ModeratedRoom implements ChatRoom {
  private final Map<UserId, User> members = new ConcurrentHashMap<>();
  private final Set<UserId> muted = ConcurrentHashMap.newKeySet();
  public void join(User u) { members.put(u.id(), u); }
  public void leave(User u) { members.remove(u.id()); }
  public void send(User from, String text) {
    if (muted.contains(from.id())) return;
    var msg = new Message(from.id(), filter(text), clock.instant());
    for (User u : members.values()) if (!u.id().equals(from.id()) && !u.blocks(from.id())) u.receive(msg);
  }
}
```

Users know only `ChatRoom`. Rules (muting, blocking, profanity filtering, history) live in one place. In an **auction**, the `Auction` mediator validates each bid (above current, above minimum increment, before the deadline), updates the leader, and notifies the outbid bidder. Mediator differs from observer: observers react to a subject; a mediator **decides** how colleagues interact. The risk is the mediator becoming a god object, so keep each mediator to one interaction (one room, one auction).

## Null object

```java
interface Discount { Money apply(Money price); }
final class NoDiscount implements Discount {                 // the null object
  public static final NoDiscount INSTANCE = new NoDiscount();
  public Money apply(Money price) { return price; }
}

Discount d = coupons.find(code).orElse(NoDiscount.INSTANCE);
Money total = d.apply(subtotal);                             // no null check anywhere
```

Instead of `if (discount != null) price = discount.apply(price);` scattered across the code (and one place that forgets it, causing a `NullPointerException`), callers always get a real object whose "nothing" behaviour is defined. Common null objects: `NoOpLogger`, `NoOpMetrics`, an empty `Iterator`, `Collections.emptyList()`, a `GuestUser` with no permissions.

Use it when "nothing" has an obvious **harmless** behaviour. When absence must be handled differently by the caller (a user not found should show an error page), return `Optional` instead: a null object would hide a real problem.

## Interpreter

When users can write rules ("price > 100 AND category = 'books'"), represent each rule as a tree of small expression objects:

```java
sealed interface Expr permits Field, Literal, Compare, And, Or, Not {
  Object eval(Map<String, Object> row);
}
record Field(String name) implements Expr { public Object eval(Map<String, Object> r) { return r.get(name); } }
record Literal(Object v) implements Expr { public Object eval(Map<String, Object> r) { return v; } }
record Compare(Expr l, String op, Expr r) implements Expr {
  public Object eval(Map<String, Object> row) {
    int c = ((Comparable) l.eval(row)).compareTo(r.eval(row));
    return switch (op) { case ">" -> c > 0; case "<" -> c < 0; case "=" -> c == 0; default -> throw new IllegalArgumentException(op); };
  }
}
record And(Expr l, Expr r) implements Expr { public Object eval(Map<String, Object> row) { return (Boolean) l.eval(row) && (Boolean) r.eval(row); } }
// Or, Not similarly

Expr rule = new And(new Compare(new Field("price"), ">", new Literal(100)),
                    new Compare(new Field("category"), "=", new Literal("books")));
boolean match = (Boolean) rule.eval(product);
```

A **parser** turns the text into this tree (recursive descent is enough for small grammars); the interpreter evaluates it. The tree is a composite, and operations beyond `eval` (pretty-printing, validation, converting to SQL) are a natural fit for visitors or pattern matching. Interview appearances: spreadsheet formulas (cells referencing cells, with cycle detection), feature-flag targeting rules, search filters, a calculator (`"3 + 4 * (2 - 1)"`).

For anything bigger than a small expression language, use a real parser generator or an existing language (CEL, Google's Common Expression Language, is built exactly for safe user-defined rules).

## What breaks

- **Mediators that grow into god objects** coordinating everything.
- **Colleagues that still reference each other** "just this once".
- **Null objects hiding real errors** (a missing user silently treated as a guest with access to a checkout).
- **Interpreters without limits:** user rules that recurse forever or take seconds; bound depth and evaluation time.
- **Spreadsheet formulas with cycles** (A1 = B1 + 1, B1 = A1 + 1) and no detection.

## Interview angles

- "Design an online auction." `Auction` as mediator: bid validation, leader, anti-sniping extension, notifications to outbid users; a lock per auction.
- "Design a chat room with mute and block." `ChatRoom` mediator.
- "Design Excel." Cells hold expression trees; a dependency graph for recalculation; cycle detection with DFS.

--- revise
### Mediator
? Mediator pattern? :: Colleagues interact only through a coordinator that applies the rules (chat room, auction, control tower).
? Why use it in a chat room? :: Avoids n² user-to-user links; mute/block/filter rules live in one place.
? Mediator vs observer? :: Observer: listeners react to a subject's changes. Mediator: decides how a group of colleagues interact.
? Main mediator risk? :: Becoming a god object: keep one mediator per interaction (one room, one auction).

### Null object and interpreter
? Null object? :: A do-nothing implementation used instead of null, so callers need no null checks (NoDiscount, NoOpLogger).
? When not to use a null object? :: When absence must be handled differently by the caller: return Optional instead.
? Interpreter pattern? :: A small language as a tree of expression objects that evaluate themselves (filters, rules, formulas).
? How does text become the tree? :: A parser (recursive descent for small grammars).
? Ready-made safe rule language from Google? :: CEL, the Common Expression Language.
? Two interpreter safety limits? :: Bound recursion depth and evaluation time; detect cycles (spreadsheets).

--- notes
## Mediator
Colleagues → mediator → colleagues. No n² links.
ChatRoom.send applies mute, block, filter, history.
Auction: validate bids (increment, deadline), leader, notify outbid, anti-sniping.
Decides interactions (vs observer, which only notifies). One mediator per interaction.
## Null object
Harmless implementation instead of null: NoDiscount, NoOpLogger, NoOpMetrics, emptyList, GuestUser.
Use when "nothing" has obvious harmless behaviour; else Optional.
## Interpreter
sealed Expr: Field, Literal, Compare, And, Or, Not → eval(row).
Parser (recursive descent) builds the tree; tree is a composite; visitors for extra operations.
Uses: spreadsheet formulas (dependency graph + cycle detection), flag targeting, search filters, calculators.
Limit depth/time. Bigger languages: parser generator or CEL.
## Smells
God mediator; colleagues linking directly; null objects hiding errors; unbounded user rules; formula cycles.

--- doubts
Q: Isn't a mediator just a facade?
A: Both are "one object in the middle", but they face different directions. A facade simplifies how outside clients use a subsystem; the subsystem doesn't know the facade exists. A mediator coordinates objects **within** a group, which all know and talk to the mediator.

Q: Is `Optional` a null object?
A: Not quite. `Optional` makes "maybe absent" explicit and forces the caller to decide what to do. A null object decides for the caller by providing harmless default behaviour. Often they combine: `find(code).orElse(NoDiscount.INSTANCE)`.

Q: How do spreadsheets know what to recalculate when a cell changes?
A: Each formula's expression tree lists the cells it reads; the sheet keeps a dependency graph (cell → cells that depend on it). On a change, it recalculates the dependents in topological order. Adding a formula that would create a cycle is rejected (detected with a DFS from the new formula's inputs). This is a favourite Google-style design-plus-algorithms question.

--- exercises
[design] Design an online auction for one item: bidders place bids before a deadline, each bid must exceed the current highest by a minimum increment, bids in the last minute extend the deadline by two minutes, and the outbid bidder is notified. Which class is the mediator and what does it guard?
A: Auction is the mediator: placeBid(bidder, amount, at) under a per-auction lock checks the state (Open), at < deadline, amount ≥ highest + increment (or ≥ reserve for the first bid); records the bid; remembers the previous leader; if deadline − at < 1 minute, extends the deadline by 2 minutes (anti-sniping, rescheduling the close timer); then, after releasing the lock, notifies the previous leader (observer/notifier) asynchronously. Bidders never reference each other; close() at the deadline transitions to Closed and declares the winner.

[break] `void checkout(Cart c) { Discount d = coupons.get(c.code()); Money total = c.subtotal(); if (c.code() != null) total = d.apply(total); ... }`. A user enters an expired code. What happens and how do null object or Optional help?
A: coupons.get returns null for the expired code; c.code() is not null, so d.apply throws NullPointerException and checkout fails with a 500. With a null object, lookups return NoDiscount for "no coupon"; for an expired or invalid code the right behaviour is usually a user-facing error, so find(code) should return Optional<Discount> (or a result type with a reason), and the caller either shows "coupon expired" or uses NoDiscount when no code was entered.

[choose] Mediator, null object or interpreter? (a) A marketing team writes targeting rules like "country = IN and app_version >= 5.2". (b) Logging is optional in a library; users without a logger shouldn't need null checks. (c) Form fields enable or disable each other (choosing "company" shows the VAT field and requires it).
A: (a) Interpreter (or CEL) over a parsed rule tree. (b) Null object: a NoOpLogger by default. (c) Mediator: a FormController that reacts to field changes and updates the others, so fields don't reference each other.

--- pitfalls
- A mediator that coordinates unrelated interactions and becomes a god object
- Colleagues bypassing the mediator to call each other
- Null objects used where absence is an error the caller must see
- Evaluating user-written rules with no depth or time limits
- Spreadsheet-style formulas without cycle detection

--- quiz
Q: In a chat room with a mediator, users hold references to…
- Every other user
- *Only the room (the mediator)
- The database
- Nothing
W: Colleagues talk through the mediator.
Q: When should you return Optional instead of a null object?
- Never
- *When the caller must handle absence differently, e.g. show an error
- When performance matters
- When using lambdas
W: Null objects hide absence; Optional makes the caller decide.
Q: A user-defined filter "price > 100 AND in_stock" is best represented as…
- A long if-chain
- *A tree of expression objects (interpreter) built by a parser
- A singleton
- A global variable
W: Each node evaluates itself; the tree is a composite.

--- sources
- book :: Design Patterns: Elements of Reusable Object-Oriented Software (Mediator, Interpreter) :: Gamma, Helm, Johnson, Vlissides :: https://www.oreilly.com/library/view/design-patterns-elements/0201633612/
- article :: Introduce Null Object (refactoring) :: Refactoring Guru :: https://refactoring.guru/introduce-null-object
- tool :: Common Expression Language (CEL) :: Google :: https://github.com/google/cel-spec
