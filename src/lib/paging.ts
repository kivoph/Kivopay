/** The API returns at most 1000 rows per call. Read every page so totals are never cut short. */
export async function all<T = any>(query: () => { range: (a: number, b: number) => PromiseLike<{ data: unknown; error: { message: string } | null }> }): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await query().range(from, from + 999);
    if (error) throw new Error(error.message);
    const part = (data ?? []) as T[];
    out.push(...part);
    if (part.length < 1000) return out;
  }
}
