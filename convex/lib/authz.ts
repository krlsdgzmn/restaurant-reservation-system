import type { Doc, Id } from '../_generated/dataModel'
import type { MutationCtx, QueryCtx } from '../_generated/server'
import { hashSessionToken } from './crypto'
import { throwAppError } from './validation'

export interface StaffUser {
  _id: Id<'users'>
  name: string
  email: string
  role: 'admin' | 'staff'
  isActive: boolean
  createdAt: number
}

export function toPublicStaffUser(doc: Doc<'users'>): StaffUser {
  return {
    _id: doc._id,
    name: doc.name,
    email: doc.email,
    role: doc.role,
    isActive: doc.isActive,
    createdAt: doc.createdAt,
  }
}

export async function getAuthenticatedStaff(
  ctx: QueryCtx | MutationCtx,
  sessionToken: string | undefined,
): Promise<StaffUser | null> {
  if (!sessionToken || sessionToken.length < 32) {
    return null
  }
  const tokenHash = await hashSessionToken(sessionToken)
  const session = await ctx.db
    .query('sessions')
    .withIndex('by_tokenHash', (q) => q.eq('tokenHash', tokenHash))
    .unique()

  if (!session || session.expiresAt <= Date.now()) {
    return null
  }

  const user = await ctx.db.get(session.userId)
  if (!user || !user.isActive) {
    return null
  }

  return toPublicStaffUser(user)
}

export async function requireStaff(
  ctx: QueryCtx | MutationCtx,
  sessionToken: string | undefined,
): Promise<StaffUser> {
  const staff = await getAuthenticatedStaff(ctx, sessionToken)
  if (!staff) {
    throwAppError(
      'UNAUTHORIZED',
      'Your staff session is missing or has expired. Please sign in again.',
    )
  }
  return staff
}

export async function requireAdmin(
  ctx: QueryCtx | MutationCtx,
  sessionToken: string | undefined,
): Promise<StaffUser> {
  const staff = await requireStaff(ctx, sessionToken)
  if (staff.role !== 'admin') {
    throwAppError(
      'FORBIDDEN',
      'Administrator privileges are required to perform this action.',
    )
  }
  return staff
}
