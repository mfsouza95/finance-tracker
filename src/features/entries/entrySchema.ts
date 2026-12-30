import { z } from 'zod/mini'

import { parseBrlToCents } from '@/lib/money'

export const paymentMethods = ['pix', 'debit', 'credit'] as const
export type PaymentMethod = (typeof paymentMethods)[number]
export const paymentLabels = { pix: 'Pix', debit: 'Débito', credit: 'Crédito' } as const
export const paymentSchema = z.enum(paymentMethods, 'Escolha a forma de pagamento')

export function paymentLabel(value: string | null) {
  return value ? paymentLabels[paymentSchema.parse(value)] : 'Não informado'
}

export function entryChanges(
  original: { note: string | null; payment_method: string | null },
  note: string,
  payment: string,
) {
  const changes: { note?: string | null; payment_method?: PaymentMethod | null } = {}
  if (note.trim() !== (original.note ?? '').trim()) changes.note = note.trim() || null
  if (payment !== (original.payment_method ?? '')) {
    changes.payment_method = payment === '' ? null : paymentSchema.parse(payment)
  }
  return changes
}

// Dates are free-form on purpose: the month is a labelled budget bucket,
// and any paid_on can be recorded into it (fatura months don't track the
// calendar).
export const entrySchema = z.object({
  paymentMethod: paymentSchema,
  categoryId: z.string().check(z.minLength(1, 'Escolha um pote ou categoria')),
  amount: z.string().check(
    z.refine((value: string) => {
      const cents = parseBrlToCents(value)
      return cents !== null && cents > 0
    }, 'Informe um valor válido (ex.: 25,90)'),
  ),
  paidOn: z.string().check(z.regex(/^\d{4}-\d{2}-\d{2}$/, 'Informe uma data')),
  note: z.string(),
})
