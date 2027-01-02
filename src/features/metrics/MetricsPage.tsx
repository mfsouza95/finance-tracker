import { Banknote, CreditCard, Landmark, CircleHelp } from 'lucide-react'
import { useState } from 'react'
import { useLocation } from 'react-router-dom'

import { CategoryManager } from '@/features/categories/CategoryManager'
import { useCategories, type Category } from '@/features/categories/hooks'
import { CategoryGroup } from '@/features/entries/CategoryGroup'
import { groupEntries } from '@/features/entries/groupEntries'
import { Statement } from '@/features/entries/Statement'
import type { Scope } from '@/features/entries/statementRows'
import { Money } from '@/components/Money'
import { paymentLabels, paymentMethods } from '@/features/entries/entrySchema'
import { useEntries, type BucketEntry } from '@/features/entries/hooks'
import { useMonth, type Month } from '@/features/months/hooks'
import { useSelectedMonth } from '@/features/months/selectedMonth'
import { monthLabel } from '@/lib/dates'
import { paymentTotals } from './paymentTotals'

const icons = { pix: Banknote, debit: Landmark, credit: CreditCard, unknown: CircleHelp }
const labels = { ...paymentLabels, unknown: 'Não informado' }

export function MetricsPage() {
  const { ym } = useSelectedMonth()
  const month = useMonth(ym.year, ym.month)
  const entries = useEntries(month.data?.id)
  const categories = useCategories()
  const period = monthLabel(ym.year, ym.month)
  const totals = entries.data && paymentTotals(entries.data)

  return (
    <div>
      <h2 className="mb-4 text-lg font-semibold">Métricas</h2>
      <div className="grid grid-cols-1 items-start gap-4 @min-[900px]/shell:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        {month.data && <MetricsStatement key={month.data.id} month={month.data} />}
        <section className="rounded-lg border border-border bg-card p-4">
          <h3 className="text-sm font-medium tracking-wide text-muted-foreground uppercase">
            Gastos por pagamento
          </h3>
          <p className="mt-3 text-sm">Total gasto em {period}</p>
          {month.isError || entries.isError ? (
            <p role="alert">Não foi possível carregar os gastos.</p>
          ) : month.data === null ? (
            <p className="mt-2 text-sm text-muted-foreground">Este mês ainda não foi aberto.</p>
          ) : !totals ? (
            <p role="status">Carregando…</p>
          ) : (
            <>
              <Money cents={totals.total} size="xl" tone="neutral" className="pod-metric" />
              <dl className="mt-4 divide-y border-t">
                {[...paymentMethods, 'unknown' as const].map((method) => {
                  if (method === 'unknown' && !totals.unknown) return null
                  const Icon = icons[method]
                  return (
                    <div key={method} className="flex items-center justify-between gap-2 py-3 text-sm">
                      <dt className="flex items-center gap-2">
                        <Icon className="size-4 text-muted-foreground" aria-hidden />
                        {labels[method]}
                      </dt>
                      <dd><Money cents={totals[method]} size="sm" tone="neutral" /></dd>
                    </div>
                  )
                })}
              </dl>
              <p className="text-xs text-muted-foreground">
                Essencial e Lazer, incluindo depósitos. Gastos pagos com reservas ficam de fora.
              </p>
            </>
          )}
        </section>
      </div>
      {month.data && categories.isError && (
        <p role="alert" className="mt-4 text-sm">Não foi possível carregar as categorias.</p>
      )}
      {month.data && entries.data && categories.data && (
        <CategoryBreakdown month={month.data} entries={entries.data} categories={categories.data} />
      )}
    </div>
  )
}

function MetricsStatement({ month }: { month: Month }) {
  const { state } = useLocation()
  const [scope, setScope] = useState<Scope>(() => {
    if (state?.monthId === month.id && (state.scope === 'essential' || state.scope === 'fun')) {
      return state.scope
    }
    return 'all'
  })
  return <Statement month={month} scope={scope} onScopeChange={setScope} detailed />
}

function CategoryBreakdown({ month, entries, categories }: {
  month: Month
  entries: BucketEntry[]
  categories: Category[]
}) {
  const editable = month.status === 'open'
  return (
    <section className="mt-5">
      <h2 className="mb-3 font-semibold">Gastos por categoria</h2>
      <p className="mb-3 text-sm text-muted-foreground">Totais do mês inteiro, independentes dos filtros do extrato.</p>
      <div className="grid gap-4 @min-[640px]/shell:grid-cols-2">
        {(['essential', 'fun'] as const).map((bucket) => {
          const list = categories.filter((c) => c.bucket === bucket)
          const groups = groupEntries(entries.filter((e) => e.bucket === bucket), list)
          return (
            <div key={bucket} className="min-w-0 rounded-lg border bg-card p-4">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-medium">{bucket === 'essential' ? 'Essencial' : 'Lazer'}</h3>
                {editable && <CategoryManager bucket={bucket} categories={list} />}
              </div>
              {groups.size === 0 && <p className="text-sm text-muted-foreground">Nenhuma categoria</p>}
              {Array.from(groups, ([id, group]) => (
                <CategoryGroup key={id ?? 'uncategorized'} name={group.name} entries={group.entries} editable={editable} />
              ))}
            </div>
          )
        })}
      </div>
    </section>
  )
}
