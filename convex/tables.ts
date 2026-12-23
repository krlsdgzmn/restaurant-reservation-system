import { mutation, query } from './_generated/server'
import { v } from 'convex/values'
import { tableShapeValidator } from './schema'
import { requireAdmin, requireStaff } from './lib/authz'
import { getEffectiveSettings } from './settings'
import {
  OVERLAP_LOOKBACK_MS,
  parseDateParts,
  zonedDateTimeToUtcMs,
} from './lib/time'
import {
  hasTimeOverlap,
  isBlockingStatus,
  throwAppError,
  validateTableFields,
} from './lib/validation'

export type TableAvailabilityStatus =
  | 'available'
  | 'unavailable'
  | 'capacity_mismatch'

/**
 * Public availability query for customers.
 * PRIVACY GUARANTEE (RA 10173): Never returns customer names, phone numbers,
 * emails, or reservation documents—only geometric table metadata and a boolean/enum
 * availability status computed server-side.
 */
export const getAvailabilityForSlot = query({
  args: {
    reservationDate: v.string(),
    slotTimeMinutes: v.number(),
    guestCount: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const settings = await getEffectiveSettings(ctx)
    const activeTables = await ctx.db
      .query('tables')
      .withIndex('by_isActive', (q) => q.eq('isActive', true))
      .collect()

    const sortedTables = activeTables.sort((a, b) =>
      a.tableNumber.localeCompare(b.tableNumber, undefined, { numeric: true }),
    )

    if (!parseDateParts(args.reservationDate)) {
      return {
        tables: [],
        slotStartTime: null,
        slotEndTime: null,
        timezone: settings.timezone,
      }
    }

    const requestedStart = zonedDateTimeToUtcMs(
      args.reservationDate,
      args.slotTimeMinutes,
      settings.timezone,
    )
    const requestedEnd =
      requestedStart +
      (settings.defaultDurationMinutes + settings.bufferMinutes) * 60_000

    // Query overlapping candidates per active table using the targeted index.
    // This handles midnight-crossing bookings cleanly and stays fast for restaurant scale.
    const unavailableTableIds = new Set<string>()
    await Promise.all(
      sortedTables.map(async (table) => {
        const candidates = await ctx.db
          .query('reservations')
          .withIndex('by_table_startTime', (q) =>
            q
              .eq('tableId', table._id)
              .gte('startTime', requestedStart - OVERLAP_LOOKBACK_MS)
              .lt('startTime', requestedEnd),
          )
          .collect()

        const blocked = candidates.some(
          (res) =>
            isBlockingStatus(res.status) &&
            hasTimeOverlap(
              res.startTime,
              res.endTime,
              requestedStart,
              requestedEnd,
            ),
        )
        if (blocked) {
          unavailableTableIds.add(table._id)
        }
      }),
    )

    const guestCount = args.guestCount

    const tables = sortedTables.map((table) => {
      let availabilityStatus: TableAvailabilityStatus = 'available'
      if (unavailableTableIds.has(table._id)) {
        availabilityStatus = 'unavailable'
      } else if (
        guestCount !== undefined &&
        (guestCount > table.capacity || guestCount < table.minCapacity)
      ) {
        availabilityStatus = 'capacity_mismatch'
      }

      return {
        _id: table._id,
        tableNumber: table.tableNumber,
        label: table.label,
        capacity: table.capacity,
        minCapacity: table.minCapacity,
        shape: table.shape,
        position: table.position,
        rotation: table.rotation,
        dimensions: table.dimensions,
        zone: table.zone,
        availabilityStatus,
      }
    })

    return {
      tables,
      slotStartTime: requestedStart,
      slotEndTime: requestedEnd,
      timezone: settings.timezone,
    }
  },
})

