import type { BucketEntry } from '@/features/entries/hooks'

// Same entry set as MonthSummary, including deposits but excluding bank spends.
export function paymentTotals(entries: Pick<BucketEntry, 'payment_method' | 'amount_cents'>[]) {
  const totals = { total: 0, pix: 0, debit: 0, credit: 0, unknown: 0 }
  for (const entry of entries) {
    totals.total += entry.amount_cents
    totals[entry.payment_method ?? 'unknown'] += entry.amount_cents
  }
  return totals
}
