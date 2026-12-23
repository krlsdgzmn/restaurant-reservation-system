import { Check, MapPin, Users } from 'lucide-react'
import type { Id } from '../../../convex/_generated/dataModel'
import type { PublicTableWithAvailability } from './types'

export function TableZoneList({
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
    return null
  }

  return (
    <div className="space-y-4 rounded-2xl border border-white/10 bg-[#161412] p-4 shadow-xl sm:space-y-5 sm:p-5">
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
                const isUnavailable = table.availabilityStatus === 'unavailable'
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
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                        <span className="text-sm font-semibold text-[#f5f0e8]">
                          Table {table.tableNumber}
                        </span>
                        {table.label && (
                          <span className="truncate text-xs text-stone-400">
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
  )
}