export const adminListTables = query({
  args: {
    sessionToken: v.string(),
  },
  handler: async (ctx, args) => {
    await requireStaff(ctx, args.sessionToken)
    const allTables = await ctx.db.query('tables').collect()
    return allTables.sort((a, b) =>
      a.tableNumber.localeCompare(b.tableNumber, undefined, { numeric: true }),
    )
  },
})

export const createTable = mutation({
  args: {
    sessionToken: v.string(),
    tableNumber: v.string(),
    label: v.optional(v.string()),
    capacity: v.number(),
    minCapacity: v.number(),
    shape: tableShapeValidator,
    position: v.object({ x: v.number(), y: v.number(), z: v.number() }),
    rotation: v.object({ x: v.number(), y: v.number(), z: v.number() }),
    dimensions: v.object({ width: v.number(), depth: v.number() }),
    zone: v.string(),
    isActive: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx, args.sessionToken)
    const validated = validateTableFields(args)

    const existing = await ctx.db
      .query('tables')
      .withIndex('by_tableNumber', (q) =>
        q.eq('tableNumber', validated.tableNumber),
      )
      .unique()

    if (existing) {
      throwAppError(
        'CONFLICT',
        `Table ${validated.tableNumber} already exists. Table numbers must be unique.`,
      )
    }

    const now = Date.now()
    return await ctx.db.insert('tables', {
      ...validated,
      isActive: args.isActive ?? true,
      createdAt: now,
      updatedAt: now,
    })
  },
})

export const updateTable = mutation({
  args: {
    sessionToken: v.string(),
    tableId: v.id('tables'),
    tableNumber: v.string(),
    label: v.optional(v.string()),
    capacity: v.number(),
    minCapacity: v.number(),
    shape: tableShapeValidator,
    position: v.object({ x: v.number(), y: v.number(), z: v.number() }),
    rotation: v.object({ x: v.number(), y: v.number(), z: v.number() }),
    dimensions: v.object({ width: v.number(), depth: v.number() }),
    zone: v.string(),
    isActive: v.boolean(),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx, args.sessionToken)
    const current = await ctx.db.get(args.tableId)
    if (!current) {
      throwAppError('NOT_FOUND', 'Table not found.')
    }

    const validated = validateTableFields(args)

    if (validated.tableNumber !== current.tableNumber) {
      const duplicate = await ctx.db
        .query('tables')
        .withIndex('by_tableNumber', (q) =>
          q.eq('tableNumber', validated.tableNumber),
        )
        .unique()

      if (duplicate) {
        throwAppError(
          'CONFLICT',
          `Table ${validated.tableNumber} already exists. Table numbers must be unique.`,
        )
      }
    }

    await ctx.db.patch(args.tableId, {
      ...validated,
      isActive: args.isActive,
      updatedAt: Date.now(),
    })

    return args.tableId
  },
})

export const toggleTableActive = mutation({
  args: {
    sessionToken: v.string(),
    tableId: v.id('tables'),
    isActive: v.boolean(),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx, args.sessionToken)
    const current = await ctx.db.get(args.tableId)
    if (!current) {
      throwAppError('NOT_FOUND', 'Table not found.')
    }
    await ctx.db.patch(args.tableId, {
      isActive: args.isActive,
      updatedAt: Date.now(),
    })
    return { tableId: args.tableId, isActive: args.isActive }
  },
})

export const deleteTable = mutation({
  args: {
    sessionToken: v.string(),
    tableId: v.id('tables'),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx, args.sessionToken)
    const current = await ctx.db.get(args.tableId)
    if (!current) {
      throwAppError('NOT_FOUND', 'Table not found.')
    }

    const existingReservations = await ctx.db
      .query('reservations')
      .withIndex('by_table_startTime', (q) => q.eq('tableId', args.tableId))
      .first()

    if (existingReservations) {
      throwAppError(
        'CONFLICT',
        'This table has reservation history and cannot be permanently deleted. Deactivate it instead to remove it from future bookings.',
      )
    }

    await ctx.db.delete(args.tableId)
    return { deleted: true }
  },
})
