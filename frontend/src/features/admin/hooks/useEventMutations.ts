import { useMutation, useQueryClient } from '@tanstack/react-query'
import { eventsApi } from '@/api/events.api'
import type { EventInput, EventUpdateInput } from '@/api/types'

/** Any change to events must refresh every events list (admin table and the public dashboard). */
import { STATS_KEY } from './useAdminStats'

function useRefreshEvents() {
    const queryClient = useQueryClient()
    return () =>
        Promise.all([
            queryClient.invalidateQueries({ queryKey: ['events'] }),
            queryClient.invalidateQueries({ queryKey: STATS_KEY }),
        ])
}

export function useCreateEvent() {
    const refresh = useRefreshEvents()
    return useMutation({ mutationFn: (input: EventInput) => eventsApi.create(input), onSuccess: refresh })
}

export function useUpdateEvent() {
    const refresh = useRefreshEvents()
    return useMutation({
        mutationFn: ({ id, changes }: { id: number; changes: EventUpdateInput }) => eventsApi.update(id, changes),
        onSuccess: refresh,
    })
}

export function useDeleteEvent() {
    const refresh = useRefreshEvents()
    return useMutation({
        mutationFn: (id: number) => eventsApi.remove(id),
        onSuccess: refresh,
        onError: refresh, // a 404 means the list was stale
    })
}

export function useAddSeats() {
    const refresh = useRefreshEvents()
    return useMutation({
        mutationFn: ({ id, seats }: { id: number; seats: number }) => eventsApi.addSeats(id, seats),
        onSuccess: refresh,
        onError: refresh,
    })
}