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
        <Dialog.Viewport className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4">
          <Dialog.Popup
            className={`max-h-[92dvh] w-full ${maxWidthClass} overflow-y-auto rounded-t-2xl border border-white/12 bg-[#161412] text-[#f5f0e8] shadow-[0_24px_80px_rgba(0,0,0,0.75)] outline-none transition-all duration-200 data-starting-style:translate-y-4 data-starting-style:opacity-0 data-ending-style:translate-y-4 data-ending-style:opacity-0 sm:rounded-2xl sm:data-starting-style:translate-y-0 sm:data-starting-style:scale-95 sm:data-ending-style:translate-y-0 sm:data-ending-style:scale-95`}
          >
            <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-white/8 bg-[#161412]/95 px-4 py-4 backdrop-blur-md sm:px-6 sm:py-5">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Dialog.Title className="text-base font-semibold tracking-tight text-[#f5f0e8] sm:text-lg">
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
                className="shrink-0 rounded-lg p-1.5 text-stone-400 transition-colors hover:bg-white/8 hover:text-[#f5f0e8] focus-visible:outline-2 focus-visible:outline-[#d4a853]"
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
