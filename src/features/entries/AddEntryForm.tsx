import { Plus } from 'lucide-react'
import { useController, useForm } from 'react-hook-form'
import type { z } from 'zod/mini'
import { zodResolver } from '@hookform/resolvers/zod'

import { Button } from '@/components/ui/button'
import { DialogClose } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { todayInMonthISO } from '@/lib/dates'
import { parseBrlToCents } from '@/lib/money'
import type { Month } from '@/features/months/hooks'
import type { Category } from '@/features/categories/hooks'
import { useUserId } from '@/features/auth/useSession'
import { useFunds } from '@/features/funds/hooks'

import { entrySchema } from './entrySchema'
import { maskEntryAmount, pastedEntryAmount } from './amountMask'
import { PaymentButtons } from './PaymentButtons'
import { useAddEntry } from './hooks'

interface AddEntryFormProps {
  month: Month
  categories: Category[]
  onDone?: () => void
}

// Bank options use a `fund:` prefix and category-less entries a `uncat:`
// prefix so they can share the select — the DB keeps them in separate
// columns.
const FUND_PREFIX = 'fund:'
const UNCAT_PREFIX = 'uncat:'

type FormData = z.infer<typeof entrySchema>

export function AddEntryForm({ month, categories, onDone }: AddEntryFormProps) {
  const userId = useUserId()
  const addEntry = useAddEntry()
  const { data: banks } = useFunds('bank')

  const active = categories.filter((c) => !c.archived)
  const activeBanks = (banks ?? []).filter((b) => b.active)
  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(entrySchema),
    defaultValues: {
      categoryId: '',
      amount: '',
      paidOn: todayInMonthISO(month.year, month.month),
      note: '',
    },
  })

  const { field: amount } = useController({ control, name: 'amount' })

  const submit = (data: FormData) => {
    const cents = parseBrlToCents(data.amount)
    if (cents === null) return
    const isFund = data.categoryId.startsWith(FUND_PREFIX)
    const isUncat = data.categoryId.startsWith(UNCAT_PREFIX)
    addEntry.mutate(
      {
        userId,
        monthId: month.id,
        amountCents: cents,
        paymentMethod: data.paymentMethod,
        paidOn: data.paidOn,
        note: data.note.trim() || undefined,
        ...(isFund
          ? { fundId: data.categoryId.slice(FUND_PREFIX.length) }
          : isUncat
            ? {
                bucket: data.categoryId.slice(UNCAT_PREFIX.length) as
                  | 'essential'
                  | 'fun',
              }
            : { categoryId: data.categoryId }),
      },
      {
        onSuccess: () => {
          reset()
          onDone?.()
        },
      },
    )
  }

  return (
    <form onSubmit={handleSubmit(submit)} className="flex min-w-0 flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="amount" className="text-sm font-medium">
          Valor <span className="sr-only">em reais</span>
        </label>
        <div className="flex items-baseline gap-2 border-b-2 border-control-border pb-2 focus-within:border-brand">
          <span aria-hidden="true" className="text-xl font-medium text-muted-foreground">R$</span>
          <input
            {...amount}
            id="amount"
            aria-invalid={!!errors.amount}
            aria-describedby={errors.amount ? 'amount-error' : undefined}
            autoFocus
            inputMode="numeric"
            placeholder="0,00"
            className="min-w-0 flex-1 bg-transparent text-[2rem] leading-tight font-semibold tracking-tight text-foreground tabular-nums placeholder:text-foreground focus-visible:outline-none md:text-[2.25rem]"
            onChange={(event) => amount.onChange(maskEntryAmount(event.target.value))}
            onPaste={(event) => {
              event.preventDefault()
              amount.onChange(pastedEntryAmount(event.clipboardData.getData('text')))
            }}
          />
        </div>
        {errors.amount && (
          <p id="amount-error" role="alert" className="text-negative text-xs">
            {errors.amount.message}
          </p>
        )}
      </div>

      <div className="flex min-w-0 flex-col gap-1.5">
        <label htmlFor="note" className="text-sm font-medium">
          Descrição (opcional)
        </label>
        <Input
          id="note"
          className="h-10 focus:border-brand focus-visible:border-brand focus-visible:ring-0 focus-visible:outline-none"
          placeholder="Ex.: mercado"
          {...register('note')}
        />
      </div>

      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">Forma de pagamento</legend>
        <PaymentButtons showIcons {...register('paymentMethod')} />
        {errors.paymentMethod && (
          <p role="alert" className="mt-1 text-xs text-negative">{errors.paymentMethod.message}</p>
        )}
      </fieldset>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 md:gap-3">
        <div className="flex min-w-0 flex-col gap-1.5">
          <label htmlFor="paidOn" className="text-sm font-medium">
            Data
          </label>
          <Input
            id="paidOn"
            type="date"
            className="h-10 focus:border-brand focus-visible:border-brand focus-visible:ring-0 focus-visible:outline-none"
            aria-invalid={!!errors.paidOn}
            {...register('paidOn')}
          />
          {errors.paidOn && (
            <p role="alert" className="text-negative text-xs">
              {errors.paidOn.message}
            </p>
          )}
        </div>
        <div className="flex min-w-0 flex-col gap-1.5">
          <label htmlFor="category" className="text-sm font-medium">
            Pote ou categoria
          </label>
          <select
            id="category"
            aria-invalid={!!errors.categoryId}
            className="min-w-0 max-w-full border-control-border bg-control enabled:hover:bg-control-hover disabled:opacity-50 h-10 rounded-md border px-3 text-sm"
            {...register('categoryId')}
          >
            <option value="">Selecionar…</option>
            <optgroup label="Essencial">
              <option value="uncat:essential">Sem categoria</option>
              {active
                .filter((c) => c.bucket === 'essential')
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
            </optgroup>
            <optgroup label="Lazer">
              <option value="uncat:fun">Sem categoria</option>
              {active
                .filter((c) => c.bucket === 'fun')
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
            </optgroup>
            {activeBanks.length > 0 && (
              <optgroup label="Reservas">
                {activeBanks.map((b) => (
                  <option key={b.id} value={`${FUND_PREFIX}${b.id}`}>
                    {b.name}
                  </option>
                ))}
              </optgroup>
            )}
          </select>
          {errors.categoryId && (
            <p role="alert" className="text-negative text-xs">
              {errors.categoryId.message}
            </p>
          )}
        </div>
      </div>

      {addEntry.error && (
        <p role="alert" className="text-negative text-sm">
          {addEntry.error.message}
        </p>
      )}
      <div className="mt-1 flex items-center justify-between gap-2 border-t pt-4">
        <DialogClose asChild>
          <Button type="button" variant="ghost" size="lg" className="h-11 px-1 text-muted-foreground">Cancelar</Button>
        </DialogClose>
        <Button type="submit" size="lg" className="h-11 gap-2 px-6 text-base font-bold" disabled={addEntry.isPending}>
          <Plus aria-hidden="true" />
          {addEntry.isPending ? 'Salvando…' : 'Lançar'}
        </Button>
      </div>
    </form>
  )
}
