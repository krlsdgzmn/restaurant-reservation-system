import { mutation, query } from './_generated/server'
import { v } from 'convex/values'
import type { Id } from './_generated/dataModel'
import type { MutationCtx } from './_generated/server'
import { reservationStatusValidator } from './schema'
import { requireStaff } from './lib/authz'
import { generateBookingReference } from './lib/bookingRef'
import { getEffectiveSettings } from './settings'
import {
  OVERLAP_LOOKBACK_MS,
  parseDateParts,
  zonedDateTimeToUtcMs,
} from './lib/time'
import {
  ALLOWED_STATUS_TRANSITIONS,
  canTransitionStatus,
  hasTimeOverlap,
  isBlockingStatus,
  normalizeAndValidateCustomerInput,
  throwAppError,
  validateReservationSlot,
  type ReservationStatus,
} from './lib/validation'

async function generateUniqueBookingReference(
  ctx: MutationCtx,
  reservationDate: string,
): Promise<string> {
  for (let attempt = 0; attempt < 6; attempt++) {
    const candidate = generateBookingReference(reservationDate)
    const existing = await ctx.db
      .query('reservations')
      .withIndex('by_bookingReference', (q) =>
        q.eq('bookingReference', candidate),
      )
      .unique()
    if (!existing) {
      return candidate
    }
  }
  throwAppError(
    'CONFLICT',
    'Could not generate a unique booking reference. Please try again.',
  )
}

/**
 * Core transactional booking routine.
 *
 * CRITICAL INVARIANT:
 * Table validation, overlapping-reservation query, and document insertion ALL
 * execute within the same Convex mutation. Convex guarantees serializable ACID
 * isolation via Optimistic Concurrency Control (OCC): if two concurrent mutations
 * attempt to book the same table for overlapping intervals, Convex detects the
 * read-set conflict on `by_table_startTime` and automatically retries the second
 * mutation, which then observes the committed booking and fails with TABLE_UNAVAILABLE.
 */
