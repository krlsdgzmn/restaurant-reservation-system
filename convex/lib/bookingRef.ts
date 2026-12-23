// Excludes visually ambiguous characters (0, O, 1, I, L)
const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'

export function generateBookingReference(reservationDate: string): string {
  // Compact date tag: YYMMDD from "YYYY-MM-DD"
  const compactDate = reservationDate.replace(/-/g, '').slice(2)
  const bytes = new Uint8Array(5)
  crypto.getRandomValues(bytes)
  let suffix = ''
  for (let i = 0; i < bytes.length; i++) {
    suffix += ALPHABET[bytes[i]! % ALPHABET.length]
  }
  return `RES-${compactDate}-${suffix}`
}
