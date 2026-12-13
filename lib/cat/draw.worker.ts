// Draws the line-art cat off the main thread (2026-12-13: the line-art cat is the live cat). A frame takes about
// 9 ms, so drawing it here keeps the page responsive whatever else is going on.
//   in:  { id, pose, coat, cell }
//   out: { id, d: Drawing, marks: CoatMarks | null, ms }
import { coatMarks, type CatCoat } from "./coat.ts";
import { draw, solve, type Pose } from "./rig.ts";

interface Req { id: number; pose: Pose; coat: CatCoat; cell: number }

self.onmessage = ({ data }: MessageEvent<Req>) => {
  const t0 = performance.now();
  const d = draw(data.pose, { cell: data.cell });
  const marks = data.coat === "none" ? null : coatMarks(solve(data.pose), data.coat);
  (self as unknown as Worker).postMessage({ id: data.id, d, marks, ms: performance.now() - t0 });
};
