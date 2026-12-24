// The pixel cat's mind (2026-12-24). Pure logic, no DOM: the stage calls tick() every animation frame with the time
// passed and where the cursor is, then draws whatever draw() lists, and the tail.
//
// How it moves:
// - The numbers (speeds, stride times, breaths, blinks, pauses) are real cats': see real.ts, with sources.
// - Every action is a script (a generator) that yields small steps: play these frames, idle for a while, walk there.
//   Every sequence declares the posture it starts and ends in (JOIN), and playing one from another posture throws, so a
//   cut between two unrelated drawings cannot happen; the tests run the cat for hours to prove it.
// - A new script takes over only at a step that can be left (idling, walking, a loop), then settles the cat on its
//   feet first, so reactions are quick but never snap.
// - A paw on the ground stays on its spot of ground, also when starting, stopping and changing gait.
// - Breathing, eyes, ears, head and tail run on their own clocks, whatever the body is doing.
// Distances are in art pixels, times in milliseconds, heights measured up from the floor.
import { PIXEL_BEHAVIOURS, type PixelBehaviour } from "./kinds.ts";
import { draw, pace, REAL, type Spread } from "./real.ts";
import { SHEET } from "./sheet.ts";
import { Tail, type TailMood } from "./tail.ts";

export type AnimName = keyof typeof SHEET.anims;
type Loop = "walk" | "trot" | "stalk" | "run" | "stand";
export type Posture = "stand" | "low" | "sit" | "lie" | "back" | "sleep" | "crouch" | "push" | "up" | "air" | "paw" | "run" | "stride"
  | "walk0" | "walk16" | "trot0" | "trot6" | "trot12" | "stalk0" | "stalk16";
export type PixelMove = PixelBehaviour | "run" | "stretch" | "stand" | "hop" | "swat";

/** The posture each sequence starts in and ends in. */
export const JOIN: Record<Exclude<AnimName, Loop>, [Posture, Posture]> = {
  sitDown: ["stand", "sit"], standUp: ["sit", "stand"], swat: ["sit", "sit"], yawn: ["sit", "sit"],
  groomIn: ["sit", "paw"], lick: ["paw", "paw"], rub: ["paw", "paw"], groomOut: ["paw", "sit"],
  lieDown: ["sit", "lie"], sitUp: ["lie", "sit"], lie: ["lie", "lie"], doze: ["lie", "sleep"], sleep: ["sleep", "sleep"], wake: ["sleep", "lie"],
  stretch: ["lie", "stand"], scramble: ["lie", "stand"], jolt: ["sleep", "stand"], rollIn: ["lie", "back"], roll: ["back", "back"], rollOut: ["back", "lie"],
  sink: ["stand", "low"], rise: ["low", "stand"], crouch: ["low", "crouch"], wiggle: ["crouch", "crouch"], launch: ["crouch", "push"], air: ["push", "air"], land: ["air", "stand"],
  hopUp: ["stand", "up"], hopAir: ["up", "air"], runIn: ["stand", "run"], runOut: ["run", "stand"], runTrot: ["run", "trot6"], trotRun: ["trot6", "run"], bolt0: ["walk0", "run"], bolt16: ["walk16", "run"], turn: ["stand", "stand"],
  walkIn: ["stand", "walk0"], walkOut0: ["walk0", "stand"], walkOut16: ["walk16", "stand"], walkTrot: ["walk0", "trot12"], trotWalk: ["trot0", "walk16"],
  stalkIn: ["low", "stalk0"], stalkOut0: ["stalk0", "low"], stalkOut16: ["stalk16", "low"],
};

export interface Pointer { x: number; y: number }
export type Glyph = "alert" | "z" | "heart" | "dust";
export interface Particle { kind: Glyph; x: number; y: number; vx: number; vy: number; age: number; life: number }
/** One sprite to draw: its number in the sheet, and an offset from the cat's place on the floor (y up is negative). */
export interface Cel { s: number; dy: number }
type Head = "f" | "v" | "u";     // ahead, at the viewer, up
export type MeowWhy = "startled" | "greeting" | "more";
export interface BrainEvents {
  /** Say something. Answers with how long the call lasts, so the mouth moves with it. */
  meow?: (why: MeowWhy) => number | void;
  purr?: (on: boolean) => void;
  behaviour?: (b: PixelMove) => void;
}

export const EDGE = 46;           // the cat's middle never gets closer to an edge than this
const REACH = 46;                 // how far ahead of its middle its front paws can bat
export const ZONE = 120;          // a cursor moving below this height is worth chasing
const G = REAL.gait, A = SHEET.anims;
/** The speeds the start, stop and change drawings were made for. Played at another rate they fit another speed. */
const AT = { walkIn: 38, walkOut: 38, walkTrot: [48, 100], trotWalk: [100, 44], stalk: 26 } as const;
/** How far a stop takes from each gait, and the frame of the gallop each way out starts from. */
const STOP = { walk: 16, trot: 77, soft: 131, hard: 16 }, OUT = { soft: 12 / 21, hard: 6 / 21, in: 18 / 21 };

/** One step of a script. `soft` steps can be left at any moment. */
interface Step { soft: boolean; tick(dt: number): boolean }
type Script = Generator<Step, void, void>;

const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const total = (n: AnimName) => A[n].ms.reduce((a, b) => a + b, 0);

