import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { useMutation, useQuery } from 'convex/react'
import {
  AlertCircle,
  Check,
  Clock,
  Eye,
  Loader2,
  Plus,
  Search,
  Users,
  X,
} from 'lucide-react'
import { api } from '../../../convex/_generated/api'
import type { Id } from '../../../convex/_generated/dataModel'
import type { ReservationStatus } from '../../../convex/lib/validation'
import { AdminShell } from '../../components/admin/AdminShell'
import {
  ReservationDetailModal,
  type EnrichedAdminReservation,
} from '../../components/admin/ReservationDetailModal'
import { WalkInReservationModal } from '../../components/admin/WalkInReservationModal'
import { AppDatePicker } from '../../components/ui/DatePicker'
import { AppSelect } from '../../components/ui/Select'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { AppSwitch } from '../../components/ui/Switch'
import { AppTabs } from '../../components/ui/Tabs'
import { useAdminSession } from '../../lib/adminSession'
import { parseAppError } from '../../lib/errors'
import {
  DEFAULT_TIMEZONE,
  formatDateHeading,
  formatMinutesLabel,
  formatUtcTimeRange,
  getTodayDateString,
} from '../../lib/format'

export const Route = createFileRoute('/admin/')({
  component: AdminReservationsDashboard,
})

const STATUS_TABS: Array<{ key: ReservationStatus | 'all'; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'completed', label: 'Completed' },
  { key: 'cancelled', label: 'Cancelled' },
  { key: 'rejected', label: 'Rejected' },
  { key: 'no-show', label: 'No-Show' },
]

