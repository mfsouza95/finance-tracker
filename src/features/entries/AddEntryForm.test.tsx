import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it, vi } from 'vitest'

import { Dialog } from '@/components/ui/dialog'
import type { Category } from '@/features/categories/hooks'
import type { Month } from '@/features/months/hooks'

import { AddEntryForm } from './AddEntryForm'

vi.mock('@/lib/supabase', () => ({ supabase: {} }))
vi.mock('@/features/auth/useSession', () => ({ useUserId: () => 'test' }))

it('keeps the entry options and a non-submitting cancel action in keyboard order', () => {
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } })
  client.setQueryData(['funds', 'bank'], [
    { id: 'active', name: 'Viagem', active: true },
    { id: 'inactive', name: 'Pausada', active: false },
  ])
  const month = { id: 'month', year: 2026, month: 11, status: 'open' } as Month
  const categories = [
    { id: 'food', name: 'Mercado', bucket: 'essential', archived: false },
    { id: 'old', name: 'Arquivada', bucket: 'fun', archived: true },
  ] as Category[]
  const html = renderToStaticMarkup(
    <QueryClientProvider client={client}>
      <Dialog>
        <AddEntryForm month={month} categories={categories} />
      </Dialog>
    </QueryClientProvider>,
  )
  expect(html).toContain('Descrição (opcional)')
  const order = ['id="amount"', 'id="note"', 'Forma de pagamento', 'id="paidOn"', 'id="category"', 'Cancelar', 'Lançar']
  let previous = -1
  for (const field of order) {
    const index = html.indexOf(field)
    expect(index).toBeGreaterThan(previous)
    previous = index
  }
  expect(html).toContain('value="fund:active"')
  expect(html).toContain('Mercado')
  expect(html).not.toMatch(/Pausada|Arquivada|Não informado/)
  expect(html.match(/Sem categoria/g)).toHaveLength(2)
  expect(html.match(/type="radio"/g)).toHaveLength(3)
  expect(html).toContain('type="button"')
  expect(html).toContain('type="submit"')
  expect(html).toContain('tabular-nums')
  expect(html).toContain('R$')
  expect(html).toContain('inputMode="numeric"')
  expect(html).toContain('autofocus=""')
  expect(html).toContain('flex-col py-3')
})
