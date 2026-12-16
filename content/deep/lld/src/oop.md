=== encapsulation
blurb: What a class really is (data plus the only operations allowed on it), why fields are private, and how encapsulation keeps a rule like "a balance never goes negative" true by checking it in exactly one place.
signals: "What is wrong with this class?" (public fields, setters everywhere) | A rule that must always hold: balances, seat counts, stock levels | Code review questions about getters and setters
widgets: invariant-guard

--- lesson
:::words
- **Field**: a piece of data stored in each object (an account's `balance`).
- **Method**: an operation defined on a class (`deposit(amount)`).
- **Constructor**: the special method that creates an object and gives its fields their first values.
- **Access modifier**: a keyword that says who may use a field or method: `public` (anyone), `private` (only this class), `protected` (this class and subclasses), or none (package-private in Java: classes in the same package).
- **Encapsulation**: keeping an object's data private and exposing only operations that keep it valid.
- **Invariant**: a rule about an object's data that must be true after every public operation ("balance ≥ 0", "seats sold ≤ capacity").
- **Getter / setter**: a method that just returns a field (`getBalance()`) or just overwrites it (`setBalance(x)`).
- **Immutable object**: one whose fields never change after construction.
:::

## The problem in plain words

Imagine an account object whose `balance` field anyone can write. Every piece of code that touches it must remember the rule "never below zero". One forgetful line anywhere in a million-line program breaks it, and you cannot find that line by reading the account class. **Encapsulation moves the rule into the class**: the field is private, the only ways to change it are methods that check the rule, so the rule is true everywhere because it is checked in one place.

:::eli5
A vending machine does not let you reach in and take a drink. You press a button, it checks that you paid, then it hands the drink over. The glass front is encapsulation: the machine's insides are hidden, and the buttons are the only allowed operations, each one checking the rules.
:::

## Class, object, and the four things a class does

A **class** is a blueprint; an **object** is one thing built from it. A good class does four jobs:

1. **Holds state** in private fields.
2. **Establishes its invariants** in the constructor (an account cannot be created with a negative balance).
3. **Offers operations** that are meaningful in the domain (`deposit`, `withdraw`, `transferTo`), not raw field access.
4. **Keeps its invariants** after every operation, by checking before changing.

```java
public final class Account {
  private final String id;
  private long balanceCents;                       // private: only this class can change it

  public Account(String id, long openingCents) {
    if (openingCents < 0) throw new IllegalArgumentException("negative opening balance");
    this.id = id; this.balanceCents = openingCents;
  }

  public void deposit(long cents) {
    if (cents <= 0) throw new IllegalArgumentException("deposit must be positive");
    balanceCents += cents;
  }

  public void withdraw(long cents) {
    if (cents <= 0) throw new IllegalArgumentException("withdrawal must be positive");
    if (cents > balanceCents) throw new InsufficientFundsException(id, cents, balanceCents);
    balanceCents -= cents;
  }

  public long balanceCents() { return balanceCents; }   // reading is fine; there is no setter
}
```

There is no `setBalance`. Code that needs to change the balance must say **why** (deposit, withdraw), and each reason has its rule. Try breaking the invariant in both versions:

[[widget:invariant-guard]]

## Getters and setters are not encapsulation

A private field with a public getter **and** setter is a public field with extra typing: any code can still put the object into an invalid state. Ask of every setter: *what rule does this protect?* If none, the object probably has a missing operation. Instead of `order.setStatus(SHIPPED)`, write `order.ship()`, which checks it was paid. Instead of `cart.getItems().add(item)`, write `cart.add(item)`, which checks stock and limits.

**Leaking internals** is the subtler version: returning the internal list lets callers modify it behind your back.

```java
public List<Item> items() { return items; }                 // caller can items().clear()
public List<Item> items() { return List.copyOf(items); }    // safe: an unmodifiable copy
```

The same applies on the way in: copy mutable arguments you store (`this.members = List.copyOf(members)`), or a caller can change your state later through their own reference.

## "Tell, don't ask"

Code that **asks** an object for its data and then decides for it spreads the object's rules across the program:

```java
if (account.balanceCents() >= price) { account.setBalance(account.balanceCents() - price); }   // asks
account.withdraw(price);                                                                       // tells
```

Telling keeps the decision (and its rule) inside the object that owns the data. It is the everyday form of encapsulation.

## Immutability: the strongest encapsulation

An object that never changes cannot be put into an invalid state after construction, can be shared freely between threads, and can be used safely as a map key. Make value-like things immutable: money, dates, coordinates, tickets, configuration. In Java: `final` class, `private final` fields, no setters, defensive copies of mutable inputs, or simply a `record`:

```java
public record Money(long cents, Currency currency) {
  public Money {                                   // compact constructor: validate once
    if (cents < 0) throw new IllegalArgumentException("negative money");
  }
  public Money plus(Money o) {                     // returns a new object, changes nothing
    if (!currency.equals(o.currency)) throw new IllegalArgumentException("currency mismatch");
    return new Money(cents + o.cents, currency);
  }
}
```

## Access levels as a design tool

Default to the **narrowest** access that works: `private` fields, `private` helpers, `public` only for the operations that form the class's API. Package-private (no modifier in Java) is useful for collaborators inside one package that the outside world should not see. Every public member is a promise you must keep; fewer promises means more freedom to change later.

## What breaks

- **Public mutable fields:** the rule must be enforced by every caller.
- **Setters for everything:** the object cannot defend any invariant.
- **Returning internal collections:** callers modify your state without going through your checks.
- **Invariants checked in services, not in the entity:** a second service forgets the check.
- **Half-constructed objects:** a constructor that leaves required fields null, to be "set later".

## Interview angles

- "What's wrong with this class?" (all public fields or all setters): name the invariant that cannot be protected, and replace setters with domain operations.
- "Should `Ticket` be mutable?" Usually not: an immutable record of entry; payment produces a new state or a separate `Payment`.
- "Where do you check that seats sold never exceed capacity?" In the `Show` (or `Screen`) object's `book()` method, the only way to sell a seat.

--- revise
### Core ideas
? What is encapsulation? :: Keeping data private and exposing only operations that keep the object valid.
? What is an invariant? :: A rule about an object's data that holds after every public operation (balance ≥ 0).
? Where must an invariant be checked? :: In one place: the class that owns the data, in its constructor and every mutating method.
? Why are getter+setter pairs not encapsulation? :: Any caller can still set an invalid value; the object protects nothing.
? Replace order.setStatus(SHIPPED) with…? :: order.ship(), which checks the order was paid.

### Techniques
? How to return an internal list safely? :: Return an unmodifiable copy (List.copyOf) or a read-only view.
? Why copy mutable constructor arguments? :: Otherwise the caller can change your state later through their reference.
? "Tell, don't ask" means…? :: Ask the object to do the operation (withdraw) instead of reading its data and deciding outside.
? Three benefits of immutable objects? :: Cannot become invalid after construction, safe to share across threads, safe as map keys.
? Default access level for fields and helpers? :: private; make public only the operations that form the API.

--- notes
## What a class does
Holds private state; establishes invariants in the constructor; offers domain operations; keeps invariants after each.
## Encapsulation
Rule checked in one place → true everywhere.
No setBalance: changes need a reason (deposit, withdraw) with its own rule.
Getter + setter = public field with extra steps.
Missing setter → missing domain operation (ship(), add(item)).
## Leaks
Return List.copyOf(items), not the field.
Copy mutable inputs you store.
## Tell, don't ask
account.withdraw(price), not if (balance ≥ price) setBalance(…).
## Immutability
final class, private final fields, no setters, defensive copies; or a record.
Validate in the compact constructor; operations return new objects.
Safe to share across threads; safe as map keys.
## Access
Narrowest access that works. Every public member is a promise.

--- doubts
Q: Are getters always bad?
A: No. Reading state is often needed (showing a balance, building a report). The problem is setters with no rules, and getters that return mutable internals. A useful test: if you only ever read a value to make a decision that the object itself could make, add a method that makes the decision instead.

Q: Isn't immutability wasteful, creating new objects all the time?
A: For small value objects (money, dates, coordinates) the cost is negligible and the safety is large: no defensive copying, no locks, no aliasing bugs. For large collections that change often, use mutable objects inside one owner, and expose immutable snapshots. Java's own `String`, `LocalDate` and `BigDecimal` are immutable for these reasons.

Q: What is the difference between `final` on a field and an immutable object?
A: `final` means the field always points to the same object; it does not stop that object from changing. A `private final List<Item> items` can still have items added. An immutable object needs final fields **and** contents that cannot change (immutable types or defensive copies).

Q: Do records break encapsulation because their fields are readable?
A: Records expose their components for reading, which suits plain data (a ticket, an event, an amount). They can still validate in the compact constructor, and they cannot be modified. Use a regular class when an object has state that changes under rules (an account, a cart, an elevator).

Q: How does encapsulation help with concurrency?
A: If the only way to change state is through a few methods of one class, you know exactly where to put the synchronisation, and you can reason about it in one file. If any code can write the field, no lock in the class can protect it.

--- exercises
[break] Review this class and list the problems: `public class Cart { public List<Item> items = new ArrayList<>(); public double total; public void setTotal(double t) { total = t; } }`.
A: Public mutable list: anyone can add items without stock or limit checks, and total will not update. Public total plus a setter: total can disagree with items or be set negative. double for money: rounding errors; use long cents or BigDecimal with a Money type. No operations: missing add(item, qty), remove(item), total() computed from items. Fix: private final list; add/remove methods that validate and keep total consistent (or compute total on demand); return an unmodifiable view; Money value type.

[design] Design an immutable `DateRange` value object for hotel bookings with `overlaps(other)` and `nights()`. What does the constructor validate?
A: record DateRange(LocalDate checkIn, LocalDate checkOut) with a compact constructor requiring non-null dates and checkIn.isBefore(checkOut) (at least one night). nights() = ChronoUnit.DAYS.between(checkIn, checkOut). overlaps(o) = checkIn.isBefore(o.checkOut) && o.checkIn.isBefore(checkOut) (half-open ranges: checking out on the day another checks in does not overlap). Because it is immutable, it is safe as a map key and can be shared between threads.

[choose] For each, should the class offer a setter, a domain operation, or nothing? (a) A `Seat` being booked. (b) A `User` changing their display name. (c) An `Order`'s total price.
A: (a) A domain operation: seat.hold(bookingId) / seat.book() with state checks (not setBooked(true)). (b) A setter-like operation is acceptable but should still validate: rename(newName) checking length and characters. (c) Nothing: the total is derived from the order lines (computed, or recomputed inside add/remove), never set from outside.

--- pitfalls
- Public fields, or private fields with unconditional setters
- Returning internal mutable collections from getters
- Checking an object's rules in the callers instead of inside the object
- Using double for money
- Constructors that leave required fields unset "to be filled in later"

--- quiz
Q: Why does replacing `setStatus()` with `ship()` improve a class?
- It is shorter
- *The object can check the transition is legal (the order was paid) in one place
- Setters are slower
- It makes the field public
W: Domain operations carry rules; raw setters carry none.
Q: A `private final List<Item> items` field means…
- The list can never change
- *The field always refers to the same list, but the list's contents can still change
- The class is immutable
- Items are copied on every read
W: final fixes the reference, not the contents.
Q: Which is the safest way to expose an internal list?
- return items;
- *return List.copyOf(items);
- make the field public
- return null
W: An unmodifiable copy cannot be used to change your state.

--- sources
- book :: Effective Java (3rd ed.), items 15–17 (minimise accessibility; accessor methods; minimise mutability) :: Joshua Bloch :: https://www.oreilly.com/library/view/effective-java-3rd/9780134686097/
- article :: Tell, Don't Ask :: Martin Fowler :: https://martinfowler.com/bliki/TellDontAsk.html
- article :: Record classes (Java language guide) :: Oracle :: https://docs.oracle.com/en/java/javase/21/language/records.html

=== inheritance-composition
blurb: What inheritance really ties together, why "composition over inheritance" is the default advice, the combinatorial explosion that inheritance causes when behaviours combine, and the narrow cases where inheritance is the right tool.
signals: A hierarchy growing in two directions (ElectricSportsCar) | "Should X extend Y?" | Reusing code by subclassing a framework class | Template-style base classes with hooks
widgets: combo-explosion

--- lesson
:::words
- **Inheritance**: one class (the subclass or child) is defined as an extension of another (the superclass or parent), getting its fields and methods: `class Truck extends Vehicle`.
- **Override**: a subclass replaces a parent's method with its own version.
- **Composition**: building an object out of other objects it holds as fields and delegates to: a `Car` *has* an `Engine`.
- **Delegation**: forwarding a call to a held object: `car.start()` calls `engine.start()`.
- **"Is-a" vs "has-a"**: inheritance should model "is a kind of"; composition models "has" or "uses".
- **Fragile base class**: a parent class whose changes silently break its subclasses.
- **Final class**: a class that cannot be extended (`final class Money`).
:::

## The problem in plain words

Inheritance looks like the natural way to reuse code: "a truck is a vehicle, so `Truck extends Vehicle` and gets all the vehicle code for free". It works for one dimension of variation. As soon as behaviours **combine** (a vehicle can be electric or not, and also autonomous or not, and also rented or owned), inheritance needs a class for every combination, and every class is welded to its parent's implementation. Composition builds the same variety from small parts you plug together, so each new behaviour is one new part.

:::eli5
Inheritance is like buying a phone with the camera, battery and screen glued in: want a better camera, buy a new phone. Composition is like a camera with interchangeable lenses: swap the lens, keep the body. Gluing is fine when nothing will ever change; lenses win when things will.
:::

## The explosion

Suppose coffee orders can have any of milk, sugar, caramel and whipped cream. With inheritance, every combination is a class: `CoffeeWithMilk`, `CoffeeWithMilkAndSugar`, ... With *n* optional features that is 2ⁿ classes; four features already make 16, five make 32. With composition, a coffee holds a list of add-ons, and each add-on is one class: *n* classes in total. Toggle features and watch the counts:

[[widget:combo-explosion]]

## What inheritance couples together

`class B extends A` ties B to:

- **A's public interface** (fine: that is what "is a" means);
- **A's implementation**: B's methods often depend on how A's methods call each other internally. If A changes that, B breaks without any change to B. This is the **fragile base class** problem.
- **A's lifetime and identity**: you cannot swap B's "A-part" at runtime for a different one.

A classic Java example: a subclass of `HashSet` that counts added elements by overriding both `add` and `addAll` double-counts, because `HashSet.addAll` happens to call `add` internally. The subclass is correct or broken depending on a detail of the parent's implementation that was never part of its contract.

## Composition: hold it and delegate

```java
interface Engine { void start(); int rangeKm(); }
final class PetrolEngine implements Engine { /* ... */ }
final class ElectricMotor implements Engine { /* ... */ }

final class Car {
  private final Engine engine;                 // has-a: chosen at construction, swappable in tests
  private final List<Feature> features;
  Car(Engine engine, List<Feature> features) { this.engine = engine; this.features = List.copyOf(features); }
  void start() { engine.start(); }             // delegation
  int rangeKm() { return engine.rangeKm(); }
}
```

New engine type: one new class, no change to `Car`. Each part is testable alone. The car can even change engine at runtime if the domain needs it.

The counting-set problem with composition: wrap a `Set` (a "forwarding" class) and count in your own `add` and `addAll`; whatever the inner set does internally no longer matters.

## When inheritance is right

- **A genuine "is a" with substitutability**: every subclass can be used wherever the parent is expected without surprises (the next pages make this precise with the Liskov principle). `IOException extends Exception` is a good one.
- **A framework designed for extension**: abstract classes with clearly documented **hooks** (methods meant to be overridden), such as `AbstractList` or a template method (patterns chapter). The designer has promised which internals you may rely on.
- **Sealed hierarchies of data variants**: a closed set of cases (`sealed interface Shape permits Circle, Square`), often handled with pattern matching.

And the rule of thumb from *Effective Java*: **design and document for inheritance, or else prohibit it** (make classes `final` by default).

## Interfaces give you polymorphism without the coupling

Most of what people want from inheritance is "treat different things the same way". An interface gives exactly that (`List<PricingStrategy>`, call `fee()` on each) with no implementation inherited at all. Combine interfaces (what a thing can do) with composition (what it is built from), and reach for class inheritance last.

## What breaks

- **Inheriting to reuse a helper method** ("`Order extends DatabaseConnection` because it needs to save"): a has-a/uses-a relationship disguised as is-a.
- **Deep hierarchies** (`Vehicle → Car → SportsCar → ElectricSportsCar → ...`): every level depends on all above it; changes ripple.
- **Overriding to disable** (`throw new UnsupportedOperationException()`): the child is not really a kind of the parent.
- **Protected fields**: subclasses reach into the parent's state and the parent can no longer protect its invariants.

## Interview angles

- "Why not `ElectricCar extends Car`?" Because electric-ness combines with other variations; make the engine (or power source) a component.
- "Composition has more classes and more wiring, isn't it worse?" It has more small classes and fewer combinations; the wiring is in one place (the constructor or a factory).
- "When would you use an abstract class over an interface?" When implementations genuinely share state or a fixed algorithm skeleton with documented hooks.

--- revise
### The trade
? What does `B extends A` couple B to? :: A's interface (fine), A's implementation details (fragile), and A's fixed identity (cannot swap at runtime).
? Fragile base class problem? :: A change to a parent's internals silently breaks subclasses that relied on how it calls its own methods.
? Classic Java fragile-base example? :: A counting HashSet subclass double-counts because HashSet.addAll calls add internally.
? How many classes for n optional features with inheritance vs composition? :: Inheritance: 2ⁿ combinations. Composition: n parts.
? What is delegation? :: Forwarding a call to a held object: car.start() → engine.start().

### When to use which
? Three good uses of inheritance? :: True is-a with substitutability; frameworks designed for extension with documented hooks; sealed data variants.
? Effective Java's rule? :: Design and document for inheritance, or else prohibit it (final by default).
? Four inheritance smells? :: Inheriting to reuse a helper; deep hierarchies; overriding to throw UnsupportedOperation; protected mutable fields.
? What gives polymorphism without inheriting implementation? :: Interfaces.

--- notes
## Inheritance couples
Interface (fine) + implementation (fragile base class) + fixed identity (no runtime swap).
HashSet counting subclass: addAll calls add → double count.
## Explosion
n optional features → 2ⁿ subclasses with inheritance; n classes with composition.
## Composition
Hold parts as interface-typed fields; delegate; inject at construction.
New behaviour = one new part class; parts testable alone; swappable at runtime.
Forwarding wrapper fixes the counting-set problem.
## When inheritance is right
True is-a + substitutable (IOException extends Exception).
Framework designed for extension with documented hooks (AbstractList, template method).
Sealed hierarchies of data variants + pattern matching.
"Design and document for inheritance, or else prohibit it": final by default.
## Smells
Inherit to reuse a helper; 4+ levels; override to throw; protected fields.
## Defaults
Interfaces for what it can do; composition for what it's built from; class inheritance last.

--- doubts
Q: Isn't composition just more boilerplate, writing delegating methods by hand?
A: Sometimes a little, but usually you delegate only the few methods your class's API needs, which is a feature: your class exposes what it means to expose, not everything the parent happened to have. Java's `record`s, IDE generation and Kotlin's `by` delegation keep it short. The saving shows up later, when a change stays inside one small class.

Q: If I use an interface plus a default method, is that inheritance?
A: It is a mild form: implementers inherit the default behaviour. Default methods are useful for adding methods to an interface without breaking implementers and for small conveniences built from the other methods. They carry no state, so the fragile-base problem is much smaller than with class inheritance.

Q: How do I share code between two implementations without a base class?
A: Put the shared code in a helper object both hold (composition), or in a static utility if it has no state, or in a default method if it only uses the interface's own methods. A base class is fine when the implementations genuinely share state and a fixed skeleton, which is the template method pattern.

Q: What is a sealed class and why does it make inheritance safer?
A: A sealed class or interface lists exactly which classes may extend it (`sealed interface Payment permits Card, Upi, Wallet`). The set of variants is closed and known to the compiler, so a `switch` over them can be checked for completeness, and nobody outside can add a surprising subclass. It is inheritance for modelling a fixed set of cases, not for reuse.

--- exercises
[design] A notification system must send via email, SMS and push, and each channel may be "urgent" (retry 5 times, bypass quiet hours) or "normal". Sketch the inheritance version and the composition version, and count classes if a fourth channel and a "digest" mode are added.
A: Inheritance: UrgentEmail, NormalEmail, UrgentSms, NormalSms, UrgentPush, NormalPush (6); with a 4th channel and a 3rd mode: 4 × 3 = 12 classes. Composition: interface Channel (Email, Sms, Push, + Chat = 4) and interface DeliveryPolicy (Urgent, Normal, + Digest = 3); a Notifier holds a Channel and a DeliveryPolicy: 7 classes, and any pairing is a constructor call. Adding a channel never touches the policies.

[break] `class Stack extends ArrayList<Integer> { void push(int x) { add(x); } int pop() { return remove(size() - 1); } }`. What is wrong?
A: A stack is not a kind of list: callers can call add(0, x), get(i), remove(i) or sort() on the "stack" and break its last-in-first-out rule; the whole ArrayList API leaks into the Stack's API and can never be removed. (Java's own java.util.Stack extends Vector and has exactly this flaw.) Fix: a final class Stack that holds a private ArrayDeque or ArrayList and exposes only push, pop, peek, isEmpty.

