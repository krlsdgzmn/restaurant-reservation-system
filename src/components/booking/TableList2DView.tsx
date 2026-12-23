import type { Id } from '../../../convex/_generated/dataModel'
import type { PublicTableWithAvailability } from './types'

export function TableList2DView({
  tables,
  selectedTableId,
  onSelectTable,
}: {
  tables: PublicTableWithAvailability[]
  selectedTableId: Id<'tables'> | null
  onSelectTable: (table: PublicTableWithAvailability) => void
}) {
  if (tables.length === 0) {
    return (
      <div className="flex min-h-[320px] items-center justify-center rounded-2xl border border-dashed border-white/15 bg-[#161412] p-8 text-center">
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
    <div className="rounded-2xl border border-white/10 bg-[#161412] p-4 shadow-xl sm:p-5">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-stone-400">
          Architectural 2D Floor Map
        </span>
        <span className="text-[11px] text-stone-500 sm:text-xs">
          Tap any green table
        </span>
      </div>

      <div className="relative h-56 w-full overflow-hidden rounded-xl border border-white/10 bg-[#110f0d] sm:h-64">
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
              className={`absolute -translate-x-1/2 -translate-y-1/2 border px-1.5 py-1 text-center transition-all sm:px-2.5 sm:py-1.5 ${
                table.shape === 'round' ? 'rounded-full' : 'rounded-lg'
              } ${colorClasses}`}
            >
              <div className="font-mono text-[10px] font-bold leading-none sm:text-xs">
                {table.tableNumber}
              </div>
              <div className="mt-0.5 text-[9px] opacity-80 sm:text-[10px]">
                {table.capacity}p
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
