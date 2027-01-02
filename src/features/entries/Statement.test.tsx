import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { expect, it, vi } from 'vitest'

import * as collapsible from '@/components/ui/collapsible'
import { MetricsPage } from '@/features/metrics/MetricsPage'
import type { Month } from '@/features/months/hooks'
import { SelectedMonthContext } from '@/features/months/selectedMonth'

import { Statement } from './Statement'

vi.mock('@/lib/supabase', () => ({ supabase: {} }))
vi.mock('@/features/auth/useSession', () => ({ useUserId: () => 'test' }))

function render(status: 'open' | 'closed', metrics = false) {
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } })
  const month = { id: 'm', year: 2026, month: 11, status } as Month
  const base = {
    month_id: 'm', paid_on: '2026-10-31', created_at: '2026-11-02T01:00:00Z',
    note: null, payment_method: null, amount_cents: 500,
  }
  client.setQueryData(['months', 2026, 11], month)
  client.setQueryData(['entries', 'm', 'newest', 'payment', 'statement'], [
    { ...base, id: 'a', bucket: 'essential', category_id: 'c', installment_index: null },
  ])
  client.setQueryData(['fund_entries', 'm', 'payment', 'statement'], [
    { ...base, id: 'b', fund_id: 'bank', fund_flow: 'out', payment_method: 'pix' },
    { ...base, id: 'c', fund_id: null, fund_flow: 'out' },
  ])
  client.setQueryData(['categories'], [{ id: 'c', name: 'Mercado', archived: true, bucket: 'essential' }])
  client.setQueryData(['funds', 'bank'], [{ id: 'bank', name: 'Viagem', active: true }])
  return renderToStaticMarkup(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[{ pathname: '/metricas', state: { monthId: 'm', scope: 'essential' } }]}>
        <SelectedMonthContext.Provider value={{ ym: month, navigate: vi.fn() }}>
          {metrics ? <MetricsPage /> : <Statement month={month} scope="all" onScopeChange={vi.fn()} />}
        </SelectedMonthContext.Provider>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

it('shows the reserve badges without the origin message when rows are collapsed', () => {
  const html = render('open')
  expect(html.match(/31\/10\/2026/g)).toHaveLength(1)
  expect(html).not.toMatch(/origem não identificada/i)
  expect(html).toContain('Viagem')
  expect(html).toContain('Reserva sem vínculo')
  expect(html).toContain('bg-reserve-accent')
  expect(html).toContain('bg-essential-bar')
  expect(html).toContain('statement-amount font-semibold')
  expect(html).toContain('aria-expanded="false"')
  expect(html.indexOf('statement-chevron')).toBeGreaterThan(html.indexOf('statement-amount'))
  expect(html).toContain('Sem descrição')
  expect(html).toContain('href="/metricas"')
})

it('shows the origin message only inside expanded reserve details', () => {
  const { Collapsible } = collapsible
  const spy = vi.spyOn(collapsible, 'Collapsible').mockImplementation((props) => (
    <Collapsible {...props} defaultOpen />
  ))
  try {
    const html = render('open')
    expect(html.match(/origem não identificada/gi)).toHaveLength(2)
    expect(html).toContain('Saída de Viagem · origem não identificada')
    expect(html).toContain('Saída de Reserva sem vínculo · origem não identificada')
  } finally {
    spy.mockRestore()
  }
})

it('carries the bucket to Metrics, keeps archived groups and exposes management only when open', () => {
  const html = render('open', true)
  expect(html).toContain('Mercado (arquivada)')
  expect(html.match(/Gerenciar categorias/g)).toHaveLength(2)
  expect(html).not.toContain('Origem não identificada')
  expect(html).toContain('Não informado')
  expect(render('closed', true)).not.toContain('Gerenciar categorias')
})