[choose] Inheritance, interface, or composition? (a) `IllegalSeatStateException` and `Exception`. (b) Logging to a file, the console or a remote server. (c) A `Car` and its `GpsUnit`. (d) Card, UPI and wallet payments handled by one `switch`.
A: (a) Inheritance: a genuine is-a used by catch clauses. (b) An Appender interface with three implementations, held by the Logger (composition). (c) Composition: a car has a GPS unit. (d) A sealed interface Payment permits Card, Upi, Wallet (records), so the switch is checked for completeness.

--- pitfalls
- Extending a class to reuse one of its helper methods
- Building a class per combination of features
- Overriding methods to throw UnsupportedOperationException
- Protected mutable fields that subclasses write directly
- Leaving classes open for extension by default without documenting hooks

--- quiz
Q: With 5 independent optional features, how many classes does a pure-inheritance design need to cover every combination?
- 5
- 10
- *32
- 25
W: Every subset is a class: 2⁵ = 32.
Q: What is the fragile base class problem?
- Base classes are slow
- *Subclasses break when the parent's internal implementation changes, even though its interface did not
- Base classes cannot have constructors
- Subclasses cannot be final
W: Subclasses often depend on how the parent's methods call each other.
Q: `class Stack extends ArrayList` is a problem mainly because…
- It is slower
- *The whole List API (insert anywhere, get(i)) leaks into Stack and breaks its LIFO rule
- ArrayList is final
- Stacks cannot hold integers
W: Inheriting exposes every parent method as part of your API.

