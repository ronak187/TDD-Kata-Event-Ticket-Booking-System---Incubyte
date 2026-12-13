import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { statsApi } from '@/api/stats.api'

export const STATS_KEY = ['admin', 'stats'] as const

export function useAdminStats(days: number) {
    return useQuery({
        queryKey: [...STATS_KEY, days],
        queryFn: () => statsApi.get(days),
        placeholderData: keepPreviousData, // the old chart stays visible while a new range loads
        refetchInterval: 60_000, // bookings by other users show up without a reload
    })
}