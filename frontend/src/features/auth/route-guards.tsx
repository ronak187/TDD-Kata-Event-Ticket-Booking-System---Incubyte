import { Link, Navigate, Outlet, useLocation } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'
import { safeRedirectPath } from '@/lib/redirect'
import { useAuth } from './auth-context'

/** Signed-in users only; remembers where the visitor was heading. */
export function RequireAuth() {
    const { isAuthenticated } = useAuth()
    const location = useLocation()
    if (!isAuthenticated) {
        return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
    }
    return <Outlet />
}

/** Admins only. Used inside RequireAuth, so the user is known to be signed in. */
export function RequireAdmin() {
    const { isAdmin } = useAuth()
    return isAdmin ? <Outlet /> : <AccessDenied />
}

/** Login and register pages: signed-in users are sent on to where they were going. */
export function GuestOnly() {
    const { isAuthenticated } = useAuth()
    const location = useLocation()
    if (isAuthenticated) {
        const from = (location.state as { from?: unknown } | null)?.from
        return <Navigate to={safeRedirectPath(from)} replace />
    }
    return <Outlet />
}

function AccessDenied() {
    return (
        <section className="glass mx-auto mt-10 max-w-md animate-fade-up rounded-card p-10 text-center">
            <ShieldAlert className="mx-auto size-10 text-accent-400" aria-hidden />
            <h1 className="mt-4 text-2xl font-bold">Admins only</h1>
            <p className="mt-2 text-muted">Your account doesn't have permission to manage events.</p>
            <Link to="/" className="mt-6 inline-block font-semibold text-brand-300 hover:underline">
                Back to events
            </Link>
        </section>
    )
}