async function createValidatedReservation(
  ctx: MutationCtx,
  params: {
    tableId: Id<'tables'>
    customerName: string
    customerPhone: string
    customerEmail?: string
    guestCount: number
    reservationDate: string
    slotTimeMinutes: number
    notes?: string
    source: 'online' | 'walk-in'
    privacyConsentAt?: number
    createdByUserId?: Id<'users'>
    durationMinutesOverride?: number
  },
) {
  const settings = await getEffectiveSettings(ctx)
  const now = Date.now()
  const isWalkIn = params.source === 'walk-in'

  // 1. Validate customer fields
  const customer = normalizeAndValidateCustomerInput({
    customerName: params.customerName,
    customerPhone: params.customerPhone,
    customerEmail: params.customerEmail,
    notes: params.notes,
    requireEmail: isWalkIn ? false : settings.requireEmail,
  })

  // 2. Validate guest count
  if (!Number.isInteger(params.guestCount) || params.guestCount < 1) {
    throwAppError(
      'VALIDATION_ERROR',
      'Number of guests must be at least 1.',
    )
  }

  // 3. Re-read table inside the transaction to guard against mid-checkout deactivation or capacity edits
  const table = await ctx.db.get(params.tableId)
  if (!table) {
    throwAppError('NOT_FOUND', 'The selected table does not exist.')
  }
  if (!table.isActive) {
    throwAppError(
      'TABLE_INACTIVE',
      `Table ${table.tableNumber} is currently unavailable for reservations.`,
    )
  }
  if (params.guestCount > table.capacity) {
    throwAppError(
      'CAPACITY_EXCEEDED',
      `Table ${table.tableNumber} accommodates up to ${table.capacity} guests. Please choose a larger table.`,
    )
  }
  if (params.guestCount < table.minCapacity) {
    throwAppError(
      'CAPACITY_EXCEEDED',
      `Table ${table.tableNumber} requires a minimum of ${table.minCapacity} guests.`,
    )
  }

  // 4. Validate date & time slot in explicit restaurant timezone
  const { startTime, endTime } = validateReservationSlot({
    reservationDate: params.reservationDate,
    slotTimeMinutes: params.slotTimeMinutes,
    config: settings,
    nowMs: now,
    isWalkIn,
    durationMinutesOverride: params.durationMinutesOverride,
  })

  // 5. Query potentially overlapping reservations on this table via tight index range.
  //    Any reservation starting before `endTime` within the lookback window could overlap.
  const candidates = await ctx.db
    .query('reservations')
    .withIndex('by_table_startTime', (q) =>
      q
        .eq('tableId', params.tableId)
        .gte('startTime', startTime - OVERLAP_LOOKBACK_MS)
        .lt('startTime', endTime),
    )
    .collect()

  // 6. Enforce exact overlap condition:
  //    existing_start < requested_end && existing_end > requested_start
  const conflict = candidates.find(
    (existing) =>
      isBlockingStatus(existing.status) &&
      hasTimeOverlap(existing.startTime, existing.endTime, startTime, endTime),
  )

  if (conflict) {
    throwAppError(
      'TABLE_UNAVAILABLE',
      `Table ${table.tableNumber} has already been reserved for this time slot. Please select another table or time.`,
    )
  }

  // 7. Insert atomically inside the same mutation
  const bookingReference = await generateUniqueBookingReference(
    ctx,
    params.reservationDate,
  )
  const initialStatus: ReservationStatus =
    isWalkIn || settings.autoConfirmOnline ? 'confirmed' : 'pending'

  const reservationId = await ctx.db.insert('reservations', {
    bookingReference,
    customerName: customer.customerName,
    customerEmail: customer.customerEmail,
    customerPhone: customer.customerPhone,
    tableId: params.tableId,
    guestCount: params.guestCount,
    reservationDate: params.reservationDate,
    startTime,
    endTime,
    status: initialStatus,
    source: params.source,
    notes: customer.notes,
    privacyConsentAt: params.privacyConsentAt,
    createdByUserId: params.createdByUserId,
    updatedByUserId: params.createdByUserId,
    createdAt: now,
    updatedAt: now,
  })

  return {
    reservationId,
    bookingReference,
    status: initialStatus,
    tableNumber: table.tableNumber,
    tableLabel: table.label,
    zone: table.zone,
    guestCount: params.guestCount,
    reservationDate: params.reservationDate,
    startTime,
    endTime,
    timezone: settings.timezone,
  }
}

/**
 * Public guest reservation mutation.
 * Requires explicit RA 10173 privacy consent and returns only confirmation details.
 */
export const createCustomerReservation = mutation({
  args: {
    tableId: v.id('tables'),
    customerName: v.string(),
    customerPhone: v.string(),
    customerEmail: v.optional(v.string()),
    guestCount: v.number(),
    reservationDate: v.string(),
    slotTimeMinutes: v.number(),
    notes: v.optional(v.string()),
    privacyConsentAccepted: v.boolean(),
  },
  handler: async (ctx, args) => {
    if (!args.privacyConsentAccepted) {
      throwAppError(
        'VALIDATION_ERROR',
        'Please acknowledge the Data Privacy Notice before submitting your reservation.',
      )
    }

    const result = await createValidatedReservation(ctx, {
      tableId: args.tableId,
      customerName: args.customerName,
      customerPhone: args.customerPhone,
      customerEmail: args.customerEmail,
      guestCount: args.guestCount,
      reservationDate: args.reservationDate,
      slotTimeMinutes: args.slotTimeMinutes,
      notes: args.notes,
      source: 'online',
      privacyConsentAt: Date.now(),
    })

    // Return minimal public confirmation payload
    return {
      bookingReference: result.bookingReference,
      status: result.status,
      tableNumber: result.tableNumber,
      tableLabel: result.tableLabel,
      zone: result.zone,
      guestCount: result.guestCount,
      reservationDate: result.reservationDate,
      startTime: result.startTime,
      endTime: result.endTime,
      timezone: result.timezone,
    }
  },
})

/**
 * Protected staff mutation for manually creating walk-in or phone reservations.
 * Uses the exact same overlap validation engine so staff cannot double-book a table.
 */
