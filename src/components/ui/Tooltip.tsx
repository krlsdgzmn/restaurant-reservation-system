import type { ReactElement } from 'react'
import { Tooltip } from '@base-ui/react/tooltip'

export function AppTooltip({
  content,
  children,
}: {
  content: string
  children: ReactElement
}) {
  return (
    <Tooltip.Provider delay={200}>
      <Tooltip.Root>
        <Tooltip.Trigger render={children} />
        <Tooltip.Portal>
          <Tooltip.Positioner sideOffset={6} className="z-60">
            <Tooltip.Popup className="rounded-lg border border-white/12 bg-[#231f1b] px-2.5 py-1 text-xs font-medium text-[#f5f0e8] shadow-lg transition-all duration-100 data-starting-style:scale-95 data-starting-style:opacity-0 data-ending-style:scale-95 data-ending-style:opacity-0">
              {content}
            </Tooltip.Popup>
          </Tooltip.Positioner>
        </Tooltip.Portal>
      </Tooltip.Root>
    </Tooltip.Provider>
  )
}
