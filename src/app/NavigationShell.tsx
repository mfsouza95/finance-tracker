import { useEffect, useRef, useState, type ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import { PanelLeft } from 'lucide-react'

import { Button } from '@/components/ui/button'

const routes = [
  ['/', 'Mês'],
  ['/metricas', 'Métricas'],
  ['/reservas', 'Reservas'],
  ['/cofrinhos', 'Cofrinhos'],
  ['/historico', 'Histórico'],
] as const

const storageKey = 'finance-tracker:sidebar-open'
const desktop = window.matchMedia('(min-width: 48rem)')

function initialOpen() {
  if (!desktop.matches) return false
  try {
    const saved = localStorage.getItem(storageKey)
    if (saved !== null) return saved === 'true'
  } catch {
    // Storage may be disabled.
  }
  return window.matchMedia('(min-width: 64rem)').matches
}

export function NavigationShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(initialOpen)
  const [mobile, setMobile] = useState(!desktop.matches)
  const toggle = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    function resize() {
      setMobile(!desktop.matches)
      setOpen(initialOpen())
    }
    desktop.addEventListener('change', resize)
    return () => desktop.removeEventListener('change', resize)
  }, [])

  function changeOpen(next: boolean) {
    setOpen(next)
    toggle.current?.focus()
    if (!mobile) {
      try {
        localStorage.setItem(storageKey, String(next))
      } catch {
        // Keep the in-memory preference.
      }
    }
  }

  return (
    <div className="flex h-dvh overflow-clip" onKeyDown={(event) => {
      if (mobile && open && event.key === 'Escape') changeOpen(false)
    }}>
      <div className="fixed top-2 left-7 z-50 flex items-center gap-2">
        <Button
          ref={toggle}
          variant="ghost"
          size="icon"
          aria-label={open ? 'Recolher navegação' : 'Expandir navegação'}
          aria-expanded={open}
          aria-controls="navigation"
          onClick={() => changeOpen(!open)}
        >
          <PanelLeft />
        </Button>
        <h1 className="text-base font-semibold tracking-tight">finance-tracker</h1>
      </div>
      <aside className={`relative shrink-0 overflow-hidden border-r border-sidebar-border bg-sidebar text-sidebar-foreground motion-safe:transition-[width] motion-safe:duration-200 ${open ? 'w-56' : 'w-6'}`}>
        {!open && (
          <button
            className="absolute inset-0 cursor-pointer bg-sidebar-border hover:bg-sidebar-primary focus-visible:outline-offset-[-2px]"
            aria-label="Abrir menu lateral"
            aria-controls="navigation"
            aria-expanded={false}
            onClick={() => changeOpen(true)}
          />
        )}
        <nav id="navigation" aria-label="Principal" hidden={!open} className="mt-14 h-[calc(100%_-_3.5rem)] w-56 overflow-y-auto px-3 pt-2">
          {routes.map(([to, label]) => (
            <NavLink
              key={to}
              to={to}
              end
              onClick={() => { if (mobile) changeOpen(false) }}
              className="mb-1 block rounded-md px-3 py-3 text-sm font-medium hover:bg-muted aria-[current=page]:bg-sidebar-accent aria-[current=page]:text-sidebar-accent-foreground"
            >
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <div
        data-collapsed={!open}
        inert={mobile && open}
        className="@container/shell group relative flex min-w-0 flex-1 flex-col max-md:flex-[0_0_calc(100%_-_1.5rem)]"
      >
        {children}
      </div>
    </div>
  )
}