export const createWalkInReservation = mutation({
  args: {
    sessionToken: v.string(),
    tableId: v.id('tables'),
    customerName: v.string(),
    customerPhone: v.string(),
    customerEmail: v.optional(v.string()),
    guestCount: v.number(),
    reservationDate: v.string(),
    slotTimeMinutes: v.number(),
    durationMinutes: v.optional(v.number()),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const staff = await requireStaff(ctx, args.sessionToken)

    return await createValidatedReservation(ctx, {
      tableId: args.tableId,
      customerName: args.customerName,
      customerPhone: args.customerPhone,
      customerEmail: args.customerEmail,
      guestCount: args.guestCount,
      reservationDate: args.reservationDate,
      slotTimeMinutes: args.slotTimeMinutes,
      notes: args.notes,
      source: 'walk-in',
      createdByUserId: staff._id,
      durationMinutesOverride: args.durationMinutes,
    })
  },
})

export const adminListReservations = query({
  args: {
    sessionToken: v.string(),
    reservationDate: v.optional(v.string()),
    status: v.optional(reservationStatusValidator),
    search: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireStaff(ctx, args.sessionToken)
    const settings = await getEffectiveSettings(ctx)

    let records
    if (args.reservationDate && args.status) {
      records = await ctx.db
        .query('reservations')
        .withIndex('by_date_status', (q) =>
          q
            .eq('reservationDate', args.reservationDate!)
            .eq('status', args.status!),
        )
        .collect()
    } else if (args.reservationDate) {
      records = await ctx.db
        .query('reservations')
        .withIndex('by_date_startTime', (q) =>
          q.eq('reservationDate', args.reservationDate!),
        )
        .collect()
    } else if (args.status) {
      records = await ctx.db
        .query('reservations')
        .withIndex('by_status_startTime', (q) => q.eq('status', args.status!))
        .collect()
    } else {
      records = await ctx.db.query('reservations').order('desc').take(250)
    }

    // Load tables map once for joining table numbers & zones
    const allTables = await ctx.db.query('tables').collect()
    const tableMap = new Map(allTables.map((t) => [t._id, t]))

    const searchTerm = args.search?.trim().toLowerCase() ?? ''

    const enriched = records
      .map((res) => {
        const table = tableMap.get(res.tableId)
        return {
          ...res,
          tableNumber: table?.tableNumber ?? 'Unknown',
          tableZone: table?.zone ?? 'Unknown',
          tableCapacity: table?.capacity ?? 0,
          allowedNextStatuses: ALLOWED_STATUS_TRANSITIONS[res.status],
        }
      })
      .filter((item) => {
        if (!searchTerm) return true
        return (
          item.bookingReference.toLowerCase().includes(searchTerm) ||
          item.customerName.toLowerCase().includes(searchTerm) ||
          item.customerPhone.toLowerCase().includes(searchTerm) ||
          (item.customerEmail?.toLowerCase().includes(searchTerm) ?? false) ||
          item.tableNumber.toLowerCase().includes(searchTerm)
        )
      })
      .sort((a, b) => a.startTime - b.startTime)

    // Compute counts across all statuses for the selected date (or overall snapshot)
    const countSource = args.reservationDate
      ? await ctx.db
          .query('reservations')
          .withIndex('by_date_startTime', (q) =>
            q.eq('reservationDate', args.reservationDate!),
          )
          .collect()
      : await ctx.db.query('reservations').order('desc').take(250)

    const counts: Record<ReservationStatus | 'all', number> = {
      all: countSource.length,
      pending: 0,
      confirmed: 0,
      rejected: 0,
      cancelled: 0,
      completed: 0,
      'no-show': 0,
    }
    let expectedGuests = 0
    for (const r of countSource) {
      counts[r.status]++
      if (r.status === 'pending' || r.status === 'confirmed') {
        expectedGuests += r.guestCount
      }
    }

    return {
      reservations: enriched,
      counts,
      expectedGuests,
      timezone: settings.timezone,
    }
  },
})

export const adminGetReservationById = query({
  args: {
    sessionToken: v.string(),
    reservationId: v.id('reservations'),
  },
  handler: async (ctx, args) => {
    await requireStaff(ctx, args.sessionToken)
    const reservation = await ctx.db.get(args.reservationId)
    if (!reservation) {
      return null
    }
    const table = await ctx.db.get(reservation.tableId)
    const settings = await getEffectiveSettings(ctx)
    return {
      ...reservation,
      tableNumber: table?.tableNumber ?? 'Unknown',
      tableZone: table?.zone ?? 'Unknown',
      tableCapacity: table?.capacity ?? 0,
      allowedNextStatuses: ALLOWED_STATUS_TRANSITIONS[reservation.status],
      timezone: settings.timezone,
    }
  },
})

