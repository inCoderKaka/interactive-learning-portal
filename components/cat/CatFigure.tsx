// Renders a cat Drawing (lib/cat/rig.ts) as SVG. Each layer's ink is masked by the silhouettes of the layers in front of
// it, so the far legs disappear behind the body without painting any background colour. An optional coat fills each
// layer's silhouette and its markings are clipped to it.
import { EYE, type Drawing } from "@/lib/cat/rig";
import type { CoatMarks } from "@/lib/cat/coat";

export interface CoatPaint { base: string; marks?: CoatMarks; /** Line, fur and edge colours from the coat (coatInk); without them they use `color`. */ line?: string; fur?: string; edge?: string }

/** True for a light hex colour (relative luminance above one half). */
const isLight = (c: string) => {
  const m = /^#([0-9a-f]{6})$/i.exec(c);
  if (!m) return false;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.5;
};

export function CatFigure({ d, id, color = "currentColor", coat, scale, className, rig, ground }: {
  d: Drawing; id: string; color?: string; scale: number; className?: string;
  /** Optional coat: a base colour, markings (see lib/cat/coat.ts) and an edge close to the base colour. */
  coat?: CoatPaint;
  /** Optional debug overlay: the blended shapes the outline is traced from. */
  rig?: { g: [number, number][]; r?: number[] }[];
  ground?: boolean;
}) {
  const { x, y, w, h } = d.box;
  const fmt = (n: number) => Math.round(n * 100) / 100;
  // the eye's outline is black, except on a line-only cat on a dark page (its light line means a dark page), where black
  // would vanish into the page showing through the cat: there it takes the line colour
  const lids = !coat && isLight(color) ? color : EYE.line;
  const marks = coat?.marks ? [coat.marks.far, coat.marks.body, coat.marks.front] : [];
  return (
    <svg viewBox={`${fmt(x)} ${fmt(y)} ${fmt(w)} ${fmt(h)}`} width={fmt(w * scale)} height={fmt(h * scale)} className={className} role="img" aria-hidden>
      <defs>
        {d.layers.map((_, i) => i < d.layers.length - 1 && (
          <mask key={i} id={`${id}-m${i}`} maskUnits="userSpaceOnUse" x={x} y={y} width={w} height={h}>
            <rect x={x} y={y} width={w} height={h} fill="white" />
            {d.layers.slice(i + 1).map((l, j) => <path key={j} d={l.fill} fill="black" fillRule="evenodd" />)}
          </mask>
        ))}
        {coat && d.layers.map((l, i) => <clipPath key={i} id={`${id}-c${i}`}><path d={l.fill} clipRule="evenodd" /></clipPath>)}
        {d.eye.ball && <clipPath id={`${id}-eye`}><path d={d.eye.ball} /></clipPath>}
      </defs>
      {ground && <line x1={x} x2={x + w} y1={0} y2={0} stroke={color} strokeOpacity={0.14} strokeWidth={0.12} />}
      {d.layers.map((l, i) => (
        <g key={i}>
          {/* a coat: fur and a near-coat-coloured edge behind the body, so only their outer halves show */}
          {coat && l.fur && <path d={l.fur} fill={coat.fur ?? color} mask={i < d.layers.length - 1 ? `url(#${id}-m${i})` : undefined} />}
          {coat && <path d={l.outline} fill={coat.edge ?? coat.base} mask={i < d.layers.length - 1 ? `url(#${id}-m${i})` : undefined} />}
          {coat && <path d={l.fill} fill={coat.base} fillRule="evenodd" />}
          {marks[i]?.length ? <g clipPath={`url(#${id}-c${i})`}>{marks[i].map((m, j) => <path key={j} d={m.d} fill={m.fill} />)}</g> : null}
          {/* the line-only cat is all outline */}
          {!coat && <path d={l.outline} fill={color} mask={i < d.layers.length - 1 ? `url(#${id}-m${i})` : undefined} />}
          {l.ink && <path d={l.ink} fill={coat?.line ?? color} mask={i < d.layers.length - 1 ? `url(#${id}-m${i})` : undefined} />}
          {/* the interior lines take the coat's colour (the cat colour when there's no coat) */}
          {!coat && l.fur && <path d={l.fur} fill={color} mask={i < d.layers.length - 1 ? `url(#${id}-m${i})` : undefined} />}
          {/* the far legs (and their fur) are set apart from the near ones by being a shade darker */}
          {coat && i === 0 && <g opacity={0.13}><path d={l.fill} fillRule="evenodd" /><path d={l.fur} /></g>}
          {/* the near eye sits on the body layer, in fixed colours so it reads on every coat and page */}
          {i === 1 && (
            <g mask={i < d.layers.length - 1 ? `url(#${id}-m${i})` : undefined}>
              {d.eye.ball && <path d={d.eye.ball} fill={EYE.iris} />}
              {d.eye.pupil && <path d={d.eye.pupil} fill={EYE.pupil} clipPath={`url(#${id}-eye)`} />}
              {d.eye.shine && <path d={d.eye.shine} fill={EYE.shine} clipPath={`url(#${id}-eye)`} />}
              <path d={d.eye.lids} fill={lids} />
            </g>
          )}
        </g>
      ))}
      {rig && (
        <g fill="none" strokeWidth={0.07}>
          {rig.map((s, i) => s.r
            ? <g key={i} stroke="#e5484d"><circle cx={s.g[0][0]} cy={-s.g[0][1]} r={s.r[0]} /><circle cx={s.g[1][0]} cy={-s.g[1][1]} r={s.r[1]} /><line x1={s.g[0][0]} y1={-s.g[0][1]} x2={s.g[1][0]} y2={-s.g[1][1]} stroke="#3e63dd" /></g>
            : <polygon key={i} stroke="#30a46c" points={s.g.map((q) => `${q[0]},${-q[1]}`).join(" ")} />)}
        </g>
      )}
    </svg>
  );
}
