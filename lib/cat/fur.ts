// Fur (2026-12-12, after the first stills review: "make it a furry cat, but keep it reversible").
// Everything about fur lives in this file. The rig calls `furTufts` once per traced outline when `draw(…, { fur: true })`
// (the default) and inks what it returns. To remove fur entirely, delete this file and the one `furTufts` call in
// rig.ts, or pass `fur: false`.
//
// How it works: the outline stays smooth; fur is drawn as separate tapered tufts growing out of it, the way an
// illustrator adds fur to a line drawing. Each body shape has a fixed set of spots round its edge (the count comes from
// its side-on size, so it never changes while the cat moves). A spot is pushed out to the cat's actual outline and a
// tuft grows there; a spot buried inside another shape fades out. Because the spots belong to the body and not to the
// traced outline, the fur moves smoothly with the cat instead of flickering (2026-12-13: anchoring to the re-traced
// outline made tufts jump every frame). Tufts curl the way the fur lies (down the chest, back along the cheeks, out
// along the tail).
import { add, mul, perp, sub, type V } from "./geom.ts";

/** Per part: tuft length (cm), growth direction (+1 = toward the bone's end b, −1 toward its start a), spacing between
 * tufts along the bone (cm), and density (share of slots that grow a tuft). `top` scales the density on the bone's
 * upper side (the back, for the torso). `fan` grows several tufts per slot, splayed, for very thick fur; `outline` thins
 * the part's own outline underneath so the fur, not the line, defines the shape. Missing parts grow no fur. */
/** Hair style shared by every part (2026-12-13 review: the body's fur was too bold; make it exactly like the tail's):
 * dense fans of three thin hairs, one slot every 0.62 cm along the bone. */
const HAIR = { tuft: 0.62, density: 1, fan: 3 } as const;

export const FUR: Record<string, { len: number; dir: 1 | -1; tuft: number; density: number; top?: number; fan?: number; outline?: number }> = {
  torso: { len: 1.0, dir: -1, ...HAIR },      // belly fluff and the back
  chest: { len: 1.9, dir: 1, ...HAIR, density: 3 }, // the ruff, falling downward (thick: as approved on 2026-12-13)
  neck: { len: 1.5, dir: -1, ...HAIR },
  cheek: { len: 1.5, dir: -1, ...HAIR, density: 3 }, // cheek fluff sweeps backward
  jaw: { len: 0.8, dir: -1, ...HAIR },
  thigh: { len: 0.9, dir: 1, ...HAIR },
  britches: { len: 1.6, dir: 1, ...HAIR },    // the fluffy back of the hind legs
  arm: { len: 1.0, dir: 1, ...HAIR },
  forearm: { len: 0.6, dir: 1, ...HAIR },
  shin: { len: 0.7, dir: 1, ...HAIR },
  tail: { len: 2.3, dir: 1, ...HAIR, outline: 0.3 }, // a bottle-brush: fur hides the outline
};

/** A tuft, in the rig's stroke format (points, base width in cm, taper at the start and end). */
export interface Tuft { pts: V[]; w: number; taper: [number, number]; min?: number }

/** A body shape the fur grows on: a round cone from a (radius ra) to b (radius rb), as drawn on screen, plus its
 * side-on length (which fixes how many tufts it has), a seed and its outline's ink width. */
export interface FurShape { part?: string; a: V; b: V; ra: number; rb: number; len0: number; seed: number; ink: number }

const hash = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/**
 * Tufts anchored to the shapes. `field(q)` is the whole cat's signed distance (negative inside). Each shape's spots run
 * round its edge: along one side, round the far end, back along the other side and round the near end.
 */
