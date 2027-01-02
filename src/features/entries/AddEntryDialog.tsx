import { useState } from 'react'
import { Plus } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { useCategories } from '@/features/categories/hooks'
import type { Month } from '@/features/months/hooks'
import { useSelectedMonth } from '@/features/months/selectedMonth'
import { monthLabel } from '@/lib/dates'

import { AddEntryForm } from './AddEntryForm'

interface AddEntryDialogProps {
  month: Month | null | undefined
  monthError: boolean
}

export function AddEntryDialog({ month, monthError }: AddEntryDialogProps) {
  const [open, setOpen] = useState(false)
  const { ym } = useSelectedMonth()
  const { data: categories } = useCategories()

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus aria-hidden="true" />
          Lançar gasto
        </Button>
      </DialogTrigger>
      <DialogContent
        overlayClassName="bg-black/55 supports-backdrop-filter:backdrop-blur-[2px]"
        className="entry-dialog max-h-[95dvh] overflow-y-auto overscroll-contain border p-5 ring-0 md:max-w-[512px] md:p-6"
      >
        <DialogHeader className="gap-1 border-b pr-8 pb-4">
          <DialogTitle className="text-lg font-semibold">Novo lançamento</DialogTitle>
          <DialogDescription className="capitalize">{monthLabel(ym.year, ym.month)}</DialogDescription>
        </DialogHeader>
        {monthError ? (
          <p role="alert" className="text-negative">Não foi possível carregar o mês.</p>
        ) : month === undefined ? (
          <p role="status" className="text-muted-foreground">Carregando mês…</p>
        ) : !month ? (
          <p className="text-muted-foreground">Abra o mês para lançar gastos.</p>
        ) : month.status === 'closed' ? (
          <p className="text-muted-foreground">Mês fechado — entradas são somente leitura.</p>
        ) : (
          <AddEntryForm
            key={month.id}
            month={month}
            categories={categories ?? []}
            onDone={() => setOpen(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
