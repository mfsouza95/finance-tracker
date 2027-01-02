import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

import { EmptyState } from '@/components/EmptyState'
import { Money } from '@/components/Money'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { formatISODateShort, monthLabel } from '@/lib/dates'
import { EntryActions } from '@/features/entries/EntryActions'
import { paymentLabel } from '@/features/entries/entrySchema'
import type { Month } from '@/features/months/hooks'

import {
  useFundBalances,
  useFundEntries,
  useFunds,
} from './hooks'

// The "active bank" card: shows the balance of the currently active bank and
// the spends it absorbed this month. Arrows cycle through active banks when
// more than one is on.
export function ActiveBankCard({ month }: { month: Month }) {
  const { data: banks } = useFunds('bank')
  const { data: balances } = useFundBalances()
  const [index, setIndex] = useState(0)
  const isOpen = month.status === 'open'

  const active = (banks ?? []).filter((b) => b.active && !b.completed_at && !b.deleted_at)
  const bank = active[index % Math.max(active.length, 1)]

  const { data: fundEntries, isPending, isError } = useFundEntries(bank ? month.id : undefined)
  const spends = bank
    ? (fundEntries ?? []).filter(
        (e) => e.fund_id === bank.id && e.fund_flow === 'out',
      )
    : []
  const spent = spends.reduce((s, e) => s + e.amount_cents, 0)
  const balance = bank ? (balances?.[bank.id] ?? 0) : 0
  const label = monthLabel(month.year, month.month)

  return (
    <section className="flex h-full flex-col gap-3 rounded-lg border border-border bg-card p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold">
          <Badge variant="reserve">Reserva ativa</Badge>
        </h2>
        {active.length > 1 && (
          <div className="flex items-center">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Reserva anterior"
              onClick={() =>
                setIndex((i) => (i - 1 + active.length) % active.length)
              }
            >
              <ChevronLeft className="size-4" />
            </Button>
            <span className="min-w-8 text-center text-xs text-muted-foreground">
              {(index % active.length) + 1}/{active.length}
            </span>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Próxima reserva"
              onClick={() => setIndex((i) => (i + 1) % active.length)}
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
        )}
      </div>

      {!bank ? (
        <EmptyState
          title="Nenhuma reserva ativa"
          description="Ative uma reserva para gastar dela sem contar nos potes."
        />
      ) : (
        <>
          <p className="truncate text-lg font-semibold">{bank.name}</p>

          <div className="flex items-end justify-between">
            <div className="flex flex-col gap-1">
              <span className="text-xs text-muted-foreground">Saldo</span>
              <Money cents={balance} size="xl" />
            </div>
            <div className="flex flex-col items-end gap-1">
              <span className="text-xs text-muted-foreground">
                Saídas em {label}
              </span>
              {fundEntries && <Money cents={spent} size="lg" tone="neutral" />}
            </div>
          </div>

          {isPending && <p role="status" className="text-sm">Carregando saídas…</p>}
          {isError && <p role="alert" className="text-sm">Não foi possível carregar as saídas.</p>}
          {spends.length > 0 && (
            <ul className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto border-t border-border pt-2 pr-1">
              {spends.map((e) => (
                <li
                  key={e.id}
                  className="flex items-center justify-between gap-2 text-sm"
                >
                  <div className="min-w-0 flex-1 text-muted-foreground">
                    <span className="text-xs">
                      {formatISODateShort(e.paid_on)} · {paymentLabel(e.payment_method)} · Origem não identificada
                    </span>
                    <span className="block truncate">{e.note || 'Sem descrição'}</span>
                  </div>
                  <Money cents={e.amount_cents} size="sm" tone="neutral" />
                  {isOpen && <EntryActions entry={e} />}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  )
}
