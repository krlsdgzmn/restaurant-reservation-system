import { Suspense, lazy, useEffect, useMemo, useState } from 'react'
import { Link, createFileRoute } from '@tanstack/react-router'
import { useQuery } from 'convex/react'
import {
  ArrowDown,
  Box,
  Clock,
  LayoutGrid,
  Loader2,
  Minus,
  Plus,
  Shield,
  Sparkles,
  Users,
  UtensilsCrossed,
} from 'lucide-react'
import { api } from '../../convex/_generated/api'
import type { Id } from '../../convex/_generated/dataModel'
import { BookingConfirmationCard } from '../components/booking/BookingConfirmationCard'
import { BookingForm } from '../components/booking/BookingForm'
import { TableList2DView } from '../components/booking/TableList2DView'
import { TableZoneList } from '../components/booking/TableZoneList'
import { AppDatePicker } from '../components/ui/DatePicker'
import { AppSelect } from '../components/ui/Select'
import { AppTabs } from '../components/ui/Tabs'
import type {
  BookingConfirmation,
  PublicTableWithAvailability,
} from '../components/booking/types'
import {
  DEFAULT_TIMEZONE,
  addDays,
  formatMinutesLabel,
  getCurrentMinutesInZone,
  getTodayDateString,
} from '../lib/format'

const LazyRestaurantFloorPlan3D = lazy(
  () => import('../components/floorplan3d/RestaurantFloorPlan3D'),
)

export const Route = createFileRoute('/')({
  component: CustomerReservationPage,
})

