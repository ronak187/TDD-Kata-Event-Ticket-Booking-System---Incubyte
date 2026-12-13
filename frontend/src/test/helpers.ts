import { session } from '@/api/session'
import type { User } from '@/api/types'

function base64Url(value: object): string {
    return btoa(JSON.stringify(value)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/** A structurally valid (unsigned) JWT that expires `expiresInSeconds` from now. */
export function makeJwt(expiresInSeconds = 3600): string {
    const exp = Math.floor(Date.now() / 1000) + expiresInSeconds
    return `${base64Url({ alg: 'HS256', typ: 'JWT' })}.${base64Url({ sub: '1', role: 'user', exp })}.signature`
}

export const testUser: User = { id: 1, name: 'Asha Rao', email: 'asha@example.com', role: 'user' }
export const testAdmin: User = { id: 2, name: 'Admin Root', email: 'admin@example.com', role: 'admin' }

export function seedSession(user: User = testUser, expiresInSeconds = 3600): void {
    session.setToken(makeJwt(expiresInSeconds))
    session.setUser(user)
}

import type { AdminStats } from '@/api/types'

export const emptyStats: AdminStats = {
    generated_at: new Date().toISOString(),
    days: 30,
    totals: {
        revenue: 0, tickets_sold: 0, confirmed_bookings: 0, cancelled_bookings: 0,
        cancellation_rate: 0, upcoming_events: 0, seats_available: 0, sold_out_events: 0,
    },
    daily: [],
    top_events: [],
    revenue_by_category: [],
    upcoming_capacity: [],
}