--- sources
- book :: Effective Java (3rd ed.), items 18–19 (favour composition over inheritance; design and document for inheritance or else prohibit it) :: Joshua Bloch :: https://www.oreilly.com/library/view/effective-java-3rd/9780134686097/
- book :: Design Patterns: Elements of Reusable Object-Oriented Software, ch. 1 "Favor object composition over class inheritance" :: Gamma, Helm, Johnson, Vlissides :: https://www.oreilly.com/library/view/design-patterns-elements/0201633612/
- article :: Sealed classes (JEP 409) :: OpenJDK :: https://openjdk.org/jeps/409

=== polymorphism
blurb: What polymorphism is (one call, many behaviours), how dynamic dispatch picks the method at run time, interfaces versus abstract classes, overloading versus overriding, and generics for code that works over many types safely.
signals: A chain of `if (type == ...)` or `switch` on a type field | "How would you add a new kind of X?" | Collections of mixed objects processed the same way | Designing a reusable container or cache API
widgets: dispatch-lab

--- lesson
:::words
- **Polymorphism** ("many forms"): code that calls one method name on objects of different classes and gets each class's own behaviour.
- **Dynamic dispatch**: choosing which method body runs at **run time**, based on the object's actual class, not the variable's declared type.
- **Overriding**: a subclass or implementation provides its own body for a method declared above it. Decided at run time.
- **Overloading**: several methods with the same name but different parameter types in one class. Decided at **compile time**.
- **Interface**: a type that declares methods without (usually) implementing them.
- **Abstract class**: a class that cannot be instantiated, may hold state and implemented methods, and may leave some methods abstract for subclasses.
- **Generics**: classes and methods with a type parameter, such as `List<T>` or `Cache<K, V>`, so one implementation works for many types with compile-time checking.
:::

## The problem in plain words

A program that prices tickets for cars, bikes and trucks can ask "which kind is this?" everywhere it does something different: in pricing, in spot assignment, in display. Every new vehicle kind then means finding and editing every one of those places. Polymorphism flips it: each kind is an object that **knows how to do its own thing**, and the rest of the code just calls the method. A new kind is a new class; nothing else is edited.

:::eli5
A TV remote's power button works on any TV brand. The button does not ask "is this a Sony? then do this". It sends "power", and each TV knows what to do. That is polymorphism: one message, many correct responses.
:::

## Replace the type switch

```java
// asks "what are you?" in every place that varies
long fee(Vehicle v, long hours) {
  switch (v.type) {
    case BIKE:  return 10 * hours;
    case CAR:   return 20 * hours;
    case TRUCK: return 50 * hours + 100;
  }
  throw new IllegalArgumentException();
}

// tells each kind to do its own thing
interface Rate { long fee(long hours); }
record BikeRate()  implements Rate { public long fee(long h) { return 10 * h; } }
record CarRate()   implements Rate { public long fee(long h) { return 20 * h; } }
record TruckRate() implements Rate { public long fee(long h) { return 50 * h + 100; } }
```

The caller writes `rate.fee(hours)` and never changes again. Step through how the call reaches the right body, and see what "adding a kind" costs in each style:

[[widget:dispatch-lab]]

## How dispatch works

For each object, the run time knows its real class. When you call `rate.fee(3)` through a variable of type `Rate`, it looks up `fee` in the object's class (in Java, through a per-class method table, often called a vtable) and runs that body. The **declared type** of the variable decides which methods you are *allowed* to call; the **actual object** decides which body *runs*.

Overloading is different and often confused with it: `print(Object o)` and `print(String s)` are chosen by the compiler from the declared argument types. `Object x = "hi"; print(x);` calls `print(Object)`, even though x is a String at run time.

## Interfaces vs abstract classes

| | Interface | Abstract class |
|---|---|---|
| State (fields) | No instance fields (constants only) | Yes |
| Implemented methods | Default and static methods only | Any |
| A class can have | Many | One parent |
| Best for | A role or capability ("can be priced", "can notify") | A family that shares state and a fixed skeleton |

Default to interfaces: a class can implement many, they carry no state, and they keep coupling low. Use an abstract class when implementations truly share fields and an algorithm skeleton (the template method pattern).

## When a switch is still fine

A `switch` over a **closed** set of cases that rarely changes, handled in **one** place, is fine, and modern Java makes it safe: a `sealed` interface plus pattern matching lets the compiler check that every case is handled.

```java
sealed interface Shape permits Circle, Square {}
record Circle(double r) implements Shape {}
record Square(double side) implements Shape {}

double area(Shape s) {
  return switch (s) {                        // compiler error if a case is missing
    case Circle c -> Math.PI * c.r() * c.r();
    case Square q -> q.side() * q.side();
  };
}
```

The trade-off is classic: polymorphism makes **new types** cheap (one class) and new operations expensive (edit every class); switches over sealed types make **new operations** cheap (one function) and new types expensive (edit every switch). Choose by which will change more often. (The visitor pattern, later, is a third option.)

## Generics: one implementation, many types

```java
interface Cache<K, V> {
  Optional<V> get(K key);
  void put(K key, V value);
}
final class LruCache<K, V> implements Cache<K, V> { /* ... */ }

Cache<String, User> users = new LruCache<>(10_000);
```

Generics give type safety without copying code: `users.put(42, "x")` does not compile. Two details interviewers sometimes probe:

- **Bounded types:** `<T extends Comparable<T>> T max(List<T> xs)` accepts only comparable types.
- **Wildcards (PECS):** a method that only *reads* Ts from a collection takes `List<? extends T>`; one that only *writes* Ts takes `List<? super T>` ("producer extends, consumer super").

## What breaks

- **Type switches in many places**: every new kind means a hunt for all of them.
- **`instanceof` chains** to decide behaviour: the same smell in another form.
- **Confusing overloading with overriding**: expecting run-time choice from overloaded methods.
- **Raw types** (`List` instead of `List<String>`): lose all generic checking.

## Interview angles

- "How do you add EV charging pricing?" A new `Rate` (or `PricingStrategy`) class, registered where rates are chosen; no existing code edited.
- "Interface or abstract class for `Vehicle`?" Interface (or a sealed interface of records) unless vehicles share real state and a skeleton.
- "Make your cache generic." `Cache<K, V>`; mention that keys need correct `equals` and `hashCode`.

--- revise
### Dispatch
? What is polymorphism? :: One method call on objects of different classes, each running its own behaviour.
? What decides which method body runs? :: The object's actual class at run time (dynamic dispatch); the declared type only decides what you may call.
? Overloading vs overriding? :: Overloading: same name, different parameters, chosen at compile time. Overriding: subclass replaces a body, chosen at run time.
? `Object x = "hi"; print(x)` with print(Object) and print(String)? :: Calls print(Object): overloads are chosen from the declared type.

### Design choices
? Interface vs abstract class, when? :: Interface for a role/capability (default). Abstract class when implementations share state and a fixed skeleton.
? When is a switch on type acceptable? :: A closed (sealed) set handled in one place; pattern matching checks completeness.
? The expression-problem trade-off? :: Polymorphism: new types cheap, new operations costly. Switch over sealed types: new operations cheap, new types costly.
? What does PECS stand for? :: Producer extends, consumer super: read from List<? extends T>, write to List<? super T>.
? What do generics buy you? :: One implementation for many types with compile-time type checks.

