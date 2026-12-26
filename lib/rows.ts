// The database answers with at most 1000 rows at a time: ask again until there are no more.
type Answer<T> = { data: T[] | null; error: { message: string } | null };
export async function allRows<T>(page: (from: number, to: number) => PromiseLike<{ data: unknown[] | null; error: { message: string } | null }>, size = 1000): Promise<Answer<T>> {
  const data: T[] = [];
  for (let at = 0; ; at += size) { const r = await page(at, at + size - 1); if (r.error) return { data: null, error: r.error }; data.push(...((r.data ?? []) as T[])); if ((r.data?.length ?? 0) < size) return { data, error: null }; }
}
