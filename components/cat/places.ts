// What the pixel cat can stand on in each portfolio design, read from the page as it is at that moment, and what those
// things do when it lands on them, walks on them or bats at them (lib/cat/pixel/world.ts has the rules, brain.ts the cat).
//
// Two promises: it only stands where there is something to stand on (a visible edge, the tops of letters, a planet), and
// never where it would sit on top of something written or clickable. Nothing here changes the page: the reactions are short
// animations, and a typewriter key goes down as if pressed.
import { ledges } from "@/lib/cat/ledges";
import { PAW, type Place, type PlaceKind, type Touch, type World } from "@/lib/cat/pixel/world";

/** The stage draws its ground this many art pixels above its bottom edge. */
const FLOOR = 4;
/** The room a cat needs on its spot, from its middle: to the back, to the front, up. In art pixels. */
const BACK = 42, FRONT = 40, TALL = 62, STEP = 6, LEAST = 44;

type Box = { left: number; right: number; top: number; bottom: number };
interface Edge { left: number; right: number; top: number; clip?: number; foot?: number }
interface Thing { el: Element; kind: PlaceKind; sub: string; edge: () => Edge | null; own?: boolean }
interface Spot { thing: Thing; f0: number; f1: number; dy: number }

const PLAIN = new Set(["split", "column", "editorial", "gallery"]);
const seen = (el: Element) => !("checkVisibility" in el) || el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
const clear = (c: string) => c === "transparent" || /[,/]\s*0(\.0\d*)?%?\)$/.test(c);
/** Is its top edge something you can see? */
function drawn(el: Element): boolean {
  const s = getComputedStyle(el);
  return (parseFloat(s.borderTopWidth) > 0 && s.borderTopStyle !== "none" && !clear(s.borderTopColor)) || !clear(s.backgroundColor) || s.backgroundImage !== "none";
}
/** A front to hold on to, and not just a line. */
const filled = (el: Element) => { const s = getComputedStyle(el); return !clear(s.backgroundColor) || s.backgroundImage !== "none"; };
/** The same, with a front that claws hold on. */
const face = (el: Element): Edge | null => { const r = el.getBoundingClientRect(); return r.width && r.height ? { left: r.left, right: r.right, top: r.top, foot: r.bottom } : null; };
const box = (el: Element): Edge | null => { const r = el.getBoundingClientRect(); return r.width && r.height ? { left: r.left, right: r.right, top: r.top } : null; };

let pen: CanvasRenderingContext2D | null | undefined;
/** The outline of a heading's tops: for each letter, from where to where it reaches and how high. */
function letters(el: Element): { l: number; r: number; top: number; line: number }[] {
  pen ??= document.createElement("canvas").getContext("2d"); if (!pen) return [];
  const o: { l: number; r: number; top: number; line: number }[] = [], walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), range = document.createRange();
  for (let n = walk.nextNode(); n && o.length < 90; n = walk.nextNode()) {
    const s = getComputedStyle(n.parentElement!); if (s.visibility === "hidden") continue;
    pen.font = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; const text = n.nodeValue ?? "", caps = s.textTransform === "uppercase";
    for (let i = 0; i < text.length && o.length < 90; i++) {
      if (!text[i].trim()) continue; range.setStart(n, i); range.setEnd(n, i + 1); const r = range.getBoundingClientRect(); if (!r.width) continue;
      const m = pen.measureText(caps ? text[i].toUpperCase() : text[i]), asc = m.fontBoundingBoxAscent, all = asc + m.fontBoundingBoxDescent;
      o.push({ l: r.left, r: r.right, top: r.top + (r.height - all) / 2 + asc - m.actualBoundingBoxAscent, line: Math.round(r.top) });
    }
  }
  return o;
}