--- notes
## Polymorphism
One call, many behaviours; replaces type switches scattered around the code.
New kind = new class; callers unchanged.
## Dispatch
Run time: actual class's method (vtable lookup in Java). Declared type: what you may call.
Overloads chosen at compile time from declared argument types.
## Interface vs abstract class
Interface: no state, many per class, roles/capabilities. Default choice.
Abstract class: shared fields + skeleton (template method), single parent.
## Switches
OK for closed sealed sets in one place; switch pattern matching checks completeness.
Polymorphism: cheap new types. Sealed switch: cheap new operations. Visitor: third option.
## Generics
Cache<K, V>; bounded <T extends Comparable<T>>; PECS: ? extends to read, ? super to write.
No raw types.
## Smells
Repeated type switches; instanceof chains; overloading mistaken for overriding.

--- doubts
Q: Is a `switch` on an enum always a smell?
A: No. If the enum is closed, the switch is in one place, and adding a value is rare, a switch is the simplest code. It becomes a smell when the same switch is copied into several places and each new value means editing all of them. A middle ground: give the enum itself an abstract method that each constant implements (`enum VehicleType { CAR { long fee(long h) {...} }, ... }`).

Q: Does dynamic dispatch make code slow?
A: Hardly ever in a way that matters. Modern JVMs inline calls whose target is effectively known, and an indirect call costs nanoseconds. Design for clarity; optimise only measured hot spots.

Q: Why can't Java generics do `new T()` or `T[]`?
A: Java implements generics by *erasure*: type parameters exist at compile time and are removed in the compiled code, so at run time a `List<String>` is just a `List`. The code does not know what T is, so it cannot construct one. Pass a factory (`Supplier<T>`) or a `Class<T>` when you need to create instances.

Q: What is double dispatch?
A: Choosing behaviour based on the run-time types of **two** objects, for example how a `Shape` collides with another `Shape`. Single dispatch (a normal method call) only looks at one object. The visitor pattern implements double dispatch with two polymorphic calls; pattern matching over a pair of sealed types is the modern alternative.

--- exercises
[break] A payroll system has `if (e.type.equals("FULL_TIME")) ... else if (e.type.equals("CONTRACTOR")) ... else if (e.type.equals("INTERN")) ...` in `pay()`, `taxForms()` and `leaveDays()`. What is the problem and two ways to fix it?
A: The same type check is repeated in three places with string comparisons; adding a "PART_TIME" type means editing all three and is easy to miss one. Fix 1 (polymorphism): interface EmploymentType with pay(), taxForms(), leaveDays(), one class per type; Employee holds its EmploymentType. Fix 2 (closed set): a sealed interface of records with switch pattern matching in each function, so the compiler flags any switch that misses the new type. Choose 1 if types change more than operations, 2 if operations change more.

[choose] Interface or abstract class? (a) `Notifier` with email, SMS and push implementations. (b) A `BoardGame` base where every game shares the turn loop, a board and players, and each game defines `isValidMove` and `isWin`. (c) `Comparable<T>`.
A: (a) Interface: a capability with unrelated implementations and no shared state. (b) Abstract class (template method): shared state (board, players) and a fixed skeleton (the turn loop) with hooks. (c) Interface: a capability many unrelated classes add.

[design] Write the generic signature for a method that copies all elements from one collection into another, accepting `List<Integer>` → `List<Number>`.
A: static <T> void copy(Collection<? extends T> src, Collection<? super T> dst) { for (T t : src) dst.add(t); }. src produces Ts (extends), dst consumes Ts (super), so copy(integers, numbers) compiles with T = Integer (or Number).

--- pitfalls
- The same switch on a type copied into several methods
- instanceof chains deciding behaviour
- Expecting overloaded methods to be chosen by the run-time type
- Abstract base classes for unrelated implementations that share no state
- Raw generic types that turn off type checking

--- quiz
Q: `Rate r = new TruckRate(); r.fee(3);` runs which body?
- Rate's default
- *TruckRate.fee
- Whichever was compiled first
- It does not compile
W: Dynamic dispatch uses the object's actual class.
Q: Which is decided at compile time?
- Overriding
- *Overloading
- Dynamic dispatch
- Virtual calls
W: Overloads are resolved from declared argument types.
Q: You expect many new operations over a fixed set of shape types. Which design makes that cheapest?
- An abstract method per operation on every shape class
- *A sealed interface with switch pattern matching per operation
- Deep inheritance
- Reflection
W: A new operation is one new function; the compiler checks every case.

--- sources
- article :: Pattern matching for switch (JEP 441) :: OpenJDK :: https://openjdk.org/jeps/441
- article :: Generics tutorial: wildcards :: Oracle Java Tutorials :: https://docs.oracle.com/javase/tutorial/java/generics/wildcards.html
- book :: Effective Java (3rd ed.), items 20 (prefer interfaces to abstract classes) and 31 (bounded wildcards) :: Joshua Bloch :: https://www.oreilly.com/library/view/effective-java-3rd/9780134686097/
- article :: Replace Conditional with Polymorphism :: Refactoring Guru :: https://refactoring.guru/replace-conditional-with-polymorphism

=== srp-ocp
blurb: The first two SOLID principles in practice: single responsibility (a class should have one reason to change, i.e. answer to one group of people) and open/closed (add behaviour by adding code, not by editing working code), with how to spot violations and fix them.
signals: A class whose description needs "and" | A switch edited for every new type | Merge conflicts in one file from unrelated teams | "How would you add a new discount / channel / vehicle?"
widgets: ocp-lab

--- lesson
:::words
- **SOLID**: five design principles collected by Robert C. Martin: Single responsibility, Open/closed, Liskov substitution, Interface segregation, Dependency inversion.
- **Responsibility**: a reason for a class to change. Martin's sharper definition: a responsibility is answerable to one **actor**, a group of people who request changes (finance, operations, the UI team).
- **Cohesion**: how closely the parts of a class belong together. High cohesion = everything in it serves one purpose.
- **Coupling**: how much one class depends on others. Low coupling = changes stay local.
- **Open/closed**: open for extension (new behaviour can be added), closed for modification (existing, tested code does not need editing to add it).
- **Extension point**: the place where new behaviour plugs in, usually an interface.
:::

## The problem in plain words

Two kinds of pain show up in every growing codebase. First, one file that **everyone has to edit** for unrelated reasons: the pricing team, the reporting team and the email team all touch `OrderService`, break each other's work and fight merge conflicts. Second, **every new case means editing old code**: a new payment method means opening the payment switch, a new report means opening the report generator, and each edit risks breaking what worked. SRP fixes the first by splitting along the lines of who asks for changes; OCP fixes the second by creating places where new cases plug in.

:::eli5
SRP: in a hospital, the surgeon does not also do the billing. If billing rules change, nobody retrains the surgeon. OCP: a power strip lets you plug in a new lamp without rewiring the house. The wall wiring is "closed"; the sockets make it "open".
:::

## Single responsibility

The everyday test: describe the class in one sentence without "and". The sharper test: **who would ask for this class to change?** If two different groups would, it has two responsibilities.

```java
class Employee {
  Money calculatePay()     { ... }   // asked for by finance
  Duration reportHours()   { ... }   // asked for by operations
  void save()              { ... }   // asked for by the database team
}
```

All three methods might share a helper (`regularHours()`), so a change requested by finance silently changes operations' report. Split by actor:

```java
record Employee(EmployeeId id, String name, ...) {}       // just the data
final class PayCalculator   { Money pay(Employee e)  { ... } }
final class HourReporter    { Duration hours(Employee e) { ... } }
final class EmployeeRepository { void save(Employee e) { ... } }
```

Each class now changes for one group's reasons, can be tested alone, and is small enough to read.

**SRP is not "one method per class".** A `Money` class with `plus`, `minus`, `times` and `format` has one responsibility (representing money). Splitting too finely spreads one concept across many files, which is its own smell.

## Open/closed

When new cases are expected, design so that adding one means **adding a class** rather than editing a switch:

```java
interface DiscountRule { Money apply(Cart cart, Money subtotal); }

final class PercentOff implements DiscountRule { ... }
final class BuyXGetY   implements DiscountRule { ... }
final class FirstOrder implements DiscountRule { ... }

final class Checkout {
  private final List<DiscountRule> rules;               // injected
  Money total(Cart cart) {
    Money t = cart.subtotal();
    for (DiscountRule r : rules) t = r.apply(cart, t);
    return t;
  }
}
```

A new promotion is a new `DiscountRule`; `Checkout` and its tests are untouched. Compare the cost of adding a case in each style:

[[widget:ocp-lab]]

## OCP needs a prediction

You cannot be open to every change; each extension point costs an interface and some indirection. Put them where change is **likely** (pricing, discounts, payment methods, notification channels, vehicle types) and keep the rest simple. A good heuristic: the first time, just write it; the second time a similar case appears, notice; the third time, introduce the extension point ("rule of three"). In an interview, the prompt usually tells you what will vary; name it and put that, and only that, behind an interface.

## How the two fit together

SRP decides **how to split** (by reason to change). OCP decides **how the pieces connect** (through interfaces at the points where new cases arrive). Together they produce the shape of most good LLD answers: small entities, one coordinator, and a few strategy interfaces with several implementations.

## What breaks

- **God classes:** `OrderManager` that validates, prices, charges, emails and saves.
- **Shotgun surgery:** one change (a new currency) requires small edits in many classes: the opposite problem, a responsibility smeared across classes.
- **Speculative generality:** interfaces with one implementation "in case", factories for things that never vary.
- **Open/closed by inheritance only:** extending by subclassing a concrete class and overriding, which couples the extension to internals; prefer interfaces and composition.

## Interview angles

- "What would you change to add a new payment method?" The answer you want: "add one class implementing `PaymentMethod` and register it; nothing else".
- "Isn't this over-engineered?" Point to the specific changes each interface absorbs; remove any you cannot justify.
- "Who owns this class?" A quick way to show SRP thinking: name the actor whose requests change it.

--- revise
### SRP
? Martin's definition of a responsibility? :: A reason to change, answerable to one actor (group of people who request changes).
? Two quick SRP tests? :: Describe it without "and"; ask who would request changes to it.
? Why is Employee with pay, hours and save a problem? :: Three actors change it; shared helpers let one group's change break another's.
? Is SRP "one method per class"? :: No: a cohesive class (Money with plus/minus/format) has one responsibility.
? Shotgun surgery? :: One change needs edits in many classes: a responsibility smeared across them.

