// The pixel cat's mind (2026-12-24). Pure logic, no DOM: the stage calls tick() every animation frame with the time
// passed and where the cursor is, then draws whatever draw() lists.
//
// How it moves:
// - Every action is a script (a generator) that yields small steps: play these frames, idle for a while, walk there.
//   Every painted sequence declares the posture it starts and ends in (JOIN), and playing one from another posture
//   throws, so a cut between two unrelated drawings cannot happen; the tests run the cat for hours to prove it.
// - A new script takes over only at a step that can be left (idling, walking, a loop), then settles the cat on its
//   feet first, so reactions are quick but never snap.
// - Walking advances one art pixel per frame of a 32-frame cycle, so a planted paw stays on its spot of ground.
// Distances are in art pixels, times in milliseconds, heights measured up from the floor.
import { PIXEL_BEHAVIOURS, type PixelBehaviour } from "./kinds.ts";
import { SHEET } from "./sheet.ts";

export type AnimName = keyof typeof SHEET.anims;
export type Posture = "stand" | "sit" | "lie" | "back" | "sleep" | "crouch" | "air" | "paw" | "walk0" | "walk16" | "run";
export type PixelMove = PixelBehaviour | "run" | "stretch" | "stand" | "hop" | "swat";

/** The posture each sequence starts in and ends in. */
export const JOIN: Record<Exclude<AnimName, "walk" | "run" | "stand">, [Posture, Posture]> = {
  sitDown: ["stand", "sit"], standUp: ["sit", "stand"], swat: ["sit", "sit"], yawn: ["sit", "sit"],
  groomIn: ["sit", "paw"], lick: ["paw", "paw"], rub: ["paw", "paw"], groomOut: ["paw", "sit"],
  lieDown: ["sit", "lie"], sitUp: ["lie", "sit"], lie: ["lie", "lie"], doze: ["lie", "sleep"], sleep: ["sleep", "sleep"], wake: ["sleep", "lie"],
  stretch: ["lie", "stand"], rollIn: ["lie", "back"], roll: ["back", "back"], rollOut: ["back", "lie"],
  crouch: ["stand", "crouch"], wiggle: ["crouch", "crouch"], air: ["crouch", "air"], land: ["air", "stand"],
  runIn: ["stand", "run"], runOut: ["run", "stand"], turn: ["stand", "stand"], hop: ["stand", "stand"],
  walkIn0: ["stand", "walk0"], walkOut0: ["walk0", "stand"], walkIn16: ["stand", "walk16"], walkOut16: ["walk16", "stand"],
};

export interface Pointer { x: number; y: number }
export type Glyph = "alert" | "z" | "heart" | "dust";
export interface Particle { kind: Glyph; x: number; y: number; vx: number; vy: number; age: number; life: number }
/** One sprite to draw: its number in the sheet, and an offset from the cat's place on the floor (y up is negative). */
export interface Cel { s: number; dy: number }
type Head = "f" | "v" | "u";     // ahead, at the viewer, up
export interface BrainEvents { meow?: () => void; purr?: (on: boolean) => void; behaviour?: (b: PixelMove) => void }

export const EDGE = 46;           // the cat's middle never gets closer to an edge than this
const REACH = 46;                 // how far ahead of its middle its front paws can bat
export const ZONE = 120;          // a cursor moving below this height is worth chasing
const RUN_CYCLE = 63;             // world distance of one gallop stride
const V = { walk: 38, trot: 60, run: 215 };
const LOOKS = SHEET.sit.heads;

/** One step of a script. `soft` steps can be left at any moment. */
interface Step { soft: boolean; tick(dt: number): boolean }
type Script = Generator<Step, void, void>;

const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

export class Brain {
  x: number; dir: 1 | -1 = 1; lift = 0;
  posture: Posture = "stand";
  /** What the visitor would say it's doing. */
  doing: PixelMove = "stand";
  particles: Particle[] = [];
  readonly events: BrainEvents;
  W: number;
  enabled: readonly PixelBehaviour[];
  auto = true; reduced = false;

