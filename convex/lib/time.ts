export const DEFAULT_RESTAURANT_TIMEZONE = 'Asia/Manila'

export const DEFAULT_SETTINGS = {
  restaurantName: 'Solana Kitchen & Table',
  timezone: DEFAULT_RESTAURANT_TIMEZONE,
  openTimeMinutes: 11 * 60, // 11:00
  closeTimeMinutes: 22 * 60, // 22:00
  slotIntervalMinutes: 30,
  defaultDurationMinutes: 90,
  bufferMinutes: 0,
  maxAdvanceDays: 30,
  minNoticeMinutes: 60,
  requireEmail: false,
  autoConfirmOnline: false,
} as const

export interface RestaurantScheduleConfig {
  timezone: string
  openTimeMinutes: number
  closeTimeMinutes: number
  slotIntervalMinutes: number
  defaultDurationMinutes: number
  bufferMinutes: number
  maxAdvanceDays: number
  minNoticeMinutes: number
}

// Maximum lookback window when querying by_table_startTime for potential overlaps.
// Covers any reservation up to 12 hours long, including midnight-crossing bookings.
export const OVERLAP_LOOKBACK_MS = 12 * 60 * 60 * 1000

const DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/

export function parseDateParts(dateStr: string): {
  year: number
  month: number
  day: number
} | null {
  const match = DATE_REGEX.exec(dateStr)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (month < 1 || month > 12 || day < 1 || day > 31) return null
  // Verify calendar validity (e.g., reject 2026-02-30)
  const check = new Date(Date.UTC(year, month - 1, day))
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null
  }
  return { year, month, day }
}

/**
 * Computes the timezone offset in milliseconds (zoned - UTC) for a given UTC instant.
 * Positive for UTC+ zones (e.g. Asia/Manila returns +28_800_000 ms).
 */
export function getTimezoneOffsetMs(utcMs: number, timeZone: string): number {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  })
  const parts = formatter.formatToParts(new Date(utcMs))
  const get = (type: Intl.DateTimeFormatPartTypes) => {
    const part = parts.find((p) => p.type === type)
    return part ? Number(part.value) : 0
  }
  const asUtc = Date.UTC(
    get('year'),
    get('month') - 1,
    get('day'),
    get('hour') === 24 ? 0 : get('hour'),
    get('minute'),
    get('second'),
  )
  // Align milliseconds to avoid sub-second drift
  const truncatedUtc = Math.floor(utcMs / 1000) * 1000
  return asUtc - truncatedUtc
}

/**
 * Converts a local restaurant date ("YYYY-MM-DD") and minutes since midnight
 * into an exact UTC epoch timestamp in milliseconds.
 */
export function zonedDateTimeToUtcMs(
  dateStr: string,
  minutesFromMidnight: number,
  timeZone: string = DEFAULT_RESTAURANT_TIMEZONE,
): number {
  const parts = parseDateParts(dateStr)
  if (!parts) {
    throw new Error(`Invalid date string: ${dateStr}`)
  }
  const hours = Math.floor(minutesFromMidnight / 60)
  const minutes = minutesFromMidnight % 60
  const naiveUtc = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    hours,
    minutes,
    0,
    0,
  )
  // Two-pass offset refinement handles DST transitions cleanly for any IANA zone
  const firstOffset = getTimezoneOffsetMs(naiveUtc, timeZone)
  const candidate = naiveUtc - firstOffset
  const secondOffset = getTimezoneOffsetMs(candidate, timeZone)
  return naiveUtc - secondOffset
}

export function utcMsToZonedDateString(
  utcMs: number,
  timeZone: string = DEFAULT_RESTAURANT_TIMEZONE,
): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
  return formatter.format(new Date(utcMs))
}

export function formatMinutesAsTimeLabel(minutesFromMidnight: number): string {
  const h24 = Math.floor(minutesFromMidnight / 60) % 24
  const m = minutesFromMidnight % 60
  const period = h24 >= 12 ? 'PM' : 'AM'
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12
  return `${h12}:${String(m).padStart(2, '0')} ${period}`
}

export function formatMinutesAs24Hour(minutesFromMidnight: number): string {
  const h = Math.floor(minutesFromMidnight / 60) % 24
  const m = minutesFromMidnight % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

/**
 * Returns all valid reservation start slots (minutes from midnight) whose
 * dining window fits within [openTimeMinutes, closeTimeMinutes].
 */
export function generateValidSlots(config: {
  openTimeMinutes: number
  closeTimeMinutes: number
  slotIntervalMinutes: number
  defaultDurationMinutes: number
}): number[] {
  const slots: number[] = []
  const lastStart = config.closeTimeMinutes - config.defaultDurationMinutes
  for (
    let m = config.openTimeMinutes;
    m <= lastStart;
    m += config.slotIntervalMinutes
  ) {
    slots.push(m)
  }
  return slots
}

export function addDaysToDateString(dateStr: string, days: number): string {
  const parts = parseDateParts(dateStr)
  if (!parts) {
    throw new Error(`Invalid date string: ${dateStr}`)
  }
  const dt = new Date(Date.UTC(parts.year, parts.month - 1, parts.day + days))
  const y = dt.getUTCFullYear()
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0')
  const d = String(dt.getUTCDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}
