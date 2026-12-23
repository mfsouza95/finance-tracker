import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'

import { Money } from '@/components/Money'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { formatISODate, todayInMonthISO } from '@/lib/dates'
import { parseBrlToCents } from '@/lib/money'
import { useUserId } from '@/features/auth/useSession'
import type { Month } from '@/features/months/hooks'

import { useAddExtra, useDeleteExtra, useExtras } from './hooks'

// Extra income rows for a month — receipts that bypass the split and go 100%
// to the fun bucket (a friend paying back a written-off loan, cashback, ...).
// Lives in the Resumo card's action row; read-only when the month is closed.
export function ExtrasDialog({ month }: { month: Month }) {
  const { data: extras } = useExtras(month.id)
  const deleteExtra = useDeleteExtra()
  const isOpen = month.status === 'open'

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Plus className="size-4" />
          Extras
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] grid-cols-1 overflow-y-auto sm:max-w-xl">
        <DialogHeader className="pr-7">
          <DialogTitle>Extras recebidos</DialogTitle>
          <DialogDescription>
            Valores fora da renda — vão 100% para o Lazer.
          </DialogDescription>
        </DialogHeader>

        {extras && extras.length > 0 ? (
          <ul className="max-h-[40dvh] min-w-0 divide-y divide-border overflow-y-auto">
            {extras.map((x) => (
              <li
                key={x.id}
                className="flex min-w-0 items-center gap-2 py-2 text-sm"
              >
                <div className="min-w-0 flex-1 sm:flex sm:items-center sm:gap-3">
                  <time
                    dateTime={x.received_on}
                    className="block shrink-0 text-xs tabular-nums text-muted-foreground"
                  >
                    {formatISODate(x.received_on)}
                  </time>
                  <span className="min-w-0 [overflow-wrap:anywhere]">{x.note ?? '—'}</span>
                </div>
                <Money cents={x.amount_cents} size="sm" sign="sign" className="shrink-0" />
                {isOpen && (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Excluir extra"
                    onClick={() => {
                      if (confirm('Excluir este extra?')) {
                        deleteExtra.mutate(x)
                      }
                    }}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground text-sm">
            Nenhum extra neste mês.
          </p>
        )}

        {isOpen && <AddExtraForm month={month} />}
      </DialogContent>
    </Dialog>
  )
}

function AddExtraForm({ month }: { month: Month }) {
  const userId = useUserId()
  const addExtra = useAddExtra()
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [receivedOn, setReceivedOn] = useState(() =>
    todayInMonthISO(month.year, month.month),
  )
  const [error, setError] = useState<string | null>(null)

  const submit = () => {
    const cents = parseBrlToCents(amount)
    if (cents === null || cents <= 0) {
      setError('Informe um valor válido (ex.: 250,00)')
      return
    }
    setError(null)
    addExtra.mutate(
      {
        userId,
        monthId: month.id,
        amountCents: cents,
        receivedOn,
        note: note.trim() || undefined,
      },
      {
        onSuccess: () => {
          setAmount('')
          setNote('')
        },
        onError: (e) => setError(e.message),
      },
    )
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-1 gap-2 min-[390px]:grid-cols-2">
        <Input
          inputMode="decimal"
          placeholder="Valor (ex.: 250,00)"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          aria-label="Valor do extra"
        />
        <Input
          type="date"
          value={receivedOn}
          onChange={(e) => setReceivedOn(e.target.value)}
          aria-label="Data do recebimento"
        />
      </div>
      <Input
        placeholder="Nota (ex.: João pagou o empréstimo)"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && submit()}
        aria-label="Nota do extra"
      />
      {error && (
        <p role="alert" className="text-negative text-xs">
          {error}
        </p>
      )}
      <Button onClick={submit} disabled={addExtra.isPending}>
        {addExtra.isPending ? 'Salvando…' : 'Adicionar'}
      </Button>
    </div>
  )
}