export class Brain {
  x: number; dir: 1 | -1 = 1; lift = 0;
  posture: Posture = "stand";
  /** What the visitor would say it's doing. */
  doing: PixelMove = "stand";
  particles: Particle[] = [];
  readonly events: BrainEvents;
  readonly tail = new Tail("level");
  /** Where the tail joins the body, from the middle and above the floor. */
  joint = { x: A.stand.tx[0], y: A.stand.ty[0] };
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
  // legs: which gait and frame it's in the middle of, and how fast it's going
  private leg: { g: "walk" | "trot" | "stalk"; n: number } | null = null; private speed = 0;
  // the head: where it points, where it's turning, and what it would like to look at
  private head: Head = "f"; private headTo: Head = "f"; private headAt = -1e9; private wish: Head = "f"; private wishAt = 0;
  private gaze: Head = "f"; private gazeTill = 0;
  private headSet: "sit" | "stand" | null = null;
  // eyes, ears, mouth
  private blinkAt = 3000; private eyes = 0; private lid = 0; private lidTo = 0; private lidAt = 0; private slow: { at: number; hold: number } | null = null;
  private earAt = 5000; private ears = 0; private callAt = -1e9; private callMs = 0; private calledAt = -1e9;
  // breath and effort
  private breath = 0; private full = 0; private effort = 0;
  // the tail's own small life
  private flickAt = 4000; private flickTill = 0; private mood: TailMood = { pose: "level" }; private turning: number | null = null; private lastX: number; private lastLift = 0; private vel = [0, 0];
  // the cursor
  private ptr: Pointer | null = null; private ptrMoved = -1e9; private stroke = 0; private strokeAt = 0;
  private boredUntil = 2500; private purring = false;

  constructor(W: number, o: { rand?: () => number; events?: BrainEvents; enabled?: readonly PixelBehaviour[]; x?: number; enter?: boolean; auto?: boolean; reduced?: boolean } = {}) {
    this.W = W; this.rand = o.rand ?? Math.random; this.events = o.events ?? {}; this.enabled = o.enabled ?? PIXEL_BEHAVIOURS;
    this.auto = o.auto ?? true; this.reduced = o.reduced ?? false;
    this.x = o.x ?? W * 0.3;
    if (this.reduced) { this.posture = "sit"; this.x = clamp(this.x, EDGE, W - EDGE); this.doing = "sit"; this.mood = { pose: "sit" }; }
    // it strolls in from the edge, unless asked to start in place
    if (o.enter && !this.reduced) { this.x = -60; this.script = this.enterScene(); this.kind = "act"; } else this.script = this.life();
    this.lastX = this.x;
    this.idle(); this.tail.set(this.mood); this.tail.settle();
    this.blinkAt = 1500 + this.rand() * 5000; this.earAt = draw(REAL.ear.every, this.rand);
  }

  // ---- what the stage calls ----

  tick(dt: number, ptr: Pointer | null) {
    this.clock += dt;
    this.sense(ptr, dt);
    this.body(dt);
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
    this.swing(dt);
    for (const p of this.particles) { p.age += dt; p.x += (p.vx * dt) / 1000; p.y += (p.vy * dt) / 1000; }
    this.particles = this.particles.filter((p) => p.age < p.life);
  }
  draw(): readonly Cel[] { return this.cels; }

  /** Does something on request (the menu, the test page). */
  play(b: PixelMove) { if (!this.reduced) this.next = { run: () => this.act(b), kind: "act" }; }
  /** A click: it jumps out of its skin, meows and dashes to the far side. */
  poke() {
    this.call("startled");
    if (this.reduced) return;
    this.next = { run: () => this.startled(), kind: "react" };
  }
  resize(W: number) { this.W = W; if (this.kind !== "act" || this.x > 0) { this.x = clamp(this.x, Math.min(EDGE, W / 2), Math.max(W - EDGE, W / 2)); this.lastX = this.x; } }
  dispose() { this.purr(false); }

  // ---- senses ----

