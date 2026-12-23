import { AlertDialog } from '@base-ui/react/alert-dialog'
import { Loader2 } from 'lucide-react'

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  busy = false,
  onConfirm,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: string
  confirmLabel?: string
  cancelLabel?: string
  destructive?: boolean
  busy?: boolean
  onConfirm: () => void | Promise<void>
}) {
  return (
    <AlertDialog.Root open={open} onOpenChange={onOpenChange}>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md transition-opacity duration-200 data-starting-style:opacity-0 data-ending-style:opacity-0" />
        <AlertDialog.Viewport className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <AlertDialog.Popup className="w-full max-w-md rounded-2xl border border-white/12 bg-[#161412] p-6 text-[#f5f0e8] shadow-[0_24px_80px_rgba(0,0,0,0.75)] outline-none transition-all duration-200 data-starting-style:scale-95 data-starting-style:opacity-0 data-ending-style:scale-95 data-ending-style:opacity-0">
            <AlertDialog.Title className="text-lg font-semibold tracking-tight text-[#f5f0e8]">
              {title}
            </AlertDialog.Title>
            <AlertDialog.Description className="mt-2 text-sm leading-relaxed text-stone-400">
              {description}
            </AlertDialog.Description>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <AlertDialog.Close
                disabled={busy}
                className="rounded-xl border border-white/12 bg-white/5 px-4 py-2 text-sm font-medium text-stone-200 transition-colors hover:bg-white/10 disabled:opacity-60"
              >
                {cancelLabel}
              </AlertDialog.Close>
              <button
                type="button"
                disabled={busy}
                onClick={() => void onConfirm()}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors disabled:opacity-60 ${
                  destructive
                    ? 'bg-rose-600 text-white hover:bg-rose-500'
                    : 'bg-[#d4a853] text-[#141210] hover:bg-[#e5be73]'
                }`}
              >
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{confirmLabel}</span>
              </button>
            </div>
          </AlertDialog.Popup>
        </AlertDialog.Viewport>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  )
}
