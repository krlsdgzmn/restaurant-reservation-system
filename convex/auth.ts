import { mutation, query } from './_generated/server'
import { v } from 'convex/values'
import { staffRoleValidator } from './schema'
import {
  getAuthenticatedStaff,
  requireAdmin,
  toPublicStaffUser,
} from './lib/authz'
import {
  generateSessionToken,
  hashPassword,
  hashSessionToken,
  verifyPassword,
} from './lib/crypto'
import { throwAppError } from './lib/validation'

const SESSION_DURATION_MS = 24 * 60 * 60 * 1000 // 24 hours
const MAX_FAILED_LOGIN_ATTEMPTS = 5
const LOCKOUT_DURATION_MS = 15 * 60 * 1000 // 15 minutes
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export const hasAnyStaffUser = query({
  args: {},
  handler: async (ctx) => {
    const first = await ctx.db.query('users').first()
    return first !== null
  },
})

export const me = query({
  args: {
    sessionToken: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    return await getAuthenticatedStaff(ctx, args.sessionToken)
  },
})

/**
 * One-time bootstrap endpoint to create the very first admin account
 * when the database has zero staff accounts. Disabled automatically
 * once at least one user exists.
 */
export const setupInitialAdmin = mutation({
  args: {
    name: v.string(),
    email: v.string(),
    password: v.string(),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db.query('users').first()
    if (existing) {
      throwAppError(
        'FORBIDDEN',
        'Initial setup is already complete. Please sign in with an existing admin account.',
      )
    }

    const name = args.name.trim()
    const email = args.email.trim().toLowerCase()
    if (name.length < 2 || name.length > 80) {
      throwAppError('VALIDATION_ERROR', 'Name must be between 2 and 80 characters.')
    }
    if (!EMAIL_REGEX.test(email)) {
      throwAppError('VALIDATION_ERROR', 'Please enter a valid email address.')
    }
    if (args.password.length < 8 || args.password.length > 128) {
      throwAppError(
        'VALIDATION_ERROR',
        'Password must be between 8 and 128 characters.',
      )
    }

    const now = Date.now()
    const passwordHash = await hashPassword(args.password)
    const userId = await ctx.db.insert('users', {
      name,
      email,
      passwordHash,
      role: 'admin',
      isActive: true,
      createdAt: now,
      updatedAt: now,
    })

    const rawToken = generateSessionToken()
    const tokenHash = await hashSessionToken(rawToken)
    const expiresAt = now + SESSION_DURATION_MS

    await ctx.db.insert('sessions', {
      userId,
      tokenHash,
      expiresAt,
      createdAt: now,
    })

    const created = await ctx.db.get(userId)
    if (!created) {
      throwAppError('NOT_FOUND', 'Failed to load created admin account.')
    }

    return {
      sessionToken: rawToken,
      expiresAt,
      user: toPublicStaffUser(created),
    }
  },
})

export const login = mutation({
  args: {
    email: v.string(),
    password: v.string(),
  },
  handler: async (ctx, args) => {
    const email = args.email.trim().toLowerCase()
    const now = Date.now()

    const attempt = await ctx.db
      .query('loginAttempts')
      .withIndex('by_email', (q) => q.eq('email', email))
      .unique()

    if (attempt?.lockedUntil && attempt.lockedUntil > now) {
      const remainingMinutes = Math.ceil((attempt.lockedUntil - now) / 60_000)
      return {
        ok: false as const,
        code: 'RATE_LIMITED' as const,
        message: `Too many failed login attempts. Try again in ${remainingMinutes} minute(s).`,
      }
    }

    const user = await ctx.db
      .query('users')
      .withIndex('by_email', (q) => q.eq('email', email))
      .unique()

    const valid =
      user !== null &&
      user.isActive &&
      (await verifyPassword(args.password, user.passwordHash))

    if (!valid || !user) {
      const nextCount = (attempt?.failedCount ?? 0) + 1
      const lockedUntil =
        nextCount >= MAX_FAILED_LOGIN_ATTEMPTS
          ? now + LOCKOUT_DURATION_MS
          : undefined

      if (attempt) {
        await ctx.db.patch(attempt._id, {
          failedCount: nextCount,
          lockedUntil,
          updatedAt: now,
        })
      } else {
        await ctx.db.insert('loginAttempts', {
          email,
          failedCount: nextCount,
          lockedUntil,
          updatedAt: now,
        })
      }

      return {
        ok: false as const,
        code: 'UNAUTHORIZED' as const,
        message: 'Invalid email or password.',
      }
    }

    if (attempt) {
      await ctx.db.delete(attempt._id)
    }

    const rawToken = generateSessionToken()
    const tokenHash = await hashSessionToken(rawToken)
    const expiresAt = now + SESSION_DURATION_MS

    await ctx.db.insert('sessions', {
      userId: user._id,
      tokenHash,
      expiresAt,
      createdAt: now,
    })

    return {
      ok: true as const,
      sessionToken: rawToken,
      expiresAt,
      user: toPublicStaffUser(user),
    }
  },
})

export const logout = mutation({
  args: {
    sessionToken: v.string(),
  },
  handler: async (ctx, args) => {
    if (!args.sessionToken) return { ok: true }
    const tokenHash = await hashSessionToken(args.sessionToken)
    const session = await ctx.db
      .query('sessions')
      .withIndex('by_tokenHash', (q) => q.eq('tokenHash', tokenHash))
      .unique()

    if (session) {
      await ctx.db.delete(session._id)
    }
    return { ok: true }
  },
})

export const createStaffUser = mutation({
  args: {
    sessionToken: v.string(),
    name: v.string(),
    email: v.string(),
    password: v.string(),
    role: staffRoleValidator,
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx, args.sessionToken)

    const name = args.name.trim()
    const email = args.email.trim().toLowerCase()
    if (name.length < 2 || name.length > 80) {
      throwAppError('VALIDATION_ERROR', 'Name must be between 2 and 80 characters.')
    }
    if (!EMAIL_REGEX.test(email)) {
      throwAppError('VALIDATION_ERROR', 'Please enter a valid email address.')
    }
    if (args.password.length < 8 || args.password.length > 128) {
      throwAppError(
        'VALIDATION_ERROR',
        'Password must be between 8 and 128 characters.',
      )
    }

    const duplicate = await ctx.db
      .query('users')
      .withIndex('by_email', (q) => q.eq('email', email))
      .unique()

    if (duplicate) {
      throwAppError(
        'CONFLICT',
        'A staff account with this email address already exists.',
      )
    }

    const now = Date.now()
    const passwordHash = await hashPassword(args.password)
    const userId = await ctx.db.insert('users', {
      name,
      email,
      passwordHash,
      role: args.role,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    })

    const created = await ctx.db.get(userId)
    return created ? toPublicStaffUser(created) : null
  },
})

export const listStaffUsers = query({
  args: {
    sessionToken: v.string(),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx, args.sessionToken)
    const users = await ctx.db.query('users').collect()
    return users
      .map(toPublicStaffUser)
      .sort((a, b) => b.createdAt - a.createdAt)
  },
})
