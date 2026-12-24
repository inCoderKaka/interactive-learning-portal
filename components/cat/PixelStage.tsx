"use client";
// The pixel-art cat, live. lib/cat/pixel/brain.ts decides what it does; this draws it: one small canvas that follows the
// cat (moved with a transform, repainted only when the picture changes), scaled up in whole device pixels so every
// art pixel is a crisp square. The tail isn't in the pictures: it's simulated (lib/cat/pixel/tail.ts) and painted here. React renders it once; frames never go through React.
//
// Interaction: click → it jumps, meows and runs off; rub the cursor over it → it purrs; a cursor moving near the floor
// gets hunted; right-click (or focus it and press Shift+F10 or the menu key) → a menu, with mute and hide.
// Given a world, it also jumps on the things of the page: the canvas then moves up and down as well as along.
// Only the cat itself catches the mouse. Reduced motion: it sits still and blinks.
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { Brain, type Glyph, type Particle, type PixelMove, type Pointer } from "@/lib/cat/pixel/brain";
import type { Fur, PixelBehaviour } from "@/lib/cat/pixel/kinds";
import { atlasUrl, SPRITES, TAIL_INK } from "@/lib/cat/pixel/sheet";
import type { World } from "@/lib/cat/pixel/world";
import type { CatSound, CatSoundState } from "@/lib/cat/sound";
import { CatMenu, type Menu } from "./CatMenu";
import "./cat.css";

export interface PixelHandle { play: (b: PixelMove) => void }

export const PIXEL_LABEL: Record<PixelMove, string> = {
  walk: "Walk", sit: "Sit", loaf: "Loaf", look: "Look around", groom: "Groom", swish: "Tail swish", pounce: "Pounce", yawn: "Yawn",
  sleep: "Sleep", play: "Play", roll: "Roll over", run: "Run", stretch: "Waking stretch", stand: "Stand", hop: "Hop", swat: "Swat", climb: "Jump on something",
};

// the canvas around the cat, in art pixels: room for the tail, a leap, and what floats above its head
const CW = 176, CH = 156, PX = 88, FLOOR = 4;

const INK = "#23120a";
const GLYPH: Record<Exclude<Glyph, "dust">, { rows: string[]; ink: Record<string, string> }> = {
  alert: { ink: { o: INK, w: "#fffdf6", r: "#e5484d" }, rows: [
    "..ooooooooo..", ".owwwwwwwwwo.", "owwwwrrrwwwwo", "owwwwrrrwwwwo", "owwwwrrrwwwwo", "owwwwrrrwwwwo", "owwwwwrwwwwwo", "owwwwwwwwwwwo", "owwwwrrrwwwwo", "owwwwrrrwwwwo", ".owwwwwwwwwo.", "..owwwooooo..", "..owwo.......", "..owo........", "..oo........."] },
  heart: { ink: { o: INK, r: "#f4617f", w: "#ffc2cd" }, rows: [".oo.oo.", "orrorro", "orwrrro", "orrrrro", ".orrro.", "..oro..", "...o..."] },
  z: { ink: { w: "#fffdf6", o: INK }, rows: [
    "ooooooooo", "owwwwwwwo", "owwwwwwwo", "oooowwwoo", "..owwwoo.", ".owwwoo..", "oowwwoooo", "owwwwwwwo", "owwwwwwwo", "ooooooooo"] },
};

