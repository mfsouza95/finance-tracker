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
  selected?: boolean
  onToggle?: () => void
  className?: string
}

export function BucketCard({
  title,
  bucket,
  budgetCents,
  spentCents,
  pace,
  selected,
  onToggle,
  className,
}: BucketCardProps) {
  const rest = bucketRest(budgetCents, spentCents)
  const pct = budgetCents > 0 ? (spentCents / budgetCents) * 100 : null
  const overspent = rest < 0

  return (
    <section
      data-bucket={bucket}
      className={cn(
        'relative flex flex-col rounded-lg border border-border bg-card p-4 @min-[900px]/shell:p-5',
        selected && 'ring-1 ring-[var(--bucket-accent)]',
        className,
      )}
    >
      {onToggle && (
        <button
          type="button"
          className="absolute inset-0 cursor-pointer rounded-lg hover:bg-foreground/5"
          aria-pressed={selected}
          aria-label={`Filtrar lançamentos por ${title}`}
          onClick={onToggle}
        />
      )}
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold">
          <Badge variant={bucket}>{title}</Badge>
          {selected && <span className="ml-2 text-xs">Selecionado</span>}
        </h2>
        <div className="min-w-0 text-right">
          <p className="text-xs text-muted-foreground">Saldo disponível</p>
          <Money cents={rest} tone="balance" size="xl" sign="sign" className="pod-metric break-words" />
        </div>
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
    </section>
  )
}
