import { useEffect, useState, type ReactNode } from 'react'
import { RotateCcw } from 'lucide-react'

import { Money } from '@/components/Money'
import { ProgressBar } from '@/components/ProgressBar'
import { Button } from '@/components/ui/button'
import { monthLabel } from '@/lib/dates'
import { useEntries, type BucketEntry } from '@/features/entries/hooks'
import { extrasTotal, useExtras } from '@/features/extras/hooks'
import { useLatestOpenMonth, type Month } from '@/features/months/hooks'
import { useSelectedMonth } from '@/features/months/selectedMonth'

import { usePaceSnapshots, useRecalcPace, type PaceSnapshot } from './hooks'
import {
  daysLeft,
  mondayOf,
  paceBound,
  paceLeft,
  spentInWindow,
  todayISO,
  type PaceScope,
} from './pace'

interface PaceSectionProps {
  viewedMonth: Month
  children: (pace: (scope: 'essential' | 'fun') => ReactNode) => ReactNode
}

// One observer for both cards and the combined figures. Only the latest open
// month supplies the pace inputs, even when the selected budget is older.
export function PaceSection({ viewedMonth, children }: PaceSectionProps) {
  const latest = useLatestOpenMonth()
  const month = latest.data
  const { navigate } = useSelectedMonth()
  const expenses = useEntries(month?.id)
  const income = useExtras(month?.id)
  const recalc = useRecalcPace()

  const [today, setToday] = useState(() => todayISO())
  useEffect(() => {
    const refresh = () => setToday(todayISO())
    const timer = window.setInterval(refresh, 30_000)
    window.addEventListener('focus', refresh)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', refresh)
    }
  }, [])
  const inputs = [latest, expenses, income]
  const ready = inputs.every((q) => q.isSuccess && q.fetchStatus === 'idle')
  const vars = ready && month && expenses.data && income.data
    ? { month, entries: expenses.data, extrasCents: extrasTotal(income.data) }
    : undefined
  const pace = usePaceSnapshots(month?.id, vars, today)

  const queries = [...inputs, pace]
  const failed = queries.filter((q) => q.isError)
  const offline = queries.some((q) => q.isPaused)
  const unavailable = latest.isSuccess && !month
  const figures = month && expenses.data && pace.data && !failed.length && !offline
    ? { snapshots: pace.data, entries: expenses.data, today }
    : null
  const otherMonth = month && month.id !== viewedMonth.id
  const period = month && monthLabel(month.year, month.month)
  const bound = month && paceBound(month)
  const remainingDays = bound && daysLeft(bound, today)

  function renderPace(scope: 'essential' | 'fun') {
    if (!figures) {
      return <p className="text-sm text-muted-foreground">{unavailable ? 'Ritmo indisponível' : 'Ritmo —'}</p>
    }
    return (
      <div>
        {otherMonth && <p className="mb-2 text-xs font-medium">Ritmo de {period}</p>}
        <PaceFigures scope={scope} {...figures} />
      </div>
    )
  }

  return (
    <section aria-label="Orçamento e ritmo" className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {failed.length > 0 || offline ? (
          <>
            <p role="alert" className="text-sm">Não foi possível atualizar o ritmo. Confira sua conexão.</p>
            <Button
              variant="outline"
              size="sm"
              disabled={offline || failed.some((q) => q.isFetching)}
              onClick={() => {
                for (const q of failed) {
                  if (q !== pace || vars) void q.refetch()
                }
              }}
            >
              Tentar novamente
            </Button>
          </>
        ) : unavailable ? (
          <p role="status" className="text-sm text-muted-foreground">Ritmo indisponível · nenhum mês aberto</p>
        ) : !figures || !month || !bound ? (
          <p role="status" className="text-sm text-muted-foreground">Carregando ritmo…</p>
        ) : (
          <>
            <div className="text-sm">
              <h2 className="text-base font-semibold">Ritmo de {period}</h2>
              <p className="text-muted-foreground">
                {bound < today
                  ? `${month.closes_on ? 'Prazo da fatura' : 'Fim do mês'} passou · ritmo considera 1 dia`
                  : remainingDays === 1
                    ? `${month.closes_on ? 'Fatura' : 'Fim do mês'} hoje · ritmo considera 1 dia`
                    : `${remainingDays} dias até ${month.closes_on ? 'a fatura' : 'o fim do mês'}, incluindo hoje`}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {otherMonth && (
                <Button variant="outline" size="sm" onClick={() => navigate(month.year, month.month)}>
                  Ver mês do ritmo
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                disabled={!vars || pace.isFetching || recalc.isPending || today !== todayISO()}
                onClick={() => {
                  if (vars && today === todayISO()) recalc.mutate(vars)
                }}
              >
                <RotateCcw aria-hidden="true" />
                {recalc.isPending ? 'Recalculando…' : 'Recalcular ritmo'}
              </Button>
            </div>
          </>
        )}
      </div>
      {recalc.isError && <p role="alert" className="text-sm text-negative">Falha ao recalcular. Tente novamente.</p>}
      <div className="dash-buckets">{children(renderPace)}</div>
      {figures && (
        <details className="rounded-lg bg-card px-4 py-2">
          <summary className="cursor-pointer text-sm font-medium">Ritmo total · {period}</summary>
          <div className="mt-3">
            <PaceFigures scope="all" {...figures} />
          </div>
        </details>
      )}
    </section>
  )
}

interface PaceFiguresProps {
  snapshots: PaceSnapshot[]
  entries: BucketEntry[]
  today: string
  scope: PaceScope
}

function PaceFigures({ snapshots, entries, today, scope }: PaceFiguresProps) {
  const monday = mondayOf(today)
  const day = snapshots.find((s) => s.scope === scope && s.kind === 'day' && s.period_start === today)
  const week = snapshots.find((s) => s.scope === scope && s.kind === 'week' && s.period_start === monday)

  return (
    <dl className="flex flex-wrap gap-x-4 gap-y-3">
      <PaceFigure label="Resta hoje" snapshot={day} spent={spentInWindow(entries, scope, today, today)} />
      <PaceFigure label="Resta na semana" snapshot={week} spent={spentInWindow(entries, scope, monday, today)} />
    </dl>
  )
}

function PaceFigure({ label, snapshot, spent }: { label: string; snapshot?: PaceSnapshot; spent: number }) {
  return (
    <div className="min-w-0 flex-[1_1_8rem]">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd>
        {snapshot ? (
          <>
            <Money
              cents={paceLeft(snapshot.allowance_cents, spent, snapshot.spent_baseline_cents)}
              size={snapshot.kind === 'day' ? 'xl' : 'lg'}
              sign="sign"
              className="block break-words"
            />
            <UsageBar
              label={snapshot.kind === 'day' ? 'Consumo diário' : 'Consumo semanal'}
              spent={spent - snapshot.spent_baseline_cents}
              allowance={snapshot.allowance_cents}
            />
          </>
        ) : '—'}
      </dd>
    </div>
  )
}

// Bar of allowance usage: empty on a fresh period, fills as scope spending
// lands, goes negative-red once the fixed figure is busted.
function UsageBar({
  label,
  spent,
  allowance,
}: {
  label: string
  spent: number
  allowance: number
}) {
  const busted = allowance - spent < 0
  const pct =
    allowance <= 0
      ? busted
        ? 100
        : 0
      : Math.max(0, Math.min(100, (spent / allowance) * 100))
  return (
    <ProgressBar
      label={label}
      pct={pct}
      tone={busted ? 'negative' : 'default'}
      className="mt-1.5"
    />
  )
}
