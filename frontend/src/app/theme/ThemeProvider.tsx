import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { ThemeContext, type Theme } from './theme-context'

const STORAGE_KEY = 'eventide.theme'

export function ThemeProvider({ children }: { children: ReactNode }) {
    // index.html already applied the right class before React started.
    const [theme, setTheme] = useState<Theme>(() =>
        document.documentElement.classList.contains('dark') ? 'dark' : 'light',
    )

    useEffect(() => {
        document.documentElement.classList.toggle('dark', theme === 'dark')
    }, [theme])

    const toggleTheme = useCallback(() => {
        const next: Theme = theme === 'dark' ? 'light' : 'dark'
        setTheme(next)
        try {
            localStorage.setItem(STORAGE_KEY, next) // only an explicit choice overrides the system setting
        } catch {
            /* storage unavailable */
        }
    }, [theme])

    const value = useMemo(() => ({ theme, toggleTheme }), [theme, toggleTheme])
    return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}