import type { ReactNode } from 'react'
import { Tabs } from '@base-ui/react/tabs'

export interface TabOption<T extends string = string> {
  value: T
  label: ReactNode
  badge?: number
}

export function AppTabs<T extends string>({
  value,
  onValueChange,
  options,
  ariaLabel,
  variant = 'segmented',
  fullWidth = false,
}: {
  value: T
  onValueChange: (value: T) => void
  options: readonly TabOption<T>[]
  ariaLabel: string
  variant?: 'segmented' | 'pills'
  fullWidth?: boolean
}) {
  if (variant === 'pills') {
    return (
      <Tabs.Root
        value={value}
        onValueChange={(next) => {
          if (typeof next === 'string') {
            onValueChange(next as T)
          }
        }}
      >
        <Tabs.List
          aria-label={ariaLabel}
          className="-mx-1 flex items-center gap-1.5 overflow-x-auto px-1 pb-0.5 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0"
        >
          {options.map((opt) => (
            <Tabs.Tab
              key={opt.value}
              value={opt.value}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/8 bg-white/4 px-3 py-1.5 text-xs font-medium text-stone-300 transition-colors hover:border-white/15 hover:bg-white/8 hover:text-[#f5f0e8] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#d4a853] data-active:border-[#d4a853]/50 data-active:bg-[#d4a853]/15 data-active:text-[#e7c57c]"
            >
              <span>{opt.label}</span>
              {opt.badge !== undefined && (
                <span className="rounded-full bg-white/8 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-stone-300 in-data-active:bg-[#d4a853]/25 in-data-active:text-[#f5f0e8]">
                  {opt.badge}
                </span>
              )}
            </Tabs.Tab>
          ))}
        </Tabs.List>
      </Tabs.Root>
    )
  }

  return (
    <Tabs.Root
      value={value}
      onValueChange={(next) => {
        if (typeof next === 'string') {
          onValueChange(next as T)
        }
      }}
      className={fullWidth ? 'w-full sm:w-auto' : undefined}
    >
      <Tabs.List
        aria-label={ariaLabel}
        className={`relative rounded-xl border border-white/10 bg-[#161412] p-1 ${
          fullWidth ? 'grid w-full grid-cols-2 sm:inline-flex sm:w-auto' : 'inline-flex'
        }`}
      >
        {options.map((opt) => (
          <Tabs.Tab
            key={opt.value}
            value={opt.value}
            className="relative z-10 inline-flex items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold text-stone-400 transition-colors hover:text-[#f5f0e8] focus-visible:outline-2 focus-visible:outline-[#d4a853] data-active:text-[#141210]"
          >
            {opt.label}
          </Tabs.Tab>
        ))}
        <Tabs.Indicator className="absolute top-1 bottom-1 left-0 z-0 rounded-lg bg-[#d4a853] shadow-sm transition-all duration-200 ease-out [transform:translateX(var(--active-tab-left))] [width:var(--active-tab-width)]" />
      </Tabs.List>
    </Tabs.Root>
  )
}
