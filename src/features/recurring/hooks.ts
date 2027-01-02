import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { z } from 'zod/mini'

import { paymentSchema } from '@/features/entries/entrySchema'
import { readEntries } from '@/features/entries/readEntries'
import type { Tables } from '@/lib/database.types'
import { supabase } from '@/lib/supabase'

export type RecurringTemplate = Tables<'recurring_templates'>

export const editSchema = z.object({
  p_id: z.uuid(),
  p_category_id: z.optional(z.uuid()),
  p_bucket: z.enum(['essential', 'fun']),
  p_payment_method: z.optional(paymentSchema),
  p_apply_open: z.boolean(),
})

export function useEditTemplate() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: z.infer<typeof editSchema>) => {
      const { error } = await supabase.rpc('edit_recurring_template', editSchema.parse(input))
      if (error) throw error
    },
    onSuccess: async (_, input) => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['recurring_templates'] }),
        input.p_apply_open && qc.invalidateQueries({ queryKey: ['entries'] }),
      ])
    },
  })
}
export type TemplateWithCategory = RecurringTemplate & {
  lastChargeClosed?: boolean
  categories: Pick<Tables<'categories'>, 'name' | 'bucket'> | null
}

// Installment progress for a bounded template at a given calendar month:
// 1-based index of the installment due in that month, clamped to [0, total].
// Returns null for unbounded templates.
export function installmentIndexAt(
  t: Pick<RecurringTemplate, 'installments_total' | 'first_year' | 'first_month'>,
  year: number,
  month: number,
): number | null {
  if (t.installments_total === null || t.first_year === null || t.first_month === null) {
    return null
  }
  const idx = year * 12 + month - (t.first_year * 12 + t.first_month) + 1
  return Math.min(Math.max(idx, 0), t.installments_total)
}

export function useRecurringTemplates() {
  return useQuery({
    queryKey: ['recurring_templates'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('recurring_templates')
        .select('*, categories(name, bucket)')
        .order('active', { ascending: false })
        .order('label')
      if (error) throw error
      const templates = data as TemplateWithCategory[]
      const cancelled = templates.filter(t => !t.active && t.installments_total === null)
      if (!cancelled.length) return templates

      const charges = await readEntries((from, to) => supabase
        .from('entries')
        .select('recurring_template_id, months!inner(year, month, status)', { count: 'exact' })
        .in('recurring_template_id', cancelled.map(t => t.id))
        .order('id')
        .range(from, to))
      const latest = new Map<string, { period: number; closed: boolean }>()
      for (const { recurring_template_id: id, months } of charges) {
        if (!id || !months) continue
        const period = months.year * 12 + months.month
        if (period > (latest.get(id)?.period ?? 0)) {
          latest.set(id, { period, closed: months.status === 'closed' })
        }
      }
      return templates.map(t => ({ ...t, lastChargeClosed: latest.get(t.id)?.closed }))
    },
  })
}

export function useCreateTemplate() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (vars: {
      // Either a category (organization) or a bare bucket is required —
      // same rule as entries.
      categoryId?: string
      bucket?: 'essential' | 'fun'
      label: string
      amountCents: number
      dayOfMonth: number
      installmentsTotal?: number
      firstYear?: number
      firstMonth?: number
    }) => {
      const { data, error } = await supabase.rpc('create_recurring_template', {
        p_category_id: vars.categoryId,
        p_bucket: vars.bucket,
        p_label: vars.label,
        p_amount_cents: vars.amountCents,
        p_day_of_month: vars.dayOfMonth,
        p_installments_total: vars.installmentsTotal,
        p_first_year: vars.firstYear,
        p_first_month: vars.firstMonth,
      })
      if (error) throw error
      return data
    },
    onSuccess: () => Promise.all([
      qc.invalidateQueries({ queryKey: ['recurring_templates'] }),
      // Creating a template can backfill multiple open months.
      qc.invalidateQueries({ queryKey: ['entries'] }),
    ]),
  })
}

// Cancelling a plan = active false; reactivating resumes position-based
// generation, so a plan picks up at the right installment automatically.
export function useSetTemplateActive() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (vars: { templateId: string; active: boolean }) => {
      const { error } = await supabase
        .from('recurring_templates')
        .update({ active: vars.active })
        .eq('id', vars.templateId)
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['recurring_templates'] }),
  })
}
