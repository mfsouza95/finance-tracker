import { useState } from 'react'
import { Pencil, Plus } from 'lucide-react'

import { EmptyState } from '@/components/EmptyState'
import { Money } from '@/components/Money'
import { Badge } from '@/components/ui/badge'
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
import { currentYearMonth, monthLabel } from '@/lib/dates'
import { parseBrlToCents } from '@/lib/money'
import { useCategories, type Category } from '@/features/categories/hooks'
import { paymentLabels, paymentSchema } from '@/features/entries/entrySchema'
import { PaymentButtons } from '@/features/entries/PaymentButtons'

import {
  installmentIndexAt,
  useCreateTemplate,
  useEditTemplate,
  useRecurringTemplates,
  useSetTemplateActive,
  type TemplateWithCategory,
} from './hooks'

// Category-less templates use the same `uncat:` scheme as AddEntryForm.
const UNCAT_PREFIX = 'uncat:'

// Recurring templates + installment plans. A bounded template (parcelas)
// generates one entry per opened month and stops after installments_total;
// an unbounded one recurs forever. Progress is position-based, so skipped
// or backfilled months never shift the numbering.
export function RecurringPanel() {
  const { data: templates, isLoading, isError } = useRecurringTemplates()
  const { data: categories, isError: categoryError } = useCategories()
  const [createOpen, setCreateOpen] = useState(false)
  const [editing, setEditing] = useState<TemplateWithCategory | null>(null)

  const current = currentYearMonth()
  const totals = { essential: 0, fun: 0 }
  const archived = new Set(categories?.filter((c) => c.archived).map((c) => c.id))
  const rows = (templates ?? []).flatMap((t) => {
    const index = installmentIndexAt(t, current.year, current.month)
    const expired = t.first_year !== null && t.first_month !== null && t.installments_total !== null &&
      current.year * 12 + current.month >= t.first_year * 12 + t.first_month + t.installments_total
    if (expired || (!t.active && index === null && t.lastChargeClosed)) return []
    const blocked = !!t.category_id && archived.has(t.category_id)
    if (t.active && t.bucket && !blocked && index !== 0) totals[t.bucket] += t.amount_cents
    const progress = index === null ? null : index === 0 ? 'Futura' : `${index}/${t.installments_total}`
    return [{ t, progress, blocked }]
  })

  return (
    <section className="flex h-full flex-col gap-3 rounded-lg border border-border bg-card p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold">
          Recorrentes
        </h2>
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger asChild>
            <Button variant="outline" size="sm">
              <Plus className="size-4" />
              Novo
            </Button>
          </DialogTrigger>
          <DialogContent className="grid-cols-1 max-h-[90dvh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Novo recorrente</DialogTitle>
              <DialogDescription>
                Gera uma entrada todo mês. Informe o número de parcelas para um
                plano parcelado — a primeira cai no mês atual ou no mês que você
                escolher.
              </DialogDescription>
            </DialogHeader>
            <CreateTemplateForm
              categories={categories?.filter((c) => !c.archived) ?? []}
              onDone={() => setCreateOpen(false)}
            />
          </DialogContent>
        </Dialog>
      </div>

      <Dialog open={!!editing} onOpenChange={(open) => { if (!open) setEditing(null) }}>
        {editing && (
          <DialogContent className="grid-cols-1 max-h-[90dvh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Editar recorrente</DialogTitle>
              <DialogDescription className="break-words">{editing.label}</DialogDescription>
            </DialogHeader>
            <EditTemplateForm template={editing} categories={categories ?? []} onDone={() => setEditing(null)} />
          </DialogContent>
        )}
      </Dialog>
      <div className="text-sm">
        <p>Comprometimento mensal ativo · {monthLabel(current.year, current.month)}</p>
        {isError || categoryError ? <p role="alert">Não foi possível carregar o compromisso.</p> : !templates || !categories ? (
          <p role="status">Carregando…</p>
        ) : (
          <>
            <Money cents={totals.essential + totals.fun} tone="neutral" size="xl" />
            <p>Essencial <Money cents={totals.essential} tone="neutral" size="sm" /> · Lazer <Money cents={totals.fun} tone="neutral" size="sm" /></p>
          </>
        )}
      </div>
      {isLoading ? (
        <p className="text-muted-foreground text-sm">Carregando…</p>
      ) : !rows.length ? (
        <EmptyState
          title="Sem recorrentes"
          description="Assinaturas e parcelas geram entradas automaticamente ao abrir o mês."
        />
      ) : (
        <ul className="flex min-h-0 flex-1 flex-col divide-y divide-border/60 overflow-y-auto pr-1">
          {rows.map(({ t, progress, blocked }) => (
            <TemplateRow
              key={t.id}
              template={t}
              onEdit={() => setEditing(t)}
              progress={progress}
              blocked={blocked}
            />
          ))}
        </ul>
      )}
    </section>
  )
}

