import { useMemo, useState, type FormEvent } from 'react'
import { useMutation, useQuery } from 'convex/react'
import { AlertCircle, Loader2 } from 'lucide-react'
import { api } from '../../../convex/_generated/api'
import type { Id } from '../../../convex/_generated/dataModel'
import { AppDialog } from '../ui/Dialog'
import { AppSelect } from '../ui/Select'
import { parseAppError } from '../../lib/errors'
import { formatMinutesLabel } from '../../lib/format'

const INPUT_CLASS =
  'w-full rounded-xl border border-white/10 bg-[#1c1916] px-3 py-2 text-sm text-[#f5f0e8] placeholder:text-stone-500 focus:border-[#d4a853]/80 focus:outline-none focus:ring-2 focus:ring-[#d4a853]/25'

export function WalkInReservationModal({
  sessionToken,
  defaultDate,
  defaultSlotMinutes,
  validSlots,
  onClose,
}: {
  sessionToken: string
  defaultDate: string
  defaultSlotMinutes: number
  validSlots: number[]
  onClose: () => void
}) {
  const [reservationDate, setReservationDate] = useState(defaultDate)
  const [slotTimeMinutes, setSlotTimeMinutes] = useState(defaultSlotMinutes)
  const [guestCount, setGuestCount] = useState(2)
  const [tableId, setTableId] = useState<string>('')
  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [customerEmail, setCustomerEmail] = useState('')
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const availability = useQuery(api.tables.getAvailabilityForSlot, {
    reservationDate,
    slotTimeMinutes,
    guestCount,
  })

  const createWalkIn = useMutation(api.reservations.createWalkInReservation)

  const availableTables = useMemo(
    () =>
      (availability?.tables ?? []).filter(
        (t) => t.availabilityStatus === 'available',
      ),
    [availability],
  )

  const effectiveTableId = availableTables.some((t) => t._id === tableId)
    ? tableId
    : (availableTables[0]?._id ?? '')

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!effectiveTableId) {
      setError('No available table fits this party size and time slot.')
      return
    }
    setError(null)
    setSubmitting(true)
    try {
      await createWalkIn({
        sessionToken,
        tableId: effectiveTableId as Id<'tables'>,
        customerName,
        customerPhone,
        customerEmail: customerEmail.trim() || undefined,
        guestCount,
        reservationDate,
        slotTimeMinutes,
        notes: notes.trim() || undefined,
      })
      onClose()
    } catch (err) {
      setError(parseAppError(err).message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AppDialog
      open
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      title="Add Walk-In Reservation"
      description="Creates an immediately confirmed booking with live overlap checks."
    >
      <form onSubmit={handleSubmit} className="space-y-4 p-6">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label
              htmlFor="wi-date"
              className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-400"
            >
              Date
            </label>
            <input
              id="wi-date"
              type="date"
              required
              value={reservationDate}
              onChange={(e) => setReservationDate(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label
              htmlFor="wi-time"
              className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-400"
            >
              Time Slot
            </label>
            <AppSelect
              id="wi-time"
              ariaLabel="Walk-in time slot"
              value={String(slotTimeMinutes)}
              onValueChange={(val) => setSlotTimeMinutes(Number(val))}
              options={validSlots.map((slot) => ({
                value: String(slot),
                label: formatMinutesLabel(slot),
              }))}
              className="py-2"
            />
          </div>

          <div>
            <label
              htmlFor="wi-guests"
              className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-400"
            >
              Guests
            </label>
            <input
              id="wi-guests"
              type="number"
              min={1}
              max={20}
              required
              value={guestCount}
              onChange={(e) => setGuestCount(Number(e.target.value))}
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="wi-table"
            className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-400"
          >
            Available Table ({availableTables.length} open)
          </label>
          <AppSelect
            id="wi-table"
            ariaLabel="Available table"
            value={effectiveTableId || null}
            onValueChange={setTableId}
            disabled={availableTables.length === 0}
            placeholder="No tables available for this slot"
            options={availableTables.map((t) => ({
              value: t._id,
              label: `Table ${t.tableNumber} (${t.zone} · up to ${t.capacity} guests)`,
            }))}
            className="py-2"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="wi-name"
              className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-400"
            >
              Guest Name *
            </label>
            <input
              id="wi-name"
              type="text"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Walk-in Guest"
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label
              htmlFor="wi-phone"
              className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-400"
            >
              Contact Number *
            </label>
            <input
              id="wi-phone"
              type="tel"
              required
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="0917 123 4567"
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="wi-email"
            className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-400"
          >
            Email (Optional)
          </label>
          <input
            id="wi-email"
            type="email"
            value={customerEmail}
            onChange={(e) => setCustomerEmail(e.target.value)}
            placeholder="guest@example.com"
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label
            htmlFor="wi-notes"
            className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-400"
          >
            Notes (Optional)
          </label>
          <textarea
            id="wi-notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Seated at host stand, special requests..."
            className={`${INPUT_CLASS} resize-none`}
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-white/8 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-white/12 bg-white/4 px-4 py-2 text-sm font-medium text-stone-300 hover:bg-white/8"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting || availableTables.length === 0}
            className="inline-flex items-center gap-2 rounded-xl bg-[#d4a853] px-5 py-2 text-sm font-semibold text-[#141210] hover:bg-[#e7c57c] disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>Confirm Walk-In</span>
          </button>
        </div>
      </form>
    </AppDialog>
  )
}
