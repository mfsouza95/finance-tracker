import { Trash2 } from 'lucide-react'

import { Button } from '@/components/ui/button'

import { EditEntryDialog } from './EditEntryDialog'
import { useDeleteEntry, type BucketEntry } from './hooks'
import type { Outflow } from './statementRows'

export function EntryActions({ entry }: { entry: BucketEntry | Outflow }) {
  const remove = useDeleteEntry()
  return (
    <>
      <EditEntryDialog entry={entry} />
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="Excluir entrada"
        disabled={remove.isPending}
        onClick={() => {
          if (confirm('Excluir esta entrada?')) remove.mutate(entry)
        }}
      >
        <Trash2 className="size-3.5" />
      </Button>
      {remove.isError && <span role="alert" className="text-xs text-negative">Falha ao excluir.</span>}
    </>
  )
}