function CustomerReservationPage() {
  const config = useQuery(api.settings.getPublicBookingConfig)

  const timezone = config?.timezone ?? DEFAULT_TIMEZONE
  const todayStr = useMemo(() => getTodayDateString(timezone), [timezone])
  const maxDateStr = useMemo(
    () => addDays(todayStr, config?.maxAdvanceDays ?? 30),
    [todayStr, config?.maxAdvanceDays],
  )

  const [reservationDate, setReservationDate] = useState<string>(() =>
    getTodayDateString(DEFAULT_TIMEZONE),
  )
  const [guestCount, setGuestCount] = useState<number>(2)
  const [slotTimeMinutes, setSlotTimeMinutes] = useState<number>(18 * 60)
  const [selectedTableId, setSelectedTableId] = useState<Id<'tables'> | null>(
    null,
  )
  const [viewMode, setViewMode] = useState<'3d' | '2d'>('3d')
  const [isClient, setIsClient] = useState(false)
  const [confirmation, setConfirmation] = useState<BookingConfirmation | null>(
    null,
  )

  useEffect(() => {
    setIsClient(true)
  }, [])

  const bookableSlots = useMemo(() => {
    const allSlots = config?.validSlots ?? [
      660, 690, 720, 750, 780, 810, 840, 870, 900, 930, 960, 990, 1020, 1050,
      1080, 1110, 1140, 1170, 1200, 1230,
    ]
    if (reservationDate !== todayStr) {
      return allSlots
    }
    const minMinutesToday =
      getCurrentMinutesInZone(timezone) + (config?.minNoticeMinutes ?? 60)
    return allSlots.filter((m) => m >= minMinutesToday)
  }, [config, reservationDate, todayStr, timezone])

  useEffect(() => {
    if (config && reservationDate === todayStr && bookableSlots.length === 0) {
      setReservationDate(addDays(todayStr, 1))
    }
  }, [config, reservationDate, todayStr, bookableSlots.length])

  useEffect(() => {
    if (bookableSlots.length > 0 && !bookableSlots.includes(slotTimeMinutes)) {
      const preferred = bookableSlots.includes(1080) ? 1080 : bookableSlots[0]!
      setSlotTimeMinutes(preferred)
    }
  }, [bookableSlots, slotTimeMinutes])

  const availability = useQuery(api.tables.getAvailabilityForSlot, {
    reservationDate,
    slotTimeMinutes,
    guestCount,
  })

  const tables: PublicTableWithAvailability[] = availability?.tables ?? []

  const selectedTable = useMemo(() => {
    if (!selectedTableId) return null
    const found = tables.find((t) => t._id === selectedTableId)
    if (!found || found.availabilityStatus !== 'available') {
      return null
    }
    return found
  }, [tables, selectedTableId])

  useEffect(() => {
    if (selectedTableId && !selectedTable && availability !== undefined) {
      setSelectedTableId(null)
    }
  }, [selectedTableId, selectedTable, availability])

  const availableCount = tables.filter(
    (t) => t.availabilityStatus === 'available',
  ).length

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-white/8 bg-[#0d0c0b]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-4 lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#d4a853]/40 bg-[#d4a853]/10 text-[#e7c57c] sm:h-9 sm:w-9">
              <UtensilsCrossed className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold tracking-tight text-[#f5f0e8] sm:text-base">
                {config?.restaurantName ?? 'Restaurant'}
              </div>
              <div className="hidden items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-stone-400 sm:flex">
                <span>Table Reservations</span>
                <span className="h-1 w-1 rounded-full bg-[#d4a853]" />
                <span>{timezone}</span>
              </div>
            </div>
          </div>

          <Link
            to="/admin"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/12 bg-white/4 px-3 py-1.5 text-xs font-medium text-stone-300 transition-colors hover:border-[#d4a853]/45 hover:bg-white/8 hover:text-[#f5f0e8] sm:px-4 sm:py-2"
          >
            <Shield className="h-3.5 w-3.5 text-[#d4a853]" />
            <span className="sm:hidden">Staff</span>
            <span className="hidden sm:inline">Staff Portal</span>
          </Link>
        </div>
      </header>

      <main
        className={`mx-auto max-w-7xl px-4 py-5 sm:px-6 sm:py-8 lg:px-8 ${
          selectedTable && !confirmation ? 'pb-24 lg:pb-8' : ''
        }`}
      >
        {confirmation ? (
          <BookingConfirmationCard
            confirmation={confirmation}
            onNewBooking={() => {
              setConfirmation(null)
              setSelectedTableId(null)
            }}
          />
        ) : (
          <div className="space-y-4 sm:space-y-6">
            {/* Intro + View Switcher */}
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full border border-[#d4a853]/25 bg-[#d4a853]/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#e7c57c] sm:px-3 sm:py-1 sm:text-[11px]">
                  <Sparkles className="h-3 w-3" />
                  <span>Interactive Dining Room</span>
                </div>
                <h1 className="mt-2.5 text-2xl font-semibold tracking-tight text-[#f5f0e8] sm:mt-3 sm:text-4xl">
                  Reserve Your Table
                </h1>
                <p className="mt-1.5 max-w-xl text-xs leading-relaxed text-stone-400 sm:mt-2 sm:text-sm">
                  Select your date, time, and party size, then explore our
                  candlelit dining room in 3D or 2D to claim your exact table.
                </p>
              </div>

              <div className="w-full sm:w-auto sm:self-start">
                <AppTabs<'3d' | '2d'>
                  ariaLabel="Floor plan view mode"
                  value={viewMode}
                  onValueChange={setViewMode}
                  fullWidth
                  options={[
                    {
                      value: '3d',
                      label: (
                        <>
                          <Box className="h-3.5 w-3.5" />
                          <span>3D Dining Room</span>
                        </>
                      ),
                    },
                    {
                      value: '2d',
                      label: (
                        <>
                          <LayoutGrid className="h-3.5 w-3.5" />
                          <span>2D Floor Plan</span>
                        </>
                      ),
                    },
                  ]}
                />
              </div>
            </div>

            {/* Unified Concierge Filter Bar */}
            <section
              aria-label="Reservation date, time, and party size"
              className="grid grid-cols-2 gap-3 rounded-2xl border border-white/10 bg-[#161412]/90 p-3.5 shadow-xl backdrop-blur-md sm:grid-cols-3 sm:gap-4 sm:p-4 lg:grid-cols-4"
            >
              <div className="col-span-2 sm:col-span-1">
                <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-400">
                  Date
                </span>
                <AppDatePicker
                  id="booking-date"
                  ariaLabel="Reservation date"
                  value={reservationDate}
                  onChange={setReservationDate}
                  minDate={todayStr}
                  maxDate={maxDateStr}
                  timeZone={timezone}
                />
              </div>

              <div>
                <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-400">
                  Seating Time
                </span>
                <AppSelect
                  id="booking-time"
                  ariaLabel="Reservation time slot"
                  icon={<Clock className="h-4 w-4" />}
                  value={
                    bookableSlots.length > 0 ? String(slotTimeMinutes) : null
                  }
                  onValueChange={(val) => setSlotTimeMinutes(Number(val))}
                  disabled={bookableSlots.length === 0}
                  placeholder="No slots"
                  options={bookableSlots.map((slot) => ({
                    value: String(slot),
                    label: formatMinutesLabel(slot),
                  }))}
                />
              </div>

              <div>
                <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-400">
                  Guests
                </span>
                <div className="flex h-[42px] items-center justify-between rounded-xl border border-white/10 bg-[#1c1916] px-1.5 sm:px-2">
                  <button
                    type="button"
                    aria-label="Decrease guest count"
                    disabled={guestCount <= 1}
                    onClick={() => setGuestCount((n) => Math.max(1, n - 1))}
                    className="flex h-7 w-7 items-center justify-center rounded-lg text-stone-400 transition-colors hover:bg-white/8 hover:text-[#f5f0e8] disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <div className="flex items-center gap-1 text-xs font-medium tabular-nums text-[#f5f0e8] sm:gap-1.5 sm:text-sm">
                    <Users className="h-3.5 w-3.5 text-[#d4a853]" />
                    <span>
                      {guestCount} {guestCount === 1 ? 'Guest' : 'Guests'}
                    </span>
                  </div>
                  <button
                    type="button"
                    aria-label="Increase guest count"
                    disabled={guestCount >= 8}
                    onClick={() => setGuestCount((n) => Math.min(8, n + 1))}
                    className="flex h-7 w-7 items-center justify-center rounded-lg text-stone-400 transition-colors hover:bg-white/8 hover:text-[#f5f0e8] disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="col-span-2 flex items-center justify-between rounded-xl border border-white/6 bg-black/25 px-3.5 py-2.5 sm:col-span-3 sm:flex-col sm:items-start sm:justify-center sm:px-4 lg:col-span-1">
                <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-400">
                  Live Floor Status
                </span>
                {availability === undefined ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-400 sm:mt-1 sm:text-sm">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#d4a853]" />
                    Checking...
                  </span>
                ) : (
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#f5f0e8] sm:mt-1 sm:text-sm">
                    <span
                      className={`h-2 w-2 rounded-full ${
                        availableCount > 0
                          ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]'
                          : 'bg-rose-500'
                      }`}
                    />
                    <span className="tabular-nums">
                      <span
                        className={
                          availableCount > 0
                            ? 'text-emerald-300'
                            : 'text-rose-400'
                        }
                      >
                        {availableCount}
                      </span>{' '}
                      of {tables.length} open
                    </span>
                  </div>
                )}
              </div>
            </section>

            {/* Two-Column Interactive Stage + Concierge Form */}
            <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12 lg:gap-6">
              <div className="space-y-4 sm:space-y-5 lg:col-span-7 xl:col-span-8">
                {availability === undefined ? (
                  <div className="flex h-[360px] items-center justify-center rounded-2xl border border-white/10 bg-[#161412] text-sm text-stone-400 sm:h-[480px] lg:h-[580px]">
                    <Loader2 className="mr-2.5 h-5 w-5 animate-spin text-[#d4a853]" />
                    Preparing the dining room...
                  </div>
                ) : (
                  <>
                    {viewMode === '3d' && isClient ? (
                      <Suspense
                        fallback={
                          <div className="flex h-[360px] items-center justify-center rounded-2xl border border-white/10 bg-[#161412] text-sm text-stone-400 sm:h-[480px] lg:h-[580px]">
                            <Loader2 className="mr-2.5 h-5 w-5 animate-spin text-[#d4a853]" />
                            Lighting the 3D dining room...
                          </div>
                        }
                      >
                        <LazyRestaurantFloorPlan3D
                          tables={tables}
                          selectedTableId={selectedTable?._id ?? null}
                          onSelectTable={(t) => setSelectedTableId(t._id)}
                          onSwitchTo2D={() => setViewMode('2d')}
                        />
                      </Suspense>
                    ) : (
                      <TableList2DView
                        tables={tables}
                        selectedTableId={selectedTable?._id ?? null}
                        onSelectTable={(t) => setSelectedTableId(t._id)}
                      />
                    )}

                    <TableZoneList
                      tables={tables}
                      selectedTableId={selectedTable?._id ?? null}
                      guestCount={guestCount}
                      onSelectTable={(t) => setSelectedTableId(t._id)}
                    />
                  </>
                )}
              </div>

              <div
                id="guest-details-form"
                className="scroll-mt-20 lg:sticky lg:top-24 lg:col-span-5 xl:col-span-4"
              >
                <BookingForm
                  selectedTable={selectedTable}
                  reservationDate={reservationDate}
                  slotTimeMinutes={slotTimeMinutes}
                  durationMinutes={config?.defaultDurationMinutes ?? 90}
                  guestCount={guestCount}
                  requireEmail={config?.requireEmail ?? false}
                  timezone={timezone}
                  onConfirmed={(conf) => setConfirmation(conf)}
                  onTableConflict={() => setSelectedTableId(null)}
                />
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Mobile-Only Sticky Selected-Table Jump Bar */}
      {selectedTable && !confirmation && (
        <div className="fixed right-0 bottom-0 left-0 z-40 border-t border-white/12 bg-[#141210]/95 px-4 py-3 shadow-[0_-12px_32px_rgba(0,0,0,0.65)] backdrop-blur-xl lg:hidden">
          <div className="mx-auto flex max-w-lg items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#d4a853] font-mono text-xs font-bold text-[#141210]">
                {selectedTable.tableNumber}
              </span>
              <div className="min-w-0">
                <div className="truncate text-xs font-semibold text-[#f5f0e8]">
                  Table {selectedTable.tableNumber} · {selectedTable.zone}
                </div>
                <div className="text-[11px] text-stone-400">
                  {formatMinutesLabel(slotTimeMinutes)} · {guestCount}{' '}
                  {guestCount === 1 ? 'guest' : 'guests'}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                document
                  .getElementById('guest-details-form')
                  ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#d4a853] px-3.5 py-2 text-xs font-semibold text-[#141210] shadow-sm active:scale-95"
            >
              <span>Book Table</span>
              <ArrowDown className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
