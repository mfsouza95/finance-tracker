import { cn } from '@/lib/utils'
import { formatCents } from '@/lib/money'

export interface MoneyProps {
  cents: number
  /** Balance uses neutral text for available funds and negative for deficits. */
  tone?: 'positive' | 'negative' | 'neutral' | 'balance' | 'auto'
  /** 'sign' adds an explicit + on positive amounts (negatives already show -). */
  sign?: 'sign' | 'none'
  size?: 'sm' | 'base' | 'lg' | 'xl'
  className?: string
}

const sizes = {
  sm: 'text-sm',
  base: 'text-base',
  lg: 'text-lg font-medium',
  xl: 'text-2xl font-semibold tracking-tight',
} as const

export function Money({
  cents,
  tone = 'auto',
  sign = 'none',
  size = 'base',
  className,
}: MoneyProps) {
  const resolved = tone === 'auto' || tone === 'balance'
    ? cents < 0 ? 'negative' : tone === 'balance' ? 'neutral' : 'positive'
    : tone
  const colors = {
    positive: 'text-positive',
    negative: 'text-negative',
    neutral: 'text-foreground',
  }
  const prefix = sign === 'sign' && cents > 0 ? '+' : ''
  return (
    <span
      className={cn(
        'tabular-nums',
        sizes[size],
        colors[resolved],
        className,
      )}
    >
      {prefix}
      {formatCents(cents)}
    </span>
  )
}
