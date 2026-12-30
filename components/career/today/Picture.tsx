/** Career's Today page in outline, one for each way it can open */
export function DayPicture({ id }: { id: string }) {
  const r = (x: number, y: number, w: number, h: number, c = "var(--color-line2)", rx = 2) => <rect key={`${x}-${y}`} x={x} y={y} width={w} height={h} rx={rx} fill={c} />, a = "var(--color-accent)";
  const body = {
    step: [r(8, 7, 32, 5), r(8, 15, 15, 5, a), ...[0, 1, 2, 3, 4, 5, 6].map((i) => r(8 + i * 9.3, 27, 7.6, 9, i === 2 ? a : undefined)), r(8, 40, 34, 13), r(45, 40, 27, 13)],
    week: [r(8, 7, 24, 5), ...[0, 1, 2, 3, 4, 5, 6].map((i) => r(8 + i * 9.3, 17, 7.6, 36, i === 2 ? a : undefined))],
    since: [r(8, 7, 26, 5), ...[17, 25, 33, 41, 49].flatMap((y) => [r(8, y, 5, 5, a), r(16, y, 34 + (y % 7), 5), r(62, y, 10, 5)])],
  }[id];
  return <svg viewBox="0 0 80 58" className="block w-full rounded-[11px] border border-line" style={{ background: "var(--color-panel2)" }} aria-hidden>{body}</svg>;
}
