import type { ReactNode } from 'react'

import { BucketCard } from '@/components/BucketCard'
import { computeBuckets } from '@/lib/money'
import type { Bucket } from '@/features/categories/hooks'
import { useEntries } from '@/features/entries/hooks'
import { extrasTotal, useExtras } from '@/features/extras/hooks'
import { scopeBudgetCents, scopeSpentCents } from '@/features/pace/pace'
import type { Month } from '@/features/months/hooks'

interface BucketPanelProps {
  month: Month
  bucket: Bucket
  title: string
  pace: ReactNode
  selected?: boolean
  onToggle?: () => void
}

export function BucketPanel({ month, bucket, title, pace, selected, onToggle }: BucketPanelProps) {
  const { data: entries } = useEntries(month.id)
  const { data: extras } = useExtras(month.id)

  const buckets = computeBuckets(month.net_income_cents, {
    essentialPct: month.essential_pct,
    funPct: month.fun_pct,
    investPct: month.invest_pct,
  })
  const budget = scopeBudgetCents(buckets, extrasTotal(extras), bucket)
  const spent = scopeSpentCents(entries ?? [], bucket)

  return (
    <BucketCard
      title={title}
      bucket={bucket}
      budgetCents={budget}
      spentCents={spent}
      pace={pace}
      selected={selected}
      onToggle={onToggle}
    />
  )
}
