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
        'bg-background/80 sticky top-0 z-40 grid min-h-14 grid-cols-1 items-center gap-y-1 border-b border-border px-3 py-1 backdrop-blur @min-[640px]/shell:grid-cols-[1fr_auto_1fr] @min-[640px]/shell:px-4 @min-[1024px]/shell:px-6 group-data-[collapsed=true]:pl-12',
        className,
      )}
    >
      <h1 className="hidden justify-self-start text-base font-semibold tracking-tight @min-[640px]/shell:block">
        {title}
      </h1>
      {center ? <div className="min-w-0 max-w-full justify-self-center">{center}</div> : null}
      {actions ? (
        <div className="flex flex-wrap items-center justify-center gap-1 @min-[640px]/shell:gap-2 @max-[1280px]/shell:col-span-full @min-[1280px]/shell:justify-end">
          {actions}
        </div>
      ) : null}
    </header>
  )
}
