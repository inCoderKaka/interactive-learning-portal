"use client";
// Client side of the cat's drawing worker. One frame is in flight at a time; while it's being drawn, newer poses
// replace each other, so the worker always draws the latest one and the cat never falls behind. Each request carries
// its own metadata (where the cat stands, which way it faces), returned with the drawing, so the pose and the
// position painted together always belong to the same moment and planted paws stay planted.
import type { CatCoat, CoatMarks } from "./coat.ts";
import { coatMarks } from "./coat.ts";
import { draw, solve, type Drawing, type Pose } from "./rig.ts";

export interface LiveFrame<M> { d: Drawing; marks: CoatMarks | null; ms: number; meta: M }

/** Grid cell (cm) for live frames: a little coarser than the stills (0.32), invisible at page sizes. */
export const LIVE_CELL = 0.4;

export class LiveDrawer<M> {
  private worker: Worker | null = null;
  private busy = false;
  private pending: { pose: Pose; coat: CatCoat; meta: M } | null = null;
  private seq = 0;
  private metas = new Map<number, M>();
  private dead = false;
  private readonly onFrame: (f: LiveFrame<M>) => void;
  constructor(onFrame: (f: LiveFrame<M>) => void) {
    this.onFrame = onFrame;
    try {
      this.worker = new Worker(new URL("./draw.worker.ts", import.meta.url), { type: "module" });
      this.worker.onmessage = ({ data }: MessageEvent<{ id: number; d: Drawing; marks: CoatMarks | null; ms: number }>) => {
        const meta = this.metas.get(data.id);
        this.metas.delete(data.id);
        this.busy = false;
        if (this.dead) return;
        if (meta !== undefined) this.onFrame({ d: data.d, marks: data.marks, ms: data.ms, meta });
        this.flush();
      };
      this.worker.onerror = () => { this.worker?.terminate(); this.worker = null; this.busy = false; this.flush(); };
    } catch { this.worker = null; }
  }
  /** Ask for a frame. Cheap: at most one is drawn at a time, and only the newest waiting request is kept. */
  request(pose: Pose, coat: CatCoat, meta: M) {
    this.pending = { pose, coat, meta };
    if (!this.busy) this.flush();
  }
  private flush() {
    const p = this.pending;
    if (!p || this.dead) return;
    this.pending = null;
    if (!this.worker) {
      // no worker (very old browser): draw here, synchronously
      const t0 = performance.now();
      const d = draw(p.pose, { cell: LIVE_CELL });
      this.onFrame({ d, marks: p.coat === "none" ? null : coatMarks(solve(p.pose), p.coat), ms: performance.now() - t0, meta: p.meta });
      return;
    }
    const id = ++this.seq;
    this.metas.set(id, p.meta);
    this.busy = true;
    this.worker.postMessage({ id, pose: p.pose, coat: p.coat, cell: LIVE_CELL });
  }
  dispose() { this.dead = true; this.worker?.terminate(); this.worker = null; this.metas.clear(); }
}
