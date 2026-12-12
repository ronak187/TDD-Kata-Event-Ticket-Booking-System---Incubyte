import { QueryClient } from '@tanstack/react-query'
import { ApiError } from '@/api/errors'

export const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            staleTime: 30_000,
            refetchOnWindowFocus: false,
            // Never retry client errors (400-499); retry network/server hiccups twice.
            retry: (failureCount, error) =>
                !(error instanceof ApiError && error.status >= 400 && error.status < 500) && failureCount < 2,
        },
    },
})