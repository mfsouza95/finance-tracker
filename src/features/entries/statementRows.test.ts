import { expect, it, vi } from 'vitest'

import type { Category } from '@/features/categories/hooks'
import type { Fund } from '@/features/funds/hooks'
import { paymentTotals } from '@/features/metrics/paymentTotals'

import type { BucketEntry } from './hooks'
import { readEntries } from './readEntries'
import { filterRows, statementRows, type Outflow } from './statementRows'

const entry: BucketEntry = {
  id: 'a', month_id: 'm', amount_cents: 30_000, paid_on: '2026-10-31',
  created_at: '2026-11-10T10:00:00.123456+00:00', payment_method: null,
  bucket: 'essential', category_id: 'c', note: null, fund_flow: 'in', fund_id: null,
  recurring_template_id: null, installment_index: null, recurring_templates: null,
}
const bank = { id: 'bank', active: true, name: 'Viagem' } as Fund
const category = { id: 'c', name: 'Mercado', archived: true } as Category
const outflow: Outflow = {
  ...entry, id: 'b', fund_flow: 'out', fund_id: bank.id, amount_cents: 12_000,
  created_at: '2026-11-10T07:00:00.123455-03:00', payment_method: 'pix',
}
const empty = { search: '', category: '', date: '', payment: '' }

it('orders by effective day, then microseconds and id without sorting the accounting query', () => {
  const late = { ...entry, id: 'z', paid_on: '2026-09-30', created_at: '2026-12-01T00:00:00Z' }
  const entries = [late, entry, { ...entry, id: 'c' }]
  const rows = statementRows(entries, [outflow], [], [bank])
  expect(rows.map((row) => row.entry.id)).toEqual(['c', 'a', 'b', 'z'])
  expect(entries.map((row) => row.id)).toEqual(['z', 'a', 'c'])
  expect(statementRows(entries, [{ ...outflow, note: 'Nova nota' }], [], [bank])
    .map((row) => row.entry.id)).toEqual(['c', 'a', 'b', 'z'])
})

it('keeps both deposits in their buckets and outflows only in Todos', () => {
  const entries: BucketEntry[] = [entry, { ...entry, id: 'f', bucket: 'fun', amount_cents: 20_000, category_id: null }]
  const rows = statementRows(entries, [outflow], [category], [bank])
  expect(filterRows(rows, 'all', empty)).toHaveLength(3)
  expect(filterRows(rows, 'essential', empty).map((row) => row.entry.id)).toEqual(['a'])
  expect(filterRows(rows, 'fun', empty).map((row) => row.entry.id)).toEqual(['f'])
  expect(paymentTotals(entries)).toMatchObject({ total: 50_000, unknown: 50_000, pix: 0 })
  expect(filterRows(rows, 'all', { ...empty, search: 'MERCADO', payment: 'unknown', date: entry.paid_on }))
    .toHaveLength(1)
  expect(filterRows(rows, 'all', { ...empty, category: 'none' })).toHaveLength(1)
})

it('keeps outflows neutral regardless of payment, note and fund lifecycle', () => {
  const rows = statementRows([], [
    outflow,
    { ...outflow, id: 'c', note: 'Teste', fund_id: null, payment_method: null },
  ], [], [{ ...bank, active: false, completed_at: '2026-11-11' }])
  expect(rows).toMatchObject([{ kind: 'outflow', active: false }, { kind: 'outflow', active: false, fundName: 'Viagem' }])
  expect(filterRows(rows, 'all', { ...empty, search: 'teste' })).toHaveLength(1)
})

it('reads all pages even when the server caps responses below the requested size', async () => {
  const page = vi.fn(async (from: number) => ({
    data: [1, 2, 3, 4, 5].slice(from, from + 2), count: 5, error: null,
  }))
  expect(await readEntries(page)).toEqual([1, 2, 3, 4, 5])
  expect(page.mock.calls.map(([from]) => from)).toEqual([0, 2, 4])
})