  private rand: () => number;
  private cels: Cel[] = [];
  private script: Script; private step: Step | null = null;
  private next: { run: () => Script; kind: Kind } | null = null;
  private kind: Kind = "idle";
  private clock = 0;
  private last: PixelMove | null = null;
  // the sitting cat's head and eyes
  private head: Head = "f"; private headTo: Head = "f"; private headAt = 0;
  private blinkAt = 1800; private eyes = 0; private shut = false;
  // the cursor
  private ptr: Pointer | null = null; private ptrMoved = -1e9; private stroke = 0; private strokeAt = 0;
  private boredUntil = 2500; private purring = false;

  constructor(W: number, o: { rand?: () => number; events?: BrainEvents; enabled?: readonly PixelBehaviour[]; x?: number; enter?: boolean; auto?: boolean; reduced?: boolean } = {}) {
    this.W = W; this.rand = o.rand ?? Math.random; this.events = o.events ?? {}; this.enabled = o.enabled ?? PIXEL_BEHAVIOURS;
    this.auto = o.auto ?? true; this.reduced = o.reduced ?? false;
    this.x = o.x ?? W * 0.3;
    if (this.reduced) { this.posture = "sit"; this.x = clamp(this.x, EDGE, W - EDGE); this.doing = "sit"; }
    // it strolls in from the edge, unless asked to start in place
    if (o.enter && !this.reduced) { this.x = -60; this.script = this.enterScene(); this.kind = "act"; } else this.script = this.life();
    this.stand(0);
  }

  // ---- what the stage calls ----

  tick(dt: number, ptr: Pointer | null) {
    this.clock += dt;
    this.sense(ptr, dt);
    this.eyesTick();
    if (this.next && (this.step ? this.step.soft : this.grounded())) this.take();
    let guard = 0;
    let left = dt;
    while (guard++ < 40) {
      if (!this.step) {
        const r = this.script.next();
        if (r.done) { this.script = this.life(); this.kind = "idle"; continue; }
        this.step = r.value;
      }
      if (!this.step.tick(left)) break;
      this.step = null; left = 0;
      if (this.next && this.grounded()) this.take();
    }
    for (const p of this.particles) { p.age += dt; p.x += (p.vx * dt) / 1000; p.y += (p.vy * dt) / 1000; }
    this.particles = this.particles.filter((p) => p.age < p.life);
  }
  draw(): readonly Cel[] { return this.cels; }

  /** Does something on request (the menu, the test page). */
  play(b: PixelMove) { if (!this.reduced) this.next = { run: () => this.act(b), kind: "act" }; }
  /** A click: it jumps out of its skin, meows and dashes to the far side. */
  poke() {
    this.events.meow?.();
    if (this.reduced) return;
    this.next = { run: () => this.startled(), kind: "react" };
  }
  resize(W: number) { this.W = W; if (this.kind !== "act" || this.x > 0) this.x = clamp(this.x, Math.min(EDGE, W / 2), Math.max(W - EDGE, W / 2)); }
  dispose() { this.purr(false); }

  // ---- senses ----

