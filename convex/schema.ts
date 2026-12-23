import { defineSchema, defineTable } from 'convex/server'
import { v } from 'convex/values'

export const reservationStatusValidator = v.union(
  v.literal('pending'),
  v.literal('confirmed'),
  v.literal('rejected'),
  v.literal('cancelled'),
  v.literal('completed'),
  v.literal('no-show'),
)

export const tableShapeValidator = v.union(
  v.literal('round'),
  v.literal('rectangular'),
  v.literal('square'),
)

export const staffRoleValidator = v.union(
  v.literal('admin'),
  v.literal('staff'),
)

export const reservationSourceValidator = v.union(
  v.literal('online'),
  v.literal('walk-in'),
)

export default defineSchema({
  users: defineTable({
    name: v.string(),
    email: v.string(),
    passwordHash: v.string(),
    role: staffRoleValidator,
    isActive: v.boolean(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index('by_email', ['email'])
    .index('by_role', ['role']),

  sessions: defineTable({
    userId: v.id('users'),
    tokenHash: v.string(),
    expiresAt: v.number(),
    createdAt: v.number(),
  })
    .index('by_tokenHash', ['tokenHash'])
    .index('by_userId', ['userId']),

  loginAttempts: defineTable({
    email: v.string(),
    failedCount: v.number(),
    lockedUntil: v.optional(v.number()),
    updatedAt: v.number(),
  }).index('by_email', ['email']),

  restaurantSettings: defineTable({
    restaurantName: v.string(),
    timezone: v.string(),
    openTimeMinutes: v.number(),
    closeTimeMinutes: v.number(),
    slotIntervalMinutes: v.number(),
    defaultDurationMinutes: v.number(),
    bufferMinutes: v.number(),
    maxAdvanceDays: v.number(),
    minNoticeMinutes: v.number(),
    requireEmail: v.boolean(),
    autoConfirmOnline: v.boolean(),
    updatedAt: v.number(),
  }),

  tables: defineTable({
    tableNumber: v.string(),
    label: v.optional(v.string()),
    capacity: v.number(),
    minCapacity: v.number(),
    shape: tableShapeValidator,
    position: v.object({
      x: v.number(),
      y: v.number(),
      z: v.number(),
    }),
    rotation: v.object({
      x: v.number(),
      y: v.number(),
      z: v.number(),
    }),
    dimensions: v.object({
      width: v.number(),
      depth: v.number(),
    }),
    zone: v.string(),
    isActive: v.boolean(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index('by_tableNumber', ['tableNumber'])
    .index('by_isActive', ['isActive'])
    .index('by_zone_isActive', ['zone', 'isActive']),

  reservations: defineTable({
    bookingReference: v.string(),
    customerName: v.string(),
    customerEmail: v.optional(v.string()),
    customerPhone: v.string(),
    tableId: v.id('tables'),
    guestCount: v.number(),
    reservationDate: v.string(),
    startTime: v.number(),
    endTime: v.number(),
    status: reservationStatusValidator,
    source: reservationSourceValidator,
    notes: v.optional(v.string()),
    privacyConsentAt: v.optional(v.number()),
    createdByUserId: v.optional(v.id('users')),
    updatedByUserId: v.optional(v.id('users')),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index('by_bookingReference', ['bookingReference'])
    .index('by_table_startTime', ['tableId', 'startTime'])
    .index('by_date_status', ['reservationDate', 'status'])
    .index('by_date_startTime', ['reservationDate', 'startTime'])
    .index('by_status_startTime', ['status', 'startTime']),
})
