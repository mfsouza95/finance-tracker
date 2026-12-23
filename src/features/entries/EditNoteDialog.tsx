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
import { useEditEntryNote } from './hooks'

type Entry = { id: string; note: string | null }

export function EditNoteDialog({ entry }: { entry: Entry }) {
  const [open, setOpen] = useState(false)
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label="Editar descrição" title="Editar descrição">
          <Pencil className="size-3.5" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Editar descrição</DialogTitle>
          <DialogDescription>
            Deixe em branco para remover a descrição deste lançamento.
          </DialogDescription>
        </DialogHeader>
        <NoteForm entry={entry} close={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  )
}

function NoteForm({ entry, close }: { entry: Entry; close: () => void }) {
  const [note, setNote] = useState(entry.note ?? '')
  const edit = useEditEntryNote()
  return (
    <form
      className="flex min-w-0 flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault()
        if (edit.isPending) return
        if (note.trim() === (entry.note ?? '')) return close()
        edit.mutate({ id: entry.id, note }, { onSuccess: close })
      }}
    >
      <Input
        aria-label="Descrição"
        value={note}
        onChange={(event) => setNote(event.target.value)}
        disabled={edit.isPending}
      />
      {edit.isError && (
        <p role="alert" className="text-sm text-negative">
          Não foi possível salvar a descrição. Tente novamente.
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
