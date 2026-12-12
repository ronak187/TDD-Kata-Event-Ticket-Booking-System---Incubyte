import { NavLink, Outlet } from 'react-router-dom'
import { Logo } from '@/components/Logo'
import { ThemeToggle } from '@/components/ThemeToggle'
import { cn } from '@/lib/cn'

// Phase 2 will make this list depend on the signed-in user (and role).
const links = [
    { to: '/', label: 'Events', end: true },
    { to: '/bookings', label: 'My Bookings', end: false },
    { to: '/admin/events', label: 'Admin', end: false },
]

export function AppLayout() {
    return (
        <div className="flex min-h-dvh flex-col">
            <header className="sticky top-0 z-30 border-b border-border bg-surface/80 backdrop-blur">
                <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4 sm:px-6 lg:px-8">
                    <NavLink to="/" aria-label="Eventide home">
                        <Logo />
                    </NavLink>
                    <nav aria-label="Main" className="flex flex-1 items-center gap-1 overflow-x-auto">
                        {links.map(({ to, label, end }) => (
                            <NavLink
                                key={to}
                                to={to}
                                end={end}
                                className={({ isActive }) =>
                                    cn(
                                        'whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                                        isActive
                                            ? 'bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-200'
                                            : 'text-muted hover:bg-surface-muted hover:text-foreground',
                                    )
                                }
                            >
                                {label}
                            </NavLink>
                        ))}
                    </nav>
                    <ThemeToggle />
                </div>
            </header>

            <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
                <Outlet />
            </main>

            <footer className="border-t border-border py-6 text-center text-sm text-muted">
                © {new Date().getFullYear()} Eventide · Built for the Incubyte TDD kata
            </footer>
        </div>
    )
}