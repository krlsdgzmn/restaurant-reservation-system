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
      className={`group relative flex cursor-pointer items-start gap-3 select-none ${
        disabled ? 'cursor-not-allowed opacity-50' : ''
      } ${className}`}
    >
      <Checkbox.Root
        id={id}
        checked={checked}
        required={required}
        disabled={disabled}
        onCheckedChange={(next) => onCheckedChange(Boolean(next))}
        className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-[1.5px] border-stone-500/80 bg-[#12100e] text-[#141210] shadow-[inset_0_1px_2px_rgba(0,0,0,0.45)] transition-all duration-150 group-hover:border-[#d4a853]/80 group-hover:bg-[#d4a853]/10 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d4a853] data-checked:border-[#d4a853] data-checked:bg-[#d4a853] data-checked:shadow-[0_0_12px_rgba(212,168,83,0.3)]"
      >
        <Checkbox.Indicator className="flex items-center justify-center">
          <Check className="h-3.5 w-3.5 stroke-[3]" />
        </Checkbox.Indicator>
      </Checkbox.Root>
      <span className="leading-relaxed">{children}</span>
    </label>
  )
}
