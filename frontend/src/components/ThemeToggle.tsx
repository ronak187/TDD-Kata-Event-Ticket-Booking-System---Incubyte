import { Moon, Sun } from 'lucide-react'
import { useTheme } from '@/app/theme/theme-context'
import { Button } from './ui/Button'

export function ThemeToggle() {
    const { theme, toggleTheme } = useTheme()
    const isDark = theme === 'dark'
    return (
        <Button
            variant="ghost"
            size="sm"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            className="size-9 px-0"
        >
            {isDark ? <Sun className="size-4" aria-hidden /> : <Moon className="size-4" aria-hidden />}
        </Button>
    )
}