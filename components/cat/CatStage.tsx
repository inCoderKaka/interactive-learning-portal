"use client";
// The live cat (req6 §5.3–5.7), drawn as the line-art cat (2026-12-13: "I like the real cat better than the animated
// one"). Every animation frame the current behaviour gives a pose; a worker traces that pose into paths
// (lib/cat/live.ts, about 9 ms) and the newest finished frame is written straight into SVG elements created once.
// Each frame is painted with the position it was drawn for, so planted paws stay planted. Blends between behaviours
// ease over a few hundred ms, the cat turns with a quick flip (it never squashes or stretches), only the cat itself
// catches the mouse, and the loop pauses with the tab.
//
// Interaction: click → it meows and runs; right-click (or focus it and press Shift+F10 or the menu key) → a menu of
// behaviours plus mute and hide; cursor near → it turns, swats 4–5 times, meows and purrs until the cursor leaves.
// Reduced motion: it sits still and blinks.
import { useEffect, useId, useImperativeHandle, useLayoutEffect, useRef, useState, type Ref } from "react";
import { createPortal } from "react-dom";
import { Volume2, VolumeX } from "lucide-react";
import { COAT, coatInk, type CatCoat, type Mark } from "@/lib/cat/coat";
import { LiveDrawer, type LiveFrame } from "@/lib/cat/live";
import { clip, ease, lerpPose, pickNext, WALK_SPEED, type Behaviour } from "@/lib/cat/motion";
import { STAND } from "@/lib/cat/poses";
import { EYE, PIVOT_X, type Pose } from "@/lib/cat/rig";
import type { CatSound, CatSoundState } from "@/lib/cat/sound";

export interface StageHandle { play: (b: Behaviour) => void }

/** Behaviour names for menus and buttons. */
export const BEHAVIOUR_LABEL: Record<Behaviour, string> = {
  walk: "Walk", sit: "Sit", loaf: "Loaf", look: "Look around", groom: "Groom", sniff: "Smell the ground", swish: "Tail swish",
  pounce: "Pounce", scratch: "Scratch", knead: "Knead", yawn: "Yawn", sleep: "Sleep", run: "Run", swat: "Swat", stand: "Stand", stretch: "Waking stretch",
};

const TURN_MS = 900;         // a turn: rotate to face the viewer, then on round to the other side
const HALF = 26;             // about half the cat's length (cm), for keeping it on the stage
const CENTER = PIVOT_X;      // the cat's vertical axis (cm from the rump): where it stands and what it turns about
const NEAR_PX = 120, FAR_PX = 160, PURR_BACK_MS = 4000;
const EDGE = 150;            // within this of a window edge (cm), scratching joins the draw: it walks there to scratch
const SCRATCH_IN = 10;       // where it stands to scratch: its raised paws then touch the edge (cm from the edge)
const VIEW_TOP = -50, VIEW_H = 54;   // the stage shows 54 cm of height, ground at 0

type Meta = { x: number; lift: number; sx: number };
type Menu = { x: number; y: number; fromKey: boolean };