  /** Between two steps it can be interrupted anywhere but mid-leap or at full gallop: those finish landing or braking. */
  private grounded() { return !["push", "up", "air", "run"].includes(this.posture); }
  private take() {
    const n = this.next!;
    this.next = null; this.script.return(); this.step = null; this.lift = 0; this.purr(false); this.lidTo = 0; this.slow = null;
    this.script = n.run(); this.kind = n.kind;
  }
  private sense(ptr: Pointer | null, dt: number) {
    const was = this.ptr;
    this.ptr = ptr;
    if (!ptr || this.reduced) { this.stroke = 0; return; }
    // someone's back after a while: now and then it says hello
    if (!was && this.kind === "idle" && this.clock - this.ptrMoved > 25_000 && this.clock > 25_000 && this.headSet && this.rand() < 0.4) { this.gaze = "v"; this.gazeTill = this.clock + 3000; this.call("greeting"); }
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
  /** Where to look: up at a high cursor, at the viewer when it's behind, ahead otherwise. With nothing going on, its gaze
   *  rests somewhere for a while, then moves on. */
  private interest(): Head {
    const p = this.ptr;
    if (p && this.fresh(4000)) {
      const dx = (p.x - this.x) * this.dir, dy = p.y - 40;
      if (dx < -18) return "v";
      return dy > 24 && dy > dx * 0.45 ? "u" : "f";
    }
    if (this.clock > this.gazeTill) {
      const r = this.rand(); this.gaze = r < 0.48 ? "f" : r < 0.84 ? "v" : "u"; this.gazeTill = this.clock + draw(REAL.head.fix, this.rand);
      // a relaxed cat looking at you blinks slowly
      if (this.gaze === "v" && this.posture === "sit" && this.rand() < 0.35) this.slowBlink(500);
    }
    return this.gaze;
  }

  // ---- what never stops: breath, eyes, ears, mouth, tail ----

  private body(dt: number) {
    const c = this.clock, r = this.rand, B = REAL.breath;
    // breathing: faster after effort, slower asleep, and as long as the purr's two halves while purring
    if (this.posture === "run") this.effort = Math.min(1, this.effort + dt / 2600);
    else if (this.leg?.g === "trot") this.effort = Math.min(0.5, this.effort + dt / 9000);
    else this.effort *= Math.exp(-dt / B.recover);
    const perMin = this.purring ? B.purr : this.posture === "sleep" ? B.sleep : B.rest + (B.run - B.rest) * this.effort;
    this.breath = (this.breath + (dt * perMin) / 60_000) % 1;
    this.full = !this.reduced && this.breath > B.inhale * 0.5 && this.breath < B.inhale + (1 - B.inhale) * 0.45 ? 1 : 0;
    // lids: a blink drops fast and lifts slowly; drowsing and bliss lower them bit by bit
    if (this.lid !== this.lidTo && c - this.lidAt > 230) { this.lid += Math.sign(this.lidTo - this.lid); this.lidAt = c; }
    const k = REAL.blink; let e = 0, t = c - this.blinkAt;
    if (t >= 0) { e = t < k.down ? 1 : t < k.down + k.shut ? 2 : t < k.down + k.shut + k.up ? 1 : 0; if (t >= k.down + k.shut + k.up) this.blinkAt = c + draw(k.every, r); }
    if (this.slow) {
      const s = k.slow, one = s.half + s.gap; t = c - this.slow.at;
      if (t >= 0) {
        const u = t - s.halves * one;
        e = u < 0 ? (t % one < s.half ? 1 : 0) : u < 200 ? 1 : u < 200 + this.slow.hold ? 2 : u < 520 + this.slow.hold ? 1 : 0;
        this.blinkAt = Math.max(this.blinkAt, c + 1500);
        if (u >= 520 + this.slow.hold) this.slow = null;
      }
    }
    this.eyes = Math.max(this.lid, e);
    // ears
    t = c - this.earAt;
    if (this.reduced || t < 0) this.ears = 0;
    else { const f = REAL.ear.flick; this.ears = t < f * 0.25 ? 1 : t < f * 0.6 ? 2 : t < f ? 1 : 0; if (t >= f) this.earAt = c + (r() < 0.3 ? 90 : draw(REAL.ear.every, r)); }
  }
  /** Its whole bearing in the tail, the small flicks it makes when nothing's up, and the pull of the body's movement. */
  private swing(dt: number) {
    if (this.reduced || dt <= 0) return;
    const c = this.clock, s = dt / 1000;
    let m = this.mood;
    if (!m.amp) {
      if (c > this.flickAt) { this.flickTill = c + 500 + this.rand() * 1300; this.flickAt = c + 2500 + this.rand() * 9000; }
      if (c < this.flickTill) m = { ...m, amp: 24, hz: 1.1, tip: true };
    }
    this.tail.set(m);
    // speed as the tail feels it: smoothed, since the body moves in whole pixels
    const q = 1 - Math.exp(-dt / 70), vx = ((this.x - this.lastX) * this.dir) / s, vy = (this.lift - this.lastLift) / s, ox = this.vel[0], oy = this.vel[1];
    this.vel[0] += (clamp(vx, -400, 400) - ox) * q; this.vel[1] += (clamp(vy, -400, 400) - oy) * q; this.lastX = this.x; this.lastLift = this.lift;
    this.tail.step(dt, (this.vel[0] - ox) / s, (this.vel[1] - oy) / s, this.turning);
  }
  private slowBlink(wait = 0) { this.slow ??= { at: this.clock + wait, hold: draw(REAL.blink.slow.hold, this.rand) }; }
  private purr(on: boolean) { if (on !== this.purring) { this.purring = on; this.events.purr?.(on); } }
  /** Calls out, its mouth open for as long as the sound lasts. Cats are quiet: only a click gets an answer every time. */
  private call(why: MeowWhy) {
    if (this.clock < this.callAt + this.callMs + 150 || (why !== "startled" && this.clock - this.calledAt < REAL.voice.apart)) return false;
    this.callMs = this.events.meow?.(why) || 0; this.callAt = this.calledAt = this.clock;
    return true;
  }
  private puff(kind: Glyph, x: number, y: number, vx = 0, vy = 0, life = 700) { this.particles.push({ kind, x: this.x + x * this.dir, y, vx: vx * this.dir, vy, age: 0, life }); }

  // ---- drawing the body ----

  private show(name: AnimName, i: number) {
    const a = A[name];
    this.cels = [{ s: a.s[i], dy: 0 }]; this.joint.x = a.tx[i]; this.joint.y = a.ty[i];
    if (a.hb) this.headOn("stand", -a.hb[i]); else this.headSet = null;
  }
  /** The head, turning through its in-between drawings, with the eyes, ears and mouth as they are. */
  private headOn(set: "sit" | "stand", dy: number) {
    const H = SHEET.heads[set]; let s: number; this.headSet = set;
    if (this.head !== this.headTo) {
      const n = 3, k = Math.floor(((this.clock - this.headAt) / REAL.head.turn) * n);
      if (k >= n) { this.head = this.headTo; s = H[this.head][this.eyes]; }
      else { const ab = (this.head + this.headTo) as "fv", ba = (this.headTo + this.head) as "fv"; s = H[ab] ? H[ab][k] : H[ba][n - 1 - k]; }
    } else {
      const h = H[this.head], u = (this.clock - this.callAt) / (this.callMs || 1), mouth = u >= 0 && u < 0.85 && this.callMs ? (u < 0.08 || u > 0.66 ? 1 : 2) : 0;
      s = mouth && h[5] ? h[4 + mouth] : this.ears && !this.eyes && h[3] ? h[2 + this.ears] : h[this.eyes];
    }
    this.cels.push({ s, dy });
  }
  /** Turns the head, once it has wanted to for as long as noticing takes, and not twice in a moment. */
  private face(h: Head, now = false) {
    if (h !== this.wish) { this.wish = h; this.wishAt = this.clock; }
    if (this.head !== this.headTo || h === this.head) return;
    if (now || (this.clock - this.wishAt >= REAL.react.notice && this.clock - this.headAt > 420)) { this.headTo = h; this.headAt = this.clock; }
  }
  /** The body at rest in its posture. */
  private idle() {
    const f = this.full;
    if (this.posture === "sit") { const b = SHEET.sit; this.cels = [{ s: b.body[f], dy: 0 }]; this.joint.x = b.tx[f]; this.joint.y = b.ty[f]; this.headOn("sit", -f); }
    else if (this.posture === "lie") { this.show("lie", f); if (this.eyes) this.cels.push({ s: SHEET.lids[this.eyes - 1], dy: 0 }); else if (this.ears) this.cels[0].s = SHEET.ears.lie[f][this.ears - 1]; }
    else if (this.posture === "sleep") { this.show("sleep", f); if (this.ears) this.cels[0].s = SHEET.ears.sleep[f][this.ears - 1]; }
    else if (this.posture === "low") this.show("sink", A.sink.s.length - 1);
    else if (this.posture === "crouch") this.show("crouch", A.crouch.s.length - 1);
    else this.show("stand", f);
  }

  // ---- steps ----

  /** Plays a sequence once (or `loops` times), checking it joins on to the posture the cat is in. Each time a little
   *  faster or slower, as living things do, unless `exact`. */
  private frames(name: Exclude<AnimName, Loop>, o: { loops?: number; rate?: number; soft?: boolean; exact?: boolean; move?: (u: number) => number; lift?: (u: number) => number; travel?: number; at?: [number, () => void][] } = {}): Step {
    const [from, to] = JOIN[name];
    if (this.posture !== from) throw new Error(`cat: ${name} starts from ${from}, not ${this.posture}`);
    const { s: cel, ms, adv } = A[name], one = total(name), all = one * (o.loops ?? 1), x0 = this.x, rate = (o.rate ?? 1) * (o.exact || adv ? 1 : pace(this.rand));
    const cues = [...(o.at ?? [])], go = o.travel ?? 1;
    let t = 0;
    return {
      soft: o.soft ?? false,
      tick: (dt) => {
        t += dt * rate;
        const u = Math.min(1, t / all);
        while (cues.length && u >= cues[0][0]) cues.shift()![1]();
        if (o.move) this.x = x0 + this.dir * o.move(u);
        if (o.lift) this.lift = u < 1 ? o.lift(u) : 0;
        if (t >= all) {
          if (adv) this.x = x0 + this.dir * adv[adv.length - 1] * go;
          this.show(name, cel.length - 1); this.posture = to;
          if (name === "turn") { this.dir = -this.dir as 1 | -1; this.turning = null; this.tail.turned(); this.vel[0] *= -1; this.idle(); }
          return true;
        }
        let r = t % one, i = 0;
        while (r >= ms[i]) r -= ms[i++];
        if (adv) this.x = x0 + this.dir * adv[i] * go;
        if (name === "turn") this.turning = 0.5 - 0.5 * Math.cos(Math.PI * u);
        this.show(name, i);
        return false;
      },
    };
  }
  /** Rests in a posture for a while: breathing, blinking, looking about. */
  private rest(ms: number, o: { look?: Head | "ptr"; until?: () => boolean; each?: (t: number) => void } = {}): Step {
    let t = 0;
    return {
      soft: true,
      tick: (dt) => {
        t += dt; o.each?.(t);
        if (this.posture === "sit" || this.posture === "stand") this.face(!o.look || o.look === "ptr" ? this.interest() : o.look);
        this.idle();
        return t >= ms || !!o.until?.();
      },
    };
  }
  /** Looks straight ahead, breathes out and opens its eyes, which is how the painted sequences begin. */
  private ready(): Step {
    let t = 0;
    return { soft: false, tick: (dt) => {
      t += dt; if (this.posture === "sit" || this.posture === "stand" || this.posture === "low") this.face("f", true);
      this.idle(); const straight = this.head === "f" && this.headTo === "f";
      return (straight || this.headSet === null) && ((!this.full && !this.eyes) || t > 160);
    } };
  }

  /** Legs going round: `goal()` is where to stop, `v` the speed to reach. It ends on a frame from which the next
   *  sequence joins, once what's left is no more than stopping takes. */
  private cycle(g: "walk" | "trot" | "stalk", n0: number, goal: () => number, v: number, exits: readonly number[], stop: number, o: { soft?: boolean; hurry?: number; look?: boolean } = {}): Step {
    const N = A[g].s.length, step = g === "trot" ? 2 : 1, half = (exits.length > 1 ? N / 2 : N) * step * 0.5;
    let n = n0, ph = 0, first = true;
    this.leg = { g, n }; this.posture = "stride";
    return {
      soft: o.soft ?? true,
      tick: (dt) => {
        const gain = (o.hurry ?? 70) * (dt / 1000);
        this.speed += clamp(v - this.speed, -gain, gain);
        ph += (this.speed * dt) / 1000;
        const wall = () => (this.dir > 0 ? this.W - EDGE - this.x : this.x - EDGE);
        const out = () => { const w = wall(), left = Math.min((goal() - this.x) * this.dir, w > -40 ? w : 1e9); return exits.includes(n % N) && left - stop < half; };
        let done = first && out(); first = false;
        while (!done && ph >= step) { ph -= step; n++; this.x += this.dir * step; done = out(); }
        this.leg = { g, n: n % N };
        if (o.look !== false) this.face(this.interest());
        this.show(g, n % N);
        if (!done) return false;
        this.posture = `${g}${n % N}` as Posture; this.leg = null; return true;
      },
    };
  }
  /** Finishes the stride it's in, up to a frame it can leave from. */
  private finish(exits: readonly number[], v: number): Step { const l = this.leg!; this.speed = Math.max(this.speed, v * 0.7); return this.cycle(l.g, l.n, () => this.x, v, exits, 1e9, { soft: false, hurry: 500, look: false }); }

  /** Gallops: pushes up to speed, reaching further rather than stepping faster, then slows until it can stop. */
  private gallop(goal: () => number, from: number, end: "soft" | "hard"): Step {
    const vEnd = end === "soft" ? 112 : 84, tail = STOP[end] + 18; let ph = from;
    return {
      soft: false,
      tick: (dt) => {
        const s = dt / 1000, wall = this.dir > 0 ? this.W - EDGE - this.x : this.x - EDGE, left = Math.min((goal() - this.x) * this.dir, wall) - tail;
        const lim = Math.sqrt(vEnd * vEnd + 2 * G.brake * Math.max(0, left));
        this.speed = Math.max(Math.min(this.speed + G.accel * s, G.gallop.max, lim), Math.min(vEnd, this.speed), this.speed - G.brake * 1.6 * s);
        const was = ph; ph += dt / G.gallop.stride(this.speed); this.x += this.dir * this.speed * s;
        const L = A.run.s.length, k = OUT[end], hit = Math.floor(ph - k) > Math.floor(was - k);
        this.show("run", Math.floor((hit ? k : ph % 1) * L + 1e-6) % L);
        return (left <= 0 && this.speed <= vEnd + 12 && hit) || wall < -6;
      },
    };
  }

  // ---- scripts made of steps ----

  private carry(m: TailMood) { this.mood = m; }
  /** Its bearing for the posture it's in. */
  private bearing() {
    const r = this.rand();
    if (this.posture === "sit") this.carry(r < 0.6 ? { pose: "sit" } : { pose: "floor" });
    else if (this.posture === "lie") this.carry(r < 0.5 ? { pose: "tuck", yaw: 2.7 } : { pose: "floor" });
    else this.carry({ pose: "level" });
  }

  /** Back on its feet from wherever it is, by the shortest painted route. */
  private *toStand(rate = 1): Script {
    const q = rate > 1;
    if (this.leg) yield this.finish(this.leg.g === "trot" ? [0] : [0, 16], this.leg.g === "trot" ? 110 : this.leg.g === "stalk" ? 32 : q ? 70 : 46);
    if (this.posture === "trot6" || this.posture === "trot12") yield this.cycle("trot", this.posture === "trot6" ? 6 : 12, () => this.x, 110, [0], 1e9, { soft: false, hurry: 200, look: false });
    if (this.posture === "trot0") { yield this.frames("trotWalk", { rate: Math.min(1.3, Math.max(rate, this.speed / AT.trotWalk[0])) }); this.speed = AT.trotWalk[1]; }
    if (this.posture === "walk0" || this.posture === "walk16") yield this.frames(this.posture === "walk0" ? "walkOut0" : "walkOut16", { rate: Math.min(1.7, Math.max(rate, clamp(this.speed / AT.walkOut, 0.8, 1.6))) });
    if (this.posture === "stalk0" || this.posture === "stalk16") yield this.frames(this.posture === "stalk0" ? "stalkOut0" : "stalkOut16", { rate });
    this.speed = 0;
    if (this.posture === "back") yield this.frames("rollOut", { rate });
    if (rate > 2 && (this.posture === "sleep" || this.posture === "lie")) { yield this.frames(this.posture === "sleep" ? "jolt" : "scramble"); return; }
    if (this.posture === "sleep") yield this.frames("wake", { rate: rate * 1.2 });
    if (this.posture === "lie") { yield this.ready(); yield this.frames("sitUp", { rate }); }
    if (this.posture === "paw") yield this.frames("groomOut", { rate });
    if (this.posture === "sit") { yield this.ready(); this.carry({ pose: "level" }); yield this.frames("standUp", { rate }); }
    if (this.posture === "crouch") { yield this.frames("launch", { exact: true }); yield* this.fly("air", 5, 0); }
    if (this.posture === "low") yield this.frames("rise", { rate });
  }
  private *toSit(): Script {
    if (this.posture === "back") yield this.frames("rollOut");
    if (this.posture === "sleep") yield this.frames("wake");
    if (this.posture === "lie") { yield this.ready(); yield this.frames("sitUp"); this.bearing(); }
    else if (this.posture === "paw") yield this.frames("groomOut");
    if (this.posture !== "sit") { yield* this.toStand(); yield this.ready(); this.carry(this.rand() < 0.6 ? { pose: "sit" } : { pose: "floor" }); yield this.frames("sitDown"); }
  }
  private *toLie(): Script {
    if (this.posture === "back") yield this.frames("rollOut");
    if (this.posture === "sleep") yield this.frames("wake");
    if (this.posture !== "lie") { yield* this.toSit(); yield this.ready(); this.carry(this.rand() < 0.5 ? { pose: "tuck", yaw: 2.7 } : { pose: "floor" }); yield this.frames("lieDown"); }
  }
  /** Turns round, the head looking first. */
  private *turnTo(dir: 1 | -1, rate = 1): Script {
    if (dir === this.dir) return;
    yield* this.toStand(rate);
    if (rate === 1) yield this.rest(260, { look: "v" });
    yield this.ready(); yield this.frames("turn", { rate });
  }
  /** On foot to `goal()`: from standing to a walk, up to a trot if it's in a hurry and there's room, and down again. */
  private *walkTo(goal: () => number, o: { v?: number; trot?: boolean; tail?: TailMood } = {}): Script {
    const v = o.v ?? clamp(G.walk.mid * pace(this.rand), G.walk.min, G.walk.max), left = () => Math.min((goal() - this.x) * this.dir, this.dir > 0 ? this.W - EDGE - this.x : this.x - EDGE);
    yield* this.turnTo(goal() > this.x ? 1 : -1, o.trot ? 1.35 : 1); yield* this.toStand(o.trot ? 1.35 : 1);
    this.carry(o.tail ?? { pose: "level", hz: 1.15, amp: 7 });
    const r = clamp((o.trot ? 48 : v) / AT.walkIn, 0.8, 1.5);
    yield this.frames("walkIn", { rate: r }); this.speed = AT.walkIn * r;
    if (o.trot && left() > 250) {
      yield this.cycle("walk", 0, () => this.x, 48, [0], 1e9);
      yield this.frames("walkTrot", { rate: this.speed / AT.walkTrot[0] }); this.speed = AT.walkTrot[1] * (this.speed / AT.walkTrot[0]);
      yield* this.trotOn(goal, 12);
    } else yield this.cycle("walk", 0, goal, v, [0, 16], STOP.walk);
    yield* this.toStand(); this.carry({ pose: "level" });
  }
  private *trotOn(goal: () => number, n: number): Script { yield this.cycle("trot", n, goal, G.trot, [0], STOP.trot, { hurry: 160 }); }
  private *runTo(goal: () => number, rate = 1.5): Script {
    const way = goal() > this.x ? 1 : -1, room = () => (this.dir > 0 ? this.W - EDGE - this.x : this.x - EDGE);
    this.carry({ pose: "stream", hz: 3.3, amp: 7 });
    // already on the move that way: straight into the gallop, from the next step it can be done from
    const moving = this.leg && this.leg.g !== "stalk" && way === this.dir && room() > 150; let from = OUT.in;
    if (moving) {
      const trot = this.leg!.g === "trot";
      yield this.finish(trot ? [6] : [0, 16], trot ? 120 : 70);
      const name = trot ? "trotRun" as const : this.posture === "walk0" ? "bolt0" as const : "bolt16" as const, T = total(name) / 1000, v0 = this.speed;
      yield this.frames(name, { exact: true, move: (u) => v0 * T * u + 0.5 * G.accel * (T * u) ** 2 }); this.speed = v0 + G.accel * T;
      if (trot) from = OUT.soft;
    } else {
      yield* this.turnTo(way, rate); yield* this.toStand(rate); yield this.ready(); this.carry({ pose: "stream", hz: 3.3, amp: 7 });
      // the push off: from nothing to 1.6 m/s in a fifth of a second
      const T = total("runIn") / 1000;
      yield this.frames("runIn", { exact: true, move: (u) => 0.5 * G.accel * (T * u) ** 2 }); this.speed = G.accel * T;
    }
    const far = Math.min((goal() - this.x) * this.dir, room()), end = far > 280 ? "soft" as const : "hard" as const;
    yield this.gallop(goal, from, end);
    const v = this.speed;
    if (end === "soft" && this.posture === "run" && v > 60) {
      const t = total("runTrot") / 1000; this.carry({ pose: "level", hz: 2, amp: 7 });
      yield this.frames("runTrot", { exact: true, move: (u) => v * t * u }); this.speed = v;
      yield* this.trotOn(() => this.x, 6); yield* this.toStand();
    } else {
      const t = total("runOut") / 1000, dust = () => { for (let i = 0; i < 3; i++) this.puff("dust", 26 - i * 9, 1 + this.rand() * 2, -18 + this.rand() * 26, 10 + this.rand() * 10, 340 + i * 60); };
      yield this.frames("runOut", { exact: true, move: (u) => v * t * 0.38 * (1 - (1 - u) ** 2.63), at: [[0.02, dust]] });
    }
    this.speed = 0; this.carry({ pose: "level" });
  }
  /** Through the air by gravity alone, `d` px along and `h` px up, and down on the forepaws. */
  private *fly(name: "air" | "hopAir", h: number, vx: number): Script {
    const T = 2 * Math.sqrt((2 * h) / REAL.jump.g);
    this.carry({ pose: "air" });
    yield this.frames(name, { exact: true, rate: total(name) / 1000 / T, move: (u) => vx * T * u, lift: (u) => 4 * h * u * (1 - u) });
    this.carry({ pose: "level" });
    yield this.frames("land", { rate: name === "hopAir" ? 1.7 : 1, travel: (vx * 0.1) / 16, at: h > 8 ? [[0, () => { this.puff("dust", 26, 1, 16, 8, 320); }], [0.28, () => { this.puff("dust", -14, 1, -18, 8, 320); }]] : [] });
  }
  /** Coils, wiggles, springs `d` ahead and `h` high. */
  private *leap(d: () => number, h: () => number, wiggles: number): Script {
    if (this.posture !== "low") { yield* this.toStand(1.4); yield this.ready(); yield this.frames("sink"); }
    this.carry({ pose: "low", hz: 2.2, amp: 30, tip: true });
    yield this.frames("crouch");
    for (let i = 0; i < wiggles; i++) yield this.frames("wiggle");
    const Hh = h(), T = 2 * Math.sqrt((2 * Hh) / REAL.jump.g), D = Math.max(0, Math.min(d(), this.dir > 0 ? this.W - EDGE - this.x : this.x - EDGE)), t = total("launch") / 1000, vx = D / (t / 2 + T + 0.1);
    yield this.frames("launch", { exact: true, move: (u) => (vx * t * u * u) / 2 });
    yield* this.fly("air", Hh, vx);
  }
  private clampX(x: number) { return clamp(x, EDGE, Math.max(EDGE, this.W - EDGE)); }
  private some(d: Spread) { return draw(d, this.rand); }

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
    // tail up: it's coming to say hello
    yield* this.walkTo(() => clamp(this.W * 0.22, EDGE + 20, 260), { v: G.walk.max, tail: { pose: "up", hz: 0.8, amp: 6 } });
    this.kind = "idle"; yield* this.toSit(); this.slowBlink(900); yield this.rest(3200, { look: "v" });
  }
  private say(b: PixelMove) { this.doing = b; this.last = b; this.events.behaviour?.(b); }