### OCP
? Open/closed in one line? :: Add new behaviour by adding code (a new class), not by editing working code.
? Usual mechanism? :: An interface at the extension point, implementations injected (strategy-style).
? Why not make everything extensible? :: Each extension point costs indirection; put them where change is likely (rule of three, or what the prompt says will vary).
? How do SRP and OCP combine? :: SRP decides how to split; OCP decides how pieces connect at points of change.

--- notes
## SRP
One reason to change = one actor who requests changes.
Tests: one sentence without "and"; who asks for changes?
Employee(pay, hours, save) → PayCalculator, HourReporter, EmployeeRepository.
Not one-method classes: Money(plus, minus, format) is one responsibility.
Opposite smell: shotgun surgery.
## OCP
New case = new class; existing tested code untouched.
DiscountRule interface + injected list in Checkout.
Extension points only where change is likely; rule of three; the prompt tells you.
Prefer interfaces + composition over subclass-and-override.
## Smells
God class; shotgun surgery; speculative generality (one-implementation interfaces "just in case").

--- doubts
Q: How do I know which changes are "likely" in an interview?
A: The prompt and your clarifying questions tell you. Anything described with "types of" (vehicle types, member types), "rules" (pricing, discounts, fines), "channels" (email, SMS) or "methods" (payment methods) is a likely change. Ask: "Do you expect new pricing rules over time?" and design for the answer.

Q: Doesn't OCP mean I can never edit a class?
A: No. Bugs get fixed and requirements genuinely change. OCP is about the **expected** kind of change: when a new case of something you already handle arrives, you should not have to reopen and retest the code that handles the old cases. Refactoring to introduce an extension point is itself an edit, and a good one.

Q: Is a big switch statement always an OCP violation?
A: Only if the set of cases is expected to grow and the switch must be edited each time. A switch that maps one closed set to another in one place (for example, an enum to a display label) is fine. A common compromise is a single switch inside a factory that chooses the implementation; everything else uses the interface.

Q: How does SRP relate to microservices?
A: The same idea at a larger scale: split along the lines of who changes what, so teams can work independently. A service that every team must change for every feature has the god-class problem in distributed form, and it is far more expensive to fix.

--- exercises
[break] `class ReportService { String generate(String type, List<Sale> sales) { if (type.equals("csv")) {...} else if (type.equals("pdf")) {...} else if (type.equals("html")) {...} } void email(String report, String to) {...} void archiveToS3(String report) {...} }`. Identify the SRP and OCP problems and redesign.
A: SRP: it formats reports, sends email and archives to storage: three reasons to change. OCP: each new format means editing the if-chain. Redesign: interface ReportFormatter { String format(List<Sale>) } with Csv, Pdf, Html implementations (a map from type to formatter, built in one place); a Mailer for email; a ReportArchive for storage; a small ReportJob that composes them: format, then email, then archive.

[design] An e-commerce checkout must support coupons: percentage off, fixed amount off, free shipping, and "buy 2 get 1 free" on a category. Coupons may stack in a defined order, and marketing adds new kinds monthly. Design the extension point.
A: interface Promotion { boolean appliesTo(Cart c); Adjustment apply(Cart c, PriceBreakdown current); int priority(); }. Each coupon kind is a class; Checkout sorts applicable promotions by priority and applies them to a PriceBreakdown (items, shipping, discounts as line items for the receipt). New kinds are new classes registered with the promotion catalogue; stacking rules live in one place (priority plus an optional "exclusive" flag), not inside each promotion.

[choose] Which of these interfaces is speculative generality, and which is justified? (a) `interface IdGenerator` in a parking lot where ids are a simple counter. (b) `interface PricingStrategy` in a parking lot whose owner changes prices for weekends and events. (c) `interface Clock` in a booking system.
A: (a) Speculative in most interviews: a counter (AtomicLong) is enough; mention you would extract it if distributed ids were needed. (b) Justified: pricing is explicitly expected to vary. (c) Justified even with one production implementation: it makes time controllable in tests (a fake clock), which is a real, present need.

--- pitfalls
- A coordinator class that also formats, stores and notifies
- One switch edited for every new case of something you already support
- Interfaces with one implementation and no testing or variation need
- Splitting a cohesive concept across many tiny classes
- Extending behaviour by subclassing concrete classes and overriding internals

--- quiz
Q: In Robert Martin's sharper wording, a class should have one…
- method
- field
- *reason to change, i.e. one actor whose requests change it
- file
W: Responsibilities map to the people who request changes.
Q: Adding a new discount type requires editing the Checkout class's switch. Which principle is violated?
- SRP
- *OCP
- LSP
- ISP
W: New cases should be new classes behind an interface.
Q: Where should extension points go?
- Everywhere, to be safe
- Nowhere; YAGNI
- *Where change is likely: what the prompt says will vary, or after the third similar case
- Only in database code
W: Each extension point has a cost; spend it where change will come.

--- sources
- article :: The Single Responsibility Principle :: Robert C. Martin :: https://blog.cleancoder.com/uncle-bob/2014/05/08/SingleReponsibilityPrinciple.html
- article :: The Open Closed Principle :: Robert C. Martin :: https://blog.cleancoder.com/uncle-bob/2014/05/12/TheOpenClosedPrinciple.html
- book :: Clean Architecture, ch. 7–8 (SRP, OCP) :: Robert C. Martin :: https://www.oreilly.com/library/view/clean-architecture-a/9780134494272/
- article :: Speculative Generality (code smell) :: Refactoring Guru :: https://refactoring.guru/smells/speculative-generality

=== lsp-isp
blurb: Liskov substitution (a subtype must keep every promise its parent makes, or code using the parent breaks) with the rectangle/square and read-only-list traps, and interface segregation (small, role-shaped interfaces so no class implements methods it cannot support).
signals: A subclass overriding a method to throw or do nothing | `instanceof` checks before calling a method | A huge interface where implementers leave methods empty | "Is a Square a Rectangle?"
widgets: lsp-lab

--- lesson
:::words
- **Subtype**: a class that extends another or implements an interface; it can be used where the parent type is expected.
- **Contract**: what a method promises: what it needs (preconditions), what it guarantees afterwards (postconditions), and what stays true throughout (invariants).
- **Precondition**: what must be true before calling a method ("amount > 0").
- **Postcondition**: what the method guarantees after it returns ("balance went down by amount").
- **Liskov substitution principle (LSP)**: objects of a subtype must be usable anywhere the parent type is expected without breaking correct programs. Named after Barbara Liskov.
- **Interface segregation principle (ISP)**: clients should not be forced to depend on methods they do not use.
- **Role interface**: a small interface describing one role a class plays (`Readable`, `Printable`).
:::

## The problem in plain words

When code receives a `Bird`, it trusts everything the `Bird` type promises. If someone passes a `Penguin` whose `fly()` throws, that code crashes, through no fault of its own. Inheritance (or implementing an interface) is a **promise**: "you may treat me as one of these". LSP says keep the promise. ISP is the other side: don't make types promise things they cannot do. If `Bird` only promised what all birds can do, the penguin problem would never arise.

:::eli5
If a hotel says "any of our rooms has a bed and a shower", a guest given room 12 expects both. A broom cupboard labelled "room 13" breaks the promise, even if it is technically "a room". LSP: every room must keep the hotel's promise. ISP: don't promise a sea view in the brochure for every room if only some have one.
:::

## The rectangle and the square

Mathematically a square is a rectangle. In code, it often is not:

```java
class Rectangle {
  protected int w, h;
  void setWidth(int w)  { this.w = w; }
  void setHeight(int h) { this.h = h; }
  int area() { return w * h; }
}
class Square extends Rectangle {
  @Override void setWidth(int w)  { this.w = w; this.h = w; }   // keeps it square...
  @Override void setHeight(int h) { this.w = h; this.h = h; }
}

void stretch(Rectangle r) {      // written against Rectangle's promise
  r.setWidth(5); r.setHeight(4);
  assert r.area() == 20;         // fails for a Square: area is 16
}
```

`Rectangle` promises that setting the width does not change the height. `Square` cannot keep that promise. Run the same test on each:

[[widget:lsp-lab]]

The fix is not to keep patching; it is to **not make the promise**: make shapes immutable (`new Rectangle(5, 4)`, `new Square(4)`, both implementing `Shape { int area(); }`), or don't relate them by inheritance at all.

## The rules behind LSP

A subtype may:

- **accept more** (weaker preconditions): if the parent requires `amount > 0`, the child may also accept 0, never require `amount > 10`;
- **promise more** (stronger postconditions): it may also log or cache, never guarantee less;
- **keep every invariant** of the parent;
- **throw no new kinds of failure** that callers of the parent were not told about.

Violations show up as: overriding to throw `UnsupportedOperationException`, overriding to do nothing, `instanceof` checks before calls ("if it's a Penguin, don't call fly"), and comments like "don't call X on this subclass".

**Java's own example:** `List.copyOf(...)` returns a `List` whose `add` throws. The `List` interface documents `add` as optional to make this legal, but code that receives a `List` and adds to it fails at run time. Many designers now consider this a mistake in the collections API: a separate read-only type would have made the promise honest.

## Interface segregation

Big interfaces force implementers to promise everything:

```java
interface Machine { void print(Doc d); void scan(Doc d); void fax(Doc d); }
class CheapPrinter implements Machine {
  public void print(Doc d) { ... }
  public void scan(Doc d) { throw new UnsupportedOperationException(); }   // LSP break, caused by a fat interface
  public void fax(Doc d)  { throw new UnsupportedOperationException(); }
}
```

Split by **what clients need**:

```java
interface Printer { void print(Doc d); }
interface Scanner { void scan(Doc d); }
interface Fax     { void fax(Doc d); }
class CheapPrinter implements Printer { ... }
class OfficeMachine implements Printer, Scanner, Fax { ... }
```

Now the print queue depends only on `Printer`, the scanning app only on `Scanner`. A change to the fax API recompiles and retests nothing that prints. And no class makes a promise it cannot keep.

## Segregating by client in LLD answers

In a parking lot, the entry gate needs `issueTicket`, the exit kiosk needs `pay` and `releaseSpot`, the display board needs `freeCount(floor, size)`. One `ParkingLotFacade` with all of them is fine as a convenience, but each client should depend on the small interface it uses (`TicketIssuer`, `ExitHandler`, `AvailabilityView`). This also makes fakes in tests tiny.

## What breaks