export function CatStage({
  coat = "none", color, paper, dark = false, width, height = 190, behaviours, auto = true, slow = false, reduced = false, sound = null,
  onHide, onBehaviour, onFrameMs, ground = true, ref,
}: {
  coat?: CatCoat;
  /** Colour of the line-only cat (ignored with a coat, which sets its own). Any CSS colour. */
  color: string;
  /** Fill inside the line-only cat (the page's background), so it isn't see-through when it walks over content. Any
   * CSS colour, var() included. Without it the line-only cat is just its line. */
  paper?: string;
  /** The page behind is dark (the line-only cat's eye outline then takes `color`, since black would vanish). */
  dark?: boolean;
  width: number; height?: number;
  behaviours: readonly Behaviour[]; auto?: boolean; slow?: boolean;
  /** Reduced motion: sits still and blinks; a click only meows. */
  reduced?: boolean;
  sound?: CatSound | null;
  /** Offered in the menu as "Hide the cat for this visit" when given. */
  onHide?: () => void;
  onBehaviour?: (b: Behaviour) => void; onFrameMs?: (ms: number) => void;
  /** A faint ground line under the cat (off on portfolio pages, where the window's edge is the ground). */
  ground?: boolean;
  ref?: Ref<StageHandle>;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const svg = useRef<SVGSVGElement>(null);
  const catEl = useRef<SVGGElement>(null);
  const speaker = useRef<HTMLButtonElement>(null);
  const cfg = useRef({ behaviours, auto, slow, reduced, coat, sound, onBehaviour, onFrameMs });
  cfg.current = { behaviours, auto, slow, reduced, coat, sound, onBehaviour, onFrameMs };
  const scale = height / VIEW_H;               // px per cm
  const W = width / scale;
  const eng = useRef({
    x: W * 0.35, facing: 1 as 1 | -1, turn: null as null | { at: number; from: 1 | -1 }, clock: 0, t: 0, s: 0,
    c: clip("stand"), from: STAND as Pose, cur: STAND as Pose, last: null as Behaviour | null, queued: null as Behaviour | null,
    ptr: null as null | [number, number], engaged: false, leftAt: -1e9, meowed: false, purring: false,
    goal: null as null | { x: number; then: Behaviour },
  });
  const [menu, setMenu] = useState<Menu | null>(null);
  const [snd, setSnd] = useState<CatSoundState>(sound?.state ?? "off");
  useEffect(() => { if (!sound) return; setSnd(sound.state); return sound.subscribe(() => setSnd(sound.state)); }, [sound]);

  useImperativeHandle(ref, () => ({ play: (b) => { eng.current.queued = b; } }), []);

  useEffect(() => {
    const root = svg.current!;
    const engine = eng.current; // the engine object lives as long as the stage (its fields change, it doesn't)
    const q = <T extends Element = SVGPathElement>(sel: string) => Array.from(root.querySelectorAll<T & Element>(sel)) as T[];
    const el = {
      cat: catEl.current!,
      base: q("[data-base]"), clip: q("[data-clip]"), outline: q("[data-outline]"), ink: q("[data-ink]"), fur: q("[data-fur]"),
      mask0: q("[data-mask0]"), mask1: q("[data-mask1]"), hit: q("[data-hit]")[0], ovFill: q("[data-ov-fill]")[0], ovFur: q("[data-ov-fur]")[0],
      marks: q("[data-mark]"),
      eyes: [0, 1].map((k) => ({ ball: q(`[data-eye=ball${k}]`)[0], pupil: q(`[data-eye=pupil${k}]`)[0], shine: q(`[data-eye=shine${k}]`)[0], lids: q(`[data-eye=lids${k}]`)[0], clip: q(`[data-eye-clip${k}]`)[0] })),
      ov: root.querySelector<SVGGElement>("[data-ov]"),
    };
    const set = (p: SVGElement | undefined, d: string) => { if (p && p.getAttribute("d") !== d) p.setAttribute("d", d); };
    let latest: LiveFrame<Meta> | null = null;
    const drawer = new LiveDrawer<Meta>((f) => { latest = f; });
    const paint = (f: LiveFrame<Meta>) => {
      const L = [0, 1, 2].map((i) => f.d.layers[i] ?? { outline: "", ink: "", fur: "", fill: "" });
      L.forEach((l, i) => { set(el.base[i], l.fill); set(el.clip[i], l.fill); set(el.outline[i], l.outline); set(el.ink[i], l.ink); set(el.fur[i], l.fur); });
      set(el.mask0[0], L[1].fill); set(el.mask0[1], L[2].fill); set(el.mask1[0], L[2].fill);
      set(el.hit, L.map((l) => l.fill).join(" "));
      set(el.ovFill, L[0].fill); set(el.ovFur, L[0].fur);
      if (f.marks) {
        const m = f.marks;
        const by = (list: Mark[], fill: string) => list.filter((x) => x.fill === fill).map((x) => x.d).join(" ");
        for (const p of el.marks) { const layer = (p as SVGElement).dataset.layer as "far" | "body" | "front", fill = (p as SVGElement).dataset.fill!; set(p, by(m[layer], fill)); }
      }
      el.eyes.forEach((slot, k) => { const e = f.d.eyes[k] ?? { ball: "", pupil: "", shine: "", lids: "" }; set(slot.ball, e.ball); set(slot.pupil, e.pupil); set(slot.shine, e.shine); set(slot.lids, e.lids); set(slot.clip, e.ball); });
      // the far legs are shaded darker only while they're behind the body; facing you they're alongside
      if (el.ov && cfg.current.coat !== "none") el.ov.setAttribute("opacity", (0.13 * Math.cos((f.d.yaw * Math.PI) / 180)).toFixed(3));
      const { x, lift, sx } = f.meta;
      el.cat.setAttribute("transform", `translate(${x.toFixed(2)} ${(-lift).toFixed(2)}) scale(${sx} 1) translate(${(-CENTER).toFixed(2)} 0)`);
      if (speaker.current) speaker.current.style.transform = `translate(${(x * scale + 26).toFixed(0)}px, ${((-VIEW_TOP - 40 - lift) * scale).toFixed(0)}px)`;
      cfg.current.onFrameMs?.(f.ms);
    };

    let raf = 0, prev = performance.now();
    const start = (b0: Behaviour) => {
      const e = eng.current, c = cfg.current;
      let b = b0, dur: number | undefined;
      // it only scratches at the edge of the page: if it isn't there yet, it walks to the nearer edge first
      e.goal = null;
      if (b === "scratch") {
        const goal = e.x > W / 2 ? W - SCRATCH_IN : SCRATCH_IN;
        if (Math.abs(e.x - goal) > 1.5) { e.goal = { x: goal, then: "scratch" }; b = "walk"; dur = (Math.abs(goal - e.x) / WALK_SPEED) * 1000 + 700; }
      }
      // walks, runs and pounces head for the side with more room (or the goal); the run and the leap stop before the edge
      let face = e.facing;
      const want = (f: 1 | -1) => { face = f; if (f !== e.facing && !e.turn) e.turn = { at: e.clock, from: e.facing }; };
      if (e.goal) want(e.goal.x > e.x ? 1 : -1);
      else if (b === "walk" || b === "run" || b === "pounce") want(e.x < W / 2 ? 1 : -1);
      else if (b === "scratch") want(e.x > W / 2 ? 1 : -1); // facing the edge it's at
      const room = (face > 0 ? W - e.x : e.x) - HALF - 4;
      e.from = e.cur; e.c = clip(b, Math.random, { room, face: b === "sit" && e.engaged, dur }); e.t = 0; e.s = 0; e.last = b0; e.meowed = false;
      if (b === "run") c.sound?.play("meow");
      c.onBehaviour?.(b);
    };
    const frame = (now: number) => {
      const e = eng.current, c = cfg.current;
      const dt = Math.min(100, now - prev) * (c.slow ? 0.25 : 1);
      prev = now;
      e.t += dt;
      // turns run on their own clock: a behaviour starting mid-turn resets e.t, which must not stretch the turn out
      e.clock += dt;
      const turn = (to: 1 | -1) => { if (to !== e.facing && !e.turn) e.turn = { at: e.clock, from: e.facing }; };
      const lift0 = e.c.lift?.(e.t) ?? 0;
      if (c.reduced) {
        // reduced motion: it sits where it is and blinks; nothing else
        if (e.c.name !== "sit" || e.t >= e.c.dur) { e.from = e.c.name === "sit" ? e.cur : STAND; e.c = clip("sit"); e.t = 0; e.s = 0; }
        e.queued = null; e.engaged = false;
      } else {
        // cursor: near the cat it turns to face it and swats 4–5 times, then sits, meows and purrs until it leaves. If it
        // comes back within a few seconds, the purr resumes without another round of swats
        if (e.ptr) {
          const dpx = Math.hypot(e.ptr[0] - e.x, e.ptr[1] - (-14 - lift0)) * scale;
          if (!e.engaged && dpx < NEAR_PX && !["run", "sleep", "stretch"].includes(e.c.name)) {
            e.engaged = true; turn(e.ptr[0] > e.x ? 1 : -1);
            e.queued = e.clock - e.leftAt < PURR_BACK_MS ? "sit" : "swat";
          } else if (e.engaged && dpx > FAR_PX) { e.engaged = false; e.leftAt = e.clock; }
        } else if (e.engaged) { e.engaged = false; e.leftAt = e.clock; }
        // what to do next: a request (click → run), the follow-up (sleep → stretch), or an equal-chance pick
        if (e.queued) {
          if (e.queued === "run") e.engaged = false;
          start(e.queued); e.queued = null;
        } else if (e.t >= e.c.dur) {
          // scratching needs an edge to scratch: away from one, it's left out of the draw
          const nearEdge = Math.min(e.x, W - e.x) < EDGE;
          const next = e.goal ? e.goal.then : e.c.then ?? (e.engaged ? "sit" : c.auto ? pickNext(c.behaviours, e.last, Math.random, { nearEdge }) : e.c.name === "walk" || e.c.name === "run" ? "stand" : e.c.name);
          start(next);
        }
      }
      // the swat ends in a meow; while the cursor stays, it purrs
      if (e.c.name === "swat" && e.t >= 2400 && !e.meowed) { e.meowed = true; c.sound?.play("meow"); }
      const purr = e.engaged && (e.c.name === "sit" || (e.c.name === "swat" && e.t >= 2400));
      if (purr !== e.purring) { e.purring = purr; c.sound?.purr(purr); }
      // the turn: the cat rotates to face the viewer, then on round to its other side (it never squashes or flips)
      let turnYaw = 0;
      if (e.turn) {
        const u = Math.min(1, (e.clock - e.turn.at) / TURN_MS);
        turnYaw = 90 * Math.sin(Math.PI * ease(u));
        if (u >= 0.5) e.facing = (-e.turn.from) as 1 | -1;
        if (u >= 1) e.turn = null;
      }
      // move (not mid-turn), turning before an edge. A clip that plans its distance (the run) moves the cat by exactly
      // that distance, so the paws it plants stay on the same spot of ground
      const v = e.c.speed?.(e.t) ?? 0;
      const ds = e.c.dist ? e.c.dist(e.t) - e.c.dist(Math.max(0, e.t - dt)) : (v * dt) / 1000;
      if (ds > 0 && !e.turn) {
        e.x += ds * e.facing;
        e.s += ds;
        if (e.goal) {
          // walking to the edge to scratch: on arrival, scratch
          if ((e.x - e.goal.x) * e.facing >= 0) { e.x = e.goal.x; start(e.goal.then); }
        } else {
          const ahead = e.x + e.facing * HALF;
          if ((ahead > W - 2 || ahead < 2) && !(e.c.lift?.(e.t) ?? 0)) turn((-e.facing) as 1 | -1);
        }
      }
      const atEdge = e.goal || e.c.name === "scratch";
      e.x = Math.max(atEdge ? SCRATCH_IN : HALF * 0.6, Math.min(W - (atEdge ? SCRATCH_IN : HALF * 0.6), e.x));
      // pose: blend in from the previous pose, then ask for it to be drawn; paint the newest finished frame
      const target = e.c.pose(e.t, e.s);
      e.cur = e.t < e.c.blend ? lerpPose(e.from, target, ease(e.t / e.c.blend)) : target;
      const shown = turnYaw > (e.cur.yaw ?? 0) ? { ...e.cur, yaw: turnYaw, headYaw: Math.min(e.cur.headYaw ?? 0, 90 - turnYaw) } : e.cur;
      drawer.request(shown, c.coat, { x: e.x, lift: e.c.lift?.(e.t) ?? 0, sx: e.facing });
      if (latest) { paint(latest); latest = null; }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    // the cursor is followed on the whole window: the stage itself lets the mouse through everywhere but the cat
    const move = (ev: PointerEvent) => {
      if (ev.pointerType === "touch") return;
      const r = root.getBoundingClientRect();
      eng.current.ptr = [(ev.clientX - r.left) / scale, VIEW_TOP + (ev.clientY - r.top) / scale];
    };
    const leave = (ev: PointerEvent) => { if (!ev.relatedTarget) eng.current.ptr = null; };
    const blur = () => { eng.current.ptr = null; };
    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerout", leave);
    window.addEventListener("blur", blur);
    return () => {
      cancelAnimationFrame(raf); drawer.dispose();
      window.removeEventListener("pointermove", move); document.removeEventListener("pointerout", leave); window.removeEventListener("blur", blur);
      if (engine.purring) { engine.purring = false; cfg.current.sound?.purr(false); }
    };
  }, [scale, W, height]);

  const ci = coatInk(coat);
  const base = coat === "none" ? "none" : COAT[coat].base;
  const line = ci?.line ?? color, fur = ci?.fur ?? color;
  const lids = coat === "none" && dark ? color : EYE.line;
  const fills = coat === "none" ? [] : [COAT[coat].inner, COAT[coat].mark].filter(Boolean) as string[];
  const mask = (i: number) => (i === 0 ? `url(#${uid}m0)` : i === 1 ? `url(#${uid}m1)` : undefined);
  const layerOf = ["far", "body", "front"] as const;

  const run = () => { if (reduced) sound?.play("meow"); else eng.current.queued = "run"; };
  const openMenu = (x: number, y: number, fromKey: boolean) => setMenu({ x, y, fromKey });
  const items: { label: string; act: () => void; sep?: boolean }[] = [
    ...(reduced ? [] : [
      { label: "Run", act: () => { eng.current.queued = "run"; } },
      ...behaviours.filter((b) => b !== "stand").map((b) => ({ label: BEHAVIOUR_LABEL[b], act: () => { eng.current.queued = b; } })),
    ]),
    ...(sound ? [{ label: snd === "off" ? "Turn sounds on" : "Mute sounds", act: () => sound.setMuted(snd !== "off"), sep: !reduced }] : []),
    ...(onHide ? [{ label: "Hide the cat for this visit", act: onHide, sep: !sound && !reduced }] : []),
  ];

  return (
    <div style={{ position: "relative", width, height, pointerEvents: "none" }}>
      <svg ref={svg} viewBox={`0 ${VIEW_TOP} ${W} ${VIEW_H}`} width={width} height={height} style={{ display: "block", pointerEvents: "none", overflow: "visible" }} aria-hidden={false}>
        <defs>
          <mask id={`${uid}m0`} maskUnits="userSpaceOnUse" x={-100} y={-120} width={300} height={200}>
            <rect x={-100} y={-120} width={300} height={200} fill="white" /><path data-mask0="" fill="black" fillRule="evenodd" /><path data-mask0="" fill="black" fillRule="evenodd" />
          </mask>
          <mask id={`${uid}m1`} maskUnits="userSpaceOnUse" x={-100} y={-120} width={300} height={200}>
            <rect x={-100} y={-120} width={300} height={200} fill="white" /><path data-mask1="" fill="black" fillRule="evenodd" />
          </mask>
          {[0, 1, 2].map((i) => <clipPath key={i} id={`${uid}c${i}`}><path data-clip="" clipRule="evenodd" /></clipPath>)}
          {[0, 1].map((k) => <clipPath key={k} id={`${uid}eye${k}`}><path {...{ [`data-eye-clip${k}`]: "" }} /></clipPath>)}
        </defs>
        {ground && <line x1={0} x2={W} y1={0.3} y2={0.3} stroke={line} strokeOpacity={0.12} strokeWidth={0.15} />}
        <g ref={catEl} tabIndex={0} role="button" aria-label="The cat. Press Enter to make it run, Shift+F10 for more." aria-haspopup="menu"
          style={{ cursor: "pointer", pointerEvents: "auto", outline: "none" }}
          onClick={run}
          onContextMenu={(ev) => { ev.preventDefault(); openMenu(ev.clientX, ev.clientY, false); }}
          onKeyDown={(ev) => {
            if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); run(); }
            else if (ev.key === "ContextMenu" || (ev.key === "F10" && ev.shiftKey)) { ev.preventDefault(); const r = catEl.current!.getBoundingClientRect(); openMenu(r.left + r.width / 2, r.top + r.height / 3, true); }
          }}>
          <path data-hit="" fill="transparent" style={{ pointerEvents: "all" }} />
          {[0, 1, 2].map((i) => (
            <g key={i}>
              <path data-base="" fillRule="evenodd" style={{ fill: coat === "none" ? paper ?? "none" : base }} />
              {fills.length > 0 && <g clipPath={`url(#${uid}c${i})`}>{fills.map((f) => <path key={f} data-mark="" data-layer={layerOf[i]} data-fill={f} fill={f} />)}</g>}
              <path data-outline="" fill={coat === "none" ? color : "none"} mask={mask(i)} />
              <path data-ink="" fill={line} mask={mask(i)} />
              <path data-fur="" fill={fur} mask={mask(i)} />
              {/* with no outline, the far legs (and their fur) are set apart by being a shade darker */}
              {i === 0 && <g data-ov="" opacity={coat === "none" ? 0 : 0.13}><path data-ov-fill="" fillRule="evenodd" /><path data-ov-fur="" /></g>}
              {i === 1 && (
                <g mask={mask(1)}>
                  {[0, 1].map((k) => (
                    <g key={k}>
                      <path data-eye={`ball${k}`} fill={EYE.iris} /><path data-eye={`pupil${k}`} fill={EYE.pupil} clipPath={`url(#${uid}eye${k})`} />
                      <path data-eye={`shine${k}`} fill={EYE.shine} clipPath={`url(#${uid}eye${k})`} /><path data-eye={`lids${k}`} fill={lids} />
                    </g>
                  ))}
                </g>
              )}
            </g>
          ))}
        </g>
      </svg>
      {sound && (
        <button ref={speaker} type="button" onClick={() => sound.setMuted(snd !== "off")}
          title={snd === "waiting" ? "The cat's sounds start after your first click on the page" : snd === "on" ? "Mute the cat" : "Turn the cat's sounds on"}
          aria-label={snd === "waiting" ? "Cat sounds: muted until you click" : snd === "on" ? "Mute the cat" : "Turn the cat's sounds on"}
          style={{ position: "absolute", left: 0, top: 0, pointerEvents: "auto", color: line, opacity: snd === "on" ? 0.45 : 0.6, background: "none", border: 0, padding: 2, cursor: "pointer", lineHeight: 0 }}>
          {snd === "on" ? <Volume2 size={14} /> : <VolumeX size={14} />}
        </button>
      )}
      {menu && <CatMenu at={menu} items={items} onClose={(refocus) => { setMenu(null); if (refocus) catEl.current?.focus(); }} />}
    </div>
  );
}