  private *act(b: PixelMove): Script {
    const r = this.rand, R = REAL.rest;
    this.say(b);
    switch (b) {
      case "walk": {
        // toward the side with more room, most of the time
        const right = this.x < this.W / 2 ? r() < 0.75 : r() < 0.25, to = this.clampX(this.x + (right ? 1 : -1) * (80 + r() * 240));
        const goal = Math.abs(to - this.x) > 50 ? to : this.clampX(this.x + (right ? -1 : 1) * 140);
        yield* this.walkTo(() => goal, { trot: Math.abs(goal - this.x) > 260 && r() < 0.5 }); yield this.rest(this.some(R.stand)); return;
      }
      case "stand": yield* this.toStand(); yield this.rest(this.some(R.stand) + 600); return;
      case "sit": yield* this.toSit(); this.bearing(); yield this.rest(this.some(R.sit)); return;
      case "swish": {
        yield* this.toSit();
        // swings come in bursts, not like a pendulum
        for (let i = 0, n = 2 + Math.floor(r() * 2); i < n; i++) { this.carry({ pose: "sit", hz: 0.7 + r() * 0.6, amp: 24 + r() * 14 }); yield this.rest(1500 + r() * 1700); this.carry({ pose: "sit" }); yield this.rest(400 + r() * 700); }
        return;
      }
      case "look": {
        yield* this.toSit(); let h: Head = "f";
        for (let i = 0, n = 3 + Math.floor(r() * 3); i < n; i++) { const o = (["f", "v", "u"] as const).filter((q) => q !== h); h = o[Math.floor(r() * 2) % 2]; yield this.rest(clamp(this.some(REAL.head.fix) * 0.6, 650, 3500), { look: h }); }
        yield this.rest(500, { look: "f" }); return;
      }
      case "loaf": yield* this.toLie(); yield this.rest(this.some(R.loaf)); return;
      case "yawn": yield* this.toSit(); yield this.ready(); yield this.frames("yawn"); yield this.rest(this.some(R.after)); return;
      case "groom": yield* this.groom(Math.round(this.some(REAL.groom.rounds))); return;
      case "sleep": {
        // sleepy first: often a yawn, then the eyes get heavy
        if (r() < 0.45) { yield* this.toSit(); yield this.ready(); yield this.frames("yawn"); yield this.rest(500 + r() * 700); }
        yield* this.toLie(); if (this.mood.pose !== "tuck") this.carry({ pose: "tuck", yaw: 2.7 });
        yield this.rest(1200 + r() * 1200); this.lidTo = 1; yield this.rest(1500 + r() * 1800); this.lidTo = 0; yield this.rest(500 + r() * 600);
        yield this.frames("doze"); this.lid = this.lidTo = 0; let z = 1200;
        // one z for every other breath
        yield this.rest(this.some(R.nap), { each: (t) => { if (t > z) { z += (2 * 60_000) / REAL.breath.sleep; this.puff("z", 40, 42, 5, 11, 2300); } } });
        yield this.frames("wake"); this.slowBlink(200); yield this.rest(900 + r() * 1200); yield* this.act("stretch");
        // cats wash after a nap
        if (r() < 0.4) yield* this.groom(1);
        return;
      }
      case "stretch": yield* this.toLie(); yield this.ready(); this.carry({ pose: "arch" }); yield this.frames("stretch", { at: [[0.72, () => this.carry({ pose: "level" })]] }); yield this.rest(this.some(R.after)); return;
      case "roll": {
        yield* this.toLie(); yield this.ready(); this.carry({ pose: "floor", hz: 1.3, amp: 26, tip: true });
        yield this.frames("rollIn"); for (let i = 0, n = 2 + Math.floor(r() * 3); i < n; i++) yield this.frames("roll"); yield this.frames("rollOut"); this.bearing(); yield this.rest(this.some(R.after)); return;
      }
      case "pounce": {
        const room = () => (this.dir > 0 ? this.W - EDGE - this.x : this.x - EDGE);
        if (room() < 150) yield* this.turnTo(-this.dir as 1 | -1);
        // something moved in the grass: it freezes, creeps, freezes again, springs
        yield* this.toStand(); yield this.ready(); this.carry({ pose: "low", hz: 1.7, amp: 20, tip: true }); yield this.frames("sink"); yield this.rest(400 + r() * 700);
        if (room() > 170 && r() < 0.7) { const to = this.x + this.dir * (34 + r() * 40); yield* this.stalkTo(() => to); yield this.rest(300 + r() * 800); }
        const d = 62 + r() * 40, h = 14 + r() * 12;
        yield* this.leap(() => d, () => h, Math.round(this.some(REAL.jump.wiggle))); yield this.rest(this.some(R.stand)); return;
      }
      case "play": case "swat": {
        yield* this.toSit(); this.carry({ pose: "floor", hz: 1.7, amp: 26, tip: true }); yield this.ready();
        for (let i = 0, n = 2 + Math.floor(r() * 3); i < n; i++) { yield this.frames("swat", { rate: 0.95 + r() * 0.35 }); if (r() < 0.35) { yield this.rest(300 + r() * 600, { look: "f" }); yield this.ready(); } }
        this.bearing(); yield this.rest(this.some(R.after)); return;
      }
      case "hop": yield* this.toStand(1.4); yield this.ready(); yield this.frames("hopUp", { exact: true }); yield* this.fly("hopAir", 15, 0); return;
      case "run": yield* this.runTo(() => (this.x < this.W / 2 ? this.W - EDGE : EDGE)); yield this.rest(this.some(R.stand)); return;
    }
  }
  /** Paw licked a few times, face wiped with it, over again, stopping now and then. */
  private *groom(rounds: number): Script {
    const g = REAL.groom, r = this.rand;
    yield* this.toSit(); this.carry({ pose: "floor" }); yield this.ready(); yield this.frames("groomIn");
    for (let i = 0; i < rounds; i++) {
      for (let k = 0, n = Math.round(this.some(g.licks)); k < n; k++) yield this.frames("lick");
      for (let k = 0, n = Math.round(this.some(g.wipes)); k < n; k++) yield this.frames("rub");
      if (i < rounds - 1 && r() < 0.35) { yield this.frames("groomOut"); yield this.rest(this.some(g.pause)); yield this.ready(); yield this.frames("groomIn"); }
    }
    for (let k = 0; k < 2; k++) yield this.frames("lick");
    yield this.frames("groomOut"); yield this.rest(this.some(REAL.rest.after));
  }
  /** Creeps forward, belly low. From and to the low stance. */
  private *stalkTo(goal: () => number): Script {
    if (this.posture !== "low") return;
    yield this.frames("stalkIn"); this.speed = AT.stalk;
    yield this.cycle("stalk", 0, goal, G.stalk, [0, 16], STOP.walk, { look: false });
    yield this.frames((this.posture as Posture) === "stalk0" ? "stalkOut0" : "stalkOut16"); this.speed = 0;
  }

