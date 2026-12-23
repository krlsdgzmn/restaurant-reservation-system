import { useState } from 'react'
import { useMutation } from 'convex/react'
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Loader2,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  User,
  Users,
} from 'lucide-react'
import { api } from '../../../convex/_generated/api'
import type { Id } from '../../../convex/_generated/dataModel'
import type { ReservationStatus } from '../../../convex/lib/validation'
import { AppDialog } from '../ui/Dialog'
import { StatusBadge } from '../ui/StatusBadge'
import { parseAppError } from '../../lib/errors'
import {
  formatDateHeading,
  formatUtcDateTime,
  formatUtcTimeRange,
} from '../../lib/format'

export interface EnrichedAdminReservation {
  _id: Id<'reservations'>
  bookingReference: string
  customerName: string
  customerEmail?: string
  customerPhone: string
  tableId: Id<'tables'>
  tableNumber: string
  tableZone: string
  tableCapacity: number
  guestCount: number
  reservationDate: string
  startTime: number
  endTime: number
  status: ReservationStatus
  source: 'online' | 'walk-in'
  notes?: string
  privacyConsentAt?: number
  createdAt: number
  updatedAt: number
  allowedNextStatuses: readonly ReservationStatus[]
}

const ACTION_META: Record<
  ReservationStatus,
  { label: string; buttonClass: string }
> = {
  confirmed: {
    label: 'Approve & Confirm',
    buttonClass: 'bg-emerald-600 text-white hover:bg-emerald-500',
  },
  rejected: {
    label: 'Reject',
    buttonClass: 'bg-rose-600 text-white hover:bg-rose-500',
  },
  cancelled: {
    label: 'Cancel Reservation',
    buttonClass:
      'border border-white/15 bg-white/5 text-stone-200 hover:bg-white/10',
  },
  completed: {
    label: 'Mark Completed',
    buttonClass: 'bg-sky-600 text-white hover:bg-sky-500',
  },
  'no-show': {
    label: 'Mark No-Show',
    buttonClass: 'bg-orange-600 text-white hover:bg-orange-500',
  },
  pending: {
    label: 'Pending',
    buttonClass: 'bg-amber-600 text-white',
  },
}

