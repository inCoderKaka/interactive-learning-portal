import { Q, T } from "./h";
import type { Topic } from "@/lib/types";

export const lldTopics: Topic[] = [
  T("lld", "lld-framework", "The LLD interview framework & API design", 1, 30, "From vague prompt to classes, relationships and working core logic in 45 minutes.", {
    signals: ["'Design a parking lot / elevator / library…'", "'Design the classes for…'"],
    lesson: `**Flow**
1. **Clarify (3–5 min):** actors, core use cases, scale of the object model (one lot or many?), what is out of scope (payments, UI, persistence).
2. **Use cases → entities:** underline nouns (entities) and verbs (operations).
3. **Class diagram:** attributes, methods, relationships (association, aggregation, composition, inheritance), multiplicities. Enums for fixed sets.
4. **Identify variation points:** apply a pattern only where behaviour varies (strategy for pricing, state for lifecycle, observer for notifications).
5. **Walk through a main flow** (sequence): e.g. vehicle enters → spot assigned → ticket → exit → fee.
6. **Write the core code:** the 2–3 most interesting methods fully; stubs for the rest.
7. **Extensions & concurrency:** what changes for new requirement X? Where are the races?

**API design principles:** small surface, intention-revealing names, no leaking internals, validate at boundaries, return values over output parameters, consistent error strategy (exceptions vs result types), idempotent operations where retries happen, immutability for value types.

**Relationships cheat sheet**
- *Composition (filled diamond):* part cannot outlive whole (Floor–ParkingSpot).
- *Aggregation (hollow):* shared lifetime (Team–Player).
- *Association:* uses/knows.
- *Dependency (dashed):* transient use.

**What Google looks for:** clean decomposition, reasonable abstractions (not over-engineered), correct core logic, testability (interfaces + injection), handling of edge cases and extensibility questions without rewrites.

**Testing talk track:** unit tests around pure logic (fee calculation), fakes for clocks and repositories, concurrency tests for shared state.`,
    pitfalls: ["Starting to code before agreeing on use cases", "One giant class named System/Manager", "Patterns for their own sake", "Ignoring concurrency until asked and then bolting on a global lock without discussion"],
    quiz: [
      Q("First step when asked to 'design an elevator system'?", ["Draw the classes for the car, the door, the button and the controller on the whiteboard", "*Clarify actors, use cases and scope (one car or many? scheduling goals?)", "Pick the patterns that fit, such as State for the car and Strategy for the scheduler", "Write the scheduler"], "Scope drives the model."),
      Q("ParkingFloor and ParkingSpot: which relationship?", ["Inheritance", "*Composition", "Dependency", "None"], "Spots do not exist without their floor."),
    ],
  }),
  T("lld", "oop-solid", "OOP & SOLID in practice", 1, 35, "Encapsulation, composition over inheritance, and the five principles with concrete smells.", {
    signals: ["Any object-oriented design round", "Code review style questions: 'what is wrong with this class?'"],
    lesson: `**The four pillars, as design tools**
- *Encapsulation:* hide state behind behaviour so invariants live in one place.
- *Abstraction:* depend on what something does (interface), not how.
- *Inheritance:* "is-a" with substitutability; use sparingly.
- *Polymorphism:* replace \`if type == …\` chains with dispatch.

**Composition over inheritance:** inheritance couples you to a parent's implementation and explodes with combinations (\`ElectricSportsCar\`). Compose behaviours (\`Car\` has an \`Engine\`, a \`PricingStrategy\`).

**SOLID**

| | Principle | Smell when violated |
|---|---|---|
| S | Single responsibility: one reason to change | God classes, \`Manager\` doing parsing + storage + email |
| O | Open/closed: extend without modifying | A switch statement edited for every new type |
| L | Liskov substitution: subtypes honour the contract | \`Square extends Rectangle\`, \`throw UnsupportedOperation\` |
| I | Interface segregation: small role interfaces | Implementers leaving methods empty |
| D | Dependency inversion: depend on abstractions | \`new MySqlRepo()\` inside business logic; untestable code |

**Other heuristics:** DRY (but avoid premature abstraction), YAGNI, Law of Demeter (talk to friends, not friends of friends), immutability by default, favour value objects (Money, Position), make illegal states unrepresentable (enums, state objects).

**In the interview:** start from requirements → nouns become candidate classes, verbs become methods → assign each responsibility to exactly one class → identify what varies and put it behind an interface.`,
    pitfalls: ["Deep inheritance trees for code reuse", "Anemic models: classes with only getters/setters and a giant service", "Applying patterns before there is variation to justify them", "Public mutable fields"],
    quiz: [
      Q("A `Bird` base class has `fly()`; `Penguin` throws an exception in it. Which principle is violated?", ["SRP", "OCP", "*LSP", "DIP"], "A subtype must be usable wherever the base type is expected."),
      Q("Adding a new payment method requires editing a switch in `PaymentProcessor`. Remedy?", ["More comments", "*Strategy interface per method", "Singleton", "Inheritance from PaymentProcessor"], "Strategy interface per method (open/closed). New behaviour becomes a new class, not an edit."),
      Q("Business logic constructs its own database client. What does this hurt most?", ["Performance, since each object opens a new connection to the database", "*Testability and flexibility (dependency inversion)", "Security, as the password ends up in more than one place in memory", "Memory"], "Inject an interface so tests and alternative stores can plug in."),
    ],
  }),
  T("lld", "patterns-creational-structural", "Design patterns I: creational & structural", 1, 35, "Factory, Builder, Singleton, Adapter, Decorator, Facade, Proxy, Composite.", {
    signals: ["Object creation is complex or varies", "You need to wrap, adapt or layer behaviour without changing a class"],
    lesson: `**Creational**
- **Factory method / abstract factory:** creation behind an interface; callers do not know concrete classes (\`VehicleFactory.create(type)\`, UI toolkits per OS).
- **Builder:** step-by-step construction of objects with many optional parts; produces immutable results (\`Pizza.builder().size(L).addTopping(..).build()\`).
- **Singleton:** exactly one instance (config, registry). Prefer dependency injection; if needed, make it thread-safe (enum in Java, \`static\` local in C++11, double-checked locking with \`volatile\`). It is global state: hard to test.
- **Prototype:** clone preconfigured objects.
- **Object pool:** reuse expensive objects (connections, threads).

**Structural**
- **Adapter:** make an incompatible interface fit (wrap a third-party SDK).
- **Decorator:** add responsibilities by wrapping, same interface (\`BufferedInputStream(GzipInputStream(File))\`, coffee add-ons). Alternative to subclass explosion.
- **Facade:** one simple entry point to a subsystem.
- **Proxy:** stand-in controlling access: lazy loading, caching, access control, remote stub.
- **Composite:** treat leaves and containers uniformly (file system: File and Directory are both \`Node\`).
- **Bridge:** split abstraction and implementation hierarchies so they vary independently.
- **Flyweight:** share intrinsic state among many small objects (glyphs, chess piece types).

**How to cite a pattern in an interview:** name the *force* first ("pricing rules vary by vehicle type and will change"), then the pattern, then its cost.`,
    pitfalls: ["Singleton everywhere", "Factory for a single concrete type", "Decorator vs Proxy confusion (add behaviour vs control access)", "Pattern names without the problem they solve"],
    quiz: [
      Q("File and Directory should both support size() and be nested arbitrarily. Pattern?", ["Decorator", "*Composite", "Adapter", "Bridge"], "Uniform treatment of part and whole."),
      Q("Add compression, then encryption, to any stream without subclassing each combination.", ["Factory", "*Decorator", "Singleton", "Observer"], "Stackable wrappers with the same interface."),
      Q("Main risk of the Singleton pattern?", ["It is slow, because each call has to take the same lock first", "*Hidden global state, hard to test, concurrency pitfalls", "Too many objects are created when several threads start at once", "None"], "It couples callers to a global."),
    ],
  }),
  T("lld", "patterns-behavioral", "Design patterns II: behavioural", 1, 35, "Strategy, Observer, State, Command, Chain of Responsibility, Template Method, Iterator.", {
    signals: ["Algorithms that vary, objects whose behaviour depends on state, events and undo"],
    lesson: `- **Strategy:** interchangeable algorithms behind one interface (pricing, routing, eviction policy, split type in Splitwise). Removes conditionals; chosen at runtime.
- **Observer / pub-sub:** subjects notify subscribers of changes (UI events, stock tickers, notification service). Watch for ordering, re-entrancy and memory leaks from forgotten unsubscribes.
- **State:** each state is a class handling events and deciding transitions (vending machine, elevator, order lifecycle, TCP connection). Replaces giant \`switch(state)\` blocks; illegal transitions become explicit.
- **Command:** encapsulate a request as an object with \`execute()\` / \`undo()\` → undo/redo stacks, job queues, macros, transactions.
- **Chain of responsibility:** pass a request along handlers until one handles it (logging levels, middleware, approval workflows, ATM cash dispensing).
- **Template method:** fixed algorithm skeleton, subclasses fill steps (game loop, data import pipeline). Prefer strategy when composition suffices.
- **Iterator:** traverse without exposing structure.
- **Mediator:** central coordinator reducing many-to-many coupling (chat room, air-traffic control).
- **Memento:** snapshot state for restore.
- **Visitor:** add operations over a fixed class hierarchy (AST evaluation).

**State vs Strategy:** same shape; State objects know about transitions and change over the object's life; a Strategy is usually set once by the client.

**Typical combos:** Parking lot = Strategy (pricing, spot assignment) + Factory (vehicles/tickets). Vending machine = State. Text editor = Command + Memento. Logger = Chain of responsibility + Singleton + Observer (appenders).`,
    pitfalls: ["State machine as nested if/else on enums scattered across methods", "Observers invoked while holding locks (deadlocks)", "Command objects without enough information to undo"],
    quiz: [
      Q("Undo/redo in a text editor is most naturally modelled with…", ["Observer", "*Command", "Singleton", "Adapter"], "Command (with undo) + two stacks. Each edit is an object that knows how to reverse itself."),
      Q("A vending machine behaves differently when idle, has-money, dispensing. Pattern?", ["Strategy", "*State", "Decorator", "Facade"], "Behaviour and transitions depend on the current state object."),
      Q("HTTP middleware (auth → rate limit → logging → handler) is an example of…", ["Composite, as handlers are nested", "*Chain of responsibility", "Builder", "Flyweight"], "Each handler processes or passes along."),
    ],
  }),
  T("lld", "concurrency", "Concurrency & thread safety", 1, 40, "Races, locks, deadlocks, producer–consumer, thread pools and lock-free basics.", {
    signals: ["'Make it thread-safe'", "Shared mutable state, background workers, rate limiters, caches, booking systems"],
    lesson: `**Vocabulary:** race condition (outcome depends on timing), critical section, atomicity, visibility (memory model), deadlock, livelock, starvation.

**Tools**
- *Mutex / synchronized:* one thread in the critical section. Keep it short; never call unknown code while holding it.
- *Read–write lock:* many readers or one writer; good for read-heavy state.
- *Condition variables:* wait for a predicate (\`while (!cond) wait()\`: always loop, spurious wakeups).
- *Semaphores:* permits (bounded resources, rate limiting).
- *Atomics / CAS:* lock-free counters and flags; beware ABA.
- *Concurrent collections:* ConcurrentHashMap, BlockingQueue; compound actions still need care (\`computeIfAbsent\`, not check-then-put).
- *Immutability and confinement:* the simplest thread safety is not sharing.

**Deadlock** needs all four: mutual exclusion, hold-and-wait, no preemption, circular wait. Break one: **global lock ordering**, tryLock with timeout, lock coarsening.

**Classic problems:** bounded buffer (producer–consumer), readers–writers, dining philosophers, print-in-order / FizzBuzz multithreaded, thread-safe singleton, rate limiter, blocking queue, thread pool with work queue.

**Granularity:** one global lock (simple, contended) → lock striping / per-bucket locks → lock-free. State the progression rather than jumping to the most complex.

**Thread pools:** fixed workers pulling from a queue; bounded queues give backpressure; rejection policies.

**Async models:** event loop (single-threaded, non-blocking I/O), futures/promises, actors (message passing, no shared state), coroutines.

**Testing:** stress tests, thread sanitizers, deterministic schedulers; reasoning by invariants ("count == sum of per-key counts").`,
    template: `template <class T> class BlockingQueue {
  std::mutex m; std::condition_variable notFull, notEmpty; std::deque<T> q; size_t cap;
public:
  explicit BlockingQueue(size_t c) : cap(c) {}
  void put(T x) {
    std::unique_lock<std::mutex> lk(m);
    notFull.wait(lk, [&] { return q.size() < cap; });
    q.push_back(std::move(x)); notEmpty.notify_one();
  }
  T take() {
    std::unique_lock<std::mutex> lk(m);
    notEmpty.wait(lk, [&] { return !q.empty(); });
    T x = std::move(q.front()); q.pop_front(); notFull.notify_one(); return x;
  }
};`,
    pitfalls: ["Check-then-act without atomicity", "if instead of while around wait()", "Inconsistent lock ordering", "Holding a lock during I/O or callbacks", "Double-checked locking without volatile/atomic"],
    quiz: [
      Q("Two threads transfer money A→B and B→A, each locking source then destination. Risk and fix?", ["Race; add volatile", "*Deadlock", "Starvation; use sleep", "None"], "Deadlock; always lock accounts in a global order (e.g. by id). Circular wait is broken by consistent ordering."),
      Q("Why must condition waits be in a loop?", ["Checking again is faster than sleeping", "*Spurious wakeups and stolen conditions", "Compiler requirement", "To avoid a deadlock between two waiters"], "The predicate may be false again when the thread actually runs."),
      Q("`if (!map.containsKey(k)) map.put(k, v)` on a ConcurrentHashMap is…", ["Thread-safe", "*A check-then-act race", "A deadlock", "A compile error"], "A check-then-act race; use putIfAbsent/computeIfAbsent. Each call is atomic; the pair is not."),
    ],
  }),
  T("lld", "concurrency-practice", "Concurrency in practice", 2, 40, "The tools you build thread-safe components from: blocking queues, semaphores, thread pools, futures, concurrent maps, timers, and the classic puzzles.", {
    signals: ["'Make this component thread-safe'", "'Implement a bounded blocking queue / a scheduler / a connection pool'", "'Print in order with three threads'"],
    lesson: "Building thread-safe components from standard tools: blocking queues for producer–consumer hand-offs, semaphores, latches and barriers for coordination, thread pools and futures for running work, concurrent maps for shared state, timers for scheduled work, and the classic interview puzzles that combine them.",
    pitfalls: ["Unbounded queues and pools that hide overload until memory runs out", "Blocking a pool thread on a task submitted to the same pool", "Using check-then-act on a ConcurrentHashMap instead of its atomic compute methods"],
    quiz: [
      Q("A bounded BlockingQueue is full. Which call waits up to a time limit and then gives up?", ["put(x) with a timed interrupt", "add(x)", "*offer(x, timeout, unit)", "take()"], "put blocks forever, add throws, offer(x) returns false at once; offer with a timeout waits, then returns false."),
      Q("Ten workers must all finish before a report runs, once. Which tool fits?", ["Semaphore(10)", "*CountDownLatch(10)", "CyclicBarrier(10)", "ReentrantLock"], "A latch opens after N countDown() calls and is one-shot; a barrier is for threads meeting repeatedly."),
      Q("Two threads run `if (!map.containsKey(k)) map.put(k, load(k))` on a ConcurrentHashMap. What goes wrong, and the fix?", ["Nothing: ConcurrentHashMap is thread-safe", "Deadlock; lock the map first", "*Both may load and put: use computeIfAbsent(k, this::load)", "A ConcurrentModificationException; copy the map"], "Each call is atomic, but the check-then-act pair is not; computeIfAbsent does it in one atomic step."),
      Q("Why can a task deadlock when it waits on a future submitted to the same fixed-size pool?", ["Futures can't be waited on from inside a pool thread, so the call throws an exception", "*Every pool thread may be busy waiting, so the inner task never gets a thread", "The pool rejects tasks that were submitted by another task, so the future never completes", "Futures always time out"], "Use a separate pool, or compose asynchronously (thenCompose) instead of blocking on get()."),
    ],
    prereq: ["concurrency"],
  }),
];
