import { useMutation, useQueryClient } from '@tanstack/react-query'
import { bookingsApi } from '@/api/bookings.api'

export function useBookEvent() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: ({ eventId, tickets }: { eventId: number; tickets: number }) =>
            bookingsApi.book(eventId, tickets),
        // Success or failure, seat counts may have changed: re-read them from the server.
        onSettled: () => queryClient.invalidateQueries({ queryKey: ['events'] }),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ['bookings'] }),
    })
}