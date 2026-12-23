import { useEffect, type ReactNode } from 'react'
import { Link, useNavigate, useRouterState } from '@tanstack/react-router'
import {
  CalendarClock,
  ExternalLink,
  LayoutGrid,
  Loader2,
  LogOut,
  ShieldCheck,
  UtensilsCrossed,
} from 'lucide-react'
import { useAdminSession } from '../../lib/adminSession'

export function AdminShell({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string
  subtitle?: string
  actions?: ReactNode
  children: ReactNode
}) {
  const { user, isLoading, signOut } = useAdminSession()
  const navigate = useNavigate()
  const pathname = useRouterState({ select: (s) => s.location.pathname })

  useEffect(() => {
    if (!isLoading && !user) {
      void navigate({ to: '/admin/login' })
    }
  }, [isLoading, user, navigate])

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0d0c0b]">
        <div className="flex items-center gap-3 text-sm text-stone-400">
          <Loader2 className="h-5 w-5 animate-spin text-[#d4a853]" />
          <span>Verifying staff session...</span>
        </div>
      </div>
    )
  }

  if (!user) {
    return null
  }

  const navItems = [
    {
      to: '/admin' as const,
      label: 'Reservations',
      icon: CalendarClock,
      active: pathname === '/admin' || pathname === '/admin/',
    },
    {
      to: '/admin/tables' as const,
      label: 'Tables & 3D Floor Plan',
      icon: LayoutGrid,
      active: pathname.startsWith('/admin/tables'),
    },
  ]

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-white/8 bg-[#0d0c0b]/85 backdrop-blur-xl">
        <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-6">
              <Link
                to="/admin"
                className="flex items-center gap-2.5 text-[#f5f0e8]"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#d4a853]/40 bg-[#d4a853]/12 text-[#e7c57c] sm:h-9 sm:w-9">
                  <UtensilsCrossed className="h-4 w-4" />
                </span>
                <div>
                  <div className="text-sm font-semibold leading-tight tracking-tight">
                    Admin Portal
                  </div>
                  <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-400">
                    Reservation Management
                  </div>
                </div>
              </Link>

              <nav
                aria-label="Admin navigation"
                className="hidden items-center gap-1 md:flex"
              >
                {navItems.map((item) => {
                  const Icon = item.icon
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                        item.active
                          ? 'bg-[#d4a853] text-[#141210]'
                          : 'text-stone-400 hover:bg-white/6 hover:text-[#f5f0e8]'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{item.label}</span>
                    </Link>
                  )
                })}
              </nav>
            </div>

            <div className="flex items-center gap-2">
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/4 px-2.5 py-1.5 text-xs font-medium text-stone-300 transition-colors hover:border-white/20 hover:text-[#f5f0e8] sm:px-3"
              >
                <span className="hidden sm:inline">Guest View</span>
                <span className="sm:hidden">Guest</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>

              <div className="hidden items-center gap-2 rounded-xl border border-white/8 bg-white/4 px-3 py-1.5 lg:flex">
                <ShieldCheck className="h-3.5 w-3.5 text-[#d4a853]" />
                <div className="text-xs leading-tight">
                  <span className="font-semibold text-[#f5f0e8]">
                    {user.name}
                  </span>
                  <span className="ml-1.5 rounded bg-[#d4a853]/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#e7c57c]">
                    {user.role}
                  </span>
                </div>
              </div>

              <button
                type="button"
                aria-label="Sign out"
                onClick={async () => {
                  await signOut()
                  await navigate({ to: '/admin/login' })
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/4 px-2.5 py-1.5 text-xs font-medium text-stone-300 transition-colors hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-300 sm:px-3"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            </div>
          </div>

          {/* Mobile Primary Nav Strip */}
          <nav
            aria-label="Mobile admin navigation"
            className="mt-2.5 grid grid-cols-2 gap-1.5 border-t border-white/8 pt-2.5 md:hidden"
          >
            {navItems.map((item) => {
              const Icon = item.icon
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                    item.active
                      ? 'bg-[#d4a853] text-[#141210]'
                      : 'bg-white/4 text-stone-300 hover:bg-white/8'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </Link>
              )
            })}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <div className="mb-6 flex flex-col justify-between gap-3 sm:mb-7 sm:flex-row sm:items-end sm:gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-[#f5f0e8] sm:text-3xl">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-1 text-xs text-stone-400 sm:text-sm">
                {subtitle}
              </p>
            )}
          </div>
          {actions && (
            <div className="flex flex-wrap items-center gap-2.5">{actions}</div>
          )}
        </div>

        {children}
      </main>
    </div>
  )
}
