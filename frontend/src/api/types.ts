export type Role = 'user' | 'admin'

export interface User {
    id: number
    name: string
    email: string
    role: Role
}

export interface AuthResponse {
    access_token: string
    token_type: 'bearer'
    user: User
}

export interface EventItem {
    id: number
    code: string
    name: string
    venue: string
    category: string
    starts_at: string
    ends_at: string | null
    price: number
    seats_available: number
    created_at: string
    updated_at: string
}

export interface EventInput {
    code: string
    name: string
    venue: string
    category: string
    starts_at: string
    ends_at?: string | null
    price: number
    seats_available: number
}

/** Seats are changed through bookings and add-seats, never through PUT. */
export type EventUpdateInput = Partial<Omit<EventInput, 'seats_available'>>

export interface EventSearchParams {
    name?: string
    venue?: string
    category?: string
    date_from?: string
    date_to?: string
    min_price?: number
    max_price?: number
}

export type BookingStatus = 'confirmed' | 'cancelled'

export interface BookingEvent {
    id: number
    code: string
    name: string
    venue: string
    starts_at: string
}

export interface Booking {
    id: number
    user_id: number
    tickets: number
    total_price: number
    status: BookingStatus
    booked_at: string
    cancelled_at: string | null
    can_cancel: boolean
    event: BookingEvent
}