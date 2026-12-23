// The query returns newest first. Map insertion order puts the category
// with the most recent purchase first, without sorting or mutating the cache.
export function groupEntries<T extends { category_id: string | null }>(
  entries: T[],
  categories: { id: string; name: string; archived: boolean }[],
) {
  const active = new Map(categories.filter((c) => !c.archived).map((c) => [c.id, c.name]))
  const groups = new Map<string | null, { name: string; entries: T[] }>()
  for (const entry of entries) {
    const id = entry.category_id
    const group = groups.get(id)
    if (group) {
      group.entries.push(entry)
      continue
    }
    const name = id === null ? 'Sem categoria' : active.get(id)
    if (name !== undefined) groups.set(id, { name, entries: [entry] })
  }
  // Categories without purchases retain the alphabetical query order.
  for (const [id, name] of active) {
    if (!groups.has(id)) groups.set(id, { name, entries: [] })
  }
  return groups
}
