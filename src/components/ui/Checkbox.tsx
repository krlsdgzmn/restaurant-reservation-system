import type { ReactNode } from 'react'
import { Checkbox } from '@base-ui/react/checkbox'
import { Check } from 'lucide-react'

export function AppCheckbox({
  id,
  checked,
  onCheckedChange,
  required = false,
  disabled = false,
  children,
  className = '',
}: {
  id?: string
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  required?: boolean
  disabled?: boolean
  children: ReactNode
  className?: string
}) {
  return (
    <label
      htmlFor={id}
      className={`flex cursor-pointer items-start gap-2.5 select-none ${
        disabled ? 'cursor-not-allowed opacity-50' : ''
      } ${className}`}
    >
      <Checkbox.Root
        id={id}
        checked={checked}
        required={required}
        disabled={disabled}
        onCheckedChange={(next) => onCheckedChange(Boolean(next))}
        className="mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-md border border-white/20 bg-[#1c1916] text-[#141210] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d4a853] data-checked:border-[#d4a853] data-checked:bg-[#d4a853]"
      >
        <Checkbox.Indicator className="flex items-center justify-center data-unchecked:hidden">
          <Check className="h-3 w-3 stroke-[3]" />
        </Checkbox.Indicator>
      </Checkbox.Root>
      <span className="leading-snug">{children}</span>
    </label>
  )
}
