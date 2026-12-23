import { internalMutation, mutation } from './_generated/server'
import { v } from 'convex/values'
import { requireAdmin } from './lib/authz'
import { DEFAULT_SETTINGS } from './lib/time'

const SAMPLE_FLOOR_PLAN_TABLES = [
  // Window Zone (along North glass wall, z = -4.2)
  {
    tableNumber: 'W1',
    label: 'Window Two-Top',
    capacity: 2,
    minCapacity: 1,
    shape: 'round' as const,
    position: { x: -5.2, y: 0, z: -4.1 },
    rotation: { x: 0, y: 0, z: 0 },
    dimensions: { width: 1.15, depth: 1.15 },
    zone: 'Window',
  },
  {
    tableNumber: 'W2',
    label: 'Window Alcove',
    capacity: 2,
    minCapacity: 1,
    shape: 'round' as const,
    position: { x: -2.0, y: 0, z: -4.1 },
    rotation: { x: 0, y: 0, z: 0 },
    dimensions: { width: 1.15, depth: 1.15 },
    zone: 'Window',
  },
  {
    tableNumber: 'W3',
    label: 'Sunset Corner',
    capacity: 4,
    minCapacity: 2,
    shape: 'square' as const,
    position: { x: 1.4, y: 0, z: -4.1 },
    rotation: { x: 0, y: 0, z: 0 },
    dimensions: { width: 1.35, depth: 1.35 },
    zone: 'Window',
  },
  {
    tableNumber: 'W4',
    label: 'East Window Booth',
    capacity: 4,
    minCapacity: 2,
    shape: 'square' as const,
    position: { x: 4.8, y: 0, z: -4.1 },
    rotation: { x: 0, y: 0, z: 0 },
    dimensions: { width: 1.35, depth: 1.35 },
    zone: 'Window',
  },

  // Main Dining Hall (center floor)
  {
    tableNumber: 'T1',
    label: 'Center Dining 1',
    capacity: 4,
    minCapacity: 1,
    shape: 'rectangular' as const,
    position: { x: -4.5, y: 0, z: -0.6 },
    rotation: { x: 0, y: 0, z: 0 },
    dimensions: { width: 1.7, depth: 1.1 },
    zone: 'Main Dining',
  },
  {
    tableNumber: 'T2',
    label: 'Center Dining 2',
    capacity: 4,
    minCapacity: 1,
    shape: 'rectangular' as const,
    position: { x: -1.1, y: 0, z: -0.6 },
    rotation: { x: 0, y: 0, z: 0 },
    dimensions: { width: 1.7, depth: 1.1 },
    zone: 'Main Dining',
  },
  {
    tableNumber: 'T3',
    label: 'Chef Table View',
    capacity: 6,
    minCapacity: 3,
    shape: 'rectangular' as const,
    position: { x: 2.8, y: 0, z: -0.6 },
    rotation: { x: 0, y: 0, z: 0 },
    dimensions: { width: 2.4, depth: 1.15 },
    zone: 'Main Dining',
  },
  {
    tableNumber: 'T4',
    label: 'Family Gathering',
    capacity: 6,
    minCapacity: 3,
    shape: 'rectangular' as const,
    position: { x: -3.2, y: 0, z: 2.8 },
    rotation: { x: 0, y: 0, z: 0 },
    dimensions: { width: 2.4, depth: 1.15 },
    zone: 'Main Dining',
  },

  // Garden Patio (South-East)
  {
    tableNumber: 'P1',
    label: 'Courtyard Round',
    capacity: 4,
    minCapacity: 1,
    shape: 'round' as const,
    position: { x: 1.2, y: 0, z: 3.1 },
    rotation: { x: 0, y: 0, z: 0 },
    dimensions: { width: 1.45, depth: 1.45 },
    zone: 'Patio',
  },
  {
    tableNumber: 'P2',
    label: 'Lantern Table',
    capacity: 2,
    minCapacity: 1,
    shape: 'round' as const,
    position: { x: 4.5, y: 0, z: 3.1 },
    rotation: { x: 0, y: 0, z: 0 },
    dimensions: { width: 1.15, depth: 1.15 },
    zone: 'Patio',
  },

  // Private Lounge (East Wing)
  {
    tableNumber: 'V1',
    label: 'Private Dining Salon',
    capacity: 8,
    minCapacity: 4,
    shape: 'rectangular' as const,
    position: { x: 6.8, y: 0, z: -0.4 },
    rotation: { x: 0, y: Math.PI / 2, z: 0 },
    dimensions: { width: 3.1, depth: 1.3 },
    zone: 'Private',
  },
]

/**
 * Idempotent initial seed for restaurant settings and floor plan tables.
 * Once at least one staff account exists, administrator authentication is
 * strictly required to invoke this mutation.
 */
export const seedInitialRestaurantData = mutation({
  args: {
    sessionToken: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const existingUsers = await ctx.db.query('users').first()
    if (existingUsers) {
      await requireAdmin(ctx, args.sessionToken)
    }

    const now = Date.now()
    let settingsCreated = false
    let tablesCreated = 0

    const existingSettings = await ctx.db.query('restaurantSettings').first()
    if (!existingSettings) {
      await ctx.db.insert('restaurantSettings', {
        ...DEFAULT_SETTINGS,
        updatedAt: now,
      })
      settingsCreated = true
    }

    const existingTables = await ctx.db.query('tables').first()
    if (!existingTables) {
      for (const t of SAMPLE_FLOOR_PLAN_TABLES) {
        await ctx.db.insert('tables', {
          ...t,
          isActive: true,
          createdAt: now,
          updatedAt: now,
        })
        tablesCreated++
      }
    }

    return {
      settingsCreated,
      tablesCreated,
    }
  },
})

/**
 * CLI-only internal mutation to reset restaurant settings (e.g., restaurantName)
 * to DEFAULT_SETTINGS without wiping reservations or staff accounts.
 * Run via: `bunx convex run seed:resetDefaultSettings`
 */
export const resetDefaultSettings = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now()
    const existing = await ctx.db.query('restaurantSettings').first()
    if (existing) {
      await ctx.db.patch(existing._id, {
        ...DEFAULT_SETTINGS,
        updatedAt: now,
      })
      return { updated: true, restaurantName: DEFAULT_SETTINGS.restaurantName }
    }
    await ctx.db.insert('restaurantSettings', {
      ...DEFAULT_SETTINGS,
      updatedAt: now,
    })
    return { updated: false, created: true, restaurantName: DEFAULT_SETTINGS.restaurantName }
  },
})