function TemplateRow({
  template: t,
  onEdit,
  progress,
  blocked,
}: {
  template: TemplateWithCategory
  onEdit: () => void
  progress: string | null
  blocked: boolean
}) {
  const setActive = useSetTemplateActive()
  const payment = paymentSchema.safeParse(t.payment_method)
  const done = progress !== null && t.installments_total !== null &&
    progress.split('/')[0] === String(t.installments_total)

  return (
    <li
      className="py-2"
    >
      <div className="flex items-baseline justify-between gap-2">
        <span className="break-words min-w-0 text-sm font-medium">{t.label}</span>
        <Money cents={t.amount_cents} size="sm" tone="neutral" />
      </div>
      <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
        <span className="min-w-0 break-words text-muted-foreground text-xs">
          <Badge variant={t.bucket === 'essential' ? 'essential' : 'fun'}>{t.bucket === 'essential' ? 'Essencial' : 'Lazer'}</Badge> · {t.categories?.name ?? 'Sem categoria'} · dia {t.day_of_month}
          {payment.success && ` · ${paymentLabels[payment.data]}`}
          {progress !== null &&
            ` · desde ${monthLabel(t.first_year!, t.first_month!)}`}
        </span>
        <span className="flex flex-wrap items-center gap-1.5">
          {progress !== null && (
            <Badge variant={done ? 'secondary' : 'outline'}>{progress}</Badge>
          )}
          {progress === null && <Badge variant="outline">Assinatura</Badge>}
          {blocked && <Badge variant="outline">Arquivada</Badge>}
          {!t.active && <Badge variant="secondary">inativa</Badge>}
          <Button variant="ghost" size="icon-sm" onClick={onEdit} aria-label={`Editar ${t.label}`} title="Editar recorrente">
            <Pencil className="size-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-xs"
            onClick={() =>
              setActive.mutate({ templateId: t.id, active: !t.active })
            }
          >
            {t.active ? 'Cancelar' : 'Reativar'}
          </Button>
        </span>
      </div>
    </li>
  )
}

