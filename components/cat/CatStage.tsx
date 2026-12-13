"use client";
// A live cartoon cat on a strip of ground (req6 §5.3–5.4). The SVG elements are created once; every animation frame
// the current behaviour gives a pose, the pose gives a frame of paths (lib/cat/toon.ts, well under a millisecond), and
// the paths are written straight into the same elements. Blends between behaviours ease over a few hundred ms, the cat
// turns with a quick flip (it never squashes or stretches), planted paws don't slide, and the loop pauses with the tab.
import { useEffect, useImperativeHandle, useRef, type Ref } from "react";
import { COAT, coatMarks, type CatCoat, type Mark } from "@/lib/cat/coat";
import { clip, ease, lerpPose, pickNext, type Behaviour } from "@/lib/cat/motion";
import { STAND } from "@/lib/cat/poses";
import type { Pose } from "@/lib/cat/rig";
import { shade, toonFrame, toonSkeleton } from "@/lib/cat/toon";

export interface StageHandle { play: (b: Behaviour) => void }

const INK_W = 0.55;          // outline width (cm)
const TURN_MS = 240;
const NEAR = 8;              // near-side shapes per frame (ToonFrame.near)
const HALF = 22;             // about half the cat's length (cm), for keeping it on the stage
const CENTER = 12;           // the cat's middle in its own coordinates (cm from the rump)

