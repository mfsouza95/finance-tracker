import { Banknote, CreditCard, Landmark, CircleHelp } from 'lucide-react'

import { Money } from '@/components/Money'
import { paymentLabels, paymentMethods } from '@/features/entries/entrySchema'
import { useEntries } from '@/features/entries/hooks'
import { useMonth } from '@/features/months/hooks'
import { useSelectedMonth } from '@/features/months/selectedMonth'
import { monthLabel } from '@/lib/dates'
import { paymentTotals } from './paymentTotals'

const icons = { pix: Banknote, debit: Landmark, credit: CreditCard, unknown: CircleHelp }
const labels = { ...paymentLabels, unknown: 'Não informado' }

export function MetricsPage() {
  const { ym } = useSelectedMonth()
  const month = useMonth(ym.year, ym.month)
  const entries = useEntries(month.data?.id)
  const period = monthLabel(ym.year, ym.month)
  const totals = entries.data && paymentTotals(entries.data)

  return (
    <div>
      <h2 className="mb-4 text-lg font-semibold">Métricas</h2>
      <div className="grid grid-cols-1 gap-4 @min-[768px]/shell:grid-cols-2 @min-[1280px]/shell:grid-cols-3">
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
              <Money cents={totals.total} size="xl" tone="negative" className="pod-metric" />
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
                      <dd><Money cents={totals[method]} size="sm" tone="negative" /></dd>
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
    </div>
  )
}
