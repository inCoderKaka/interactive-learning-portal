"use client";
// The cat's voice (req6 §5.5): your recordings (originals in assets/cat-sounds, levelled copies in public/sounds/cat),
// played through Web Audio.
// - Browsers allow sound only after the visitor has clicked or pressed a key on the page, so nothing loads or plays
//   until then; `state` says "waiting" so the page can show "muted until you click".
// - Visitors can mute; the choice is remembered on their device. The owner's setting decides how it starts.
// - Which call depends on why it's calling. Each is one of your recordings as it is, a few per cent higher or lower, like
//   one cat's own voice from call to call; they last 0.8-1.8 s at 360-700 Hz, as cats' calls do.
// - The purr loops from one pause between breaths to another, so its in-and-out rhythm (about 0.65 s each way, as
//   measured in cats) never stumbles. It swells up over a second and dies away, and comes from where the cat is.

import type { MeowWhy } from "./pixel/brain";

export type CatSoundName = "meow";
export type CatSoundState = "off" | "waiting" | "on";

const MEOWS = ["meow-1", "meow-2", "meow-3", "meow-4", "meow-5"] as const;
const PURRS = ["purr-1", "purr-2", "purr-3"] as const;
type Clip = (typeof MEOWS)[number] | (typeof PURRS)[number];
const KEY = "ascent:cat:sound";
/** Where to loop each purr: the quiet moments between two breaths (s). */
const BREATHS: Record<(typeof PURRS)[number], [number, number]> = { "purr-1": [0.49, 6.52], "purr-2": [0.55, 3.98], "purr-3": [0.72, 9.68] };
const XFADE = 0.14;   // and how long one pass runs into the next there
/** Short and sharp when startled, short and soft for hello, long and pleading for more. */
const CALLS: Record<MeowWhy, { of: readonly number[]; gain: number }> = { startled: { of: [3, 4, 2], gain: 0.85 }, greeting: { of: [4, 2, 0], gain: 0.55 }, more: { of: [1, 2, 0], gain: 0.6 } };

export class CatSound {
  private ctx: AudioContext | null = null;
  private buf = new Map<Clip, AudioBuffer>();
  private loading: Promise<void> | null = null;
  private unlocked = false;
  private muted: boolean;
  private listeners = new Set<() => void>();
  private purring = false;
  private purrGain: GainNode | null = null;
  private purrTimer: ReturnType<typeof setTimeout> | null = null;
  private lastMeow = -1;
  private off: (() => void) | null = null;

  /** `startOn`: the owner's default. A visitor's own choice, if they made one, wins. */
  constructor(startOn: boolean) {
    let saved: string | null = null;
    try { saved = localStorage.getItem(KEY); } catch { /* private mode */ }
    this.muted = saved === null ? !startOn : saved === "off";
    if (typeof window !== "undefined") {
      const unlock = () => { this.unlocked = true; this.emit(); if (!this.muted) void this.load(); };
      window.addEventListener("pointerdown", unlock, { once: true, capture: true });
      window.addEventListener("keydown", unlock, { once: true, capture: true });
      const hide = () => { if (document.hidden) this.purr(false); };
      document.addEventListener("visibilitychange", hide);
      this.off = () => { window.removeEventListener("pointerdown", unlock, { capture: true }); window.removeEventListener("keydown", unlock, { capture: true }); document.removeEventListener("visibilitychange", hide); };
    }
  }

  get state(): CatSoundState { return this.muted ? "off" : this.unlocked ? "on" : "waiting"; }
  subscribe(f: () => void) { this.listeners.add(f); return () => { this.listeners.delete(f); }; }
  private emit() { for (const f of this.listeners) f(); }

  setMuted(m: boolean) {
    this.muted = m;
    try { localStorage.setItem(KEY, m ? "off" : "on"); } catch { /* private mode */ }
    if (m) this.purr(false); else if (this.unlocked) void this.load();
    this.emit();
  }

  private load(): Promise<void> {
    if (this.loading) return this.loading;
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return (this.loading = Promise.resolve());
    this.ctx = new AC();
    const ctx = this.ctx;
    this.loading = Promise.all([...MEOWS, ...PURRS].map(async (name) => {
      try {
        const r = await fetch(`/sounds/cat/${name}.mp3`);
        if (r.ok) this.buf.set(name, await ctx.decodeAudioData(await r.arrayBuffer()));
      } catch { /* a sound that doesn't load just stays silent */ }
    })).then(() => { if (this.purring) this.startPurr(); });
    return this.loading;
  }

