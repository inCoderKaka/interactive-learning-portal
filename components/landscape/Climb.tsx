// A side of the mountain drawn as a ridge, with the walked part lit.
import { cn } from "@/components/ui";

/** one side as a profile: its length is how much there is to do, the lit part is what you've done */
export function Ridge({ id, done, scale, beads = false, slim = false }: { id: string; done: (boolean | number)[]; scale: number; beads?: boolean; slim?: boolean }) {
  const n = done.length, w = 100 * scale, y = (x: number) => 30 - 22 * x ** 1.25 - 2.4 * Math.sin(x * 21 + id.length) * (1 - x), seg = (a: number, b: number) => Array.from({ length: 25 }, (_, i) => { const x = a + ((b - a) * i) / 24; return `${i ? "L" : "M"}${(x * 300).toFixed(1)} ${y(x).toFixed(1)}`; }).join(""), runs: [number, number, number][] = [];
  done.forEach((d, i) => { if (!d) return; const r = runs[runs.length - 1]; if (r && r[2] === +d && Math.abs(r[1] - i / n) < 1e-6) r[1] = (i + 1) / n; else runs.push([i / n, (i + 1) / n, +d]); });
  return (
    <span className={cn("relative block", slim ? "h-6" : "h-10")} style={{ width: `${w}%` }} aria-hidden>
      <svg viewBox="0 0 300 36" preserveAspectRatio="none" className="h-full w-full overflow-visible"><path d={seg(0, 1) + "L300 36L0 36Z"} fill="var(--color-text)" opacity=".06" /><path d={seg(0, 1)} fill="none" stroke="var(--color-line2)" strokeWidth="2" strokeDasharray=".1 5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />{runs.map(([a, b, k], i) => <path key={i} opacity={k < 1 ? 0.5 : 1} d={seg(a, b)} fill="none" stroke="var(--color-accent)" strokeWidth="4" strokeLinecap="round" vectorEffect="non-scaling-stroke" />)}</svg>
      {beads && done.map((d, i) => { const x = (i + 1) / n; return <i key={i} className={cn("absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2", d ? "border-accent bg-panel" : "border-line2 bg-panel")} style={{ left: `${x * 100}%`, top: `${(y(x) / 36) * 100}%` }} />; })}
    </span>
  );
}
