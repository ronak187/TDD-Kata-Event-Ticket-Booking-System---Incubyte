import { request } from './http'
import type { Booking } from './types'

export const bookingsApi = {
    book: (eventId: number, tickets: number) =>
        request<Booking>(`/api/events/${eventId}/book`, { method: 'POST', body: { tickets } }),

    mine: () => request<Booking[]>('/api/bookings/me'),

    cancel: (bookingId: number) => request<Booking>(`/api/bookings/${bookingId}/cancel`, { method: 'POST' }),
}