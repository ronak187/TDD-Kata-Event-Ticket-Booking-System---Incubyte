import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'sonner'
import { ApiError } from '@/api/errors'
import { AuthProvider } from '@/features/auth/AuthProvider'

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

export function AppProviders({ children }: { children: ReactNode }) {
    return (
        <QueryClientProvider client={queryClient}>
            <AuthProvider>
                {children}
                <Toaster theme="dark" position="top-right" richColors closeButton />
            </AuthProvider>
        </QueryClientProvider>
    )
}