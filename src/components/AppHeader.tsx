import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

export interface AppHeaderProps {
  title?: string
  center?: ReactNode
  actions?: ReactNode
  status?: ReactNode
  className?: string
}

export function AppHeader({ title, center, actions, status, className }: AppHeaderProps) {
  return (
    <header
      className={cn(
        'shrink-0 border-b border-border bg-background px-3 @min-[640px]/shell:px-4 @min-[1024px]/shell:px-6 group-data-[mobile-menu=true]:pt-12',
        className,
      )}
    >
      <div className="grid min-h-14 items-center gap-2 py-2 @min-[720px]/shell:grid-cols-[1fr_auto_1fr]">
        {title && <h2 className="hidden text-base font-semibold tracking-tight @min-[720px]/shell:block">{title}</h2>}
        <div className="min-w-0 max-w-full justify-self-center @min-[720px]/shell:col-start-2">{center}</div>
        <div className="flex flex-wrap items-center justify-center gap-2 @min-[720px]/shell:justify-end">
          {actions}
        </div>
      </div>
      {status}
    </header>
  )
}