  /** Between two steps it can be interrupted anywhere but mid-leap or at full gallop: those finish landing or braking. */
  private grounded() { return this.posture !== "air" && this.posture !== "run"; }
  private take() {
    const n = this.next!;
    this.next = null; this.script.return(); this.step = null; this.lift = 0; this.purr(false); this.shut = false;
    this.script = n.run(); this.kind = n.kind;
  }
  private sense(ptr: Pointer | null, dt: number) {
    const was = this.ptr;
    this.ptr = ptr;
    if (!ptr || this.reduced) { this.stroke = 0; return; }
    const moved = was ? Math.hypot(ptr.x - was.x, ptr.y - was.y) : 0;
    if (moved > 0.5) this.ptrMoved = this.clock;
    // stroking: the cursor rubbing back and forth over the cat
    const over = Math.abs(ptr.x - this.x) < 40 && ptr.y > 2 && ptr.y < 62;
    if (this.clock - this.strokeAt > 1400) { this.stroke = 0; this.strokeAt = this.clock; }
    if (over && moved > 0.5 && moved < 60) this.stroke += moved; else if (!over) this.stroke = Math.max(0, this.stroke - dt * 0.2);
    if (this.kind === "pet" || this.next) return;
    const calm = this.posture === "sit" || this.posture === "lie" || this.posture === "stand";
    if (this.stroke > 90 && calm && this.kind !== "react") { this.stroke = 0; this.next = { run: () => this.petted(), kind: "pet" }; return; }
    // a cursor moving about near the floor is a mouse
    if (this.kind === "idle" && this.clock > this.boredUntil && ptr.y < ZONE && this.clock - this.ptrMoved < 120 && moved > 1.5 && this.posture !== "sleep") this.next = { run: () => this.hunt(), kind: "hunt" };
  }
  private fresh(ms: number) { return this.clock - this.ptrMoved < ms; }
  /** Where to look: up at a high cursor, at the viewer when it's behind, ahead otherwise. */
  private lookAtPointer(): Head {
    const p = this.ptr;
    if (!p || !this.fresh(5000)) return "f";
    const dx = (p.x - this.x) * this.dir, dy = p.y - 40;
    if (dx < -18) return "v";
    return dy > 24 && dy > dx * 0.45 ? "u" : "f";
  }

  // ---- drawing the body ----

  private eyesTick() {
    if (this.shut) { this.eyes = 2; return; }
    const t = this.clock - this.blinkAt;
    if (t < 0) { this.eyes = 0; return; }
    this.eyes = t < 45 ? 1 : t < 135 ? 2 : t < 190 ? 1 : 0;
    // mostly every few seconds, now and then twice in a row
    if (t >= 190) this.blinkAt = this.clock + (this.rand() < 0.18 ? 110 : 1700 + this.rand() * 3600);
  }
  private show(name: AnimName, i: number) { this.cels = [{ s: SHEET.anims[name][0][i], dy: 0 }]; }
  private stand(t: number) {
    const f = this.reduced ? 0 : Math.floor(t / 100) % SHEET.anims.stand[0].length;
    this.show("stand", f); this.lids(SHEET.blink.stand, -SHEET.standHb[f] + SHEET.standHb[0]);
  }
  private lids(b: readonly number[], dy: number) { if (this.eyes) this.cels.push({ s: b[this.eyes - 1], dy }); }
  private sit(t: number, swish = 1) {
    const n = SHEET.sit.body.length, f = this.reduced ? 0 : Math.floor((t * swish) / 95) % n;
    // turn the head through its in-between drawings
    let s: number;
    if (this.head !== this.headTo) {
      const k = Math.floor((this.clock - this.headAt) / 55);
      if (k >= 2) { this.head = this.headTo; s = LOOKS[this.head][this.eyes]; }
      else { const ab = (this.head + this.headTo) as "fv", ba = (this.headTo + this.head) as "fv"; s = LOOKS[ab] ? LOOKS[ab][k] : LOOKS[ba][1 - k]; }
    } else s = LOOKS[this.head][this.eyes];
    this.cels = [{ s: SHEET.sit.body[f], dy: 0 }, { s, dy: -SHEET.sit.hb[f] }];
  }
  private face(h: Head) { if (this.head === this.headTo && h !== this.head) { this.headTo = h; this.headAt = this.clock; } }
  private purr(on: boolean) { if (on !== this.purring) { this.purring = on; this.events.purr?.(on); } }
  private puff(kind: Glyph, x: number, y: number, vx = 0, vy = 0, life = 700) { this.particles.push({ kind, x: this.x + x * this.dir, y, vx: vx * this.dir, vy, age: 0, life }); }

  // ---- steps ----

