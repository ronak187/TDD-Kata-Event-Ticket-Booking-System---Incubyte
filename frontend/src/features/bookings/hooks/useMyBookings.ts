import { useQuery } from '@tanstack/react-query'
import { bookingsApi } from '@/api/bookings.api'

export const BOOKINGS_KEY = ['bookings', 'mine'] as const

export function useMyBookings() {
    return useQuery({ queryKey: BOOKINGS_KEY, queryFn: bookingsApi.mine })
}