=== factory-patterns
blurb: Why object creation deserves its own home, and the three factory shapes: a simple factory (one method that picks a class), the factory method (a subclass or strategy decides what to create), and the abstract factory (a family of objects that must match), with when each earns its place.
signals: `new` of different concrete classes chosen by a type string or config | A family of objects that must be consistent (all dark-theme widgets, all AWS clients) | "How would you add a new vehicle / payment / notification type?" | Creation logic duplicated in several places
widgets: seq-factory

--- lesson
:::words
- **Design pattern**: a named, reusable solution to a design problem that keeps coming up. The classic catalogue is the 1994 "Gang of Four" (GoF) book with 23 patterns in three groups: **creational** (making objects), **structural** (assembling objects), **behavioural** (how objects share work).
- **Concrete class**: an actual implementation you can create with `new` (`EmailNotifier`), as opposed to an interface (`Notifier`).
- **Factory**: an object or method whose job is creating other objects, so callers don't need to know which concrete class they get.
- **Product**: in factory vocabulary, the thing being created.
- **Family of products**: several products that must match each other, like the buttons, menus and dialogs of one visual theme.
- **Registry**: a map from a key (a type name) to a way of creating that type, which new types can be added to.
:::

## The problem in plain words

Code that does `new EmailNotifier(...)`, `new SmsNotifier(...)` or `new PushNotifier(...)` depending on a setting has to **know every concrete class** and how to build each one. Put that choice in five places and adding a WhatsApp notifier means five edits. Worse, building some of them needs configuration (API keys, retry settings) that the calling code should not care about. Factories give creation **one home**: callers ask for "a notifier for this channel" and get back an interface.

:::eli5
You order "a large pizza" at the counter; you don't walk into the kitchen and choose the oven, the dough recipe and the cook. The counter (the factory) knows how pizzas are made and hands you one. If the kitchen changes ovens, your order doesn't change.
:::

## Simple factory: one method that picks

```java
final class NotifierFactory {
  private final Config cfg;
  NotifierFactory(Config cfg) { this.cfg = cfg; }

  Notifier create(Channel ch) {
    return switch (ch) {
      case EMAIL -> new EmailNotifier(cfg.smtpHost(), cfg.fromAddress());
      case SMS   -> new SmsNotifier(cfg.smsApiKey());
      case PUSH  -> new PushNotifier(cfg.fcmCredentials());
    };
  }
}
```

Not one of the GoF 23, but the most used in practice. The `switch` exists, but in **exactly one place**; everyone else depends on `Notifier`. When new types are frequent, replace the switch with a **registry** so adding a type does not edit the factory:

```java
final class NotifierRegistry {
  private final Map<Channel, Supplier<Notifier>> makers = new EnumMap<>(Channel.class);
  void register(Channel ch, Supplier<Notifier> maker) { makers.put(ch, maker); }
  Notifier create(Channel ch) {
    var m = makers.get(ch);
    if (m == null) throw new IllegalArgumentException("no notifier for " + ch);
    return m.get();
  }
}
```

Watch who knows what during a request, with and without a factory:

[[widget:seq-factory]]

## Factory method: let the variant decide what to create

The GoF **factory method** puts a creation step inside a larger algorithm and lets subclasses (or an injected strategy) decide what gets created:

```java
abstract class Game {
  final void start() {                     // the fixed algorithm
    Board board = createBoard();           // the factory method
    List<Piece> pieces = createPieces(board);
    // ... shared turn loop ...
  }
  protected abstract Board createBoard();
  protected abstract List<Piece> createPieces(Board b);
}
final class Chess extends Game { protected Board createBoard() { return new Board(8, 8); } /* ... */ }
final class TicTacToe extends Game { protected Board createBoard() { return new Board(3, 3); } /* ... */ }
```

The same idea without inheritance: inject a `Supplier<Board>` or a `BoardFactory`. Java's `Collection.iterator()` is a factory method: each collection creates its own kind of iterator.

## Abstract factory: families that must match

When several products must be **consistent with each other**, one factory creates the whole family:

```java
interface CloudKit { BlobStore blobs(); Queue queue(); SecretStore secrets(); }
final class GcpKit implements CloudKit { /* GCS, Pub/Sub, Secret Manager clients */ }
final class AwsKit implements CloudKit { /* S3, SQS, Secrets Manager clients */ }
final class LocalKit implements CloudKit { /* in-memory versions for tests */ }

final class App { App(CloudKit kit) { this.blobs = kit.blobs(); this.queue = kit.queue(); /* ... */ } }
```

Choosing `GcpKit` once guarantees you never mix a GCS blob store with an SQS queue configured for another account. Classic textbook example: UI widget families per operating system or theme.

## Static factory methods (Effective Java item 1)

A related, everyday technique: a static method instead of a public constructor. `Money.of(500, INR)`, `List.of(...)`, `Optional.empty()`, `Duration.ofMinutes(5)`. Advantages: a **name** that says what you get (`Ticket.forLostCard(...)`), freedom to **return a cached instance** or a subtype, and validation before construction.

## Choosing

| Need | Use |
|---|---|
| Hide which class is built and its config, few types | Simple factory (one switch in one place) |
| Types added often, by different teams | Registry of suppliers |
| A step inside an algorithm varies by subclass/strategy | Factory method (or injected supplier) |
| Several products must match as a family | Abstract factory |
| Readable construction, caching, validation | Static factory methods |

## What breaks

- **Factories for things that never vary:** `UserFactory.create(name)` that just calls `new User(name)`.
- **The switch copied** into several factories, defeating the point.
- **God factories** that create everything in the program (a service locator in disguise).
- **Abstract factory where products don't need to match:** use separate simple factories.

## Interview angles

- "Where do vehicle objects come from when a gate reads a licence plate and a type code?" A `VehicleFactory.from(typeCode, plate)` at the boundary; the rest uses `Vehicle`.
- "Add a WhatsApp channel." Register one new supplier; no existing class edited.
- "Factory vs builder?" A factory decides **which** object; a builder helps assemble **one complex** object step by step.

--- revise
### Shapes
? Why give creation its own home? :: Callers depend on an interface, not on every concrete class and its configuration; adding a type edits one place.
? Simple factory? :: One method (often a switch) that picks and builds the concrete class; not a GoF pattern but the most common.
? When to replace the switch with a registry? :: When new types are added often: Map<key, Supplier<T>>, register without editing the factory.
? Factory method (GoF)? :: A creation step inside an algorithm that subclasses (or an injected strategy) override: Game.createBoard().
? Abstract factory? :: One factory creating a family of products that must match (GcpKit: blobs, queue, secrets).
? Static factory method benefits? :: A descriptive name, can return cached instances or subtypes, validation before construction.

### Judgement
? Factory vs builder? :: Factory chooses which object; builder assembles one complex object step by step.
? Two factory smells? :: Factories for types that never vary; god factories that create everything (service locator in disguise).

--- notes
## Why
Creation knowledge (which class, which config) in one place; callers use interfaces.
## Simple factory
create(Channel) → switch in one place.
Registry: EnumMap<Channel, Supplier<Notifier>> + register(); new type = one registration.
## Factory method (GoF)
Algorithm calls abstract createX(); subclasses decide. Or inject Supplier<X>.
Example: Collection.iterator(); Game.createBoard().
## Abstract factory
Family that must match: CloudKit {blobs, queue, secrets} → GcpKit, AwsKit, LocalKit.
## Static factories
Money.of, List.of, Optional.empty, Duration.ofMinutes: names, caching, subtypes, validation.
## Smells
Pointless factories; duplicated switches; god factory; abstract factory without a family.

--- doubts
Q: Isn't a factory with a switch just moving the switch somewhere else?
A: Yes, and that is the point: the switch exists once, at the edge, instead of in every place that needs a notifier. The rest of the program depends only on the interface. If even one switch is too many (plugins, many teams adding types), use a registry.

Q: How does a factory relate to dependency injection?
A: Dependency injection wires long-lived collaborators at start-up. A factory is what you inject when objects must be created later, at run time, based on data (one notifier per message channel, one parser per file type). The factory itself is injected, and its implementation knows the configuration.

Q: Factory method vs abstract factory, in one sentence?
A: Factory method: one creation step that varies, usually by overriding a method. Abstract factory: an object with several creation methods whose products belong together.

Q: Are factories still useful with modern Java (records, lambdas)?
A: The idea is the same; the code is lighter. A `Supplier<T>` is a one-method factory; a `Map<String, Function<Config, Parser>>` is a registry. You rarely need a factory class hierarchy any more.

--- exercises
[design] A document converter supports PDF, DOCX and Markdown input files, and teams add new formats every quarter. Design how a parser is created for an uploaded file.
A: interface Parser { Document parse(InputStream in); }. A ParserRegistry maps a file type (detected from the extension and magic bytes, not trusted from the client) to a Supplier<Parser>; each format registers itself at start-up (or via a plugin list). The upload handler calls registry.forType(type) and gets a Parser; unknown types raise UnsupportedFormat. Adding a format: one Parser class plus one register line; no existing parser or the handler changes.

