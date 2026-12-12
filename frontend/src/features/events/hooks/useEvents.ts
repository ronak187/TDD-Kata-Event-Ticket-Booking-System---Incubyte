import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { eventsApi } from '@/api/events.api'
import { toSearchParams, type EventFilters } from '../filters'

/** No filters -> GET /api/events. Any filter -> GET /api/events/search. */
export function useEvents(filters: EventFilters) {
    const params = toSearchParams(filters)
    const isSearch = Object.keys(params).length > 0
    return useQuery({
        queryKey: ['events', params],
        queryFn: () => (isSearch ? eventsApi.search(params) : eventsApi.list()),
        placeholderData: keepPreviousData, // keeps the old grid on screen while a new search loads
    })
}