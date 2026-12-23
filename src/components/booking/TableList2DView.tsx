import { Check, MapPin, Users } from 'lucide-react'
import type { Id } from '../../../convex/_generated/dataModel'
import type { PublicTableWithAvailability } from './types'

export function TableList2DView({
  tables,
  selectedTableId,
  guestCount,
  onSelectTable,
}: {
  tables: PublicTableWithAvailability[]
  selectedTableId: Id<'tables'> | null
  guestCount: number
  onSelectTable: (table: PublicTableWithAvailability) => void
}) {
  const zones = Array.from(new Set(tables.map((t) => t.zone)))

  if (tables.length === 0) {
    return (
      <div className="flex min-h-[420px] items-center justify-center rounded-2xl border border-dashed border-white/15 bg-[#161412] p-8 text-center">
        <div>
          <p className="text-lg font-semibold tracking-tight text-[#f5f0e8]">
            No dining tables configured yet
          </p>
          <p className="mt-1 text-sm text-stone-400">
            Please check back shortly or contact our host stand directly.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6 rounded-2xl border border-white/10 bg-[#161412] p-5 shadow-xl">
      {/* Architectural 2D Floor Map */}
      <div>
        <div className="mb-2.5 flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-stone-400">
            Architectural 2D Floor Map
          </span>
          <span className="text-xs text-stone-500">
            Select any glowing table
          </span>
        </div>

        <div className="relative h-60 w-full overflow-hidden rounded-xl border border-white/10 bg-[#110f0d]">
          <div
            className="pointer-events-none absolute inset-0 opacity-25"
            style={{
              backgroundImage:
                'radial-gradient(rgba(212,168,83,0.45) 1px, transparent 1px)',
              backgroundSize: '20px 20px',
            }}
          />
          <span className="pointer-events-none absolute top-2.5 left-1/2 -translate-x-1/2 rounded-full border border-white/10 bg-[#161412]/90 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-stone-400">
            Panoramic Window Wall
          </span>
          <span className="pointer-events-none absolute bottom-2.5 left-1/2 -translate-x-1/2 rounded-full border border-white/10 bg-[#161412]/90 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-stone-400">
            Host Entrance & Patio
          </span>

          {tables.map((table) => {
            const isSelected = table._id === selectedTableId
            const isAvailable = table.availabilityStatus === 'available'
            const isMismatch = table.availabilityStatus === 'capacity_mismatch'
            const leftPct = Math.max(
              7,
              Math.min(93, ((table.position.x + 9) / 18) * 100),
            )
            const topPct = Math.max(
              15,
              Math.min(85, ((table.position.z + 6.5) / 13) * 100),
            )

            let colorClasses =
              'border-white/10 bg-white/5 text-stone-500 cursor-not-allowed'
            if (isSelected) {
              colorClasses =
                'border-[#e7c57c] bg-[#d4a853] text-[#141210] shadow-[0_0_24px_rgba(212,168,83,0.45)] scale-110'
            } else if (isAvailable) {
              colorClasses =
                'border-emerald-400/50 bg-emerald-500/15 text-emerald-200 hover:border-emerald-400 hover:bg-emerald-500/25 hover:scale-105'
            } else if (isMismatch) {
              colorClasses =
                'border-white/8 bg-white/3 text-stone-600 cursor-not-allowed'
            } else {
              colorClasses =
                'border-rose-500/35 bg-rose-500/12 text-rose-300/75 cursor-not-allowed'
            }

            return (
              <button
                key={table._id}
                type="button"
                disabled={!isAvailable}
                onClick={() => isAvailable && onSelectTable(table)}
                aria-label={`Table ${table.tableNumber}, ${table.zone}, seats ${table.capacity}, ${table.availabilityStatus.replace('_', ' ')}`}
                aria-pressed={isSelected}
                style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 border px-2.5 py-1.5 text-center transition-all ${
                  table.shape === 'round' ? 'rounded-full' : 'rounded-lg'
                } ${colorClasses}`}
              >
                <div className="font-mono text-xs font-bold leading-none">
                  {table.tableNumber}
                </div>
                <div className="mt-0.5 text-[10px] opacity-80">
                  {table.capacity}p
                </div>
              </button>
            )
          })}
        </div>
      </div>

      {/* Zone-Grouped Table Cards */}
      <div className="space-y-5">
        {zones.map((zone) => {
          const zoneTables = tables.filter((t) => t.zone === zone)
          return (
            <div key={zone}>
              <h3 className="mb-2.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-stone-400">
                <MapPin className="h-3.5 w-3.5 text-[#d4a853]" />
                <span>{zone}</span>
              </h3>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {zoneTables.map((table) => {
                  const isSelected = table._id === selectedTableId
                  const isAvailable = table.availabilityStatus === 'available'
                  const isUnavailable =
                    table.availabilityStatus === 'unavailable'
                  const isTooSmall = guestCount > table.capacity
                  const isBelowMin = guestCount < table.minCapacity

                  return (
                    <button
                      key={table._id}
                      type="button"
                      disabled={!isAvailable}
                      aria-pressed={isSelected}
                      onClick={() => isAvailable && onSelectTable(table)}
                      className={`flex items-center justify-between rounded-xl border p-3.5 text-left transition-all ${
                        isSelected
                          ? 'border-[#d4a853] bg-[#d4a853]/12 ring-1 ring-[#d4a853]/50'
                          : isAvailable
                            ? 'border-white/10 bg-[#1c1916] hover:border-emerald-400/50 hover:bg-emerald-500/8'
                            : 'cursor-not-allowed border-white/6 bg-black/20 opacity-55'
                      }`}
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-[#f5f0e8]">
                            Table {table.tableNumber}
                          </span>
                          {table.label && (
                            <span className="text-xs text-stone-400">
                              · {table.label}
                            </span>
                          )}
                        </div>
                        <div className="mt-1 flex items-center gap-2 text-xs text-stone-400">
                          <span className="inline-flex items-center gap-1">
                            <Users className="h-3.5 w-3.5 text-stone-500" />
                            {table.minCapacity > 1
                              ? `${table.minCapacity}–${table.capacity} guests`
                              : `Up to ${table.capacity} guests`}
                          </span>
                          <span>·</span>
                          <span className="capitalize">{table.shape}</span>
                        </div>
                      </div>

                      <div className="shrink-0 pl-2">
                        {isSelected ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#d4a853] px-2.5 py-1 text-[11px] font-semibold text-[#141210]">
                            <Check className="h-3 w-3 stroke-[3]" />
                            Selected
                          </span>
                        ) : isAvailable ? (
                          <span className="inline-flex rounded-full bg-emerald-500/12 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 ring-1 ring-emerald-400/25">
                            Available
                          </span>
                        ) : isUnavailable ? (
                          <span className="inline-flex rounded-full bg-rose-500/12 px-2.5 py-1 text-[11px] font-medium text-rose-300 ring-1 ring-rose-400/20">
                            Reserved
                          </span>
                        ) : (
                          <span className="inline-flex rounded-full bg-white/6 px-2.5 py-1 text-[11px] font-medium text-stone-500">
                            {isTooSmall
                              ? `Max ${table.capacity}`
                              : isBelowMin
                                ? `Min ${table.minCapacity}`
                                : 'Mismatch'}
                          </span>
                        )}
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
