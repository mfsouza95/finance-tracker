import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import type { Tables } from '@/lib/database.types'
import { supabase } from '@/lib/supabase'

import { refreshEntry } from './refreshEntry'
import { paymentSchema, type PaymentMethod, type entryChanges } from './entrySchema'

type Entry = Pick<Tables<'entries'>,
  | 'id' | 'month_id' | 'category_id' | 'bucket' | 'amount_cents' | 'paid_on'
  | 'note' | 'fund_id' | 'fund_flow' | 'installment_index'
>
export type BucketEntry = Entry & {
  payment_method: PaymentMethod | null
  bucket: NonNullable<Entry['bucket']>
  recurring_templates: Pick<Tables<'recurring_templates'>, 'installments_total'> | null
}

// Bucket entries only: the .not(bucket, is, null) filter drops fund 'out'
// spends (they're shown via useFundEntries in the active-bank card) and
// carries no category requirement — categories are organizational.
export function useEntries(monthId: string | undefined) {
  return useQuery({
    enabled: monthId !== undefined,
    queryKey: ['entries', monthId, 'newest', 'payment'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('entries')
        .select('id, month_id, category_id, bucket, amount_cents, paid_on, payment_method, note, fund_id, fund_flow, installment_index, recurring_templates(installments_total)')
        .eq('month_id', monthId!)
        .not('bucket', 'is', null)
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
      if (error) throw error
      return data as BucketEntry[]
    },
  })
}

export function useAddEntry() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (vars: {
      userId: string
      monthId: string
      amountCents: number
      paymentMethod: PaymentMethod
      paidOn: string
      note?: string
      // A normal entry has a bucket and optional categoryId (or bucket is
      // synced from the category server-side); a bank spend has fundId
      // instead and bypasses the buckets (fund_flow='out').
      categoryId?: string
      fundId?: string
      bucket?: 'essential' | 'fun'
    }) => {
      const { data, error } = await supabase
        .from('entries')
        .insert({
          user_id: vars.userId,
          month_id: vars.monthId,
          category_id: vars.categoryId ?? null,
          amount_cents: vars.amountCents,
          payment_method: paymentSchema.parse(vars.paymentMethod),
          paid_on: vars.paidOn,
          note: vars.note ?? null,
          fund_id: vars.fundId ?? null,
          fund_flow: vars.fundId ? 'out' : null,
          bucket: vars.bucket ?? null,
        })
        .select('month_id, fund_id, fund_flow')
        .single()
      if (error) throw error
      return data
    },
    onSuccess: (entry) => refreshEntry(qc, entry),
  })
}

export function useDeleteEntry() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (entry: Pick<Entry, 'id' | 'month_id' | 'fund_id' | 'fund_flow'>) => {
      const { error } = await supabase
        .from('entries')
        .delete()
        .eq('id', entry.id)
      if (error) throw error
      return entry
    },
    onSuccess: (entry) => refreshEntry(qc, entry),
  })
}

export function useEditEntry() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, changes }: { id: string; changes: ReturnType<typeof entryChanges> }) => {
      const { data, error } = await supabase
        .from('entries')
        .update(changes)
        .eq('id', id)
        .select('month_id, fund_id, fund_flow')
        .single()
      if (error) throw error
      return data
    },
    onSuccess: ({ month_id, fund_id, fund_flow }) => {
      const list = fund_flow === 'out' ? 'fund_entries' : 'entries'
      void qc.invalidateQueries({ queryKey: [list, month_id] })
      if (fund_id) void qc.invalidateQueries({ queryKey: ['fund_history', fund_id] })
    },
  })
}
