import { Link } from 'react-router-dom'

import { Money } from '@/components/Money'
import { ProgressBar } from '@/components/ProgressBar'
import { Button } from '@/components/ui/button'

import { useFundBalances, useFunds } from './hooks'

export function PlanningCard() {
  const banks = useFunds('bank')
  const piggies = useFunds('piggy')
  const balances = useFundBalances()
  const live = (banks.data ?? [])
    .filter((bank) => !bank.completed_at && !bank.deleted_at)
    .sort((a, b) => Number(b.active) - Number(a.active))

  return (
    <section className="rounded-lg border bg-card p-4">
      <h2 className="font-semibold">Planejamento</h2>
      <p className="text-xs text-muted-foreground">Saldos acumulados</p>
      <div className="mt-3 flex items-center justify-between">
        <h3 className="text-sm font-medium text-reserve"><span className="mr-2 inline-block size-2 rounded-full bg-reserve-accent" aria-hidden="true" />Reservas</h3>
        <Button asChild size="sm" variant="outline"><Link to="/reservas">Ver reservas</Link></Button>
      </div>
      {banks.isError || balances.isError ? <p role="alert">Falha ao carregar reservas.</p> :
        !banks.data || !balances.data ? <p role="status">Carregando…</p> :
        !live.length ? <p className="text-sm">Sem reservas</p> : (
          <ul className="max-h-48 divide-y overflow-y-auto">
            {live.map((bank) => (
              <li key={bank.id} className="flex flex-wrap items-center gap-2 py-2 text-sm">
                <span className="min-w-0 flex-1 break-words">{bank.name}</span>
                <span className="text-xs text-muted-foreground">{bank.active ? 'Ativa' : 'Inativa'}</span>
                <Money cents={balances.data?.[bank.id] ?? 0} size="sm" tone="neutral" />
              </li>
            ))}
          </ul>
        )}
      <div className="mt-3 flex items-center justify-between border-t pt-3">
        <h3 className="text-sm font-medium">Cofrinhos</h3>
        <Button asChild size="sm" variant="outline"><Link to="/cofrinhos">Ver cofrinhos</Link></Button>
      </div>
      {piggies.isError || balances.isError ? <p role="alert">Falha ao carregar cofrinhos.</p> :
        !piggies.data || !balances.data ? <p role="status">Carregando…</p> :
        !piggies.data.length ? <p className="text-sm">Sem cofrinhos</p> : (
          <ul className="max-h-56 divide-y overflow-y-auto">
            {piggies.data.map((piggy) => {
              const saved = balances.data?.[piggy.id] ?? 0
              const goal = piggy.goal_cents ?? 0
              const pct = goal > 0 ? saved / goal * 100 : null
              return (
                <li key={piggy.id} className="space-y-1 py-2 text-sm">
                  <div className="flex flex-wrap justify-between gap-2">
                    <span className="min-w-0 break-words">{piggy.name}</span>
                    <Money cents={saved} size="sm" tone="neutral" />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {pct === null ? 'Sem meta' : (
                      <>Meta <Money cents={goal} tone="neutral" size="sm" /> · {pct.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%</>
                    )}
                    {piggy.achieved_at ? ' · Concluído' : goal > 0 && saved >= goal ? ' · Meta atingida' : ''}
                  </p>
                  {pct !== null && <ProgressBar label={piggy.name} pct={Math.min(100, pct)} tone="positive" />}
                </li>
              )
            })}
          </ul>
        )}
    </section>
  )
}
