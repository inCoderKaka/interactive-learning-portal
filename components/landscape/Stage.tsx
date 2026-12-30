"use client";
// The mountain behind every page: Learn's or Career's. It lives in the shell, so moving between pages moves the camera
// instead of loading a new picture, and going from one place to the other flies through cloud to the other mountain. Flags
// are real links, planted at fixed points on the ground. They mark places, not you: the red dot that says where you are is
// only on the map in the menu (MiniMap.tsx).
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { AREAS, topicById, designById, problemById } from "@/content";
import { Landscape, W, mountainOf, type Ground, type Style, type TrailId, type View } from "@/lib/landscape/scene";
import { campView, faceView, keepInSight, stepBack, trailView, wholeView } from "@/lib/landscape/views";
import { CAREER, SIDES, walkedOf, type Reached } from "@/lib/landscape/career";
import { BASECAMP, LAKESIDE, LOOKOUTS, STEPS, sideOf, spotOfPath, walkedSteps, whereIs, type Hut, type Spot } from "@/lib/landscape/places";
import { lookOf } from "@/lib/looks/palettes";
import { useLandscape, type Flag, type Scene } from "@/lib/landscape/store";
import { usePlace } from "@/lib/landscape/here";
import { useAccent, useLight, useSiteLook, useTheme } from "@/lib/look";
import type { Place } from "@/lib/sitemap";
import { cn } from "@/components/ui";

const CareerMarks = dynamic(() => import("./CareerMarks"), { ssr: false });
/** where the open sky ends: the page's first content under its opening. Pages without an opening (the portfolio editor) have none */
const skyFloor = () => { const h = document.querySelector("[data-head]"); if (!h) return 0; let n = h.nextElementSibling; while (n && !n.getBoundingClientRect().height) n = n.nextElementSibling; return Math.max(h.getBoundingClientRect().bottom, n ? n.getBoundingClientRect().top : 0) + scrollY; };

/** the middle of the part of the window a map fills, as fractions of the window */
export const mapCentre = (): [number, number] | null => { const r = document.querySelector("[data-map]")?.getBoundingClientRect(); return r && r.height ? [(r.left + r.width / 2) / innerWidth, (r.top + scrollY + r.height / 2) / innerHeight] : null; };

/** flags for a lesson, problem or exercise: this page, its neighbours on the trail, and the summit */
function contentFlags(path: string, spot: Spot, done: (id: string) => boolean, own: boolean): Flag[] {
  const [, kind, raw] = path.split("/"), id = decodeURIComponent(raw), list = STEPS[spot.area], i = spot.step - 1, isPage = kind === "learn", chapter = isPage && spot.to - spot.from > 1.5 / spot.of;
  const here = isPage ? topicById.get(id)?.title : kind === "problem" ? problemById.get(id)?.title : designById.get(id)?.title, name = (t: string) => (t.length > 34 ? t.slice(0, 32).trimEnd() + "…" : t);
  const flag = (k: number, extra: Partial<Flag> = {}): Flag => ({ key: list[k].id, trail: spot.trail, t: (k + 0.5) / list.length, label: name(list[k].title), state: done(list[k].id) ? "done" : "todo", href: `/learn/${list[k].id}`, pri: 1, ...extra });
  // a chapter stands at the foot of its own stretch, with its pages up the trail
  if (chapter) { const pages = Array.from({ length: Math.round((spot.to - spot.from) * spot.of) }, (_, k) => flag(i + k, { pri: 6 - k * 0.2 })); return [{ key: "here", trail: spot.trail, t: spot.from, label: name(here ?? ""), sub: `${pages.length} pages`, here: true, state: pages.every((p) => p.state === "done") ? "done" : "todo", pri: 9 }, ...pages]; }
  const out: Flag[] = [{ key: "here", trail: spot.trail, t: spot.t, label: name(here ?? list[i].title), sub: `Step ${spot.step} of ${spot.of}`, here: true, state: (isPage ? done(list[i].id) : own) ? "done" : "todo", pri: 9 }];
  if (!isPage) out.push(flag(i, { label: name(list[i].title), sub: "The lesson", pri: 5, t: Math.max(0.004, spot.t - 0.5 / list.length) }));
  for (const [k, pri] of [[i - 1, 4], [i + 1, 6], [i + 2, 2], [i - 2, 1], [i - 3, 1], [i - 4, 1]] as const) if (list[k]) out.push(flag(k, { pri, sub: k === i + 1 ? "Next" : undefined, state: done(list[k].id) ? "done" : k === i + 1 ? "next" : "todo" }));
  return out;
}

