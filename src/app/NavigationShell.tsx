import { useEffect, useRef, useState, type ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import { ChartNoAxesColumn, History, LayoutDashboard, PanelLeft, PiggyBank, Wallet } from 'lucide-react'
import { Tooltip } from 'radix-ui'

import { Button } from '@/components/ui/button'

const groups = [
  {
    label: 'Geral',
    routes: [
      ['/', 'Mês', LayoutDashboard],
      ['/metricas', 'Métricas', ChartNoAxesColumn],
      ['/historico', 'Histórico', History],
    ],
  },
  {
    label: 'Planejamento',
    routes: [
      ['/reservas', 'Reservas', Wallet],
      ['/cofrinhos', 'Cofrinhos', PiggyBank],
    ],
  },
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
      <div className={`fixed top-1.5 z-50 flex items-center gap-2 ${mobile && !open ? 'left-7' : 'left-1.5'}`}>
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
        {(open || mobile) && <h1 className="text-base font-semibold tracking-tight">finance-tracker</h1>}
      </div>
      <aside className={`relative shrink-0 overflow-hidden border-r border-sidebar-border bg-sidebar text-sidebar-foreground motion-safe:transition-[width] motion-safe:duration-200 ${open ? 'w-56' : 'w-6 md:w-14'}`}>
        {mobile && !open && (
          <button
            className="absolute inset-0 cursor-pointer bg-sidebar-border hover:bg-sidebar-primary focus-visible:outline-offset-[-2px]"
            aria-label="Abrir menu lateral"
            aria-controls="navigation"
            aria-expanded={false}
            onClick={() => changeOpen(true)}
          />
        )}
        <nav
          id="navigation"
          aria-label="Principal"
          hidden={mobile && !open}
          className="mt-14 h-[calc(100%_-_3.5rem)] overflow-y-auto px-2 py-2"
        >
          <Tooltip.Provider delayDuration={250}>
            {groups.map(({ label, routes }) => (
              <div key={label} role="group" aria-label={label} className="mb-4 space-y-1">
                {open && <p className="px-3 py-1 text-xs font-medium text-muted-foreground">{label}</p>}
                {routes.map(([to, name, Icon]) => (
                  <Tooltip.Root key={to}>
                    <Tooltip.Trigger asChild>
                      <NavLink
                        to={to}
                        end
                        aria-label={name}
                        onClick={() => { if (mobile) changeOpen(false) }}
                        className={`flex h-10 items-center gap-3 rounded-md text-sm font-medium transition-colors
                          hover:bg-muted aria-[current=page]:bg-sidebar-accent aria-[current=page]:text-sidebar-accent-foreground aria-[current=page]:[&>svg]:text-brand
                          ${open ? 'px-3' : 'justify-center'}`}
                      >
                        <Icon aria-hidden="true" className="size-5 shrink-0" />
                        {open && <span>{name}</span>}
                      </NavLink>
                    </Tooltip.Trigger>
                    {!open && (
                      <Tooltip.Portal>
                        <Tooltip.Content
                          side="right"
                          sideOffset={8}
                          className="z-50 rounded-md border bg-popover px-3 py-1.5 text-sm text-popover-foreground"
                        >
                          {name}
                        </Tooltip.Content>
                      </Tooltip.Portal>
                    )}
                  </Tooltip.Root>
                ))}
              </div>
            ))}
          </Tooltip.Provider>
        </nav>
      </aside>
      <div
        data-mobile-menu={mobile && !open}
        inert={mobile && open}
        className="@container/shell group relative flex min-w-0 flex-1 flex-col max-md:flex-[0_0_calc(100%_-_1.5rem)]"
      >
        {children}
      </div>
    </div>
  )
}
