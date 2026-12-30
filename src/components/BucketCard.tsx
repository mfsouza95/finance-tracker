import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'
import { bucketRest } from '@/lib/money'

import { Badge } from './ui/badge'
import { Money } from './Money'
import { ProgressBar } from './ProgressBar'

export interface BucketCardProps {
  title: string
  bucket: 'essential' | 'fun'
  budgetCents: number
  spentCents: number
  pace: ReactNode
  action?: ReactNode
  /** Categories/entries — rendered inside the same card, below the stats. */
  children?: ReactNode
  className?: string
}

export function BucketCard({
  title,
  bucket,
  budgetCents,
  spentCents,
  pace,
  action,
  children,
  className,
}: BucketCardProps) {
  const rest = bucketRest(budgetCents, spentCents)
  const pct = budgetCents > 0 ? (spentCents / budgetCents) * 100 : null
  const overspent = rest < 0

  return (
    <section
      data-bucket={bucket}
      className={cn(
        'flex flex-col rounded-lg border border-border bg-card p-4',
        className,
      )}
    >
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold">
          <Badge variant={bucket}>{title}</Badge>
        </h2>
        <Money cents={rest} size="xl" sign="sign" className="pod-metric whitespace-nowrap" />
      </header>

      <ProgressBar
        label={`Consumo do orçamento de ${title}`}
        pct={overspent ? 100 : pct ?? 0}
        tone={overspent ? 'negative' : bucket}
        className="mt-3"
      />

      <dl className="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm">
        <div className="flex items-baseline gap-1.5">
          <dt className="text-muted-foreground">Gasto</dt>
          <dd><Money cents={spentCents} tone="neutral" size="sm" /></dd>
        </div>
        <div className="flex items-baseline gap-1.5">
          <dt className="text-muted-foreground">Orçamento</dt>
          <dd><Money cents={budgetCents} tone="neutral" size="sm" /></dd>
        </div>
        <div className="flex items-baseline gap-1.5">
          <dt className="text-muted-foreground">Consumo</dt>
          <dd className="tabular-nums">
            {pct === null ? 'Sem orçamento' : `${pct.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`}
          </dd>
        </div>
      </dl>

      <div className="mt-4 border-t pt-3">{pace}</div>
      {action && <div className="mt-4">{action}</div>}

      {children && (
        <div className="mt-3 max-h-[45dvh] overflow-y-auto border-t border-border pt-1">
          {children}
        </div>
      )}
    </section>
  )
}