  /** Plays a sequence once (or `loops` times), checking it joins on to the posture the cat is in. */
  private frames(name: Exclude<AnimName, "walk" | "run" | "stand">, o: { loops?: number; rate?: number; soft?: boolean; move?: (u: number) => number; lift?: (u: number) => number; at?: [number, () => void][] } = {}): Step {
    const [from, to] = JOIN[name];
    if (this.posture !== from) throw new Error(`cat: ${name} starts from ${from}, not ${this.posture}`);
    const [cel, ms] = SHEET.anims[name], one = ms.reduce((a, b) => a + b, 0), total = one * (o.loops ?? 1), x0 = this.x;
    const cues = [...(o.at ?? [])];
    let t = 0;
    return {
      soft: o.soft ?? false,
      tick: (dt) => {
        t += dt * (o.rate ?? 1);
        const u = Math.min(1, t / total);
        while (cues.length && u >= cues[0][0]) cues.shift()![1]();
        if (o.move) this.x = x0 + this.dir * o.move(u);
        if (o.lift) this.lift = u < 1 ? o.lift(u) : 0;
        if (t >= total) { this.show(name, cel.length - 1); this.posture = to; if (name === "turn") { this.dir = -this.dir as 1 | -1; this.stand(0); } return true; }
        let r = t % one, i = 0;
        while (r >= ms[i]) r -= ms[i++];
        this.show(name, i);
        return false;
      },
    };
  }
  /** Rests in a posture for a while: breathing, blinking, tail moving, and (sitting) watching the cursor. */
  private rest(ms: number, o: { look?: Head | "ptr"; swish?: number; until?: () => boolean; each?: (t: number) => void } = {}): Step {
    let t = 0;
    return {
      soft: true,
      tick: (dt) => {
        t += dt; o.each?.(t);
        const c = this.clock;
        if (this.posture === "sit") { this.face(!o.look || o.look === "ptr" ? this.lookAtPointer() : o.look); this.sit(c, o.swish); }
        else if (this.posture === "lie") { this.show("lie", c % 2600 < 1400 ? 0 : 1); this.lids(SHEET.blink.lie, 0); }
        else if (this.posture === "sleep") this.show("sleep", c % 3000 < 1600 ? 0 : 1);
        else this.stand(c);
        return t >= ms || !!o.until?.();
      },
    };
  }
  /** Looks straight ahead again, so the next painted sequence starts from the head it was drawn with. */
  private ahead(): Step { return { soft: false, tick: () => { this.face("f"); this.sit(this.clock); return this.head === "f" && this.headTo === "f"; } }; }

  /** Walks until `goal()` is reached. It ends with a paw pair passing (frame 0 or 16), where the step-out frames join. */
  private stroll(goal: () => number, v: number): Step {
    let ph = 0, n = 0, speed = v * 0.6;
    return {
      soft: true,
      tick: (dt) => {
        speed += (v - speed) * Math.min(1, dt / 220);
        ph += (speed * dt) / 1000;
        while (n < Math.floor(ph)) {
          if (n % 16 === 0 && n > 0) {
            const left = (goal() - this.x) * this.dir, wall = (this.dir > 0 ? this.W - EDGE - this.x : this.x - EDGE);
            if (left < 8 || (wall < 12 && wall > -40)) { this.posture = n % 32 ? "walk16" : "walk0"; return true; }
          }
          n++; this.x += this.dir;
        }
        const f = n % 32;
        this.posture = f === 0 ? "walk0" : f === 16 ? "walk16" : "stand"; // refined in settle()
        this.stride = f;
        this.show("walk", f); this.lids(SHEET.blink.stand, SHEET.walkHb[0] * 0 - SHEET.walkHb[f] * -1 - SHEET.standHb[0]);
        return false;
      },
    };
  }
  private stride: number | null = null;
  /** Finishes the stride it's in, up to the next frame it can step out of. */
  private finishStride(): Step {
    let ph = 0, n = this.stride ?? 0; const n0 = n;
    return {
      soft: false,
      tick: (dt) => {
        ph += (V.trot * dt) / 1000;
        while (n % 16 !== 0 && n - n0 < Math.floor(ph)) { n++; this.x += this.dir; }
        this.show("walk", n % 32);
        if (n % 16) return false;
        this.posture = n % 32 ? "walk16" : "walk0"; return true;
      },
    };
  }
  /** Gallops: a push up to speed, the stride set by distance covered, then braking into the skid. */
  private gallop(goal: () => number): Step {
    let v = 70, d = 0;
    return {
      soft: false,
      tick: (dt) => {
        const wall = (this.dir > 0 ? this.W - EDGE - this.x : this.x - EDGE), left = Math.min((goal() - this.x) * this.dir, wall) - 26;
        const brake = Math.sqrt(Math.max(0, 2 * 420 * left) + 90 * 90);
        v = Math.min(v + (640 * dt) / 1000, V.run, brake);
        const ds = Math.min((v * dt) / 1000, Math.max(0, left));
        this.x += this.dir * ds; d += ds;
        const L = SHEET.anims.run[0].length;
        this.show("run", (Math.floor((d / RUN_CYCLE) * L) + 11) % L);
        return left <= 0.5;
      },
    };
  }