  private *startled(): Script {
    this.say("run");
    this.particles = [];
    this.puff("alert", 34, 66, 0, 4, 1100);
    this.carry({ pose: "puff" });
    const room = this.dir > 0 ? this.W - EDGE - this.x : this.x - EDGE;
    // caught walking or trotting with room ahead it just bolts; otherwise it goes straight up first
    if (this.leg && this.leg.g !== "stalk" && room > 260) { const to = this.x + this.dir * Math.min(room, 520); yield* this.runTo(() => to); }
    else {
      yield* this.toStand(2.6); this.carry({ pose: "puff" }); yield this.ready();
      yield this.frames("hopUp", { exact: true }); yield* this.fly("hopAir", 21, 0);
      const to = this.clampX(this.x < this.W / 2 ? this.x + 480 : this.x - 480); yield* this.runTo(() => to, 1.7);
    }
    this.boredUntil = this.clock + 6000;
    // safe: it turns its head to see what that was, then sits down
    yield this.rest(900, { look: "v" }); yield* this.toSit(); yield this.rest(2200, { look: "v" });
  }

  /** Stroked: it sits, shuts its eyes and purrs for as long as the hand stays. */
  private *petted(): Script {
    if (this.posture !== "lie") yield* this.toSit();
    yield* this.bliss(30_000);
    this.boredUntil = this.clock + 9000;
    // now and then it asks for more
    if (this.posture === "sit" && this.rand() < 0.5 && this.call("more")) yield this.rest(1600, { look: "v" });
  }
  private *bliss(ms: number): Script {
    let h = 900, away = 0, on = false;
    if (this.posture === "sit") this.carry({ pose: "sit", hz: 0.45, amp: 9, tip: true });
    this.lidTo = 2;
    const gone = () => { const p = this.ptr; away = p && Math.abs(p.x - this.x) < 64 && p.y < 90 ? this.clock : away || this.clock; return this.clock - away > 1100; };
    yield this.rest(ms, { look: "v", until: gone, each: (t) => {
      if (!on && t > 450) { on = true; this.purr(true); }        // the eyes close, then the motor starts
      if (t > h) { h += 1500 + this.rand() * 900; this.puff("heart", 22 + this.rand() * 12, 58, -4 + this.rand() * 8, 15, 1400); }
    } });
    this.purr(false); this.lidTo = 0;
    yield this.rest(900, { look: "v" });
  }

