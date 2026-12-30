import { useState } from 'react'
import { Pencil } from 'lucide-react'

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
import { useEditEntry } from './hooks'
import { entryChanges } from './entrySchema'
import { PaymentButtons } from './PaymentButtons'

type Entry = { id: string; note: string | null; payment_method: string | null }

export function EditEntryDialog({ entry }: { entry: Entry }) {
  const [open, setOpen] = useState(false)
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label="Editar lançamento" title="Editar lançamento">
          <Pencil className="size-3.5" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[95dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Editar lançamento</DialogTitle>
          <DialogDescription>
            As alterações valem apenas para este lançamento.
          </DialogDescription>
        </DialogHeader>
        <EditForm entry={entry} close={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  )
}

function EditForm({ entry, close }: { entry: Entry; close: () => void }) {
  const [original] = useState(entry)
  const [note, setNote] = useState(original.note ?? '')
  const [payment, setPayment] = useState(original.payment_method ?? '')
  const edit = useEditEntry()
  return (
    <form
      className="flex min-w-0 flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault()
        if (edit.isPending) return
        const changes = entryChanges(original, note, payment)
        if (!Object.keys(changes).length) return close()
        edit.mutate({ id: original.id, changes }, { onSuccess: close })
      }}
    >
      <label className="grid gap-2 text-sm font-medium">
        Descrição
        <Input
          value={note}
          placeholder="Sem descrição"
          onChange={(event) => setNote(event.target.value)}
          disabled={edit.isPending}
        />
      </label>
      <fieldset disabled={edit.isPending}>
        <legend className="mb-2 text-sm font-medium">Forma de pagamento</legend>
        <PaymentButtons
          name="paymentMethod"
          selected={payment}
          allowUnknown
          onChange={(event) => setPayment(event.target.value)}
        />
      </fieldset>
      {edit.isError && (
        <p role="alert" className="text-sm text-negative">
          Não foi possível salvar o lançamento. Tente novamente.
        </p>
      )}
      <DialogFooter>
        <Button type="button" variant="outline" onClick={close} disabled={edit.isPending}>
          Cancelar
        </Button>
        <Button type="submit" disabled={edit.isPending}>
          {edit.isPending ? 'Salvando…' : 'Salvar'}
        </Button>
      </DialogFooter>
    </form>
  )
}