- **Subclasses that throw or no-op** inherited methods.
- **`instanceof` before calling a method** "because this subtype can't do it".
- **Strengthened preconditions** ("this subclass only accepts amounts over 10").
- **Fat interfaces** (10+ methods) that every implementer half-implements.
- **Interface per class, not per client**: `IOrderService` mirroring every method of `OrderService` is not segregation.

## Interview angles

- "Is a Square a Rectangle?" Only if neither is mutable in ways that break the other's promises; prefer immutable shapes behind a `Shape` interface.
- "`ElectricCar extends Car` but `refuel()` makes no sense": LSP warning; segregate `Refuelable` and `Chargeable`.
- "Your `Vehicle` interface has 12 methods, does every vehicle need them?" Split into role interfaces per client.

--- revise
### LSP
? What is the Liskov substitution principle? :: A subtype must be usable anywhere its parent is expected without breaking correct programs (keep every promise).
? Why does Square extends Rectangle break LSP? :: Rectangle promises setWidth leaves height unchanged; Square must change both, so code written for Rectangle fails.
? Rules for preconditions and postconditions in subtypes? :: Preconditions may be weaker (accept more), postconditions stronger (promise more), invariants kept, no new failure kinds.
? Three symptoms of an LSP violation? :: Overrides that throw UnsupportedOperation or do nothing; instanceof checks before calls; "don't call X on this subclass" comments.
? Fix for the square/rectangle problem? :: Immutable shapes behind a Shape interface (or no inheritance relationship).
? Java's own LSP wart? :: Unmodifiable Lists whose add() throws: List declares add as "optional".

### ISP
? Interface segregation principle? :: Clients should not depend on methods they don't use: small, role-shaped interfaces.
? How do fat interfaces cause LSP breaks? :: Implementers must "implement" methods they can't support, usually by throwing.
? Segregate by what? :: By client need (Printer, Scanner), not one interface per class.

--- notes
## LSP
Subtype = promise "treat me as the parent". Keep it.
Rectangle/Square: setWidth must not change height → Square can't comply → use immutable Shape types.
Subtype may: accept more, promise more, keep invariants, no new failure kinds.
Symptoms: throw/no-op overrides, instanceof before calls, "don't call X" comments.
Java: List.copyOf(...).add throws (optional operations).
## ISP
Clients depend only on what they use.
Machine(print, scan, fax) → Printer, Scanner, Fax; classes implement what they can.
Fewer recompiles/retests; tiny fakes; honest promises.
## In LLD answers
One facade is fine, but clients take small interfaces: TicketIssuer, ExitHandler, AvailabilityView.
Not: IOrderService mirroring every method of OrderService.
## Remember
Square/Rectangle fix: immutable shapes behind a Shape interface, or no inheritance at all.
Fat interfaces cause LSP breaks: implementers "implement" methods they can't support by throwing.
Segregate by client need (Printer, Scanner), not one interface per class.

--- doubts
Q: If LSP is about inheritance, does it apply to interfaces too?
A: Yes, fully. Implementing an interface is a promise to honour its documented contract. An implementation of `Map` whose `get` modifies the map, or a `Comparator` that is not consistent, breaks the code that relies on the interface just as a bad subclass would.

Q: Is throwing `UnsupportedOperationException` ever acceptable?
A: When the interface explicitly documents the operation as optional, as Java's collections do, callers are on notice. It is still a design smell in your own interfaces; prefer splitting the interface so the promise is honest. In an interview, saying "this is an LSP smell; I'd split the interface" is the right reaction.

Q: How small should interfaces be?
A: Shaped by clients: each client should be able to depend on an interface where it uses most of the methods. One-method interfaces are common and good for strategies and callbacks (`Comparator`, `Runnable`, `PricingStrategy`). A class can implement several; a facade can combine them for convenience.

Q: Can composition violate LSP?
A: LSP is about substituting one type for another, so it applies wherever a type relationship exists. Composition avoids many violations because the composed part is not pretending to be the whole. But if your wrapper implements the same interface as the thing it wraps (a decorator), it must keep that interface's contract too.

--- exercises
[break] `class ReadOnlyAccount extends Account { @Override void withdraw(long c) { throw new UnsupportedOperationException(); } @Override void deposit(long c) { throw new UnsupportedOperationException(); } }`. What is wrong, and what is a better model?
A: Any code that accepts an Account and calls withdraw or deposit breaks when given a ReadOnlyAccount: an LSP violation. The type hierarchy claims every account can be changed. Better: separate the roles, e.g. interface AccountView { long balance(); List<Txn> history(); } and interface MutableAccount extends AccountView { void deposit(...); void withdraw(...); }; a read-only client takes AccountView; a frozen account is a state of an account (withdraw throws a documented AccountFrozenException that is part of the Account contract), not a subtype.

[design] An elevator system has `interface Elevator { moveTo(int floor); openDoors(); closeDoors(); setFanSpeed(int s); playMusic(Track t); emergencyStop(); }`. Freight elevators have no fan or music. Redesign with ISP.
A: Split by client: interface Car { moveTo(floor); emergencyStop(); } used by the scheduler; interface Doors { open(); close(); } used by the door controller; interface Comfort { setFanSpeed(int); playMusic(Track); } used by the cabin panel. A PassengerElevator implements Car, Doors, Comfort; a FreightElevator implements Car and Doors only. The scheduler depends on Car, so adding comfort features never touches it.

[choose] Does each subtype keep its parent's contract? (a) Parent `save(Order o)` requires a non-null order; child also accepts null and ignores it. (b) Parent `discount()` returns 0–100%; child may return up to 150%. (c) Parent `find(id)` returns Optional; child additionally caches results.
A: (a) Allowed: a weaker precondition (accepts more), though silently ignoring may hide bugs. (b) Violation: a weaker postcondition; callers assuming ≤ 100% can produce negative prices. (c) Allowed: a stronger postcondition (same result, plus caching), as long as cached results stay correct.

--- pitfalls
- Subclasses that throw or silently do nothing for inherited methods
- instanceof checks to avoid calling a method on some subtype
- Subtypes that demand more (stronger preconditions) than the parent
- One fat interface that every client and implementer depends on
- Mirroring every class with an identical "I"-prefixed interface and calling it ISP

--- quiz
Q: A `Penguin extends Bird` overrides `fly()` to throw. Which principle is violated?
- SRP
- OCP
- *LSP
- DIP
W: A Penguin cannot be used everywhere a Bird is expected.
Q: A subtype may…
- Require more from callers than the parent
- Guarantee less than the parent
- *Accept more inputs and guarantee more than the parent
- Throw new undocumented exceptions
W: Weaker preconditions, stronger postconditions.
Q: A `CheapPrinter` must implement `scan()` and `fax()` because they are on one `Machine` interface. Which principle fixes this?
- LSP
- *ISP
- OCP
- DRY
W: Split the interface by what clients need.

--- sources
- paper :: A Behavioral Notion of Subtyping (1994) :: Barbara Liskov, Jeannette Wing :: https://dl.acm.org/doi/10.1145/197320.197383
- article :: The Interface Segregation Principle :: Robert C. Martin :: https://web.archive.org/web/20150905081110/http://www.objectmentor.com/resources/articles/isp.pdf
- article :: List.copyOf (unmodifiable lists) :: Oracle Java SE 21 API :: https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/List.html#unmodifiable
- book :: Clean Architecture, ch. 9–10 (LSP, ISP) :: Robert C. Martin :: https://www.oreilly.com/library/view/clean-architecture-a/9780134494272/

=== dip-di
blurb: Dependency inversion (business logic depends on interfaces it owns, and the database, clock and network adapters depend on those interfaces, not the other way round) and dependency injection (handing a class its collaborators instead of letting it create them), with constructor injection, composition roots, and why it makes code testable.
signals: `new MySqlRepository()` or `Instant.now()` inside business logic | "How would you test this?" | Swapping a payment provider or storage engine | Static calls to external services
widgets: di-swap

--- lesson
:::words
- **Dependency**: something a class needs to do its job: a repository, a payment gateway, a clock.
- **High-level module**: code that expresses business rules (place an order, book a seat).
- **Low-level module**: code that deals with mechanisms: a database driver, an HTTP client, the file system.
- **Dependency inversion principle (DIP)**: high-level code should depend on abstractions (interfaces), and low-level code should implement those abstractions, so both point at the interface.
- **Dependency injection (DI)**: giving an object its dependencies from outside (usually through the constructor) instead of the object creating them.
- **Composition root**: the one place, near `main`, where concrete classes are created and wired together.
- **Test double**: any stand-in for a real dependency in a test (a fake, stub or mock: the testability page compares them).
:::

## The problem in plain words

If `OrderService` creates its own `MySqlOrderRepository` and its own `StripeClient` inside its methods, then to test "an order over the limit is rejected" you need a running MySQL database and a Stripe account. To switch payment providers you must edit and retest the order logic. The business rules have become **welded to the machinery**. DIP and DI unweld them: the order logic asks for "something that can store orders" and "something that can charge a card", and whoever starts the program decides which real things those are.

:::eli5
A lamp does not have a power station built in. It has a plug, and the wall socket supplies electricity from wherever: the grid, a generator, a battery. The lamp depends on the socket's shape (the interface), not on the power station. In a test, you plug it into a battery.
:::

## Inverting the arrow

Without inversion, the dependency arrows follow the call direction:

```
OrderService  ──►  MySqlOrderRepository  ──►  JDBC driver
(business)          (mechanism)
```

With inversion, the business layer **owns** the interface, and the mechanism depends on it:

```
OrderService  ──►  «interface» OrderRepository  ◄──  MySqlOrderRepository
(business)          (owned by business)               (mechanism)
```

The call still goes from `OrderService` into MySQL at run time, but the **source code** dependency points from the database adapter up to the business interface. Business code compiles, runs and tests without any database code present. That reversal of the source-code arrow is the "inversion".

## Injection: hand it in, don't make it