  /** The hunt: it notices the cursor, watches it, closes in, creeps, wiggles, pounces and bats at it, all in silence. */
  private *hunt(): Script {
    this.say("pounce");
    const t0 = this.clock, r = this.rand;
    let lostAt = 0;
    const at = () => (this.ptr ? this.ptr.x : this.x);
    const lost = () => { const p = this.ptr; if (p && p.y < ZONE * 1.35) { lostAt = 0; return false; } lostAt ||= this.clock; return this.clock - lostAt > 500; };
    const side = () => Math.sign(at() - this.x) as 1 | -1, off = () => Math.abs(at() - this.x) > 14 && side() !== this.dir;
    this.puff("alert", 34, 66, 0, 4, 850);
    // the ears go first, then the head; the body holds still
    this.earAt = this.clock; this.carry({ pose: this.posture === "sit" ? "floor" : "low", hz: 1.7, amp: 22, tip: true });
    if (this.posture === "sit" || this.posture === "stand") yield this.rest(420 + r() * 380);
    yield* this.toStand(1.4);
    for (let leaps = 0; leaps < 2 && this.clock - t0 < 14000;) {
      if (lost()) break;
      if (off()) { yield* this.turnTo(side(), 1.45); continue; }
      const goal = () => this.clampX(at() - this.dir * (REACH + 34)), togo = () => (goal() - this.x) * this.dir;
      if (togo() > 420) yield* this.runTo(() => goal() - this.dir * 90);
      else if (togo() > 120) yield* this.walkTo(() => goal() - this.dir * 50, { v: G.walk.max, trot: true, tail: { pose: "low", hz: 1.7, amp: 14 } });
      else {
        if (this.posture !== "low") { this.carry({ pose: "low", hz: 1.7, amp: 22, tip: true }); yield this.ready(); yield this.frames("sink", { rate: 1.2 }); }
        if (togo() > 24) { yield* this.stalkTo(goal); if (off()) continue; yield this.rest(180 + r() * 420); }
        if (togo() > 40 || lost() || off()) continue;
        if (leaps && !(this.ptr && this.ptr.y > 30)) break;
        yield* this.leap(() => clamp(Math.abs(at() - this.x) - 30, 0, 110), () => clamp((this.ptr?.y ?? 20) - 24, 9, 46), leaps ? 1 : Math.round(this.some(REAL.jump.wiggle)));
        leaps++;
      }
    }
    if (this.posture === "low") yield this.frames("rise");
    if (!lost() && (at() - this.x) * this.dir < -20) yield* this.turnTo(side());
    yield* this.toSit();
    if (!lost()) {
      this.carry({ pose: "floor", hz: 1.8, amp: 26, tip: true });
      const n = 2 + Math.floor(r() * 3);
      for (let i = 0; i < n; i++) { yield this.ready(); yield this.frames("swat", { rate: 1 + r() * 0.35 }); if (this.ptr && Math.abs(at() - this.x) > 110) break; }
      if (this.ptr && Math.abs(at() - this.x) < 80 && this.ptr.y < 90) yield* this.bliss(8000);
      else yield this.rest(1400);
    } else yield this.rest(1500, { look: "v" });
    this.bearing();
    this.boredUntil = this.clock + 13000 + r() * 8000;
  }
}
type Kind = "idle" | "act" | "react" | "hunt" | "pet";