  private ready() { return !this.muted && this.unlocked && this.ctx; }

  /** Where the cat is, from -1 (left edge) to 1: its sounds come faintly from that side. */
  pan = 0;
  private talking = 0;
  private side(ctx: AudioContext): AudioNode {
    if (!ctx.createStereoPanner) return ctx.destination;
    const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, this.pan)) * 0.45; p.connect(ctx.destination); return p;
  }
  private shot(c: Clip, gain = 1, rate = 1): number {
    const ctx = this.ctx, b = this.buf.get(c);
    if (!ctx || !b) return 0;
    if (ctx.state === "suspended") void ctx.resume();
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = b; s.playbackRate.value = rate; g.gain.value = gain;
    s.connect(g).connect(this.side(ctx));
    s.start();
    return (b.duration / rate) * 1000;
  }

  play(name: CatSoundName) { if (name === "meow") this.meow("startled"); }
  /** A call: one that fits the reason, never the same twice running. Returns how long it lasts (ms). */
  meow(why: MeowWhy): number {
    const quiet = 850;
    // the very first click both unlocks sound and makes the cat call: wait briefly for the files instead of dropping it
    if (!this.muted && this.unlocked && this.loading && !this.buf.size) {
      const at = performance.now();
      void this.loading.then(() => { if (performance.now() - at < 1500) this.meow(why); });
      return quiet;
    }
    if (!this.ready() || performance.now() < this.talking) return quiet;
    const { of, gain } = CALLS[why], have = of.filter((i) => this.buf.has(MEOWS[i])), pool = have.length > 1 ? have.filter((i) => i !== this.lastMeow) : have;
    if (!pool.length) return quiet;
    const i = pool[Math.floor(Math.random() * pool.length)];
    this.lastMeow = i;
    const ms = this.shot(MEOWS[i], gain * (0.9 + Math.random() * 0.15), 0.955 + Math.random() * 0.1);
    this.talking = performance.now() + ms;
    return ms;
  }

  /** Starts or stops the purr loop (soft fade in and out). */
  purr(on: boolean) {
    if (on === this.purring) return;
    this.purring = on;
    if (on) { if (this.ready()) this.startPurr(); return; }
    if (this.purrTimer) clearTimeout(this.purrTimer);
    this.purrTimer = null;
    const g = this.purrGain, ctx = this.ctx;
    if (g && ctx) { g.gain.cancelScheduledValues(ctx.currentTime); g.gain.setValueAtTime(g.gain.value, ctx.currentTime); g.gain.setTargetAtTime(0, ctx.currentTime, 0.28); setTimeout(() => g.disconnect(), 1800); }
    this.purrGain = null;
  }

  private startPurr() {
    // one of the purrs, chosen per purring session
    const have = PURRS.filter((p) => this.buf.has(p));
    const ctx = this.ctx, name = have[Math.floor(Math.random() * have.length)], b = name && this.buf.get(name);
    if (!ctx || !b || this.purrGain) return;
    if (ctx.state === "suspended") void ctx.resume();
    const master = ctx.createGain(), t0 = ctx.currentTime;
    // it starts under its breath and swells
    master.gain.setValueAtTime(0, t0);
    master.gain.linearRampToValueAtTime(0.35, t0 + 0.35);
    master.gain.linearRampToValueAtTime(0.9, t0 + 1.4);
    master.connect(this.side(ctx));
    this.purrGain = master;
    const [from, to] = BREATHS[name];
    const pass = (at: number) => {
      if (this.purrGain !== master) return;
      const s = ctx.createBufferSource(), g = ctx.createGain(), rate = 0.98 + Math.random() * 0.04, len = (to - from) / rate;
      s.buffer = b; s.playbackRate.value = rate;
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(1, at + XFADE);
      g.gain.setValueAtTime(1, at + len);
      g.gain.linearRampToValueAtTime(0, at + len + XFADE);
      s.connect(g).connect(master);
      s.start(at, from);
      s.stop(at + len + XFADE + 0.02);
      // line up the next pass a little before it's due
      this.purrTimer = setTimeout(() => pass(at + len), Math.max(0, (at + len - ctx.currentTime - 0.3) * 1000));
    };
    pass(t0 + 0.02);
  }

  dispose() {
    this.purr(false);
    this.off?.();
    void this.ctx?.close();
    this.listeners.clear();
  }
}
