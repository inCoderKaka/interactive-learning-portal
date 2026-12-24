import type { Fur, PixelBehaviour } from "@/lib/cat/pixel/kinds";
import { ATLAS, atlasUrl, SHEET, SPRITES, TAIL_INK } from "@/lib/cat/pixel/sheet";
import { Tail, type TailPose } from "@/lib/cat/pixel/tail";

interface Still { cels: number[]; tail: TailPose; x: number; y: number; yaw?: number }
const f = (name: keyof typeof SHEET.anims, at: number, tail: TailPose, yaw?: number): Still => { const a = SHEET.anims[name], i = Math.min(a.s.length - 1, Math.floor(at * a.s.length)); return { cels: [a.s[i], ...(a.hb ? [SHEET.heads.stand.f[0]] : [])], tail, x: a.tx[i], y: a.ty[i], yaw }; };
const sit = (h: "f" | "v" | "u", tail: TailPose): Still => ({ cels: [SHEET.sit.body[0], SHEET.heads.sit[h][0]], tail, x: SHEET.sit.tx[0], y: SHEET.sit.ty[0] });
/** The drawing that stands for each behaviour. */
const STILL: Record<PixelBehaviour, Still> = {
  walk: f("walk", 0.2, "level"), sit: sit("f", "sit"), loaf: f("lie", 0, "floor"), look: sit("u", "sit"), groom: f("lick", 0, "floor"), swish: sit("f", "up"), pounce: f("air", 0.5, "air"), yawn: f("yawn", 0.5, "sit"), sleep: f("sleep", 0, "tuck", 2.7), play: f("swat", 0.42, "floor"), roll: f("roll", 0.35, "floor"),
};

/** One still drawing of the pixel cat, cut from the atlas, with its tail. */
export function PixelStill({ b, fur, scale = 0.5 }: { b: PixelBehaviour; fur: Fur; scale?: number }) {
  const q = STILL[b], cels = q.cels.map((s) => SPRITES[s]), tail = new Tail(q.tail);
  tail.set({ pose: q.tail, yaw: q.yaw }); tail.settle();
  const back: string[] = [], root: string[] = [];
  let x0 = Math.min(...cels.map((c) => c[4])), y0 = Math.min(...cels.map((c) => c[5])), x1 = Math.max(...cels.map((c) => c[4] + c[2])); const y1 = Math.max(...cels.map((c) => c[5] + c[3]));
  tail.pixels(q.x, q.y, (x, y, n, ink, r) => {
    x0 = Math.min(x0, x); x1 = Math.max(x1, x + n); y0 = Math.min(y0, -y - 1);
    const d = `M${x} ${-y - 1}h${n}v1h${-n}z`; back[ink] = (back[ink] ?? "") + d; if (r && ink) root[ink] = (root[ink] ?? "") + d;
  });
  const layer = (paths: string[]) => <svg aria-hidden viewBox={`${x0} ${y0} ${x1 - x0} ${y1 - y0}`} shapeRendering="crispEdges" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>{paths.map((d, i) => d && <path key={i} d={d} fill={TAIL_INK[fur][i]} />)}</svg>;
  return (
    <span style={{ position: "relative", display: "block", width: (x1 - x0) * scale, height: (y1 - y0) * scale }}>
      {layer(back)}
      {cels.map((c, i) => <span key={i} style={{ position: "absolute", left: (c[4] - x0) * scale, top: (c[5] - y0) * scale, width: c[2] * scale, height: c[3] * scale, backgroundImage: `url(${atlasUrl(fur)})`, backgroundSize: `${ATLAS.w * scale}px ${ATLAS.h * scale}px`, backgroundPosition: `${-c[0] * scale}px ${-c[1] * scale}px` }} />)}
      {layer(root)}
    </span>
  );
}
