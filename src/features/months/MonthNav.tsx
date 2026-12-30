import { ChevronLeft, ChevronRight } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { monthLabel } from '@/lib/dates'

import { useMonth, useRecordedMonths } from './hooks'
import { useSelectedMonth } from './selectedMonth'

// Centered month switcher in the app header — the single place that shows
// which month is selected, with its open/closed status.
export function MonthNav({ showPicker = false }: { showPicker?: boolean }) {
  const { ym, navigate } = useSelectedMonth()
  const { data: month } = useMonth(ym.year, ym.month)

  const { data: periods, isError } = useRecordedMonths(showPicker)
  const current = periods?.find((p) => p.year === ym.year && p.month === ym.month)
  const prev = showPicker
    ? periods?.find((p) => p.year < ym.year || (p.year === ym.year && p.month < ym.month))
    : ym.month === 1
      ? { year: ym.year - 1, month: 12 }
      : { year: ym.year, month: ym.month - 1 }
  const next = showPicker
    ? periods?.findLast((p) => p.year > ym.year || (p.year === ym.year && p.month > ym.month))
    : ym.month === 12
      ? { year: ym.year + 1, month: 1 }
      : { year: ym.year, month: ym.month + 1 }

  return (
    <div className="flex items-center gap-1">
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="Mês anterior"
        disabled={!prev}
        onClick={() => prev && navigate(prev.year, prev.month)}
      >
        <ChevronLeft className="size-4" />
      </Button>
      {showPicker ? (
        <select
          aria-label="Mês das métricas"
          className="h-8 w-40 min-w-0 rounded-md border border-input bg-background px-1 text-sm capitalize sm:w-48"
          disabled={!periods?.length}
          value={current?.id ?? ''}
          onChange={(event) => {
            const selected = periods?.find((p) => p.id === event.target.value)
            if (selected) navigate(selected.year, selected.month)
          }}
        >
          {!current && (
            <option value="" disabled>
              {isError ? 'Erro ao carregar' : !periods ? 'Carregando…' : periods.length ? 'Escolha um mês' : 'Nenhum mês criado'}
            </option>
          )}
          {periods?.map((p) => (
            <option key={p.id} value={p.id}>{monthLabel(p.year, p.month)}</option>
          ))}
        </select>
      ) : (
        <span className="w-28 min-w-0 text-center text-sm font-semibold capitalize sm:w-36">
          {monthLabel(ym.year, ym.month)}
        </span>
      )}
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="Próximo mês"
        disabled={!next}
        onClick={() => next && navigate(next.year, next.month)}
      >
        <ChevronRight className="size-4" />
      </Button>
      {month && (
        <Badge
          variant={month.status === 'open' ? 'secondary' : 'outline'}
          className="ml-1"
        >
          {month.status === 'open' ? 'Aberto' : 'Fechado'}
        </Badge>
      )}
    </div>
  )
}
