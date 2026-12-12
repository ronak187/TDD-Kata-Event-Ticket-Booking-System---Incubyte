import type { ReactNode } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'sonner'
import { queryClient } from './query-client.ts'
import { ThemeProvider } from './theme/ThemeProvider'
import { useTheme } from './theme/theme-context'

function ThemedToaster() {
    const { theme } = useTheme()
    return <Toaster theme={theme} position="top-right" richColors closeButton />
}

export function AppProviders({ children }: { children: ReactNode }) {
    return (
        <QueryClientProvider client={queryClient}>
            <ThemeProvider>
                {children}
                <ThemedToaster />
            </ThemeProvider>
        </QueryClientProvider>
    )
}