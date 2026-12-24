import type { Fur, PixelBehaviour } from "@/lib/cat/pixel/kinds";
import { ATLAS, atlasUrl, SHEET, SPRITES } from "@/lib/cat/pixel/sheet";

const f = (name: keyof typeof SHEET.anims, i: number) => [SHEET.anims[name][0][i]];
const sit = (h: "f" | "v" | "u", i = 0) => [SHEET.sit.body[i], SHEET.sit.heads[h][0]];
/** The drawing that stands for each behaviour. */
const STILL: Record<PixelBehaviour, number[]> = {
  walk: f("walk", 6), sit: sit("f"), loaf: f("lie", 0), look: sit("u"), groom: f("lick", 0), swish: sit("f", 8), pounce: f("air", 4), yawn: f("yawn", 6), sleep: f("sleep", 0), play: f("swat", 7), roll: f("roll", 6),
};

/** One still drawing of the pixel cat, cut from the atlas. */
export function PixelStill({ b, fur, scale = 0.5 }: { b: PixelBehaviour; fur: Fur; scale?: number }) {
  const cels = STILL[b].map((s) => SPRITES[s]);
  const x0 = Math.min(...cels.map((c) => c[4])), y0 = Math.min(...cels.map((c) => c[5])), x1 = Math.max(...cels.map((c) => c[4] + c[2])), y1 = Math.max(...cels.map((c) => c[5] + c[3]));
  return (
    <span style={{ position: "relative", display: "block", width: (x1 - x0) * scale, height: (y1 - y0) * scale }}>
      {cels.map((c, i) => <span key={i} style={{ position: "absolute", left: (c[4] - x0) * scale, top: (c[5] - y0) * scale, width: c[2] * scale, height: c[3] * scale, backgroundImage: `url(${atlasUrl(fur)})`, backgroundSize: `${ATLAS.w * scale}px ${ATLAS.h * scale}px`, backgroundPosition: `${-c[0] * scale}px ${-c[1] * scale}px` }} />)}
    </span>
  );
}
