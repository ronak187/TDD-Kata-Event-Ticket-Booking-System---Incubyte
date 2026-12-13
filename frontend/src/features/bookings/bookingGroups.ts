import type { Booking } from '@/api/types'

export type BookingPhase = 'upcoming' | 'past' | 'cancelled'

/** Cancelled wins; otherwise the event's start time decides between upcoming and past. */
export function getBookingPhase(booking: Booking, now: Date): BookingPhase {
    if (booking.status === 'cancelled') return 'cancelled'
    return Date.parse(booking.event.starts_at) > now.getTime() ? 'upcoming' : 'past'
}

/**
 * The server says whether a booking can be cancelled when the list was fetched;
 * the clock check keeps the button honest if the event starts while the page is open.
 */
export function isCancellable(booking: Booking, now: Date): boolean {
    return booking.can_cancel && getBookingPhase(booking, now) === 'upcoming'
}

export interface BookingGroups {
    upcoming: Booking[]
    past: Booking[]
    cancelled: Booking[]
}

export function groupBookings(bookings: Booking[], now: Date): BookingGroups {
    const groups: BookingGroups = { upcoming: [], past: [], cancelled: [] }
    for (const booking of bookings) groups[getBookingPhase(booking, now)].push(booking)

    const eventStart = (booking: Booking) => Date.parse(booking.event.starts_at)
    const cancelledAt = (booking: Booking) => Date.parse(booking.cancelled_at ?? booking.booked_at)
    groups.upcoming.sort((a, b) => eventStart(a) - eventStart(b)) // soonest first
    groups.past.sort((a, b) => eventStart(b) - eventStart(a)) // most recent first
    groups.cancelled.sort((a, b) => cancelledAt(b) - cancelledAt(a)) // latest cancellation first
    return groups
}

export function summarizeUpcoming(upcoming: Booking[]) {
    return {
        events: upcoming.length,
        tickets: upcoming.reduce((sum, booking) => sum + booking.tickets, 0),
        value: Math.round(upcoming.reduce((sum, booking) => sum + booking.total_price, 0) * 100) / 100,
    }
}