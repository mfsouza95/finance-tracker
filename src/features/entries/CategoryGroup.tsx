import { ChevronRight, Trash2 } from 'lucide-react'

import { Money } from '@/components/Money'
import { Button } from '@/components/ui/button'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
import { formatISODate } from '@/lib/dates'

import { EditEntryDialog } from './EditEntryDialog'
import { paymentLabel } from './entrySchema'
import { useDeleteEntry, type BucketEntry } from './hooks'

interface CategoryGroupProps {
  name: string
  entries: BucketEntry[]
  editable: boolean
}

// Domain rule 6: grouping is a query, not stored data — the group row is
// just SUM/COUNT over the entries passed in, expanded on demand.
export function CategoryGroup({
  name,
  entries,
  editable,
}: CategoryGroupProps) {
  const sum = entries.reduce((acc, e) => acc + e.amount_cents, 0)

  return (
    <Collapsible>
      <CollapsibleTrigger className="group flex w-full items-center gap-2 rounded-md px-2 py-2 text-left hover:bg-muted">
        <ChevronRight className="size-4 shrink-0 transition-transform group-data-[state=open]:rotate-90" />
        <span className="flex-1 truncate text-sm font-medium">
          {name}
        </span>
        <span className="text-muted-foreground text-xs tabular-nums">
          {entries.length}
        </span>
        <Money cents={sum} size="sm" tone="negative" />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <EntryList entries={entries} editable={editable} />
      </CollapsibleContent>
    </Collapsible>
  )
}

function EntryList({ entries, editable }: Omit<CategoryGroupProps, 'name'>) {
  const deleteEntry = useDeleteEntry()
  return (
    <ul className="border-border mt-1 sm:ml-6 flex flex-col divide-y border-l pl-2">
      {entries.map((e) => (
        <li
          key={e.id}
          className="flex items-center gap-1 py-1.5 text-sm sm:gap-2"
        >
          <div className="min-w-0 flex-1">
            <span className="text-xs tabular-nums text-muted-foreground">
              {formatISODate(e.paid_on)}
              {e.installment_index !== null && (
                <> · {e.installment_index}/{e.recurring_templates?.installments_total ?? '?'}</>
              )}
              {' · '}{paymentLabel(e.payment_method)}
            </span>
            <span className="block truncate" title={e.note ?? undefined}>{e.note ?? '—'}</span>
          </div>
          <Money cents={e.amount_cents} size="sm" tone="negative" />
          {editable && <EditEntryDialog entry={e} />}
          {editable && (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Excluir entrada"
              onClick={() => {
                if (confirm('Excluir esta entrada?')) {
                  deleteEntry.mutate(e)
                }
              }}
            >
              <Trash2 className="size-3.5" />
            </Button>
          )}
        </li>
      ))}
      {entries.length === 0 && (
        <li className="text-muted-foreground py-1.5 text-xs">
          Nenhuma entrada
        </li>
      )}
    </ul>
  )
}
