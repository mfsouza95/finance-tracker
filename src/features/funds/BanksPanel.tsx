import { useState } from 'react'
import { Plus } from 'lucide-react'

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
import { parseBrlToCents } from '@/lib/money'
import { useUserId } from '@/features/auth/useSession'

import type { Fund } from './hooks'
import {
  useCreateFund,
  useUpdateFund,
} from './hooks'
import { CompleteFundDialog } from './CompleteFundDialog'
import { DeleteFundDialog } from './DeleteFundDialog'
import { DepositDialog } from './DepositDialog'

export function BankRow({
  fund,
  balance,
  hasSpends,
}: {
  fund: Fund
  balance: number
  hasSpends: boolean
}) {
  const update = useUpdateFund()

  return (
    <div className="flex flex-wrap items-center gap-2 py-2">
      <button
        type="button"
        role="switch"
        aria-checked={fund.active}
        aria-label={`${fund.active ? 'Desativar' : 'Ativar'} ${fund.name}`}
        onClick={() =>
          update.mutate({ fundId: fund.id, patch: { active: !fund.active } })
        }
        className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${
          fund.active ? 'bg-primary' : 'bg-input'
        }`}
      >
        <span
          className={`absolute top-0.5 size-4 rounded-full bg-primary-foreground shadow motion-safe:transition-[left] duration-150 ${
            fund.active ? 'left-4.5' : 'left-0.5'
          }`}
        />
      </button>
      <span className="flex-1 truncate text-sm font-medium">{fund.name}</span>
      <Money cents={balance} size="sm" />
      <DepositDialog fund={fund} />
      <CompleteFundDialog fund={fund} balance={balance} />
      <DeleteFundDialog fund={fund} balance={balance} hasSpends={hasSpends} />
    </div>
  )
}

export function CreateFundDialog({ kind }: { kind: 'bank' | 'piggy' }) {
  const userId = useUserId()
  const createFund = useCreateFund()
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [goal, setGoal] = useState('')
  const [error, setError] = useState<string | null>(null)

  const isBank = kind === 'bank'

  const submit = () => {
    const trimmed = name.trim()
    if (!trimmed) return
    let goalCents: number | undefined
    if (!isBank) {
      const c = parseBrlToCents(goal)
      if (c === null || c <= 0) {
        setError('Informe a meta (ex.: 3.000,00)')
        return
      }
      goalCents = c
    }
    setError(null)
    createFund.mutate(
      {
        userId,
        kind,
        name: trimmed,
        goalCents,
      },
      {
        onSuccess: () => {
          setName('')
          setGoal('')
          setOpen(false)
        },
        onError: (e) =>
          setError(
            (e as { code?: string }).code === '23505'
              ? 'Já existe um item com esse nome'
              : e.message,
          ),
      },
    )
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Plus className="size-4" />
          Novo
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {isBank ? 'Nova reserva' : 'Novo cofrinho'}
          </DialogTitle>
          <DialogDescription>
            {isBank
              ? 'Uma reserva guarda dinheiro fora dos potes. Ative para gastar dela.'
              : 'Defina uma meta e acompanhe o progresso.'}
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="fund-name" className="text-sm font-medium">
              Nome
            </label>
            <Input
              id="fund-name"
              placeholder={isBank ? 'Ex.: Viagem' : 'Ex.: Notebook'}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          {!isBank && (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="fund-goal" className="text-sm font-medium">
                Meta
              </label>
              <Input
                id="fund-goal"
                inputMode="decimal"
                placeholder="0,00"
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && submit()}
              />
            </div>
          )}
          {error && (
            <p role="alert" className="text-negative text-sm">
              {error}
            </p>
          )}
          <Button onClick={submit} disabled={createFund.isPending}>
            {createFund.isPending ? 'Salvando…' : 'Criar'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
