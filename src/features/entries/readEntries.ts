// PostgREST may cap responses below the requested range. Use the exact count
// to avoid a second request for a normal month and advance by the actual size.
export async function readEntries<T>(
  page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown; count: number | null }>,
) {
  const rows: T[] = []
  const pageSize = 1000
  while (true) {
    const { data, error, count } = await page(rows.length, rows.length + pageSize - 1)
    if (error) throw error
    if (!data?.length) return rows
    rows.push(...data)
    if (count !== null && rows.length >= count) return rows
  }
}
