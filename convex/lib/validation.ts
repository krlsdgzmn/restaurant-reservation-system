import { ConvexError } from 'convex/values'
import {
  addDaysToDateString,
  generateValidSlots,
  parseDateParts,
  utcMsToZonedDateString,
  zonedDateTimeToUtcMs,
  type RestaurantScheduleConfig,
} from './time'

export type ReservationStatus =
  | 'pending'
  | 'confirmed'
  | 'rejected'
  | 'cancelled'
  | 'completed'
  | 'no-show'

export type TableShape = 'round' | 'rectangular' | 'square'

export type AppErrorCode =
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'VALIDATION_ERROR'
  | 'TABLE_UNAVAILABLE'
  | 'TABLE_INACTIVE'
  | 'CAPACITY_EXCEEDED'
  | 'INVALID_TRANSITION'
  | 'CONFLICT'
  | 'RATE_LIMITED'

export function throwAppError(code: AppErrorCode, message: string): never {
  throw new ConvexError({ code, message })
}

/**
 * Statuses that actively hold a table and block overlapping reservations.
 * Rejected, cancelled, completed, and no-show reservations release the table.
 */
export const BLOCKING_STATUSES: ReadonlySet<ReservationStatus> = new Set([
  'pending',
  'confirmed',
])

export function isBlockingStatus(status: ReservationStatus): boolean {
  return BLOCKING_STATUSES.has(status)
}

/**
 * Strict state machine transitions.
 * Terminal states cannot transition back into blocking states, preventing
 * accidental double bookings when resurrecting an old record.
 */
export const ALLOWED_STATUS_TRANSITIONS: Record<
  ReservationStatus,
  readonly ReservationStatus[]
> = {
  pending: ['confirmed', 'rejected', 'cancelled'],
  confirmed: ['completed', 'no-show', 'cancelled'],
  rejected: [],
  cancelled: [],
  completed: [],
  'no-show': [],
}

export function canTransitionStatus(
  from: ReservationStatus,
  to: ReservationStatus,
): boolean {
  return ALLOWED_STATUS_TRANSITIONS[from].includes(to)
}

/**
 * Canonical overlap rule:
 * existing_start < requested_end && existing_end > requested_start
 *
 * Adjacent back-to-back slots (existing_end === requested_start) do NOT overlap.
 */
