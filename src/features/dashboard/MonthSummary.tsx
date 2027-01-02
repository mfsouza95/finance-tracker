import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Money } from '@/components/Money'
import { ExtrasDialog } from '@/features/extras/ExtrasDialog'
import { CloseMonthDialog } from '@/features/months/CloseMonthDialog'
import { MonthSettingsDialog } from '@/features/months/MonthSettingsDialog'
import { MonthTotals } from '@/features/months/MonthTotals'
import { useReopenMonth } from '@/features/months/hooks'
import type { Month } from '@/features/months/hooks'

export function MonthSummary({ month }: { month: Month }) {
  const reopenMonth = useReopenMonth()
  const isOpen = month.status === 'open'

  return (
    <MonthTotals month={month}>
      {({ buckets, totalSpent, extrasCents, toSpend, expected, ready }) => (
        <section
          aria-label="Resumo do mês"
          className="flex h-full flex-col rounded-lg border border-border bg-card p-4"
        >
          <header className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-medium tracking-wide text-muted-foreground uppercase">
              Visão do mês
            </h2>
            <Badge variant={isOpen ? 'secondary' : 'outline'}>
              {isOpen ? 'Aberto' : 'Fechado'}
            </Badge>
          </header>

          <p className="mt-3 text-sm text-muted-foreground">
            {isOpen ? 'Investimento previsto' : 'Investimento realizado'}
          </p>
          {isOpen ? (
            ready ? <Money cents={expected} size="xl" className="pod-metric" /> : '—'
          ) : (
            month.invested_cents === null ? '—' : <Money cents={month.invested_cents} size="xl" className="pod-metric" />
          )}
          <p className="text-sm">
            Meta inicial ({month.invest_pct}%) <Money cents={buckets.invest} tone="neutral" size="sm" />
          </p>
          {ready && (
            <p className="text-sm">
              {!isOpen && 'Previsão · '}
              {expected === buckets.invest ? 'Igual à meta' : (
                <>
                  <Money cents={expected - buckets.invest} sign="sign" size="sm" />
                  {expected > buckets.invest ? ' acima da meta' : ' abaixo da meta'}
                </>
              )}
            </p>
          )}

          <dl className="mt-4 grid min-h-0 flex-1 grid-cols-2 gap-x-4 gap-y-2 overflow-y-auto pr-1 text-sm">
            <div>
              <dt className="text-muted-foreground text-xs">Renda líquida</dt>
              <dd>
                <Money cents={month.net_income_cents} size="sm" tone="neutral" />
              </dd>
            </div>
            {ready && (
              <div>
                <dt className="text-muted-foreground text-xs">Extras</dt>
                <dd>
                  <Money cents={extrasCents} size="sm" sign="sign" />
                </dd>
              </div>
            )}
            <div>
              <dt className="text-muted-foreground text-xs">Total para gastar</dt>
              <dd>
                {ready ? <Money cents={toSpend} size="sm" tone="neutral" /> : '—'}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground text-xs">Gasto no mês</dt>
              <dd>
                {ready ? <Money cents={totalSpent} size="sm" tone="neutral" /> : '—'}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground text-xs">Restante do mês</dt>
              <dd>{ready ? <Money cents={toSpend - totalSpent} sign="sign" size="sm" /> : '—'}</dd>
            </div>
            {!isOpen && (
              <div>
                <dt className="text-muted-foreground text-xs">Investimento previsto</dt>
                <dd>{ready ? <Money cents={expected} size="sm" /> : '—'}</dd>
              </div>
            )}
          </dl>

          <div className="mt-auto flex flex-wrap gap-2 pt-4">
            {isOpen ? (
              <>
                <MonthSettingsDialog month={month} />
                <ExtrasDialog month={month} />
                <CloseMonthDialog key={month.id} month={month} expected={expected} disabled={!ready} />
              </>
            ) : (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={reopenMonth.isPending}
                  onClick={() => {
                    if (
                      confirm(
                        'Reabrir o mês? O resumo salvo será descartado e recalculado no próximo fechamento.',
                      )
                    ) {
                      reopenMonth.mutate(month.id)
                    }
                  }}
                >
                  {reopenMonth.isPending ? 'Reabrindo…' : 'Reabrir mês'}
                </Button>
                <ExtrasDialog month={month} />
              </>
            )}
          </div>
        </section>
      )}
    </MonthTotals>
  )
}