export function PixelStage({ fur = "ginger-tabby", width, size = 1.5, height, behaviours, auto = true, slow = false, reduced = false, enter = false, dark = false, sound = null, world, onHide, onBehaviour, onFrameMs, ref }: {
  fur?: Fur;
  width: number;
  /** CSS pixels per art pixel. */
  size?: number;
  /** The stage's height in CSS pixels (the cat stands on its bottom edge). */
  height?: number;
  behaviours: readonly PixelBehaviour[]; auto?: boolean; slow?: boolean; reduced?: boolean;
  /** It strolls in from the left edge instead of being there from the start. */
  enter?: boolean;
  /** The page behind is dark: the shadow is deeper, and a hairline of light keeps a dark cat's outline readable. */
  dark?: boolean;
  sound?: CatSound | null;
  /** Makes the things on the page it can stand on, given how to turn screen positions into the stage's. */
  world?: ((el: HTMLElement, size: number) => World & { free(): void }) | null;
  onHide?: () => void; onBehaviour?: (b: PixelMove) => void; onFrameMs?: (ms: number) => void;
  ref?: Ref<PixelHandle>;
}) {
  const root = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), hit = useRef<HTMLButtonElement>(null), speaker = useRef<HTMLButtonElement>(null);
  const brain = useRef<Brain | null>(null);
  const cfg = useRef({ slow, sound, onBehaviour, onFrameMs, enter });
  useEffect(() => { cfg.current = { slow, sound, onBehaviour, onFrameMs, enter }; });
  const [menu, setMenu] = useState<Menu | null>(null);
  const [snd, setSnd] = useState<CatSoundState>(sound?.state ?? "off");
  useEffect(() => { if (!sound) return; const read = () => setSnd(sound.state); read(); return sound.subscribe(read); }, [sound]);
  useImperativeHandle(ref, () => ({ play: (b) => brain.current?.play(b) }), []);

  const H = height ?? Math.round(CH * size), W = width / size;
  const live = useRef({ W, behaviours, auto, reduced });
  useEffect(() => {
    live.current = { W, behaviours, auto, reduced };
    const b = brain.current;
    if (b) { b.enabled = behaviours; b.auto = auto; if (b.W !== W) b.resize(W); }
  }, [W, behaviours, auto, reduced]);

  useEffect(() => {
    // held here, not read from the refs each frame: React empties those before this effect is cleaned up
    const rootEl = root.current!, hitEl = hit.current!, cv = canvas.current!, g = cv.getContext("2d")!, img = new Image();
    let raf = 0, prev = 0, gone = false, S = 0, painted = "", box = "", near = false, org = 0;
    let ptr: { x: number; y: number } | null = null;
    const l0 = live.current;
    const earth = world && !l0.reduced ? world(rootEl, size) : null;
    const b = brain.current = new Brain(l0.W, { enabled: l0.behaviours, auto: l0.auto, reduced: l0.reduced, enter: cfg.current.enter, world: earth, events: {
      meow: (why) => cfg.current.sound?.meow(why), purr: (on) => cfg.current.sound?.purr(on), behaviour: (x) => cfg.current.onBehaviour?.(x),
    } });

    const glyph = (p: Particle) => {
      const u = p.age / p.life, x = p.x - b.x, a = u > 0.7 ? (1 - u) / 0.3 : 1;
      g.globalAlpha = a;
      if (p.kind === "dust") { const r = u < 0.3 ? 3 : u < 0.65 ? 2 : 1; g.globalAlpha = a * 0.55; g.fillStyle = dark ? "#8b8a90" : "#b9b2a6"; g.fillRect(Math.round(PX + x) - (r >> 1), CH - FLOOR - Math.round(p.y - org) - r, r, r); }
      else {
        const { rows, ink } = GLYPH[p.kind];
        // pops up over the first moments; a z drifts sideways as it rises
        const rise = p.kind === "alert" ? Math.round(3 * (1 - Math.min(1, p.age / 90))) : 0, sway = p.kind === "alert" ? 0 : Math.round(2 * Math.sin(p.age / 260));
        const hop = p.kind === "alert" ? Math.round(b.lift) : 0; // it stays above the head through the jump
        const X = Math.round(PX + x) + sway - (rows[0].length >> 1), Y = CH - FLOOR - Math.round(p.y - org) - rows.length + rise - hop;
        rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] !== ".") { g.fillStyle = ink[r[i]]; g.fillRect(X + i, Y + j, 1, 1); } });
      }
      g.globalAlpha = 1;
    };

    const inks = TAIL_INK[fur], runs: number[] = [];
    /** The tail behind the body, then its first bit over the rump, so there's no line where they join. */
    const tailOn = (rootOnly: boolean) => { for (let i = 0; i < runs.length; i += 5) if (!rootOnly || (runs[i + 4] && runs[i + 3])) { g.fillStyle = inks[runs[i + 3]]; g.fillRect(runs[i], -runs[i + 1] - 1, runs[i + 2], 1); } };
    const paint = () => {
      const dpr = window.devicePixelRatio || 1, s = Math.max(1, Math.ceil(size * dpr - 0.01));
      if (s !== S) { S = s; cv.width = CW * S; cv.height = CH * S; painted = ""; }
      const cels = b.draw(), base = b.base, up = Math.round(b.lift);
      let tail = "";
      runs.length = 0; b.tail.pixels(b.joint.x, b.joint.y, (x, y, n, ink, root) => { runs.push(x, y, n, ink, root ? 1 : 0); tail += `${x},${y},${n},${ink};`; }, up + b.slack);
      // `lift` is how high in the canvas the cat is drawn: a hop fits, a leap or a body hanging below its ledge moves the canvas
      let low = 0, high = 0;
      for (const c of cels) { const q = SPRITES[c.s]; low = Math.max(low, q[5] + c.dy + q[3]); high = Math.max(high, -q[5] - c.dy); }
      for (let i = 0; i < runs.length; i += 5) { low = Math.max(low, -runs[i + 1]); high = Math.max(high, runs[i + 1] + 1); }
      const lift = Math.max(low, Math.min(up, 60, CH - FLOOR - high));
      org = base + up - lift;
      // the canvas follows the cat, on whole device pixels
      const at = Math.round((b.x - PX) * size * dpr) / dpr;
      cv.style.transform = `translate3d(${at}px,${-Math.round(org * size * dpr) / dpr}px,0)`;
      const key = `${tail}${cels.map((c) => `${c.s},${c.dy}`).join()}|${lift}|${up}|${b.clip === null ? "" : Math.round(b.clip - org)}|${b.dir}|${b.particles.map((p) => `${Math.round(p.x - b.x)},${Math.round(p.y - org)},${Math.round((p.age / p.life) * 20)}`).join()}`;
      if (key === painted) return;
      painted = key;
      g.setTransform(S, 0, 0, S, 0, 0); g.imageSmoothingEnabled = false; g.clearRect(0, 0, CW, CH);
      let x0 = 99, x1 = -99, top = 0;
      for (const c of cels) { const p = SPRITES[c.s]; x0 = Math.min(x0, p[4]); x1 = Math.max(x1, p[4] + p[2]); top = Math.min(top, p[5] + c.dy); }
      // the shadow: under the body, smaller and fainter the higher it leaps
      const l = Math.max(x0, -30) + 2, r = Math.min(x1, 44) - 5, k = Math.max(0, 1 - Math.max(0, up) / 80), row = CH - FLOOR - lift + up, mid = (l + r) / 2, half = ((r - l) / 2) * k;
      g.fillStyle = `rgba(0,0,0,${((dark ? 0.42 : 0.15) * k).toFixed(3)})`;
      if (k > 0 && !b.airy && b.clip === null) [[0.86, -1], [1, 0], [0.8, 1]].forEach(([w, dy]) => { const a = Math.round(PX + b.dir * mid - half * w); g.fillRect(a, row + dy, Math.round(half * w * 2), 1); });
      g.save();
      if (b.clip !== null) { g.beginPath(); g.rect(0, 0, CW, Math.max(0, CH - FLOOR - Math.round(b.clip - org))); g.clip(); }   // inside something: its front hides the rest
      g.translate(PX, CH - FLOOR - lift); g.scale(b.dir, 1);
      tailOn(false);
      for (const c of cels) { const p = SPRITES[c.s]; g.drawImage(img, p[0], p[1], p[2], p[3], p[4], p[5] + c.dy, p[2], p[3]); }
      tailOn(true);
      g.restore();
      for (const p of b.particles) glyph(p);
      // the clickable cat: its body, in steps so the box isn't resized every frame
      const hx0 = Math.max(x0, -30), hx1 = Math.min(x1, 48);
      let hw = Math.ceil((hx1 - hx0) / 6) * 6, hh = Math.ceil(Math.min(70, -top) / 6) * 6, hl = PX + (b.dir > 0 ? hx0 : -hx0 - hw);
      // while the keyboard is on it the box holds still, so the focus ring doesn't change shape with every pose
      if (hitEl.matches(":focus-visible")) { hl = PX - 42; hw = 84; hh = 72; }
      const nb = `${hl},${hw},${hh},${Math.round(base + up)}`;
      if (nb !== box) { box = nb; const e = hitEl.style; e.width = `${hw * size}px`; e.height = `${hh * size}px`; hitEl.dataset.at = String(hl); hitEl.dataset.up = String(base + up + FLOOR); }
    };
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(100, now - prev || 16) * (cfg.current.slow ? 0.25 : 1); prev = now;
      const t0 = cfg.current.onFrameMs ? performance.now() : 0;
      const r = rootEl.getBoundingClientRect();
      const p: Pointer | null = ptr && { x: (ptr.x - r.left) / size, y: (r.bottom - ptr.y) / size - FLOOR };
      if (cfg.current.sound) cfg.current.sound.pan = (b.x / b.W) * 2 - 1;
      b.tick(dt, p); paint();
      const h = hitEl, left = (b.x - PX + Number(h.dataset.at)) * size, up = Number(h.dataset.up) * size;
      h.style.transform = `translate3d(${left.toFixed(1)}px,${(-up).toFixed(1)}px,0)`;
      const sp = speaker.current;
      if (sp) {
        const is = !!p && Math.abs(p.x - b.x) < 90 && p.y - b.base > -30 && p.y - b.base < 110;
        if (is !== near) { near = is; sp.dataset.near = is ? "1" : ""; }
        sp.style.transform = `translate3d(${((b.x - b.dir * 34) * size - 9).toFixed(1)}px,${(-((56 + b.base + b.lift) * size)).toFixed(1)}px,0)`;
      }
      if (t0) cfg.current.onFrameMs?.(performance.now() - t0);
    };
    img.src = atlasUrl(fur);
    img.decode().then(() => { if (!gone) { prev = performance.now(); raf = requestAnimationFrame(frame); } }, () => { /* no picture, no cat: the page is fine without it */ });

    const move = (e: PointerEvent) => { if (e.pointerType !== "touch") ptr = { x: e.clientX, y: e.clientY }; };
    const out = (e: PointerEvent) => { if (!e.relatedTarget) ptr = null; };
    const blur = () => { ptr = null; };
    window.addEventListener("pointermove", move, { passive: true }); document.addEventListener("pointerout", out); window.addEventListener("blur", blur);
    return () => {
      gone = true; cancelAnimationFrame(raf); b.dispose(); earth?.free(); brain.current = null;
      window.removeEventListener("pointermove", move); document.removeEventListener("pointerout", out); window.removeEventListener("blur", blur);
    };
  }, [fur, size, dark, reduced, world]);

  const poke = () => brain.current?.poke();
  const items: { label: string; act: () => void; sep?: boolean }[] = [
    ...(reduced ? [] : (["run", ...(world ? ["climb"] : []), ...behaviours] as PixelMove[]).map((b) => ({ label: PIXEL_LABEL[b], act: () => brain.current?.play(b) }))),
    ...(sound ? [{ label: snd === "off" ? "Turn sounds on" : "Mute sounds", act: () => sound.setMuted(snd !== "off"), sep: !reduced }] : []),
    ...(onHide ? [{ label: "Hide the cat for this visit", act: onHide, sep: !sound && !reduced }] : []),
  ];
  const said = snd === "waiting" ? "The cat's sounds start after your first click on the page" : snd === "on" ? "Mute the cat" : "Turn the cat's sounds on";
  return (
    <div ref={root} className="px-cat" data-dark={dark ? "" : undefined} style={{ position: "relative", width, height: H, pointerEvents: "none" }}>
      <canvas ref={canvas} aria-hidden style={{ position: "absolute", left: 0, bottom: 0, width: CW * size, height: CH * size, willChange: "transform" }} />
      <button ref={hit} type="button" className="px-cat-hit" aria-label="The cat. Press Enter to startle it, Shift+F10 for more." aria-haspopup="menu"
        onClick={poke}
        onContextMenu={(e) => { e.preventDefault(); setMenu({ x: e.clientX, y: e.clientY, fromKey: false }); }}
        onKeyDown={(e) => {
          if (e.key !== "ContextMenu" && !(e.key === "F10" && e.shiftKey)) return;
          e.preventDefault(); const r = hit.current!.getBoundingClientRect(); setMenu({ x: r.left + r.width / 2, y: r.top + r.height / 3, fromKey: true });
        }} />
      {sound && <button ref={speaker} type="button" className="px-cat-snd" onClick={() => sound.setMuted(snd !== "off")} title={said} aria-label={said}>{snd === "on" ? <Volume2 size={14} /> : <VolumeX size={14} />}</button>}
      {menu && <CatMenu at={menu} items={items} onClose={(refocus) => { setMenu(null); if (refocus) hit.current?.focus(); }} />}
    </div>
  );
}