export function pageWorld(stage: HTMLElement, size: number): World & { free(): void } {
  const root = stage.closest<HTMLElement>(".pf") ?? document.body, layout = root.dataset.layout ?? "", still = root.dataset.motion === "off";
  const ids = new WeakMap<Element, number>(), spots = new Map<string, Spot>(); let count = 0, list: Place[] = [], when = -1e9, where = 0;
  const idOf = (el: Element) => { let n = ids.get(el); if (!n) ids.set(el, n = ++count); return n; };
  const at0 = () => stage.getBoundingClientRect(), all = (q: string) => [...root.querySelectorAll(q)];
  const X = (px: number, r = at0()) => (px - r.left) / size, Y = (py: number, r = at0()) => (r.bottom - py) / size - FLOOR;

  // ---- what each design has to offer ----
  function things(): Thing[] {
    const o: Thing[] = [], put = (q: string, kind: PlaceKind, edge: (el: Element) => Edge | null = box, test: (el: Element) => boolean = seen) => all(q).forEach((el, i) => { if (!had.has(`${kind === "letters"}${idOf(el)}${kind === "keys"}`) && test(el)) { had.add(`${kind === "letters"}${idOf(el)}${kind === "keys"}`); o.push({ el, kind, sub: String(i), edge: () => edge(el) }); } }), had = new Set<string>();
    const both = (el: Element) => seen(el) && drawn(el);
    switch (layout) {
      case "folders":
        // inside the folder: its paws are well below the front's edge, which hides the rest of it
        put(".fd-case", "folder", (el) => { const f = el.querySelector(".fd-front"), c = f && box(f); return c && { left: c.left + 14, right: c.right - 14, top: c.top + 31 * size, clip: c.top }; });
        put(".fd-stop .pf-row", "ledge", box, both); break;
      case "doors":
        put(".dr-frame", "door", (el) => { const r = el.getBoundingClientRect(); return r.width ? { left: r.left - 6, right: r.right + 6, top: r.bottom } : null; });
        put(".dr-cal", "ledge", (el) => { const b = box(el); return b && { ...b, top: b.top + 1 }; }); put(".dr-card", "tile", face, both); break;
      case "computer":
        put(".pc-win", "window", (el) => (el.hasAttribute("data-shut") || el.hasAttribute("data-full") ? null : face(el))); break;
      case "typewriter":
        put(".tw-paper", "stop", (el) => { const r = face(el), m = root.querySelector(".tw-svg")?.getBoundingClientRect(); return r && m ? { ...r, foot: Math.min(r.foot!, m.top + m.height * 0.12) } : r; }, both);
        // the roller, and the row of letters it types on
        put(".tw-svg", "shelf", (el) => { const r = el.getBoundingClientRect(); return r.width ? { left: r.left + r.width * (72 / 900), right: r.left + r.width * (828 / 900), top: r.top + r.height * (51 / 400) } : null; });
        put(".tw-svg", "keys", (el) => { const a = el.querySelector('[data-k="Q"]'), b = el.querySelector('[data-k="P"]'); if (!a || !b) return null; const p = a.getBoundingClientRect(), q = b.getBoundingClientRect(); return p.width ? { left: p.left, right: q.right, top: p.top + p.height * 0.3 } : null; }); break;
      case "planets":
        put(".pl-spot", "planet", (el) => { const r = el.getBoundingClientRect(), g = parseFloat((el as HTMLElement).style.getPropertyValue("--g")) || r.width / 2, half = Math.min(g, 24 * size), x = r.left + r.width / 2; return r.width ? { left: x - half, right: x + half, top: r.top + r.height / 2 - g + 2.5 * size } : null; }); break;
      case "journey": put(".jr-card", "stop", face, both); break;
      case "meet":
        put(".mt-desk .d-top", "shelf"); put(".mt-desk .d-shell", "shelf", box, (el) => el.getBoundingClientRect().height > 60); put(".mt-says", "ledge", box, both); put(".mt-made > article", "tile", face, both); break;
      case "room": { const el = root.querySelector(".rm-stage"); if (el && !el.hasAttribute("data-busy")) for (const g of ledges.get(el) ?? []) o.push({ el, kind: "shelf", sub: g.name, edge: () => { const r = el.getBoundingClientRect(), now = ledges.get(el)?.find((x) => x.name === g.name); return now && r.width ? { left: r.left + now.x0, right: r.left + now.x1, top: r.top + now.y } : null; } }); break; }
    }
    put(".pf-card", "tile", face, both); put("section, .pf-stats, .pf-cover, .pf-skill, footer, .pl-call", "ledge", (el) => (filled(el) ? face(el) : box(el)), (el) => !el.matches(".pf-card .pf-cover") && both(el));
    // in the plain designs even a small heading or a number will do; on the computer they're inside windows
    if (layout !== "computer") put("h1, h2, h3, .pf-stat b, .pf-label, .pf-ed-title, .fd-big > span, .dr-title", "letters", box, (el) => (PLAIN.has(layout) || parseFloat(getComputedStyle(el).fontSize) > 24 * size) && seen(el));
    return o;
  }

  // ---- what must stay free ----
  function written(top: number, bottom: number): (Box & { node: Node })[] {
    const o: (Box & { node: Node })[] = [], range = document.createRange(), skip = new Map<Element, boolean>();
    const out = (el: Element) => { let v = skip.get(el); if (v === undefined) skip.set(el, v = stage.contains(el) || !!el.closest("[aria-hidden=true], script, style") || !seen(el)); return v; };
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const p = n.parentElement; if (!p || !n.nodeValue?.trim()) continue; const r0 = p.getBoundingClientRect(); if (r0.bottom < top - 80 || r0.top > bottom + 80 || !r0.width || out(p)) continue;
      range.selectNodeContents(n); for (const r of range.getClientRects()) o.push({ left: r.left, right: r.right, top: r.top + r.height * 0.2, bottom: r.bottom - r.height * 0.18, node: n });
    }
    for (const el of all("button, input, textarea, select, img, .pf-toggle, .rm-things span")) { if (el.matches("[data-thing], .pl-spot, .tw-key") || out(el) || el.matches(".pf-card img, .pf-cover img")) continue; const r = el.getBoundingClientRect(); if (r.width && r.bottom > top && r.top < bottom) o.push({ left: r.left, right: r.right, top: r.top, bottom: r.bottom, node: el }); }
    return o;
  }

  function scan(): Place[] {
    const H = innerHeight, W = document.documentElement.clientWidth, R = at0(), o: Place[] = [], text = written(0, H), back = BACK * size, front = FRONT * size, tall = TALL * size;
    for (const t of things()) {
      const e = t.edge(); if (!e || e.top < tall || e.top > H + 40 || e.right < 0 || e.left > W || e.right - e.left < (t.kind === "planet" ? 20 : LEAST) * size) continue;
      const w = e.right - e.left, add = (l: number, r: number, dy: number) => { if (r - l < (t.kind === "planet" ? 20 : LEAST) * size) return; const id = `${t.kind}:${idOf(t.el)}:${t.sub}:${Math.round(((l - e.left) / w) * 100)}:${Math.round(dy)}`; spots.set(id, { thing: t, f0: (l - e.left) / w, f1: (r - e.left) / w, dy }); const p = place(id, R); if (p) o.push(p); };
      const top0 = e.clip ?? e.top, free = (x: number, y: number) => x - 12 * size > 0 && x + 12 * size < W && !text.some((b) => b.left < x + front && b.right > x - back && b.top < y - 1 && b.bottom > y - tall && !(t.kind === "folder" && t.el.contains(b.node)) && !(t.kind === "letters" && t.el.contains(b.node) && b.bottom > y + 6));
      const shown = (x: number) => t.kind !== "window" || document.elementsFromPoint(x, e.top + 6).find((q) => q.closest(".pc"))?.closest(".pc-win") === t.el;
      if (t.kind === "planet") { if (free(e.left + w / 2, top0)) add(e.left, e.right, 0); continue; }
      const cs = t.kind === "letters" ? letters(t.el) : null, half = PAW * size;
      // how high its paws would be at x, or null where nothing holds them
      const ground = (x: number): number | null => {
        if (!cs) return top0;
        const under = cs.filter((c) => c.r > x - 21 * size && c.l < x + 23 * size); if (!under.length) return null;
        const y = Math.min(...under.map((c) => c.top)), near = under.filter((c) => c.top < y + 4 * size);
        return near.some((c) => c.l < x - 4 * size) && near.some((c) => c.r > x + 6 * size) ? y : null;
      };
      let from: number | null = null, y0 = 0, last = 0; const end = () => { if (from !== null) add(Math.max(e.left, from - half), Math.min(e.right, last + half), cs ? y0 - e.top : 0); from = null; };
      const a = e.left + Math.min(half, w / 2), b = e.right - Math.min(half, w / 2);
      for (let x = a; ; x = Math.min(b, x + STEP * size)) {
        const y = ground(x), ok = y !== null && y >= tall && y < H && free(x, y) && shown(x);
        if (from !== null && (!ok || Math.abs(y! - y0) > 2 * size)) end();
        if (ok) { if (from === null) { from = x; y0 = y!; } last = x; }
        if (x >= b) break;
      }
      end();
    }
    return o;
  }
  function place(id: string, R = at0()): Place | null {
    const s = spots.get(id); if (!s || !s.thing.el.isConnected) return null; const e = s.thing.edge(); if (!e) return null; const w = e.right - e.left;
    return { id, kind: s.thing.kind, x0: X(e.left + w * s.f0, R), x1: X(e.left + w * s.f1, R), y: Y(e.top + s.dy, R), ...(e.clip === undefined ? {} : { clip: Y(e.clip, R) }), ...(e.foot === undefined ? {} : { foot: Y(e.foot, R) }) };
  }

  // ---- how things answer ----
  const move = (el: Element | null | undefined, frames: Keyframe[], ms: number, easing = "cubic-bezier(.3, 0, .3, 1)") => { if (el && !still) el.animate(frames, { duration: ms, easing, composite: "add" }); };
  function touch(id: string, how: Touch, x: number) {
    const s = spots.get(id); if (!s) return; const { el, kind } = s.thing, px = at0().left + x * size;
    if (kind === "keys") {
      if (how === "off") return; let best: Element | null = null, far = 26 * size;
      for (const k of el.querySelectorAll('[data-k="Q"], [data-k="W"], [data-k="E"], [data-k="R"], [data-k="T"], [data-k="Y"], [data-k="U"], [data-k="I"], [data-k="O"], [data-k="P"]')) { const r = k.getBoundingClientRect(), d = Math.abs(r.left + r.width / 2 - px); if (d < far) { far = d; best = k; } }
      if (best) { best.classList.remove("down"); void best.getBoundingClientRect(); best.classList.add("down"); el.classList.toggle("hit"); } return;
    }
    if (kind === "door") { if (how === "scratch") move(el.querySelector(".dr-swing"), [{ transform: "none" }, { transform: "rotateY(-5deg)", offset: 0.35 }, { transform: "rotateY(-1.5deg)", offset: 0.7 }, { transform: "none" }], 190); return; }
    if (kind === "folder") { if (how !== "step" && how !== "scratch") move(el.querySelector(".fd-front"), [{ transform: "none" }, { transform: "perspective(700px) rotateX(-7deg)", offset: 0.4 }, { transform: "none" }], 420); return; }
    if (how === "bat" && layout === "meet") {
      const lamp = el.closest("svg")?.querySelectorAll<SVGElement>(".d-lamp, .d-shade"), r = lamp?.[0]?.getBoundingClientRect();
      if (lamp && r && Math.abs(r.left + r.width / 2 - px) < 70 * size) { lamp.forEach((q) => { q.style.transformBox = "view-box"; q.style.transformOrigin = "76px 232px"; move(q, [0, 5, -3.4, 2.2, -1.2, 0].map((d) => ({ transform: `rotate(${d}deg)` })), 1300, "ease-in-out"); }); return; }
    }
    // small and quick: a push you notice, and never the size of the thing's own animations
    if (how === "bat" && (kind === "tile" || kind === "letters" || kind === "window")) { const d = x > (X(el.getBoundingClientRect().left) + X(el.getBoundingClientRect().right)) / 2 ? 1 : -1; move(el, [0, 2.2, -1.1, 0.4, 0].map((v) => ({ transform: `translateX(${v * d}px)` })), 340); }
    else if (how === "land" && (kind === "tile" || kind === "window" || kind === "stop")) move(el, [{ transform: "none" }, { transform: "translateY(2px)", offset: 0.3 }, { transform: "none" }], 260);
  }

  const bar = () => (layout === "computer" ? root.querySelector(".pc-bar") : null), sky = layout === "planets" ? root.querySelector(".pl-sky") : null;
  return {
    places() { const now = performance.now(); if (now - when > 400 || (now - when > 90 && Math.abs(scrollY - where) > 2)) { list = scan(); when = now; where = scrollY; if (spots.size > 600) for (const k of [...spots.keys()].slice(0, 300)) spots.delete(k); } return list; },
    at: (id) => place(id), touch,
    bare(x0, x1, y0, y1) { const r = at0(), px = (x: number) => r.left + x * size, py = (y: number) => r.bottom - (y + FLOOR) * size, t = py(y1), b = py(y0); return !written(t, b).some((q) => q.left < px(x1) && q.right > px(x0) && q.top < b && q.bottom > t); },
    floor() { const b = bar(); return b ? Math.max(0, Y(b.getBoundingClientRect().top)) : 0; },
    height: () => innerHeight / size,
    // among the planets a leap goes a long way
    get g() { return sky && sky.getBoundingClientRect().bottom > innerHeight * 0.6 ? 0.3 : 1; },
    free() { spots.clear(); list = []; },
  };
}
