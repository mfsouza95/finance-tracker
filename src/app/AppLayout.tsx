import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Plus } from 'lucide-react'

import { AppHeader } from '@/components/AppHeader'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { signOut } from '@/features/auth/useSession'
import { useCategories } from '@/features/categories/hooks'
import { AddEntryForm } from '@/features/entries/AddEntryForm'
import { DeadlineBanner } from '@/features/months/DeadlineBanner'
import { useMonth } from '@/features/months/hooks'
import { MonthNav } from '@/features/months/MonthNav'
import { useSelectedMonth } from '@/features/months/selectedMonth'

import { NavigationShell } from './NavigationShell'

export function AppLayout() {
  const [addOpen, setAddOpen] = useState(false)
  const { ym } = useSelectedMonth()
  const { data: month } = useMonth(ym.year, ym.month)
  const { data: categories } = useCategories()
  const { pathname } = useLocation()

  return (
    <NavigationShell>
      <AppHeader
        title="finance-tracker"
        center={<MonthNav showPicker={pathname === '/metricas'} />}
        actions={
          <>
            <Sheet open={addOpen} onOpenChange={setAddOpen}>
              <SheetTrigger asChild>
                <Button size="sm">
                  <Plus className="size-4" />
                  Lançar gasto
                </Button>
              </SheetTrigger>
              <SheetContent side="bottom" className="max-h-[95dvh] overflow-y-auto">
                <SheetHeader>
                  <SheetTitle>Adicionar gasto</SheetTitle>
                  <SheetDescription className="sr-only">
                    Lançar uma nova entrada no mês atual
                  </SheetDescription>
                </SheetHeader>
                <div className="mx-auto w-full max-w-md px-4 pb-6">
                  {!month ? (
                    <p className="text-muted-foreground text-sm">
                      Abra o mês para lançar gastos.
                    </p>
                  ) : month.status === 'closed' ? (
                    <p className="text-muted-foreground text-sm">
                      Mês fechado — entradas são somente leitura.
                    </p>
                  ) : (
                    <AddEntryForm
                      month={month}
                      categories={categories ?? []}
                      onDone={() => setAddOpen(false)}
                    />
                  )}
                </div>
              </SheetContent>
            </Sheet>
            <Button variant="ghost" onClick={() => void signOut()}>
              Sair
            </Button>
          </>
        }
      />

      <main className="flex min-h-0 flex-1 flex-col overflow-y-auto p-4 sm:p-6">
        <Outlet />
      </main>
      <DeadlineBanner />
    </NavigationShell>
  )
}