  // ---- scripts made of steps ----

  /** Back on its feet from wherever it is, by the shortest painted route. */
  private *toStand(quick: boolean | number = false): Script {
    const rate = quick === true ? 1.7 : quick || 1;
    if (this.stride !== null) { yield this.finishStride(); this.stride = null; }
    if (this.posture === "walk0") yield this.frames("walkOut0");
    else if (this.posture === "walk16") yield this.frames("walkOut16");
    if (this.posture === "back") yield this.frames("rollOut", { rate });
    if (this.posture === "sleep") yield this.frames("wake", { rate: rate * 1.3 });
    if (this.posture === "lie") yield this.frames("sitUp", { rate });
    if (this.posture === "paw") yield this.frames("groomOut", { rate });
    if (this.posture === "sit") { yield this.ahead(); yield this.frames("standUp", { rate }); }
    if (this.posture === "crouch") { yield this.frames("air", { rate: 2.2, lift: (u) => 8 * u * (1 - u) }); yield this.frames("land"); }
  }
  private *toSit(): Script {
    if (this.posture === "back") yield this.frames("rollOut");
    if (this.posture === "sleep") yield this.frames("wake");
    if (this.posture === "lie") yield this.frames("sitUp");
    else if (this.posture === "paw") yield this.frames("groomOut");
    if (this.posture !== "sit") { yield* this.toStand(); yield this.frames("sitDown"); }
    this.head = this.headTo = "f";
  }
  private *toLie(): Script {
    if (this.posture === "back") yield this.frames("rollOut");
    if (this.posture === "sleep") yield this.frames("wake");
    if (this.posture !== "lie") { yield* this.toSit(); yield this.ahead(); yield this.frames("lieDown"); }
  }
  private *turnTo(dir: 1 | -1, quick = false): Script { if (dir !== this.dir) { yield* this.toStand(quick); yield this.frames("turn", { rate: quick ? 1.5 : 1 }); } }
  private *walkTo(goal: () => number, v = V.walk): Script {
    yield* this.turnTo(goal() > this.x ? 1 : -1, v > V.walk); yield* this.toStand(v > V.walk);
    yield this.frames("walkIn0"); this.stride = 0;
    yield this.stroll(goal, v); this.stride = null;
    yield this.posture === "walk0" ? this.frames("walkOut0") : this.frames("walkOut16");
  }
  private *runTo(goal: () => number, quick = true): Script {
    yield* this.turnTo(goal() > this.x ? 1 : -1, quick); yield* this.toStand(quick);
    yield this.frames("runIn"); yield this.gallop(goal);
    const dust = () => { for (let i = 0; i < 3; i++) this.puff("dust", 26 - i * 9, 1 + this.rand() * 2, -18 + this.rand() * 26, 10 + this.rand() * 10, 340 + i * 60); };
    yield this.frames("runOut", { move: (u) => 26 * (1 - (1 - u) ** 2), at: [[0.02, dust]] });
  }
  /** Crouch, wiggle, leap `d` ahead and `h` high, land. */
  private *leap(d: () => number, h: () => number, wiggles = 3): Script {
    yield* this.toStand(true);
    yield this.frames("crouch"); if (wiggles) yield this.frames("wiggle", { loops: wiggles });
    const D = Math.max(0, Math.min(d(), (this.dir > 0 ? this.W - EDGE - this.x : this.x - EDGE))), Hh = h();
    // gravity is the same for every leap, so a higher one stays up longer
    const air = 2 * Math.sqrt((2 * Hh) / 620) * 1000;
    yield this.frames("air", { rate: 540 / air, move: (u) => D * u, lift: (u) => 4 * Hh * u * (1 - u) });
    yield this.frames("land", { at: [[0, () => { this.puff("dust", 24, 1, 16, 8, 320); this.puff("dust", -12, 1, -18, 8, 320); }]] });
  }
  private clampX(x: number) { return clamp(x, EDGE, Math.max(EDGE, this.W - EDGE)); }

