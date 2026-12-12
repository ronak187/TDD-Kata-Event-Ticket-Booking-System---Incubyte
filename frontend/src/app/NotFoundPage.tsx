import { Link } from 'react-router-dom'
import { usePageTitle } from '@/lib/usePageTitle'

export function NotFoundPage() {
    usePageTitle('Page not found')
    return (
        <div className="grid min-h-dvh place-items-center px-4 text-center">
            <section>
                <p className="font-display text-7xl font-extrabold text-gold-gradient">404</p>
                <h1 className="mt-2 text-2xl font-bold">This page left early</h1>
                <p className="mt-2 text-muted">The page you are looking for does not exist.</p>
                <Link to="/" className="mt-6 inline-block font-semibold text-accent-400 hover:underline">
                    Back to events
                </Link>
            </section>
        </div>
    )
}