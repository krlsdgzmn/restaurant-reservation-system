import type { ReactNode } from 'react'
import { Select } from '@base-ui/react/select'
import { Check, ChevronDown } from 'lucide-react'

export interface SelectOption<T extends string = string> {
  value: T
  label: string
}

export function AppSelect<T extends string>({
  id,
  ariaLabel,
  value,
  onValueChange,
  options,
  placeholder = 'Select an option',
  disabled = false,
  icon,
  className = '',
}: {
  id?: string
  ariaLabel?: string
  value: T | null
  onValueChange: (value: T) => void
  options: readonly SelectOption<T>[]
  placeholder?: string
  disabled?: boolean
  icon?: ReactNode
  className?: string
}) {
  const items = options.map((opt) => ({ value: opt.value, label: opt.label }))

  return (
    <Select.Root
      items={items}
      value={value}
      disabled={disabled || options.length === 0}
      onValueChange={(next) => {
        if (next !== null) {
          onValueChange(next as T)
        }
      }}
    >
      <Select.Trigger
        id={id}
        aria-label={ariaLabel}
        className={`flex w-full items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#1c1916] px-3.5 py-2.5 text-left text-sm font-medium text-[#f5f0e8] transition-colors hover:border-white/20 focus-visible:border-[#d4a853]/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4a853]/25 data-disabled:cursor-not-allowed data-disabled:opacity-45 ${className}`}
      >
        <span className="flex items-center gap-2 truncate">
          {icon && <span className="shrink-0 text-[#d4a853]">{icon}</span>}
          <Select.Value placeholder={placeholder} className="truncate" />
        </span>
        <Select.Icon className="shrink-0 text-stone-400">
          <ChevronDown className="h-4 w-4" />
        </Select.Icon>
      </Select.Trigger>

      <Select.Portal>
        <Select.Positioner
          sideOffset={6}
          collisionPadding={12}
          alignItemWithTrigger={false}
          className="z-60 outline-none"
        >
          <Select.Popup className="max-h-72 min-w-[var(--anchor-width)] overflow-y-auto rounded-xl border border-white/12 bg-[#1c1916] p-1.5 shadow-[0_16px_48px_rgba(0,0,0,0.7)] outline-none transition-all duration-100 data-starting-style:scale-95 data-starting-style:opacity-0 data-ending-style:scale-95 data-ending-style:opacity-0">
            <Select.List>
              {options.map((option) => (
                <Select.Item
                  key={option.value}
                  value={option.value}
                  className="flex cursor-pointer select-none items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm text-stone-200 outline-none data-highlighted:bg-white/8 data-highlighted:text-[#f5f0e8] data-selected:font-semibold data-selected:text-[#e7c57c]"
                >
                  <Select.ItemText>{option.label}</Select.ItemText>
                  <Select.ItemIndicator className="text-[#d4a853]">
                    <Check className="h-4 w-4" />
                  </Select.ItemIndicator>
                </Select.Item>
              ))}
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  )
}
