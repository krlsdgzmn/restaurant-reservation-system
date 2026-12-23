import type { ReactNode } from 'react'
import { Dialog } from '@base-ui/react/dialog'
import { X } from 'lucide-react'

export function AppDialog({
  open,
  onOpenChange,
  title,
  description,
  titleExtra,
  maxWidthClass = 'max-w-lg',
  children,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: ReactNode
  description?: ReactNode
  titleExtra?: ReactNode
  maxWidthClass?: string
  children: ReactNode
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md transition-opacity duration-200 data-starting-style:opacity-0 data-ending-style:opacity-0" />
        <Dialog.Viewport className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <Dialog.Popup
            className={`max-h-[90vh] w-full ${maxWidthClass} overflow-y-auto rounded-2xl border border-white/12 bg-[#161412] text-[#f5f0e8] shadow-[0_24px_80px_rgba(0,0,0,0.75)] outline-none transition-all duration-200 data-starting-style:scale-95 data-starting-style:opacity-0 data-ending-style:scale-95 data-ending-style:opacity-0`}
          >
            <div className="flex items-start justify-between gap-4 border-b border-white/8 px-6 py-5">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <Dialog.Title className="text-lg font-semibold tracking-tight text-[#f5f0e8]">
                    {title}
                  </Dialog.Title>
                  {titleExtra}
                </div>
                {description && (
                  <Dialog.Description className="mt-1 text-xs text-stone-400">
                    {description}
                  </Dialog.Description>
                )}
              </div>
              <Dialog.Close
                aria-label="Close dialog"
                className="rounded-lg p-1.5 text-stone-400 transition-colors hover:bg-white/8 hover:text-[#f5f0e8] focus-visible:outline-2 focus-visible:outline-[#d4a853]"
              >
                <X className="h-5 w-5" />
              </Dialog.Close>
            </div>
            {children}
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
