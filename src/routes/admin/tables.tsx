import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { useMutation, useQuery } from 'convex/react'
import {
  AlertCircle,
  Edit3,
  Loader2,
  Plus,
  Power,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react'
import { api } from '../../../convex/_generated/api'
import type { Doc } from '../../../convex/_generated/dataModel'
import { AdminShell } from '../../components/admin/AdminShell'
import {
  TableFormModal,
  type TableFormPayload,
} from '../../components/admin/TableFormModal'
import { ConfirmDialog } from '../../components/ui/AlertDialog'
import { AppTabs } from '../../components/ui/Tabs'
import { AppTooltip } from '../../components/ui/Tooltip'
import { useAdminSession } from '../../lib/adminSession'
import { parseAppError } from '../../lib/errors'

export const Route = createFileRoute('/admin/tables')({
  component: AdminTablesPage,
})

function AdminTablesPage() {
  const { sessionToken, user } = useAdminSession()
  const tables = useQuery(
    api.tables.adminListTables,
    sessionToken ? { sessionToken } : 'skip',
  )

  const createTable = useMutation(api.tables.createTable)
  const updateTable = useMutation(api.tables.updateTable)
  const toggleActive = useMutation(api.tables.toggleTableActive)
  const deleteTable = useMutation(api.tables.deleteTable)
  const seedDemo = useMutation(api.seed.seedInitialRestaurantData)

  const [editingTable, setEditingTable] = useState<Doc<'tables'> | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [pendingDelete, setPendingDelete] = useState<Doc<'tables'> | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [zoneFilter, setZoneFilter] = useState<string>('ALL')
  const [actionError, setActionError] = useState<string | null>(null)
  const [seeding, setSeeding] = useState(false)

  const isAdmin = user?.role === 'admin'

  const zones = Array.from(new Set((tables ?? []).map((t) => t.zone))).sort()
  const filteredTables = (tables ?? []).filter(
    (t) => zoneFilter === 'ALL' || t.zone === zoneFilter,
  )

  async function handleSaveTable(payload: TableFormPayload) {
    if (!sessionToken) return
    if (editingTable) {
      await updateTable({
        sessionToken,
        tableId: editingTable._id,
        ...payload,
      })
    } else {
      await createTable({
        sessionToken,
        ...payload,
      })
    }
  }

  async function handleToggle(table: Doc<'tables'>) {
    if (!sessionToken) return
    setActionError(null)
    try {
      await toggleActive({
        sessionToken,
        tableId: table._id,
        isActive: !table.isActive,
      })
    } catch (err) {
      setActionError(parseAppError(err).message)
    }
  }

  async function handleConfirmDelete() {
    if (!sessionToken || !pendingDelete) return
    setDeleting(true)
    setActionError(null)
    try {
      await deleteTable({
        sessionToken,
        tableId: pendingDelete._id,
      })
      setPendingDelete(null)
    } catch (err) {
      setActionError(parseAppError(err).message)
      setPendingDelete(null)
    } finally {
      setDeleting(false)
    }
  }

  async function handleSeedStarterTables() {
    if (!sessionToken) return
    setSeeding(true)
    setActionError(null)
    try {
      await seedDemo({ sessionToken })
    } catch (err) {
      setActionError(parseAppError(err).message)
    } finally {
      setSeeding(false)
    }
  }

  return (
    <AdminShell
      title="Tables & 3D Floor Plan"
      subtitle="Manage seating capacities, dining zones, and exact 3D coordinates rendered on the guest floor plan."
      actions={
        isAdmin ? (
          <button
            type="button"
            onClick={() => {
              setEditingTable(null)
              setShowModal(true)
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-[#d4a853] px-4 py-2.5 text-sm font-semibold text-[#141210] shadow-[0_8px_20px_rgba(212,168,83,0.2)] transition-colors hover:bg-[#e7c57c]"
          >
            <Plus className="h-4 w-4" />
            <span>Add Table</span>
          </button>
        ) : null
      }
    >
      {actionError && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <span>{actionError}</span>
        </div>
      )}

      {!isAdmin && (
        <div className="mb-5 rounded-xl border border-[#d4a853]/30 bg-[#d4a853]/10 px-4 py-3 text-xs text-[#e7c57c]">
          Signed in as <strong>Staff</strong>. Only <strong>Admin</strong>{' '}
          accounts can create, edit, or deactivate tables.
        </div>
      )}

      {tables === undefined ? (
        <div className="flex items-center justify-center rounded-2xl border border-white/10 bg-[#161412] py-20 text-sm text-stone-400">
          <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#d4a853]" />
          Loading restaurant tables...
        </div>
      ) : tables.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/15 bg-[#161412] px-6 py-16 text-center">
          <h2 className="text-lg font-semibold tracking-tight text-[#f5f0e8]">
            No tables configured yet
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-stone-400">
            Add tables manually or seed our starter 11-table floor plan across
            Window, Main Dining, Patio, and Private zones.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              disabled={seeding}
              onClick={handleSeedStarterTables}
              className="inline-flex items-center gap-2 rounded-xl bg-[#d4a853] px-5 py-2.5 text-sm font-semibold text-[#141210] hover:bg-[#e7c57c] disabled:opacity-60"
            >
              {seeding ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              <span>Seed 11 Starter Tables</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Zone Filter Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <AppTabs
              variant="pills"
              ariaLabel="Filter tables by zone"
              value={zoneFilter}
              onValueChange={setZoneFilter}
              options={[
                { value: 'ALL', label: 'All Zones', badge: tables.length },
                ...zones.map((z) => ({
                  value: z,
                  label: z,
                  badge: tables.filter((t) => t.zone === z).length,
                })),
              ]}
            />

            <div className="text-xs text-stone-400">
              Active capacity:{' '}
              <strong className="text-[#e7c57c]">
                {tables
                  .filter((t) => t.isActive)
                  .reduce((sum, t) => sum + t.capacity, 0)}{' '}
                seats
              </strong>{' '}
              across {tables.filter((t) => t.isActive).length} active tables
            </div>
          </div>

          {/* 2D Spatial Coordinate Preview */}
          <div className="rounded-2xl border border-white/10 bg-[#161412] p-4 shadow-xl sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-xs font-semibold text-[#f5f0e8] sm:text-sm">
                Spatial Floor Map (X/Z Meters)
              </h2>
              <span className="text-[11px] text-stone-500 sm:text-xs">
                Tap a table to edit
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
                North Window Wall (-Z)
              </span>
              <span className="pointer-events-none absolute bottom-2.5 left-1/2 -translate-x-1/2 rounded-full border border-white/10 bg-[#161412]/90 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-stone-400">
                Entrance & Patio (+Z)
              </span>

              {filteredTables.map((t) => {
                const leftPct = Math.max(
                  6,
                  Math.min(94, ((t.position.x + 9) / 18) * 100),
                )
                const topPct = Math.max(
                  14,
                  Math.min(86, ((t.position.z + 6.5) / 13) * 100),
                )
                return (
                  <button
                    key={t._id}
                    type="button"
                    disabled={!isAdmin}
                    onClick={() => {
                      if (!isAdmin) return
                      setEditingTable(t)
                      setShowModal(true)
                    }}
                    title={`${t.tableNumber} (${t.capacity} seats) • (${t.position.x}, ${t.position.z})`}
                    style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 border px-1.5 py-1 text-center transition-all hover:scale-105 sm:px-2.5 sm:py-1.5 ${
                      t.shape === 'round' ? 'rounded-full' : 'rounded-lg'
                    } ${
                      t.isActive
                        ? 'border-[#d4a853]/50 bg-[#1f1c19] text-[#f5f0e8] hover:border-[#d4a853] hover:bg-[#d4a853]/15'
                        : 'border-white/10 bg-white/4 text-stone-500 line-through'
                    }`}
                  >
                    <div className="font-mono text-[10px] font-bold leading-none sm:text-xs">
                      {t.tableNumber}
                    </div>
                    <div className="mt-0.5 text-[9px] text-stone-400 sm:text-[10px]">
                      {t.capacity}p
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Tables List (Mobile Cards + Desktop Table) */}
          <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#161412] shadow-xl">
            {/* Mobile Cards */}
            <div className="divide-y divide-white/8 md:hidden">
              {filteredTables.map((t) => (
                <div key={t._id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-bold text-[#e7c57c]">
                          Table {t.tableNumber}
                        </span>
                        <span className="text-xs text-stone-400">
                          · {t.zone}
                        </span>
                      </div>
                      {t.label && (
                        <div className="mt-0.5 text-xs text-stone-400">
                          {t.label}
                        </div>
                      )}
                    </div>
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        t.isActive
                          ? 'bg-emerald-500/12 text-emerald-300 ring-1 ring-emerald-400/25'
                          : 'bg-white/6 text-stone-400 ring-1 ring-white/10'
                      }`}
                    >
                      {t.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-black/25 px-3 py-2 text-xs text-stone-300">
                    <span>
                      {t.minCapacity === 1
                        ? `Up to ${t.capacity}`
                        : `${t.minCapacity}–${t.capacity}`}{' '}
                      guests
                    </span>
                    <span className="text-stone-600">·</span>
                    <span className="capitalize">{t.shape}</span>
                    <span className="text-stone-600">·</span>
                    <span className="font-mono text-[11px] text-stone-400">
                      ({t.position.x.toFixed(1)}, {t.position.z.toFixed(1)})
                    </span>
                  </div>

                  {isAdmin && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingTable(t)
                          setShowModal(true)
                        }}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-white/4 px-3 py-2 text-xs font-semibold text-stone-200"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggle(t)}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-white/4 px-3 py-2 text-xs font-semibold text-[#e7c57c]"
                      >
                        <Power className="h-3.5 w-3.5" />
                        <span>{t.isActive ? 'Deactivate' : 'Activate'}</span>
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete Table ${t.tableNumber}`}
                        onClick={() => setPendingDelete(t)}
                        className="inline-flex items-center justify-center rounded-xl border border-rose-500/25 bg-rose-500/10 px-3 py-2 text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="min-w-full divide-y divide-white/8 text-left text-sm">
                <thead className="bg-black/25 text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-400">
                  <tr>
                    <th className="px-5 py-3.5">Table</th>
                    <th className="px-5 py-3.5">Zone</th>
                    <th className="px-5 py-3.5">Capacity</th>
                    <th className="px-5 py-3.5">Shape & Size</th>
                    <th className="px-5 py-3.5">3D Coords (X, Z)</th>
                    <th className="px-5 py-3.5">Status</th>
                    {isAdmin && (
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/6">
                  {filteredTables.map((t) => (
                    <tr
                      key={t._id}
                      className="transition-colors hover:bg-white/3"
                    >
                      <td className="px-5 py-4">
                        <div className="font-mono text-sm font-bold text-[#e7c57c]">
                          {t.tableNumber}
                        </div>
                        {t.label && (
                          <div className="text-xs text-stone-400">{t.label}</div>
                        )}
                      </td>
                      <td className="px-5 py-4 text-stone-200">{t.zone}</td>
                      <td className="px-5 py-4">
                        <span className="inline-flex items-center gap-1.5 text-stone-200">
                          <Users className="h-3.5 w-3.5 text-[#d4a853]" />
                          {t.minCapacity === 1
                            ? `Up to ${t.capacity}`
                            : `${t.minCapacity}–${t.capacity}`}{' '}
                          guests
                        </span>
                      </td>
                      <td className="px-5 py-4 capitalize text-stone-400">
                        {t.shape} ({t.dimensions.width}×{t.dimensions.depth}m)
                      </td>
                      <td className="px-5 py-4 font-mono text-xs text-stone-400">
                        ({t.position.x.toFixed(1)}, {t.position.z.toFixed(1)})
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            t.isActive
                              ? 'bg-emerald-500/12 text-emerald-300 ring-1 ring-emerald-400/25'
                              : 'bg-white/6 text-stone-400 ring-1 ring-white/10'
                          }`}
                        >
                          {t.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      {isAdmin && (
                        <td className="px-5 py-4 text-right">
                          <div className="inline-flex items-center gap-1">
                            <AppTooltip content="Edit table & 3D coordinates">
                              <button
                                type="button"
                                aria-label={`Edit Table ${t.tableNumber}`}
                                onClick={() => {
                                  setEditingTable(t)
                                  setShowModal(true)
                                }}
                                className="rounded-lg p-1.5 text-stone-400 hover:bg-white/8 hover:text-[#f5f0e8]"
                              >
                                <Edit3 className="h-4 w-4" />
                              </button>
                            </AppTooltip>
                            <AppTooltip
                              content={
                                t.isActive
                                  ? 'Deactivate table'
                                  : 'Activate table'
                              }
                            >
                              <button
                                type="button"
                                aria-label={
                                  t.isActive
                                    ? `Deactivate Table ${t.tableNumber}`
                                    : `Activate Table ${t.tableNumber}`
                                }
                                onClick={() => handleToggle(t)}
                                className="rounded-lg p-1.5 text-stone-400 hover:bg-white/8 hover:text-[#e7c57c]"
                              >
                                <Power className="h-4 w-4" />
                              </button>
                            </AppTooltip>
                            <AppTooltip content="Delete table">
                              <button
                                type="button"
                                aria-label={`Delete Table ${t.tableNumber}`}
                                onClick={() => setPendingDelete(t)}
                                className="rounded-lg p-1.5 text-stone-400 hover:bg-rose-500/15 hover:text-rose-300"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </AppTooltip>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {showModal && (
        <TableFormModal
          initialTable={editingTable}
          onClose={() => {
            setShowModal(false)
            setEditingTable(null)
          }}
          onSubmit={handleSaveTable}
        />
      )}

      <ConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null)
        }}
        title={
          pendingDelete
            ? `Delete Table ${pendingDelete.tableNumber}?`
            : 'Delete Table?'
        }
        description="This permanently removes the table from your floor plan. Tables with existing reservation history cannot be deleted and should be deactivated instead."
        confirmLabel="Delete Table"
        destructive
        busy={deleting}
        onConfirm={handleConfirmDelete}
      />
    </AdminShell>
  )
}