export function CatStage({ coat = "none", ink, outline = true, bg, width, height = 190, behaviours, auto = true, slow = false, onBehaviour, onFrameMs, ref }: {
  coat?: CatCoat; ink: string; /** false: no outline round the cat (a coat's own edge is its silhouette) */ outline?: boolean; bg: string; width: number; height?: number;
  behaviours: readonly Behaviour[]; auto?: boolean; slow?: boolean;
  onBehaviour?: (b: Behaviour) => void; onFrameMs?: (ms: number) => void;
  ref?: Ref<StageHandle>;
}) {
  const svg = useRef<SVGSVGElement>(null);
  const cfg = useRef({ behaviours, auto, slow, coat, onBehaviour, onFrameMs });
  cfg.current = { behaviours, auto, slow, coat, onBehaviour, onFrameMs };
  const scale = height / 46;                  // px per cm: the stage shows 46 cm of height
  const W = width / scale;
  const eng = useRef({ x: W * 0.35, facing: 1 as 1 | -1, turn: null as null | { at: number; from: 1 | -1 }, clock: 0, t: 0, s: 0, c: clip("stand"), from: STAND as Pose, cur: STAND as Pose, last: null as Behaviour | null, queued: null as Behaviour | null, ptr: null as null | [number, number], engaged: false });

  useImperativeHandle(ref, () => ({ play: (b) => { eng.current.queued = b; } }), []);

  useEffect(() => {
    const root = svg.current!;
    const q = (sel: string) => Array.from(root.querySelectorAll<SVGPathElement>(sel));
    const el = {
      cat: root.querySelector<SVGGElement>("[data-cat]")!,
      farS: q("[data-far-s]"), farF: q("[data-far-f]"), nearS: q("[data-near-s]"), nearF: q("[data-near-f]"),
      clipNear: q("[data-clip-near]"), clipFar: q("[data-clip-far]"), clipFront: q("[data-clip-front]"),
      backS: q("[data-back-s]")[0], backF: q("[data-back-f]")[0], frontS: q("[data-front-s]")[0], frontF: q("[data-front-f]")[0],
      face: Object.fromEntries(["innerEar", "eyes", "eyeShine", "nose", "mouth", "tongue", "lines"].map((k) => [k, root.querySelector<SVGPathElement>(`[data-face=${k}]`)!])),
      marks: q("[data-mark]"), arm: root.querySelector<SVGGElement>("[data-forearm]")!, root: q("[data-root]")[0], rootClip: q("[data-root-clip]")[0], armS: q("[data-arm-s]")[0], armF: q("[data-arm-f]")[0],
    };
    let raf = 0, prev = performance.now();
    const start = (b: Behaviour) => {
      const e = eng.current;
      // walks, runs and pounces head for the side with more room; the run and the leap are planned to stop before it
      let face = e.facing;
      if (b === "walk" || b === "run" || b === "pounce") { face = e.x < W / 2 ? 1 : -1; if (face !== e.facing && !e.turn) e.turn = { at: e.clock, from: e.facing }; }
      const room = (face > 0 ? W - e.x : e.x) - HALF - 4;
      e.from = e.cur; e.c = clip(b, Math.random, { room }); e.t = 0; e.s = 0; e.last = b;
      cfg.current.onBehaviour?.(b);
    };
    const set = (p: SVGPathElement | undefined, d: string) => { if (p && p.getAttribute("d") !== d) p.setAttribute("d", d); };
    const frame = (now: number) => {
      const e = eng.current, c = cfg.current;
      const dt = Math.min(100, now - prev) * (c.slow ? 0.25 : 1);
      prev = now;
      const t0 = performance.now();
      e.t += dt;
      // turns run on their own clock: a behaviour starting mid-turn resets e.t, which must not stretch the turn out
      e.clock += dt;
      const turn = (to: 1 | -1) => { if (to !== e.facing && !e.turn) e.turn = { at: e.clock, from: e.facing }; };
      // cursor: within ~120 px it turns to face it and swats 4–5 times, then sits and purrs until it moves past ~160 px
      if (e.ptr) {
        const dpx = Math.abs(e.ptr[0] - e.x) * scale;
        if (!e.engaged && dpx < 120 && !["run", "sleep", "stretch"].includes(e.c.name)) { e.engaged = true; turn(e.ptr[0] > e.x ? 1 : -1); e.queued = "swat"; }
        else if (e.engaged && dpx > 160) e.engaged = false;
      } else e.engaged = false;
      // what to do next: a request (click → run away from the nearer edge), the follow-up (sleep → stretch), or an
      // equal-chance pick
      if (e.queued) {
        if (e.queued === "run") e.engaged = false;
        start(e.queued); e.queued = null;
      } else if (e.t >= e.c.dur) {
        const next = e.c.then ?? (e.engaged ? "sit" : c.auto ? pickNext(c.behaviours, e.last) : e.c.name === "walk" || e.c.name === "run" ? "stand" : e.c.name);
        start(next);
      }
      // the turn: a short pause with a clean flip halfway; the body keeps its size and shape throughout
      if (e.turn) {
        const u = (e.clock - e.turn.at) / TURN_MS;
        if (u >= 0.5) e.facing = (-e.turn.from) as 1 | -1;
        if (u >= 1) e.turn = null;
      }
      const sx: number = e.facing;
      // move (not mid-turn), turning before an edge. A clip that plans its distance (the run) moves the cat by exactly
      // that distance, so the paws it plants stay on the same spot of ground
      const v = e.c.speed?.(e.t) ?? 0;
      const ds = e.c.dist ? e.c.dist(e.t) - e.c.dist(Math.max(0, e.t - dt)) : (v * dt) / 1000;
      if (ds > 0 && !e.turn) {
        e.x += ds * e.facing;
        e.s += ds;
        const ahead = e.x + e.facing * HALF;
        if ((ahead > W - 2 || ahead < 2) && !(e.c.lift?.(e.t) ?? 0)) turn((-e.facing) as 1 | -1);
      }
      e.x = Math.max(HALF * 0.6, Math.min(W - HALF * 0.6, e.x));
      // pose: blend in from the previous pose
      const target = e.c.pose(e.t, e.s);
      e.cur = e.t < e.c.blend ? lerpPose(e.from, target, ease(e.t / e.c.blend)) : target;
      el.cat.setAttribute("transform", `translate(${e.x.toFixed(2)} ${(-(e.c.lift?.(e.t) ?? 0)).toFixed(2)}) scale(${sx} 1) translate(${-CENTER} 0)`);
      const fr = toonFrame(e.cur);
      fr.far.forEach((d, i) => { set(el.farS[i], d); set(el.farF[i], d); set(el.clipFar[i], d); });
      fr.near.forEach((d, i) => { set(el.nearS[i], d); set(el.nearF[i], d); set(el.clipNear[i], d); });
      set(el.backS, fr.tailBack); set(el.backF, fr.tailBack); set(el.frontS, fr.tailFront); set(el.frontF, fr.tailFront); set(el.clipFront[0], fr.tailFront);
      for (const k of Object.keys(el.face)) set(el.face[k], fr[k as keyof typeof fr] as string);
      set(el.root, fr.rootPatch); set(el.rootClip, fr.rootClip);
      set(el.armS, fr.forearm); set(el.armF, fr.forearm); el.arm.setAttribute("opacity", fr.pawLift.toFixed(2));
      if (c.coat !== "none") {
        const m = coatMarks(toonSkeleton(e.cur), c.coat);
        const by = (list: Mark[], fill: string) => list.filter((x) => x.fill === fill).map((x) => x.d).join(" ");
        for (const p of el.marks) { const layer = p.dataset.layer as "far" | "body" | "front", fill = p.dataset.fill!; set(p, by(m[layer], fill)); }
      }
      c.onFrameMs?.(performance.now() - t0);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [scale, W, height]);

  const base = coat === "none" ? bg : COAT[coat].base;
  const farFill = shade(base, coat === "none" ? ink : "#000000", coat === "none" ? 0.1 : 0.14);
  const fills = coat === "none" ? [] : [COAT[coat].inner, COAT[coat].mark].filter(Boolean) as string[];
  const strokeP = outline ? { fill: ink, stroke: ink, strokeWidth: INK_W * 2, strokeLinejoin: "round" as const } : { fill: "none", stroke: "none" };
  const toLocal = (ev: React.PointerEvent) => { const r = svg.current!.getBoundingClientRect(); return [(ev.clientX - r.left) / scale, -42 + (ev.clientY - r.top) / scale] as [number, number]; };
  return (
    <svg ref={svg} viewBox={`0 ${-42} ${W} 46`} width={width} height={height} style={{ display: "block", touchAction: "manipulation" }}
      onPointerMove={(ev) => { eng.current.ptr = toLocal(ev); }} onPointerLeave={() => { eng.current.ptr = null; }}
      aria-label="An animated cat" role="img">
      <defs>
        <clipPath id="cat-clip-near">{Array.from({ length: NEAR }, (_, i) => <path key={i} data-clip-near="" />)}</clipPath>
        <clipPath id="cat-clip-far">{Array.from({ length: 3 }, (_, i) => <path key={i} data-clip-far="" />)}</clipPath>
        <clipPath id="cat-clip-front"><path data-clip-front="" /></clipPath>
        <clipPath id="cat-clip-root"><path data-root-clip="" /></clipPath>
      </defs>
      <line x1={0} x2={W} y1={0.3} y2={0.3} stroke={ink} strokeOpacity={0.12} strokeWidth={0.15} />
      <g data-cat="" style={{ cursor: "pointer" }} onClick={() => { eng.current.queued = "run"; }}>
        <g>{Array.from({ length: 3 }, (_, i) => <path key={i} data-far-s="" {...strokeP} />)}{Array.from({ length: 3 }, (_, i) => <path key={i} data-far-f="" fill={farFill} />)}
          <g clipPath="url(#cat-clip-far)">{fills.map((f) => <path key={f} data-mark="" data-layer="far" data-fill={f} fill={shade(f, "#000000", 0.14)} />)}</g></g>
        <g><path data-back-s="" {...strokeP} /><path data-back-f="" fill={base} /></g>
        <g>{Array.from({ length: NEAR }, (_, i) => <path key={i} data-near-s="" {...strokeP} />)}{Array.from({ length: NEAR }, (_, i) => <path key={i} data-near-f="" fill={base} />)}
          <g clipPath="url(#cat-clip-near)">{fills.map((f) => <path key={f} data-mark="" data-layer="body" data-fill={f} fill={f} />)}</g></g>
        <path data-face="innerEar" fill="#f0a6a0" /><path data-face="eyes" fill="#2a2320" /><path data-face="eyeShine" fill="#ffffff" />
        <path data-face="nose" fill="#e88f8f" /><path data-face="mouth" fill="#5a2a2a" /><path data-face="tongue" fill="#e97f86" />
        <path data-face="lines" fill="none" stroke={ink} strokeWidth={INK_W * 0.7} strokeLinecap="round" />
        <path data-root="" fill={base} clipPath="url(#cat-clip-root)" />
        <g data-forearm=""><path data-arm-s="" {...strokeP} /><path data-arm-f="" fill={base} /></g>
        <g><path data-front-s="" {...strokeP} /><path data-front-f="" fill={base} />
          <g clipPath="url(#cat-clip-front)">{fills.map((f) => <path key={f} data-mark="" data-layer="front" data-fill={f} fill={f} />)}</g></g>
      </g>
    </svg>
  );
}
