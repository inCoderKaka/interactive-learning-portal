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
// - It can also stand on things on the page (world.ts). What it stands on is its ground: `base` is that ground's height, it
//   moves with it, and everything it does stays between its edges. Getting on, across and off again is climb.
// Distances are in art pixels, times in milliseconds, heights measured up from the floor.
import { PIXEL_BEHAVIOURS, type PixelBehaviour } from "./kinds.ts";
import { draw, pace, REAL, type Spread } from "./real.ts";
import { SHEET } from "./sheet.ts";
import { Tail, type TailMood } from "./tail.ts";
import { room, spring, way, type Place, type Touch, type Way, type World } from "./world.ts";

export type AnimName = keyof typeof SHEET.anims;
type Loop = "walk" | "trot" | "stalk" | "run" | "stand" | "pitch";
export type Posture = "stand" | "low" | "sit" | "lie" | "back" | "sleep" | "crouch" | "push" | "up" | "air" | "sprung" | "dive" | "nose" | "hook" | "rear" | "paw" | "run" | "stride"
  | "walk0" | "walk16" | "trot0" | "trot6" | "trot12" | "stalk0" | "stalk16";
export type PixelMove = PixelBehaviour | "run" | "stretch" | "stand" | "hop" | "swat" | "climb";

/** The posture each sequence starts in and ends in. */
export const JOIN: Record<Exclude<AnimName, Loop>, [Posture, Posture]> = {
  sitDown: ["stand", "sit"], standUp: ["sit", "stand"], swat: ["sit", "sit"], yawn: ["sit", "sit"],
  groomIn: ["sit", "paw"], lick: ["paw", "paw"], rub: ["paw", "paw"], groomOut: ["paw", "sit"],
  lieDown: ["sit", "lie"], sitUp: ["lie", "sit"], lie: ["lie", "lie"], doze: ["lie", "sleep"], sleep: ["sleep", "sleep"], wake: ["sleep", "lie"],
  stretch: ["lie", "stand"], scramble: ["lie", "stand"], jolt: ["sleep", "stand"], rollIn: ["lie", "back"], roll: ["back", "back"], rollOut: ["back", "lie"],
  sink: ["stand", "low"], rise: ["low", "stand"], crouch: ["low", "crouch"], wiggle: ["crouch", "crouch"], launch: ["crouch", "push"], air: ["push", "air"], land: ["air", "stand"],
  spring: ["crouch", "sprung"], dip: ["low", "dive"], plop: ["nose", "stand"], hang: ["hook", "hook"], haul: ["hook", "stand"],
  rearUp: ["low", "rear"], scratch: ["rear", "rear"], rearDown: ["rear", "low"],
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
  /** Height of what it stands on, and what that is (null: the floor). `lift` is how far above it the cat is. */
  base = 0; on: Place | null = null;
  /** Nothing of the cat shows below this height: it's inside something. */
  clip: number | null = null;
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
  /** Whether it jumps on things, when there are any. */
  climbs = true; world: World | null;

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
  private ptr: Pointer | null = null; private ptrMoved = -1e9; private stroke = 0; private rushed = 0; private tease = 0; private strokeAt = 0;
  private boredUntil = 2500; private purring = false;
  // getting about on things: whether a script has it in the air, a fall when its ground is gone, how long it has been near the top
  private flying = false; /** how far the tail may hang below its paws */ slack = 0; private falling: { v: number } | null = null; private high = 0; private stays = 0; private been: string[] = []; private climbAt = 9000;

  constructor(W: number, o: { rand?: () => number; events?: BrainEvents; enabled?: readonly PixelBehaviour[]; x?: number; enter?: boolean; auto?: boolean; reduced?: boolean; climbs?: boolean; world?: World | null } = {}) {
    this.W = W; this.rand = o.rand ?? Math.random; this.events = o.events ?? {}; this.enabled = o.enabled ?? PIXEL_BEHAVIOURS;
    this.auto = o.auto ?? true; this.reduced = o.reduced ?? false; this.climbs = o.climbs ?? true; this.world = o.world ?? null; this.base = this.world?.floor() ?? 0;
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
    this.ride(dt);
    this.sense(ptr && { x: ptr.x, y: ptr.y - this.base }, dt);
    this.body(dt);
    if (this.next && (this.step ? this.step.soft : this.grounded())) this.take();
    let guard = 0;
    let left = dt;
    // nothing under it: whatever it was doing is over in a quarter of a second
    if (this.falling && this.next?.kind === "react" && this.step && this.grounded()) { if ((this.rushed += dt) > 250 || this.leg) this.take(); else left = dt * 4; } else this.rushed = 0;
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
  resize(W: number) { this.W = W; if (!this.on && !this.flying && (this.kind !== "act" || this.x > 0)) { this.x = clamp(this.x, Math.min(EDGE, W / 2), Math.max(W - EDGE, W / 2)); this.lastX = this.x; } }
  dispose() { this.purr(false); }

  // ---- senses ----

  /** Between two steps it can be interrupted anywhere but mid-leap or at full gallop: those finish landing or braking. */
  private grounded() { return !["push", "up", "air", "run", "sprung", "dive", "nose", "hook"].includes(this.posture); }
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
    // up on something, it lets a cursor on the floor go for a second or two, then it can't
    if (this.on && !over && moved > 1.5 && ptr.y + this.base - (this.world?.floor() ?? 0) < ZONE) this.tease += Math.min(dt, 50); else this.tease = Math.max(0, this.tease - dt * 0.25);
    if (this.tease > 900 && this.kind === "idle" && !this.falling && this.clock > this.boredUntil) { this.tease = 0; this.next = { run: () => this.after(), kind: "hunt" }; return; }
    // a cursor moving about near the floor is a mouse
    if (this.kind === "idle" && !over && !this.falling && this.clock > this.boredUntil && ptr.y < ZONE && (!this.on || (ptr.y > -8 && ptr.x > this.on.x0 - 40 && ptr.x < this.on.x1 + 40)) && this.clock - this.ptrMoved < 120 && moved > 1.5 && this.posture !== "sleep") this.next = { run: () => this.hunt(), kind: "hunt" };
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
    this.slack += clamp((m.pose === "drape" || !this.grounded() || this.falling ? 60 : 0) - this.slack, -0.14 * dt, 0.2 * dt);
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
  private puff(kind: Glyph, x: number, y: number, vx = 0, vy = 0, life = 700) { this.particles.push({ kind, x: this.x + x * this.dir, y: this.base + y, vx: vx * this.dir, vy, age: 0, life }); }

  // ---- drawing the body ----

  private show(name: AnimName, i: number) {
    const a = A[name];
    const up = a.up?.[i] ?? 0;
    this.cels = [{ s: a.s[i], dy: up }]; this.joint.x = a.tx[i]; this.joint.y = a.ty[i] - up;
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
        const wall = () => (this.dir > 0 ? this.hi - this.x : this.x - this.lo);
        const out = () => { const w = wall(), left = Math.min((goal() - this.x) * this.dir, w > -40 ? w : 1e9); return exits.includes(n % N) && (left - stop < half || (!!this.on && w - stop < half * 2)); };   // on a ledge the last stride ends before the edge, not past it
        let done = first && out(); first = false;
        while (!done && ph >= step) { ph -= step; n++; this.x += this.dir * step; done = out(); if (this.on && n % (N / 4) === 0) this.touch("step", this.x + this.dir * ((n / (N / 4)) % 2 ? 24 : -20)); }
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
        const s = dt / 1000, wall = this.dir > 0 ? this.hi - this.x : this.x - this.lo, left = Math.min((goal() - this.x) * this.dir, wall) - tail;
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
  /** Whether its tail can hang down the front of what it's on: not into something, and not over anything written. */
  private drapes() { const o = this.on, x = this.x - this.dir * 22; return !!o && o.clip === undefined && (this.world?.bare?.(x - 14, x + 14, this.base - 34, this.base) ?? true); }
  /** Its bearing for the posture it's in. */
  private bearing() {
    const r = this.rand();
    if (this.posture === "sit") this.carry(this.drapes() && r < 0.5 ? { pose: "drape", hz: 0.5, amp: 12 } : r < 0.6 ? { pose: "sit" } : { pose: "floor" });
    else if (this.posture === "lie") this.carry(this.drapes() && r < 0.6 ? { pose: "drape", hz: 0.45, amp: 14 } : r < 0.5 ? { pose: "tuck", yaw: 2.7 } : { pose: "floor" });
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
    if (this.on && Math.abs(goal() - this.x) < 36) return;   // a step or two is the least it can walk
    const v = o.v ?? clamp(G.walk.mid * pace(this.rand), G.walk.min, G.walk.max), left = () => Math.min((goal() - this.x) * this.dir, this.dir > 0 ? this.hi - this.x : this.x - this.lo);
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
    const way = goal() > this.x ? 1 : -1, room = () => (this.dir > 0 ? this.hi - this.x : this.x - this.lo);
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
    const Hh = h(), T = 2 * Math.sqrt((2 * Hh) / REAL.jump.g), D = Math.max(0, Math.min(d(), this.dir > 0 ? this.hi - this.x : this.x - this.lo)), t = total("launch") / 1000, vx = D / (t / 2 + T + 0.1);
    yield this.frames("launch", { exact: true, move: (u) => (vx * t * u * u) / 2 });
    yield* this.fly("air", Hh, vx);
  }
  private clampX(x: number) { return clamp(x, this.lo, this.hi); }
  /** The ends of the ground it's on, for its middle. */
  private get lo() { return this.on ? room(this.on)[0] : EDGE; }
  private get hi() { return this.on ? room(this.on)[1] : Math.max(EDGE, this.W - EDGE); }
  /** No shadow under it: it's on something round, or its ground is falling away. */
  get airy() { return this.on?.kind === "planet" || this.on?.kind === "letters" || !!this.falling; }
  private get g() { return REAL.jump.g * (this.world?.g ?? 1); }
  private some(d: Spread) { return draw(d, this.rand); }

  /** Its own life: one thing after another, equal chances, never the same thing twice in a row. */
  private *life(): Script {
    this.kind = "idle";
    if (this.reduced || !this.auto) { for (;;) yield this.rest(1000); }
    for (;;) {
      if (this.on) {
        // a planet that has drifted under something written is no place to stay
        if (this.on.kind === "planet" && !this.world!.places().some((p) => p.id === this.on!.id)) this.stays = 0;
        if (this.stays-- > 0) yield* this.act(this.pick()); else yield* this.moveOn(); }
      else if (this.wants()) yield* this.act("climb");
      else yield* this.act(this.pick());
    }
  }
  private pick(): PixelMove {
    const wide = this.hi - this.lo;   // no walking, pouncing or rolling about where there is no room for it
    const pool = this.enabled.filter((b) => b !== this.last && !(b === "sleep" && this.clock < 20000) && !(this.on && ((wide < 90 && (b === "walk" || b === "pounce")) || (wide < 40 && b === "roll"))));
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
        const right = this.x < (this.lo + this.hi) / 2 ? r() < 0.75 : r() < 0.25, to = this.clampX(this.x + (right ? 1 : -1) * (80 + r() * 240));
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
        const room = () => (this.dir > 0 ? this.hi - this.x : this.x - this.lo);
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
      case "climb": yield* this.climb(); return;
      case "hop": yield* this.toStand(1.4); yield this.ready(); yield this.frames("hopUp", { exact: true }); yield* this.fly("hopAir", 15, 0); return;
      case "run": if (this.on) yield* this.down(); yield* this.runTo(() => (this.x < this.W / 2 ? this.hi : this.lo)); yield this.rest(this.some(R.stand)); return;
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
    const room = this.dir > 0 ? this.hi - this.x : this.x - this.lo;
    // caught walking or trotting with room ahead it just bolts; otherwise it goes straight up first, and off whatever it was on
    if (this.leg && this.leg.g !== "stalk" && room > 260) { const to = this.x + this.dir * Math.min(room, 520); yield* this.runTo(() => to); }
    else {
      yield* this.toStand(2.6); this.carry({ pose: "puff" }); yield this.ready();
      yield this.frames("hopUp", { exact: true }); yield* this.fly("hopAir", 21, 0);
      const to = this.clampX(this.x < this.W / 2 ? this.x + 480 : this.x - 480);
      if (this.on) { yield* this.down(true); const far = this.clampX(this.x < this.W / 2 ? this.x + 480 : this.x - 480); yield* this.runTo(() => far, 1.7); }
      else yield* this.runTo(() => to, 1.7);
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

  /** Down from what it's on, after a cursor on the floor. */
  private *after(): Script {
    this.say("climb"); this.earAt = this.clock; this.puff("alert", 34, 66, 0, 4, 850); if (this.posture === "sit" || this.posture === "stand") yield this.rest(450 + this.rand() * 500);
    yield* this.down(); this.climbAt = this.clock + 12_000; if (this.ptr && this.ptr.y < ZONE && this.fresh(3000)) yield* this.hunt(); else yield this.rest(1200 + this.rand() * 900);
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
  // ---- on things ----

  private touch(how: Touch, x = this.x, id = this.on?.id) { if (id) this.world?.touch?.(id, how, x); }
  /** Stays with what it stands on: a card scrolls, a window is dragged, a planet drifts. When that is gone it falls. */
  private ride(dt: number) {
    const w = this.world, floor = w?.floor() ?? 0, was = this.on; if (this.reduced || !w) { this.base = floor; return; }
    const by = (dx: number, dy: number) => { this.x += dx; this.lastX += dx; this.base += dy; for (const p of this.particles) { p.x += dx; p.y += dy; } };
    if (was) {
      const p = w.at(was.id);
      if (!p) { this.on = null; this.clip = null; if (!this.flying) this.falling = { v: 0 }; }
      else {
        const k = (p.x1 - p.x0) / Math.max(1, was.x1 - was.x0), to = Math.abs(k - 1) < 0.02 ? this.x + p.x0 - was.x0 : p.x0 + (this.x - was.x0) * k;
        by(to - this.x, p.y - was.y); this.on = p; if (!this.flying) this.clip = p.clip ?? null;
        if (p.clip === undefined && this.base < floor) this.base = floor;   // on a front that scrolls down into the floor
        if (this.flying) return;
        // scrolled out of sight: it's waiting somewhere, and strolls back in later
        if (p.y > w.height() + 4 || p.y < floor - (p.clip === undefined ? 1e9 : 72) || this.x < -80 || this.x > this.W + 80) return this.away();
        if (p.clip === undefined && p.y <= floor) { this.on = null; this.base = floor; this.x = clamp(this.x, EDGE, Math.max(EDGE, this.W - EDGE)); return; }
        // its head is over the top of the window: it comes down once the page rests
        this.high = p.y > w.height() - 58 && Math.abs(p.y - was.y) < 0.5 ? this.high + dt : 0;
        if (this.high > 900 && !this.next && this.kind !== "react") { this.high = 0; this.next = { run: () => this.leave(), kind: "act" }; }
        return;
      }
    }
    if (this.falling) {
      const f = this.falling; f.v += (this.g * dt) / 1000; const y = this.base, to = y - (f.v * dt) / 1000;
      const p = w.places().find((q) => q.clip === undefined && q.y <= y && q.y >= to && this.x > q.x0 && this.x < q.x1);
      if (p || to <= floor) { this.falling = null; this.base = p ? p.y : floor; this.on = p ?? null; if (p) this.touch("land"); for (const q of [26, -16]) this.puff("dust", q, 1, Math.sign(q) * 16, 8, 320); }
      else this.base = to;
      if (this.kind !== "react" && !this.next) this.next = { run: () => this.fell(), kind: "react" };
    } else if (!this.flying) this.base = floor;
  }
  /** Out of sight, it starts afresh at the edge of the window. Nothing of this shows. */
  private away() {
    this.script.return(); this.step = null; this.next = null; this.leg = null; this.speed = 0; this.on = null; this.clip = null; this.falling = null; this.flying = false; this.high = 0;
    this.base = this.world?.floor() ?? 0; this.lift = this.lastLift = 0; this.posture = "stand"; this.lid = this.lidTo = 0; this.slow = null; this.purr(false); this.particles = [];
    this.dir = this.rand() < 0.5 ? 1 : -1; this.x = this.lastX = this.dir > 0 ? -60 : this.W + 60; this.head = this.headTo = "f"; this.carry({ pose: "level" }); this.tail.set(this.mood); this.tail.settle(); this.idle();
    this.script = this.comeBack(); this.kind = "act"; this.climbAt = this.clock + 9000;
  }
  private *comeBack(): Script {
    this.doing = "walk"; yield this.rest(1500 + this.rand() * 3000);
    const d = 90 + this.rand() * 160; yield* this.walkTo(() => (this.dir > 0 ? d : this.W - d), { tail: { pose: "up", hz: 0.8, amp: 6 } });
    this.kind = "idle"; yield* this.toSit(); yield this.rest(1500, { look: "v" });
  }
  /** What it stood on has gone: it scrambles to its feet on the way down, gathers itself, and looks at you. */
  private *fell(): Script {
    this.say("stand"); this.puff("alert", 34, 66, 0, 4, 900); this.carry({ pose: "puff" });
    yield* this.toStand(4); yield this.ready();
    if (this.falling && this.base - (this.world?.floor() ?? 0) > 24) { yield this.tumble(); yield this.frames("land", { travel: 0.4 }); }
    else { yield this.rest(3000, { look: "f", until: () => !this.falling }); yield this.ready(); }
    this.carry({ pose: "low" }); yield this.frames("sink", { rate: 2 }); yield this.frames("rise", { rate: 0.9 });
    this.carry({ pose: "level" }); this.climbAt = this.clock + 8000; yield this.rest(1500 + this.rand() * 1200, { look: "v" });
  }

  /** Falling with nothing under it: legs reaching for the ground, until it gets there. */
  private tumble(): Step {
    const M = SHEET.mid, P = SHEET.pitch, off = M.land[1] - M.pitch[1]; let t = 0;
    return { soft: false, tick: (dt) => {
      if (!t) { this.posture = "air"; this.lift = off; this.lastLift += off; this.carry({ pose: "air" }); }
      t += dt;
      if (this.falling) { this.show("pitch", P.indexOf(-4 * Math.min(2, Math.floor(t / 160)))); return false; }
      this.lift = 0; this.lastLift -= off; this.show("land", 0); return true;
    } };
  }

  private wants() { return this.climbs && !!this.world && this.clock > this.climbAt && this.rand() < 0.6 && this.choices().length > 0; }
  /** What it could get onto from here, places it hasn't just been first. */
  private choices(): { p: Place; how: Way }[] {
    const w = this.world; if (!w) return [];
    const top = w.height() - 66, floor = w.floor(), g = w.g ?? 1, o: { p: Place; how: Way }[] = [];
    for (const p of w.places()) { if (p.id === this.on?.id || p.y > top || p.y < floor + (p.kind === "door" ? 5 : 24)) continue; const how = way(this.lo, this.hi, this.base, p, g, spring(w.height())); if (how) o.push({ p, how }); }
    const fresh = o.filter(({ p }) => !this.been.includes(p.id)); return fresh.length ? fresh : o;
  }
  /** Onto something, and settles there. */
  private *climb(): Script {
    const all = this.choices(); if (!all.length) { yield* this.act(this.pick()); return; }
    const it = all[Math.floor(this.rand() * all.length) % all.length];
    if (!(yield* this.goTo(it.p))) { this.climbAt = this.clock + 6000; return; }
    this.been = [it.p.id, ...this.been].slice(0, 5); this.stays = 1 + Math.floor(this.rand() * 3); this.climbAt = this.clock + 5000;
    yield* this.arrive(it.p.id);
  }
  private *moveOn(): Script { if (this.climbs && this.choices().length && this.rand() < 0.62) yield* this.act("climb"); else yield* this.leave(); }
  private *leave(): Script {
    this.say("climb"); yield* this.down(); this.kind = "idle"; this.climbAt = this.clock + 12_000 + this.rand() * 14_000;
    // down and off, tail up, as if nothing had happened
    if (!this.on) { const d = this.clampX(this.x + this.dir * (90 + this.rand() * 130)); if (Math.abs(d - this.x) > 40) yield* this.walkTo(() => d, { tail: { pose: "up", hz: 0.9, amp: 7 } }); yield this.rest(this.some(REAL.rest.stand)); }
  }

  /** Works out the jump: walks to where it starts, sizes it up, wiggles, goes. Answers whether it got there. */
  private *goTo(p0: Place): Generator<Step, boolean, void> {
    const w = this.world!, r = this.rand, now = () => w.at(p0.id), g = w.g ?? 1;
    let how = way(this.lo, this.hi, this.base, p0, g, spring(w.height())); if (!how) return false;
    let [a, b] = room(p0), dy = p0.y - this.base;
    // where to land: not far from where it is, and a little in from the edge
    const near = clamp(this.x, a, b), into = b - a > 60 ? 14 + r() * Math.min(60, (b - a) / 3) : 0, side = near > this.x ? 1 : near < this.x ? -1 : (a + b) / 2 >= this.x ? 1 : -1;
    const far = how === "up" ? clamp(dy * 0.42, 30, 66) : how === "grab" || how === "climb" ? 22 : how === "across" ? 62 : 58;
    // it takes off `far` short of the landing, on its own ground
    let land = clamp(near + side * into, a, b), from = land - side * far;
    if (from < this.lo || from > this.hi) { from = this.clampX(from); land = clamp(from + side * far, a, b); }
    const rel = (land - p0.x0) / Math.max(1, p0.x1 - p0.x0), at = () => { const q = now() ?? p0; return { x: q.x0 + (q.x1 - q.x0) * rel, y: q.clip === undefined ? Math.max(w.floor(), q.y) : q.y }; };
    const start = this.on ? { id: this.on.id, rel: from - this.on.x0 } : null, spot = () => (start ? (this.on ? this.on.x0 + start.rel : this.x) : this.clampX(at().x - side * far));   // from the floor it follows a thing that moves
    if (Math.abs(spot() - this.x) > 12) yield* this.walkTo(spot);
    const dir = at().x > this.x + 2 ? 1 : at().x < this.x - 2 ? -1 : this.dir; yield* this.turnTo(dir);
    // looks it over; unsure, it ducks and looks again
    if (dy > 90 && r() < 0.45) { yield* this.toSit(); this.carry({ pose: "floor", hz: 1.2, amp: 14, tip: true }); }
    const up = how === "up" || how === "grab" || how === "climb";
    yield this.rest(700 + r() * 900, { look: up ? "u" : "f" });
    yield* this.toStand(); 
    if (Math.abs(dy) > 105 && r() < 0.6) { yield this.ready(); yield this.frames("sink"); yield this.rest(260 + r() * 260); yield this.frames("rise"); yield this.rest(500 + r() * 500, { look: up ? "u" : "f" }); }
    // the page may have moved meanwhile
    const q = now(); if (!q || q.y < w.floor() + 4 || !(how = way(this.lo, this.hi, this.base, q, g, spring(w.height()))) || Math.abs(at().x - this.x) > 170 / g) return false;
    dy = q.y - this.base; [a, b] = room(q);
    if (how === "down" && !q.clip) { yield* this.lean(false); yield* this.drop(q.id, at, "nose"); return true; }
    yield this.ready(); this.carry({ pose: "low", hz: 2.2, amp: 28, tip: true }); yield this.frames("sink"); yield this.frames("crouch");
    for (let i = 0, n = Math.min(4, Math.round(this.some(REAL.jump.wiggle) * (up ? 1 : 0.5))); i < n; i++) yield this.frames("wiggle");
    if (how === "across" || how === "down") { yield this.frames("launch", { exact: true }); yield* this.drop(q.id, at, "air"); return true; }
    this.carry({ pose: "air" }); yield this.frames("spring", { exact: true });
    // out of easy reach, or now and then a jump that falls short: it catches the edge with its forepaws
    const high = dy > 118 && !q.clip && g === 1, grab = how === "grab" || how === "climb" || (high && r() < 0.28);
    if (!grab) { yield* this.drop(q.id, at, "air"); return true; }
    if (how === "climb") {
      // too high to jump: it lands on the front of it, claws out, and goes up hand over hand
      const down = dy - Math.max(96 + r() * 16, (q.foot ?? 0) - this.base + 16); yield* this.drop(q.id, () => { const o = at(); return { x: o.x, y: Math.max(w.floor(), o.y - down) }; }, "hook");
      this.carry({ pose: "level", hz: 1.6, amp: 16 }); yield this.shin(); yield this.frames("haul"); return !!this.on;
    }
    const slips = high && r() < 0.34, ground = this.on?.id ?? null;
    yield* this.drop(q.id, at, "hook");
    if (!slips) { yield this.frames("hang"); if (dy > 130 && r() < 0.6) yield this.frames("hang"); this.carry({ pose: "level" }); yield this.frames("haul"); return true; }
    // legs kicking for two or three seconds, then it lets go
    this.carry({ pose: "level", hz: 2.4, amp: 24 }); for (let i = 0, n = 4 + Math.floor(r() * 2); i < n; i++) yield this.frames("hang", { rate: 0.85 });
    // back where it came from, if that's still under it, else on the floor
    const x = this.x - this.dir * 8, o = ground ? w.at(ground) : null, back = o && x > o.x0 + 12 && x < o.x1 - 12 && o.y > w.floor() ? o : null, in_ = back ? clamp(x, ...room(back)) - back.x0 : 0;
    yield* this.drop(back?.id ?? null, () => { const e = back && w.at(back.id); return e ? { x: e.x0 + in_, y: Math.max(w.floor(), e.y) } : { x: this.clampX(x), y: w.floor() }; }, "air");
    // low and still for a moment, then it sees to its fur: nothing happened
    yield this.rest(500 + r() * 1200, { look: "f" }); yield* this.groom(1); return false;
  }
  /** Up the front of what it's hanging on, in pulls: [E] each about 0.45 m, two a second or so, with a breather now and then. */
  private shin(): Step {
    const n = A.hang.s.length, one = total("hang"); let t = 0, still = 0;
    return { soft: false, tick: (dt) => {
      const left = this.on ? this.on.y - this.base : 0; if (left <= 0.01) return true;
      if (still > 0) { still -= dt; this.show("hang", 0); return false; }
      const was = t; t += dt; const u = (t % one) / one, pull = (dt / one) * 36 * (1 - 0.85 * Math.cos(2 * Math.PI * u)), by = left - pull < 0.05 ? left : pull; this.base += by; this.lastLift -= by;
      if (Math.floor(t / one) > Math.floor(was / one) && left > 70 && this.rand() < 0.22) still = 350 + this.rand() * 500;
      this.show("hang", Math.floor(u * n) % n); return left - by <= 0.01;
    } };
  }
  /** Leans over the edge and has a look at how far down it is. */
  private *lean(quick: boolean): Script {
    yield* this.toStand(quick ? 2 : 1); yield this.ready(); this.carry({ pose: "low", hz: 1.6, amp: 18, tip: true });
    yield this.frames("sink", { rate: quick ? 1.6 : 1 }); if (!quick) yield this.rest(900 + this.rand() * 700);
    this.carry({ pose: "air" }); yield this.frames("dip", { rate: quick ? 1.5 : 1 });
  }
  /** Down to the floor (or what's just below), the way cats do it: over the edge nose first, forepaws down first. */
  private *down(quick = false): Script {
    const w = this.world, on = this.on; if (!w || !on) return;
    const y0 = this.base, floor = w.floor(), g = w.g ?? 1, r = this.rand;
    // toward the nearer end, if it's close, else from where it is
    const right = this.hi - this.x < this.x - this.lo, edge = right ? this.hi : this.lo, room_ = right ? this.W - EDGE - edge : edge - EDGE;
    let dir: 1 | -1 = right ? 1 : -1; if (room_ < 60) dir = -dir as 1 | -1;
    if (!quick && room_ >= 60 && Math.abs(edge - this.x) > 14 && Math.abs(edge - this.x) < 170) { const e = right; yield* this.walkTo(() => (e ? this.hi : this.lo)); }
    if (quick) { const ahead = this.dir > 0 ? this.W - EDGE - this.x : this.x - EDGE; if (ahead < 70) yield* this.turnTo(-this.dir as 1 | -1, 1.7); } else yield* this.turnTo(dir);
    if (!this.on) return;
    const h = y0 - floor, inside = this.on.clip !== undefined;
    if (h < 46 || inside) {
      yield* this.toStand(quick ? 2 : 1); yield this.ready(); yield this.frames("sink", { rate: quick ? 1.6 : 1 }); yield this.frames("crouch"); yield this.frames("launch", { exact: true });
      const x = clamp(this.x + this.dir * (inside ? 92 : 60), EDGE, this.W - EDGE); yield* this.drop(null, () => ({ x, y: w.floor() }), h > 60 ? "nose" : "air"); return;
    }
    if (!quick) yield this.rest(400 + r() * 500, { look: "f" });
    yield* this.lean(quick);
    const x = clamp(this.x + this.dir * clamp(44 + h * 0.16, 44, 96 / g), EDGE, this.W - EDGE);
    yield* this.drop(null, () => ({ x, y: w.floor() }), "nose");
  }
  /** Through the air to `to`, landing on place `id` (null: the floor). */
  private *drop(id: string | null, to: () => { x: number; y: number }, end: "air" | "nose" | "hook"): Script {
    const off = this.on?.id;
    yield this.soar(id, to, end); if (off && off !== id) this.touch("off", this.x, off);
    if (end === "hook") { this.touch("land", this.x + this.dir * 26); return; }
    const soft = (this.world?.g ?? 1) < 0.6, dust = () => { if (!this.on && !soft) this.puff("dust", 26, 1, 16, 8, 320); };
    this.touch("land"); this.carry({ pose: "level" });
    // the landing drawings slide the body forward over the planted forepaws; on a small thing there's no room for that
    const ahead = this.dir > 0 ? this.hi - this.x : this.x - this.lo;
    yield end === "nose" ? this.frames("plop", { travel: clamp(ahead / 16, 0, 1), at: [[0, dust]] }) : this.frames("land", { travel: clamp(ahead / 16, 0, 1), at: [[0, dust]] });
  }
  /** Flight: the body's middle on the curve gravity gives it, the body turning from the angle it left at to the one it lands
   *  at. If what it's aiming for moves (the page scrolls), the curve bends with it. */
  private soar(id: string | null, to: () => { x: number; y: number }, end: "air" | "nose" | "hook"): Step {
    const M = SHEET.mid, P = SHEET.pitch, from = ({ push: "launch", sprung: "spring", dive: "dip", hook: "hang" } as const)[this.posture as "push" | "sprung" | "dive" | "hook"];
    if (!from) throw new Error(`cat: can't fly from ${this.posture}`);
    const last = M[({ air: "land", nose: "plop", hook: "hang" } as const)[end]], p0 = { launch: 4, spring: 60, dip: -44, hang: 72 }[from], p1 = { air: -8, nose: -48, hook: 72 }[end];
    const w = this.world!, d = this.dir, sx = this.x + d * M[from][0], sy = this.base + this.lift + M[from][1], t0 = to(), ex = t0.x + d * last[0], ey = t0.y + last[1];
    const inside = this.on?.clip, into = id ? w.at(id)?.clip : undefined, over = Math.max(inside ?? -1e9, into ?? -1e9);
    const clear = end === "hook" ? 2 : from === "dip" || from === "hang" ? 1.5 : from === "launch" ? 14 : 10, top = Math.max(sy + (from === "dip" || from === "hang" ? 1.5 : 6), ey + clear, over + 34);
    const g = this.g, v = Math.sqrt(2 * g * (top - sy)), T = v / g + Math.sqrt((2 * (top - ey)) / g); let t = 0, begun = false;
    return {
      soft: false,
      tick: (dt) => {
        if (!begun) { begun = true; this.flying = true; this.lastX += d * M[from][0]; this.lastLift += M[from][1] - M.pitch[1]; this.carry({ pose: "air" }); }
        t = Math.min(T, t + dt / 1000); const u = t / T, now = to();
        const x = sx + (ex - sx) * u + (now.x - t0.x) * u, y = sy + v * t - 0.5 * g * t * t + (now.y - t0.y) * u;
        const e = u * u * (3 - 2 * u), i = clamp(Math.round((p0 + (p1 - p0) * e - P[0]) / (P[1] - P[0])), 0, P.length - 1);
        const falls = v - g * t < 0; this.clip = into !== undefined && falls ? (w.at(id!)?.clip ?? into) : inside !== undefined && y - 26 < inside ? inside : null;
        if (t < T) { this.x = x; this.lift = y - M.pitch[1] - this.base; this.show("pitch", i); return false; }
        // touchdown: this is its ground now
        this.flying = false; this.lastX -= d * last[0]; this.x = now.x; const y0 = this.base; const got = id ? w.at(id) : null; this.on = got && (got.y > w.floor() || got.clip !== undefined) ? got : null; this.base = this.on ? now.y : Math.max(w.floor(), now.y); this.lift = 0; this.lastLift += y0 - this.base - (last[1] - M.pitch[1]);
        this.clip = this.on?.clip ?? null; this.posture = end;
        this.show(end === "air" ? "land" : end === "nose" ? "plop" : "hang", 0); return true;
      },
    };
  }

  /** What it does with the thing it has just got onto. */
  private *arrive(id: string): Script {
    const r = this.rand, on = this.on; if (!on || on.id !== id) return;
    this.carry({ pose: "level" });
    switch (on.kind) {
      case "folder": yield* this.boxed(); return;
      case "door": yield* this.letMeIn(); return;
      case "planet": case "stop":
        // the view from up here
        yield* this.toSit(); this.carry({ pose: this.drapes() ? "drape" : "sit", hz: 0.5, amp: 12 });
        for (const look of ["u", "f", "v"] as const) yield this.rest(900 + r() * 1100, { look });
        return;
      case "tile": yield this.rest(300 + r() * 500); if (r() < 0.5) this.stays = 0; else yield* this.nudge(); return;   // often straight on to the next one
      case "keys": yield this.rest(500); { const to = this.x < (this.lo + this.hi) / 2 ? this.hi : this.lo; if (Math.abs(to - this.x) > 50) yield* this.walkTo(() => to); } yield* this.nudge(); return;
      case "window": case "shelf": yield this.rest(500 + r() * 600); if (r() < 0.75) yield* this.nudge(); return;
      default: yield this.rest(500 + r() * 900); if (r() < 0.4) yield* this.nudge();
    }
  }
  /** Pushes at the thing, a nudge at a time, looking at you in between: you saw that? */
  private *nudge(): Script {
    const r = this.rand; yield* this.toSit(); this.carry({ pose: this.drapes() ? "drape" : "floor", hz: 1.4, amp: 18, tip: true });
    for (let i = 0, n = 2 + Math.floor(r() * 2); i < n; i++) {
      yield this.rest(350 + r() * 250, { look: "f" }); yield this.ready(); yield this.frames("swat", { at: [[0.4, () => this.touch("bat", this.x + this.dir * REACH)]] });
      if (r() < 0.6) yield this.rest(1000 + r() * 900, { look: "v" });
    }
  }
  /** In a folder like in a box: looks out, ducks until only its ears show, comes up again. */
  private *boxed(): Script {
    const r = this.rand; yield* this.toSit(); this.carry({ pose: "tuck", yaw: 2.7 }); yield this.rest(1300 + r() * 900, { look: "v" });
    for (let i = 0, n = 1 + Math.floor(r() * 2); i < n; i++) {
      yield this.rest(700 + r() * 700, { look: r() < 0.5 ? "f" : "u" }); yield* this.toLie(); this.carry({ pose: "tuck", yaw: 2.7 }); yield this.rest(1200 + r() * 1800);
      this.touch("bat"); yield* this.toSit(); this.carry({ pose: "tuck", yaw: 2.7 }); yield this.rest(1200 + r() * 1200, { look: "v" });
    }
  }
  /** At a shut door: up on its hind legs, scratching, then a look at you. */
  private *letMeIn(): Script {
    const r = this.rand;
    for (let k = 0, n = 1 + Math.floor(r() * 2); k < n; k++) {
      yield* this.toStand(); yield this.rest(500 + r() * 500, { look: "u" }); yield this.ready(); this.carry({ pose: "low" }); yield this.frames("sink"); this.carry({ pose: "level", hz: 1.6, amp: 14 }); yield this.frames("rearUp");
      for (let i = 0, m = 4 + Math.floor(r() * 4); i < m; i++) yield this.frames("scratch", { at: [[0.5, () => this.touch("scratch", this.x + this.dir * 14)]] });
      yield this.frames("rearDown"); yield this.frames("rise");
      yield* this.toSit(); if (r() < 0.35) this.call("more"); yield this.rest(1700 + r() * 1500, { look: "v" });
    }
  }
}
type Kind = "idle" | "act" | "react" | "hunt" | "pet";
