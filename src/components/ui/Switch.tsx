import type { ReactNode } from 'react'
import { Switch } from '@base-ui/react/switch'

export function AppSwitch({
  id,
  checked,
  onCheckedChange,
  disabled = false,
  label,
}: {
  id?: string
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  disabled?: boolean
  label: ReactNode
}) {
  return (
    <label
      htmlFor={id}
      className={`inline-flex cursor-pointer items-center gap-2.5 select-none text-sm text-stone-300 ${
        disabled ? 'cursor-not-allowed opacity-50' : ''
      }`}
    >
      <Switch.Root
        id={id}
        checked={checked}
        disabled={disabled}
        onCheckedChange={(next) => onCheckedChange(Boolean(next))}
        className="relative inline-flex h-6 w-10 shrink-0 items-center rounded-full bg-white/12 p-0.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d4a853] data-checked:bg-[#d4a853]"
      >
        <Switch.Thumb className="block h-5 w-5 rounded-full bg-[#f5f0e8] shadow-xs transition-transform duration-150 data-checked:translate-x-4 data-checked:bg-[#141210]" />
      </Switch.Root>
      <span>{label}</span>
    </label>
  )
}
