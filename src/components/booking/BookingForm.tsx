import { useState, type FormEvent } from 'react'
import { useMutation } from 'convex/react'
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { api } from '../../../convex/_generated/api'
import { AppCheckbox } from '../ui/Checkbox'
import { AppDialog } from '../ui/Dialog'
import { parseAppError } from '../../lib/errors'
import { formatDateHeading, formatMinutesLabel } from '../../lib/format'
import type {
  BookingConfirmation,
  PublicTableWithAvailability,
} from './types'

const INPUT_CLASS =
  'w-full rounded-xl border border-white/10 bg-[#1c1916] px-3.5 py-2.5 text-sm text-[#f5f0e8] placeholder:text-stone-500 transition-colors hover:border-white/20 focus:border-[#d4a853]/80 focus:outline-none focus:ring-2 focus:ring-[#d4a853]/25'

export function BookingForm({
  selectedTable,
  reservationDate,
  slotTimeMinutes,
  durationMinutes,
  guestCount,
  requireEmail,
  timezone,
  onConfirmed,
  onTableConflict,
}: {
  selectedTable: PublicTableWithAvailability | null
  reservationDate: string
  slotTimeMinutes: number
  durationMinutes: number
  guestCount: number
  requireEmail: boolean
  timezone: string
  onConfirmed: (confirmation: BookingConfirmation) => void
  onTableConflict: () => void
}) {
  const createReservation = useMutation(
    api.reservations.createCustomerReservation,
  )

  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [customerEmail, setCustomerEmail] = useState('')
  const [notes, setNotes] = useState('')
  const [privacyConsent, setPrivacyConsent] = useState(false)
  const [consentError, setConsentError] = useState(false)
  const [showPrivacyModal, setShowPrivacyModal] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const canSubmit =
    Boolean(selectedTable) &&
    selectedTable?.availabilityStatus === 'available' &&
    !submitting

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!selectedTable) return
    if (!privacyConsent) {
      setConsentError(true)
      return
    }
    setConsentError(false)
    setError(null)
    setSubmitting(true)

    try {
      const confirmation = await createReservation({
        tableId: selectedTable._id,
        customerName,
        customerPhone,
        customerEmail: customerEmail.trim() || undefined,
        guestCount,
        reservationDate,
        slotTimeMinutes,
        notes: notes.trim() || undefined,
        privacyConsentAccepted: privacyConsent,
      })
      onConfirmed(confirmation)
    } catch (err) {
      const parsed = parseAppError(err)
      setError(parsed.message)
      if (
        parsed.code === 'TABLE_UNAVAILABLE' ||
        parsed.code === 'TABLE_INACTIVE'
      ) {
        onTableConflict()
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#161412] shadow-2xl">
      <div className="h-0.5 w-full bg-gradient-to-r from-transparent via-[#d4a853]/70 to-transparent" />

      <div className="p-6">
        <div className="border-b border-white/8 pb-4">
          <h2 className="text-lg font-semibold tracking-tight text-[#f5f0e8]">
            Guest Details
          </h2>
          <p className="mt-1 text-xs text-stone-400">
            Instant guest booking · Availability verified server-side.
          </p>
        </div>

        {/* Selected Table Summary */}
        <div className="mt-4 rounded-xl border border-white/10 bg-black/30 p-4">
          {selectedTable ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#d4a853] font-mono text-xs font-bold text-[#141210]">
                    {selectedTable.tableNumber}
                  </span>
                  <div>
                    <div className="text-sm font-semibold text-[#f5f0e8]">
                      Table {selectedTable.tableNumber}
                      {selectedTable.label ? ` · ${selectedTable.label}` : ''}
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-stone-400">
                      <MapPin className="h-3 w-3 text-[#d4a853]" />
                      <span>{selectedTable.zone}</span>
                      <span>·</span>
                      <span>Up to {selectedTable.capacity}</span>
                    </div>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300 ring-1 ring-emerald-400/25">
                  <CheckCircle2 className="h-3 w-3" />
                  Selected
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 border-t border-white/8 pt-3 text-[11px] text-stone-300">
                <div className="flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 shrink-0 text-[#d4a853]" />
                  <span className="truncate">
                    {formatDateHeading(reservationDate)}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 shrink-0 text-[#d4a853]" />
                  <span className="truncate">
                    {formatMinutesLabel(slotTimeMinutes)} ({durationMinutes}m)
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5 shrink-0 text-[#d4a853]" />
                  <span>
                    {guestCount} {guestCount === 1 ? 'guest' : 'guests'}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="py-2 text-center">
              <p className="text-sm font-medium text-stone-200">
                Choose a table from the floor plan
              </p>
              <p className="mt-0.5 text-xs text-stone-500">
                Click any glowing emerald table to reserve your seat.
              </p>
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-3 text-sm text-rose-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="res-name"
              className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-400"
            >
              Full Name *
            </label>
            <input
              id="res-name"
              type="text"
              required
              minLength={2}
              maxLength={100}
              autoComplete="name"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Juan Dela Cruz"
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label
              htmlFor="res-phone"
              className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-400"
            >
              Contact Number *
            </label>
            <input
              id="res-phone"
              type="tel"
              required
              autoComplete="tel"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="0917 123 4567"
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label
              htmlFor="res-email"
              className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-400"
            >
              Email Address {requireEmail ? '*' : '(Optional)'}
            </label>
            <input
              id="res-email"
              type="email"
              required={requireEmail}
              autoComplete="email"
              value={customerEmail}
              onChange={(e) => setCustomerEmail(e.target.value)}
              placeholder="juan@example.com"
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label
              htmlFor="res-notes"
              className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-400"
            >
              Special Requests (Optional)
            </label>
            <textarea
              id="res-notes"
              rows={2}
              maxLength={400}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Anniversary, dietary preferences, high chair..."
              className={`${INPUT_CLASS} resize-none`}
            />
          </div>

          {/* Concise RA 10173 Consent with Inline Validation & Modal Disclosure */}
          <div
            className={`rounded-xl border px-3.5 py-3 transition-colors ${
              consentError
                ? 'border-rose-500/60 bg-rose-500/10'
                : privacyConsent
                  ? 'border-[#d4a853]/35 bg-[#d4a853]/8'
                  : 'border-white/10 bg-black/20 hover:border-white/15'
            }`}
          >
            <AppCheckbox
              id="ra-10173-consent"
              checked={privacyConsent}
              onCheckedChange={(checked) => {
                setPrivacyConsent(checked)
                if (checked) setConsentError(false)
              }}
              className="text-xs text-stone-300"
            >
              I agree to the{' '}
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault()
                  setShowPrivacyModal(true)
                }}
                className="font-medium text-[#e7c57c] underline decoration-[#d4a853]/50 underline-offset-2 hover:text-[#f5f0e8]"
              >
                Data Privacy Notice (RA 10173)
              </button>{' '}
              for processing my reservation. *
            </AppCheckbox>
            {consentError && (
              <p
                role="alert"
                className="mt-2 flex items-center gap-1.5 text-[11px] font-medium text-rose-300"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0 text-rose-400" />
                <span>Please agree to the Data Privacy Notice to proceed.</span>
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={!canSubmit}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#d4a853] px-5 py-3 text-sm font-semibold text-[#141210] shadow-[0_8px_24px_rgba(212,168,83,0.25)] transition-all hover:bg-[#e7c57c] disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-stone-500 disabled:shadow-none"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Confirming Availability...</span>
              </>
            ) : selectedTable ? (
              <span>Reserve Table {selectedTable.tableNumber}</span>
            ) : (
              <span>Select a Table to Continue</span>
            )}
          </button>

          <p className="text-center text-[11px] text-stone-500">
            All seating times shown in {timezone} local time.
          </p>
        </form>
      </div>

      <AppDialog
        open={showPrivacyModal}
        onOpenChange={setShowPrivacyModal}
        title={
          <span className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            Data Privacy Notice (RA 10173)
          </span>
        }
        description="Philippine Data Privacy Act of 2012"
      >
        <div className="space-y-3 p-6 text-sm leading-relaxed text-stone-300">
          <p>
            In compliance with Republic Act No. 10173 (Philippine Data Privacy
            Act of 2012), we collect only the personal information necessary to
            confirm and manage your table reservation: your full name, contact
            number, and optional email address.
          </p>
          <p>
            Your personal details are strictly restricted to authorized
            restaurant staff, are never exposed in public floor plan views, and
            are never shared with third parties.
          </p>
        </div>
      </AppDialog>
    </div>
  )
}