  /** Its own life: one thing after another, equal chances, never the same thing twice in a row. */
  private *life(): Script {
    this.kind = "idle";
    if (this.reduced || !this.auto) { for (;;) yield this.rest(1000); }
    for (;;) yield* this.act(this.pick());
  }
  private pick(): PixelMove {
    const pool = this.enabled.filter((b) => b !== this.last && !(b === "sleep" && this.clock < 20000));
    return pool.length ? pool[Math.floor(this.rand() * pool.length) % pool.length] : this.enabled[0] ?? "sit";
  }
  private *enterScene(): Script {
    this.say("walk");
    yield* this.walkTo(() => clamp(this.W * 0.22, EDGE + 20, 260), 46);
    this.kind = "idle"; yield* this.toSit(); yield this.rest(1800, { look: "v" });
  }
  private say(b: PixelMove) { this.doing = b; this.last = b; this.events.behaviour?.(b); }

  private *act(b: PixelMove): Script {
    const r = this.rand;
    this.say(b);
    switch (b) {
      case "walk": {
        // toward the side with more room, most of the time
        const right = this.x < this.W / 2 ? r() < 0.75 : r() < 0.25, to = this.clampX(this.x + (right ? 1 : -1) * (70 + r() * 190));
        const goal = Math.abs(to - this.x) > 40 ? to : this.clampX(this.x + (right ? -1 : 1) * 120);
        yield* this.walkTo(() => goal); yield this.rest(500 + r() * 900); return;
      }
      case "stand": yield* this.toStand(); yield this.rest(1500); return;
      case "sit": yield* this.toSit(); yield this.rest(3500 + r() * 2500); return;
      case "swish": yield* this.toSit(); yield this.rest(4000, { swish: 2.1 }); return;
      case "look": yield* this.toSit(); for (const [h, ms] of [["v", 1100], ["u", 1000], ["f", 500], ["v", 700]] as const) yield this.rest(ms, { look: h }); yield this.rest(400, { look: "f" }); return;
      case "loaf": yield* this.toLie(); yield this.rest(6000); return;
      case "yawn": yield* this.toSit(); yield this.ahead(); yield this.frames("yawn"); yield this.rest(900); return;
      case "groom": {
        yield* this.toSit(); yield this.ahead(); yield this.frames("groomIn");
        for (let i = 0; i < 2; i++) { yield this.frames("lick", { loops: 4 }); yield this.frames("rub"); }
        yield this.frames("lick", { loops: 2 }); yield this.frames("groomOut"); yield this.rest(700); return;
      }
      case "sleep": {
        yield* this.toLie(); yield this.rest(900); yield this.frames("doze"); let z = 0;
        yield this.rest(10000, { each: (t) => { if (t > z) { z += 1500; this.puff("z", 40, 42, 5, 13, 1900); } } });
        yield this.frames("wake"); yield this.rest(500); yield* this.act("stretch"); return;
      }
      case "stretch": yield* this.toLie(); yield this.frames("stretch"); yield this.rest(600); return;
      case "roll": yield* this.toLie(); yield this.frames("rollIn"); yield this.frames("roll", { loops: 3 }); yield this.frames("rollOut"); yield this.rest(900); return;
      case "pounce": {
        const room = this.dir > 0 ? this.W - EDGE - this.x : this.x - EDGE;
        if (room < 70) yield* this.turnTo(-this.dir as 1 | -1);
        yield* this.leap(() => 74, () => 22); yield this.rest(700); return;
      }
      case "play": case "swat": yield* this.toSit(); yield this.ahead(); for (let i = 0; i < 3; i++) { yield this.frames("swat"); if (i === 1) yield this.rest(420); } yield this.rest(700); return;
      case "hop": yield* this.toStand(true); yield this.frames("hop", { lift: (u) => 60 * u * (1 - u) }); return;
      case "run": yield* this.runTo(() => (this.x < this.W / 2 ? this.W - EDGE : EDGE)); yield this.rest(900); return;
    }
  }