function AdminReservationsDashboard() {
  const { sessionToken } = useAdminSession()
  const config = useQuery(api.settings.getPublicBookingConfig)
  const timezone = config?.timezone ?? DEFAULT_TIMEZONE
  const validSlots = config?.validSlots ?? [
    660, 720, 780, 840, 900, 960, 1020, 1080, 1140, 1200,
  ]

  const [selectedDate, setSelectedDate] = useState<string>(() =>
    getTodayDateString(DEFAULT_TIMEZONE),
  )
  const [filterByDate, setFilterByDate] = useState<boolean>(true)
  const [statusFilter, setStatusFilter] = useState<ReservationStatus | 'all'>(
    'all',
  )
  const [search, setSearch] = useState('')
  const [overviewSlot, setOverviewSlot] = useState<number>(18 * 60)
  const [selectedReservation, setSelectedReservation] =
    useState<EnrichedAdminReservation | null>(null)
  const [showWalkInModal, setShowWalkInModal] = useState(false)
  const [inlineError, setInlineError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const listResult = useQuery(
    api.reservations.adminListReservations,
    sessionToken
      ? {
          sessionToken,
          reservationDate: filterByDate ? selectedDate : undefined,
          status: statusFilter === 'all' ? undefined : statusFilter,
          search: search.trim() || undefined,
        }
      : 'skip',
  )

  const tableOverview = useQuery(
    api.reservations.adminGetTableAvailabilityOverview,
    sessionToken
      ? {
          sessionToken,
          reservationDate: selectedDate,
          slotTimeMinutes: overviewSlot,
        }
      : 'skip',
  )

  const updateStatus = useMutation(
    api.reservations.adminUpdateReservationStatus,
  )

  async function handleQuickStatus(
    reservationId: Id<'reservations'>,
    nextStatus: ReservationStatus,
  ) {
    if (!sessionToken) return
    setInlineError(null)
    setBusyId(reservationId)
    try {
      await updateStatus({
        sessionToken,
        reservationId,
        nextStatus,
      })
    } catch (err) {
      setInlineError(parseAppError(err).message)
    } finally {
      setBusyId(null)
    }
  }

  const reservations = (listResult?.reservations ??
    []) as EnrichedAdminReservation[]
  const counts = listResult?.counts
  const expectedGuests = listResult?.expectedGuests

  return (
    <AdminShell
      title="Reservations"
      subtitle="Review incoming guest requests, confirm or cancel tables, add walk-ins, and monitor live floor occupancy."
      actions={
        <button
          type="button"
          onClick={() => setShowWalkInModal(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-[#d4a853] px-4 py-2.5 text-sm font-semibold text-[#141210] shadow-[0_8px_20px_rgba(212,168,83,0.2)] transition-colors hover:bg-[#e7c57c]"
        >
          <Plus className="h-4 w-4" />
          <span>Add Walk-In</span>
        </button>
      }
    >
      <div className="space-y-6">
        {inlineError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <span>{inlineError}</span>
          </div>
        )}

        {/* KPI Summary Strip */}
        <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
          <div className="rounded-2xl border border-white/10 bg-[#161412] p-4">
            <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-400">
              Pending Approval
            </div>
            <div className="mt-2 text-2xl font-semibold tracking-tight tabular-nums text-amber-300">
              {counts?.pending ?? '—'}
            </div>
            <div className="mt-1 text-[11px] text-stone-500">
              Awaiting staff review
            </div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#161412] p-4">
            <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-400">
              Confirmed Bookings
            </div>
            <div className="mt-2 text-2xl font-semibold tracking-tight tabular-nums text-emerald-300">
              {counts?.confirmed ?? '—'}
            </div>
            <div className="mt-1 text-[11px] text-stone-500">
              Approved & walk-in tables
            </div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#161412] p-4">
            <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-400">
              Expected Guests
            </div>
            <div className="mt-2 text-2xl font-semibold tracking-tight tabular-nums text-[#f5f0e8]">
              {expectedGuests ?? '—'}
            </div>
            <div className="mt-1 text-[11px] text-stone-500">
              Total diners (pending & confirmed)
            </div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#161412] p-4">
            <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-400">
              Completed
            </div>
            <div className="mt-2 text-2xl font-semibold tracking-tight tabular-nums text-sky-300">
              {counts?.completed ?? '—'}
            </div>
            <div className="mt-1 text-[11px] text-stone-500">
              Finished dining visits
            </div>
          </div>
        </div>

        {/* Filter Controls */}
        <div className="rounded-2xl border border-white/10 bg-[#161412] p-3.5 shadow-xl sm:p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <div className="w-full sm:w-56">
                <AppDatePicker
                  ariaLabel="Filter reservations by date"
                  disabled={!filterByDate}
                  value={selectedDate}
                  onChange={setSelectedDate}
                  timeZone={timezone}
                  className="py-2"
                />
              </div>

              <AppSwitch
                id="filter-by-date-switch"
                checked={filterByDate}
                onCheckedChange={setFilterByDate}
                label={
                  <span className="text-xs font-medium text-stone-300">
                    Filter by date
                  </span>
                }
              />
            </div>

            <div className="relative w-full lg:w-72">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-500" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search ref, name, phone, table..."
                className="w-full rounded-xl border border-white/10 bg-[#1c1916] py-2 pr-3 pl-9 text-base text-[#f5f0e8] placeholder:text-stone-500 focus:border-[#d4a853]/80 focus:outline-none focus:ring-2 focus:ring-[#d4a853]/25 sm:text-sm"
              />
            </div>
          </div>

          <div className="mt-4 border-t border-white/8 pt-3.5">
            <AppTabs<ReservationStatus | 'all'>
              variant="pills"
              ariaLabel="Filter reservations by status"
              value={statusFilter}
              onValueChange={setStatusFilter}
              options={STATUS_TABS.map((tab) => ({
                value: tab.key,
                label: tab.label,
                badge: counts ? counts[tab.key] : undefined,
              }))}
            />
          </div>
        </div>

        {/* Reservations Table */}
        <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#161412] shadow-xl">
          {listResult === undefined ? (
            <div className="flex items-center justify-center py-20 text-sm text-stone-400">
              <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#d4a853]" />
              Loading reservations...
            </div>
          ) : reservations.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <p className="text-lg font-semibold tracking-tight text-[#f5f0e8]">
                No reservations match your filters
              </p>
              <p className="mt-1 text-sm text-stone-400">
                {filterByDate
                  ? `No ${statusFilter === 'all' ? '' : `${statusFilter} `}reservations found for ${formatDateHeading(selectedDate)}.`
                  : 'Try adjusting the status filter or search query.'}
              </p>
            </div>
          ) : (
            <>
              {/* Mobile Card List */}
              <div className="divide-y divide-white/8 md:hidden">
                {reservations.map((res) => {
                  const isBusy = busyId === res._id
                  return (
                    <div key={res._id} className="space-y-3 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-semibold text-[#e7c57c]">
                              {res.bookingReference}
                            </span>
                            <span className="text-[11px] capitalize text-stone-500">
                              · {res.source}
                            </span>
                          </div>
                          <div className="mt-1 truncate text-sm font-semibold text-[#f5f0e8]">
                            {res.customerName}
                          </div>
                          <div className="text-xs text-stone-400">
                            {res.customerPhone}
                          </div>
                        </div>
                        <StatusBadge status={res.status} />
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-black/25 px-3 py-2 text-xs text-stone-300">
                        <span className="font-semibold text-[#f5f0e8]">
                          Table {res.tableNumber}
                        </span>
                        <span className="text-stone-600">·</span>
                        <span>{res.guestCount} guests</span>
                        <span className="text-stone-600">·</span>
                        <span>{formatDateHeading(res.reservationDate)}</span>
                        <span className="text-stone-600">·</span>
                        <span>
                          {formatUtcTimeRange(
                            res.startTime,
                            res.endTime,
                            timezone,
                          )}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {res.status === 'pending' && (
                          <>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                handleQuickStatus(res._id, 'confirmed')
                              }
                              className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-300 ring-1 ring-emerald-400/25 disabled:opacity-50"
                            >
                              <Check className="h-3.5 w-3.5" />
                              <span>Approve</span>
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                handleQuickStatus(res._id, 'rejected')
                              }
                              className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-300 ring-1 ring-rose-400/25 disabled:opacity-50"
                            >
                              <X className="h-3.5 w-3.5" />
                              <span>Reject</span>
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => setSelectedReservation(res)}
                          className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-white/12 bg-white/4 px-3 py-2 text-xs font-semibold text-stone-200"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>Details</span>
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Desktop Data Table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="min-w-full divide-y divide-white/8 text-left text-sm">
                  <thead className="bg-black/25 text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-400">
                    <tr>
                      <th className="px-5 py-3.5">Reference & Source</th>
                      <th className="px-5 py-3.5">Guest</th>
                      <th className="px-5 py-3.5">Date & Time</th>
                      <th className="px-5 py-3.5">Table & Party</th>
                      <th className="px-5 py-3.5">Status</th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/6">
                    {reservations.map((res) => {
                      const isBusy = busyId === res._id
                      return (
                        <tr
                          key={res._id}
                          className="transition-colors hover:bg-white/3"
                        >
                          <td className="px-5 py-4">
                            <div className="font-mono text-xs font-semibold text-[#e7c57c]">
                              {res.bookingReference}
                            </div>
                            <div className="mt-0.5 text-[11px] capitalize text-stone-500">
                              {res.source}
                            </div>
                          </td>
                          <td className="px-5 py-4">
                            <div className="font-semibold text-[#f5f0e8]">
                              {res.customerName}
                            </div>
                            <div className="text-xs text-stone-400">
                              {res.customerPhone}
                            </div>
                          </td>
                          <td className="px-5 py-4">
                            <div className="font-medium text-stone-200">
                              {formatDateHeading(res.reservationDate)}
                            </div>
                            <div className="text-xs text-stone-400">
                              {formatUtcTimeRange(
                                res.startTime,
                                res.endTime,
                                timezone,
                              )}
                            </div>
                          </td>
                          <td className="px-5 py-4">
                            <div className="font-semibold text-[#f5f0e8]">
                              Table {res.tableNumber}
                            </div>
                            <div className="flex items-center gap-1 text-xs text-stone-400">
                              <Users className="h-3 w-3 text-[#d4a853]" />
                              <span>
                                {res.guestCount} · {res.tableZone}
                              </span>
                            </div>
                          </td>
                          <td className="px-5 py-4">
                            <StatusBadge status={res.status} />
                          </td>
                          <td className="px-5 py-4 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {res.status === 'pending' && (
                                <>
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() =>
                                      handleQuickStatus(res._id, 'confirmed')
                                    }
                                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 px-2.5 py-1.5 text-xs font-semibold text-emerald-300 ring-1 ring-emerald-400/25 transition-colors hover:bg-emerald-500/25 disabled:opacity-50"
                                  >
                                    <Check className="h-3.5 w-3.5" />
                                    <span>Approve</span>
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() =>
                                      handleQuickStatus(res._id, 'rejected')
                                    }
                                    className="inline-flex items-center gap-1 rounded-lg bg-rose-500/15 px-2.5 py-1.5 text-xs font-semibold text-rose-300 ring-1 ring-rose-400/25 transition-colors hover:bg-rose-500/25 disabled:opacity-50"
                                  >
                                    <X className="h-3.5 w-3.5" />
                                    <span>Reject</span>
                                  </button>
                                </>
                              )}
                              <button
                                type="button"
                                onClick={() => setSelectedReservation(res)}
                                className="inline-flex items-center gap-1 rounded-lg border border-white/12 bg-white/4 px-2.5 py-1.5 text-xs font-semibold text-stone-200 transition-colors hover:border-[#d4a853]/50 hover:text-[#f5f0e8]"
                              >
                                <Eye className="h-3.5 w-3.5" />
                                <span>Details</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        {/* Live Table Availability Snapshot */}
        <section className="rounded-2xl border border-white/10 bg-[#161412] p-5 shadow-xl">
          <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-[#f5f0e8]">
                Table Availability Snapshot
              </h2>
              <p className="text-xs text-stone-400">
                Live occupancy across all tables for{' '}
                <strong className="text-stone-200">
                  {formatDateHeading(selectedDate)}
                </strong>
                .
              </p>
            </div>
            <div className="w-40">
              <AppSelect
                ariaLabel="Inspect table availability at time slot"
                icon={<Clock className="h-3.5 w-3.5" />}
                value={String(overviewSlot)}
                onValueChange={(val) => setOverviewSlot(Number(val))}
                options={validSlots.map((slot) => ({
                  value: String(slot),
                  label: formatMinutesLabel(slot),
                }))}
                className="py-1.5"
              />
            </div>
          </div>

          {tableOverview === undefined ? (
            <div className="py-8 text-center text-xs text-stone-400">
              Loading table occupancy...
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {tableOverview.tables.map((tbl) => (
                <div
                  key={tbl._id}
                  className={`rounded-xl border p-3.5 ${
                    !tbl.isActive
                      ? 'border-white/6 bg-black/25 opacity-55'
                      : tbl.isOccupied
                        ? 'border-rose-500/30 bg-rose-500/8'
                        : 'border-emerald-500/25 bg-emerald-500/6'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#f5f0e8]">
                      Table {tbl.tableNumber}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                        !tbl.isActive
                          ? 'bg-white/8 text-stone-400'
                          : tbl.isOccupied
                            ? 'bg-rose-500/20 text-rose-300'
                            : 'bg-emerald-500/20 text-emerald-300'
                      }`}
                    >
                      {!tbl.isActive
                        ? 'Inactive'
                        : tbl.isOccupied
                          ? 'Occupied'
                          : 'Free'}
                    </span>
                  </div>
                  <div className="mt-0.5 text-xs text-stone-400">
                    {tbl.zone} · {tbl.capacity} seats
                  </div>
                  {tbl.currentReservation && (
                    <div className="mt-2.5 border-t border-rose-500/20 pt-2 text-xs text-stone-300">
                      <div className="font-semibold text-[#f5f0e8]">
                        {tbl.currentReservation.customerName} (
                        {tbl.currentReservation.guestCount}p)
                      </div>
                      <div className="font-mono text-[11px] text-stone-400">
                        {tbl.currentReservation.bookingReference} ·{' '}
                        <span className="capitalize">
                          {tbl.currentReservation.status}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {selectedReservation && sessionToken && (
        <ReservationDetailModal
          sessionToken={sessionToken}
          reservation={selectedReservation}
          timezone={timezone}
          onClose={() => setSelectedReservation(null)}
        />
      )}

      {showWalkInModal && sessionToken && (
        <WalkInReservationModal
          sessionToken={sessionToken}
          defaultDate={selectedDate}
          defaultSlotMinutes={overviewSlot}
          validSlots={validSlots}
          onClose={() => setShowWalkInModal(false)}
        />
      )}
    </AdminShell>
  )
}
