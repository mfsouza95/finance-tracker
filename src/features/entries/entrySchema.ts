import { z } from 'zod/mini'

import { parseBrlToCents } from '@/lib/money'

// Dates are free-form on purpose: the month is a labelled budget bucket,
// and any paid_on can be recorded into it (fatura months don't track the
// calendar).
export const entrySchema = z.object({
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
