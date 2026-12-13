"use client";
// The cat's voice (req6 §5.5): real CC0 recordings (public/sounds/cat), played through Web Audio.
// - Browsers allow sound only after the visitor has clicked or pressed a key on the page, so nothing loads or plays
//   until then; `state` says "waiting" so the page can show "muted until you click".
// - Visitors can mute; the choice is remembered on their device. The owner's setting decides how it starts.
// - Clips are AAC with an Opus fallback (public/sounds/cat).
// - The purr is a loop. It's crossfaded with itself rather than looped sample-exactly, so the encoder's padding at
//   the ends never clicks.

export type CatSoundName = "meow" | "chirp";
export type CatSoundState = "off" | "waiting" | "on";

const FILES = { "meow-1": "meow-1", "meow-2": "meow-2", "meow-3": "meow-3", chirp: "chirp", purr: "purr" } as const;
/** Each clip comes as AAC (every major browser) and Opus (for browsers built without AAC); the first that decodes wins. */
const FORMATS = ["m4a", "webm"] as const;
type Clip = keyof typeof FILES;
const KEY = "ascent:cat:sound";
const XFADE = 0.45;   // purr crossfade (s)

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
    this.loading = Promise.all(Object.entries(FILES).map(async ([k, name]) => {
      for (const ext of FORMATS) {
        try {
          const r = await fetch(`/sounds/cat/${name}.${ext}`);
          if (!r.ok) continue;
          this.buf.set(k as Clip, await ctx.decodeAudioData(await r.arrayBuffer()));
          return;
        } catch { /* this format didn't decode here: try the next; a sound that never decodes just stays silent */ }
      }
    })).then(() => { if (this.purring) this.startPurr(); });
    return this.loading;
  }

  private ready() { return !this.muted && this.unlocked && this.ctx; }

  private shot(c: Clip, gain = 1, rate = 1) {
    const ctx = this.ctx, b = this.buf.get(c);
    if (!ctx || !b) return;
    if (ctx.state === "suspended") void ctx.resume();
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = b; s.playbackRate.value = rate; g.gain.value = gain;
    s.connect(g).connect(ctx.destination);
    s.start();
  }

  /** A meow (one of three, never the same twice running, with a touch of pitch variety) or the chirp. */
  play(name: CatSoundName) {
    // the very first click both unlocks sound and makes the cat meow: wait briefly for the files instead of dropping it
    if (!this.muted && this.unlocked && this.loading && !this.buf.size) {
      const at = performance.now();
      void this.loading.then(() => { if (performance.now() - at < 1500) this.play(name); });
      return;
    }
    if (!this.ready()) return;
    if (name === "chirp") return this.shot("chirp", 0.8, 0.96 + Math.random() * 0.08);
    let i = Math.floor(Math.random() * 3);
    if (i === this.lastMeow) i = (i + 1) % 3;
    this.lastMeow = i;
    this.shot(`meow-${i + 1}` as Clip, 0.85, 0.95 + Math.random() * 0.1);
  }

  /** Starts or stops the purr loop (soft fade in and out). */
  purr(on: boolean) {
    if (on === this.purring) return;
    this.purring = on;
    if (on) { if (this.ready()) this.startPurr(); return; }
    if (this.purrTimer) clearTimeout(this.purrTimer);
    this.purrTimer = null;
    const g = this.purrGain, ctx = this.ctx;
    if (g && ctx) { g.gain.cancelScheduledValues(ctx.currentTime); g.gain.setTargetAtTime(0, ctx.currentTime, 0.12); setTimeout(() => g.disconnect(), 800); }
    this.purrGain = null;
  }

  private startPurr() {
    const ctx = this.ctx, b = this.buf.get("purr");
    if (!ctx || !b || this.purrGain) return;
    if (ctx.state === "suspended") void ctx.resume();
    const master = ctx.createGain();
    master.gain.setValueAtTime(0, ctx.currentTime);
    master.gain.linearRampToValueAtTime(0.9, ctx.currentTime + 0.4);
    master.connect(ctx.destination);
    this.purrGain = master;
    const step = Math.max(0.5, b.duration - XFADE);
    const layer = (at: number) => {
      if (this.purrGain !== master) return;
      const s = ctx.createBufferSource(), g = ctx.createGain();
      s.buffer = b;
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(1, at + XFADE);
      g.gain.setValueAtTime(1, at + b.duration - XFADE);
      g.gain.linearRampToValueAtTime(0, at + b.duration);
      s.connect(g).connect(master);
      s.start(at);
      s.stop(at + b.duration + 0.05);
      // schedule the next layer a little before it's due
      this.purrTimer = setTimeout(() => layer(at + step), Math.max(0, (at + step - ctx.currentTime - 0.3) * 1000));
    };
    layer(ctx.currentTime + 0.02);
  }

  dispose() {
    this.purr(false);
    this.off?.();
    void this.ctx?.close();
    this.listeners.clear();
  }
}