/** The right-click menu: arrow keys move, Enter picks, Escape closes; it closes on any click outside or scroll. */
function CatMenu({ at, items, onClose }: { at: Menu; items: { label: string; act: () => void; sep?: boolean }[]; onClose: (refocus: boolean) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  useLayoutEffect(() => {
    const b = box.current!.getBoundingClientRect();
    setPos({ left: Math.max(8, Math.min(at.x, innerWidth - b.width - 8)), top: Math.max(8, at.y + b.height > innerHeight - 8 ? at.y - b.height : at.y) });
  }, [at]);
  // focus the first item once the menu is visible (a hidden element can't take focus)
  useEffect(() => { if (pos) box.current?.querySelector<HTMLButtonElement>("button")?.focus(); }, [pos]);
  useEffect(() => {
    const down = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) onClose(false); };
    const scroll = () => onClose(false);
    window.addEventListener("pointerdown", down, true); window.addEventListener("scroll", scroll, true); window.addEventListener("resize", scroll);
    return () => { window.removeEventListener("pointerdown", down, true); window.removeEventListener("scroll", scroll, true); window.removeEventListener("resize", scroll); };
  }, [onClose]);
  const key = (e: React.KeyboardEvent) => {
    const bs = Array.from(box.current!.querySelectorAll<HTMLButtonElement>("button")), i = bs.indexOf(document.activeElement as HTMLButtonElement);
    const go = (j: number) => { e.preventDefault(); bs[(j + bs.length) % bs.length]?.focus(); };
    if (e.key === "ArrowDown") go(i + 1); else if (e.key === "ArrowUp") go(i - 1); else if (e.key === "Home") go(0); else if (e.key === "End") go(bs.length - 1);
    else if (e.key === "Escape" || e.key === "Tab") { e.preventDefault(); onClose(true); }
  };
  return createPortal(
    <div ref={box} role="menu" aria-label="The cat" onKeyDown={key}
      style={{ position: "fixed", left: pos?.left ?? at.x, top: pos?.top ?? at.y, visibility: pos ? "visible" : "hidden", zIndex: 1000, minWidth: 180, padding: 4, borderRadius: 10,
        background: "#1b1d24", color: "#ecebe8", border: "1px solid #343846", boxShadow: "0 10px 30px rgba(0,0,0,.35)", font: "13px/1.2 system-ui, sans-serif" }}>
      {items.map((it) => (
        <div key={it.label}>
          {it.sep && <div role="separator" style={{ height: 1, margin: "4px 6px", background: "#343846" }} />}
          <button role="menuitem" type="button" onClick={() => { it.act(); onClose(at.fromKey); }}
            style={{ display: "block", width: "100%", textAlign: "left", padding: "6px 10px", borderRadius: 6, background: "none", border: 0, color: "inherit", cursor: "pointer" }}
            onMouseEnter={(e) => e.currentTarget.focus()}
            onFocus={(e) => { e.currentTarget.style.background = "#2c3040"; }} onBlur={(e) => { e.currentTarget.style.background = "none"; }}>
            {it.label}
          </button>
        </div>
      ))}
    </div>,
    document.body,
  );
}
