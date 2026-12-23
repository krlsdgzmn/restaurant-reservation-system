import { describe, expect, it } from 'vitest'
import { convexTest } from 'convex-test'
import { ConvexError } from 'convex/values'
import schema from '../convex/schema'
import { api } from '../convex/_generated/api'
import {
  DEFAULT_RESTAURANT_TIMEZONE,
  addDaysToDateString,
  utcMsToZonedDateString,
  zonedDateTimeToUtcMs,
} from '../convex/lib/time'
import { hasTimeOverlap } from '../convex/lib/validation'

const modules = import.meta.glob('../convex/**/*.*s')

function getFutureDateStr(daysAhead = 5): string {
  const today = utcMsToZonedDateString(Date.now(), DEFAULT_RESTAURANT_TIMEZONE)
  return addDaysToDateString(today, daysAhead)
}

function getErrorCode(err: unknown): string | undefined {
  const rawData =
    err instanceof ConvexError
      ? err.data
      : err && typeof err === 'object' && 'data' in err
        ? (err as { data?: unknown }).data
        : undefined

  if (rawData && typeof rawData === 'object' && 'code' in rawData) {
    return String((rawData as { code: unknown }).code)
  }
  if (typeof rawData === 'string') {
    try {
      const parsed = JSON.parse(rawData) as { code?: string }
      if (parsed?.code) return parsed.code
    } catch {
      // Fall back to message parsing
    }
  }
  if (err instanceof Error) {
    try {
      const parsed = JSON.parse(err.message) as { code?: string }
      if (parsed?.code) return parsed.code
    } catch {
      // Not JSON
    }
  }
  return undefined
}

async function setupSeededEnv() {
  const t = convexTest(schema, modules)
  await t.mutation(api.seed.seedInitialRestaurantData, {})
  const adminAuth = await t.mutation(api.auth.setupInitialAdmin, {
    name: 'Test Manager',
    email: 'manager@example.com',
    password: 'StrongPassword!123',
  })
  const tables = await t.query(api.tables.adminListTables, {
    sessionToken: adminAuth.sessionToken,
  })
  return { t, adminToken: adminAuth.sessionToken, tables }
}

describe('Timezone & Overlap Pure Logic', () => {
  it('converts Asia/Manila local date + minutes accurately to UTC epoch ms', () => {
    // 2026-12-25 18:00 Asia/Manila (UTC+8) === 2026-12-25 10:00 UTC
    const utcMs = zonedDateTimeToUtcMs('2026-12-25', 18 * 60, 'Asia/Manila')
    expect(utcMs).toBe(Date.UTC(2026, 11, 25, 10, 0, 0))
  })

  it('evaluates exact overlap condition existing_start < requested_end && existing_end > requested_start', () => {
    const start = 1000
    const end = 2000

    // Exact match
    expect(hasTimeOverlap(start, end, 1000, 2000)).toBe(true)
    // Leading overlap
    expect(hasTimeOverlap(start, end, 500, 1500)).toBe(true)
    // Trailing overlap
    expect(hasTimeOverlap(start, end, 1500, 2500)).toBe(true)
    // Contained within existing
    expect(hasTimeOverlap(start, end, 1200, 1800)).toBe(true)
    // Encompassing existing
    expect(hasTimeOverlap(start, end, 800, 2200)).toBe(true)
    // Adjacent after (touching boundary) -> MUST NOT overlap
    expect(hasTimeOverlap(start, end, 2000, 3000)).toBe(false)
    // Adjacent before (touching boundary) -> MUST NOT overlap
    expect(hasTimeOverlap(start, end, 0, 1000)).toBe(false)
  })
})

