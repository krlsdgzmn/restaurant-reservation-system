import { mutation, query } from './_generated/server'
import { v } from 'convex/values'
import { requireAdmin } from './lib/authz'
import { DEFAULT_SETTINGS, generateValidSlots } from './lib/time'
import { throwAppError } from './lib/validation'
import type { MutationCtx, QueryCtx } from './_generated/server'

export async function getEffectiveSettings(ctx: QueryCtx | MutationCtx) {
  const existing = await ctx.db.query('restaurantSettings').first()
  if (existing) {
    return existing
  }
  return {
    ...DEFAULT_SETTINGS,
    updatedAt: 0,
  }
}

export const getPublicBookingConfig = query({
  args: {},
  handler: async (ctx) => {
    const settings = await getEffectiveSettings(ctx)
    const validSlots = generateValidSlots(settings)
    return {
      restaurantName: settings.restaurantName,
      timezone: settings.timezone,
      openTimeMinutes: settings.openTimeMinutes,
      closeTimeMinutes: settings.closeTimeMinutes,
      slotIntervalMinutes: settings.slotIntervalMinutes,
      defaultDurationMinutes: settings.defaultDurationMinutes,
      bufferMinutes: settings.bufferMinutes,
      maxAdvanceDays: settings.maxAdvanceDays,
      minNoticeMinutes: settings.minNoticeMinutes,
      requireEmail: settings.requireEmail,
      autoConfirmOnline: settings.autoConfirmOnline,
      validSlots,
    }
  },
})

export const updateSettings = mutation({
  args: {
    sessionToken: v.string(),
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
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx, args.sessionToken)

    const restaurantName = args.restaurantName.trim()
    if (restaurantName.length < 2 || restaurantName.length > 80) {
      throwAppError(
        'VALIDATION_ERROR',
        'Restaurant name must be between 2 and 80 characters.',
      )
    }

    // Validate IANA timezone
    try {
      new Intl.DateTimeFormat('en-US', { timeZone: args.timezone }).format(
        new Date(),
      )
    } catch {
      throwAppError('VALIDATION_ERROR', 'Invalid IANA timezone identifier.')
    }

    if (
      args.openTimeMinutes < 0 ||
      args.closeTimeMinutes > 24 * 60 ||
      args.openTimeMinutes >= args.closeTimeMinutes
    ) {
      throwAppError(
        'VALIDATION_ERROR',
        'Opening time must be earlier than closing time.',
      )
    }

    if (args.slotIntervalMinutes < 15 || args.slotIntervalMinutes > 120) {
      throwAppError(
        'VALIDATION_ERROR',
        'Slot interval must be between 15 and 120 minutes.',
      )
    }

    if (
      args.defaultDurationMinutes < 30 ||
      args.defaultDurationMinutes > 360
    ) {
      throwAppError(
        'VALIDATION_ERROR',
        'Default dining duration must be between 30 and 360 minutes.',
      )
    }

    if (args.bufferMinutes < 0 || args.bufferMinutes > 60) {
      throwAppError(
        'VALIDATION_ERROR',
        'Turnover buffer must be between 0 and 60 minutes.',
      )
    }

    const payload = {
      restaurantName,
      timezone: args.timezone,
      openTimeMinutes: args.openTimeMinutes,
      closeTimeMinutes: args.closeTimeMinutes,
      slotIntervalMinutes: args.slotIntervalMinutes,
      defaultDurationMinutes: args.defaultDurationMinutes,
      bufferMinutes: args.bufferMinutes,
      maxAdvanceDays: Math.max(1, Math.min(365, Math.round(args.maxAdvanceDays))),
      minNoticeMinutes: Math.max(
        0,
        Math.min(7 * 24 * 60, Math.round(args.minNoticeMinutes)),
      ),
      requireEmail: args.requireEmail,
      autoConfirmOnline: args.autoConfirmOnline,
      updatedAt: Date.now(),
    }

    const existing = await ctx.db.query('restaurantSettings').first()
    if (existing) {
      await ctx.db.patch(existing._id, payload)
      return existing._id
    }
    return await ctx.db.insert('restaurantSettings', payload)
  },
})
