import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import type { Tables, TablesInsert } from '@/lib/database.types'
import { computeBuckets } from '@/lib/money'
import { supabase } from '@/lib/supabase'
import { loadPeriod } from './loadPeriod'
import type { EntryWithCategory } from '@/features/entries/hooks'
import type { Month } from '@/features/months/hooks'

import {
  daysLeft,
  mondayOf,
  paceAllowance,
  paceBound,
  scopeBudgetCents,
  scopeSpentCents,
  spentInWindow,
  todayISO,
  weeksLeft,
  type PaceScope,
} from './pace'

export type PaceSnapshot = Tables<'pace_snapshots'>

const SCOPES: PaceScope[] = ['all', 'essential', 'fun']

// Compute the current day/week rows for every scope from live month data —
// shared by the first-write-wins ensure and the overwriting recalc. Only
// recalc stamps spent_baseline_cents: its new figure must start counting
// from zero instead of re-charging what was already spent in the window.
function currentRows(
  month: Month,
  entries: EntryWithCategory[],
  extrasCents: number,
  userId: string,
  today: string,
  withBaseline: boolean,
): TablesInsert<'pace_snapshots'>[] {
  const bound = paceBound(month)
  const buckets = computeBuckets(month.net_income_cents, {
    essentialPct: month.essential_pct,
    funPct: month.fun_pct,
    investPct: month.invest_pct,
  })
  const monday = mondayOf(today)
  const rows: TablesInsert<'pace_snapshots'>[] = []
  for (const scope of SCOPES) {
    const remaining =
      scopeBudgetCents(buckets, extrasCents, scope) -
      scopeSpentCents(entries, scope)
    rows.push(
      {
        month_id: month.id,
        kind: 'day',
        scope,
        period_start: today,
        user_id: userId,
        allowance_cents: paceAllowance(remaining, daysLeft(bound, today)),
        spent_baseline_cents: withBaseline
          ? spentInWindow(entries, scope, today, today)
          : 0,
      },
      {
        month_id: month.id,
        kind: 'week',
        scope,
        period_start: monday,
        user_id: userId,
        allowance_cents: paceAllowance(remaining, weeksLeft(bound, monday)),
        spent_baseline_cents: withBaseline
          ? spentInWindow(entries, scope, monday, today)
          : 0,
      },
    )
  }
  return rows
}

interface PaceVars {
  month: Month
  entries: EntryWithCategory[]
  extrasCents: number
}

const CONFLICT = 'month_id,kind,scope,period_start'

// One shared query per period. Only cache a complete set, including
// any rows won by a concurrent tab.
export function usePaceSnapshots(monthId: string | undefined, vars: PaceVars | undefined, today: string) {
  return useQuery({
    queryKey: ['pace_snapshots', monthId, today],
    enabled: !!vars,
    queryFn: async ({ signal }) => {
      if (!vars) throw new Error('Missing pace inputs')
      const { month, entries, extrasCents } = vars
      const rows = currentRows(month, entries, extrasCents, month.user_id, today, false)
      return loadPeriod(rows, async () => {
        const { data, error } = await supabase
          .from('pace_snapshots')
          .select('*')
          .eq('month_id', month.id)
          .in('period_start', [today, mondayOf(today)])
          .abortSignal(signal)
        if (error) throw error
        return data
      }, async (missing) => {
        const { error } = await supabase
          .from('pace_snapshots')
          .upsert(missing, { onConflict: CONFLICT, ignoreDuplicates: true })
          .abortSignal(signal)
        if (error) throw error
      })
    },
  })
}

// Manual recalc: overwrites the current-period figures for ALL scopes with
// today's remaining budget — the escape hatch after a planned big spend.
export function useRecalcPace() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (vars: PaceVars) => {
      const rows = currentRows(
        vars.month,
        vars.entries,
        vars.extrasCents,
        vars.month.user_id,
        todayISO(),
        true,
      )
      const { error } = await supabase
        .from('pace_snapshots')
        .upsert(rows, { onConflict: CONFLICT })
      if (error) throw error
    },
    onSuccess: (_d, vars) => {
      return qc.invalidateQueries({ queryKey: ['pace_snapshots', vars.month.id] })
    },
  })
}
