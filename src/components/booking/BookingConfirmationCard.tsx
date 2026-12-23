import { useState } from 'react'
import {
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  MapPin,
  RotateCcw,
  Users,
} from 'lucide-react'
import { StatusBadge } from '../ui/StatusBadge'
import { formatDateHeading, formatUtcTimeRange } from '../../lib/format'
import type { BookingConfirmation } from './types'

export function BookingConfirmationCard({
  confirmation,
  onNewBooking,
}: {
  confirmation: BookingConfirmation
  onNewBooking: () => void
}) {
  const [copied, setCopied] = useState(false)

  async function handleCopyRef() {
    try {
      await navigator.clipboard.writeText(confirmation.bookingReference)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard API unavailable
    }
  }

  return (
    <div className="mx-auto max-w-xl overflow-hidden rounded-3xl border border-[#d4a853]/30 bg-[#161412] shadow-[0_24px_80px_rgba(0,0,0,0.65)]">
      <div className="h-1 w-full bg-gradient-to-r from-transparent via-[#d4a853] to-transparent" />

      <div className="p-5 sm:p-8">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full border border-emerald-400/30 bg-emerald-500/12 text-emerald-300 shadow-[0_0_24px_rgba(52,211,153,0.2)]">
            <CheckCircle2 className="h-7 w-7" />
          </div>

          <h2 className="mt-4 text-2xl font-semibold tracking-tight text-[#f5f0e8]">
            {confirmation.status === 'confirmed'
              ? 'Reservation Confirmed'
              : 'Reservation Requested'}
          </h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-stone-400">
            {confirmation.status === 'confirmed'
              ? 'Your table is confirmed. Please present your booking reference to our host upon arrival.'
              : 'Your table is currently held while our concierge team confirms your reservation. Keep your booking reference below.'}
          </p>
        </div>

        {/* Engraved Reference Pass */}
        <div className="mt-6 flex flex-col items-center justify-between gap-3 rounded-2xl border border-[#d4a853]/35 bg-[#d4a853]/10 px-5 py-4 sm:flex-row">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#e7c57c]">
              Booking Reference
            </div>
            <div className="mt-1 font-mono text-xl font-bold tracking-wider text-[#f5f0e8] sm:text-2xl">
              {confirmation.bookingReference}
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <StatusBadge status={confirmation.status} />
            <button
              type="button"
              onClick={handleCopyRef}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-black/30 px-3 py-1.5 text-xs font-semibold text-[#f5f0e8] transition-colors hover:border-[#d4a853]/60 hover:bg-black/50"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-[#d4a853]" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Perforated Pass Divider */}
        <div className="my-6 border-t border-dashed border-white/12" />

        {/* Booking Details Grid */}
        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-white/8 bg-black/25 p-4">
            <dt className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-stone-400">
              <MapPin className="h-3.5 w-3.5 text-[#d4a853]" />
              Table & Zone
            </dt>
            <dd className="mt-1 text-sm font-semibold text-[#f5f0e8]">
              Table {confirmation.tableNumber}
              {confirmation.tableLabel
                ? ` (${confirmation.tableLabel})`
                : ''}{' '}
              · {confirmation.zone}
            </dd>
          </div>

          <div className="rounded-xl border border-white/8 bg-black/25 p-4">
            <dt className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-stone-400">
              <Users className="h-3.5 w-3.5 text-[#d4a853]" />
              Party Size
            </dt>
            <dd className="mt-1 text-sm font-semibold text-[#f5f0e8]">
              {confirmation.guestCount}{' '}
              {confirmation.guestCount === 1 ? 'Guest' : 'Guests'}
            </dd>
          </div>

          <div className="rounded-xl border border-white/8 bg-black/25 p-4">
            <dt className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-stone-400">
              <Calendar className="h-3.5 w-3.5 text-[#d4a853]" />
              Date
            </dt>
            <dd className="mt-1 text-sm font-semibold text-[#f5f0e8]">
              {formatDateHeading(confirmation.reservationDate)}
            </dd>
          </div>

          <div className="rounded-xl border border-white/8 bg-black/25 p-4">
            <dt className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-stone-400">
              <Clock className="h-3.5 w-3.5 text-[#d4a853]" />
              Seating Window
            </dt>
            <dd className="mt-1 text-sm font-semibold text-[#f5f0e8]">
              {formatUtcTimeRange(
                confirmation.startTime,
                confirmation.endTime,
                confirmation.timezone,
              )}
            </dd>
          </div>
        </dl>

        <div className="mt-7 flex justify-center">
          <button
            type="button"
            onClick={onNewBooking}
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 py-2.5 text-sm font-semibold text-[#f5f0e8] transition-colors hover:border-[#d4a853]/50 hover:bg-white/10"
          >
            <RotateCcw className="h-4 w-4 text-[#d4a853]" />
            <span>Make Another Reservation</span>
          </button>
        </div>
      </div>
    </div>
  )
}
