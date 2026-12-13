import { useQuery } from '@tanstack/react-query'
import { eventsApi } from '@/api/events.api'

export function useAdminEvents() {
    return useQuery({ queryKey: ['events', 'admin'], queryFn: eventsApi.list })
}