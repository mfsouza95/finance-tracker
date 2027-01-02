import { QueryClient } from '@tanstack/react-query'
import { zodResolver } from '@hookform/resolvers/zod'
import { describe, expect, it } from 'vitest'

import { groupEntries } from './groupEntries'
import { entryChanges, entrySchema } from './entrySchema'
import { refreshEntry } from './refreshEntry'
import { maskEntryAmount, pastedEntryAmount } from './amountMask'
import { parseBrlToCents } from '@/lib/money'

describe('entry amount mask', () => {
  it('shifts digits from cents to reais and reverses the sequence with Backspace', () => {
    const values = ['', '0,01', '0,12', '1,23', '12,34', '123,45', '1.234,56']
    let amount = ''
    for (const [i, digit] of [...'123456'].entries()) {
      amount = maskEntryAmount(amount + digit)
      expect(amount).toBe(values[i + 1])
      expect(parseBrlToCents(amount)).toBe(Number('123456'.slice(0, i + 1)))
    }
    for (const previous of values.slice(0, -1).reverse()) {
      amount = maskEntryAmount(amount.slice(0, -1))
      expect(amount).toBe(previous)
    }
    expect(maskEntryAmount('0,0')).toBe('')
    expect(maskEntryAmount('')).toBe('')
    expect(maskEntryAmount('-1,50')).toBe('-1,50')
  })

  it.each([
    ['R$ 1.234,56', '1.234,56', 123456],
    ['12.5', '12,50', 1250],
    ['12', '12,00', 1200],
    [',50', '0,50', 50],
    ['1.250', '1.250,00', 125000],
  ] as const)('preserves the pasted amount %s through submission', (value, display, cents) => {
    const amount = pastedEntryAmount(value)
    expect(amount).toBe(display)
    expect(parseBrlToCents(amount)).toBe(cents)
    expect(entrySchema.safeParse({
      amount, categoryId: 'uncat:fun', paymentMethod: 'pix', paidOn: '2026-11-03', note: '',
    }).success).toBe(true)
  })

  it.each(['0', 'R$ -1,50', 'abc', '1,234', '12,', '999999999999999999999'])(
    'rejects invalid clipboard values rather than converting them to expenses: %s',
    (value) => {
      expect(entrySchema.safeParse({
        amount: pastedEntryAmount(value), categoryId: 'uncat:fun',
        paymentMethod: 'pix', paidOn: '2026-11-03', note: '',
      }).success).toBe(false)
    },
  )
})

it('validates expense fields through the React Hook Form resolver', async () => {
  const resolve = zodResolver(entrySchema)
  const options = { fields: {}, shouldUseNativeValidation: false }
  const valid = { categoryId: 'uncat:fun', paidOn: '2026-11-03', amount: '25,90', note: '', paymentMethod: 'pix' as const }
  expect(entrySchema.safeParse({ ...valid, paymentMethod: undefined }).success).toBe(false)
  expect(entrySchema.safeParse({ ...valid, paymentMethod: 'other' }).success).toBe(false)
  expect((await resolve(valid, {}, options)).values).toEqual(valid)
  const invalid = { ...valid, categoryId: '', paidOn: '', amount: '0' }
  const { errors } = await resolve(invalid, {}, options)
  expect(errors.amount?.message).toBe('Informe um valor válido (ex.: 25,90)')
  expect(errors.categoryId?.message).toBe('Escolha um pote ou categoria')
  expect(errors.paidOn?.message).toBe('Informe uma data')
})

it('only sends changed description and payment fields for a single entry', () => {
  const original = {
    note: ' Compra ', payment_method: 'pix', amount_cents: 1200,
    recurring_template_id: 'plan', installment_index: 2, fund_id: null,
  }
  expect(entryChanges(original, ' Compra ', 'credit')).toStrictEqual({ payment_method: 'credit' })
  expect(entryChanges(original, '', 'pix')).toStrictEqual({ note: null })
  expect(entryChanges(original, ' Nova ', '')).toStrictEqual({ note: 'Nova', payment_method: null })
  expect(entryChanges(original, ' Compra ', 'pix')).toStrictEqual({})
  expect(entryChanges({ note: null, payment_method: null }, '', 'debit')).toStrictEqual({ payment_method: 'debit' })
  expect(() => entryChanges(original, '', 'invalid')).toThrow()
})

describe('groupEntries', () => {
  it('ranks groups by newest insertion and keeps empty categories last', () => {
    const categories = ['a', 'b', 'c', 'd', 'hidden'].map((id) => ({
      id, name: id, archived: id === 'hidden',
    }))
    const rows = ['c', null, 'b', 'c', 'hidden'].map((category_id, id) => ({ category_id, id }))
    const groups = groupEntries(rows, categories)
    expect([...groups.keys()]).toEqual(['c', null, 'b', 'hidden', 'a', 'd'])
    expect(groups.get('c')?.entries).toEqual([rows[0], rows[3]])
    expect(groups.get(null)).toEqual({ name: 'Sem categoria', entries: [rows[1]] })
    expect(groups.get('hidden')).toEqual({ name: 'hidden (arquivada)', entries: [rows[4]] })
    expect(groups.get('a')?.entries).toEqual([])
    expect([...groupEntries(rows.slice(1), categories).keys()]).toEqual([null, 'b', 'c', 'hidden', 'a', 'd'])
    expect(groupEntries([], []).size).toBe(0)
  })
})

describe('refreshEntry', () => {
  const month = ['entries', 'current']
  const bank = ['fund_entries', 'current']
  const balances = ['fund_balances']
  const counts = ['fund_spend_counts']
  const history = ['fund_history', 'bank']

  it.each([
    { flow: null, expected: [month] },
    { flow: 'in' as const, expected: [month, balances, history] },
    { flow: 'out' as const, expected: [bank, balances, counts, history] },
  ])('invalidates only affected queries for flow $flow', ({ flow, expected }) => {
    const client = new QueryClient()
    const keys = [
      month, bank, balances, counts, history,
      [...month, 'newest', 'payment', 'statement'], [...bank, 'payment', 'statement'],
      [...history, 'complete'], [...counts, 'complete'],
      ['entries', 'older'], ['fund_entries', 'older'], ['fund_history', 'other'],
    ]
    for (const key of keys) client.setQueryData(key, [])
    refreshEntry(client, {
      month_id: 'current',
      fund_id: flow ? 'bank' : null,
      fund_flow: flow,
    })
    const invalidated = keys.filter((key) => client.getQueryState(key)?.isInvalidated)
    expect(invalidated).toEqual(keys.filter((key) =>
      expected.some((prefix) => prefix.every((part, index) => key[index] === part)),
    ))
    client.clear()
  })
})
