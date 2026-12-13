// Fur (2026-12-12, after the first stills review: "make it a furry cat, but keep it reversible").
// Everything about fur lives in this file. The rig calls `furTufts` once per traced outline when `draw(…, { fur: true })`
// (the default) and inks what it returns. To remove fur entirely, delete this file and the one `furTufts` call in
// rig.ts, or pass `fur: false`.
//
// How it works: the outline stays smooth; fur is drawn as separate tapered tufts growing out of it, the way an
// illustrator adds fur to a line drawing. Each body shape carries a part name and a position along its bone. Walking the
// outline, a tuft grows wherever a new slot on the bone begins, so tufts are anchored to the body, not to the outline,
// and in motion they travel with it. Each tuft leaves the outline outward and curls the way the fur lies (down the
// chest, back along the cheeks, out along the tail). The two sides of a bone are staggered by half a slot.
import { add, mul, norm, perp, sub, type V } from "./geom.ts";

/** Per part: tuft length (cm), growth direction (+1 = toward the bone's end b, −1 toward its start a), spacing between
 * tufts along the bone (cm), and density (share of slots that grow a tuft). `top` scales the density on the bone's
 * upper side (the back, for the torso). `fan` grows several tufts per slot, splayed, for very thick fur; `outline` thins
 * the part's own outline underneath so the fur, not the line, defines the shape. Missing parts grow no fur. */
/** Hair style shared by every part (2026-12-13 review: the body's fur was too bold; make it exactly like the tail's):
 * dense fans of three thin hairs, one slot every 0.62 cm along the bone. */
const HAIR = { tuft: 0.62, density: 1, fan: 3 } as const;

export const FUR: Record<string, { len: number; dir: 1 | -1; tuft: number; density: number; top?: number; fan?: number; outline?: number }> = {
  torso: { len: 1.0, dir: -1, ...HAIR },      // belly fluff and the back
  chest: { len: 1.9, dir: 1, ...HAIR },       // the ruff, falling downward
  neck: { len: 1.5, dir: -1, ...HAIR },
  cheek: { len: 1.5, dir: -1, ...HAIR },      // cheek fluff sweeps backward
  jaw: { len: 0.8, dir: -1, ...HAIR },
  thigh: { len: 0.9, dir: 1, ...HAIR },
  britches: { len: 1.6, dir: 1, ...HAIR },    // the fluffy back of the hind legs
  arm: { len: 1.0, dir: 1, ...HAIR },
  forearm: { len: 0.6, dir: 1, ...HAIR },
  shin: { len: 0.7, dir: 1, ...HAIR },
  tail: { len: 2.3, dir: 1, ...HAIR, outline: 0.3 }, // a bottle-brush: fur hides the outline
};

/** The nearest body shape: part, position along its bone (0..1), bone length, bone direction, a per-shape seed, and the
 * side of the bone the point is on (±1). */
export interface Near { part?: string; t: number; len: number; bone: V; seed: number; side: number }

/** A tuft, in the rig's stroke format (points, base width in cm, taper at the start and end). */
export interface Tuft { pts: V[]; w: number; taper: [number, number]; min?: number }

const hash = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/**
 * Tufts along one closed outline (evenly spaced points). `near(q)` names the nearest shape; `inside(q)` is true inside
 * the body (used to find the outward side); `ink` is the outline's ink width there, so tufts match the line.
 */
export function furTufts(loop: V[], near: (q: V) => Near, inside: (q: V) => boolean, ink: (q: V) => number): Tuft[] {
  const n = loop.length;
  const out: Tuft[] = [];
  let prevSlot = "";
  for (let i = 0; i < n; i++) {
    const p = loop[i];
    const m = near(p), f = FUR[m.part ?? ""];
    if (!f) { prevSlot = ""; continue; }
    const phase = (m.t * m.len) / f.tuft + m.seed + (m.side > 0 ? 0.5 : 0);
    const slot = `${m.part}:${m.seed}:${m.side}:${Math.floor(phase)}`;
    if (slot === prevSlot) continue;
    prevSlot = slot;
    const k = Math.floor(phase) * 7.3 + m.seed * 13 + (m.side > 0 ? 3 : 0);
    if (hash(k) > f.density * (m.side > 0 ? f.top ?? 1 : 1)) continue;
    // outward normal and the direction the fur lies (along the outline, toward the growth end of the bone)
    const a = loop[(i - 2 + n) % n], b = loop[(i + 2) % n];
    const tan = norm(sub(b, a));
    let nrm = perp(tan);
    if (inside(add(p, mul(nrm, 0.3)))) nrm = mul(nrm, -1);
    const grow = mul(tan, Math.sign(tan[0] * m.bone[0] + tan[1] * m.bone[1]) * f.dir || 1);
    const fan = f.fan ?? 1;
    for (let j = 0; j < fan; j++) {
      const hj = k + j * 2.9;
      const L = f.len * 1.35 * (0.75 + 0.5 * hash(hj + 1.7)) * (1 - 0.2 * j);
      // how far the tuft lies over toward the growth direction; a fan splays its tufts
      const lean = 0.4 + 0.25 * hash(hj + 4.1) + (fan > 1 ? (hash(hj + 8.3) - 0.5) * 0.7 : 0);
      // thick fur starts inside the outline so the tufts cover it
      const base = add(add(p, mul(nrm, fan > 1 ? -0.45 : -0.15)), mul(grow, (j - (fan - 1) / 2) * 0.28));
      out.push({
        pts: [add(base, mul(grow, -L * 0.25)), add(base, add(mul(nrm, L * 0.5), mul(grow, L * lean * 0.3))), add(base, add(mul(nrm, L * 0.8), mul(grow, L * lean)))],
        // thin hairs: the same width everywhere as along the tail, whatever the part's outline weight
        w: Math.min(ink(p), 0.5) * (fan > 1 ? 0.62 : 0.8), taper: [0.25, 0.65], min: 0.02,
      });
    }
  }
  return out;
}

/** How much of a part's own outline to keep under its fur (1 = all of it). */
export const outlineScale = (part?: string) => FUR[part ?? ""]?.outline ?? 1;
