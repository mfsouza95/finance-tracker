import { useEffect, useState } from 'react'
import { CalendarClock, CircleAlert, TriangleAlert, X } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import { daysUntilISO, formatISODateShort, monthLabel, toISODate } from '@/lib/dates'

import { CloseMonthDialog } from './CloseMonthDialog'
import { useLatestOpenMonth, type Month } from './hooks'
import { MonthTotals } from './MonthTotals'
import { useSelectedMonth } from './selectedMonth'

export function DeadlineBanner({ selectedMonth }: { selectedMonth: Month | null | undefined }) {
  const { data: latest } = useLatestOpenMonth()
  const { navigate } = useSelectedMonth()
  const [dismissed, setDismissed] = useState(false)
  const [today, setToday] = useState(() => new Date())
  const deadline = latest?.closes_on

  useEffect(() => {
    if (!deadline || dismissed) return
    const refresh = () => {
      const now = new Date()
      setToday((previous) => toISODate(previous) === toISODate(now) ? previous : now)
    }
    refresh()
    const timer = window.setInterval(refresh, 30_000)
    window.addEventListener('focus', refresh)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', refresh)
    }
  }, [deadline, dismissed])

  const daysLeft = deadline ? daysUntilISO(deadline, today) : null
  const showNotice = !dismissed && daysLeft !== null && daysLeft <= 10
  const hasDates = selectedMonth?.closes_on || selectedMonth?.payday_on
  if (!hasDates && !showNotice) return null

  const urgent = daysLeft !== null && daysLeft <= 3
  const attention = daysLeft !== null && daysLeft <= 5
  const Icon = urgent ? TriangleAlert : attention ? CircleAlert : CalendarClock
  const tone = urgent
    ? 'font-semibold text-negative'
    : attention
      ? 'font-medium text-attention'
      : 'text-muted-foreground'
  const sameMonth = latest?.id === selectedMonth?.id && selectedMonth?.status === 'open'

  return (
    <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 border-t py-2 text-sm">
      {selectedMonth && hasDates && (
        <div className="flex flex-wrap justify-center gap-x-4 text-xs text-muted-foreground tabular-nums">
          {selectedMonth.closes_on && <span>Fatura {formatISODateShort(selectedMonth.closes_on)}</span>}
          {selectedMonth.payday_on && <span>Salário {formatISODateShort(selectedMonth.payday_on)}</span>}
        </div>
      )}
      {showNotice && latest && (
        <div className="flex min-w-0 flex-wrap items-center justify-center gap-2">
          <p role="status" className={`flex items-center gap-2 ${tone}`}>
            <Icon className="size-4 shrink-0" aria-hidden="true" />
            <span>
              {!sameMonth && `${monthLabel(latest.year, latest.month)} · `}
              {daysLeft < 0
                ? `Fatura fechada há ${-daysLeft} ${pluralDia(-daysLeft)} · mês aberto`
                : daysLeft === 0
                  ? 'A fatura fecha hoje'
                  : `A fatura fecha em ${daysLeft} ${pluralDia(daysLeft)}`}
            </span>
          </p>
          {daysLeft < 0 && (
            sameMonth ? (
              <MonthTotals month={selectedMonth}>
                {({ expected, ready }) => (
                  <CloseMonthDialog
                    key={selectedMonth.id}
                    month={selectedMonth}
                    expected={expected}
                    disabled={!ready}
                  />
                )}
              </MonthTotals>
            ) : (
              <Button asChild variant="outline" size="sm">
                <Link to="/" onClick={() => navigate(latest.year, latest.month)}>Ver mês aberto</Link>
              </Button>
            )
          )}
          <Button variant="ghost" size="icon-sm" aria-label="Dispensar aviso" onClick={() => setDismissed(true)}>
            <X className="size-4" />
          </Button>
        </div>
      )}
    </div>
  )
}

function pluralDia(n: number) {
  return n === 1 ? 'dia' : 'dias'
}
