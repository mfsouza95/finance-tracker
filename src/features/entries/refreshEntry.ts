import type { QueryClient } from '@tanstack/react-query'
import type { Tables } from '@/lib/database.types'

type EntryLink = Pick<Tables<'entries'>, 'month_id' | 'fund_id' | 'fund_flow'>

// Deposits affect both ledgers. Bank spends bypass the month's buckets.
export function refreshEntry(qc: QueryClient, entry: EntryLink) {
  if (entry.fund_flow !== 'out') {
    void qc.invalidateQueries({ queryKey: ['entries', entry.month_id] })
  }
  if (!entry.fund_id) return
  void qc.invalidateQueries({ queryKey: ['fund_balances'] })
  void qc.invalidateQueries({ queryKey: ['fund_history', entry.fund_id] })
  if (entry.fund_flow === 'out') {
    void qc.invalidateQueries({ queryKey: ['fund_entries', entry.month_id] })
    void qc.invalidateQueries({ queryKey: ['fund_spend_counts'] })
  }
}