export function ReservationDetailModal({
  sessionToken,
  reservation,
  timezone,
  onClose,
}: {
  sessionToken: string
  reservation: EnrichedAdminReservation
  timezone: string
  onClose: () => void
}) {
  const updateStatus = useMutation(
    api.reservations.adminUpdateReservationStatus,
  )
  const [notes, setNotes] = useState(reservation.notes ?? '')
  const [busyStatus, setBusyStatus] = useState<ReservationStatus | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function handleTransition(nextStatus: ReservationStatus) {
    setError(null)
    setBusyStatus(nextStatus)
    try {
      await updateStatus({
        sessionToken,
        reservationId: reservation._id,
        nextStatus,
        staffNotes: notes,
      })
      onClose()
    } catch (err) {
      setError(parseAppError(err).message)
    } finally {
      setBusyStatus(null)
    }
  }

  return (
    <AppDialog
      open
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      title={
        <span className="font-mono text-lg font-bold text-[#e7c57c]">
          {reservation.bookingReference}
        </span>
      }
      titleExtra={<StatusBadge status={reservation.status} />}
      description={
        <span className="capitalize">
          {reservation.source} booking · Created{' '}
          {formatUtcDateTime(reservation.createdAt, timezone)}
        </span>
      }
    >
      <div className="space-y-5 p-6">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        {/* Guest Information */}
        <div className="space-y-2.5 rounded-xl border border-white/10 bg-black/25 p-4 text-sm">
          <div className="flex items-center gap-2 font-semibold text-[#f5f0e8]">
            <User className="h-4 w-4 text-[#d4a853]" />
            <span>{reservation.customerName}</span>
          </div>
          <div className="flex items-center gap-2 text-stone-300">
            <Phone className="h-4 w-4 text-stone-500" />
            <span>{reservation.customerPhone}</span>
          </div>
          {reservation.customerEmail && (
            <div className="flex items-center gap-2 text-stone-300">
              <Mail className="h-4 w-4 text-stone-500" />
              <span>{reservation.customerEmail}</span>
            </div>
          )}
          {reservation.privacyConsentAt && (
            <div className="flex items-center gap-1.5 pt-1 text-xs text-emerald-400">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>
                RA 10173 privacy consent recorded{' '}
                {formatUtcDateTime(reservation.privacyConsentAt, timezone)}
              </span>
            </div>
          )}
        </div>

        {/* Slot & Table Details */}
        <dl className="grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-xl border border-white/8 bg-black/20 p-3">
            <dt className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-stone-400">
              <MapPin className="h-3.5 w-3.5 text-[#d4a853]" />
              Table
            </dt>
            <dd className="mt-1 font-semibold text-[#f5f0e8]">
              Table {reservation.tableNumber} ({reservation.tableZone})
            </dd>
          </div>

          <div className="rounded-xl border border-white/8 bg-black/20 p-3">
            <dt className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-stone-400">
              <Users className="h-3.5 w-3.5 text-[#d4a853]" />
              Party Size
            </dt>
            <dd className="mt-1 font-semibold text-[#f5f0e8]">
              {reservation.guestCount} / {reservation.tableCapacity} seats
            </dd>
          </div>

          <div className="rounded-xl border border-white/8 bg-black/20 p-3">
            <dt className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-stone-400">
              <Calendar className="h-3.5 w-3.5 text-[#d4a853]" />
              Date
            </dt>
            <dd className="mt-1 font-semibold text-[#f5f0e8]">
              {formatDateHeading(reservation.reservationDate)}
            </dd>
          </div>

          <div className="rounded-xl border border-white/8 bg-black/20 p-3">
            <dt className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-stone-400">
              <Clock className="h-3.5 w-3.5 text-[#d4a853]" />
              Time Slot
            </dt>
            <dd className="mt-1 font-semibold text-[#f5f0e8]">
              {formatUtcTimeRange(
                reservation.startTime,
                reservation.endTime,
                timezone,
              )}
            </dd>
          </div>
        </dl>

        {/* Notes */}
        <div>
          <label
            htmlFor="staff-notes"
            className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-400"
          >
            Guest / Staff Notes
          </label>
          <textarea
            id="staff-notes"
            rows={2}
            maxLength={400}
            disabled={reservation.allowedNextStatuses.length === 0}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="No special requests recorded."
            className="w-full resize-none rounded-xl border border-white/10 bg-[#1c1916] px-3 py-2 text-sm text-[#f5f0e8] placeholder:text-stone-500 disabled:opacity-50"
          />
        </div>

        {/* Lifecycle Action Buttons */}
        {reservation.allowedNextStatuses.length > 0 ? (
          <div className="border-t border-white/8 pt-4">
            <div className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-400">
              Update Reservation Status
            </div>
            <div className="flex flex-wrap gap-2">
              {reservation.allowedNextStatuses.map((next) => {
                const meta = ACTION_META[next]
                const isBusy = busyStatus === next
                return (
                  <button
                    key={next}
                    type="button"
                    disabled={busyStatus !== null}
                    onClick={() => handleTransition(next)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-colors disabled:opacity-60 ${meta.buttonClass}`}
                  >
                    {isBusy ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : next === 'confirmed' ? (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    ) : null}
                    <span>{meta.label}</span>
                  </button>
                )
              })}
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-white/8 bg-black/25 px-4 py-3 text-xs text-stone-400">
            This reservation is in a terminal status (
            <strong className="capitalize text-stone-200">
              {reservation.status}
            </strong>
            ) and no longer blocks table availability.
          </div>
        )}
      </div>
    </AppDialog>
  )
}
