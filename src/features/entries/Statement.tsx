import { useMemo, useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Money } from '@/components/Money'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Input } from '@/components/ui/input'
import { useCategories } from '@/features/categories/hooks'
import { useFundEntries, useFunds } from '@/features/funds/hooks'
import type { Month } from '@/features/months/hooks'
import { formatISODate } from '@/lib/dates'

import { EntryActions } from './EntryActions'
import { paymentLabel, paymentMethods } from './entrySchema'
import { useEntries } from './hooks'
import { filterRows, statementRows, type Scope, type StatementRow } from './statementRows'

const scopes = { all: 'Todos', essential: 'Essencial', fun: 'Lazer' } as const
const emptyFilters = { search: '', category: '', payment: '', date: '' }

interface StatementProps {
  month: Month
  scope: Scope
  onScopeChange: (scope: Scope) => void
  detailed?: boolean
}

export function Statement({ month, scope, onScopeChange, detailed = false }: StatementProps) {
  const entries = useEntries(month.id)
  const outflows = useFundEntries(month.id)
  const categories = useCategories()
  const banks = useFunds('bank')
  const [filters, setFilters] = useState(emptyFilters)
  const rows = useMemo(
    () => statementRows(entries.data ?? [], outflows.data ?? [], categories.data ?? [], banks.data ?? []),
    [entries.data, outflows.data, categories.data, banks.data],
  )
  const visible = useMemo(() => filterRows(rows, scope, filters), [rows, scope, filters])
  const queries = [entries, outflows, categories, banks]
  const failed = queries.filter((query) => query.isError)
  const loading = queries.some((query) => query.isPending)

  return (
    <section className="min-w-0 rounded-lg border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-semibold">{detailed ? 'Extrato do mês' : 'Lançamentos recentes'}</h2>
        <div role="group" aria-label="Filtrar lançamentos por pote" className="flex flex-wrap gap-1">
          {(Object.keys(scopes) as Scope[]).map((key) => (
            <Button
              key={key}
              variant={key === scope ? 'secondary' : 'ghost'}
              size="sm"
              aria-pressed={key === scope}
              onClick={() => {
                onScopeChange(key)
                if (key !== scope) setFilters((current) => ({ ...current, category: '' }))
              }}
            >
              {scopes[key]}
            </Button>
          ))}
        </div>
      </div>
      {detailed && (
        <div className="mt-3 flex flex-wrap gap-2">
          <Input
            type="search"
            aria-label="Buscar por descrição ou categoria"
            placeholder="Buscar descrição ou categoria"
            className="max-w-sm"
            value={filters.search}
            onChange={(event) => setFilters({ ...filters, search: event.target.value })}
          />
          <select
            aria-label="Categoria"
            className="h-8 max-w-full rounded-md border border-input bg-background px-2 text-sm"
            value={filters.category}
            onChange={(event) => setFilters({ ...filters, category: event.target.value })}
          >
            <option value="">Todas as categorias</option>
            <option value="none">Sem categoria</option>
            {categories.data?.filter((c) => scope === 'all' || c.bucket === scope).map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}{category.archived ? ' (arquivada)' : ''} · {scopes[category.bucket]}
              </option>
            ))}
          </select>
          <select
            aria-label="Forma de pagamento"
            className="h-8 rounded-md border border-input bg-background px-2 text-sm"
            value={filters.payment}
            onChange={(event) => setFilters({ ...filters, payment: event.target.value })}
          >
            <option value="">Todos os pagamentos</option>
            {paymentMethods.map((method) => <option key={method} value={method}>{paymentLabel(method)}</option>)}
            <option value="unknown">Não informado</option>
          </select>
          <Input
            type="date"
            aria-label="Data de pagamento"
            className="w-auto"
            value={filters.date}
            onChange={(event) => setFilters({ ...filters, date: event.target.value })}
          />
          <Button variant="ghost" size="sm" onClick={() => {
            setFilters(emptyFilters)
            onScopeChange('all')
          }}>
            Limpar filtros
          </Button>
        </div>
      )}
      {failed.length ? (
        <div role="alert" className="mt-3 text-sm">
          Não foi possível carregar o extrato.
          <Button size="sm" variant="outline" onClick={() => failed.forEach((query) => void query.refetch())}>
            Tentar novamente
          </Button>
        </div>
      ) : loading ? (
        <p role="status" className="mt-3 text-sm">Carregando lançamentos…</p>
      ) : !visible.length ? (
        <p role="status" className="mt-3 text-sm text-muted-foreground">
          {rows.length ? 'Nenhum lançamento para os filtros selecionados.' : 'Nenhum lançamento neste mês.'}
        </p>
      ) : (
        <div className="mt-3 max-h-[55dvh] overflow-y-auto pr-1">
          {visible.map((row, index) => (
            <div key={row.entry.id}>
              {visible[index - 1]?.entry.paid_on !== row.entry.paid_on && (
                <h3 className="bg-muted px-2 py-1 text-xs font-medium tabular-nums">
                  {formatISODate(row.entry.paid_on)}
                </h3>
              )}
              <StatementItem row={row} openMonth={month.status === 'open'} />
            </div>
          ))}
        </div>
      )}
      {!detailed && (
        <Link
          to="/metricas"
          state={{ monthId: month.id, scope }}
          className="mt-3 inline-block text-sm font-medium text-brand-text hover:underline"
        >
          Ver todos em Métricas
        </Link>
      )}
    </section>
  )
}

