import type { Category, Bucket } from '@/features/categories/hooks'
import type { Fund } from '@/features/funds/hooks'
import type { Tables } from '@/lib/database.types'

import type { BucketEntry } from './hooks'

export type Scope = 'all' | Bucket
export type Outflow = Pick<Tables<'entries'>,
  'id' | 'month_id' | 'fund_id' | 'fund_flow' | 'amount_cents' | 'paid_on' | 'created_at' | 'note' | 'payment_method'
>

export type StatementRow =
  | { kind: 'bucket'; entry: BucketEntry; category: string; fundName?: string }
  | { kind: 'outflow'; entry: Outflow; fundName?: string; active: boolean }

// Postgres timestamps carry microseconds. Date.parse normalizes offsets but
// truncates to milliseconds, so compare the remaining digits before the UUID.
function microseconds(timestamp: string) {
  const fraction = timestamp.split('.')[1]?.match(/^\d+/)?.[0] ?? ''
  return Date.parse(timestamp) * 1000 + Number(fraction.padEnd(6, '0').slice(3, 6))
}

export function statementRows(
  entries: BucketEntry[],
  outflows: Outflow[],
  categories: Category[],
  banks: Fund[],
) {
  const byCategory = new Map(categories.map((category) => [category.id, category]))
  const byFund = new Map(banks.map((bank) => [bank.id, bank]))
  const rows: StatementRow[] = entries.map((entry) => {
    const category = byCategory.get(entry.category_id ?? '')
    const name = category ? category.name : entry.category_id ? 'Categoria indisponível' : 'Sem categoria'
    return {
      kind: 'bucket',
      entry,
      category: category?.archived ? `${name} (arquivada)` : name,
      fundName: byFund.get(entry.fund_id ?? '')?.name,
    }
  })
  for (const entry of outflows) {
    const bank = byFund.get(entry.fund_id ?? '')
    rows.push({
      kind: 'outflow',
      entry,
      fundName: bank?.name,
      active: !!bank?.active && !bank.completed_at && !bank.deleted_at,
    })
  }
  return rows.sort(({ entry: a }, { entry: b }) =>
    b.paid_on.localeCompare(a.paid_on) ||
    microseconds(b.created_at) - microseconds(a.created_at) ||
    b.id.localeCompare(a.id),
  )
}

export function filterRows(
  rows: StatementRow[],
  scope: Scope,
  filters: { search: string; category: string; payment: string; date: string },
) {
  const search = filters.search.trim().toLocaleLowerCase('pt-BR')
  return rows.filter((row) => {
    const { entry } = row
    if (scope !== 'all' && (row.kind !== 'bucket' || row.entry.bucket !== scope)) return false
    if (filters.date && filters.date !== entry.paid_on) return false
    if (filters.payment && filters.payment !== (entry.payment_method ?? 'unknown')) return false
    if (filters.category && (row.kind !== 'bucket' || (row.entry.category_id ?? 'none') !== filters.category)) {
      return false
    }
    const name = row.kind === 'bucket' ? row.category : row.fundName
    return !search || [entry.note, name].some((value) => value?.toLocaleLowerCase('pt-BR').includes(search))
  })
}
