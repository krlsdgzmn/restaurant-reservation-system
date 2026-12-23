import type { Id } from '../../../convex/_generated/dataModel'
import type { ReservationStatus, TableShape } from '../../../convex/lib/validation'
import type { TableAvailabilityStatus } from '../../../convex/tables'

export interface PublicTableWithAvailability {
  _id: Id<'tables'>
  tableNumber: string
  label?: string
  capacity: number
  minCapacity: number
  shape: TableShape
  position: { x: number; y: number; z: number }
  rotation: { x: number; y: number; z: number }
  dimensions: { width: number; depth: number }
  zone: string
  availabilityStatus: TableAvailabilityStatus
}

export interface BookingConfirmation {
  bookingReference: string
  status: ReservationStatus
  tableNumber: string
  tableLabel?: string
  zone: string
  guestCount: number
  reservationDate: string
  startTime: number
  endTime: number
  timezone: string
}
