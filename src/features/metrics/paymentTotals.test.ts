import { expect, it } from 'vitest'
import { paymentTotals } from './paymentTotals'

it('reconciles payment methods and older entries in integer cents', () => {
  expect(paymentTotals([
    { payment_method: 'pix', amount_cents: 101 },
    { payment_method: 'debit', amount_cents: 11 },
    { payment_method: 'credit', amount_cents: 15 },
    { payment_method: 'pix', amount_cents: 1 },
    { payment_method: null, amount_cents: 2 },
  ])).toEqual({ total: 130, pix: 102, debit: 11, credit: 15, unknown: 2 })
  expect(paymentTotals([])).toEqual({ total: 0, pix: 0, debit: 0, credit: 0, unknown: 0 })
})
