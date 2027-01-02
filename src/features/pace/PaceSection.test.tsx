import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { BucketPanel } from '@/features/dashboard/BucketPanel'
import type { Month } from '@/features/months/hooks'
import { SelectedMonthContext } from '@/features/months/selectedMonth'
import { formatCents } from '@/lib/money'

import { PaceSection } from './PaceSection'

vi.mock('@/lib/supabase', () => ({ supabase: {} }))
vi.mock('@/features/auth/useSession', () => ({ useUserId: () => 'test' }))

const today = '2026-11-05'
const monday = '2026-11-02'
const latest = {
  id: 'november', year: 2026, month: 11, status: 'open', closes_on: '2026-11-08',
  net_income_cents: 100_000, essential_pct: 50, fun_pct: 30, invest_pct: 20,
} as Month
const older = { ...latest, id: 'october', month: 10, status: 'closed' } as Month

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 10, 5, 12))
})
afterEach(() => vi.useRealTimers())

function render(selected: Month, target: Month | null, recalculated = false) {
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } })
  client.setQueryData(['months', 'latest-open'], target)
  client.setQueryData(['categories'], [])
  client.setQueryData(['extras', latest.id], [])
  client.setQueryData(['extras', older.id], [{ amount_cents: 2_000 }])
  client.setQueryData(['entries', older.id, 'newest', 'payment', 'statement'], [
    { bucket: 'essential', amount_cents: 60_000, paid_on: today, category_id: null },
  ])
  client.setQueryData(['entries', latest.id, 'newest', 'payment', 'statement'], [
    { bucket: 'essential', amount_cents: 4_000, paid_on: today, category_id: null },
    { bucket: 'fun', amount_cents: 2_000, paid_on: monday, category_id: null },
    { bucket: 'fun', amount_cents: 5_000, paid_on: today, fund_flow: 'in', category_id: null },
  ])
  const snapshots = ['essential', 'fun', 'all'].flatMap((scope, index) => [
    {
      scope, kind: 'day', period_start: today, allowance_cents: 10_000 + index * 1_000,
      spent_baseline_cents: recalculated && scope !== 'fun' ? 4_000 : 0,
    },
    {
      scope, kind: 'week', period_start: monday, allowance_cents: 20_000 + index * 1_000,
      spent_baseline_cents: recalculated ? [4_000, 2_000, 6_000][index] : 0,
    },
  ])
  client.setQueryData(['pace_snapshots', latest.id, today], snapshots)

  return renderToStaticMarkup(
    <QueryClientProvider client={client}>
      <SelectedMonthContext.Provider value={{ ym: selected, navigate: vi.fn() }}>
        <PaceSection viewedMonth={selected}>
          {(pace) => (
            <>
              <BucketPanel month={selected} bucket="essential" title="Essencial" pace={pace('essential')} />
              <BucketPanel month={selected} bucket="fun" title="Lazer" pace={pace('fun')} />
            </>
          )}
        </PaceSection>
      </SelectedMonthContext.Provider>
    </QueryClientProvider>,
  )
}

it('keeps the selected budget separate from the latest open month and its six snapshots', () => {
  const html = render(older, latest)
  const [cards, total] = html.split('<details')
  const [essential, fun] = cards.split('data-bucket="').slice(1)
  expect(essential).toContain(formatCents(-10_000))
  expect(essential).toContain('text-negative')
  for (const section of [essential, fun, total]) {
    expect(section.match(/text-positive/g)).toHaveLength(2)
  }
  expect(essential).toContain('120%')
  expect(essential).toContain('aria-valuenow="100"')
  expect(fun).toContain(formatCents(32_000))
  for (const card of [essential, fun]) expect(card).toContain('Ritmo de novembro de 2026')
  expect(essential).toContain(formatCents(6_000))
  expect(essential).toContain(formatCents(16_000))
  expect(fun).toContain(formatCents(11_000))
  expect(fun).toContain(formatCents(19_000))
  expect(total).toContain('Ritmo total')
  expect(total).toContain(formatCents(8_000))
  expect(total).toContain(formatCents(16_000))
  expect(html.match(/Recalcular ritmo/g)).toHaveLength(1)
  expect(html).not.toContain('Gerenciar categorias')
})

it('uses the saved baseline and counts deposits only in monthly spending', () => {
  const html = render(latest, latest, true)
  const [cards, total] = html.split('<details')
  const [essential, fun] = cards.split('data-bucket="').slice(1)
  expect(essential).toContain(formatCents(10_000))
  expect(essential).toContain(formatCents(20_000))
  expect(fun).toContain(formatCents(11_000))
  expect(fun).toContain(formatCents(21_000))
  expect(fun).toContain(formatCents(23_000))
  expect(fun).toContain(formatCents(7_000))
  expect(total).toContain(formatCents(12_000))
  expect(total).toContain(formatCents(22_000))
  expect(html).not.toContain('Gerenciar categorias')
})

it('labels overdue and calendar-end pace without changing saved figures', () => {
  const overdue = render(older, { ...latest, closes_on: '2026-11-04' })
  expect(overdue).toContain('Prazo da fatura passou · ritmo considera 1 dia')
  const dueToday = render(older, { ...latest, closes_on: '2026-11-05' })
  expect(dueToday).toContain('Fatura hoje · ritmo considera 1 dia')
  const upcoming = render(older, { ...latest, closes_on: '2026-11-08' })
  expect(upcoming).toContain('4 dias até a fatura, incluindo hoje')
  const fallback = render(older, { ...latest, closes_on: null })
  expect(fallback).toContain('26 dias até o fim do mês, incluindo hoje')
  for (const html of [overdue, dueToday, upcoming, fallback]) expect(html).toContain(formatCents(6_000))
})

it('keeps the cards available without a budget or an open month', () => {
  const html = render({ ...older, net_income_cents: 0 }, null)
  expect(html).toContain('Sem orçamento')
  expect(html).toContain(formatCents(-60_000))
  expect(html).toContain('Ritmo indisponível')
  expect(html).not.toMatch(/NaN|Infinity|Recalcular ritmo/)
})
