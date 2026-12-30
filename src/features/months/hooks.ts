import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import type { Tables, TablesUpdate } from '@/lib/database.types'
import { supabase } from '@/lib/supabase'

export type Month = Tables<'months'>

// History summaries cover closed months only. Metrics also needs open ones.
export function useRecordedMonths(enabled: boolean) {
  return useQuery({
    enabled,
    queryKey: ['months', 'recorded'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('months')
        .select('id, year, month')
        .order('year', { ascending: false })
        .order('month', { ascending: false })
      if (error) throw error
      return data
    },
  })
}

export function useMonth(year: number, month: number) {
  return useQuery({
    queryKey: ['months', year, month],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('months')
        .select('*')
        .eq('year', year)
        .eq('month', month)
        .maybeSingle()
      if (error) throw error
      return data
    },
  })
}

// The canonical write-target for money movements: the newest open month by
// label (max year, month) — deposits and fund drains always charge it, no
// matter which month is on screen.
export function useLatestOpenMonth() {
  return useQuery({
    queryKey: ['months', 'latest-open'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('months')
        .select('*')
        .eq('status', 'open')
        .order('year', { ascending: false })
        .order('month', { ascending: false })
        .limit(1)
        .maybeSingle()
      if (error) throw error
      return data
    },
  })
}

export function useOpenMonth() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (vars: {
      year: number
      month: number
      netIncomeCents: number
      closesOn?: string
      paydayOn?: string
    }) => {
      const { data, error } = await supabase.rpc('open_month', {
        year: vars.year,
        month: vars.month,
        net_income_cents: vars.netIncomeCents,
        closes_on: vars.closesOn,
        payday_on: vars.paydayOn,
      })
      if (error) throw error
      return data
    },
    onSuccess: () => qc.invalidateQueries(),
  })
}

export function useUpdateMonth() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (vars: {
      monthId: string
      patch: TablesUpdate<'months'>
    }) => {
      const { data, error } = await supabase
        .from('months')
        .update(vars.patch)
        .eq('id', vars.monthId)
        .select()
        .single()
      if (error) throw error
      return data
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['months'] }),
  })
}

export function useReopenMonth() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (monthId: string) => {
      const { data, error } = await supabase.rpc('reopen_month', {
        month_id: monthId,
      })
      if (error) throw error
      return data
    },
    onSuccess: () => qc.invalidateQueries(),
  })
}

export function useCloseMonth() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (vars: { monthId: string; investedCents: number }) => {
      const { data, error } = await supabase.rpc('close_month', {
        month_id: vars.monthId,
        invested_cents: vars.investedCents,
      })
      if (error) throw error
      return data
    },
    onSuccess: () => qc.invalidateQueries(),
  })
}
