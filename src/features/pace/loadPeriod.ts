type PeriodKey = { scope: string; kind: string; period_start: string }

export async function loadPeriod<T extends PeriodKey, R extends PeriodKey>(
  expected: T[],
  read: () => Promise<R[]>,
  insertMissing: (rows: T[]) => Promise<void>,
) {
  const missingFrom = (rows: R[]) =>
    expected.filter((e) => !rows.some((r) =>
      r.scope === e.scope && r.kind === e.kind && r.period_start === e.period_start,
    ))

  const existing = await read()
  const missing = missingFrom(existing)
  if (!missing.length) return existing
  await insertMissing(missing)
  const saved = await read()
  if (missingFrom(saved).length) throw new Error('Incomplete pace snapshots')
  return saved
}
