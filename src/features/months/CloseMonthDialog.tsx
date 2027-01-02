import { useId, useState } from 'react'

import { Money } from '@/components/Money'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { monthLabel } from '@/lib/dates'
import { parseBrlToCents } from '@/lib/money'

import { useCloseMonth, type Month } from './hooks'

interface CloseMonthDialogProps {
  month: Month
  expected: number
  disabled: boolean
}

export function CloseMonthDialog({ month, expected, disabled }: CloseMonthDialogProps) {
  const closeMonth = useCloseMonth()
  const investedId = useId()
  const [open, setOpen] = useState(false)
  const [invested, setInvested] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const investedDefault =
    expected > 0 ? (expected / 100).toFixed(2).replace('.', ',') : '0,00'

  const confirm = () => {
    const cents = parseBrlToCents(invested ?? investedDefault)
    if (cents === null || cents < 0) {
      setError('Informe um valor válido')
      return
    }
    setError(null)
    closeMonth.mutate(
      { monthId: month.id, investedCents: cents },
      {
        onSuccess: () => setOpen(false),
        onError: (e) => setError(e.message),
      },
    )
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="destructive" size="sm" disabled={disabled}>
          Fechar mês
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[95dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="pr-8">Fechar {monthLabel(month.year, month.month)}?</DialogTitle>
          <DialogDescription>
            O mês vira somente leitura e o resumo fica salvo no histórico.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-3 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Investimento previsto</span>
            <Money cents={expected} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={investedId} className="font-medium">
              Quanto foi investido de fato
            </label>
            <Input
              id={investedId}
              inputMode="decimal"
              placeholder={investedDefault}
              value={invested ?? ''}
              onChange={(e) => setInvested(e.target.value)}
            />
          </div>
          {error && (
            <p role="alert" className="text-negative text-sm">
              {error}
            </p>
          )}
        </div>

        <DialogFooter>
          <Button
            variant="destructive"
            onClick={confirm}
            disabled={disabled || closeMonth.isPending}
          >
            {closeMonth.isPending ? 'Fechando…' : 'Confirmar fechamento'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