  private *startled(): Script {
    this.say("run");
    this.particles = [];
    this.puff("alert", 34, 66, 0, 4, 1100);
    yield* this.toStand(2.8);
    yield this.frames("hop", { lift: (u) => 88 * u * (1 - u) });
    yield* this.runTo(() => (this.x < this.W / 2 ? this.clampX(this.x + 380) : this.clampX(this.x - 380)));
    this.boredUntil = this.clock + 6000;
    yield this.rest(500); yield* this.toSit(); yield this.rest(1600, { look: "v" });
  }

  /** Stroked: it sits, shuts its eyes and purrs for as long as the hand stays. */
  private *petted(): Script {
    if (this.posture !== "lie") yield* this.toSit();
    yield* this.bliss(9000);
    this.boredUntil = this.clock + 9000;
  }
  private *bliss(ms: number): Script {
    let h = 200, away = 0;
    this.purr(true); this.shut = true;
    const gone = () => { const p = this.ptr; away = p && Math.abs(p.x - this.x) < 64 && p.y < 90 ? this.clock : away || this.clock; return this.clock - away > 700; };
    yield this.rest(ms, { look: "v", until: gone, each: (t) => { if (t > h) { h += 1300; this.puff("heart", 22 + this.rand() * 12, 58, -4 + this.rand() * 8, 15, 1400); } } });
    this.purr(false); this.shut = false;
    yield this.rest(500, { look: "v" });
  }

  /** The hunt: it notices the cursor, goes after it, wiggles, pounces and bats at it, then purrs beside it or gets bored. */
  private *hunt(): Script {
    this.say("pounce");
    const t0 = this.clock;
    let lostAt = 0;
    const px = () => (this.ptr ? this.ptr.x : this.x);
    const lost = () => { const p = this.ptr; if (p && p.y < ZONE * 1.35) { lostAt = 0; return false; } lostAt ||= this.clock; return this.clock - lostAt > 500; };
    this.puff("alert", 34, 66, 0, 4, 850);
    if (this.posture === "sit") yield this.rest(320);
    yield* this.toStand(true);
    for (let leaps = 0; leaps < 2 && this.clock - t0 < 11000;) {
      if (lost()) break;
      const gap = px() - this.x, d = Math.abs(gap);
      if (d > 14 && Math.sign(gap) !== this.dir) { yield* this.turnTo(Math.sign(gap) as 1 | -1, true); continue; }
      const goal = () => this.clampX(px() - this.dir * (REACH + 34)), togo = (goal() - this.x) * this.dir;
      if (togo > 170) yield* this.runTo(goal);
      else if (togo > 22) yield* this.walkTo(goal, V.trot);
      else {
        if (!leaps || (this.ptr && this.ptr.y > 30)) yield* this.leap(() => clamp(Math.abs(px() - this.x) - 30, 0, 96), () => clamp((this.ptr?.y ?? 20) - 24, 9, 46), leaps ? 1 : 3);
        else break;
        leaps++;
      }
    }
    yield* this.toSit();
    if (!lost()) {
      if ((px() - this.x) * this.dir < -20) { yield* this.turnTo(Math.sign(px() - this.x) as 1 | -1); yield* this.toSit(); }
      const n = 2 + Math.floor(this.rand() * 2);
      for (let i = 0; i < n; i++) { yield this.ahead(); yield this.frames("swat"); if (this.ptr && Math.abs(px() - this.x) > 110) break; }
      if (this.ptr && Math.abs(px() - this.x) < 80 && this.ptr.y < 90) { this.events.meow?.(); yield* this.bliss(8000); }
      else yield this.rest(1400);
    } else yield this.rest(1500, { look: "v" });
    this.boredUntil = this.clock + 13000 + this.rand() * 8000;
  }
}
type Kind = "idle" | "act" | "react" | "hunt" | "pet";
