import { useState, type FormEvent } from 'react'
import { AlertCircle, Loader2 } from 'lucide-react'
import type { Doc } from '../../../convex/_generated/dataModel'
import type { TableShape } from '../../../convex/lib/validation'
import { AppDialog } from '../ui/Dialog'
import { AppSelect } from '../ui/Select'
import { AppSwitch } from '../ui/Switch'
import { parseAppError } from '../../lib/errors'

export interface TableFormPayload {
  tableNumber: string
  label?: string
  capacity: number
  minCapacity: number
  shape: TableShape
  position: { x: number; y: number; z: number }
  rotation: { x: number; y: number; z: number }
  dimensions: { width: number; depth: number }
  zone: string
  isActive: boolean
}

const PRESET_ZONES = ['Window', 'Main Dining', 'Patio', 'Private']

const SHAPE_OPTIONS: readonly { value: TableShape; label: string }[] = [
  { value: 'round', label: 'Round' },
  { value: 'square', label: 'Square' },
  { value: 'rectangular', label: 'Rectangular' },
]

const INPUT_CLASS =
  'w-full rounded-xl border border-white/10 bg-[#1c1916] px-3 py-2 text-sm text-[#f5f0e8] placeholder:text-stone-500 focus:border-[#d4a853]/80 focus:outline-none focus:ring-2 focus:ring-[#d4a853]/25'