/** pages that aren't lessons have a place too: practice around the lake, the plan on the lookout hill, each part of the job hunt on its side, and settings and notes at base camp */
function placeFlags(path: string, place: Place, done: (id: string) => boolean, reached: Reached | null): Flag[] {
  const w = whereIs(path, place), foot: TrailId = place === "learn" ? "plan" : "details", hut = (c: Hut): Flag => { const on = c.label === w?.name; return { key: c.href, trail: foot, t: 0, at: c.at, label: c.label, here: on, state: "todo", href: c.href, pri: on ? 9 : 5 }; };
  if (!w) return [];
  if (LAKESIDE.some((c) => c.label === w.name) && place === "learn") return LAKESIDE.map(hut);
  if (w.trail === "plan") return [...LOOKOUTS.map((c): Flag => ({ key: c.href, trail: "plan", t: c.t, label: c.label, here: c.label === w.name, state: "todo", href: c.href, pri: c.label === w.name ? 400 : 300 })), ...AREAS.map((a): Flag => { const l = STEPS[a.id], n = l.filter((s) => done(s.id)).length; return { key: a.id, trail: a.id, t: 0.42, label: a.name.split(" (")[0], sub: `${Math.round((n / l.length) * 100)}% walked`, state: n ? "now" : "todo", href: `/learn#${a.id}`, pri: l.length }; })];
  const side = sideOf(path); if (side) return sideFlags(side, reached, w.name, w.t ?? 0);
  return BASECAMP[place].map(hut);
}
/** one side of the career mountain: its pages at the foot of their stretch, and every camp with what is reached */
export function sideFlags(side: (typeof SIDES)[number], reached: Reached | null, name: string, t: number): Flag[] {
  const c = CAREER[side], got = reached?.[side] ?? [], next = got.indexOf(false), own = c.lodges.some((l) => l.label === name), site = !own ? [{ key: "here", trail: side, t, label: name, here: true, state: "todo", pri: 30 } satisfies Flag] : [];
  return [...site, ...c.lodges.map((l): Flag => ({ key: l.href + l.label, trail: side, t: l.t, label: l.label, here: l.label === name, state: "todo", href: l.href, pri: l.label === name ? 30 : 12 })),
    ...c.camps.filter((x) => own || x.t !== t).map((x, i): Flag => ({ key: x.id, trail: side, t: x.t, label: x.label, sub: got[i] ? undefined : i === next ? "Next" : undefined, state: got[i] ? "done" : i === next ? "next" : "todo", href: x.href, pri: i === next ? 20 : 10 - Math.abs(i - next) * 0.1 }))];
}

