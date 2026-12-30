import type { ReactNode } from 'react'

import { useEntries } from '@/features/entries/hooks'
import { extrasTotal, useExtras } from '@/features/extras/hooks'
import { computeBuckets, expectedInvestment, monthTotalToSpend, type Buckets } from '@/lib/money'

import type { Month } from './hooks'

interface MonthTotalsProps {
  month: Month
  children: (totals: {
    buckets: Buckets
    totalSpent: number
    extrasCents: number
    toSpend: number
    expected: number
    ready: boolean
  }) => ReactNode
}

// The summary and the overdue notice share the same cached inputs and estimate.
export function MonthTotals({ month, children }: MonthTotalsProps) {
  const entries = useEntries(month.id)
  const extras = useExtras(month.id)
  const buckets = computeBuckets(month.net_income_cents, {
    essentialPct: month.essential_pct,
    funPct: month.fun_pct,
    investPct: month.invest_pct,
  })
  const spent = { essential: 0, fun: 0 }
  for (const entry of entries.data ?? []) {
    spent[entry.bucket] += entry.amount_cents
  }
  const extrasCents = extrasTotal(extras.data)
  return children({
    buckets,
    totalSpent: spent.essential + spent.fun,
    extrasCents,
    toSpend: monthTotalToSpend(month.net_income_cents, buckets, extrasCents),
    expected: expectedInvestment(buckets, spent.essential, spent.fun, extrasCents),
    ready: entries.isSuccess && extras.isSuccess && !entries.isFetching && !extras.isFetching,
  })
}