export function anchoredTufts(shapes: FurShape[], field: (q: V) => number): Tuft[] {
  const out: Tuft[] = [];
  for (const sh of shapes) {
    const f = FUR[sh.part ?? ""];
    if (!f) continue;
    const { a, b, ra, rb } = sh;
    const ab = sub(b, a), L = Math.hypot(ab[0], ab[1]);
    const u: V = L > 1e-6 ? [ab[0] / L, ab[1] / L] : [1, 0], n = perp(u);
    // the edge's length side on fixes the number of spots; seen at an angle the same spots just sit closer together
    const per0 = 2 * sh.len0 + Math.PI * (ra + rb), N = Math.max(2, Math.round((per0 / f.tuft) * f.density));
    const sides = 2 * L, caps = Math.PI * (ra + rb), per = sides + caps;
    // how much the fur leans along the bone (fades out as the bone turns end-on to the viewer)
    const along = Math.min(1, L / Math.max(0.5, Math.max(ra, rb)));
    for (let k = 0; k < N; k++) {
      const key = sh.seed * 13.7 + k * 7.3;
      let d = ((k + 0.5 + (hash(sh.seed * 3.1) - 0.5) * 0.6) / N) * per;
      // where along the edge: side 1 (a → b on +n), the cap round b, side 2 (b → a on −n), the cap round a
      let p0: V, nrm: V;
      if (d < L) { p0 = add(add(a, mul(u, d)), mul(n, ra + ((rb - ra) * d) / (L || 1))); nrm = n; }
      else if ((d -= L) < Math.PI * rb) { const t = d / (rb || 1); nrm = add(mul(n, Math.cos(t)), mul(u, Math.sin(t))); p0 = add(b, mul(nrm, rb)); }
      else if ((d -= Math.PI * rb) < L) { p0 = add(add(b, mul(u, -d)), mul(n, -(rb + ((ra - rb) * d) / (L || 1)))); nrm = mul(n, -1); }
      else { d -= L; const t = d / (ra || 1); nrm = add(mul(n, -Math.cos(t)), mul(u, -Math.sin(t))); p0 = add(a, mul(nrm, ra)); }
      // a spot buried inside other shapes fades out instead of popping
      const buried = -field(p0);
      const fade = clamp01(1 - (buried - 0.25) / 0.9);
      if (fade <= 0.02) continue;
      // push the spot out (or in) to the cat's actual outline along the edge's normal
      let p = p0;
      for (let it = 0; it < 3; it++) p = add(p, mul(nrm, -field(p)));
      if (Math.abs(field(p)) > 0.35) continue;
      const tan = perp(nrm), lean0 = (tan[0] * u[0] + tan[1] * u[1]) * f.dir * along; // lean toward the growth end
      const grow = mul(tan, lean0);
      const fan = f.fan ?? 1;
      for (let j = 0; j < fan; j++) {
        const hj = key + j * 2.9;
        const Lt = f.len * 1.35 * (0.75 + 0.5 * hash(hj + 1.7)) * (1 - 0.2 * j) * fade;
        const lean = 0.4 + 0.25 * hash(hj + 4.1) + (fan > 1 ? (hash(hj + 8.3) - 0.5) * 0.7 : 0);
        const splay = fan > 1 ? (hash(hj + 6.1) - 0.5) * 0.5 : 0;
        // thick fur starts inside the outline so the tufts cover it
        const base = add(add(p, mul(nrm, fan > 1 ? -0.45 : -0.15)), mul(tan, (j - (fan - 1) / 2) * 0.28));
        const side = add(grow, mul(tan, splay));
        out.push({
          pts: [add(base, mul(side, -Lt * 0.25)), add(base, add(mul(nrm, Lt * 0.5), mul(side, Lt * lean * 0.3))), add(base, add(mul(nrm, Lt * 0.8), mul(side, Lt * lean)))],
          w: Math.min(sh.ink, 0.5) * (fan > 1 ? 0.62 : 0.8) * (0.5 + 0.5 * fade), taper: [0.25, 0.65], min: 0.02,
        });
      }
    }
  }
  return out;
}

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

/** How much of a part's own outline to keep under its fur (1 = all of it). */
export const outlineScale = (part?: string) => FUR[part ?? ""]?.outline ?? 1;