[choose] Which creational shape fits? (a) A payment screen that needs a card form, a validator and a tokenizer that all match the chosen provider. (b) Turning "CAR"/"BIKE"/"TRUCK" codes from a gate scanner into Vehicle objects. (c) A board game framework where each game decides its board size.
A: (a) Abstract factory: PaymentKit with form(), validator(), tokenizer() per provider so parts never mismatch. (b) Simple factory (or a static factory Vehicle.from(code, plate)) at the boundary. (c) Factory method (createBoard()) in the game template, or an injected board supplier.

[break] `class OrderService { void notify(Order o) { if (o.user().prefersSms()) new SmsNotifier("api-key-123").send(...); else new EmailNotifier("smtp.prod", 25).send(...); } }` and the same if/else appears in RefundService. What is wrong?
A: Creation logic and configuration (API keys, SMTP hosts) are duplicated inside business services; adding push notifications means editing both services; secrets are hard-coded; the services cannot be tested without real notifiers. Fix: inject a NotifierFactory (or registry) that knows configuration; services call factory.forUser(user).send(...).

--- pitfalls
- A factory that only wraps `new` for a class that never varies
- The same type switch repeated in several factories or services
- One factory that creates every object in the program
- Configuration and secrets hard-coded at creation sites inside business code
- Confusing "which object" (factory) with "assemble a complex object" (builder)

--- quiz
Q: Which pattern guarantees that a blob store, queue and secret store all come from the same cloud provider?
- Simple factory
- Builder
- *Abstract factory
- Singleton
W: Abstract factories create families of products that must match.
Q: What does a registry of suppliers add over a simple factory switch?
- Faster object creation
- *New types can be added by registering, without editing the factory
- It removes the need for interfaces
- Thread safety
W: Registration replaces editing the switch.
Q: `Collection.iterator()` is an example of…
- Abstract factory
- *Factory method
- Prototype
- Singleton
W: Each collection subclass decides which iterator to create.

--- sources
- book :: Design Patterns: Elements of Reusable Object-Oriented Software (Factory Method, Abstract Factory) :: Gamma, Helm, Johnson, Vlissides :: https://www.oreilly.com/library/view/design-patterns-elements/0201633612/
- book :: Effective Java (3rd ed.), item 1 "Consider static factory methods instead of constructors" :: Joshua Bloch :: https://www.oreilly.com/library/view/effective-java-3rd/9780134686097/
- article :: Factory Method and Abstract Factory :: Refactoring Guru :: https://refactoring.guru/design-patterns/abstract-factory

=== builder-prototype
blurb: The builder (assemble an object with many optional parts step by step, validate once, end up immutable) versus telescoping constructors and setter soup, and the prototype (create new objects by copying a configured one), with the shallow-versus-deep copy trap.
signals: Constructors with 6+ parameters, several of the same type | Many optional settings (an HTTP request, a query, a pizza order) | Objects that must be immutable but are built gradually | Creating many near-identical objects from a template

--- lesson
:::words
- **Telescoping constructors**: a series of constructors with more and more parameters (`Pizza(size)`, `Pizza(size, cheese)`, `Pizza(size, cheese, pepperoni)`, ...).
- **Builder**: a helper object that collects settings through named methods and then produces the finished object with `build()`.
- **Fluent interface**: methods that return the object itself so calls can be chained: `.size(L).cheese(true).build()`.
- **Prototype**: an already-configured object used as a template that new objects are copied from.
- **Shallow copy**: copies the object's fields, but fields that refer to other objects still point to the **same** objects.
- **Deep copy**: copies the object and, recursively, everything it refers to.
:::

## The problem in plain words

Some objects have many settings, most of them optional: an HTTP request (URL, method, headers, timeout, retries, body), a search query, a pizza order. Three bad options: a constructor with twelve parameters where `new Request(url, null, null, 3000, 2, true, false, ...)` is unreadable and easy to get wrong; a dozen telescoping constructors; or an empty constructor plus setters, which leaves the object **half-built and mutable** for a while, so it can be used before it is valid. A builder gives named, optional steps **and** an object that is complete and immutable from the moment it exists.

:::eli5
Ordering a sandwich at a counter: you say "wholewheat, then turkey, no onions, add cheese, toasted", in any order, skipping what you don't want. Only when you say "that's it" is the sandwich made and handed over, finished. Nobody gives you half a sandwich to hold while you decide.
:::

## A builder in Java

```java
public final class HttpRequest {
  private final URI uri; private final String method; private final Map<String, String> headers;
  private final Duration timeout; private final int maxRetries; private final byte[] body;

  private HttpRequest(Builder b) {
    uri = b.uri; method = b.method; headers = Map.copyOf(b.headers);
    timeout = b.timeout; maxRetries = b.maxRetries; body = b.body == null ? null : b.body.clone();
  }
  public static Builder to(URI uri) { return new Builder(uri); }      // required part up front

  public static final class Builder {
    private final URI uri; private String method = "GET";
    private final Map<String, String> headers = new HashMap<>();
    private Duration timeout = Duration.ofSeconds(10); private int maxRetries = 0; private byte[] body;

    private Builder(URI uri) { this.uri = Objects.requireNonNull(uri); }
    public Builder method(String m) { method = m; return this; }
    public Builder header(String k, String v) { headers.put(k, v); return this; }
    public Builder timeout(Duration t) { timeout = t; return this; }
    public Builder retries(int n) { maxRetries = n; return this; }
    public Builder body(byte[] b) { body = b; return this; }

    public HttpRequest build() {                                     // validate once, here
      if (maxRetries < 0 || maxRetries > 5) throw new IllegalArgumentException("retries 0..5");
      if (body != null && method.equals("GET")) throw new IllegalStateException("GET with a body");
      return new HttpRequest(this);
    }
  }
}

var req = HttpRequest.to(URI.create("https://api.example.com/orders"))
    .method("POST").header("Idempotency-Key", key).timeout(Duration.ofSeconds(2)).retries(3)
    .body(json).build();
```

The pieces that matter:

- **Required parameters** go into the builder's constructor (or the static entry method), so you cannot forget them.
- **Defaults** live in the builder's fields.
- **Validation of combinations** happens once in `build()` ("GET must not have a body").
- **The product is immutable**, with defensive copies of anything mutable.

Java's own `HttpClient.newBuilder()`, `HttpRequest.newBuilder()`, `StringBuilder`, Protocol Buffers' generated builders (used everywhere at Google) and Lombok's `@Builder` all follow this shape.

## When not to bother

Two or three parameters with distinct types: a constructor (or a record) is clearer. Many optional parameters of **distinct** meaning with sensible defaults: a builder. A record with a compact constructor covers a surprising number of cases.

## Prototype: copy a configured object

When creating an object from scratch is expensive or complicated, and you need many similar ones, configure one and **copy** it:

```java
record Monster(String kind, int hp, List<String> abilities, Sprite sprite) {
  Monster withHp(int newHp) { return new Monster(kind, newHp, abilities, sprite); }
}
Monster orcTemplate = loadFromDesignerTool("orc");             // expensive: parsing, assets
List<Monster> wave = IntStream.range(0, 50).mapToObj(i -> orcTemplate.withHp(100 + i)).toList();
```

With immutable objects, "copy" is just "make a new one with one field changed" (`withX` methods), and sharing the unchanged parts is safe. With **mutable** objects, copying needs care:

- A **shallow copy** of a `Document` copies the reference to its `List<Paragraph>`. Editing a paragraph in the copy edits the original too.
- A **deep copy** copies the list and each paragraph. Correct, but you must decide how deep to go (do you also copy shared images? the author object?).

Java's `Object.clone()` is widely considered broken (it is shallow by default, bypasses constructors and has awkward checked exceptions); prefer **copy constructors** or static copy factories (`new Document(other)`, `Document.copyOf(other)`) that copy exactly what should be copied.

## What breaks