export const adminUpdateReservationStatus = mutation({
  args: {
    sessionToken: v.string(),
    reservationId: v.id('reservations'),
    nextStatus: reservationStatusValidator,
    staffNotes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const staff = await requireStaff(ctx, args.sessionToken)
    const reservation = await ctx.db.get(args.reservationId)
    if (!reservation) {
      throwAppError('NOT_FOUND', 'Reservation not found.')
    }

    if (reservation.status === args.nextStatus) {
      return {
        reservationId: args.reservationId,
        status: reservation.status,
      }
    }

    if (!canTransitionStatus(reservation.status, args.nextStatus)) {
      throwAppError(
        'INVALID_TRANSITION',
        `Cannot change reservation status from "${reservation.status}" to "${args.nextStatus}".`,
      )
    }

    const patch: {
      status: ReservationStatus
      updatedByUserId: Id<'users'>
      updatedAt: number
      notes?: string
    } = {
      status: args.nextStatus,
      updatedByUserId: staff._id,
      updatedAt: Date.now(),
    }

    if (args.staffNotes !== undefined) {
      const trimmed = args.staffNotes.trim()
      if (trimmed.length > 400) {
        throwAppError(
          'VALIDATION_ERROR',
          'Notes must be 400 characters or fewer.',
        )
      }
      patch.notes = trimmed || undefined
    }

    await ctx.db.patch(args.reservationId, patch)
    return {
      reservationId: args.reservationId,
      status: args.nextStatus,
    }
  },
})

/**
 * Staff-only live table availability overview for a chosen date and slot,
 * including which reservation currently occupies each table.
 */
export const adminGetTableAvailabilityOverview = query({
  args: {
    sessionToken: v.string(),
    reservationDate: v.string(),
    slotTimeMinutes: v.number(),
  },
  handler: async (ctx, args) => {
    await requireStaff(ctx, args.sessionToken)
    const settings = await getEffectiveSettings(ctx)

    if (!parseDateParts(args.reservationDate)) {
      return { tables: [], timezone: settings.timezone }
    }

    const requestedStart = zonedDateTimeToUtcMs(
      args.reservationDate,
      args.slotTimeMinutes,
      settings.timezone,
    )
    const requestedEnd =
      requestedStart +
      (settings.defaultDurationMinutes + settings.bufferMinutes) * 60_000

    const allTables = await ctx.db.query('tables').collect()
    const sorted = allTables.sort((a, b) =>
      a.tableNumber.localeCompare(b.tableNumber, undefined, { numeric: true }),
    )

    const overview = await Promise.all(
      sorted.map(async (table) => {
        const candidates = await ctx.db
          .query('reservations')
          .withIndex('by_table_startTime', (q) =>
            q
              .eq('tableId', table._id)
              .gte('startTime', requestedStart - OVERLAP_LOOKBACK_MS)
              .lt('startTime', requestedEnd),
          )
          .collect()

        const blocking = candidates.find(
          (res) =>
            isBlockingStatus(res.status) &&
            hasTimeOverlap(
              res.startTime,
              res.endTime,
              requestedStart,
              requestedEnd,
            ),
        )

        return {
          _id: table._id,
          tableNumber: table.tableNumber,
          label: table.label,
          capacity: table.capacity,
          minCapacity: table.minCapacity,
          zone: table.zone,
          isActive: table.isActive,
          isOccupied: Boolean(blocking),
          currentReservation: blocking
            ? {
                _id: blocking._id,
                bookingReference: blocking.bookingReference,
                customerName: blocking.customerName,
                guestCount: blocking.guestCount,
                status: blocking.status,
                startTime: blocking.startTime,
                endTime: blocking.endTime,
              }
            : null,
        }
      }),
    )

    return {
      tables: overview,
      timezone: settings.timezone,
    }
  },
})
