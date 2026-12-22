type Page<T> = { data: T[] | null; error: { message: string } | null };

/** Reads every row: the API returns at most 1000 per request. The query needs a stable order. */
export async function fetchAll<T>(
  page: (from: number, to: number) => PromiseLike<Page<T>>,
  size = 1000,
): Promise<T[]> {
  const rows: T[] = [];
  for (;;) {
    const { data, error } = await page(rows.length, rows.length + size - 1);
    if (error) throw new Error(error.message);
    rows.push(...(data ?? []));
    if ((data?.length ?? 0) < size) return rows;
  }
}
