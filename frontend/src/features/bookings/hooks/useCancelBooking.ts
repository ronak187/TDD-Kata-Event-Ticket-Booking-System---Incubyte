import { useMutation, useQueryClient } from '@tanstack/react-query'
import { bookingsApi } from '@/api/bookings.api'
import type { Booking } from '@/api/types'
import { BOOKINGS_KEY } from './useMyBookings'

export function useCancelBooking() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: (bookingId: number) => bookingsApi.cancel(bookingId),
        onSuccess: (cancelled) => {
            // Swap in the server's copy right away so the ticket moves tabs without a flicker...
            queryClient.setQueryData<Booking[]>(BOOKINGS_KEY, (current) =>
                current?.map((booking) => (booking.id === cancelled.id ? cancelled : booking)),
            )
            // ...and the cancelled seats are back on sale, so event lists must be re-read.
            queryClient.invalidateQueries({ queryKey: ['events'] })
        },
        // On a 409 (already cancelled / event started) the list was stale: re-read it.
        onError: () => queryClient.invalidateQueries({ queryKey: BOOKINGS_KEY }),
    })
}