describe('Server-Side Reservation Validation & Concurrency', () => {
  it('prevents double bookings under 5 simultaneous concurrent booking attempts for the same table and slot', async () => {
    const { t, adminToken, tables } = await setupSeededEnv()
    const tableT1 = tables.find((tbl) => tbl.tableNumber === 'T1')!
    const bookingDate = getFutureDateStr(3)

    const attempts = Array.from({ length: 5 }, (_, idx) =>
      t.mutation(api.reservations.createCustomerReservation, {
        tableId: tableT1._id,
        customerName: `Concurrent Guest ${idx + 1}`,
        customerPhone: `0917123450${idx}`,
        customerEmail: `guest${idx + 1}@example.com`,
        guestCount: 2,
        reservationDate: bookingDate,
        slotTimeMinutes: 18 * 60, // 6:00 PM
        privacyConsentAccepted: true,
      }),
    )

    const results = await Promise.allSettled(attempts)
    const fulfilled = results.filter((r) => r.status === 'fulfilled')
    const rejected = results.filter((r) => r.status === 'rejected')

    expect(fulfilled).toHaveLength(1)
    expect(rejected).toHaveLength(4)

    for (const r of rejected) {
      expect(getErrorCode(r.reason)).toBe('TABLE_UNAVAILABLE')
    }

    // Verify database holds strictly 1 reservation
    const listed = await t.query(api.reservations.adminListReservations, {
      sessionToken: adminToken,
      reservationDate: bookingDate,
    })
    expect(listed.reservations).toHaveLength(1)
    expect(listed.reservations[0]?.status).toBe('pending')
  })

  it('allows concurrent bookings on DIFFERENT tables for the exact same time slot', async () => {
    const { t, tables } = await setupSeededEnv()
    const tableT1 = tables.find((tbl) => tbl.tableNumber === 'T1')!
    const tableT2 = tables.find((tbl) => tbl.tableNumber === 'T2')!
    const bookingDate = getFutureDateStr(4)

    const [r1, r2] = await Promise.all([
      t.mutation(api.reservations.createCustomerReservation, {
        tableId: tableT1._id,
        customerName: 'Guest One',
        customerPhone: '09170001111',
        guestCount: 2,
        reservationDate: bookingDate,
        slotTimeMinutes: 19 * 60,
        privacyConsentAccepted: true,
      }),
      t.mutation(api.reservations.createCustomerReservation, {
        tableId: tableT2._id,
        customerName: 'Guest Two',
        customerPhone: '09170002222',
        guestCount: 3,
        reservationDate: bookingDate,
        slotTimeMinutes: 19 * 60,
        privacyConsentAccepted: true,
      }),
    ])

    expect(r1.tableNumber).toBe('T1')
    expect(r2.tableNumber).toBe('T2')
    expect(r1.bookingReference).not.toBe(r2.bookingReference)
  })

  it('rejects partial overlaps while allowing adjacent back-to-back slots', async () => {
    const { t, tables } = await setupSeededEnv()
    const tableT1 = tables.find((tbl) => tbl.tableNumber === 'T1')!
    const bookingDate = getFutureDateStr(5)

    // Book 18:00 - 19:30 (90 min duration)
    await t.mutation(api.reservations.createCustomerReservation, {
      tableId: tableT1._id,
      customerName: 'Anchor Guest',
      customerPhone: '09171112222',
      guestCount: 2,
      reservationDate: bookingDate,
      slotTimeMinutes: 18 * 60,
      privacyConsentAccepted: true,
    })

    // Partial leading overlap: 17:00 - 18:30 -> MUST fail
    await expect(
      t.mutation(api.reservations.createCustomerReservation, {
        tableId: tableT1._id,
        customerName: 'Early Overlap',
        customerPhone: '09171113333',
        guestCount: 2,
        reservationDate: bookingDate,
        slotTimeMinutes: 17 * 60,
        privacyConsentAccepted: true,
      }),
    ).rejects.toSatisfy((err) => getErrorCode(err) === 'TABLE_UNAVAILABLE')

    // Partial trailing overlap: 19:00 - 20:30 -> MUST fail
    await expect(
      t.mutation(api.reservations.createCustomerReservation, {
        tableId: tableT1._id,
        customerName: 'Late Overlap',
        customerPhone: '09171114444',
        guestCount: 2,
        reservationDate: bookingDate,
        slotTimeMinutes: 19 * 60,
        privacyConsentAccepted: true,
      }),
    ).rejects.toSatisfy((err) => getErrorCode(err) === 'TABLE_UNAVAILABLE')

    // Back-to-back after: 19:30 - 21:00 -> MUST succeed
    const nextSlot = await t.mutation(api.reservations.createCustomerReservation, {
      tableId: tableT1._id,
      customerName: 'Adjacent After',
      customerPhone: '09171115555',
      guestCount: 2,
      reservationDate: bookingDate,
      slotTimeMinutes: 19 * 60 + 30,
      privacyConsentAccepted: true,
    })
    expect(nextSlot.tableNumber).toBe('T1')

    // Back-to-back before: 16:30 - 18:00 -> MUST succeed
    const prevSlot = await t.mutation(api.reservations.createCustomerReservation, {
      tableId: tableT1._id,
      customerName: 'Adjacent Before',
      customerPhone: '09171116666',
      guestCount: 2,
      reservationDate: bookingDate,
      slotTimeMinutes: 16 * 60 + 30,
      privacyConsentAccepted: true,
    })
    expect(prevSlot.tableNumber).toBe('T1')
  })

  it('releases table availability immediately after cancellation or rejection and blocks terminal state resurrection', async () => {
    const { t, adminToken, tables } = await setupSeededEnv()
    const tableW1 = tables.find((tbl) => tbl.tableNumber === 'W1')!
    const bookingDate = getFutureDateStr(6)

    await t.mutation(api.reservations.createCustomerReservation, {
      tableId: tableW1._id,
      customerName: 'First Diner',
      customerPhone: '09172221111',
      guestCount: 2,
      reservationDate: bookingDate,
      slotTimeMinutes: 18 * 60,
      privacyConsentAccepted: true,
    })

    const listed = await t.query(api.reservations.adminListReservations, {
      sessionToken: adminToken,
      reservationDate: bookingDate,
    })
    const resId = listed.reservations[0]!._id

    // Approve -> Confirmed (still blocks)
    await t.mutation(api.reservations.adminUpdateReservationStatus, {
      sessionToken: adminToken,
      reservationId: resId,
      nextStatus: 'confirmed',
    })

    await expect(
      t.mutation(api.reservations.createCustomerReservation, {
        tableId: tableW1._id,
        customerName: 'Blocked Diner',
        customerPhone: '09172222222',
        guestCount: 2,
        reservationDate: bookingDate,
        slotTimeMinutes: 18 * 60,
        privacyConsentAccepted: true,
      }),
    ).rejects.toSatisfy((err) => getErrorCode(err) === 'TABLE_UNAVAILABLE')

    // Cancel -> releases slot
    await t.mutation(api.reservations.adminUpdateReservationStatus, {
      sessionToken: adminToken,
      reservationId: resId,
      nextStatus: 'cancelled',
    })

    // Cannot resurrect a cancelled reservation
    await expect(
      t.mutation(api.reservations.adminUpdateReservationStatus, {
        sessionToken: adminToken,
        reservationId: resId,
        nextStatus: 'confirmed',
      }),
    ).rejects.toSatisfy((err) => getErrorCode(err) === 'INVALID_TRANSITION')

    // New booking on the exact same table & slot now succeeds
    const rebooked = await t.mutation(api.reservations.createCustomerReservation, {
      tableId: tableW1._id,
      customerName: 'Second Diner',
      customerPhone: '09172223333',
      guestCount: 2,
      reservationDate: bookingDate,
      slotTimeMinutes: 18 * 60,
      privacyConsentAccepted: true,
    })
    expect(rebooked.tableNumber).toBe('W1')
    expect(rebooked.status).toBe('pending')
  })

  it('enforces capacity limits, table active status, RA 10173 consent, and strips PII from public availability', async () => {
    const { t, adminToken, tables } = await setupSeededEnv()
    const tableW1 = tables.find((tbl) => tbl.tableNumber === 'W1')! // capacity 2
    const bookingDate = getFutureDateStr(7)

    // Missing RA 10173 privacy consent
    await expect(
      t.mutation(api.reservations.createCustomerReservation, {
        tableId: tableW1._id,
        customerName: 'No Consent',
        customerPhone: '09173331111',
        guestCount: 2,
        reservationDate: bookingDate,
        slotTimeMinutes: 18 * 60,
        privacyConsentAccepted: false,
      }),
    ).rejects.toSatisfy((err) => getErrorCode(err) === 'VALIDATION_ERROR')

    // Exceeding table capacity (4 guests on 2-top)
    await expect(
      t.mutation(api.reservations.createCustomerReservation, {
        tableId: tableW1._id,
        customerName: 'Oversized Party',
        customerPhone: '09173332222',
        guestCount: 4,
        reservationDate: bookingDate,
        slotTimeMinutes: 18 * 60,
        privacyConsentAccepted: true,
      }),
    ).rejects.toSatisfy((err) => getErrorCode(err) === 'CAPACITY_EXCEEDED')

    // Valid booking -> verify public availability marks W1 unavailable without leaking PII
    await t.mutation(api.reservations.createCustomerReservation, {
      tableId: tableW1._id,
      customerName: 'Sensitive PII Name',
      customerPhone: '09179998888',
      customerEmail: 'private@example.com',
      guestCount: 2,
      reservationDate: bookingDate,
      slotTimeMinutes: 18 * 60,
      privacyConsentAccepted: true,
    })

    const publicAvailability = await t.query(api.tables.getAvailabilityForSlot, {
      reservationDate: bookingDate,
      slotTimeMinutes: 18 * 60,
      guestCount: 2,
    })

    const serialized = JSON.stringify(publicAvailability)
    expect(serialized).not.toContain('Sensitive PII Name')
    expect(serialized).not.toContain('09179998888')
    expect(serialized).not.toContain('private@example.com')

    const w1Public = publicAvailability.tables.find((x) => x.tableNumber === 'W1')
    expect(w1Public?.availabilityStatus).toBe('unavailable')

    // Deactivated table cannot be booked
    const tableW2 = tables.find((tbl) => tbl.tableNumber === 'W2')!
    await t.mutation(api.tables.toggleTableActive, {
      sessionToken: adminToken,
      tableId: tableW2._id,
      isActive: false,
    })

    await expect(
      t.mutation(api.reservations.createCustomerReservation, {
        tableId: tableW2._id,
        customerName: 'Inactive Table Diner',
        customerPhone: '09173334444',
        guestCount: 2,
        reservationDate: bookingDate,
        slotTimeMinutes: 18 * 60,
        privacyConsentAccepted: true,
      }),
    ).rejects.toSatisfy((err) => getErrorCode(err) === 'TABLE_INACTIVE')
  })
})

