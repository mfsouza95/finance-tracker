import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { expect, it, vi } from 'vitest'

import { PlanningCard } from '@/features/funds/PlanningCard'
import type { Month } from '@/features/months/hooks'
import { RecurringPanel } from '@/features/recurring/RecurringPanel'
import { formatCents } from '@/lib/money'
import { MonthSummary } from './MonthSummary'

vi.mock('@/lib/supabase', () => ({ supabase: {} }))
vi.mock('@/features/auth/useSession', () => ({ useUserId: () => 'test' }))

function render(panel: React.ReactNode, client: QueryClient) {
  return renderToStaticMarkup(
    <QueryClientProvider client={client}><MemoryRouter>{panel}</MemoryRouter></QueryClientProvider>,
  )
}

it('counts only eligible templates in the calendar month and retains management rows', () => {
  vi.useFakeTimers()
  try {
    vi.setSystemTime(new Date(2026, 10, 15))
    const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } })
    const base = { active: true, bucket: 'essential', amount_cents: 5000, category_id: null,
      installments_total: null, first_year: null, first_month: null }
    const plan = { ...base, bucket: 'fun', first_year: 2026, first_month: 10, installments_total: 2 }
    client.setQueryData(['categories'], [{ id: 'old', archived: true }])
    client.setQueryData(['recurring_templates'], [
      base, plan, { ...base, active: false }, { ...base, category_id: 'old' },
      { ...plan, first_month: 12 }, { ...plan, first_month: 9 },
      { ...base, active: false, lastChargeClosed: true },
    ].map((item, id) => ({ ...item, id, label: String(id) })))
    const html = render(<RecurringPanel />, client)
    expect(html).toContain('novembro de 2026')
    expect(html).toContain(formatCents(10000))
    expect(html).toContain('2/2')
    expect(html).toContain('Futura')
    expect(html).not.toContain('Encerrada')
    expect(html.match(/Reativar/g)).toHaveLength(1)
    expect(html).toContain('Reativar')
    expect(html).toContain('Arquivada')
  } finally {
    vi.useRealTimers()
  }
})

it('distinguishes the confirmed investment from the forecast and preserves signed deficits', () => {
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } })
  const month = { id: 'm', net_income_cents: 100000, essential_pct: 50, fun_pct: 30,
    invest_pct: 20, status: 'closed', invested_cents: 12000 } as Month
  client.setQueryData(['entries', 'm', 'newest', 'payment', 'statement'], [{ bucket: 'essential', amount_cents: 110000 }])
  client.setQueryData(['extras', 'm'], [])
  const html = render(<MonthSummary month={month} />, client)
  expect(html).toContain('Investimento realizado')
  expect(html).toContain(formatCents(12000))
  expect(html).toContain(formatCents(-10000))
  expect(html).toContain('abaixo da meta')
  expect(html).toContain('Reabrir mês')
  client.setQueryData(['extras', 'm'], [{ id: 'extra', received_on: '2026-11-05', amount_cents: 2500 }])
  const withExtras = render(<MonthSummary month={month} />, client)
  expect(withExtras).toContain(`text-positive">+${formatCents(2500)}`)
})

it('shows accumulated balances and goals without activating funds', () => {
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } })
  client.setQueryData(['funds', 'bank'], [{ id: 'a', name: 'Inativa', active: false }, { id: 'b', name: 'Viagem', active: true }])
  client.setQueryData(['funds', 'piggy'], [{ id: 'c', name: 'Livro', goal_cents: 1000 }, { id: 'd', name: 'Casa', goal_cents: 0 }])
  client.setQueryData(['fund_balances'], { b: 5000, c: 1200 })
  const html = render(<PlanningCard />, client)
  expect(html.indexOf('Viagem')).toBeLessThan(html.indexOf('Inativa'))
  expect(html).toContain('120%')
  expect(html).toContain('Meta atingida')
  expect(html).toContain('Sem meta')
  expect(html).toContain('href="/reservas"')
  expect(html).toContain('href="/cofrinhos"')
  expect(html).not.toMatch(/NaN|Infinity/)
})
