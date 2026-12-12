// Renders a cat Drawing (lib/cat/rig.ts) as SVG. Each layer's ink is masked by the silhouettes of the layers in front of
// it, so the far legs disappear behind the body without painting any background colour. An optional coat fills each
// layer's silhouette and its markings are clipped to it.
import type { Drawing } from "@/lib/cat/rig";
import type { CoatMarks } from "@/lib/cat/coat";

export interface CoatPaint { base: string; marks?: CoatMarks }

export function CatFigure({ d, id, color = "currentColor", coat, scale, className, rig, ground }: {
  d: Drawing; id: string; color?: string; scale: number; className?: string;
  /** Optional coat: a base colour filled inside the outline, plus markings (see lib/cat/coat.ts). */
  coat?: CoatPaint;
  /** Optional debug overlay: the blended shapes the outline is traced from. */
  rig?: { g: [number, number][]; r?: number[] }[];
  ground?: boolean;
}) {
  const { x, y, w, h } = d.box;
  const fmt = (n: number) => Math.round(n * 100) / 100;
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
      </defs>
      {ground && <line x1={x} x2={x + w} y1={0} y2={0} stroke={color} strokeOpacity={0.14} strokeWidth={0.12} />}
      {d.layers.map((l, i) => (
        <g key={i}>
          {coat && <path d={l.fill} fill={coat.base} fillRule="evenodd" />}
          {marks[i]?.length ? <g clipPath={`url(#${id}-c${i})`}>{marks[i].map((m, j) => <path key={j} d={m.d} fill={m.fill} />)}</g> : null}
          <path d={l.ink} fill={color} mask={i < d.layers.length - 1 ? `url(#${id}-m${i})` : undefined} />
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
