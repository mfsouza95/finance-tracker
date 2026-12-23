import { BucketCard } from '@/components/BucketCard'
import { EmptyState } from '@/components/EmptyState'
import { computeBuckets } from '@/lib/money'
import { CategoryManager } from '@/features/categories/CategoryManager'
import { useCategories, type Bucket } from '@/features/categories/hooks'
import { CategoryGroup } from '@/features/entries/CategoryGroup'
import { groupEntries } from '@/features/entries/groupEntries'
import { useEntries } from '@/features/entries/hooks'
import { extrasTotal, useExtras } from '@/features/extras/hooks'
import type { Month } from '@/features/months/hooks'

interface BucketPanelProps {
  month: Month
  bucket: Bucket
  title: string
}

export function BucketPanel({ month, bucket, title }: BucketPanelProps) {
  const { data: categories } = useCategories()
  const { data: entries } = useEntries(month.id)
  const { data: extras } = useExtras(month.id)
  const isOpen = month.status === 'open'

  const buckets = computeBuckets(month.net_income_cents, {
    essentialPct: month.essential_pct,
    funPct: month.fun_pct,
    investPct: month.invest_pct,
  })
  // Extras bypass the split and raise only the fun budget.
  const budget =
    buckets[bucket] + (bucket === 'fun' ? extrasTotal(extras) : 0)

  const bucketEntries = (entries ?? []).filter((e) => e.bucket === bucket)
  const spent = bucketEntries.reduce((acc, e) => acc + e.amount_cents, 0)
  const bucketCategories = (categories ?? []).filter((c) => c.bucket === bucket)
  const groups = groupEntries(bucketEntries, bucketCategories)

  return (
    <BucketCard
      title={title}
      bucket={bucket}
      budgetCents={budget}
      spentCents={spent}
      action={
        isOpen ? (
          <CategoryManager bucket={bucket} categories={bucketCategories} />
        ) : undefined
      }
    >
      {groups.size === 0 ? (
        <EmptyState
          title="Nenhuma categoria"
          description="Crie categorias para organizar os gastos deste pote."
        />
      ) : (
        <div className="flex flex-col">
          {Array.from(groups, ([id, group]) => (
            <CategoryGroup
              key={id ?? 'uncategorized'}
              name={group.name}
              entries={group.entries}
              editable={isOpen}
            />
          ))}
        </div>
      )}
    </BucketCard>
  )
}
