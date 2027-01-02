import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import type { Tables } from '@/lib/database.types'
import { supabase } from '@/lib/supabase'
import { readEntries } from '@/features/entries/readEntries'

export type Fund = Tables<'funds'>
export type FundKind = Fund['kind']

export function useFunds(kind?: FundKind) {
  return useQuery({
    queryKey: ['funds', kind ?? 'all'],
    queryFn: async () => {
      let q = supabase.from('funds').select('*').order('created_at')
      if (kind) q = q.eq('kind', kind)
      const { data, error } = await q
      if (error) throw error
      return data
    },
  })
}

/** fund_id -> balance (deposits - spends). Missing fund = 0. Must stay a
 * plain Record: the persisted query cache serializes data to JSON, and a
 * Map would rehydrate as {} and break .get() calls. */
export function useFundBalances() {
  return useQuery({
    queryKey: ['fund_balances'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('fund_balances')
        .select('fund_id, balance_cents')
      if (error) throw error
      return Object.fromEntries(
        data
          .filter((r) => r.fund_id !== null && r.balance_cents !== null)
          .map((r) => [r.fund_id!, r.balance_cents!]),
      ) as Record<string, number>
    },
  })
}

/** Outflows include administrative movements and rows whose fund was removed. */
export function useFundEntries(monthId: string | undefined) {
  return useQuery({
    enabled: monthId !== undefined,
    queryKey: ['fund_entries', monthId, 'payment', 'statement'],
    queryFn: ({ signal }) => readEntries((from, to) => supabase
        .from('entries')
        .select('id, month_id, fund_id, fund_flow, amount_cents, paid_on, created_at, note, payment_method', { count: 'exact' })
        .eq('month_id', monthId!)
        .eq('fund_flow', 'out')
        .order('paid_on', { ascending: false })
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .range(from, to)
        .abortSignal(signal)),
  })
}

export function useCreateFund() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (vars: {
      userId: string
      kind: FundKind
      name: string
      goalCents?: number
    }) => {
      const { data, error } = await supabase
        .from('funds')
        .insert({
          user_id: vars.userId,
          kind: vars.kind,
          name: vars.name,
          goal_cents: vars.goalCents ?? null,
        })
        .select()
        .single()
      if (error) throw error
      return data
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['funds'] }),
  })
}

export function useUpdateFund() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (vars: {
      fundId: string
      patch: { active?: boolean; achieved_at?: string | null }
    }) => {
      const { error } = await supabase
        .from('funds')
        .update(vars.patch)
        .eq('id', vars.fundId)
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['funds'] }),
  })
}

export function useDepositToFund() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (vars: {
      fundId: string
      monthId: string
      essentialCents?: number
      funCents?: number
      paidOn?: string
      note?: string
    }) => {
      const { error } = await supabase.rpc('deposit_to_fund', {
        p_fund_id: vars.fundId,
        p_month_id: vars.monthId,
        p_essential_cents: vars.essentialCents ?? 0,
        p_fun_cents: vars.funCents ?? 0,
        p_paid_on: vars.paidOn,
        p_note: vars.note,
      })
      if (error) throw error
    },
    onSuccess: (_, { monthId, fundId }) => {
      qc.invalidateQueries({ queryKey: ['entries', monthId] })
      qc.invalidateQueries({ queryKey: ['fund_history', fundId] })
      qc.invalidateQueries({ queryKey: ['fund_balances'] })
      qc.invalidateQueries({ queryKey: ['categories'] })
    },
  })
}

/** All entries ever written against a fund — the readable history that
 * survives completion (fund_id is kept, unlike delete). */
export function useFundHistory(fundId: string | undefined) {
  return useQuery({
    enabled: fundId !== undefined,
    queryKey: ['fund_history', fundId, 'complete'],
    queryFn: ({ signal }) => readEntries((from, to) => supabase
        .from('entries')
        .select('id, paid_on, note, fund_flow, amount_cents', { count: 'exact' })
        .eq('fund_id', fundId!)
        .order('paid_on', { ascending: false })
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .range(from, to)
        .abortSignal(signal)),
  })
}

export function useCompleteFund() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (vars: { fundId: string; moveToExtras: boolean }) => {
      const { error } = await supabase.rpc('complete_fund', {
        p_fund_id: vars.fundId,
        p_move_to_extras: vars.moveToExtras,
      })
      if (error) throw error
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['funds'] })
      qc.invalidateQueries({ queryKey: ['fund_balances'] })
      qc.invalidateQueries({ queryKey: ['fund_entries'] })
      qc.invalidateQueries({ queryKey: ['fund_spend_counts'] })
      qc.invalidateQueries({ queryKey: ['fund_history'] })
      qc.invalidateQueries({ queryKey: ['entries'] })
      qc.invalidateQueries({ queryKey: ['extras'] })
    },
  })
}

/** fund_id -> number of spend entries ('out'). One small query shared by
 * every row, since delete splits by history: spendless banks erase for
 * real, banks with spends are only flagged until the month closes. */
export function useFundSpendCounts() {
  return useQuery({
    queryKey: ['fund_spend_counts', 'complete'],
    queryFn: async () => {
      const data = await readEntries((from, to) => supabase
        .from('entries')
        .select('fund_id', { count: 'exact' })
        .eq('fund_flow', 'out')
        .not('fund_id', 'is', null)
        .order('id')
        .range(from, to))
      const counts: Record<string, number> = {}
      for (const e of data) {
        counts[e.fund_id!] = (counts[e.fund_id!] ?? 0) + 1
      }
      return counts
    },
  })
}

export function useDeleteFund() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (vars: { fundId: string; moveToExtras: boolean }) => {
      const { error } = await supabase.rpc('delete_fund', {
        p_fund_id: vars.fundId,
        p_move_to_extras: vars.moveToExtras,
      })
      if (error) throw error
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['funds'] })
      qc.invalidateQueries({ queryKey: ['fund_balances'] })
      qc.invalidateQueries({ queryKey: ['fund_entries'] })
      qc.invalidateQueries({ queryKey: ['fund_history'] })
      qc.invalidateQueries({ queryKey: ['entries'] })
      qc.invalidateQueries({ queryKey: ['extras'] })
    },
  })
}

/** Un-flag a pending deletion: bank comes back active, balance untouched. */
export function useRestoreFund() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (fundId: string) => {
      const { error } = await supabase.rpc('restore_fund', {
        p_fund_id: fundId,
      })
      if (error) throw error
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['funds'] })
      qc.invalidateQueries({ queryKey: ['fund_balances'] })
    },
  })
}

/** Undo a completion — the drain stays in the ledger, so the bank returns
 * at zero balance. Reopening revives it, it doesn't rewind. */
export function useReopenFund() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (fundId: string) => {
      const { error } = await supabase.rpc('reopen_fund', {
        p_fund_id: fundId,
      })
      if (error) throw error
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['funds'] })
      qc.invalidateQueries({ queryKey: ['fund_balances'] })
    },
  })
}