- **Setter soup:** `new Request(); r.setUrl(...); r.setTimeout(...)`: half-built objects and mutable state.
- **Builders without validation:** invalid combinations are discovered later, far from the cause.
- **Builders for tiny objects:** ceremony with no benefit.
- **Shallow copies of mutable state** that silently share sub-objects.
- **Reusing a builder** after `build()` and accidentally changing a previously built object (if the product did not copy the builder's collections).

## Interview angles

- "This constructor has nine parameters." Builder with required parameters up front, defaults, validation in `build()`, immutable product.
- "How do you create a pizza with any toppings?" A builder for the order (size, crust, toppings list); the toppings list is copied on build.
- "Copy this document for a new draft." A copy constructor with an explicit deep copy of paragraphs and a shallow share of immutable images.

--- revise
### Builder
? Problem a builder solves? :: Many optional parameters without unreadable constructors or half-built mutable objects.
? Three bad alternatives? :: Huge constructors, telescoping constructors, empty constructor plus setters.
? Where do required parameters go? :: The builder's constructor or static entry method (HttpRequest.to(uri)).
? Where do combination checks go? :: Once, in build().
? What should the built product be? :: Immutable, with defensive copies of mutable inputs.
? Real examples? :: java.net.http builders, StringBuilder, Protocol Buffers builders, Lombok @Builder.

### Prototype and copying
? Prototype pattern? :: Create new objects by copying a configured template, useful when building from scratch is costly.
? Shallow vs deep copy? :: Shallow shares referenced sub-objects; deep copies them recursively.
? Why avoid Object.clone()? :: Shallow by default, bypasses constructors, awkward exceptions; use copy constructors or static copy factories.
? Copying immutable objects? :: Just create a new one with changed fields (withX); sharing the rest is safe.

--- notes
## Builder
Required params in builder constructor; defaults in builder fields; fluent setters return this.
build(): validate combinations once; construct immutable product; copy collections.
Examples: HttpRequest.newBuilder(), StringBuilder, protobuf builders, @Builder.
Skip for 2–3 distinct params: constructor or record.
## Prototype
Copy a configured template instead of rebuilding.
Immutable: withX(...) methods; sharing is safe.
Mutable: shallow copy shares sub-objects (bugs); deep copy copies them (decide depth).
Prefer copy constructors / copyOf over clone().
## Smells
Setter soup; builder without validation; builders for tiny objects; shallow copies of mutable state; product sharing builder's collections.

--- doubts
Q: Builder vs a constructor with named arguments in other languages?
A: Kotlin and Python have named and default arguments, which cover most of what a builder does for simple cases. Builders still help when construction has steps, cross-field validation, or the object is assembled over time by different code (a query built from many optional filters).

Q: Should the builder be a static nested class?
A: In Java, yes, usually: it can access the product's private constructor, it lives next to the product, and `HttpRequest.Builder` reads well. A separate builder class is fine for large products assembled by several components.

Q: Is a builder thread-safe?
A: Builders are normally used by one thread and are not thread-safe; the immutable product they create is. Do not share a half-filled builder between threads.

Q: When is prototype better than a factory?
A: When the "type" of object is defined by data configured at run time (a level designer's orc with 37 settings) rather than by a class. Copying the configured instance is simpler than encoding every configuration as a class or factory parameter.

--- exercises
[design] Design a builder for a `SearchQuery` with: required text; optional filters (category, price range, in-stock only); sort (relevance, price ascending, price descending); page size (1–100, default 20). Which combinations does `build()` reject?
A: SearchQuery.forText(text) returns a Builder; methods category(c), priceBetween(min, max), inStockOnly(), sortBy(Sort), pageSize(n). build() rejects: blank text; min > max or negative prices; pageSize outside 1–100. The product is immutable (filters copied into an unmodifiable set). Sort defaults to RELEVANCE.

[break] `Order copy = original.clone();` followed by `copy.lines().get(0).setQty(5);` changes the original order too. Why, and how do you fix the design?
A: clone() is shallow: the copy shares the same List<OrderLine> and the same OrderLine objects. Fix: make OrderLine immutable (a record) and give Order a copy constructor that copies the list (new ArrayList<>(other.lines)) so adding/removing lines is independent and lines cannot be modified in place; or deep-copy each line if they must stay mutable.

[choose] Constructor, record, builder or prototype? (a) `Point(x, y)`. (b) A `Notification` with recipient, channel, template id, and optional priority, TTL, dedupe key, locale, metadata map. (c) 500 enemies cloned from a designer-configured template with small variations.
A: (a) A record. (b) A builder (required recipient/channel/template up front; defaults for the rest; validate in build()). (c) Prototype: copy the configured template and change the few fields (withX on an immutable record).

--- pitfalls
- Empty constructors followed by setters for required fields
- Builders that never validate combinations
- Builders for small, obvious objects
- Products that keep references to the builder's mutable collections
- Shallow copies of objects that contain mutable sub-objects

--- quiz
Q: Where should a builder check that a GET request has no body?
- In each setter
- In the caller
- *In build(), once, before creating the immutable object
- Nowhere
W: Cross-field rules are checked once at the end.
Q: A shallow copy of an Order with a List<OrderLine>…
- Copies every line
- *Shares the same list and line objects with the original
- Cannot be made in Java
- Is always correct
W: Shallow copies share referenced objects.
Q: Which is a good reason to choose a builder?
- Two required int parameters
- *Many optional, distinct settings with defaults and cross-field validation, ending in an immutable object
- To make objects mutable
- To avoid constructors altogether
W: That combination is exactly what builders handle well.

--- sources
- book :: Effective Java (3rd ed.), item 2 "Consider a builder when faced with many constructor parameters" and item 13 "Override clone judiciously" :: Joshua Bloch :: https://www.oreilly.com/library/view/effective-java-3rd/9780134686097/
- article :: HttpRequest.Builder :: Oracle Java SE 21 API :: https://docs.oracle.com/en/java/javase/21/docs/api/java.net.http/java/net/http/HttpRequest.Builder.html
- article :: Protocol Buffers Java generated code: builders :: Google :: https://protobuf.dev/reference/java/java-generated/#builders

=== singleton-pool
blurb: The singleton (exactly one instance, globally reachable): how to write it safely in Java (holder idiom, enum, the double-checked-locking trap), why it is usually a disguised global variable that hurts testing, what to do instead, and object pools for expensive, reusable resources.
signals: "Ensure only one instance of X" (logger, config, connection manager) | `getInstance()` calls scattered through business code | "Make this singleton thread-safe" | Expensive objects created per request (connections, threads, buffers)
widgets: seq-singleton

--- lesson
:::words
- **Singleton**: a class that allows only one instance and gives global access to it, usually through a static `getInstance()`.
- **Lazy initialisation**: creating the object only when it is first needed, rather than at program start.
- **Double-checked locking**: checking whether the instance exists, then locking, then checking again before creating it.
- **`volatile`** (Java): a field modifier that makes writes visible to other threads immediately and prevents certain reorderings. The concurrency chapter explains why this matters.
- **Global state**: data any code can read or change from anywhere, without it being passed in.
- **Object pool**: a set of ready-made, reusable objects (database connections, threads) that callers borrow and return instead of creating new ones.
:::

## The problem in plain words

Some things should exist only once in a program: the configuration loaded at start-up, the connection pool, the metrics registry. The singleton pattern enforces that with a private constructor and a static accessor. The catch is the second half of its definition, **global access**: any code anywhere can call `Config.getInstance()`, which hides dependencies and makes code hard to test. Most experienced designers agree: **one instance is often right; a global access point usually isn't**.

:::eli5
A country has one president: that's fine. But if every citizen could phone the president directly about anything, nothing would be traceable, and you couldn't run a practice election with a pretend president. Having one is not the problem; letting everyone grab it directly is.
:::

## Writing it correctly in Java

The naive lazy version is broken under threads:

```java
public final class Config {
  private static Config instance;
  private Config() { /* load files... */ }
  public static Config getInstance() {
    if (instance == null) instance = new Config();      // two threads can both see null
    return instance;
  }
}
```

Two threads can both pass the `null` check and build two instances. Step through the race and the fixes:

[[widget:seq-singleton]]

Correct options, simplest first:

```java
// 1. Eager: created when the class loads. Simple and thread-safe.
public final class Config { public static final Config INSTANCE = new Config(); private Config() {} }

// 2. Holder idiom: lazy AND thread-safe, no locks. The JVM initialises Holder on first use, exactly once.
public final class Config {
  private Config() {}
  private static final class Holder { static final Config INSTANCE = new Config(); }
  public static Config get() { return Holder.INSTANCE; }
}

// 3. Enum: thread-safe, serialisation-safe, reflection-safe (recommended by Effective Java).
public enum Metrics { INSTANCE; void inc(String name) { /* ... */ } }

// 4. Double-checked locking: correct ONLY with volatile.
public final class Registry {
  private static volatile Registry instance;
  public static Registry get() {
    Registry r = instance;
    if (r == null) {
      synchronized (Registry.class) {
        r = instance;
        if (r == null) instance = r = new Registry();
      }
    }
    return r;
  }
}
```

Without `volatile`, version 4 is broken: the JVM may make the reference visible to another thread **before** the constructor's writes are, so that thread uses a half-built object. This is the classic interview follow-up.

## Why singletons hurt, and what to do instead

- **Hidden dependencies:** a method's signature says nothing about the fact that it reads `Config.getInstance()`.
- **Hard to test:** you cannot easily substitute a fake; tests share one instance and leak state into each other.
- **Hard to change:** "there will only ever be one" stops being true (two regions, two tenants, one per test).

The fix keeps the "one instance" and drops the "global access": create the object **once in the composition root** and **inject** it where needed.

```java
public static void main(String[] args) {
  var config = Config.load(Path.of(args[0]));      // exactly one, created here
  var metrics = new MetricsRegistry();
  var service = new OrderService(config, metrics, ...);
}
```

DI frameworks call this a "singleton scope": one instance per container, but still passed in explicitly. Singletons remain reasonable for truly stateless or process-wide utilities with no behaviour worth faking (a logger facade, `Runtime.getRuntime()`).

## Object pools

Some objects are expensive to create and cheap to reuse: database connections (a TCP connection and authentication), threads, large byte buffers. A pool creates a bounded number up front (or lazily up to a maximum), lends them out, and takes them back.

```java
final class ConnectionPool {
  private final BlockingQueue<Connection> idle;
  ConnectionPool(int size, Supplier<Connection> factory) {
    idle = new ArrayBlockingQueue<>(size);
    for (int i = 0; i < size; i++) idle.add(factory.get());
  }
  Connection borrow(Duration wait) throws InterruptedException, TimeoutException {
    Connection c = idle.poll(wait.toMillis(), TimeUnit.MILLISECONDS);  // waits if all are in use
    if (c == null) throw new TimeoutException("pool exhausted");
    return c;
  }
  void giveBack(Connection c) { if (c.isHealthy()) idle.offer(c); else idle.offer(replace(c)); }
}
```

Design points interviewers probe: a **bound** (so overload waits or fails fast rather than opening 10,000 connections), a **borrow timeout**, **validation** of returned objects, **reset** of state between users (no leftover transaction), and **guaranteed return** (try/finally, or a handle that returns itself on `close()`). Real examples: HikariCP for JDBC connections, thread pools (next chapter). Do not pool cheap objects: modern garbage collectors make small allocations nearly free.

## What breaks

- **Lazy singleton without synchronisation:** two instances under concurrency.
- **Double-checked locking without `volatile`:** a half-initialised object escapes.
- **`getInstance()` sprinkled through business logic:** untestable code.
- **Mutable singleton state:** tests interfere; threads race.
- **Pools without bounds, timeouts or return guarantees:** leaks and pile-ups.

## Interview angles

- "Make the logger a singleton." Offer the holder or enum version, then say you would rather create one instance in `main` and inject it.
- "Is your double-checked locking correct?" Only with `volatile`; explain the half-constructed object.
- "Design a connection pool." Bounded blocking queue, borrow with timeout, validation on return, try-with-resources handle.

--- revise
### Singleton
? Two parts of the singleton definition? :: Exactly one instance, and a global access point to it.
? Why is the naive lazy singleton broken? :: Two threads can both see null and each create an instance.
? Simplest lazy thread-safe singleton in Java? :: The holder idiom: a static nested class holding the instance; the JVM initialises it once on first use.
? Why does double-checked locking need volatile? :: Without it, another thread can see the reference before the constructor's writes, and use a half-built object.
? Effective Java's recommended singleton? :: A single-element enum (thread-, serialisation- and reflection-safe).
? Three problems with singletons? :: Hidden dependencies, hard to test (shared state, no fakes), hard to change when "only one" stops being true.
? What to do instead? :: Create one instance in the composition root and inject it (DI "singleton scope").

### Pools
? When to pool objects? :: When creation is expensive and reuse is cheap: connections, threads, big buffers.
? Five design points of a pool? :: Bound, borrow timeout, validation, state reset, guaranteed return (try/finally or closeable handle).

--- notes
## Singleton
One instance + global access. Keep the first, drop the second.
Naive lazy: race → two instances.
Eager static final; holder idiom (lazy, lock-free); enum (best per Effective Java).
DCL correct only with volatile (else half-built object visible).
## Problems
Hidden dependencies; tests share state, can't fake; "only one" changes (regions, tenants).
Fix: create once in main, inject everywhere.
OK for stateless process-wide utilities.
## Object pool
Expensive create, cheap reuse: DB connections (HikariCP), threads, buffers.
BlockingQueue of idle objects; borrow(timeout); giveBack validates/replaces.
Bound + timeout + validation + reset + try/finally return.
Don't pool cheap objects.

--- doubts
Q: Why is the holder idiom thread-safe without any locking in my code?
A: The Java language guarantees that a class is initialised at most once, and that initialisation is properly synchronised by the JVM: any thread that uses the class sees it fully initialised. The nested `Holder` class is only initialised the first time `get()` touches it, so you get laziness for free and the JVM's own locking does the work.

Q: Are Spring "singleton" beans the bad kind of singleton?
A: No. They are one instance per application context, created by the container and injected into the classes that declare them as dependencies. You get the useful half (one shared instance) without the harmful half (global access through a static method). Tests can create their own context or just construct the class with fakes.

Q: Is a static utility class (only static methods) a singleton?
A: It is a different thing: no instance at all. Static methods are fine for pure functions (`Math.max`, `Collections.sort`). They become a problem when they hide state or external effects (a static `Database.query()`), for the same reasons as singletons.

Q: Why do pools need to reset objects?
A: Because the previous borrower may have left state behind: an open transaction, a changed session setting, a half-filled buffer. Handing that to the next user causes bugs that depend on who used the object before. Pools either reset on return or validate and discard objects in an unexpected state.

--- exercises
[break] `public static Cache getInstance() { if (instance == null) { synchronized (Cache.class) { if (instance == null) instance = new Cache(); } } return instance; }` with `private static Cache instance;`. Is it correct? Fix it two ways.
A: Not correct: without volatile, the write of the reference can become visible to another thread before the Cache constructor's writes, so a thread skipping the synchronised block can use a partially constructed Cache. Fix 1: declare the field private static volatile Cache instance. Fix 2 (simpler): the holder idiom, private static final class Holder { static final Cache I = new Cache(); } and return Holder.I. Better still: create one Cache in main and inject it.

[design] Design a bounded pool of 10 expensive `PdfRenderer` objects for a web service. Requests should wait at most 2 seconds for a renderer, and a renderer that crashed must not be handed out again.
A: A RendererPool with an ArrayBlockingQueue<PdfRenderer> of capacity 10 filled at start-up. lease(): poll(2, SECONDS), throw PoolExhausted (mapped to HTTP 503 with Retry-After) on timeout; return a Lease implementing AutoCloseable so callers use try-with-resources. close(): if the renderer reports healthy, reset it (clear fonts/cache state) and offer it back; otherwise discard it and create a replacement (asynchronously, so the returning thread is not slowed). Expose metrics: in-use count, wait time, timeouts.

[choose] Singleton via getInstance(), one instance injected, or neither? (a) Application configuration. (b) A `Money` formatter with no state. (c) The in-memory seat inventory of a booking system.
A: (a) One instance loaded in main and injected (tests pass their own config). (b) Neither: a static pure function or a small value object; no singleton needed. (c) One instance injected into the booking service; never a static getInstance(), because tests need fresh inventories and the state is mutable and shared.

--- pitfalls
- A lazy singleton with no synchronisation
- Double-checked locking without volatile
- Calling getInstance() deep inside business logic instead of injecting
- Mutable global state shared across tests
- Object pools with no bound, no timeout or no guaranteed return

--- quiz
Q: What can go wrong with double-checked locking if the field is not volatile?
- Deadlock
- *Another thread can see a non-null reference to a partially constructed object
- Two locks are taken
- Nothing
W: Publication without volatile may expose the reference before the constructor's writes.
Q: Which Java singleton is lazy and thread-safe without explicit locking?
- The naive lazy version
- *The initialisation-on-demand holder idiom
- A public static mutable field
- A synchronized setter
W: The JVM initialises the holder class once, on first use.
Q: What is the main design problem with singletons?
- They use too much memory
- *Global access hides dependencies and makes code hard to test and change
- They cannot have methods
- They are slow
W: One instance is fine; global access is the problem.

--- sources
- book :: Effective Java (3rd ed.), item 3 "Enforce the singleton property with a private constructor or an enum type" and item 83 "Use lazy initialization judiciously" :: Joshua Bloch :: https://www.oreilly.com/library/view/effective-java-3rd/9780134686097/
- article :: The "Double-Checked Locking is Broken" Declaration :: Bacon, Bloch, Bogda, et al. :: https://www.cs.umd.edu/~pugh/java/memoryModel/DoubleCheckedLocking.html
- article :: Singletons are pathological liars :: Miško Hevery (Google Testing Blog) :: https://testing.googleblog.com/2008/08/by-miko-hevery-so-you-join-new-project.html
- tool :: HikariCP: a fast JDBC connection pool :: Brett Wooldridge :: https://github.com/brettwooldridge/HikariCP

=== adapter-facade
blurb: Two wrappers with different purposes: the adapter (make an existing class fit the interface your code expects, typically around third-party libraries) and the facade (one simple entry point in front of a complicated subsystem), plus the anti-corruption layer idea that keeps outside models out of your domain.
signals: Integrating a third-party SDK whose API doesn't match your interface | Swapping payment or map providers | Client code calling five subsystems in the right order | "How would you isolate us from the vendor's API changes?"
widgets: seq-facade

--- lesson
:::words
- **Adapter** (also "wrapper"): a class that implements the interface your code expects by translating calls to an existing class with a different interface.
- **Adaptee**: the existing class being adapted (often third-party code you cannot change).
- **Facade**: a class offering one simple interface to a set of classes that are complicated to use together.
- **Subsystem**: a group of classes that together do one job (payment, inventory, shipping).
- **Third-party SDK**: a library provided by another company to use its service (Stripe, Twilio, Google Maps).
- **Anti-corruption layer**: a translation layer that stops another system's data model and terms from leaking into your own.
:::

## The problem in plain words

**Adapter:** your code wants `PaymentGateway.charge(Money, CardToken)`, and the vendor's library offers `client.paymentIntents().create(Map<String, Object> params)` with amounts in the smallest currency unit and its own error classes. You cannot change the library, and you don't want its shapes spread across your code. An adapter is the one class that translates.

**Facade:** placing an order means calling inventory (reserve), pricing (quote), payment (charge), shipping (book a slot) and notification (confirm) in the right order with the right compensations. If every caller (the web app, the mobile API, the batch importer) does that itself, the sequence is duplicated and drifts. A facade offers one method, `checkout(cart)`, that does it right.

:::eli5
An adapter is a travel plug converter: your laptop's plug stays the same, the converter makes it fit a foreign socket. A facade is a hotel concierge: instead of calling the restaurant, the taxi firm and the theatre yourself, you tell the concierge "dinner and a show" and they make the calls.
:::

## Adapter in code

```java
// The interface our domain owns (dependency inversion)
interface PaymentGateway {
  ChargeResult charge(Money amount, CardToken card, IdempotencyKey key);
}

// The adapter: the ONLY class that knows the vendor SDK
final class StripeGateway implements PaymentGateway {
  private final StripeClient client;
  StripeGateway(StripeClient client) { this.client = client; }

  public ChargeResult charge(Money amount, CardToken card, IdempotencyKey key) {
    try {
      var intent = client.paymentIntents().create(Map.of(
          "amount", amount.minorUnits(),                 // translate units
          "currency", amount.currency().code().toLowerCase(),
          "payment_method", card.value(),
          "confirm", true), RequestOptions.idempotencyKey(key.value()));
      return ChargeResult.ok(new ChargeId(intent.getId()));
    } catch (CardException e) {                          // translate errors
      return ChargeResult.declined(e.getDeclineCode());
    } catch (ApiConnectionException e) {
      throw new GatewayUnavailable(e);                   // our exception, not theirs
    }
  }
}
```

The adapter translates **names, units, data shapes and errors**. Switching vendors means writing another adapter. Tests use a fake `PaymentGateway`; a few integration tests exercise the real adapter against the vendor's sandbox.

Two flavours exist: an **object adapter** holds the adaptee (composition; the normal choice) and a **class adapter** inherits from it (rarely possible or wise in Java).

## Facade in code

```java
final class CheckoutFacade {
  private final Inventory inventory; private final Pricing pricing; private final PaymentGateway payments;
  private final Shipping shipping; private final Notifier notifier;
  // constructor injection...

  public OrderConfirmation checkout(Cart cart, CardToken card) {
    Reservation r = inventory.reserve(cart.items());
    try {
      Quote q = pricing.quote(cart, r);
      ChargeResult c = payments.charge(q.total(), card, IdempotencyKey.of(cart.id()));
      if (!c.ok()) { inventory.release(r); throw new PaymentDeclined(c.reason()); }
      Slot s = shipping.book(r, cart.address());
      notifier.orderPlaced(cart.user(), q, s);
      return new OrderConfirmation(c.id(), s);
    } catch (RuntimeException e) {
      inventory.release(r);                              // compensation in one place
      throw e;
    }
  }
}
```

Compare what each client must know with and without it:

[[widget:seq-facade]]

The subsystems remain available for callers who need finer control; the facade is a convenience and a single place for the sequence, not a prison.

## Adapter vs facade vs decorator vs proxy

All four are wrappers; the **intent** differs:

| Pattern | Interface it exposes | Purpose |
|---|---|---|
| Adapter | A **different** interface (yours) | Make something fit |
| Facade | A **new, simpler** interface over many objects | Make something easy |
| Decorator | The **same** interface | Add behaviour (logging, retries) |
| Proxy | The **same** interface | Control access (lazy, remote, cached, guarded) |

## Anti-corruption layers

At the scale of whole systems, the adapter idea becomes an **anti-corruption layer**: when you integrate with a legacy system or another team's service whose model doesn't match yours (their `CUST_REC` with forty fields vs your `Customer`), one translation layer converts both ways, so their terms, quirks and errors never appear in your domain code. When their API changes, only the layer changes.

## What breaks

- **Vendor types leaking:** `com.stripe.model.PaymentIntent` appearing in your service signatures; switching vendors becomes a rewrite.
- **Leaky translation:** passing the vendor's error codes and exceptions straight through.
- **God facades:** a facade that grows business rules of its own and becomes the place everything happens.
- **Facades that hide everything:** callers with legitimate advanced needs forced into hacks.

## Interview angles

- "We use Google Maps for ETAs but might switch." An `EtaProvider` interface owned by your domain, a `GoogleMapsEtaProvider` adapter, a fake for tests.
- "The mobile and web clients each implement checkout." Introduce a facade (or an application service) owning the sequence and compensation.
- "Adapter or decorator?" Adapter changes the interface; decorator keeps it and adds behaviour.

--- revise
### Adapter
? What does an adapter do? :: Implements the interface your code expects by translating calls to an existing class with a different interface.
? Four things an adapter translates? :: Names, units, data shapes and errors (vendor exceptions → your exceptions).
? Object adapter vs class adapter? :: Holds the adaptee (composition, usual) vs inherits from it (rare in Java).
? Why does the domain own the interface? :: Dependency inversion: business code never depends on vendor types; switching vendors = new adapter.

### Facade and friends
? What does a facade do? :: Offers one simple entry point that runs a complicated subsystem sequence correctly (checkout: reserve, quote, charge, ship, notify).
? Does a facade hide the subsystems? :: No: they stay usable for advanced callers; the facade is a convenience and one home for the sequence.
? Adapter vs facade vs decorator vs proxy? :: Different interface to fit; simpler interface over many; same interface plus behaviour; same interface controlling access.
? Anti-corruption layer? :: A translation layer that keeps another system's model and terms out of your domain.

--- notes
## Adapter
Your interface ← adapter → vendor/legacy class.
Translates names, units (minor units), shapes, errors.
Only class importing the SDK; fakes in tests; sandbox integration tests for the adapter.
Object adapter (composition) preferred.
## Facade
One method for a multi-subsystem sequence + compensation (release reservation on failure).
Subsystems remain available. Not a home for business rules.
## Wrapper comparison
Adapter: different interface, fit. Facade: simpler interface, ease.
Decorator: same interface, add behaviour. Proxy: same interface, control access.
## Anti-corruption layer
System-scale adapter; legacy/other team's model stays outside.
## Smells
Vendor types in signatures; passed-through vendor errors; god facade; facade blocking advanced use.
## Remember
Adapter translates four things: names, units, data shapes and errors (vendor exceptions → yours).
Domain owns the interface (dependency inversion): switching vendors = a new adapter, nothing else changes.
Facade example: checkout = reserve → quote → charge → ship → notify, in one call.

--- doubts
Q: Isn't writing an adapter for every library overkill?
A: For libraries that are stable, ubiquitous and cheap to use directly (the Java standard library, Guava), yes. For external **services** (payments, messaging, maps), vendors you might switch, or APIs whose shapes clash with your domain, the adapter pays for itself the first time the vendor changes or a test needs a fake.

Q: How is a facade different from a service class?
A: In practice an "application service" that orchestrates several domain services is often a facade. The pattern name emphasises the purpose: simplifying access to a subsystem. The danger is the same for both: they should coordinate, not absorb all the business rules of the subsystems they call.

Q: Should the adapter retry or log?
A: Keep the adapter focused on translation. Cross-cutting behaviour like retries, timeouts, logging and metrics fits better in decorators around the `PaymentGateway` interface, so you can test and configure them separately and reuse them for other adapters.

Q: How do I test an adapter?
A: Unit-test the translation logic (units, error mapping) with a stubbed vendor client, and run a small number of integration tests against the vendor's sandbox environment. Business logic tests never touch the adapter; they use a fake of your own interface.

--- exercises
[design] Your app must send SMS through Twilio today, with a possible switch to another provider next year. Twilio's SDK uses `Message.creator(new PhoneNumber(to), new PhoneNumber(from), body).create()` and throws `ApiException` with numeric codes. Design the integration.
A: Domain interface SmsSender { SendResult send(PhoneNumber to, String body); } owned by the notification module. TwilioSmsSender implements it: holds the Twilio client and the from-number (config), converts our PhoneNumber value to Twilio's, maps ApiException codes to our results (invalid number → InvalidRecipient, rate limited → Throttled, network → SenderUnavailable). Nothing else imports Twilio. Tests use a RecordingSmsSender fake; a few sandbox tests cover the adapter. Switching provider = a new adapter class + one wiring change.

[break] `OrderService.place(...)` returns `com.stripe.model.PaymentIntent` to the controller, which reads `intent.getStatus()` and `intent.getLastPaymentError().getCode()` to choose the HTTP response. What is wrong?
A: Vendor types leak through the business layer into the web layer: the controller and service both depend on Stripe's model and status strings, so switching providers or upgrading the SDK breaks code far from the payment integration, and tests need Stripe objects. Fix: the adapter returns our own ChargeResult (ok/declined with our reason enum); the service returns an OrderConfirmation or throws PaymentDeclined; the controller maps our types to HTTP.

[choose] Adapter, facade, decorator or proxy? (a) Adding retries with backoff around any `PaymentGateway`. (b) Making a legacy SOAP inventory client look like your `Inventory` interface. (c) Giving the mobile API one `bookTrip()` call that books flight, hotel and car. (d) Loading a large image only when it is first displayed.
A: (a) Decorator: same interface, added behaviour. (b) Adapter. (c) Facade. (d) Virtual proxy: same interface, controls when the real object is created.

--- pitfalls
- Vendor SDK types appearing in domain service signatures
- Passing vendor exceptions and status strings through unchanged
- Facades that accumulate business rules of their own
- Duplicating multi-step sequences (with their compensations) in every client
- Putting retries, logging and translation all in one adapter class

--- quiz
Q: What is the main purpose of an adapter?
- Add logging to a class
- *Make an existing class fit the interface your code expects
- Ensure only one instance
- Simplify a whole subsystem
W: Adapters translate between interfaces.
Q: A facade…
- Must hide all subsystem classes
- *Offers one simple entry point to a complicated subsystem, while the subsystem remains usable directly
- Changes the interface of one class
- Is the same as a proxy
W: It is a convenience and one home for a sequence.
Q: Which wrapper keeps the same interface and adds behaviour?
- Adapter
- Facade
- *Decorator
- Builder
W: Decorators add behaviour behind the same interface.

--- sources
- book :: Design Patterns: Elements of Reusable Object-Oriented Software (Adapter, Facade) :: Gamma, Helm, Johnson, Vlissides :: https://www.oreilly.com/library/view/design-patterns-elements/0201633612/
- article :: Anti-corruption layer pattern :: Microsoft Azure Architecture Center :: https://learn.microsoft.com/en-us/azure/architecture/patterns/anti-corruption-layer
- article :: Adapter and Facade :: Refactoring Guru :: https://refactoring.guru/design-patterns/facade

=== decorator-proxy
blurb: Two same-interface wrappers: the decorator (stack extra behaviour such as logging, caching, retries or compression around an object, in any combination) and the proxy (stand in for an object to control access: lazy loading, remote calls, caching, permission checks), with how Java's I/O streams and dynamic proxies use them.
signals: "Add logging / metrics / retries to every call" | Behaviours that combine freely (encrypted + compressed + buffered) | Expensive objects that may never be used | Access checks or caching in front of a service
widgets: decorator-onion, seq-proxy

--- lesson
:::words
- **Decorator**: a class that implements the same interface as the object it wraps, does something extra before or after, and forwards the call.
- **Wrapping / stacking**: putting a decorator around another decorator, so behaviours combine: `new Retrying(new Logging(new HttpClient()))`.
- **Cross-cutting concern**: behaviour needed in many places that is not the main business logic: logging, metrics, retries, caching, authorisation, transactions.
- **Proxy**: an object with the same interface as a real object that controls access to it.
- **Virtual proxy**: delays creating an expensive object until it is used. **Remote proxy**: makes a call to another machine look like a local call. **Protection proxy**: checks permissions first. **Caching proxy**: returns stored results.
- **Dynamic proxy**: a proxy generated at run time for any interface (Java's `java.lang.reflect.Proxy`), used by frameworks.
:::

## The problem in plain words

You have a `PaymentGateway`. Now you need logging on every call, metrics, retries on network errors, and in tests, none of that. Putting all of it inside `StripeGateway` mixes four concerns into one class and forces every gateway to repeat them. Subclassing for each combination brings back the explosion from the composition page. A **decorator** adds one behaviour, keeps the same interface, and can be stacked in any order and combination.

A **proxy** looks the same from outside (same interface) but its purpose is **control**: create the real object only when needed, check permissions before forwarding, cache answers, or hide that the real object lives on another machine.

:::eli5
Decorator: wrapping a present. Gift paper, then a ribbon, then a card: each layer adds something, and it's still the same present inside. Proxy: a receptionist. You "talk to the director" through them; they decide whether you get through, take a message, or answer from what they already know.
:::

## Decorators in code

```java
interface PaymentGateway { ChargeResult charge(Money m, CardToken c, IdempotencyKey k); }

final class LoggingGateway implements PaymentGateway {
  private final PaymentGateway inner; private final Logger log;
  LoggingGateway(PaymentGateway inner, Logger log) { this.inner = inner; this.log = log; }
  public ChargeResult charge(Money m, CardToken c, IdempotencyKey k) {
    log.info("charge {} key={}", m, k);                 // before
    ChargeResult r = inner.charge(m, c, k);             // forward
    log.info("charge {} -> {}", k, r);                  // after
    return r;
  }
}

final class RetryingGateway implements PaymentGateway {
  private final PaymentGateway inner; private final int attempts;
  public ChargeResult charge(Money m, CardToken c, IdempotencyKey k) {
    for (int i = 1; ; i++) {
      try { return inner.charge(m, c, k); }
      catch (GatewayUnavailable e) { if (i == attempts) throw e; sleepBackoff(i); }
    }
  }
}

PaymentGateway gw = new MetricsGateway(new RetryingGateway(new LoggingGateway(new StripeGateway(client), log), 3), meter);
```

**Order matters.** With retries outside logging, every attempt is logged; with logging outside retries, only the overall call is. Retries are only safe because the idempotency key travels with each attempt. Watch a call travel through the layers and back, and swap the order:

[[widget:decorator-onion]]

The best-known decorator stack is Java's own I/O:

```java
var in = new DataInputStream(new BufferedInputStream(new GZIPInputStream(new FileInputStream(path))));
```

Each layer is an `InputStream` that adds one capability: reading from a file, decompressing, buffering, reading typed values.

## Proxies in code

```java
// Virtual proxy: the expensive object is built on first use
final class LazyImage implements Image {
  private final Path path; private Image real;           // not loaded yet
  LazyImage(Path path) { this.path = path; }
  public void draw(Canvas c) {
    if (real == null) real = Image.decode(path);         // load only when shown
    real.draw(c);
  }
}

// Protection proxy: check access before forwarding
final class AuthorizingDocs implements DocumentStore {
  private final DocumentStore inner; private final AccessPolicy policy; private final CurrentUser user;
  public Document read(DocId id) {
    if (!policy.canRead(user.id(), id)) throw new Forbidden(id);
    return inner.read(id);
  }
}
```

A **remote proxy** is what a gRPC or RMI client stub is: `ordersClient.get(id)` looks local but serialises the call, sends it over the network and turns failures into exceptions. That convenience has a cost interviewers like to probe: the call can be **slow, can fail partway, and may have happened even if you got an error**, so remote proxies need timeouts and idempotent operations. See how each kind of proxy behaves:

[[widget:seq-proxy]]

## Dynamic proxies and AOP

Writing a logging decorator for every interface is repetitive. Java can generate a proxy at run time for any interface (`java.lang.reflect.Proxy` with an `InvocationHandler`), and frameworks build on that: Spring's `@Transactional`, `@Cacheable` and `@Retryable` work by wrapping your bean in a generated proxy that runs the extra behaviour around each call. This is called aspect-oriented programming (AOP). A classic gotcha: a method calling **another method on the same object** (`this.save()`) bypasses the proxy, so the annotation on `save` does nothing.

## Decorator vs proxy

Structurally identical (same interface, holds the real thing, forwards). The difference is intent and who builds them:

- **Decorators add behaviour** and are usually stacked by the client in any combination.
- **Proxies control access** to one subject and usually decide themselves whether, when and how to forward; the client typically doesn't know it has a proxy.

## What breaks

- **Fat wrappers:** one class that logs, retries, caches and authorises.
- **Wrong stacking order:** a cache outside authorisation serves one user's cached document to another user.
- **Retrying non-idempotent calls** in a decorator: double charges.
- **Unsynchronised lazy proxies** used from several threads: the object is created twice.
- **Self-invocation** bypassing framework proxies.

## Interview angles

- "Add caching to the rate-limiter lookup / the price service." A caching decorator or proxy with TTL; mention invalidation and keying.
- "Log every call to every repository." A decorator per interface, or a dynamic proxy for all of them.
- "Why did my `@Transactional` not start a transaction?" Self-invocation skipped the proxy.

--- revise
### Decorator
? What is a decorator? :: A wrapper with the same interface that adds behaviour before/after forwarding; stackable in any combination.
? Why not subclass for each behaviour? :: Combinations explode and every class mixes concerns.
? Does decorator order matter? Example? :: Yes: retries outside logging logs every attempt; a cache outside authorisation can leak data.
? Classic Java decorator stack? :: I/O streams: DataInputStream(BufferedInputStream(GZIPInputStream(FileInputStream))).
? What makes a retrying decorator safe for payments? :: An idempotency key sent with every attempt.

### Proxy
? What is a proxy? :: A same-interface stand-in that controls access to a real object.
? Four kinds of proxy? :: Virtual (lazy creation), remote (network stub), protection (permission check), caching.
? What do remote proxies hide that you must still handle? :: Latency, partial failure, unknown outcome: need timeouts and idempotency.
? How do Spring annotations like @Transactional work? :: A generated proxy wraps the bean and runs behaviour around each call.
? Self-invocation gotcha? :: this.method() calls skip the proxy, so annotations on that method don't apply.
? Decorator vs proxy in one line? :: Same structure; decorator adds behaviour (client stacks it), proxy controls access (often invisible to client).

--- notes
## Decorator
Same interface; wrap; before/forward/after.
Stack: Metrics(Retrying(Logging(Stripe))). Order changes behaviour.
Java I/O streams are decorators.
Retries need idempotency keys.
## Proxy
Virtual: create on first use (LazyImage). Remote: RPC stub (timeouts, idempotency).
Protection: check permission then forward. Caching: answer from stored results.
## Dynamic proxies / AOP
java.lang.reflect.Proxy + InvocationHandler.
Spring @Transactional/@Cacheable/@Retryable = generated proxies.
Self-invocation bypasses the proxy.
## Decorator vs proxy
Identical shape; intent differs: add behaviour vs control access.
## Smells
Fat wrapper; wrong order (cache outside auth); retrying non-idempotent calls; unsynchronised lazy init; self-invocation.
## Remember
Why not subclass per behaviour: combinations explode and each class mixes concerns.
Order example: retries outside logging log every attempt; a cache outside authorisation can leak data.
Remote proxies still leave latency, partial failure and unknown outcomes: add timeouts and idempotency.

--- doubts
Q: How is a decorator different from inheritance-based extension?
A: Inheritance fixes the combination at compile time (`LoggingRetryingStripeGateway`) and couples each extension to one concrete class. Decorators work with **any** implementation of the interface and combine at run time in any order, each one small and testable alone.

Q: Can decorators change the result?
A: Yes, as long as they keep the interface's contract: a caching decorator returns stored results, a compressing stream changes bytes on the wire but the reader gets the original data. What they must not do is break promises the interface makes (an LSP concern).

Q: Is a cache a decorator or a proxy?
A: Either name is used. If you think of it as "this repository, plus caching", it is a decorator; if it is "a stand-in that answers on the real object's behalf when it can", it is a caching proxy. The design questions are the same: keys, TTLs, invalidation, and placing it after authorisation.

Q: How do I make a lazy proxy thread-safe?
A: Use the same techniques as a lazy singleton: synchronise the creation, use double-checked locking with a `volatile` field, or wrap the creation in a memoising supplier (Guava's `Suppliers.memoize`). If creating twice is harmless and cheap, an unsynchronised version may be acceptable, but say so.

--- exercises
[design] Wrap a `PriceService.quote(productId)` that calls a slow remote pricing system with: a 200 ms timeout, up to 2 retries on timeout, a 30-second cache, and metrics. In what order do you stack them, and why?
A: Outermost metrics (measure what callers experience, including cache hits) → cache (a hit skips everything below) → retry (retries only on a cache miss) → timeout (each attempt individually limited to 200 ms) → remote client. Reasoning: caching above retries avoids retrying when a cached value exists; timeout below retry bounds each attempt; metrics on the outside sees total latency and hit rate. Quotes are reads, so retries are safe. Key the cache by productId and currency; accept up to 30 s staleness, or invalidate on price-change events.

[break] A caching proxy in front of `DocumentStore.read(docId)` is placed outside the authorising proxy. What goes wrong?
A: The cache key is only the docId, so after an authorised user reads a document, any other user's request is served from the cache without the permission check: a data leak. Fix: put authorisation outside the cache (check first, then cache), or include the user (or their permission set) in the cache key; usually check-then-cache is right.

[choose] Decorator, virtual proxy, remote proxy or protection proxy? (a) Gzip-compressing everything written to an OutputStream. (b) A `Report` object that runs a 30-second query only if someone opens it. (c) A gRPC `InventoryClient`. (d) Blocking non-admin users from `AdminService.deleteUser`.
A: (a) Decorator. (b) Virtual proxy. (c) Remote proxy. (d) Protection proxy.

--- pitfalls
- One wrapper class that mixes logging, retries, caching and auth
- Stacking a cache outside an authorisation check
- Retrying non-idempotent operations inside a decorator
- Lazy proxies that can create the real object twice under concurrency
- Forgetting that self-invocation bypasses framework-generated proxies

--- quiz
Q: In `new BufferedInputStream(new FileInputStream(f))`, BufferedInputStream is a…
- Adapter
- *Decorator
- Facade
- Singleton
W: Same InputStream interface, adds buffering.
Q: Which proxy delays creating an expensive object until first use?
- Remote proxy
- Protection proxy
- *Virtual proxy
- Caching proxy
W: Virtual proxies create the real object on demand.
Q: Why might `@Transactional` on `save()` have no effect when called as `this.save()` inside the same bean?
- Transactions are disabled by default
- *The call doesn't go through the framework-generated proxy
- save() must be static
- Java doesn't support annotations
W: Proxies only intercept calls that come through the proxy reference.

--- sources
- book :: Design Patterns: Elements of Reusable Object-Oriented Software (Decorator, Proxy) :: Gamma, Helm, Johnson, Vlissides :: https://www.oreilly.com/library/view/design-patterns-elements/0201633612/
- article :: java.lang.reflect.Proxy :: Oracle Java SE 21 API :: https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/reflect/Proxy.html
- article :: Understanding AOP proxies (self-invocation) :: Spring Framework reference :: https://docs.spring.io/spring-framework/reference/core/aop/proxying.html
- article :: Suppliers.memoize :: Guava (Google) :: https://guava.dev/releases/snapshot-jre/api/docs/com/google/common/base/Suppliers.html

=== composite-bridge-flyweight
blurb: Three structural patterns for specific shapes of problem: composite (treat a tree of parts and wholes uniformly: files and folders, UI widgets, org charts), bridge (split two independent dimensions of variation so they combine instead of multiplying), and flyweight (share the heavy, unchanging part of many small objects to save memory).
signals: Tree structures where leaves and groups need the same operations (size, render, price) | Two dimensions that vary independently (shape × renderer, notification × channel) | Millions of similar objects (characters in an editor, trees in a game map, map tiles)
widgets: composite-tree

--- lesson
:::words
- **Composite**: a pattern where a group of objects can be treated the same way as a single object, so a tree can be processed with one recursive call.
- **Leaf**: a node with no children (a file). **Composite node**: a node that holds children (a folder).
- **Bridge**: a pattern that separates an abstraction from its implementation so each can vary independently, connected by composition.
- **Flyweight**: a pattern that shares the common, unchanging part of many objects instead of storing it in each one.
- **Intrinsic state**: the shared, unchanging part (a character's font and glyph shape). **Extrinsic state**: the part that differs per use and is supplied from outside (the character's position on the page).
- **Interning**: keeping one shared copy of equal immutable values (Java does this for string literals).
:::

## The problem in plain words

**Composite:** a folder contains files and other folders. "How big is this folder?" means adding up its files and, recursively, its sub-folders. If code has to check "is this a file or a folder?" at every step, every operation (size, search, delete, permissions) repeats that branching. Composite gives files and folders **one interface**, so `node.size()` works on either and the recursion is natural.

**Bridge:** shapes (circle, square) drawn by renderers (screen, PDF, SVG): with inheritance that is 2 × 3 = 6 classes, and each new shape or renderer multiplies. Bridge makes the shape **hold** a renderer: 2 + 3 classes.

**Flyweight:** a document with a million characters can't afford a million objects each carrying font data. Share one object per (character, font, size) and store only the position per occurrence.

:::eli5
Composite: a box of boxes. "How much does this box weigh?" = its own contents plus whatever the boxes inside weigh, and each inner box answers the same question the same way. Bridge: a TV remote and the TV are separate; any remote design can work any TV through the same signals. Flyweight: a library owns one copy of each book and lends it out, instead of every reader owning a copy.
:::

## Composite

```java
sealed interface Node permits FileNode, Folder {
  String name();
  long size();
}
record FileNode(String name, long size) implements Node {}

final class Folder implements Node {
  private final String name;
  private final List<Node> children = new ArrayList<>();
  Folder(String name) { this.name = name; }
  public String name() { return name; }
  public long size() { return children.stream().mapToLong(Node::size).sum(); }   // recursion, no type checks
  void add(Node n) { children.add(n); }
  List<Node> children() { return List.copyOf(children); }
}
```

Click any folder below and watch `size()` travel down the tree and the sums come back up:

[[widget:composite-tree]]

Composite appears in LLD interviews as: in-memory file systems (`ls`, `mkdir`, `size`, `find`), UI component trees, organisation charts (total salary of a department), menus with sub-menus, product bundles (a bundle's price is the sum of its items and sub-bundles), and expression trees (`Add(Num(2), Mul(Num(3), Num(4)))`).

Design choices interviewers probe:

- **Where do `add`/`remove` live?** Only on `Folder` (type-safe: you cannot add a child to a file) or on `Node` (uniform, but files must reject them, an LSP smell). Prefer only on the composite.
- **Parent pointers?** Useful for `path()` and moving nodes; they must be kept consistent on every add/remove.
- **Cycles:** moving a folder into its own descendant must be rejected.
- **Performance:** cache sizes per folder and update them up the parent chain on change, if `size()` is called often on big trees.

## Bridge

```java
interface Renderer { void circle(double x, double y, double r); void rect(double x, double y, double w, double h); }
final class ScreenRenderer implements Renderer { ... }
final class PdfRenderer implements Renderer { ... }

abstract class Shape {
  protected final Renderer renderer;                 // the bridge
  Shape(Renderer r) { renderer = r; }
  abstract void draw();
}
final class Circle extends Shape { void draw() { renderer.circle(x, y, r); } ... }
final class Square extends Shape { void draw() { renderer.rect(x, y, s, s); } ... }
```

Shapes vary in **what** is drawn; renderers vary in **how**. A new shape or a new renderer is one class, and any shape works with any renderer. Real examples: JDBC (your code uses `Connection`/`Statement` abstractions; drivers implement them per database), notification types × delivery channels, and the logger front-end × appenders in logging libraries. Bridge is mostly a **design-time decision** to keep two dimensions apart; in code it looks like strategy-by-composition.

## Flyweight

```java
record Glyph(char ch, Font font) {}                       // intrinsic: shared, immutable

final class GlyphFactory {
  private final Map<Glyph, Glyph> pool = new HashMap<>();
  Glyph get(char ch, Font font) { return pool.computeIfAbsent(new Glyph(ch, font), g -> g); }
}

record PlacedGlyph(Glyph glyph, int x, int y) {}          // extrinsic state stored per occurrence
```

A million characters using 80 distinct (character, font) combinations need 80 `Glyph` objects plus a million small position records, instead of a million heavy objects. Requirements: the shared part must be **immutable** (otherwise changing one occurrence changes all), and the factory must be the only way to get one. Java uses the idea itself: string literal interning, `Integer.valueOf` caching -128..127, and `Boolean.TRUE`. In games: one tree model and texture shared by 100,000 trees, each with its own position and scale.

## What breaks

- **Type checks inside tree code** (`if (node instanceof Folder)`) everywhere instead of polymorphic operations.
- **Child management on leaves** throwing `UnsupportedOperationException`.
- **Cycles** created by moving a folder under its own child.
- **Inheritance for two dimensions** (`PdfCircle`, `ScreenCircle`, ...).
- **Mutable flyweights**: one change appears everywhere they are shared.
- **Flyweights without need**: added complexity when objects are few.

## Interview angles

- "Design an in-memory file system." Composite nodes; path resolution by walking the tree; `ls`, `mkdir -p`, `size`; reject cycles on move.
- "A product bundle can contain bundles; compute its price." Composite with discounts applied per level.
- "Our text editor uses 2 GB for a 50 MB file." Flyweight glyphs and a compact representation of runs (or a piece table).

--- revise
### Composite
? What problem does composite solve? :: Treat leaves and groups uniformly so tree operations (size, render, price) are one recursive call without type checks.
? Where should add/remove live? :: Only on the composite (type-safe); putting them on leaves forces throws (LSP smell).
? Three things to guard in a composite tree? :: Consistent parent pointers, no cycles on move, cached aggregates kept up to date.
? Four interview uses of composite? :: File systems, UI trees, org charts, product bundles (also menus, expression trees).

### Bridge and flyweight
? What does bridge separate? :: Two independent dimensions (abstraction vs implementation), joined by composition, so they add instead of multiply.
? Bridge examples? :: Shapes × renderers, JDBC API × drivers, notification types × channels, logger × appenders.
? Flyweight's intrinsic vs extrinsic state? :: Intrinsic: shared, immutable part (glyph + font). Extrinsic: per-use part supplied from outside (position).
? What must flyweights be? :: Immutable, and obtained only through the factory/pool.
? Java's built-in flyweights? :: String interning, Integer.valueOf cache (-128..127), Boolean.TRUE/FALSE.

--- notes
## Composite
One interface for leaf and group; group.size() = sum of children.size().
add/remove only on the composite. Parent pointers consistent; reject cycles; cache aggregates if hot.
Uses: file systems, UI trees, org charts, bundles, menus, expression trees.
## Bridge
Two dimensions → hold one in the other via an interface.
2 shapes × 3 renderers: 6 subclasses vs 5 classes.
JDBC, notification × channel, logger × appender.
## Flyweight
Share intrinsic immutable state; pass extrinsic state per use.
Factory/pool with computeIfAbsent.
1M chars, 80 distinct glyphs → 80 shared objects.
Java: string interning, Integer cache, Boolean constants; games share tree models.
## Smells
instanceof in tree code; leaves with add(); cycles; inheritance for two dimensions; mutable flyweights; flyweights without need.

--- doubts
Q: How is composite different from just using a tree data structure?
A: A tree data structure stores parent/child links. Composite is about the **operations**: leaves and groups share an interface, so callers can ask any node the same questions and the group answers by delegating to its children. You can have a tree without composite (lots of type checks) or composite over a tree (clean recursion).

Q: Bridge looks like strategy. What is the difference?
A: In code, very little: both hold an interface and delegate. Strategy is about swapping one algorithm; bridge is about keeping two whole hierarchies (abstractions and implementations) independent so both can grow. If only one side varies, call it strategy.

Q: Is flyweight still relevant with lots of memory?
A: When the count is huge (millions of map tiles, characters, particles, game entities), yes: the memory and the cache misses add up. For a few thousand objects, no. It is also useful when identity matters less than value and equal values can be shared safely.

Q: How do I compute a folder's size fast if it is asked often?
A: Store each folder's size and update it when a file is added, removed or resized, walking up the parent chain (O(depth) per change). Reads become O(1). With concurrency, those updates need the same lock as the change itself, or the totals can drift.

--- exercises
[design] Design the classes for an in-memory file system supporting `mkdir -p /a/b/c`, `write(path, bytes)`, `ls(path)`, `size(path)` and `mv(src, dst)`. What must `mv` check?
A: sealed interface Node { String name(); Folder parent(); long size(); }; FileNode (bytes); Folder (sorted map name → Node, so ls is sorted). A FileSystem facade resolves paths by splitting on "/" and walking from root; mkdir -p creates missing folders; write creates or replaces a FileNode in the parent folder; ls returns names (or the file itself for a file path); size delegates to the node (folder sums children, optionally cached). mv must check: src exists; dst parent exists; dst name not already taken (or define overwrite rules); dst is not src or inside src (walk dst's parents; if you meet src, reject to prevent a cycle); then detach from the old parent and attach to the new one, updating the parent pointer and any cached sizes up both chains.

[choose] Composite, bridge or flyweight? (a) A notification system with 4 message types (OTP, marketing, alert, receipt) and 3 channels (email, SMS, push). (b) A map app drawing 2 million identical road-marker icons at different positions. (c) A restaurant menu where a combo meal contains items and other combos.
A: (a) Bridge: message types hold a channel interface, 4 + 3 classes instead of 12. (b) Flyweight: one shared icon (image, style) and per-marker positions. (c) Composite: combos and items share price() and description().

[break] `long size(Object o) { if (o instanceof File f) return f.size(); if (o instanceof Folder d) { long s = 0; for (Object c : d.children) s += size(c); return s; } throw new IllegalArgumentException(); }` and similar functions exist for `search`, `delete` and `permissions`. What is the problem and the fix?
A: Every tree operation repeats the type switch, so adding a new node type (a symbolic link) means editing all four functions, and Object as the type gives no compile-time safety. Fix: a Node interface (sealed for File, Folder, Link) with size(), search(), delete() implemented per node type (composite), or, if operations are added more often than node types, a sealed interface with exhaustive switch pattern matching in each operation.

--- pitfalls
- Type checks on every tree operation instead of a shared node interface
- Child-management methods on leaf nodes
- Allowing a folder to be moved into its own descendant
- Inheritance for two independent dimensions of variation
- Mutable shared flyweight objects

--- quiz
Q: A folder's `size()` returns the sum of its children's `size()`. Which pattern?
- Bridge
- *Composite
- Flyweight
- Adapter
W: Leaves and groups share one operation; groups delegate to children.
Q: 3 shapes × 4 renderers with bridge need how many classes (ignoring interfaces)?
- 12
- *7
- 4
- 3
W: Each dimension grows independently: 3 + 4.
Q: What must be true of a flyweight's shared state?
- It must be mutable
- *It must be immutable, so sharing is safe
- It must be stored per occurrence
- It must be a singleton
W: Shared mutable state would change every use at once.

--- sources
- book :: Design Patterns: Elements of Reusable Object-Oriented Software (Composite, Bridge, Flyweight) :: Gamma, Helm, Johnson, Vlissides :: https://www.oreilly.com/library/view/design-patterns-elements/0201633612/
- article :: Composite, Bridge and Flyweight :: Refactoring Guru :: https://refactoring.guru/design-patterns/structural-patterns
- article :: Integer.valueOf caching :: Oracle Java SE 21 API :: https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Integer.html#valueOf(int)