export function hasTimeOverlap(
  existingStart: number,
  existingEnd: number,
  requestedStart: number,
  requestedEnd: number,
): boolean {
  return existingStart < requestedEnd && existingEnd > requestedStart
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
// Accepts Philippine mobile/landline (09xx..., +639xx..., (02)...) and international numbers
const PHONE_ALLOWED_CHARS = /^[+\d\s\-().]+$/

export function normalizeAndValidateCustomerInput(input: {
  customerName: string
  customerPhone: string
  customerEmail?: string
  notes?: string
  requireEmail: boolean
}) {
  const customerName = input.customerName.trim().replace(/\s+/g, ' ')
  if (customerName.length < 2 || customerName.length > 100) {
    throwAppError(
      'VALIDATION_ERROR',
      'Full name must be between 2 and 100 characters.',
    )
  }

  const customerPhone = input.customerPhone.trim()
  const digitsOnly = customerPhone.replace(/\D/g, '')
  if (
    !PHONE_ALLOWED_CHARS.test(customerPhone) ||
    digitsOnly.length < 7 ||
    digitsOnly.length > 15
  ) {
    throwAppError(
      'VALIDATION_ERROR',
      'Please enter a valid contact number (e.g., 0917 123 4567 or +63 917 123 4567).',
    )
  }

  const rawEmail = input.customerEmail?.trim().toLowerCase() ?? ''
  if (input.requireEmail && !rawEmail) {
    throwAppError('VALIDATION_ERROR', 'Email address is required.')
  }
  if (rawEmail && (rawEmail.length > 160 || !EMAIL_REGEX.test(rawEmail))) {
    throwAppError('VALIDATION_ERROR', 'Please enter a valid email address.')
  }

  const notes = input.notes?.trim() ?? ''
  if (notes.length > 400) {
    throwAppError(
      'VALIDATION_ERROR',
      'Special requests must be 400 characters or fewer.',
    )
  }

  return {
    customerName,
    customerPhone,
    customerEmail: rawEmail || undefined,
    notes: notes || undefined,
  }
}

export function validateReservationSlot(params: {
  reservationDate: string
  slotTimeMinutes: number
  config: RestaurantScheduleConfig
  nowMs: number
  isWalkIn: boolean
  durationMinutesOverride?: number
}): { startTime: number; endTime: number } {
  const { reservationDate, slotTimeMinutes, config, nowMs, isWalkIn } = params

  if (!parseDateParts(reservationDate)) {
    throwAppError(
      'VALIDATION_ERROR',
      'Invalid reservation date format. Use YYYY-MM-DD.',
    )
  }

  if (
    !Number.isInteger(slotTimeMinutes) ||
    slotTimeMinutes < 0 ||
    slotTimeMinutes >= 24 * 60
  ) {
    throwAppError('VALIDATION_ERROR', 'Invalid reservation time slot.')
  }

  const durationMinutes =
    params.durationMinutesOverride ?? config.defaultDurationMinutes
  if (
    !Number.isInteger(durationMinutes) ||
    durationMinutes < 30 ||
    durationMinutes > 360
  ) {
    throwAppError(
      'VALIDATION_ERROR',
      'Reservation duration must be between 30 and 360 minutes.',
    )
  }

  if (!isWalkIn) {
    const validSlots = generateValidSlots(config)
    if (!validSlots.includes(slotTimeMinutes)) {
      throwAppError(
        'VALIDATION_ERROR',
        'Selected time slot is outside available reservation hours.',
      )
    }
  } else {
    if (
      slotTimeMinutes < config.openTimeMinutes ||
      slotTimeMinutes + durationMinutes > config.closeTimeMinutes + 60
    ) {
      throwAppError(
        'VALIDATION_ERROR',
        'Walk-in reservation time is outside restaurant operating hours.',
      )
    }
  }

  const startTime = zonedDateTimeToUtcMs(
    reservationDate,
    slotTimeMinutes,
    config.timezone,
  )
  const endTime = startTime + (durationMinutes + config.bufferMinutes) * 60_000

  const todayInZone = utcMsToZonedDateString(nowMs, config.timezone)
  const maxDateInZone = addDaysToDateString(todayInZone, config.maxAdvanceDays)

  if (!isWalkIn) {
    if (reservationDate < todayInZone) {
      throwAppError(
        'VALIDATION_ERROR',
        'Cannot create a reservation for a past date.',
      )
    }
    if (reservationDate > maxDateInZone) {
      throwAppError(
        'VALIDATION_ERROR',
        `Reservations can only be made up to ${config.maxAdvanceDays} days in advance.`,
      )
    }
    const minAllowedStart = nowMs + config.minNoticeMinutes * 60_000
    if (startTime < minAllowedStart) {
      throwAppError(
        'VALIDATION_ERROR',
        `Online reservations require at least ${config.minNoticeMinutes} minutes advance notice.`,
      )
    }
  } else {
    // Allow staff walk-ins up to 30 minutes in the past (e.g., guests just seated)
    if (startTime < nowMs - 30 * 60_000) {
      throwAppError(
        'VALIDATION_ERROR',
        'Walk-in start time cannot be more than 30 minutes in the past.',
      )
    }
  }

  return { startTime, endTime }
}

export function validateTableFields(input: {
  tableNumber: string
  label?: string
  capacity: number
  minCapacity: number
  shape: TableShape
  position: { x: number; y: number; z: number }
  rotation: { x: number; y: number; z: number }
  dimensions: { width: number; depth: number }
  zone: string
}) {
  const tableNumber = input.tableNumber.trim().toUpperCase()
  if (tableNumber.length < 1 || tableNumber.length > 20) {
    throwAppError(
      'VALIDATION_ERROR',
      'Table identifier must be between 1 and 20 characters.',
    )
  }

  if (!Number.isInteger(input.capacity) || input.capacity < 1 || input.capacity > 24) {
    throwAppError(
      'VALIDATION_ERROR',
      'Seating capacity must be a whole number between 1 and 24.',
    )
  }

  if (
    !Number.isInteger(input.minCapacity) ||
    input.minCapacity < 1 ||
    input.minCapacity > input.capacity
  ) {
    throwAppError(
      'VALIDATION_ERROR',
      'Minimum capacity must be between 1 and the table seating capacity.',
    )
  }

  const zone = input.zone.trim()
  if (zone.length < 1 || zone.length > 50) {
    throwAppError('VALIDATION_ERROR', 'Zone must be between 1 and 50 characters.')
  }

  const finiteNums = [
    input.position.x,
    input.position.y,
    input.position.z,
    input.rotation.x,
    input.rotation.y,
    input.rotation.z,
    input.dimensions.width,
    input.dimensions.depth,
  ]
  if (finiteNums.some((n) => !Number.isFinite(n))) {
    throwAppError(
      'VALIDATION_ERROR',
      '3D position, rotation, and dimensions must be valid numbers.',
    )
  }
  if (
    input.dimensions.width < 0.5 ||
    input.dimensions.width > 8 ||
    input.dimensions.depth < 0.5 ||
    input.dimensions.depth > 8
  ) {
    throwAppError(
      'VALIDATION_ERROR',
      'Table dimensions must be between 0.5m and 8m.',
    )
  }

  const label = input.label?.trim() || undefined
  if (label && label.length > 60) {
    throwAppError(
      'VALIDATION_ERROR',
      'Table label must be 60 characters or fewer.',
    )
  }

  return {
    tableNumber,
    label,
    capacity: input.capacity,
    minCapacity: input.minCapacity,
    shape: input.shape,
    position: input.position,
    rotation: input.rotation,
    dimensions: input.dimensions,
    zone,
  }
}