export function TableFormModal({
  initialTable,
  onClose,
  onSubmit,
}: {
  initialTable: Doc<'tables'> | null
  onClose: () => void
  onSubmit: (payload: TableFormPayload) => Promise<void>
}) {
  const [tableNumber, setTableNumber] = useState(
    initialTable?.tableNumber ?? '',
  )
  const [label, setLabel] = useState(initialTable?.label ?? '')
  const [capacity, setCapacity] = useState(initialTable?.capacity ?? 4)
  const [minCapacity, setMinCapacity] = useState(initialTable?.minCapacity ?? 1)
  const [shape, setShape] = useState<TableShape>(
    initialTable?.shape ?? 'rectangular',
  )
  const [zone, setZone] = useState(initialTable?.zone ?? 'Main Dining')
  const [posX, setPosX] = useState(initialTable?.position.x ?? 0)
  const [posZ, setPosZ] = useState(initialTable?.position.z ?? 0)
  const [rotYDeg, setRotYDeg] = useState(
    initialTable ? Math.round((initialTable.rotation.y * 180) / Math.PI) : 0,
  )
  const [width, setWidth] = useState(initialTable?.dimensions.width ?? 1.6)
  const [depth, setDepth] = useState(initialTable?.dimensions.depth ?? 1.1)
  const [isActive, setIsActive] = useState(initialTable?.isActive ?? true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await onSubmit({
        tableNumber,
        label: label.trim() || undefined,
        capacity: Number(capacity),
        minCapacity: Number(minCapacity),
        shape,
        position: { x: Number(posX), y: 0, z: Number(posZ) },
        rotation: { x: 0, y: (Number(rotYDeg) * Math.PI) / 180, z: 0 },
        dimensions: { width: Number(width), depth: Number(depth) },
        zone,
        isActive,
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
      maxWidthClass="max-w-xl"
      title={
        initialTable
          ? `Edit Table ${initialTable.tableNumber}`
          : 'Add New Table'
      }
      description="Configure table capacity and its exact 3D floor plan placement."
    >
      <form onSubmit={handleSubmit} className="space-y-5 p-6">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="t-number"
              className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-400"
            >
              Table ID *
            </label>
            <input
              id="t-number"
              type="text"
              required
              value={tableNumber}
              onChange={(e) => setTableNumber(e.target.value)}
              placeholder="T5"
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label
              htmlFor="t-label"
              className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-400"
            >
              Display Label (optional)
            </label>
            <input
              id="t-label"
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Garden Corner"
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label
              htmlFor="t-zone"
              className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-400"
            >
              Zone *
            </label>
            <input
              id="t-zone"
              type="text"
              list="zone-suggestions"
              required
              value={zone}
              onChange={(e) => setZone(e.target.value)}
              className={INPUT_CLASS}
            />
            <datalist id="zone-suggestions">
              {PRESET_ZONES.map((z) => (
                <option key={z} value={z} />
              ))}
            </datalist>
          </div>

          <div>
            <label
              htmlFor="t-shape"
              className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-400"
            >
              3D Table Shape *
            </label>
            <AppSelect<TableShape>
              id="t-shape"
              ariaLabel="3D table shape"
              value={shape}
              onValueChange={setShape}
              options={SHAPE_OPTIONS}
              className="py-2"
            />
          </div>

          <div>
            <label
              htmlFor="t-cap"
              className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-400"
            >
              Max Capacity *
            </label>
            <input
              id="t-cap"
              type="number"
              min={1}
              max={24}
              required
              value={capacity}
              onChange={(e) => setCapacity(Number(e.target.value))}
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label
              htmlFor="t-mincap"
              className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-400"
            >
              Min Guests *
            </label>
            <input
              id="t-mincap"
              type="number"
              min={1}
              max={capacity}
              required
              value={minCapacity}
              onChange={(e) => setMinCapacity(Number(e.target.value))}
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <fieldset className="rounded-xl border border-white/10 bg-black/25 p-4">
          <legend className="px-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-400">
            3D Floor Plan Placement (meters)
          </legend>
          <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-5">
            <div>
              <label
                htmlFor="pos-x"
                className="mb-1 block text-[11px] font-medium text-stone-400"
              >
                Pos X (-8..8)
              </label>
              <input
                id="pos-x"
                type="number"
                step={0.1}
                value={posX}
                onChange={(e) => setPosX(Number(e.target.value))}
                className="w-full rounded-lg border border-white/10 bg-[#1c1916] px-2.5 py-1.5 text-sm text-[#f5f0e8]"
              />
            </div>
            <div>
              <label
                htmlFor="pos-z"
                className="mb-1 block text-[11px] font-medium text-stone-400"
              >
                Pos Z (-6..6)
              </label>
              <input
                id="pos-z"
                type="number"
                step={0.1}
                value={posZ}
                onChange={(e) => setPosZ(Number(e.target.value))}
                className="w-full rounded-lg border border-white/10 bg-[#1c1916] px-2.5 py-1.5 text-sm text-[#f5f0e8]"
              />
            </div>
            <div>
              <label
                htmlFor="rot-y"
                className="mb-1 block text-[11px] font-medium text-stone-400"
              >
                Rotate (°)
              </label>
              <input
                id="rot-y"
                type="number"
                step={15}
                value={rotYDeg}
                onChange={(e) => setRotYDeg(Number(e.target.value))}
                className="w-full rounded-lg border border-white/10 bg-[#1c1916] px-2.5 py-1.5 text-sm text-[#f5f0e8]"
              />
            </div>
            <div>
              <label
                htmlFor="dim-w"
                className="mb-1 block text-[11px] font-medium text-stone-400"
              >
                Width (m)
              </label>
              <input
                id="dim-w"
                type="number"
                step={0.05}
                min={0.6}
                max={6}
                value={width}
                onChange={(e) => setWidth(Number(e.target.value))}
                className="w-full rounded-lg border border-white/10 bg-[#1c1916] px-2.5 py-1.5 text-sm text-[#f5f0e8]"
              />
            </div>
            <div>
              <label
                htmlFor="dim-d"
                className="mb-1 block text-[11px] font-medium text-stone-400"
              >
                Depth (m)
              </label>
              <input
                id="dim-d"
                type="number"
                step={0.05}
                min={0.6}
                max={6}
                value={depth}
                onChange={(e) => setDepth(Number(e.target.value))}
                className="w-full rounded-lg border border-white/10 bg-[#1c1916] px-2.5 py-1.5 text-sm text-[#f5f0e8]"
              />
            </div>
          </div>
        </fieldset>

        <AppSwitch
          id="t-active"
          checked={isActive}
          onCheckedChange={setIsActive}
          label="Active and bookable by customers"
        />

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
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-xl bg-[#d4a853] px-5 py-2 text-sm font-semibold text-[#141210] hover:bg-[#e7c57c] disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{initialTable ? 'Save Changes' : 'Create Table'}</span>
          </button>
        </div>
      </form>
    </AppDialog>
  )
}
