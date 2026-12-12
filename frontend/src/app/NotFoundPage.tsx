import { Link } from 'react-router-dom'

export function NotFoundPage() {
    return (
        <section className="py-20 text-center">
            <p className="font-display text-6xl font-extrabold text-brand-600">404</p>
            <h1 className="mt-2 text-2xl font-bold">This page left early</h1>
            <p className="mt-2 text-muted">The page you are looking for does not exist.</p>
            <Link to="/" className="mt-6 inline-block font-semibold text-brand-600 hover:underline">
                Back to events
            </Link>
        </section>
    )
}