describe('Admin Authentication & Role-Based Access Control', () => {
  it('blocks unauthenticated access, enforces admin vs staff roles, and locks out brute-force logins', async () => {
    const { t, adminToken, tables } = await setupSeededEnv()

    // Unauthenticated queries/mutations fail with UNAUTHORIZED
    await expect(
      t.query(api.reservations.adminListReservations, {
        sessionToken: 'invalid-session-token-value-1234567890',
      }),
    ).rejects.toSatisfy((err) => getErrorCode(err) === 'UNAUTHORIZED')

    // Second setupInitialAdmin attempt is blocked
    await expect(
      t.mutation(api.auth.setupInitialAdmin, {
        name: 'Attacker',
        email: 'attacker@example.com',
        password: 'Password123!',
      }),
    ).rejects.toSatisfy((err) => getErrorCode(err) === 'FORBIDDEN')

    // Admin creates a staff-role user
    await t.mutation(api.auth.createStaffUser, {
      sessionToken: adminToken,
      name: 'Host Staff',
      email: 'host@example.com',
      password: 'StaffPassword!123',
      role: 'staff',
    })

    const staffLogin = await t.mutation(api.auth.login, {
      email: 'host@example.com',
      password: 'StaffPassword!123',
    })
    expect(staffLogin.ok).toBe(true)
    if (!staffLogin.ok) throw new Error('Expected staff login to succeed')

    // Staff CAN create walk-in reservations
    const bookingDate = getFutureDateStr(2)
    const tableT1 = tables.find((tbl) => tbl.tableNumber === 'T1')!
    const walkIn = await t.mutation(api.reservations.createWalkInReservation, {
      sessionToken: staffLogin.sessionToken,
      tableId: tableT1._id,
      customerName: 'Walk-in Guest',
      customerPhone: '09174445555',
      guestCount: 2,
      reservationDate: bookingDate,
      slotTimeMinutes: 12 * 60,
    })
    expect(walkIn.status).toBe('confirmed')

    // Staff CANNOT mutate table definitions (admin-only)
    await expect(
      t.mutation(api.tables.toggleTableActive, {
        sessionToken: staffLogin.sessionToken,
        tableId: tableT1._id,
        isActive: false,
      }),
    ).rejects.toSatisfy((err) => getErrorCode(err) === 'FORBIDDEN')

    // Brute-force lockout after 5 wrong password attempts
    for (let i = 0; i < 5; i++) {
      const failed = await t.mutation(api.auth.login, {
        email: 'manager@example.com',
        password: 'WrongPassword!',
      })
      expect(failed.ok).toBe(false)
      if (!failed.ok) {
        expect(failed.code).toBe('UNAUTHORIZED')
      }
    }

    const locked = await t.mutation(api.auth.login, {
      email: 'manager@example.com',
      password: 'StrongPassword!123',
    })
    expect(locked.ok).toBe(false)
    if (!locked.ok) {
      expect(locked.code).toBe('RATE_LIMITED')
    }
  })
})