function StatementItem({ row, openMonth }: { row: StatementRow; openMonth: boolean }) {
  const { entry } = row
  const description = entry.note?.trim() || 'Sem descrição'
  const reserve = row.fundName ?? (entry.fund_id ? 'Reserva indisponível' : 'Reserva sem vínculo')
  const editable = openMonth && (row.kind === 'bucket' || row.active)
  return (
    <Collapsible className="border-b">
      <CollapsibleTrigger className="group flex w-full flex-wrap items-center gap-2 px-2 py-2 text-left text-sm hover:bg-muted">
        <ChevronRight className="size-4 shrink-0 group-data-[state=open]:rotate-90" />
        <span className="min-w-20 flex-1 truncate">{description}</span>
        {row.kind === 'outflow' ? (
          <span className="flex min-w-0 flex-wrap items-center gap-1">
            <Badge variant="reserve" className="max-w-40"><span className="truncate">{reserve}</span></Badge>
            <span className="text-xs text-muted-foreground">Origem não identificada</span>
          </span>
        ) : (
          <Badge variant={row.entry.bucket}>{scopes[row.entry.bucket]}</Badge>
        )}
        <Money cents={entry.amount_cents} tone="neutral" size="sm" className="ml-auto whitespace-nowrap" />
      </CollapsibleTrigger>
      <CollapsibleContent className="space-y-2 px-3 pb-3 text-sm">
        <p className="break-words">{description}</p>
        <p className="break-words text-muted-foreground">
          {formatISODate(entry.paid_on)} · {paymentLabel(entry.payment_method)}
          {row.kind === 'bucket' && ` · ${row.category}`}
        </p>
        {row.kind === 'outflow' ? (
          <p className="break-words">Saída de {reserve} · origem não identificada. Fora dos potes e do Ritmo.</p>
        ) : row.entry.fund_flow === 'in' ? (
          <p className="break-words">
            Depósito{row.fundName ? ` em ${row.fundName}` : entry.fund_id ? '' : ' sem vínculo'} ·
            consome o orçamento, fora do Ritmo.
          </p>
        ) : row.entry.installment_index !== null ? (
          <p>Parcela {row.entry.installment_index}/{row.entry.recurring_templates?.installments_total ?? '?'}</p>
        ) : row.entry.recurring_template_id ? (
          <p>Recorrente</p>
        ) : (
          <p>Lançamento do pote</p>
        )}
        {editable && (
          <div className="flex items-center gap-2">
            <EntryActions entry={entry} />
          </div>
        )}
      </CollapsibleContent>
    </Collapsible>
  )
}
