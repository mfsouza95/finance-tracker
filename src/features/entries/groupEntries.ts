// The query returns newest first. Map insertion order puts the category
// with the most recent purchase first, without sorting or mutating the cache.
export function groupEntries<T extends { category_id: string | null }>(
  entries: T[],
  categories: { id: string; name: string; archived: boolean }[],
) {
  const names = new Map(categories.map((c) => [c.id, c.archived ? `${c.name} (arquivada)` : c.name]))
  const active = new Map(categories.filter((c) => !c.archived).map((c) => [c.id, c.name]))
  const groups = new Map<string | null, { name: string; entries: T[] }>()
  for (const entry of entries) {
    const id = entry.category_id
    const group = groups.get(id)
    if (group) {
      group.entries.push(entry)
      continue
    }
    const name = id === null ? 'Sem categoria' : names.get(id) ?? 'Categoria indisponível'
    groups.set(id, { name, entries: [entry] })
  }
  // Categories without purchases retain the alphabetical query order.
  for (const [id, name] of active) {
    if (!groups.has(id)) groups.set(id, { name, entries: [] })
  }
  return groups
}
