import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

export interface AppHeaderProps {
  title: string
  /** Rendered in the exact center of the header. */
  center?: ReactNode
  actions?: ReactNode
  className?: string
}

export function AppHeader({ title, center, actions, className }: AppHeaderProps) {
  return (
    <header
      className={cn(
        'bg-background/80 sticky top-0 z-40 grid min-h-14 grid-cols-1 items-center gap-y-1 border-b border-border px-3 py-1 backdrop-blur sm:grid-cols-[1fr_auto_1fr] sm:px-4 lg:px-6',
        className,
      )}
    >
      <h1 className="hidden justify-self-start text-base font-semibold tracking-tight sm:block">
        {title}
      </h1>
      {center ? <div className="justify-self-center">{center}</div> : null}
      {actions ? (
        <div className="flex flex-wrap items-center justify-center gap-1 sm:gap-2 max-xl:col-span-full xl:justify-end">
          {actions}
        </div>
      ) : null}
    </header>
  )
}
