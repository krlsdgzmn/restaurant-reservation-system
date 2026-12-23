import type { ReservationStatus } from '../../../convex/lib/validation'

const STATUS_STYLES: Record<
  ReservationStatus,
  { label: string; className: string; dotClass: string }
> = {
  pending: {
    label: 'Pending',
    className: 'bg-amber-500/12 text-amber-300 ring-amber-400/25',
    dotClass: 'bg-amber-400',
  },
  confirmed: {
    label: 'Confirmed',
    className: 'bg-emerald-500/12 text-emerald-300 ring-emerald-400/25',
    dotClass: 'bg-emerald-400',
  },
  rejected: {
    label: 'Rejected',
    className: 'bg-rose-500/12 text-rose-300 ring-rose-400/25',
    dotClass: 'bg-rose-400',
  },
  cancelled: {
    label: 'Cancelled',
    className: 'bg-white/6 text-stone-400 ring-white/10',
    dotClass: 'bg-stone-500',
  },
  completed: {
    label: 'Completed',
    className: 'bg-sky-500/12 text-sky-300 ring-sky-400/25',
    dotClass: 'bg-sky-400',
  },
  'no-show': {
    label: 'No-Show',
    className: 'bg-orange-500/12 text-orange-300 ring-orange-400/25',
    dotClass: 'bg-orange-400',
  },
}

export function StatusBadge({ status }: { status: ReservationStatus }) {
  const cfg = STATUS_STYLES[status]
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ring-1 ring-inset ${cfg.className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dotClass}`} />
      {cfg.label}
    </span>
  )
}