export function Stage() {
  const path = usePathname(), { flags: own, scene, upTo, reached, set } = useLandscape(), home = usePlace(path), place = scene?.on ?? home, story = !!scene?.story, cv = useRef<HTMLCanvasElement>(null), [L, setL] = useState<Landscape | null>(null), [lit, setLit] = useState(false);
  const progress = useStore((s) => s.progress), ready = useStore((s) => s.ready), theme = useTheme(), phase = useLight((s) => (s.sun ? Math.round(s.sun.phase * 1440) / 1440 : null)), accent = useAccent(), look = useSiteLook() as Style;
  useEffect(() => { const l = new Landscape(cv.current!); if (l.ok) { setL(l); set({ L: l }); } return () => { set({ L: null, grounds: {} }); l.destroy(); }; }, [set]);

  const first = useRef(true), planted = useRef<Flag[]>([]);
  useEffect(() => { if (!L) return; const a = lookOf(accent, theme, look); L.setLight(theme, phase, a.accent, a.beam, first.current, a.paper); }, [L, theme, accent, phase, look]);
  // another look: the picture fades out, is made again the new way, and fades back in
  useEffect(() => {
    if (!L || !ready) return; if (L.style === look) { if (L.here) setLit(true); return; } if (!L.here) return void L.setStyle(look);
    let on = true; setLit(false); const id = setTimeout(() => void L.setStyle(look).then(() => { if (on) setLit(true); }), 420); return () => { on = false; clearTimeout(id); };
  }, [L, ready, look]);
  // what you've walked: pages finished or started in Learn, camps reached in Career
  useEffect(() => { if (L) for (const a of AREAS) L.setWalked(a.id, walkedSteps(a.id, progress), STEPS[a.id].length); }, [L, progress]);
  useEffect(() => { if (L) for (const s of SIDES) L.setWalked(s, s === "jobs" && upTo !== null ? [[0, upTo, 1]] : walkedOf(s, reached?.[s])); }, [L, reached, upTo]);

  const spot = spotOfPath(path), want = JSON.stringify([path, place, scene]);
  // a page that plants its own flags does it just after it mounts: wait a moment so the camera makes one move, not two
  useEffect(() => {
    if (!L || !ready) return; let on = true; const id = setTimeout(() => { L.load(place).then((G) => {
      if (!G) return; if (!useLandscape.getState().grounds[place]) set({ grounds: { ...useLandscape.getState().grounds, [place]: G } }); if (!on) return;
      const [v, focus] = stand(G, path, place, spot, scene), here = planted.current.find((f) => f.here), floor = skyFloor(); if (!v) return;
      const mid = scene?.free && mapCentre(); if (mid) { L.fly(place, { ...stepBack(G, v, scene.kind === "trail" ? 1.1 : scene.kind === "face" ? 1.3 : 1.1), off: mid[0] * 2 - 1, offN: mid[0] * 2 - 1, rise: mid[1] - 0.02, free: true }, first.current); L.setFocus(focus, first.current ? 0 : 900); first.current = false; return setLit(true); }
      const at = here && (here.at ? G.at(...here.at) : G.trails[here.trail]?.point(here.t)); const whole = scene?.kind === "whole"; L.fly(place, at && floor && (!whole || L.sees(L.lens(v).eye, [at[0], at[1] + 0.08, at[2]])) ? { ...v, ...shiftOf(keepInSight(L.lens(v), L.put(at), L.w, L.h, floor, whole)) } : v, first.current); L.setFocus(focus, first.current ? 0 : 900); first.current = false; setLit(true);
    }).catch(() => {}); }, first.current ? 0 : 40); return () => { on = false; clearTimeout(id); };
  }, [L, ready, want]); // eslint-disable-line react-hooks/exhaustive-deps
  // fetch the other mountain while nothing else is happening, so crossing over doesn't have to wait for it. Home shows a map of both, so there it comes sooner
  useEffect(() => { if (!L || !lit || (navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return; const other = place === "learn" ? "career" : "learn", id = setTimeout(() => void L.load(other, true).then((G) => { const { grounds } = useLandscape.getState(); if (G && !grounds[other]) set({ grounds: { ...grounds, [other]: G } }); }).catch(() => {}), path === "/" ? 1200 : 5000); return () => clearTimeout(id); }, [L, lit, place, path, set]);
  useEffect(() => { const f = () => L?.scroll(story ? 0 : scrollY / (innerHeight * 0.62)); f(); addEventListener("scroll", f, { passive: true }); return () => removeEventListener("scroll", f); }, [L, path, story]);

  const flags = useMemo<Flag[]>(() => { const done = (id: string) => progress[`t-${id}`]?.status === "done"; return own ?? (spot ? contentFlags(path, spot, done, progress[decodeURIComponent(path.split("/")[2])]?.status === "done") : placeFlags(path, place, done, reached)); }, [own, path, place, progress, reached]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { planted.current = flags; }, [flags]);
  return (
    <>
      <canvas ref={cv} aria-hidden className={cn("stage-canvas", lit && "is-lit")} />
      <div className="stage-veil" aria-hidden />
      {L && lit && <Flags L={L} flags={flags} path={path} story={story} />}
      {place === "career" && !story && <CareerMarks />}
    </>
  );
}

const shiftOf = ({ rise, off, offN }: View) => ({ rise, off, offN });
/** the viewpoint and the leading trail for a page */
function stand(G: Ground, path: string, place: Place, spot: Spot | null, scene: Scene | null): [View | null, TrailId | "all" | null] {
  const at = (id: TrailId, t: number): [number, number] => { const p = G.trails[id].point(t); return [p[0] / W + 0.5, p[2] / W + 0.5]; };
  if (scene && scene.kind !== "auto" && (!("trail" in scene) || mountainOf(scene.trail) === place)) return scene.kind === "whole" ? [wholeView(G, scene.from), "all"] : scene.kind === "face" ? [faceView(G, scene.trail), scene.trail] : [trailView(G, scene.trail, scene.t, scene.span), scene.trail];
  if (spot) return [trailView(G, spot.trail, spot.t, Math.max(0.03, (spot.to - spot.from) / 2)), spot.trail];
  if (path === "/login") return [{ ...wholeView(G), off: 0.06 }, "all"]; // between the words and the form
  const w = whereIs(path, place), side = sideOf(path); if (!w) return [wholeView(G), "all"];
  if (side) return [trailView(G, side, w.t ?? 0, 0.14), side];
  if (w.at) { const near = LAKESIDE.some((c) => c.label === w.name) && place === "learn" ? LAKESIDE : BASECAMP[place]; return [campView(G, w.at, near.filter((c) => c.label !== w.name).map((c) => c.at)), null]; }
  return [campView(G, at("plan", w.t ?? 0), LOOKOUTS.filter((l) => l.label !== w.name).map((l) => at("plan", l.t)), { tar: [...G.at(...G.summit)].map((x, i) => (i === 1 ? 1.1 : x * 0.7 + G.trails.plan.point(w.t ?? 0)[i] * 0.3)) as View["tar"] }), "all"];
}

/** Flags follow the ground every frame. When labels would collide or cover the title, the less important ones fold to a dot. */
function Flags({ L, flags, path, story }: { L: Landscape; flags: Flag[]; path: string; story: boolean }) {
  const box = useRef<HTMLDivElement>(null), born = useRef(new Map<string, number>()), set = useLandscape((s) => s.set);
  useEffect(() => {
    // a flag that was already there stays; new ones come up one after another, once the camera is on its way
    const els = [...(box.current?.children ?? [])] as HTMLElement[], t0 = performance.now() + 380, was = born.current; born.current = new Map(flags.map((f, i) => [f.key, was.get(f.key) ?? (f.key === useLandscape.getState().hot ? 0 : t0 + Math.min(i, 12) * 40)])); let floor = 1e9, left = 0, keep: number[][] = [], size: { w: number; h: number }[] = [];
    const measure = () => { left = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--pl")) || 0; floor = story ? 1e9 : skyFloor() - 12; document.querySelector<HTMLElement>(".stage-veil")?.style.setProperty("--floor", floor > 0 ? `${Math.min(4000, Math.round(floor))}px` : "4000px"); /* looks.css: where the page's own content starts */ keep = [...document.querySelectorAll<HTMLElement>("[data-sky], .head-sheet")].map((e) => { const r = e.getBoundingClientRect(); return [r.left - 8, r.top + scrollY - 4, r.right + 8, r.bottom + scrollY + 4]; }); size = els.map((e) => { const l = e.querySelector<HTMLElement>(".lb")!; return { w: l.offsetWidth, h: l.offsetHeight }; }); };
    // reading a style makes the browser work the whole page out again, so nothing is read while the camera moves: the menu's width (--pl) changes only with these
    const again = () => { measure(); L.look(); }; measure(); const pinned = new MutationObserver(again); pinned.observe(document.documentElement, { attributes: true, attributeFilter: ["data-pane"] });
    const shown = els.map((e) => e.style.opacity === "1"), show = (i: number, on: boolean) => { if (shown[i] === on) return; shown[i] = on; const e = els[i]; e.style.opacity = on ? "1" : "0"; e.style.pointerEvents = on ? "auto" : "none"; e.tabIndex = on ? 0 : -1; };
    els.forEach((e, i) => { e.style.pointerEvents = shown[i] ? "auto" : "none"; e.tabIndex = shown[i] ? 0 : -1; }); const t1 = setTimeout(again, 500), t2 = setTimeout(again, 1600);
    // a look that stands still draws no frames of its own, so ask for one as each new flag's turn comes
    const last = Math.max(0, ...born.current.values()), wake = setInterval(() => { L.look(); if (performance.now() > last + 40) clearInterval(wake); }, 40); addEventListener("resize", measure);
    // a page changes height as it is used and as its content arrives, and flags must stay clear of its cards
    const grow = new ResizeObserver(again); grow.observe(document.body);
    const order = flags.map((_, i) => i).sort((a, b) => (flags[b].pri ?? 0) - (flags[a].pri ?? 0));
    // the one being pointed at, here or in the contents, is labelled before any other
    let seq = order; const point = () => { const h = useLandscape.getState().hot, k = flags.findIndex((f) => f.key === h); flags.forEach((f, i) => els[i]?.classList.toggle("is-hot", i === k)); seq = k < 0 ? order : [k, ...order.filter((i) => i !== k)]; L.look(); }, unhot = useLandscape.subscribe((s, p) => { if (s.hot !== p.hot) point(); }); point();
    const off = L.onFrame((cam) => {
      const G = L.here; if (!G) return;
      const now = performance.now(), top = scrollY /* read once, before any flag moves */, used: number[][] = [], dots: [number, number, number][] = [], calm = (cam.k > 0.55 && !L.flat) || cam.cloud > 0.3, hot = useLandscape.getState().hot;
      const at = new Map<number, [number, number]>();
      for (const i of order) { const f = flags[i], e = els[i], tr = G.trails[f.trail]; if (!e) continue; if (!tr) { show(i, false); continue; } const p = f.at ? G.at(f.at[0], f.at[1]) : tr.point(f.t), [x, y, q] = L.project([p[0], p[1] + 0.03, p[2]]), vis = !calm && q > 0 && now > born.current.get(f.key)! && x > left && x < L.w - 10 && y > 74 && y < Math.min(L.h - 8, floor - top) && !keep.some((u) => x > u[0] - 6 && x < u[2] + 6 && y > u[1] - top - 6 && y < u[3] - top + 6) && (f.key === hot || L.sees(cam.eye, [p[0], p[1] + 0.07, p[2]]));
        show(i, vis); if (!vis) { delete e.dataset.lb; continue; } e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; dots.push([x, y, i]); at.set(i, [x, y]); }
      for (const i of seq) { const f = flags[i], e = els[i], p = at.get(i); if (!p) continue; const [x, y] = p; if (f.dotOnly && f.key !== hot) { if (e.dataset.lb !== "dot") e.dataset.lb = "dot"; continue; }
        const { w, h } = size[i] ?? { w: 120, h: 40 }, spots: [string, number, number][] = [["up", x - 18, y - 44 - h], ["upr", x + 18 - w, y - 44 - h], ["right", x + 16, y - h / 2], ["left", x - 16 - w, y - h / 2], ["tall", x - 18, y - 92 - h], ["tallr", x + 18 - w, y - 92 - h]]; let put = "dot";
        // a label stays where it is for as long as it fits. Otherwise pointing at one would move it out from under the pointer, and back again
        const had = L.flying ? -1 : spots.findIndex((s) => s[0] === e.dataset.lb); if (had > 0) spots.unshift(...spots.splice(had, 1));
        for (const [n, lx, ly] of spots) { const r = [lx, ly, lx + w, ly + h]; if (lx < left + 6 || r[2] > L.w - 8 || ly < 70 || r[3] > Math.min(L.h - 4, floor - top)) continue; if (dots.some(([dx, dy, k]) => k !== i && dx > r[0] - 7 && dx < r[2] + 7 && dy > r[1] - 7 && dy < r[3] + 7) || used.some((u) => r[0] < u[2] + 6 && r[2] > u[0] - 6 && r[1] < u[3] + 5 && r[3] > u[1] - 5) || (n !== "right" && n !== "left" && used.some((u) => x > u[0] - 3 && x < u[2] + 3 && y - 8 > u[1] && r[3] < u[3])) || keep.some((u) => r[0] < u[2] && r[2] > u[0] && r[1] < u[3] - top && r[3] > u[1] - top)) continue; put = n; used.push(r); break; }
        if (put !== "dot" && put !== "right" && put !== "left") used.push([x - 1, y - (put.startsWith("tall") ? 92 : 44), x + 1, y - 8]); if (e.dataset.lb !== put) e.dataset.lb = put; }
    });
    return () => { off(); unhot(); clearTimeout(t1); clearTimeout(t2); clearInterval(wake); pinned.disconnect(); grow.disconnect(); removeEventListener("resize", measure); };
  }, [L, flags, story]);
  return (
    <nav ref={box} className="stage-flags" aria-label="Places on the mountain" key={path}>
      {flags.map((f) => { const inner = <><i /><u /><span className="lb">{f.label}{f.sub && <small>{f.sub}</small>}</span></>, cls = cn("flag", `is-${f.state}`), on = { onPointerEnter: () => set({ hot: f.key }), onPointerLeave: () => { if (useLandscape.getState().hot === f.key) set({ hot: null }); } };
        return f.href ? <Link key={f.key} href={f.href} aria-current={f.href === path ? "page" : undefined} {...on} className={cls} style={{ opacity: 0 }}>{inner}</Link> : f.onClick ? <button key={f.key} onClick={f.onClick} aria-pressed={f.pressed} {...on} className={cls} style={{ opacity: 0 }}>{inner}</button> : <div key={f.key} className={cls} style={{ opacity: 0 }}>{inner}</div>; })}
    </nav>
  );
}