```java
// hard-wired: creates its own collaborators, reads hidden globals
final class OrderService {
  Order place(Cart cart) {
    var repo = new MySqlOrderRepository("jdbc:mysql://prod/...");
    if (Instant.now().isAfter(cart.expiry())) throw new CartExpired();
    new StripeClient(System.getenv("STRIPE_KEY")).charge(cart.total());
    return repo.save(Order.from(cart));
  }
}

// injected: every collaborator arrives through the constructor
final class OrderService {
  private final OrderRepository orders; private final PaymentGateway payments; private final Clock clock;
  OrderService(OrderRepository orders, PaymentGateway payments, Clock clock) {
    this.orders = orders; this.payments = payments; this.clock = clock;
  }
  Order place(Cart cart) {
    if (clock.instant().isAfter(cart.expiry())) throw new CartExpired();
    payments.charge(cart.total());
    return orders.save(Order.from(cart));
  }
}
```

Swap the real gateway for a fake or a failing one and run the same test:

[[widget:di-swap]]

**Constructor injection** is the default: the object is complete once constructed, dependencies are visible in one place, fields can be `final`, and a class with eight constructor parameters is loudly telling you it does too much (an SRP signal). Setter injection (optional dependencies) and field injection by frameworks (annotations) are weaker: dependencies become hidden or optional.

## The composition root

Somebody must still call `new MySqlOrderRepository(...)`. Do it in **one place**, at the edge of the program:

```java
public static void main(String[] args) {
  var clock = Clock.systemUTC();
  var orders = new MySqlOrderRepository(dataSource(args));
  var payments = new StripeGateway(secret("STRIPE_KEY"));
  var service = new OrderService(orders, payments, clock);
  new HttpServer(new OrderController(service)).start();
}
```

A DI framework (Spring, Guice, Dagger at Google) automates this wiring for large programs; the principle is the same. In an interview, plain constructors and a `main` are clearer.

## Who owns the interface

The interface belongs to the **client**, shaped by what the business logic needs (`OrderRepository.save`, `findById`), not by what the database can do (`executeQuery`, `beginTransaction`). This is what keeps business code from leaking SQL or HTTP concepts, and what lets you write an in-memory implementation in ten lines for tests and for machine-coding rounds.

## DIP is not "an interface for everything"

Inject things that are **slow, non-deterministic, external or likely to vary**: storage, network clients, clocks, random numbers, id generators in distributed settings, configuration. Value objects (`Money`), pure helpers (`Math`), and your own small stable collaborators can be created directly. "An interface for every class" adds indirection without benefit.

## What breaks

- **`new` of infrastructure inside business logic** (repositories, HTTP clients).
- **Hidden globals:** `Instant.now()`, `System.getenv`, static singletons (`Database.getInstance()`), `Math.random()` inside rules.
- **Service locators:** `Registry.get(PaymentGateway.class)` inside methods: dependencies still hidden, just indirectly.
- **Interfaces shaped like the implementation** (`OrderRepository.executeSql(String)`), leaking the mechanism into the business layer.
- **Too many constructor parameters**: a design smell, not a DI problem; split the class.

## Interview angles

- "How do you test `place()` when payment fails?" Inject a `PaymentGateway` fake that throws; assert nothing was saved.
- "We're switching from Stripe to Adyen." One new adapter class implementing `PaymentGateway`, one line changed in the composition root.
- "Where does `new` happen in your design?" In `main` (or a factory for runtime-chosen objects); business classes receive their collaborators.

--- revise
### DIP
? Dependency inversion principle? :: High-level business code depends on interfaces it owns; low-level mechanisms implement them, so source-code dependencies point toward the business layer.
? What is "inverted"? :: The source-code dependency: the database adapter depends on the business interface, while calls still flow from business to database.
? Who should shape the interface? :: The client (business logic) by what it needs, not the implementation by what it can do.
? What should be injected? :: Slow, external, non-deterministic or varying things: storage, network clients, clocks, randomness, config.

### DI
? What is dependency injection? :: Giving an object its collaborators from outside (usually the constructor) instead of it creating them.
? Why prefer constructor injection? :: Object complete on construction, final fields, dependencies visible, too many parameters reveals SRP problems.
? What is a composition root? :: The one place near main where concrete classes are created and wired.
? Four hidden-dependency smells? :: new of infrastructure in logic; Instant.now()/System.getenv; static singletons; service locators.
? How does DI help testing? :: Pass fakes (in-memory repo, failing gateway, fixed clock) to test rules in isolation.

--- notes
## DIP
Business owns the interface; mechanisms implement it.
Source arrow: MySqlRepo → «interface» OrderRepository ← OrderService.
Business compiles and tests without DB code.
Interface shaped by client need (save, findById), not by DB (executeSql).
## DI
Constructor injection: final fields, complete objects, visible dependencies.
Setter/field injection: hidden or optional dependencies; weaker.
Composition root: main wires concrete classes once. Frameworks (Spring, Guice, Dagger) automate it.
## What to inject
Storage, network, clock, randomness, distributed ids, config.
Not: value objects, pure helpers, small stable collaborators.
## Smells
new infrastructure in logic; Instant.now()/getenv/static singletons; service locator; implementation-shaped interfaces; 8-parameter constructors (SRP).
## Remember
"Inverted" = the source-code dependency: the DB adapter depends on the business interface, while calls still flow business → DB.
Inject what is slow, external, non-deterministic or varying: storage, network, clock, randomness, config.
Testing with DI: pass fakes (in-memory repo, failing gateway, fixed clock) to test rules in isolation.

--- doubts
Q: What is the difference between dependency inversion, dependency injection and inversion of control?
A: Dependency inversion is a design principle about the direction of source-code dependencies (point them at abstractions owned by the business layer). Dependency injection is a technique: pass collaborators in instead of creating them. Inversion of control is the broader idea that a framework calls your code rather than your code calling the framework (DI containers are one example). You can do DI without a framework, and DI without DIP (injecting concrete classes), but they work best together.

Q: Do I need a DI framework?
A: Not for interview code or small programs: a `main` that calls constructors is the clearest composition root. Large codebases use frameworks (Google uses Guice and Dagger widely) to avoid writing thousands of wiring lines by hand, and to manage scopes (one instance per request, per process).

Q: Isn't injecting a Clock overkill?
A: It is one of the most valuable injections. Code that reads the time directly (fees, expiry, rate limits, retries) cannot be tested at boundaries ("exactly one hour later") without sleeping or flaky tests. `java.time.Clock` exists for this: `Clock.fixed(...)` in tests, `Clock.systemUTC()` in production.

Q: Where do I create objects that are only known at run time, like one `Ticket` per car?
A: Entities and value objects are created freely by business code (`new Ticket(...)`): they are data, not dependencies. For objects that need dependencies and are created at run time (one `Session` per user that needs a repository), inject a **factory** (`SessionFactory`) whose implementation does the wiring.

--- exercises
[break] `class FraudChecker { boolean isFraud(Payment p) { double score = new MlServiceClient("https://ml.internal").score(p); if (LocalTime.now().getHour() < 6) score += 0.2; return score > Config.getInstance().threshold(); } }`. List every hidden dependency and rewrite the class's shape.
A: Hidden: an ML client created inside the method (network, untestable), the system clock (LocalTime.now()), and a static Config singleton. Rewrite: final class FraudChecker { FraudChecker(RiskScorer scorer, Clock clock, double threshold) } where RiskScorer is an interface the checker owns (score(Payment)); production wires an MlRiskScorer adapter, tests use a fixed-score fake and a fixed clock at 05:00 and 07:00 to test the night-time bump.

[design] Design the dependencies of a `BookingService.book(showId, seats, userId)` for a movie-ticket system, naming each interface, who owns it, and the implementations for production, tests and a 90-minute machine-coding round.
A: SeatInventory (hold/confirm/release seats; owned by booking logic): production = database-backed with row locks or conditional updates; tests and machine coding = in-memory with a lock per show. PaymentGateway (charge/refund): production = provider adapter; tests = fake that succeeds or fails on demand; machine coding = always-succeeds fake. Clock (hold expiry): Clock.systemUTC() vs Clock.fixed. BookingRepository (save/find): SQL vs HashMap. Notifier (send confirmation): email adapter vs a recording fake. BookingService receives all five through its constructor; main wires them.

[choose] Inject or create directly? (a) `Money.of(500, INR)` inside pricing. (b) A `Random` used to pick a waiting-list winner. (c) A `UserRepository`. (d) A `StringBuilder` used to format a receipt.
A: (a) Create directly: a value object. (b) Inject (a RandomGenerator or a "Picker" interface) so tests are deterministic. (c) Inject: storage. (d) Create directly: a local helper with no external effect.

--- pitfalls
- Creating repositories, clients or connections with new inside business methods
- Reading the clock, environment or random numbers directly in business rules
- Static singletons and service locators that hide what a class needs
- Interfaces shaped by the database or HTTP library instead of by the business need
- Field injection that lets objects exist without their required dependencies

--- quiz
Q: In dependency inversion, which direction does the source-code dependency between OrderService and the MySQL adapter point?
- OrderService → MySqlOrderRepository
- *MySqlOrderRepository → the OrderRepository interface owned by the business layer
- Both point at JDBC
- There is no dependency
W: Both sides depend on the abstraction the business layer owns.
Q: Why is constructor injection the default?
- It is faster at run time
- *Objects are complete when built, fields can be final, and dependencies are visible in one place
- Frameworks require it
- It hides dependencies
W: Visible, required, immutable wiring.
Q: Which of these is a hidden dependency?
- A constructor parameter of type Clock
- *A call to Instant.now() inside a pricing method
- A local StringBuilder
- A record field
W: Reading global time makes behaviour depend on something the caller cannot control.

--- sources
- article :: The Dependency Inversion Principle :: Robert C. Martin :: https://web.archive.org/web/20110714224327/http://www.objectmentor.com/resources/articles/dip.pdf
- article :: Inversion of Control Containers and the Dependency Injection pattern :: Martin Fowler :: https://martinfowler.com/articles/injection.html
- tool :: Guice: motivation :: Google :: https://github.com/google/guice/wiki/Motivation
- article :: java.time.Clock :: Oracle Java SE 21 API :: https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/time/Clock.html

=== design-heuristics
blurb: The rules of thumb that sit beside SOLID: DRY (one source of truth for knowledge, not for look-alike code), KISS, YAGNI, the Law of Demeter, composition of small pure functions, and fail-fast, with how to use them without turning them into dogma.
signals: Copy-pasted rules that drift apart | Chains like `order.getCustomer().getAddress().getCity()` | Interfaces and options "for the future" | Clever one-liners nobody can read