function EditTemplateForm({ template, categories, onDone }: {
  template: TemplateWithCategory
  categories: Category[]
  onDone: () => void
}) {
  const edit = useEditTemplate()
  const [bucket, setBucket] = useState(template.bucket)
  const [category, setCategory] = useState(template.category_id ?? '')
  const [payment, setPayment] = useState(template.payment_method ?? '')
  const [applyOpen, setApplyOpen] = useState(true)
  const selectStyle = 'mt-1 h-9 w-full rounded-md border border-control-border bg-control enabled:hover:bg-control-hover disabled:opacity-50 px-2'

  return (
    <form className="flex flex-col gap-3" onSubmit={(event) => {
      event.preventDefault()
      if (!bucket || edit.isPending) return
      edit.mutate({
        p_id: template.id,
        p_bucket: bucket,
        p_category_id: category || undefined,
        p_payment_method: payment ? paymentSchema.parse(payment) : undefined,
        p_apply_open: applyOpen,
      }, { onSuccess: onDone })
    }}>
      <label>Pote
        <select className={selectStyle} value={bucket ?? ''} onChange={(e) => {
          const next = e.target.value === 'essential' ? 'essential' : 'fun'
          setBucket(next)
          setCategory(next === template.bucket ? template.category_id ?? '' : '')
        }}>
          <option value="essential">Essencial</option>
          <option value="fun">Lazer</option>
        </select>
      </label>
      <label>Categoria
        <select className={selectStyle} value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">Sem categoria</option>
          {categories.filter(c => c.bucket === bucket && (!c.archived || c.id === template.category_id))
            .map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </label>
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">Forma de pagamento</legend>
        <PaymentButtons
          name="paymentMethod"
          allowUnknown
          selected={payment}
          onChange={(e) => setPayment(e.target.value)}
        />
      </fieldset>
      <label className="flex items-center gap-2">
        <input type="checkbox" checked={applyOpen} onChange={(e) => setApplyOpen(e.target.checked)} />
        Atualizar também os lançamentos dos meses abertos
      </label>
      <p className="text-xs text-muted-foreground">A mudança vale para os próximos lançamentos. Meses fechados não mudam.</p>
      {edit.isError && <p role="alert" className="text-negative">Não foi possível salvar. Tente novamente.</p>}
      <Button disabled={edit.isPending}>{edit.isPending ? 'Salvando…' : 'Salvar'}</Button>
    </form>
  )
}

function CreateTemplateForm({
  categories,
  onDone,
}: {
  categories: Category[]
  onDone: () => void
}) {
  const createTemplate = useCreateTemplate()
  const [label, setLabel] = useState('')
  const [amount, setAmount] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [day, setDay] = useState('')
  const [installments, setInstallments] = useState('')
  const [firstMonth, setFirstMonth] = useState(() => {
    const c = currentYearMonth()
    return `${c.year}-${String(c.month).padStart(2, '0')}`
  })
  const [error, setError] = useState<string | null>(null)

  const submit = () => {
    const cents = parseBrlToCents(amount)
    const dayN = Number.parseInt(day, 10)
    const n = installments.trim() === '' ? null : Number.parseInt(installments, 10)
    if (!label.trim()) {
      setError('Informe um nome')
      return
    }
    if (cents === null || cents <= 0) {
      setError('Informe um valor válido (ex.: 89,90)')
      return
    }
    if (!categoryId) {
      setError('Escolha um pote ou categoria')
      return
    }
    if (!Number.isInteger(dayN) || dayN < 1 || dayN > 31) {
      setError('Dia entre 1 e 31')
      return
    }
    if (n !== null && (!Number.isInteger(n) || n < 2)) {
      setError('Parcelas devem ser um número >= 2 (ou deixe vazio para recorrente)')
      return
    }
    let firstYear: number | undefined
    let firstMon: number | undefined
    if (n !== null) {
      const [y, m] = firstMonth.split('-').map(Number)
      if (!y || !m) {
        setError('Informe o mês da primeira parcela')
        return
      }
      firstYear = y
      firstMon = m
    }
    setError(null)
    createTemplate.mutate(
      {
        ...(categoryId.startsWith(UNCAT_PREFIX)
          ? {
              bucket: categoryId.slice(UNCAT_PREFIX.length) as
                | 'essential'
                | 'fun',
            }
          : { categoryId }),
        label: label.trim(),
        amountCents: cents,
        dayOfMonth: dayN,
        installmentsTotal: n ?? undefined,
        firstYear,
        firstMonth: firstMon,
      },
      {
        onSuccess: onDone,
        onError: (e) => setError(e.message),
      },
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="tpl-label" className="text-sm font-medium">
          Nome
        </label>
        <Input
          id="tpl-label"
          placeholder="Ex.: Netflix, Notebook 6x"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="tpl-amount" className="text-sm font-medium">
            Valor
          </label>
          <Input
            id="tpl-amount"
            inputMode="decimal"
            placeholder="0,00"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="tpl-day" className="text-sm font-medium">
            Dia do mês
          </label>
          <Input
            id="tpl-day"
            type="number"
            min={1}
            max={31}
            placeholder="10"
            value={day}
            onChange={(e) => setDay(e.target.value)}
          />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="tpl-category" className="text-sm font-medium">
          Pote ou categoria
        </label>
        <select
          id="tpl-category"
          className="min-w-0 max-w-full border-control-border bg-control enabled:hover:bg-control-hover disabled:opacity-50 h-9 rounded-md border px-3 text-sm"
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
        >
          <option value="">Selecionar…</option>
          <optgroup label="Essencial">
            <option value={`${UNCAT_PREFIX}essential`}>Sem categoria</option>
            {categories
              .filter((c) => c.bucket === 'essential')
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
          </optgroup>
          <optgroup label="Lazer">
            <option value={`${UNCAT_PREFIX}fun`}>Sem categoria</option>
            {categories
              .filter((c) => c.bucket === 'fun')
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
          </optgroup>
        </select>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="tpl-installments" className="text-sm font-medium">
            Parcelas (opcional)
          </label>
          <Input
            id="tpl-installments"
            type="number"
            min={2}
            placeholder="vazio = recorrente"
            value={installments}
            onChange={(e) => setInstallments(e.target.value)}
          />
        </div>
        {installments.trim() !== '' && (
          <div className="flex flex-col gap-1.5">
            <label htmlFor="tpl-first" className="text-sm font-medium">
              1ª parcela
            </label>
            <Input
              id="tpl-first"
              type="month"
              value={firstMonth}
              onChange={(e) => setFirstMonth(e.target.value)}
            />
          </div>
        )}
      </div>

      {error && (
        <p role="alert" className="text-negative text-sm">
          {error}
        </p>
      )}
      <Button onClick={submit} disabled={createTemplate.isPending}>
        {createTemplate.isPending ? 'Salvando…' : 'Criar'}
      </Button>
    </div>
  )
}
