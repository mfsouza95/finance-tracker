import { Outlet, useLocation } from 'react-router-dom'

import { AppHeader } from '@/components/AppHeader'
import { Button } from '@/components/ui/button'
import { signOut } from '@/features/auth/useSession'
import { AddEntryDialog } from '@/features/entries/AddEntryDialog'
import { DeadlineBanner } from '@/features/months/DeadlineBanner'
import { useMonth } from '@/features/months/hooks'
import { MonthNav } from '@/features/months/MonthNav'
import { useSelectedMonth } from '@/features/months/selectedMonth'

import { NavigationShell } from './NavigationShell'

export function AppLayout() {
  const { ym } = useSelectedMonth()
  const { data: month, isError: monthError } = useMonth(ym.year, ym.month)
  const { pathname } = useLocation()

  return (
    <NavigationShell>
      <AppHeader
        title={pathname === '/' ? 'Visão do mês' : undefined}
        center={<MonthNav showPicker={pathname === '/metricas'} />}
        status={<DeadlineBanner selectedMonth={month} />}
        actions={
          <>
            <AddEntryDialog month={month} monthError={monthError} />
            <Button variant="ghost" onClick={() => void signOut()}>
              Sair
            </Button>
          </>
        }
      />

      <main className="flex min-h-0 flex-1 flex-col overflow-y-auto p-4 sm:p-6">
        <Outlet />
      </main>
    </NavigationShell>
  )
}
