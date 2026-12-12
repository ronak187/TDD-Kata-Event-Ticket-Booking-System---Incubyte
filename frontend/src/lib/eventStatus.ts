import type { EventItem } from '@/api/types'

export type EventStatus = 'available' | 'sold_out' | 'started'

export const LOW_SEATS_THRESHOLD = 10

/** The same rules the backend enforces, so the Book button never promises what the server will refuse. */
export function getEventStatus(event: Pick<EventItem, 'starts_at' | 'seats_available'>, now: Date): EventStatus {
    if (new Date(event.starts_at).getTime() <= now.getTime()) return 'started'
    if (event.seats_available <= 0) return 'sold_out'
    return 'available'
}

export const isLowOnSeats = (seats: number): boolean => seats > 0 && seats <= LOW_SEATS_THRESHOLD