import { useState } from 'react'

import { Statement } from '@/features/entries/Statement'
import type { Scope } from '@/features/entries/statementRows'
import { ActiveBankCard } from '@/features/funds/ActiveBankCard'
import { BanksPanel } from '@/features/funds/BanksPanel'
import { PiggySummaryCard } from '@/features/funds/PiggySummaryCard'
import { RecurringPanel } from '@/features/recurring/RecurringPanel'
import { OpenMonthPrompt } from '@/features/months/OpenMonthPrompt'
import { PaceSection } from '@/features/pace/PaceSection'
import { useMonth, type Month } from '@/features/months/hooks'
import { useSelectedMonth } from '@/features/months/selectedMonth'

import { BucketPanel } from './BucketPanel'
import { MonthSummary } from './MonthSummary'

export function Dashboard() {
  const { ym } = useSelectedMonth()
  const { data: month, isLoading, error } = useMonth(ym.year, ym.month)

  if (isLoading) {
    return <p className="text-muted-foreground">Carregando…</p>
  }
  if (error) {
    return (
      <p role="alert" className="text-negative">
        {error.message}
      </p>
    )
  }
  if (!month) {
    // No month row for the selected year/month: the prompt can open it via
    // open_month; navigation lives in the header's MonthNav.
    return <OpenMonthPrompt />
  }

  return <DashboardMonth key={month.id} month={month} />
}

function DashboardMonth({ month }: { month: Month }) {
  const [scope, setScope] = useState<Scope>('all')
  return (
    <div className="dash-grid">
      <div className="dash-main">
        <PaceSection viewedMonth={month}>
          {(pace) => (
            <>
              <BucketPanel
                month={month}
                bucket="essential"
                title="Essencial"
                pace={pace('essential')}
                selected={scope === 'essential'}
                onToggle={() => setScope(scope === 'essential' ? 'all' : 'essential')}
              />
              <BucketPanel
                month={month}
                bucket="fun"
                title="Lazer"
                pace={pace('fun')}
                selected={scope === 'fun'}
                onToggle={() => setScope(scope === 'fun' ? 'all' : 'fun')}
              />
            </>
          )}
        </PaceSection>
        <Statement month={month} scope={scope} onScopeChange={setScope} />
      </div>
      <div className="dash-support">
        <MonthSummary month={month} />
        <RecurringPanel />
        <ActiveBankCard month={month} />
        <BanksPanel />
        <PiggySummaryCard />
      </div>
    </div>
  )
}
