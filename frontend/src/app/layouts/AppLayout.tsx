import { NavLink, Outlet } from 'react-router-dom'
import { Logo } from '@/components/Logo'
import { useAuth } from '@/features/auth/auth-context'
import { UserMenu } from '@/features/auth/UserMenu'
import { cn } from '@/lib/cn'

export function AppLayout() {
    const { isAdmin } = useAuth()

    const links = [
        { to: '/', label: 'Events', end: true },
        { to: '/bookings', label: 'My Bookings', end: false },
        ...(isAdmin ? [{ to: '/admin/events', label: 'Admin', end: false }] : []),
    ]

    return (
        <div className="flex min-h-dvh flex-col">
            <header className="sticky top-0 z-30 border-b border-border bg-background/70 backdrop-blur-xl">
                <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:gap-6 sm:px-6 lg:px-8">
                    <NavLink to="/" aria-label="Eventide home" className="shrink-0">
                        <Logo className="[&>span:last-child]:hidden sm:[&>span:last-child]:inline" />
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
                                        isActive ? 'bg-white/10 text-foreground' : 'text-muted hover:bg-white/5 hover:text-foreground',
                                    )
                                }
                            >
                                {label}
                            </NavLink>
                        ))}
                    </nav>
                    <UserMenu />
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