--- lesson
:::words
- **DRY (Don't Repeat Yourself)**: every piece of knowledge should have one authoritative place in the system.
- **KISS (Keep It Simple)**: prefer the simplest design that meets today's requirements.
- **YAGNI (You Aren't Gonna Need It)**: don't build features or flexibility before there is a real need.
- **Law of Demeter** ("talk only to your friends"): a method should call methods on itself, its fields, its parameters and objects it creates, not on objects returned by those.
- **Coupling**: how much one piece of code depends on the details of another.
- **Fail fast**: detect invalid input or state as early as possible and stop loudly, instead of carrying on with bad data.
- **Pure function**: a function whose result depends only on its inputs and which changes nothing outside itself.
:::

## The problem in plain words

SOLID tells you how to split and connect classes. These heuristics are the day-to-day judgement calls: when is duplication harmful, when is flexibility premature, when is a call chain a sign that responsibilities are in the wrong place. Each one is a counterweight to another: DRY pushes toward abstraction, YAGNI and KISS push back. Good designers can say which one applies **here** and why.

:::eli5
DRY: keep one master copy of the house rules on the fridge, not a slightly different copy in every room. YAGNI: don't build a second garage for a car you might buy one day. Demeter: ask your friend to pass the salt; don't reach across them into their bag.
:::

## DRY is about knowledge, not text

The original wording (from *The Pragmatic Programmer*) is "every piece of knowledge must have a single, unambiguous, authoritative representation". The point is **one source of truth for a rule**: the late-fee rate, the definition of "active member", the tax calculation. If the rule lives in three places, they will drift apart and the system will contradict itself.

Two pieces of code that merely **look alike** are not necessarily duplicated knowledge. Validating a username and validating a product code might both be "3–20 letters" today; they are different rules that will change for different reasons. Merging them into one `validateCode()` couples them, and the first time one changes you are back to splitting with flags (`validateCode(s, isUser)`). A common guideline: tolerate duplication until the third occurrence and you are sure it is the same knowledge ("rule of three").

## KISS and YAGNI: the cost of flexibility

Every interface, configuration option and extension point has a cost: more code to read, more paths to test, more indirection to follow. Build flexibility where the requirements or the prompt **say** change will come; elsewhere, write the straightforward version and keep it easy to refactor (good names, tests, small classes). In interviews, a simple, complete design beats an elaborate, unfinished one.

## The Law of Demeter

```java
String city = order.getCustomer().getAddress().getCity();        // reaches through two objects
```

This line depends on `Order`, `Customer`, `Address` and how they are connected. Change how a customer stores addresses and this line, and every line like it, breaks. It also hints that a responsibility is in the wrong place: why does this code need the city?

```java
String city = order.shippingCity();                               // ask the nearest object
```

Now only `Order` knows the path. The deeper fix is often "tell, don't ask": if the code wanted the city to compute shipping, ask `order.shippingCost(rates)` instead.

Demeter is about **objects with behaviour**. Chaining on fluent builders and streams (`list.stream().filter(...).map(...)`) or on plain data records is fine: you are not reaching into anyone's internals.

## Fail fast

Validate inputs at the boundary and check invariants where they are established. An exception at the line where bad data enters is easy to debug; a wrong total discovered three services later is not. `Objects.requireNonNull(x, "x")` in constructors, guard clauses at the top of public methods, `IllegalStateException` on illegal transitions.

## Small pure functions at the core

Business rules that are pure functions (`fee(entry, exit, rates) → Money`) are trivially testable and reusable. Push side effects (database writes, network calls, time) to the edges and keep the decision-making code pure where you can. This is the same idea as dependency inversion, seen from the function level.

## Naming: the cheapest design tool

A name is a tiny design document. If you cannot name a class or method clearly, its responsibility is probably unclear. `SpotAssigner.take(size)` explains itself; `Helper.process(data, 2)` explains nothing. Google's style guides and review guides spend real attention on names for this reason.

## What breaks

- **Over-DRYing:** merging look-alike code with different reasons to change, then adding flags.
- **Copy-pasted rules:** the same fee formula in checkout, refund and reporting, slowly diverging.
- **Train wrecks:** long getter chains through objects with behaviour.
- **Gold plating:** plugin systems and configuration for needs nobody has.
- **Silent failure:** catching exceptions and continuing with defaults.

## Interview angles

- "There's duplication between these two classes, would you merge it?" Ask whether it is the same knowledge with the same reason to change.
- "What would you not build?" Name the YAGNI items explicitly: plugin loading, distributed ids, persistence, unless asked.
- "`a.getB().getC().doD()` - comment?" Demeter: move the behaviour closer to the data or add a method on `a`.

--- revise
### DRY, KISS, YAGNI
? What does DRY actually say? :: Every piece of knowledge has one authoritative representation: one source of truth per rule.
? When is look-alike code not a DRY violation? :: When it encodes different rules that will change for different reasons.
? Rule of three? :: Tolerate duplication until the third occurrence, once you're sure it's the same knowledge.
? YAGNI in an interview? :: Build flexibility only where the prompt says change will come; name what you deliberately leave out.

### Demeter and friends
? Law of Demeter? :: Call methods only on yourself, your fields, parameters and objects you create; not on objects they return.
? Fix for order.getCustomer().getAddress().getCity()? :: order.shippingCity(), or better, tell: order.shippingCost(rates).
? When is chaining fine? :: Fluent builders, streams, and plain data records.
? Fail fast means…? :: Detect bad input/state at the boundary and stop loudly (guards, requireNonNull, IllegalStateException).
? Why keep business rules as pure functions? :: Trivially testable and reusable; side effects pushed to the edges.

--- notes
## DRY
One source of truth per piece of knowledge (fee rate, "active member").
Look-alike ≠ duplicate: different reasons to change → keep separate.
Rule of three before abstracting.
## KISS / YAGNI
Each extension point costs reading, testing, indirection.
Flexibility only where change is stated or likely; otherwise simple + refactorable.
Simple and complete beats elaborate and unfinished.
## Law of Demeter
Talk to: self, fields, parameters, objects you create.
Train wreck a.getB().getC() → a.method() or tell, don't ask.
Fine for builders, streams, data records.
## Fail fast
Guards at public boundaries; requireNonNull; IllegalStateException on illegal transitions.
## Pure core
Rules as pure functions; side effects at the edges.
## Names
Unclear name → unclear responsibility.
## Smells
Over-DRY with flags; copy-pasted rules; train wrecks; gold plating; swallowed exceptions.

--- doubts
Q: DRY and YAGNI seem to conflict. Which wins?
A: They answer different questions. DRY: is this the same knowledge? If yes, give it one home now, because divergence is a bug waiting to happen. YAGNI: is this flexibility needed? If not yet, wait. Extracting a shared fee function used by checkout and refund is DRY; building a plugin system for fee rules nobody asked for is a YAGNI violation.

Q: Does the Law of Demeter mean I must write wrapper methods everywhere?
A: No. It is a heuristic about coupling to other objects' internal structure. If you find yourself adding many pass-through methods, the real problem is usually that behaviour lives in the wrong class: move the behaviour to where the data is. For data-only objects (records, DTOs), reading nested fields is normal.

Q: Isn't fail-fast bad for users? I'd rather the app kept working.
A: Fail fast inside the code, and handle failures gracefully at the boundary. A booking service should throw immediately on an invalid seat id; the HTTP layer turns that into a clear 400 response and the app shows a message. What hurts users is silently continuing with wrong data: a double booking or a wrong charge.

--- exercises
[break] Late-fee logic: `checkout()` computes `days * 10`, `refund()` computes `days * 10` for partial refunds, and the monthly report computes `days * 12` (someone updated it). Which heuristic is violated and what is the fix?
A: DRY: the knowledge "late fee per day" exists in three places and has already diverged (10 vs 12). Fix: a single FinePolicy (or LateFee value) with fee(days), used by checkout, refund and reporting; the rate comes from one configuration value.

[choose] Merge or keep separate? (a) Two methods that both strip spaces and lowercase: one normalises email addresses, one normalises search queries. (b) The tax calculation copy-pasted into the invoice and the receipt. (c) Two validators that both check "length 1–100": one for product names, one for review titles.
A: (a) Keep separate (or share only a tiny string helper): email normalisation rules (dots, plus-addressing, domains) and search rules (stemming, stop words) will diverge. (b) Merge: one tax rule, one source of truth. (c) Keep separate: different business rules that happen to match today.

[design] Rewrite `if (cart.getUser().getMembership().getTier().equals("GOLD")) price = price * 0.9;` to respect Demeter and tell-don't-ask.
A: Move the decision to the object that owns the data: Money price = cart.priceFor(item) where Cart asks its User for user.discountRate() (Membership decides the rate by tier) and applies it; or pass a DiscountPolicy that takes the user: policy.apply(cart.user(), price). The calling code no longer knows memberships or tiers exist.

--- pitfalls
- Merging code that looks alike but encodes different rules, then adding flags
- Copy-pasting business rules into several services
- Long getter chains through objects that have behaviour
- Building options, plugins and abstractions nobody has asked for
- Catching exceptions and carrying on with default values

--- quiz
Q: DRY is about…
- Never having two similar lines of code
- *Each piece of knowledge having one authoritative representation
- Using inheritance for reuse
- Fewer files
W: The original definition is about knowledge, not text.
Q: Which call violates the Law of Demeter?
- this.items.size()
- param.total()
- *order.getCustomer().getAddress().getCity()
- List.of(1, 2).stream().map(x -> x * 2)
W: It reaches through objects returned by other calls.
Q: YAGNI tells you to…
- Never use interfaces
- *Not build features or flexibility before there is a real need
- Avoid tests
- Merge all similar code
W: Build what is needed; keep code easy to change later.

--- sources
- book :: The Pragmatic Programmer (20th anniversary ed.), topic 9 "DRY: the evils of duplication" :: David Thomas, Andrew Hunt :: https://pragprog.com/titles/tpp20/the-pragmatic-programmer-20th-anniversary-edition/
- article :: Yagni :: Martin Fowler :: https://martinfowler.com/bliki/Yagni.html
- article :: Law of Demeter :: Wikipedia :: https://en.wikipedia.org/wiki/Law_of_Demeter
- article :: Google Java Style Guide, section 5 "Naming" :: Google :: https://google.github.io/styleguide/javaguide.html#s5-naming
